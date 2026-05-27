import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  FlatList,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';
import { normalizarLocal, carregarLocal } from '../services/placesService';
import { listarAvaliacoes } from '../services/reviewsService';

const CRITERIOS_LABEL = {
  ramp: 'Rampa',
  sidewalk: 'Calçada',
  sound_signaling: 'Sinalização sonora',
  tactile_floor: 'Piso tátil',
  disabled_parking: 'Vaga PCD',
  elevator: 'Elevador',
  accessible_bathroom: 'Banheiro acessível',
};

function Estrelas({ value, size = 16 }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name="star"
          size={size}
          color={n <= Math.round(value) ? cores.estrela : cores.textoSecundario}
          style={{ marginRight: 2 }}
        />
      ))}
    </View>
  );
}

function formatarData(iso) {
  if (!iso) return '';
  try {
    const data = new Date(iso);
    return data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    return '';
  }
}

function TelaDetalheLocal({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { locais } = usePlaces();
  const localParam = useMemo(() => normalizarLocal(route?.params?.local), [route?.params?.local]);
  const localIdParam = route?.params?.localId ?? localParam?.id;

  const [local, setLocal] = useState(localParam);
  const [avaliacoes, setAvaliacoes] = useState([]);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar() {
        if (!localIdParam) return;
        setCarregando(true);
        setErro(null);
        try {
          const localFresco = await carregarLocal(localIdParam);
          if (ativo && localFresco) setLocal(localFresco);
          const reviews = await listarAvaliacoes(localIdParam);
          if (ativo) setAvaliacoes(reviews);
        } catch (e) {
          if (ativo) setErro(e.message);
        } finally {
          if (ativo) setCarregando(false);
        }
      }

      carregar();
      return () => {
        ativo = false;
      };
    }, [localIdParam, route?.params?.refresh])
  );

  useEffect(() => {
    if (!local && localIdParam) {
      const encontrado = locais.find((item) => String(item.id) === String(localIdParam));
      if (encontrado) setLocal(encontrado);
    }
  }, [locais, local, localIdParam]);

  const criteriosAprovados = useMemo(() => {
    if (!local) return [];
    return Object.entries(local.checklist_counts ?? {})
      .filter(([, total]) => Number(total) > 0)
      .map(([criterio]) => CRITERIOS_LABEL[criterio] ?? criterio);
  }, [local]);

  const comentarios = useMemo(
    () => avaliacoes.filter((a) => a.comment && a.comment.trim().length),
    [avaliacoes]
  );

  if (!local) {
    return (
      <View style={s.screen}>
        <View style={[s.header, { paddingTop: insets.top + 12 }]}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={20} color={cores.branco} />
          </TouchableOpacity>
          <Text style={s.headerTitle}>Detalhe do Local</Text>
        </View>
        <View style={s.emptyWrap}>
          {carregando ? <ActivityIndicator color={cores.primaria} /> : <Text style={s.emptyText}>Local não encontrado.</Text>}
        </View>
      </View>
    );
  }

  const nota = Number(local.nota ?? 0);

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={cores.branco} />
        </TouchableOpacity>
        <Text style={s.headerTitle} numberOfLines={1}>{local.nome}</Text>
      </View>

      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 110 }]}>
        <View style={s.infoCard}>
          <Text style={s.nome}>{local.nome}</Text>
          <View style={s.linhaIcon}>
            <Ionicons name="location-outline" size={14} color={cores.primaria} />
            <Text style={s.linhaIconTexto}>{local.endereco || 'Endereço não informado'}</Text>
          </View>
          <View style={s.linhaIcon}>
            <Ionicons name="map-outline" size={14} color={cores.primaria} />
            <Text style={s.linhaIconTexto}>{local.tipo} — {local.bairro}</Text>
          </View>

          <View style={s.notaWrap}>
            <Text style={s.notaValor}>{nota.toFixed(1)}</Text>
            <View>
              <Estrelas value={nota} size={18} />
              <Text style={s.notaSub}>{local.review_count} avaliações</Text>
            </View>
          </View>
        </View>

        <Text style={s.section}>Critérios aprovados</Text>
        {criteriosAprovados.length ? (
          <View style={s.chipsWrap}>
            {criteriosAprovados.map((label) => (
              <View key={label} style={s.chip}>
                <Ionicons name="checkmark-circle" size={14} color={cores.primaria} />
                <Text style={s.chipText}>{label}</Text>
              </View>
            ))}
          </View>
        ) : (
          <Text style={s.emptyText}>Nenhum critério ainda foi confirmado neste local.</Text>
        )}

        <Text style={s.section}>Comentários</Text>
        {carregando && !comentarios.length ? (
          <ActivityIndicator color={cores.primaria} style={{ marginTop: 12 }} />
        ) : null}
        {erro ? <Text style={s.erro}>{erro}</Text> : null}
        {!carregando && !comentarios.length ? (
          <Text style={s.emptyText}>Ainda não há comentários para este local.</Text>
        ) : null}

        {comentarios.map((c) => (
          <View key={c.id} style={s.comentarioCard}>
            <View style={s.comentarioTopo}>
              <Estrelas value={Number(c.rating ?? 0)} size={13} />
              <Text style={s.comentarioData}>{formatarData(c.created_at)}</Text>
            </View>
            <Text style={s.comentarioTexto}>{c.comment}</Text>
          </View>
        ))}
      </ScrollView>

      <View style={[s.bottomBar, { paddingBottom: insets.bottom + 12 }]}>
        <TouchableOpacity
          style={s.bottomBtn}
          onPress={() => navigation.navigate('Avaliar', { localId: local.id, local, refresh: Date.now() })}
          activeOpacity={0.9}>
          <Ionicons name="create-outline" size={18} color={cores.branco} />
          <Text style={s.bottomBtnText}>Avaliar / Comentar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  headerTitle: { color: cores.branco, fontSize: 16, fontWeight: '700', flex: 1 },
  content: { padding: 16 },
  emptyWrap: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  emptyText: { color: cores.textoSecundario, marginTop: 12, lineHeight: 20 },
  infoCard: {
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 14,
    backgroundColor: cores.superficie,
    padding: 14,
  },
  nome: { color: cores.texto, fontSize: 20, fontWeight: '800' },
  linhaIcon: { flexDirection: 'row', alignItems: 'center', marginTop: 8, gap: 6 },
  linhaIconTexto: { color: cores.textoSuave, fontSize: 13, flex: 1 },
  notaWrap: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: cores.bordaSuave,
  },
  notaValor: { color: cores.primaria, fontSize: 32, fontWeight: '800', minWidth: 56 },
  notaSub: { color: cores.textoSecundario, marginTop: 2, fontSize: 12 },
  section: { color: cores.texto, fontSize: 18, fontWeight: '700', marginTop: 18, marginBottom: 8 },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: cores.superficieAtiva,
    borderWidth: 1,
    borderColor: cores.primaria,
  },
  chipText: { color: cores.texto, fontSize: 12, fontWeight: '700' },
  comentarioCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    backgroundColor: cores.superficie,
    padding: 12,
  },
  comentarioTopo: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  comentarioData: { color: cores.textoSecundario, fontSize: 12 },
  comentarioTexto: { color: cores.textoSuave, marginTop: 6, lineHeight: 20 },
  erro: { color: cores.critico, marginTop: 12 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: cores.superficie,
    borderTopWidth: 1,
    borderTopColor: cores.bordaSuave,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  bottomBtn: {
    backgroundColor: cores.primaria,
    borderRadius: 14,
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  bottomBtnText: { color: cores.branco, fontWeight: '800', fontSize: 15 },
});

export default TelaDetalheLocal;
