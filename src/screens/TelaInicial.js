import { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LOCAIS } from '../data/dadosAcessibilidade';

const FILTROS = [
  { id: 'todos', label: 'Todos' },
  { id: 'rampas', label: 'Rampas' },
  { id: 'calcadas', label: 'Calcadas' },
  { id: '4estrelas', label: '4+ estrelas' },
];

const REGIAO_INICIAL = {
  latitude: -3.7319,
  longitude: -38.5267,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

const CORES = {
  primario: '#21B06B',
  intermediario: '#E67E22',
  critico: '#DC2626',
  fundo: '#F8FAFC',
  textoSec: '#64748B',
  header: '#1F7D4A',
};

function nivelPorNota(nota) {
  if (nota >= 4) return 'acessivel';
  if (nota >= 3) return 'intermediario';
  return 'critico';
}

function corDoNivel(nivel) {
  if (nivel === 'acessivel') return CORES.primario;
  if (nivel === 'intermediario') return CORES.intermediario;
  return CORES.critico;
}

function toMarker(local) {
  const coords = {
    'Shopping Iguatemi Bosque': { latitude: -3.7445, longitude: -38.4822 },
    'Beira-Mar de Fortaleza': { latitude: -3.7202, longitude: -38.5018 },
    'Centro Dragao do Mar': { latitude: -3.7248, longitude: -38.5213 },
    'Terminal Papicu': { latitude: -3.7423, longitude: -38.4838 },
    'Parque do Coco': { latitude: -3.7477, longitude: -38.4914 },
    'Praca do Ferreira': { latitude: -3.728, longitude: -38.527 },
    'Vila do Mar': { latitude: -3.7083, longitude: -38.5678 },
    'CUCA Mondubim': { latitude: -3.7772, longitude: -38.5778 },
  };
  const c = coords[local.nome] ?? REGIAO_INICIAL;
  return {
    ...local,
    ...c,
    nivel: nivelPorNota(local.nota),
  };
}

function TelaInicial() {
  const insets = useSafeAreaInsets();
  const [filtro, setFiltro] = useState('todos');
  const base = useMemo(() => LOCAIS.map(toMarker), []);

  const locais = useMemo(() => {
    if (filtro === 'rampas') return base.filter((l) => l.criterios.includes('Rampa'));
    if (filtro === 'calcadas') return base.filter((l) => l.criterios.includes('Calcada'));
    if (filtro === '4estrelas') return base.filter((l) => l.nota >= 4);
    return base;
  }, [filtro, base]);

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitulo}>Mapa de Acessibilidade</Text>
      </View>

      <View style={s.mapaWrapper}>
        <MapView provider={PROVIDER_DEFAULT} style={s.mapa} initialRegion={REGIAO_INICIAL}>
          {locais.map((p) => (
            <Marker
              key={String(p.id)}
              coordinate={{ latitude: p.latitude, longitude: p.longitude }}
              title={p.nome}
              description={`Nota media: ${p.nota.toFixed(1)}`}>
              <View style={[s.marker, { backgroundColor: corDoNivel(p.nivel) }]}>
                <MaterialCommunityIcons
                  name={p.nivel === 'critico' ? 'alert' : p.nivel === 'intermediario' ? 'map-marker-radius' : 'check'}
                  size={14}
                  color="#fff"
                />
              </View>
            </Marker>
          ))}
        </MapView>
      </View>

      <View style={s.filtros}>
        {FILTROS.map((f) => (
          <TouchableOpacity key={f.id} onPress={() => setFiltro(f.id)} style={[s.filtroChip, filtro === f.id && s.filtroChipAtivo]}>
            <Text style={[s.filtroTexto, filtro === f.id && s.filtroTextoAtivo]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <View style={s.legenda}>
        <View style={s.legendaItem}>
          <View style={[s.legendaBolinha, { backgroundColor: CORES.primario }]} />
          <Text style={s.legendaTexto}>Acessivel</Text>
        </View>
        <View style={s.legendaItem}>
          <View style={[s.legendaBolinha, { backgroundColor: CORES.intermediario }]} />
          <Text style={s.legendaTexto}>Intermediario</Text>
        </View>
        <View style={s.legendaItem}>
          <View style={[s.legendaBolinha, { backgroundColor: CORES.critico }]} />
          <Text style={s.legendaTexto}>Critico</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: CORES.fundo },
  header: { backgroundColor: CORES.header, paddingBottom: 14, paddingHorizontal: 20 },
  headerTitulo: { color: '#fff', fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  mapaWrapper: { flex: 1 },
  mapa: { flex: 1 },
  marker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fff',
  },
  filtros: { flexDirection: 'row', paddingVertical: 12, paddingHorizontal: 12, gap: 8, flexWrap: 'wrap' },
  filtroChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#fff',
  },
  filtroChipAtivo: { backgroundColor: CORES.primario, borderColor: CORES.primario },
  filtroTexto: { color: '#0F172A', fontSize: 13, fontWeight: '600' },
  filtroTextoAtivo: { color: '#fff' },
  legenda: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    flexWrap: 'wrap',
  },
  legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendaBolinha: { width: 10, height: 10, borderRadius: 5 },
  legendaTexto: { fontSize: 12, color: CORES.textoSec },
});

export default TelaInicial;

