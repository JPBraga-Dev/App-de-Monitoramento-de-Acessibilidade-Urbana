import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';

export const AUTH_TOKEN_KEY = '@acessibilidade_urbana:token';

export async function getAuthToken() {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function setAuthToken(token) {
  if (!token) return AsyncStorage.removeItem(AUTH_TOKEN_KEY);
  return AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
}

export async function clearAuthToken() {
  return AsyncStorage.removeItem(AUTH_TOKEN_KEY);
}

function toQueryString(params = {}) {
  const query = Object.entries(params)
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&');

  return query ? `?${query}` : '';
}

function getErrorMessage(payload, fallback) {
  if (payload?.error) return payload.error;
  if (payload?.message) return payload.message;
  if (Array.isArray(payload?.errors) && payload.errors.length) {
    return payload.errors.map((erro) => erro.msg ?? erro.message).filter(Boolean).join('\n');
  }
  return fallback;
}

async function request(path, options = {}) {
  const { auth = true, headers = {}, body, ...rest } = options;
  const token = auth ? await getAuthToken() : null;

  const res = await fetch(`${API_URL}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    ...rest,
  });

  const text = await res.text();
  const payload = text ? JSON.parse(text) : null;

  if (!res.ok) {
    throw new Error(getErrorMessage(payload, 'Erro na requisição.'));
  }

  return payload;
}

export const api = {
  get: (path, params) => request(`${path}${toQueryString(params)}`),
  post: (path, body, options) => request(path, { method: 'POST', body, ...(options ?? {}) }),
  put: (path, body, options) => request(path, { method: 'PUT', body, ...(options ?? {}) }),
  delete: (path, options) => request(path, { method: 'DELETE', ...(options ?? {}) }),
};

export const mapaApi = {
  // filtro: 'todos' | 'rampas' | 'calcadas' | '4estrelas'
  listar: (filtro = 'todos') => api.get('/places/map', { filter: filtro }),
};
