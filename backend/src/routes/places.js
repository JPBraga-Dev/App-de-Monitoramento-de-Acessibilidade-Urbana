import { Router } from 'express';
import { body, validationResult } from 'express-validator';
import { supabase } from '../lib/supabase.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

const CHECKLIST_FIELDS = [
  'ramp',
  'sidewalk',
  'sound_signaling',
  'tactile_floor',
  'disabled_parking',
  'elevator',
  'accessible_bathroom',
];

const CHECKLIST_LABELS = {
  ramp: 'Rampa',
  sidewalk: 'Calçada',
  sound_signaling: 'Sinalização',
  tactile_floor: 'Piso tátil',
  disabled_parking: 'Vaga PCD',
  elevator: 'Elevador',
  accessible_bathroom: 'Banheiro acessível',
};

const PLACES_SELECT = `
  id, name, category, address, latitude, longitude, avg_rating,
  region_id, created_by, created_at, notes,
  regions ( name )
`;

function validar(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ errors: errors.array() });
    return false;
  }
  return true;
}

function nomeRegiao(place) {
  const region = Array.isArray(place.regions) ? place.regions[0] : place.regions;
  return place.region_name ?? region?.name ?? 'Sem região';
}

function montarCriteria(counts) {
  return CHECKLIST_FIELDS.filter((campo) => Number(counts?.[campo] ?? 0) > 0)
    .map((campo) => CHECKLIST_LABELS[campo]);
}

async function anexarResumoAvaliacoes(places) {
  if (!places?.length) return [];

  const placeIds = places.map((place) => place.id);
  const { data: reviews, error: reviewError } = await supabase
    .from('reviews')
    .select('id, place_id, rating')
    .in('place_id', placeIds);

  if (reviewError) throw reviewError;

  const reviewsByPlace = new Map();
  const reviewIdToPlaceId = new Map();

  for (const review of reviews ?? []) {
    reviewIdToPlaceId.set(review.id, review.place_id);
    const lista = reviewsByPlace.get(review.place_id) ?? [];
    lista.push(review);
    reviewsByPlace.set(review.place_id, lista);
  }

  const countsByPlace = new Map();
  const reviewIds = [...reviewIdToPlaceId.keys()];

  if (reviewIds.length) {
    const { data: checklists, error: checklistError } = await supabase
      .from('accessibility_checklist')
      .select(`review_id, ${CHECKLIST_FIELDS.join(', ')}`)
      .in('review_id', reviewIds);

    if (checklistError) throw checklistError;

    for (const checklist of checklists ?? []) {
      const placeId = reviewIdToPlaceId.get(checklist.review_id);
      if (!placeId) continue;

      const counts = countsByPlace.get(placeId) ?? {};
      for (const campo of CHECKLIST_FIELDS) {
        counts[campo] = Number(counts[campo] ?? 0) + (checklist[campo] ? 1 : 0);
      }
      countsByPlace.set(placeId, counts);
    }
  }

  return places.map((place) => {
    const reviewsDoLocal = reviewsByPlace.get(place.id) ?? [];
    const mediaCalculada = reviewsDoLocal.length
      ? reviewsDoLocal.reduce((total, review) => total + Number(review.rating), 0) / reviewsDoLocal.length
      : Number(place.avg_rating ?? 0);
    const checklist_counts = countsByPlace.get(place.id) ?? {};

    return {
      ...place,
      region_name: nomeRegiao(place),
      avg_rating: Number(place.avg_rating ?? mediaCalculada ?? 0),
      review_count: reviewsDoLocal.length,
      checklist_counts,
      criteria: montarCriteria(checklist_counts),
    };
  });
}

async function buscarOuCriarRegiao(regionName, regionId) {
  if (regionId) return regionId;
  const nome = regionName?.trim();
  if (!nome) return null;

  const { data: existente, error: buscaErro } = await supabase
    .from('regions')
    .select('id')
    .ilike('name', nome)
    .maybeSingle();

  if (buscaErro) throw buscaErro;
  if (existente) return existente.id;

  const { data: criada, error: criaErro } = await supabase
    .from('regions')
    .insert({ name: nome })
    .select('id')
    .single();

  if (criaErro) throw criaErro;
  return criada.id;
}

