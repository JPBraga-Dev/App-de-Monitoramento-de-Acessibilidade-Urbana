import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';
import {
  carregarEstatisticas as carregarEstatisticasApi,
  criarLocal as criarLocalApi,
  listarLocais,
  normalizarLocal,
} from '../services/placesService';
import { criarAvaliacao as criarAvaliacaoApi } from '../services/reviewsService';

const PlacesContext = createContext({
  locais: [],
  carregando: false,
  erro: null,
  versao: 0,
  carregarLocais: async () => [],
  buscarLocais: async () => [],
  criarLocal: async () => null,
  criarAvaliacao: async () => null,
  atualizarLocal: () => {},
  carregarEstatisticas: async () => null,
});

function substituirLocal(lista, local) {
  const normalizado = normalizarLocal(local);
  const existe = lista.some((item) => String(item.id) === String(normalizado.id));
  if (!existe) return [normalizado, ...lista];
  return lista.map((item) => (String(item.id) === String(normalizado.id) ? normalizado : item));
}

export function PlacesProvider({ children }) {
  const { session } = useAuth();
  const [locais, setLocais] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [versao, setVersao] = useState(0);

  const carregarLocais = useCallback(async (filtros = {}) => {
    setCarregando(true);
    setErro(null);

    try {
      const dados = await listarLocais(filtros);
      setLocais(dados);
      return dados;
    } catch (err) {
      setErro(err.message);
      throw err;
    } finally {
      setCarregando(false);
    }
  }, []);

  const buscarLocais = useCallback(async (filtros = {}) => {
    setCarregando(true);
    setErro(null);

    try {
      return await listarLocais(filtros);
    } catch (err) {
      setErro(err.message);
      throw err;
    } finally {
      setCarregando(false);
    }
  }, []);

  const criarLocal = useCallback(async (payload) => {
    setCarregando(true);
    setErro(null);

    try {
      const local = await criarLocalApi(payload);
      setLocais((atuais) => substituirLocal(atuais, local));
      setVersao((atual) => atual + 1);
      return local;
    } catch (err) {
      setErro(err.message);
      throw err;
    } finally {
      setCarregando(false);
    }
  }, []);

  const criarAvaliacao = useCallback(async (placeId, payload) => {
    setCarregando(true);
    setErro(null);

    try {
      const avaliacao = await criarAvaliacaoApi(placeId, payload);
      if (avaliacao?.place) {
        setLocais((atuais) => substituirLocal(atuais, avaliacao.place));
      } else {
        await carregarLocais();
      }
      setVersao((atual) => atual + 1);
      return avaliacao;
    } catch (err) {
      setErro(err.message);
      throw err;
    } finally {
      setCarregando(false);
    }
  }, [carregarLocais]);

  const atualizarLocal = useCallback((local) => {
    setLocais((atuais) => substituirLocal(atuais, local));
    setVersao((atual) => atual + 1);
  }, []);

  const carregarEstatisticas = useCallback(async () => {
    try {
      return await carregarEstatisticasApi();
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    if (session) {
      carregarLocais().catch(() => {});
    } else {
      setLocais([]);
      setErro(null);
    }
  }, [session, carregarLocais]);

  const value = useMemo(
    () => ({
      locais,
      carregando,
      erro,
      versao,
      carregarLocais,
      buscarLocais,
      criarLocal,
      criarAvaliacao,
      atualizarLocal,
      carregarEstatisticas,
    }),
    [
      locais,
      carregando,
      erro,
      versao,
      carregarLocais,
      buscarLocais,
      criarLocal,
      criarAvaliacao,
      atualizarLocal,
      carregarEstatisticas,
    ]
  );

  return <PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>;
}

export function usePlaces() {
  return useContext(PlacesContext);
}
