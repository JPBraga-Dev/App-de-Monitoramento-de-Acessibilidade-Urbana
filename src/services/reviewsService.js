import { api } from './api';
import { criarAvaliacaoLocal } from './placesService';

export async function criarAvaliacao(placeId, payload) {
  try {
    return await api.post(`/places/${placeId}/reviews`, payload);
  } catch {
    return criarAvaliacaoLocal(placeId, payload);
  }
}

export async function listarAvaliacoes(placeId) {
  try {
    return await api.get(`/places/${placeId}/reviews`);
  } catch {
    return [];
  }
}
