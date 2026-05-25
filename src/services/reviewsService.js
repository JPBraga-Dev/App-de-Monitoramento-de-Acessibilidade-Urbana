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

function mapSupabaseError(error, fallback = 'Erro ao salvar avaliação.') {
  if (!error) return fallback;
  return error.message ?? fallback;
}

async function getUsuarioAtualId() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw new Error(error.message);
  if (!data.user?.id) throw new Error('Usuário não autenticado.');
  return data.user.id;
}

function montarChecklist(reviewId, checklist = {}) {
  return CHECKLIST_FIELDS.reduce(
    (acc, campo) => ({ ...acc, [campo]: Boolean(checklist[campo]) }),
    { review_id: reviewId }
  );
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

  const query = existente?.id
    ? supabase
        .from('reviews')
        .update(reviewPayload)
        .eq('id', existente.id)
        .select()
        .single()
    : supabase
        .from('reviews')
        .insert(reviewPayload)
        .select()
        .single();

  const { data: review, error: reviewError } = await query;
  if (reviewError) throw new Error(mapSupabaseError(reviewError));

  const { data: checklist, error: checklistError } = await supabase
    .from('accessibility_checklist')
    .upsert(montarChecklist(review.id, payload.checklist), { onConflict: 'review_id' })
    .select()
    .single();

  if (checklistError) throw new Error(mapSupabaseError(checklistError));

  const place = await carregarLocal(placeId);

  return {
    ...review,
    checklist,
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

  if (error) throw new Error(mapSupabaseError(error, 'Erro ao carregar avaliações.'));
  return data ?? [];
}
