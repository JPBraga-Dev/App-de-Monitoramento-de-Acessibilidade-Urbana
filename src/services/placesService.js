import { supabase } from './supabase';

const CHECKLIST_LABELS = {
  ramp: 'Rampa',
  sidewalk: 'Calcada',
  sound_signaling: 'Sinalizacao',
  tactile_floor: 'Piso tatil',
  disabled_parking: 'Vaga PCD',
  elevator: 'Elevador',
  accessible_bathroom: 'Banheiro acessivel',
};

const STATS_FIELDS = {
  total_ramp: 'ramp',
  total_sidewalk: 'sidewalk',
  total_sound_signaling: 'sound_signaling',
  total_tactile_floor: 'tactile_floor',
  total_disabled_parking: 'disabled_parking',
  total_elevator: 'elevator',
  total_accessible_bathroom: 'accessible_bathroom',
};

function mapSupabaseError(error, fallback = 'Erro ao acessar o Supabase.') {
  if (!error) return fallback;
  return error.message ?? fallback;
}

function normalizarTexto(valor) {
  return String(valor ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function extrairRegiaoDoEndereco(place) {
  const partesEndereco = String(place.address ?? place.endereco ?? '')
    .split(',')
    .map((parte) => parte.trim())
    .filter(Boolean);

  if (partesEndereco.length >= 3) {
    const indiceFortaleza = partesEndereco.findIndex((parte) => normalizarTexto(parte).includes('fortaleza'));
    if (indiceFortaleza > 0) return partesEndereco[indiceFortaleza - 1];
    return partesEndereco[partesEndereco.length - 2];
  }

  return null;
}

function getRegionName(place) {
  const region = Array.isArray(place.regions) ? place.regions[0] : place.regions;
  return place.region_name ?? region?.name ?? place.bairro ?? extrairRegiaoDoEndereco(place) ?? 'Sem regiao';
}

function getCriteria(place) {
  if (Array.isArray(place.criteria)) return place.criteria;
  if (Array.isArray(place.criterios)) return place.criterios;

  return Object.entries(place.checklist_counts ?? {})
    .filter(([, total]) => Number(total) > 0)
    .map(([key]) => CHECKLIST_LABELS[key] ?? key);
}

async function getUsuarioAtualId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data.user?.id) throw new Error('Usuario nao autenticado.');
  return data.user.id;
}

export function normalizarLocal(place) {
  if (!place) return null;

  const avgRating = Number(place.avg_rating ?? place.avgRating ?? place.nota ?? 0);
  const regionName = getRegionName(place);
  const criteria = getCriteria(place);

  return {
    ...place,
    id: place.id,
    name: place.name ?? place.nome,
    nome: place.name ?? place.nome,
    category: place.category ?? place.tipo,
    tipo: place.category ?? place.tipo,
    address: place.address ?? place.endereco ?? '',
    endereco: place.address ?? place.endereco ?? '',
    latitude: place.latitude != null ? Number(place.latitude) : null,
    longitude: place.longitude != null ? Number(place.longitude) : null,
    avg_rating: avgRating,
    avgRating,
    nota: avgRating,
    region_name: regionName,
    bairro: regionName,
    criterios: criteria,
    criteria,
    review_count: Number(place.review_count ?? place.reviewCount ?? 0),
    checklist_counts: place.checklist_counts ?? {},
  };
}

async function buscarResumoAvaliacoes(placeIds) {
  if (!placeIds.length) return new Map();

  const { data: reviews, error } = await supabase
    .from('reviews')
    .select(`
      id,
      place_id,
      rating,
      accessibility_checklist (
        ramp,
        sidewalk,
        sound_signaling,
        tactile_floor,
        disabled_parking,
        elevator,
        accessible_bathroom
      )
    `)
    .in('place_id', placeIds);

  if (error) throw new Error(mapSupabaseError(error));

  const resumo = new Map();
  for (const review of reviews ?? []) {
    const atual = resumo.get(review.place_id) ?? {
      review_count: 0,
      rating_sum: 0,
      checklist_counts: {},
    };

    atual.review_count += 1;
    atual.rating_sum += Number(review.rating ?? 0);

    const checklist = Array.isArray(review.accessibility_checklist)
      ? review.accessibility_checklist[0]
      : review.accessibility_checklist;

    for (const campo of Object.keys(CHECKLIST_LABELS)) {
      atual.checklist_counts[campo] =
        Number(atual.checklist_counts[campo] ?? 0) + (checklist?.[campo] ? 1 : 0);
    }

    resumo.set(review.place_id, atual);
  }

  return resumo;
}

async function enriquecerLocais(places) {
  const resumoPorLocal = await buscarResumoAvaliacoes((places ?? []).map((place) => place.id));

  return (places ?? []).map((place) => {
    const resumo = resumoPorLocal.get(place.id);
    const avgRatingCalculada = resumo?.review_count
      ? Number(resumo.rating_sum ?? 0) / Number(resumo.review_count)
      : Number(place.avg_rating ?? place.avgRating ?? place.nota ?? 0);

    return normalizarLocal({
      ...place,
      avg_rating: avgRatingCalculada,
      avgRating: avgRatingCalculada,
      nota: avgRatingCalculada,
      review_count: resumo?.review_count ?? 0,
      checklist_counts: resumo?.checklist_counts ?? {},
    });
  });
}