async function recalcularMedia(placeId) {
  const { data: reviews, error } = await supabase
    .from('reviews')
    .select('rating')
    .eq('place_id', placeId);

  if (error) throw error;

  const avg_rating = reviews?.length
    ? reviews.reduce((total, review) => total + Number(review.rating), 0) / reviews.length
    : 0;

  const { data: place, error: updateError } = await supabase
    .from('places')
    .update({ avg_rating })
    .eq('id', placeId)
    .select(PLACES_SELECT)
    .single();

  if (updateError) throw updateError;

  const [enriquecido] = await anexarResumoAvaliacoes([place]);
  return enriquecido;
}

function aplicarFiltroDeCriterio(places, criterion) {
  if (!criterion || criterion === 'todos') return places;
  return places.filter((place) => Number(place.checklist_counts?.[criterion] ?? 0) > 0);
}

async function calcularEstatisticas() {
  const { data, error } = await supabase
    .from('places')
    .select(PLACES_SELECT)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const places = await anexarResumoAvaliacoes(data ?? []);
  const regioes = new Map();
  const criterios = {};
  let total_reviews = 0;

  for (const place of places) {
    const regiao = place.region_name;
    const atual = regioes.get(regiao) ?? { region: regiao, places_count: 0, reviews_count: 0, rating_sum: 0 };
    atual.places_count += 1;
    atual.reviews_count += Number(place.review_count ?? 0);
    atual.rating_sum += Number(place.avg_rating ?? 0);
    regioes.set(regiao, atual);
    total_reviews += Number(place.review_count ?? 0);

    for (const campo of CHECKLIST_FIELDS) {
      criterios[campo] = Number(criterios[campo] ?? 0) + Number(place.checklist_counts?.[campo] ?? 0);
    }
  }

  return {
    total_places: places.length,
    total_reviews,
    by_region: [...regioes.values()].map((item) => ({
      region: item.region,
      places_count: item.places_count,
      reviews_count: item.reviews_count,
      avg_rating: item.places_count ? item.rating_sum / item.places_count : 0,
    })),
    criteria_counts: criterios,
  };
}

// GET /places/regions
router.get('/regions', requireAuth, async (_req, res) => {
  const { data, error } = await supabase
    .from('regions')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data ?? []);
});

