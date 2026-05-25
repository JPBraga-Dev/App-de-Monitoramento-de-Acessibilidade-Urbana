import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from './api';
import { LOCAIS } from '../data/dadosAcessibilidade';

const STORAGE_KEY = '@acessibilidade_urbana:places';

const CHECKLIST_LABELS = {
  ramp: 'Rampa',
  sidewalk: 'Calçada',
  sound_signaling: 'Sinalização',
  tactile_floor: 'Piso tátil',
  disabled_parking: 'Vaga PCD',
  elevator: 'Elevador',
  accessible_bathroom: 'Banheiro acessível',
};

const LABEL_TO_CHECKLIST = {
  Rampa: 'ramp',
  Calçada: 'sidewalk',
  Calcada: 'sidewalk',
  Sinalização: 'sound_signaling',
  Sinalizacao: 'sound_signaling',
  Elevador: 'elevator',
};

const COORDS = {
  'Shopping Iguatemi Bosque': { latitude: -3.7445, longitude: -38.4822 },
  'Beira-Mar de Fortaleza': { latitude: -3.7202, longitude: -38.5018 },
  'Centro Dragao do Mar': { latitude: -3.7248, longitude: -38.5213 },
  'Terminal Papicu': { latitude: -3.7423, longitude: -38.4838 },
  'Parque do Coco': { latitude: -3.7477, longitude: -38.4914 },
  'Praca do Ferreira': { latitude: -3.728, longitude: -38.527 },
  'Vila do Mar': { latitude: -3.7083, longitude: -38.5678 },
  'CUCA Mondubim': { latitude: -3.7772, longitude: -38.5778 },
};

function getRegionName(place) {
  const region = Array.isArray(place.regions) ? place.regions[0] : place.regions;
  return place.region_name ?? region?.name ?? place.bairro ?? 'Sem região';
}

function getCriteria(place) {
  if (Array.isArray(place.criteria)) return place.criteria;
  if (Array.isArray(place.criterios)) return place.criterios;

  return Object.entries(place.checklist_counts ?? {})
    .filter(([, total]) => Number(total) > 0)
    .map(([key]) => CHECKLIST_LABELS[key] ?? key);
}

function getChecklistCountsFromCriteria(criteria = []) {
  return criteria.reduce((acc, label) => {
    const key = LABEL_TO_CHECKLIST[label];
    if (key) acc[key] = Number(acc[key] ?? 0) + 1;
    return acc;
  }, {});
}

export function normalizarLocal(place) {
  if (!place) return null;

  const avgRating = Number(place.avg_rating ?? place.avgRating ?? place.nota ?? 0);
  const regionName = getRegionName(place);
  const criteria = getCriteria(place);
  const coords = COORDS[place.name ?? place.nome] ?? {};

  return {
    ...place,
    id: place.id,
    name: place.name ?? place.nome,
    nome: place.name ?? place.nome,
    category: place.category ?? place.tipo,
    tipo: place.category ?? place.tipo,
    address: place.address ?? place.endereco ?? '',
    endereco: place.address ?? place.endereco ?? '',
    latitude: place.latitude != null ? Number(place.latitude) : coords.latitude ?? null,
    longitude: place.longitude != null ? Number(place.longitude) : coords.longitude ?? null,
    avg_rating: avgRating,
    avgRating,
    nota: avgRating,
    region_name: regionName,
    bairro: regionName,
    notes: place.notes ?? place.observacoes ?? '',
    criterios: criteria,
    criteria,
    review_count: Number(place.review_count ?? place.reviewCount ?? (avgRating > 0 ? 1 : 0)),
    checklist_counts: place.checklist_counts ?? getChecklistCountsFromCriteria(criteria),
  };
}

function seedLocais() {
  return LOCAIS.map((local) => {
    const normalizado = normalizarLocal({
      id: `seed-${local.id}`,
      name: local.nome,
      category: local.tipo,
      address: `${local.tipo} - ${local.bairro}`,
      region_name: local.bairro,
      avg_rating: local.nota,
      criteria: local.criterios,
      review_count: 1,
      ...COORDS[local.nome],
    });
    return normalizado;
  });
}

async function lerLocaisLocais() {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (raw) return JSON.parse(raw).map(normalizarLocal);

  const iniciais = seedLocais();
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(iniciais));
  return iniciais;
}

async function salvarLocaisLocais(locais) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(locais));
}

function passaNosFiltros(local, filtros = {}) {
  const search = (filtros.search ?? filtros.busca ?? '').trim().toLowerCase();
  const category = filtros.category ?? filtros.tipo;
  const region = filtros.region ?? filtros.bairro;
  const minRating = Number(filtros.min_rating ?? filtros.notaMinima ?? 0);
  const criterion = filtros.criterion ?? filtros.criterio;

  if (search) {
    const texto = `${local.nome} ${local.endereco} ${local.bairro}`.toLowerCase();
    if (!texto.includes(search)) return false;
  }
  if (category && category !== 'Todos' && local.tipo !== category) return false;
  if (region && region !== 'Todos' && local.bairro !== region) return false;
  if (minRating && local.nota < minRating) return false;
  if (criterion && Number(local.checklist_counts?.[criterion] ?? 0) <= 0) return false;

  return true;
}

