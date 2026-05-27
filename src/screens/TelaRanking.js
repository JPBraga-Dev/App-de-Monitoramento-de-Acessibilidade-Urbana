import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';
import { normalizarLocal } from '../services/placesService';

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipActive]} activeOpacity={0.9}>
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function Stars({ value }) {
  return (
    <View style={{ flexDirection: 'row', marginTop: 4 }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons key={n} name="star" size={14} color={n <= value ? cores.estrela : cores.textoSecundario} style={{ marginRight: 2 }} />
      ))}
    </View>
  );
}

const MEDALHAS = {
  0: { cor: '#F1B500', label: '1°', icone: 'trophy' },
  1: { cor: '#C5C9D0', label: '2°', icone: 'medal' },
  2: { cor: '#CD7F32', label: '3°', icone: 'medal' },
};

function Medalha({ posicao }) {
  const m = MEDALHAS[posicao];
  if (!m) return <Text style={s.rankPos}>#{posicao + 1}</Text>;
  return (
    <View style={[s.medalhaWrap, { backgroundColor: m.cor }]}>
      <Ionicons name={m.icone} size={18} color={cores.branco} />
      <Text style={s.medalhaLabel}>{m.label}</Text>
    </View>
  );
}

function TelaRanking({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { locais, carregando, erro, carregarLocais } = usePlaces();
  const [zona, setZona] = useState('Geral');
  const listaBaseParam = useMemo(
    () => (route?.params?.listaBase ?? []).map(normalizarLocal).filter(Boolean),
    [route?.params?.listaBase]
  );

  useFocusEffect(
    useCallback(() => {
      carregarLocais().catch(() => {});
    }, [carregarLocais, route?.params?.refresh])
  );

  const origem = locais.length ? locais : listaBaseParam;
  const zonas = useMemo(() => {
    const nomes = [...new Set(origem.map((local) => local.bairro).filter(Boolean))];
    return ['Geral', ...nomes];
  }, [origem]);

  const lista = useMemo(() => {
    const arr = zona === 'Geral' ? origem : origem.filter((local) => local.bairro === zona);
    return [...arr].sort((a, b) => Number(b.nota ?? 0) - Number(a.nota ?? 0));
  }, [zona, origem]);

  const totaisGerais = useMemo(() => {
    const totalLocais = origem.length;
    const totalAvaliacoes = origem.reduce((acc, l) => acc + Number(l.review_count ?? 0), 0);
    const somaNotas = origem.reduce((acc, l) => acc + Number(l.nota ?? 0), 0);
    const mediaGeral = totalLocais ? somaNotas / totalLocais : 0;
    return { totalLocais, totalAvaliacoes, mediaGeral };
  }, [origem]);

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitle}>Ranking de Acessibilidade</Text>
      </View>
      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]}>
        <View style={s.row}>
          {zonas.map((z) => (
            <Chip key={z} label={z} active={zona === z} onPress={() => setZona(z)} />
          ))}
        </View>

        {carregando && !lista.length ? <ActivityIndicator color={cores.primaria} style={{ marginTop: 20 }} /> : null}
        {erro ? <Text style={s.erro}>{erro}</Text> : null}
        {!carregando && !lista.length ? <Text style={s.emptyText}>Nenhum local nessa região.</Text> : null}

        {lista.map((r, idx) => (
          <TouchableOpacity
            key={r.id}
            activeOpacity={0.88}
            onPress={() => navigation.navigate('DetalheLocal', { localId: r.id, local: r })}
            style={[s.rankCard, idx < 3 && s.rankCardDestaque]}>
            <Medalha posicao={idx} />
            <View style={{ flex: 1 }}>
              <Text style={s.rankName}>{r.nome}</Text>
              <Text style={s.rankType}>{r.tipo} - {r.bairro}</Text>
              <Text style={s.rankRatingLabel}>{`Nota geral ${r.nota.toFixed(1)} / 5.0`}</Text>
              <Stars value={Math.round(r.nota)} />
              <TouchableOpacity style={s.avaliarBtn} onPress={() => navigation.navigate('Avaliar', { localId: r.id, local: r })}>
                <Text style={s.avaliarText}>Avaliar</Text>
              </TouchableOpacity>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: r.nota >= 4.5 ? cores.primaria : cores.aviso, fontWeight: '700', fontSize: 20 }}>
                {r.nota.toFixed(1)}
              </Text>
              <Text style={{ color: cores.textoSecundario, fontSize: 12 }}>/5.0</Text>
              <Text style={s.reviewCount}>{r.review_count} aval.</Text>
            </View>
          </TouchableOpacity>
        ))}

        {lista.length ? (
          <View style={s.rodapeStats}>
            <View style={s.rodapeBox}>
              <Text style={s.rodapeValor}>{totaisGerais.totalLocais}</Text>
              <Text style={s.rodapeLabel}>locais</Text>
            </View>
            <View style={s.rodapeBox}>
              <Text style={s.rodapeValor}>{totaisGerais.totalAvaliacoes}</Text>
              <Text style={s.rodapeLabel}>avaliações</Text>
            </View>
            <View style={s.rodapeBox}>
              <Text style={s.rodapeValor}>{totaisGerais.mediaGeral.toFixed(1)}</Text>
              <Text style={s.rodapeLabel}>nota média</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  headerTitle: { color: cores.branco, fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  chip: { borderWidth: 1, borderColor: cores.borda, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16 },
  chipActive: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  chipText: { color: cores.textoSuave, fontSize: 15 },
  chipTextActive: { color: cores.branco, fontWeight: '600' },
  erro: { color: cores.critico, marginTop: 14, lineHeight: 20 },
  emptyText: { color: cores.textoSecundario, marginTop: 16, lineHeight: 20 },
  rankCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: cores.borda,
    borderRadius: 14,
    backgroundColor: cores.superficie,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    gap: 10,
  },
  rankCardDestaque: { backgroundColor: cores.superficieElevada, borderColor: cores.primaria },
  rankPos: { color: cores.texto, fontWeight: '700', fontSize: 15, width: 36, marginTop: 2, textAlign: 'center' },
  medalhaWrap: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginTop: 2 },
  medalhaLabel: { color: cores.branco, fontSize: 9, fontWeight: '800', marginTop: -2 },
  rodapeStats: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 18,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: cores.bordaSuave,
  },
  rodapeBox: {
    flex: 1,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  rodapeValor: { color: cores.primaria, fontWeight: '800', fontSize: 20 },
  rodapeLabel: { color: cores.textoSecundario, fontSize: 11, marginTop: 2 },
  rankName: { color: cores.texto, fontWeight: '700', fontSize: 16 },
  rankType: { color: cores.textoSecundario, fontSize: 12, marginTop: 1 },
  rankRatingLabel: { color: cores.primaria, fontSize: 12, fontWeight: '700', marginTop: 6 },
  reviewCount: { color: cores.textoSecundario, fontSize: 11, marginTop: 4 },
  avaliarBtn: { marginTop: 10, alignSelf: 'flex-start', borderWidth: 1, borderColor: cores.primaria, borderRadius: 9, paddingVertical: 6, paddingHorizontal: 10 },
  avaliarText: { color: cores.primaria, fontWeight: '700', fontSize: 12 },
});

export default TelaRanking;