// GET /places/stats
router.get('/stats', requireAuth, async (_req, res) => {
  try {
    return res.json(await calcularEstatisticas());
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /places/stats/regions
router.get('/stats/regions', requireAuth, async (_req, res) => {
  try {
    const stats = await calcularEstatisticas();
    return res.json(stats.by_region);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /places - listagem com filtros opcionais
// Query params: category, region, region_id, min_rating, criterion, search, limit, offset
router.get('/', requireAuth, async (req, res) => {
  const {
    category,
    region,
    region_id,
    min_rating,
    criterion,
    search,
    limit = 100,
    offset = 0,
  } = req.query;

  let q = supabase
    .from('places')
    .select(PLACES_SELECT)
    .order('created_at', { ascending: false })
    .range(Number(offset), Number(offset) + Number(limit) - 1);

  if (category && category !== 'Todos') q = q.eq('category', category);
  if (region_id) q = q.eq('region_id', region_id);
  if (min_rating) q = q.gte('avg_rating', Number(min_rating));
  if (search) q = q.or(`name.ilike.%${search}%,address.ilike.%${search}%`);

  const { data, error } = await q;
  if (error) return res.status(500).json({ error: error.message });

  try {
    let places = await anexarResumoAvaliacoes(data ?? []);

    if (region && region !== 'Todos') {
      places = places.filter((place) => place.region_name === region);
    }

    places = aplicarFiltroDeCriterio(places, criterion);

    return res.json(places);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /places/map - dados para o mapa
// Query params: filter=todos | rampas | calcadas | 4estrelas
router.get('/map', requireAuth, async (req, res) => {
  const { filter = 'todos' } = req.query;

  const { data, error } = await supabase
    .from('places')
    .select(PLACES_SELECT)
    .not('latitude', 'is', null)
    .not('longitude', 'is', null);

  if (error) return res.status(500).json({ error: error.message });

  try {
    let places = await anexarResumoAvaliacoes(data ?? []);

    if (filter === '4estrelas') {
      places = places.filter((place) => Number(place.avg_rating) >= 4);
    }
    if (filter === 'rampas') places = aplicarFiltroDeCriterio(places, 'ramp');
    if (filter === 'calcadas') places = aplicarFiltroDeCriterio(places, 'sidewalk');

    return res.json(places);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /places/:id/full
router.get('/:id/full', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('places')
    .select(PLACES_SELECT)
    .eq('id', req.params.id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Local não encontrado.' });

  try {
    const [place] = await anexarResumoAvaliacoes([data]);
    const { data: reviews, error: reviewsError } = await supabase
      .from('reviews')
      .select(`
        id, user_id, rating, comment, created_at, updated_at,
        accessibility_checklist (
          ramp, sidewalk, sound_signaling, tactile_floor,
          disabled_parking, elevator, accessible_bathroom
        )
      `)
      .eq('place_id', req.params.id)
      .order('created_at', { ascending: false });

    if (reviewsError) throw reviewsError;
    return res.json({ ...place, reviews: reviews ?? [] });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// GET /places/:id
router.get('/:id', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('places')
    .select(PLACES_SELECT)
    .eq('id', req.params.id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: 'Local não encontrado.' });

  try {
    const [place] = await anexarResumoAvaliacoes([data]);
    return res.json(place);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
});

// POST /places
router.post(
  '/',
  requireAuth,
  [
    body('name').trim().notEmpty(),
    body('category').trim().notEmpty(),
    body('address').trim().notEmpty(),
    body('latitude').isFloat({ min: -90, max: 90 }),
    body('longitude').isFloat({ min: -180, max: 180 }),
    body('region_id').optional({ nullable: true }).isUUID(),
    body('region_name').optional({ nullable: true }).trim(),
    body('notes').optional({ nullable: true }).trim(),
  ],
  async (req, res) => {
    if (!validar(req, res)) return;

    const { name, category, address, latitude, longitude, region_id, region_name, notes } = req.body;

    try {
      const resolvedRegionId = await buscarOuCriarRegiao(region_name, region_id);
      const { data, error } = await supabase
        .from('places')
        .insert({
          name,
          category,
          address,
          latitude,
          longitude,
          region_id: resolvedRegionId,
          notes: notes ?? null,
          created_by: req.user.id,
        })
        .select(PLACES_SELECT)
        .single();

      if (error) return res.status(500).json({ error: error.message });

      const [place] = await anexarResumoAvaliacoes([data]);
      return res.status(201).json(place);
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
);

// GET /places/:placeId/reviews
router.get('/:placeId/reviews', requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from('reviews')
    .select(`
      id, user_id, rating, comment, created_at, updated_at,
      accessibility_checklist (
        ramp, sidewalk, sound_signaling, tactile_floor,
        disabled_parking, elevator, accessible_bathroom
      )
    `)
    .eq('place_id', req.params.placeId)
    .order('created_at', { ascending: false });

  if (error) return res.status(500).json({ error: error.message });
  return res.json(data);
});

// POST /places/:placeId/reviews
router.post(
  '/:placeId/reviews',
  requireAuth,
  [
    body('rating').isInt({ min: 1, max: 5 }),
    body('comment').optional({ nullable: true }).trim(),
    body('checklist').isObject(),
    ...CHECKLIST_FIELDS.map((campo) => body(`checklist.${campo}`).isBoolean()),
  ],
  async (req, res) => {
    if (!validar(req, res)) return;

    const { placeId } = req.params;
    const { rating, comment, checklist } = req.body;

    const { data: placeExists, error: placeError } = await supabase
      .from('places')
      .select('id')
      .eq('id', placeId)
      .maybeSingle();

    if (placeError) return res.status(500).json({ error: placeError.message });
    if (!placeExists) return res.status(404).json({ error: 'Local não encontrado.' });

    const { data: review, error: reviewError } = await supabase
      .from('reviews')
      .insert({
        place_id: placeId,
        user_id: req.user.id,
        rating,
        comment: comment || null,
      })
      .select()
      .single();

    if (reviewError) return res.status(500).json({ error: reviewError.message });

    const checklistPayload = CHECKLIST_FIELDS.reduce(
      (acc, campo) => ({ ...acc, [campo]: Boolean(checklist[campo]) }),
      { review_id: review.id }
    );

    const { data: checklistCriado, error: checklistError } = await supabase
      .from('accessibility_checklist')
      .insert(checklistPayload)
      .select()
      .single();

    if (checklistError) {
      await supabase.from('reviews').delete().eq('id', review.id);
      return res.status(500).json({ error: checklistError.message });
    }

    try {
      const place = await recalcularMedia(placeId);
      return res.status(201).json({ ...review, checklist: checklistCriado, place });
    } catch (err) {
      return res.status(500).json({ error: err.message });
    }
  }
);

export default router;
