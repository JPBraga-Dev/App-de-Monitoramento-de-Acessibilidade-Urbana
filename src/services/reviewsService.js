import { supabase } from './supabase';
import { carregarLocal } from './placesService';

const CHECKLIST_FIELDS = [
  'ramp',
  'sidewalk',
  'sound_signaling',
  'tactile_floor',
  'disabled_parking',
  'elevator',
  'accessible_bathroom',
];

function mapSupabaseError(error, fallback = 'Erro ao salvar avaliacao.') {
  if (!error) return fallback;
  return error.message ?? fallback;
}

async function getUsuarioAtualId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data.user?.id) throw new Error('Usuario nao autenticado.');
  return data.user.id;
}

function montarChecklist(reviewId, checklist = {}) {
  return CHECKLIST_FIELDS.reduce(
    (acc, campo) => ({ ...acc, [campo]: Boolean(checklist[campo]) }),
    { review_id: reviewId }
  );
}

async function buscarReviewPorUsuario(placeId, userId) {
  const { data, error } = await supabase
    .from('reviews')
    .select('id, place_id, user_id, rating, comment, created_at, updated_at')
    .eq('place_id', placeId)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(mapSupabaseError(error));
  return data;
}

async function sincronizarChecklist(reviewId, checklist) {
  const { error } = await supabase
    .from('accessibility_checklist')
    .upsert(montarChecklist(reviewId, checklist), { onConflict: 'review_id' });

  if (error) throw new Error(mapSupabaseError(error));
}

export async function criarAvaliacao(placeId, payload) {
  const userId = await getUsuarioAtualId();

  const { data: existente, error: buscaErro } = await supabase
    .from('reviews')
    .select('id')
    .eq('place_id', placeId)
    .eq('user_id', userId)
    .maybeSingle();

  if (buscaErro) throw new Error(mapSupabaseError(buscaErro));

  const reviewPayload = {
    place_id: placeId,
    user_id: userId,
    rating: payload.rating,
    comment: payload.comment || null,
  };

  if (existente?.id) {
    const { error } = await supabase
      .from('reviews')
      .update(reviewPayload)
      .eq('id', existente.id);

    if (error) throw new Error(mapSupabaseError(error));
  } else {
    const { error } = await supabase
      .from('reviews')
      .insert(reviewPayload);

    if (error) throw new Error(mapSupabaseError(error));
  }

  const review = await buscarReviewPorUsuario(placeId, userId);
  if (!review?.id) {
    throw new Error('Nao foi possivel salvar a avaliacao.');
  }

  await sincronizarChecklist(review.id, payload.checklist);
  const place = await carregarLocal(placeId);

  return {
    ...review,
    checklist: montarChecklist(review.id, payload.checklist),
    place,
  };
}

export async function listarAvaliacoes(placeId) {
  const { data, error } = await supabase
    .from('reviews')
    .select(`
      id,
      place_id,
      user_id,
      rating,
      comment,
      created_at,
      updated_at,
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
    .eq('place_id', placeId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(mapSupabaseError(error, 'Erro ao carregar avaliacoes.'));
  return data ?? [];
}