function filtrarLocais(locais, filtros = {}) {
  return locais.filter((local) => passaNosFiltros(local, filtros));
}

function filtrarMapa(locais, filtro) {
  const comCoords = locais.filter((local) => local.latitude != null && local.longitude != null);
  if (filtro === 'rampas') return comCoords.filter((local) => Number(local.checklist_counts?.ramp ?? 0) > 0);
  if (filtro === 'calcadas') return comCoords.filter((local) => Number(local.checklist_counts?.sidewalk ?? 0) > 0);
  if (filtro === '4estrelas') return comCoords.filter((local) => local.nota >= 4);
  return comCoords;
}

function calcularEstatisticasLocais(locais) {
  const regioes = new Map();
  const criteria_counts = {};
  let total_reviews = 0;

  for (const local of locais) {
    const atual = regioes.get(local.bairro) ?? { region: local.bairro, places_count: 0, reviews_count: 0, rating_sum: 0 };
    atual.places_count += 1;
    atual.reviews_count += Number(local.review_count ?? 0);
    atual.rating_sum += Number(local.nota ?? 0);
    regioes.set(local.bairro, atual);
    total_reviews += Number(local.review_count ?? 0);

    for (const [criterio, total] of Object.entries(local.checklist_counts ?? {})) {
      criteria_counts[criterio] = Number(criteria_counts[criterio] ?? 0) + Number(total);
    }
  }

  return {
    total_places: locais.length,
    total_reviews,
    by_region: [...regioes.values()].map((item) => ({
      region: item.region,
      places_count: item.places_count,
      reviews_count: item.reviews_count,
      avg_rating: item.places_count ? item.rating_sum / item.places_count : 0,
    })),
    criteria_counts,
  };
}

export async function listarLocais(filtros = {}) {
  const params = {
    search: filtros.search ?? filtros.busca,
    category: filtros.category ?? filtros.tipo,
    region: filtros.region ?? filtros.bairro,
    min_rating: filtros.min_rating ?? filtros.notaMinima,
    criterion: filtros.criterion ?? filtros.criterio,
    limit: filtros.limit ?? 100,
  };

  try {
    const locais = await api.get('/places', params);
    return (locais ?? []).map(normalizarLocal);
  } catch {
    return filtrarLocais(await lerLocaisLocais(), filtros);
  }
}

export async function listarMapa(filtro = 'todos') {
  try {
    const locais = await api.get('/places/map', { filter: filtro });
    return (locais ?? []).map(normalizarLocal);
  } catch {
    return filtrarMapa(await lerLocaisLocais(), filtro);
  }
}

export async function criarLocal(payload) {
  try {
    const local = await api.post('/places', payload);
    return normalizarLocal(local);
  } catch {
    const locais = await lerLocaisLocais();
    const local = normalizarLocal({
      id: `local-${Date.now()}`,
      name: payload.name,
      category: payload.category,
      address: payload.address,
      latitude: payload.latitude,
      longitude: payload.longitude,
      region_name: payload.region_name,
      notes: payload.notes,
      avg_rating: 0,
      review_count: 0,
      checklist_counts: {},
      criteria: [],
      created_at: new Date().toISOString(),
    });

    await salvarLocaisLocais([local, ...locais]);
    return local;
  }
}

export async function criarAvaliacaoLocal(placeId, payload) {
  const locais = await lerLocaisLocais();
  const index = locais.findIndex((local) => String(local.id) === String(placeId));
  if (index < 0) throw new Error('Local não encontrado.');

  const local = locais[index];
  const reviewCount = Number(local.review_count ?? 0);
  const novaMedia = ((Number(local.nota ?? 0) * reviewCount) + Number(payload.rating)) / (reviewCount + 1);
  const checklist_counts = { ...(local.checklist_counts ?? {}) };

  for (const [campo, marcado] of Object.entries(payload.checklist ?? {})) {
    if (marcado) checklist_counts[campo] = Number(checklist_counts[campo] ?? 0) + 1;
  }

  const atualizado = normalizarLocal({
    ...local,
    avg_rating: novaMedia,
    review_count: reviewCount + 1,
    checklist_counts,
  });

  locais[index] = atualizado;
  await salvarLocaisLocais(locais);

  return {
    id: `review-${Date.now()}`,
    place_id: placeId,
    rating: payload.rating,
    comment: payload.comment,
    checklist: payload.checklist,
    created_at: new Date().toISOString(),
    place: atualizado,
  };
}

export async function carregarLocal(id) {
  try {
    const local = await api.get(`/places/${id}`);
    return normalizarLocal(local);
  } catch {
    const locais = await lerLocaisLocais();
    return locais.find((local) => String(local.id) === String(id)) ?? null;
  }
}

export async function carregarLocalCompleto(id) {
  return carregarLocal(id);
}

export async function listarRegioes() {
  try {
    return await api.get('/places/regions');
  } catch {
    const locais = await lerLocaisLocais();
    return [...new Set(locais.map((local) => local.bairro).filter(Boolean))]
      .map((name) => ({ id: name, name }));
  }
}

export async function carregarEstatisticas() {
  try {
    return await api.get('/places/stats');
  } catch {
    return calcularEstatisticasLocais(await lerLocaisLocais());
  }
}
