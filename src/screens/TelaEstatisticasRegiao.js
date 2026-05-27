import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, View, Text, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';

const CRITERIOS = {
  ramp: 'Rampa',
  sidewalk: 'Calçada',
  sound_signaling: 'Sinalização',
  tactile_floor: 'Piso tátil',
  disabled_parking: 'Vaga PCD',
  elevator: 'Elevador',
  accessible_bathroom: 'Banheiro',
};

function Barra({ label, value, places, reviews }) {
  const largura = Math.max(6, Math.round((value / 5) * 100));
  const cor = value >= 4.5 ? cores.sucesso : value >= 4 ? cores.aviso : cores.critico;
  return (
    <View style={{ marginTop: 10 }}>
      <View style={s.rowTop}>
        <View style={{ flex: 1 }}>
          <Text style={s.rowLabel}>{label}</Text>
          <Text style={s.rowMeta}>{places} locais - {reviews} avaliações</Text>
        </View>
        <Text style={s.rowValue}>{value.toFixed(1)}</Text>
      </View>
      <View style={s.trilha}>
        <View style={[s.progresso, { width: `${largura}%`, backgroundColor: cor }]} />
      </View>
    </View>
  );
}

function Coluna({ label, value, max }) {
  const altura = Math.max(8, Math.round((value / Math.max(max, 1)) * 120));
  return (
    <View style={s.colunaWrap}>
      <View style={[s.coluna, { height: altura }]} />
      <Text style={s.colunaValor}>{value}</Text>
      <Text style={s.colunaLabel} numberOfLines={1} adjustsFontSizeToFit>{label}</Text>
    </View>
  );
}

function calcularFallback(locais) {
  const regioes = new Map();
  const criteria_counts = {};
  let total_reviews = 0;

  for (const local of locais) {
    const atual = regioes.get(local.bairro) ?? { region: local.bairro, places_count: 0, reviews_count: 0, rating_sum: 0 };
    atual.places_count += 1;
    atual.reviews_count += local.review_count;
    atual.rating_sum += local.nota;
    regioes.set(local.bairro, atual);
    total_reviews += local.review_count;

    for (const [criterio, total] of Object.entries(local.checklist_counts ?? {})) {
      criteria_counts[criterio] = Number(criteria_counts[criterio] ?? 0) + Number(total);
    }
  }

  return {
    total_places: locais.length,
    total_reviews,
    by_region: [...regioes.values()].map((item) => ({
      ...item,
      avg_rating: item.places_count ? item.rating_sum / item.places_count : 0,
    })),
    criteria_counts,
  };
}

function TelaEstatisticasRegiao({ navigation }) {
  const insets = useSafeAreaInsets();
  const { locais, carregarLocais, carregarEstatisticas } = usePlaces();
  const [statsApi, setStatsApi] = useState(null);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);

  useFocusEffect(
    useCallback(() => {
      let ativo = true;

      async function carregar() {
        setCarregando(true);
        setErro(null);
        try {
          await carregarLocais();
          const stats = await carregarEstatisticas();
          if (ativo) setStatsApi(stats);
        } catch (error) {
          if (ativo) setErro(error.message);
        } finally {
          if (ativo) setCarregando(false);
        }
      }

      carregar();

      return () => {
        ativo = false;
      };
    }, [carregarEstatisticas, carregarLocais])
  );

  const fallback = useMemo(() => calcularFallback(locais), [locais]);
  const apiTemDados = Number(statsApi?.total_places ?? 0) > 0 || Number(statsApi?.total_reviews ?? 0) > 0;
  const stats = apiTemDados ? statsApi : fallback;
  const medias = stats.by_region ?? [];
  const criterios = useMemo(() => {
    return Object.entries(stats.criteria_counts ?? {})
      .map(([criterio, total]) => ({ criterio, label: CRITERIOS[criterio] ?? criterio, total }))
      .sort((a, b) => b.total - a.total);
  }, [stats.criteria_counts]);

  const maxCrit = criterios.length ? criterios[0].total : 1;

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Ionicons name="arrow-back" size={20} color={cores.branco} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Estatísticas por Região</Text>
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}>
        {carregando ? <ActivityIndicator color={cores.primaria} style={{ marginBottom: 14 }} /> : null}
        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <View style={s.summaryGrid}>
          <View style={s.summaryBox}>
            <Text style={s.summaryValue}>{stats.total_places ?? 0}</Text>
            <Text style={s.summaryLabel}>locais</Text>
          </View>
          <View style={s.summaryBox}>
            <Text style={s.summaryValue}>{stats.total_reviews ?? 0}</Text>
            <Text style={s.summaryLabel}>avaliações</Text>
          </View>
        </View>

        <Text style={s.section}>Desempenho médio por região</Text>
        <View style={s.card}>
          {medias.length ? (
            medias.map((m) => (
              <Barra
                key={m.region}
                label={m.region}
                value={Number(m.avg_rating ?? 0)}
                places={Number(m.places_count ?? 0)}
                reviews={Number(m.reviews_count ?? 0)}
              />
            ))
          ) : (
            <Text style={s.emptyText}>Nenhum local cadastrado ainda.</Text>
          )}
        </View>

        <Text style={s.section}>Critérios mais encontrados</Text>
        <View style={s.card}>
          {criterios.length ? (
            <View style={s.grafico}>
              {criterios.map((c) => (
                <Coluna key={c.criterio} label={c.label} value={c.total} max={maxCrit} />
              ))}
            </View>
          ) : (
            <Text style={s.emptyText}>Nenhuma avaliação com checklist ainda.</Text>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: cores.branco, fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  erro: { color: cores.critico, marginBottom: 12, lineHeight: 20 },
  summaryGrid: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  summaryBox: { flex: 1, backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.bordaSuave, borderRadius: 12, padding: 12 },
  summaryValue: { color: cores.texto, fontWeight: '800', fontSize: 24 },
  summaryLabel: { color: cores.textoSecundario, marginTop: 2 },
  section: { color: cores.texto, fontSize: 18, fontWeight: '700', marginBottom: 10, marginTop: 6 },
  card: { backgroundColor: cores.superficie, borderWidth: 1, borderColor: cores.bordaSuave, borderRadius: 12, padding: 12, marginBottom: 16 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  rowLabel: { color: cores.texto, fontWeight: '600' },
  rowMeta: { color: cores.textoSecundario, marginTop: 2, fontSize: 11 },
  rowValue: { color: cores.textoSecundario, fontWeight: '700' },
  trilha: { marginTop: 6, backgroundColor: cores.bordaSuave, borderRadius: 999, height: 10, overflow: 'hidden' },
  progresso: { height: 10, borderRadius: 999 },
  grafico: { flexDirection: 'row', alignItems: 'flex-end', minHeight: 170, paddingTop: 12, gap: 4 },
  colunaWrap: { flex: 1, alignItems: 'center', minWidth: 0 },
  coluna: { width: '70%', maxWidth: 24, borderTopLeftRadius: 6, borderTopRightRadius: 6, backgroundColor: cores.primaria },
  colunaValor: { color: cores.texto, marginTop: 4, fontSize: 12, fontWeight: '700' },
  colunaLabel: { color: cores.textoSecundario, marginTop: 2, fontSize: 10, textAlign: 'center', width: '100%' },
  emptyText: { color: cores.textoSecundario, lineHeight: 20 },
});

export default TelaEstatisticasRegiao;
