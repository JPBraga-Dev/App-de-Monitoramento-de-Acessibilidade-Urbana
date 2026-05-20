import { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LOCAIS } from '../data/dadosAcessibilidade';

const GREEN = '#21B06B';
const HEADER = '#1F7D4A';
const BG = '#1F2329';
const CARD = '#232930';
const BORDER = '#4A5563';
const TXT = '#E8E8E8';
const MUTED = '#A7AFB8';
const STAR = '#F1B500';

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
        <Ionicons key={n} name="star" size={14} color={n <= value ? STAR : '#8F98A3'} style={{ marginRight: 2 }} />
      ))}
    </View>
  );
}

function TelaRanking({ route }) {
  const [zona, setZona] = useState('Geral');
  const listaBase = route?.params?.listaBase ?? LOCAIS;

  const lista = useMemo(() => {
    const arr = zona === 'Geral' ? listaBase : listaBase.filter((l) => l.bairro === zona);
    return [...arr].sort((a, b) => b.nota - a.nota);
  }, [zona, listaBase]);

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <Text style={s.headerTitle}>Ranking de Acessibilidade</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <View style={s.row}>
          {['Geral', 'Centro', 'Zona Sul', 'Zona Norte'].map((z) => (
            <Chip key={z} label={z} active={zona === z} onPress={() => setZona(z)} />
          ))}
        </View>

        {lista.map((r, idx) => (
          <View key={r.id} style={[s.rankCard, idx === 0 && { backgroundColor: '#2B2F2A' }]}>
            <Text style={s.rankPos}>#{idx + 1}</Text>
            <View style={{ flex: 1 }}>
              <Text style={s.rankName}>{r.nome}</Text>
              <Text style={s.rankType}>{r.tipo} - {r.bairro}</Text>
              <Stars value={Math.round(r.nota)} />
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ color: r.nota >= 4.5 ? GREEN : '#D8891A', fontWeight: '700', fontSize: 20 }}>
                {r.nota.toFixed(1)}
              </Text>
              <Text style={{ color: '#A8A8A8', fontSize: 12 }}>/5.0</Text>
            </View>
          </View>
        ))}

        {lista.length === 0 ? <Text style={{ color: MUTED, marginTop: 16 }}>Nenhum local nessa regiao.</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { height: 84, backgroundColor: HEADER, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  chip: { borderWidth: 1, borderColor: BORDER, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16 },
  chipActive: { backgroundColor: GREEN, borderColor: GREEN },
  chipText: { color: '#C2C7CD', fontSize: 15 },
  chipTextActive: { color: '#fff', fontWeight: '600' },
  rankCard: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 14,
    backgroundColor: CARD,
    paddingHorizontal: 12,
    paddingVertical: 10,
    flexDirection: 'row',
    gap: 10,
  },
  rankPos: { color: TXT, fontWeight: '700', fontSize: 15, width: 32, marginTop: 2 },
  rankName: { color: TXT, fontWeight: '700', fontSize: 16 },
  rankType: { color: MUTED, fontSize: 12, marginTop: 1 },
});

export default TelaRanking;