function filtrarNoCliente(locais, filtros = {}) {
  const search = normalizarTexto(filtros.search ?? filtros.busca);
  const category = filtros.category ?? filtros.tipo;
  const region = filtros.region ?? filtros.bairro;
  const minRating = Number(filtros.min_rating ?? filtros.notaMinima ?? 0);
  const criterion = filtros.criterion ?? filtros.criterio;

  return locais.filter((local) => {
    if (search) {
      const texto = normalizarTexto(`${local.nome} ${local.endereco} ${local.bairro}`);
      if (!texto.includes(search)) return false;
    }
    if (category && category !== 'Todos' && normalizarTexto(local.tipo) !== normalizarTexto(category)) return false;
    if (region && region !== 'Todos' && normalizarTexto(local.bairro) !== normalizarTexto(region)) return false;
    if (minRating && local.nota < minRating) return false;
    if (criterion && Number(local.checklist_counts?.[criterion] ?? 0) <= 0) return false;
    return true;
  });
}

async function buscarOuCriarRegiao(nomeRegiao) {
  const nome = nomeRegiao?.trim();
  if (!nome) return null;

  const { data: existente, error: buscaErro } = await supabase
    .from('regions')
    .select('id, name')
    .ilike('name', nome)
    .maybeSingle();

  if (buscaErro) throw new Error(mapSupabaseError(buscaErro));
  if (existente?.id) return existente.id;

  const { data: criada, error: criaErro } = await supabase
    .from('regions')
    .insert({ name: nome })
    .select('id')
    .single();

  if (criaErro) throw new Error(mapSupabaseError(criaErro));
  return criada.id;
}

export async function listarLocais(filtros = {}) {
  let query = supabase
    .from('places')
    .select('*, regions(name)')
    .order('created_at', { ascending: false });

  if (filtros.min_rating || filtros.notaMinima) {
    query = query.gte('avg_rating', Number(filtros.min_rating ?? filtros.notaMinima));
  }

  const { data, error } = await query;
  if (error) throw new Error(mapSupabaseError(error));

  return filtrarNoCliente(await enriquecerLocais(data ?? []), filtros);
}

export async function listarMapa(filtro = 'todos') {
  const locais = await listarLocais();
  const comCoords = locais.filter((local) => local.latitude != null && local.longitude != null);

  if (filtro === 'rampas') {
    return comCoords.filter((local) => Number(local.checklist_counts?.ramp ?? 0) > 0);
  }
  if (filtro === 'calcadas') {
    return comCoords.filter((local) => Number(local.checklist_counts?.sidewalk ?? 0) > 0);
  }
  if (filtro === '4estrelas') {
    return comCoords.filter((local) => local.nota >= 4);
  }

  return comCoords;
}

export async function criarLocal(payload) {
  const userId = await getUsuarioAtualId();
  let regionId = null;

  try {
    regionId = await buscarOuCriarRegiao(payload.region_name);
  } catch (error) {
    const mensagem = normalizarTexto(error.message);
    const bloqueioRegiao =
      mensagem.includes('row-level security') ||
      mensagem.includes('policy') ||
      mensagem.includes('regions');

    if (!bloqueioRegiao) throw error;
  }

  const { data, error } = await supabase
    .from('places')
    .insert({
      name: payload.name,
      category: payload.category,
      address: payload.address,
      latitude: payload.latitude,
      longitude: payload.longitude,
      region_id: regionId,
      created_by: userId,
    })
    .select('*, regions(name)')
    .single();

  if (error) throw new Error(mapSupabaseError(error, 'Erro ao salvar local.'));

  const [local] = await enriquecerLocais([
    {
      ...data,
      region_name: payload.region_name,
    },
  ]);
  return local;
}

export async function carregarLocal(id) {
  const { data, error } = await supabase
    .from('places')
    .select('*, regions(name)')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(mapSupabaseError(error));
  if (!data) return null;

  const [local] = await enriquecerLocais([data]);
  return local;
}

export async function carregarLocalCompleto(id) {
  return carregarLocal(id);
}

export async function listarRegioes() {
  const { data, error } = await supabase
    .from('regions')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) throw new Error(mapSupabaseError(error));
  return data ?? [];
}

export async function carregarEstatisticas() {
  const { data, error } = await supabase
    .from('stats_by_region')
    .select('*')
    .order('region_name', { ascending: true });

  if (error) throw new Error(mapSupabaseError(error));

  const criteriaCounts = {};
  let totalPlaces = 0;
  let totalReviews = 0;

  const byRegion = (data ?? []).map((row) => {
    totalPlaces += Number(row.total_places ?? 0);
    totalReviews += Number(row.total_reviews ?? 0);

    for (const [field, key] of Object.entries(STATS_FIELDS)) {
      criteriaCounts[key] = Number(criteriaCounts[key] ?? 0) + Number(row[field] ?? 0);
    }

    return {
      region: row.region_name,
      places_count: Number(row.total_places ?? 0),
      reviews_count: Number(row.total_reviews ?? 0),
      avg_rating: Number(row.avg_rating ?? 0),
    };
  });

  return {
    total_places: totalPlaces,
    total_reviews: totalReviews,
    by_region: byRegion,
    criteria_counts: criteriaCounts,
  };
}
