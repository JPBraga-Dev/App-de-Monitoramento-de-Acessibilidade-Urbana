import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';
import { normalizarLocal } from '../services/placesService';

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

function nivelPorNota(nota) {
  if (nota >= 4) return 'acessivel';
  if (nota >= 3) return 'intermediario';
  return 'critico';
}

function corDoNivel(nivel) {
  if (nivel === 'acessivel') return cores.sucesso;
  if (nivel === 'intermediario') return cores.intermediario;
  return cores.critico;
}

function usarPinoVermelho(local) {
  return Number(local.review_count ?? 0) === 0 || Number(local.nota ?? 0) <= 0;
}

function temCriterio(local, criterio) {
  if (Number(local.checklist_counts?.[criterio] ?? 0) > 0) return true;
  const label = criterio === 'ramp' ? 'Rampa' : 'Calcada';
  return local.criterios?.includes(label);
}

function TelaInicial({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);
  const { locais, carregando, erro, carregarLocais } = usePlaces();
  const localParam = useMemo(() => normalizarLocal(route?.params?.local), [route?.params?.local]);
  const [filtro, setFiltro] = useState('todos');
  const [localSelecionado, setLocalSelecionado] = useState(localParam);

  useFocusEffect(
    useCallback(() => {
      carregarLocais().catch(() => {});
    }, [carregarLocais, route?.params?.refresh])
  );

  const base = useMemo(() => {
    const todos = localParam ? [localParam, ...locais] : locais;
    const vistos = new Set();
    return todos
      .filter((local) => {
        if (!local?.id || vistos.has(String(local.id))) return false;
        vistos.add(String(local.id));
        return local.latitude != null && local.longitude != null;
      })
      .map((local) => ({ ...local, nivel: nivelPorNota(local.nota) }));
  }, [localParam, locais]);

  const locaisFiltrados = useMemo(() => {
    if (filtro === 'rampas') return base.filter((local) => temCriterio(local, 'ramp'));
    if (filtro === 'calcadas') return base.filter((local) => temCriterio(local, 'sidewalk'));
    if (filtro === '4estrelas') return base.filter((local) => local.nota >= 4);
    return base;
  }, [filtro, base]);

  const centralizarLocal = useCallback((local) => {
    if (local?.latitude == null || local?.longitude == null) return;
    mapRef.current?.animateToRegion(
      {
        latitude: local.latitude,
        longitude: local.longitude,
        latitudeDelta: 0.02,
        longitudeDelta: 0.02,
      },
      450
    );
  }, []);

  useEffect(() => {
    const focusLocalId = route?.params?.focusLocalId ?? localParam?.id;
    if (!focusLocalId) return;
    const local = base.find((item) => String(item.id) === String(focusLocalId)) ?? localParam;
    if (local) {
      setLocalSelecionado(local);
      centralizarLocal(local);
    }
  }, [base, centralizarLocal, localParam, route?.params?.focusLocalId, route?.params?.refresh]);

  const mostrarDetalhes = (local) => {
    Alert.alert(
      local.nome,
      [
        `Tipo: ${local.tipo}`,
        `Regiao: ${local.bairro}`,
        `Endereco: ${local.endereco}`,
        `Nota media: ${local.nota.toFixed(1)} (${local.review_count} avaliacoes)`,
      ].join('\n')
    );
  };

  return (
    <View style={s.container}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <Text style={s.headerTitulo}>Mapa de Acessibilidade</Text>
      </View>

      <View style={s.mapaWrapper}>
        <MapView ref={mapRef} provider={PROVIDER_DEFAULT} style={s.mapa} initialRegion={REGIAO_INICIAL}>
          {locaisFiltrados.map((p) => (
            <Marker
              key={String(p.id)}
              coordinate={{ latitude: p.latitude, longitude: p.longitude }}
              title={p.nome}
              description={`Nota media: ${p.nota.toFixed(1)}`}
              pinColor={usarPinoVermelho(p) ? cores.critico : undefined}
              onPress={() => {
                setLocalSelecionado(p);
                centralizarLocal(p);
              }}>
              {!usarPinoVermelho(p) ? (
                <View style={[s.marker, { backgroundColor: corDoNivel(p.nivel) }]}>
                  <MaterialCommunityIcons
                    name={p.nivel === 'critico' ? 'alert' : p.nivel === 'intermediario' ? 'map-marker-radius' : 'check'}
                    size={14}
                    color={cores.branco}
                  />
                </View>
              ) : null}
            </Marker>
          ))}
        </MapView>
        {carregando ? <ActivityIndicator color={cores.primaria} style={s.loadingMapa} /> : null}
        {!carregando && !locaisFiltrados.length ? <Text style={s.emptyMapa}>Nenhum local com coordenadas para este filtro.</Text> : null}
      </View>

      {localSelecionado ? (
        <View style={s.selectedCard}>
          <View style={{ flex: 1 }}>
            <Text style={s.selectedTitle}>{localSelecionado.nome}</Text>
            <Text style={s.selectedSub}>{localSelecionado.tipo} - {localSelecionado.bairro}</Text>
            <Text style={s.selectedSub}>Nota {localSelecionado.nota.toFixed(1)} / 5.0</Text>
          </View>
          <View style={s.selectedActions}>
            <TouchableOpacity style={s.smallBtn} onPress={() => navigation.navigate('Avaliar', { localId: localSelecionado.id, local: localSelecionado })}>
              <Text style={s.smallBtnText}>Avaliar</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.smallBtnGhost} onPress={() => mostrarDetalhes(localSelecionado)}>
              <Text style={s.smallBtnGhostText}>Detalhes</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      <View style={s.filtros}>
        {FILTROS.map((f) => (
          <TouchableOpacity key={f.id} onPress={() => setFiltro(f.id)} style={[s.filtroChip, filtro === f.id && s.filtroChipAtivo]}>
            <Text style={[s.filtroTexto, filtro === f.id && s.filtroTextoAtivo]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {erro ? <Text style={s.erro}>{erro}</Text> : null}

      <View style={s.legenda}>
        <View style={s.legendaItem}>
          <View style={[s.legendaBolinha, { backgroundColor: cores.sucesso }]} />
          <Text style={s.legendaTexto}>Acessivel</Text>
        </View>
        <View style={s.legendaItem}>
          <View style={[s.legendaBolinha, { backgroundColor: cores.intermediario }]} />
          <Text style={s.legendaTexto}>Intermediario</Text>
        </View>
        <View style={s.legendaItem}>
          <View style={[s.legendaBolinha, { backgroundColor: cores.critico }]} />
          <Text style={s.legendaTexto}>Critico</Text>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: cores.fundo },
  header: { backgroundColor: cores.primariaEscura, paddingBottom: 14, paddingHorizontal: 20 },
  headerTitulo: { color: cores.branco, fontSize: 20, fontWeight: 'bold', textAlign: 'center' },
  mapaWrapper: { flex: 1, backgroundColor: cores.fundo, justifyContent: 'center' },
  mapa: { flex: 1 },
  loadingMapa: { position: 'absolute', alignSelf: 'center' },
  emptyMapa: { position: 'absolute', alignSelf: 'center', color: cores.texto, backgroundColor: cores.superficie, padding: 10, borderRadius: 10 },
  marker: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: cores.branco,
  },
  selectedCard: {
    backgroundColor: cores.superficie,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: cores.bordaSuave,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
  },
  selectedTitle: { color: cores.texto, fontWeight: '800', fontSize: 15 },
  selectedSub: { color: cores.textoSecundario, marginTop: 2, fontSize: 12 },
  selectedActions: { gap: 8, alignItems: 'flex-end', justifyContent: 'center' },
  smallBtn: { backgroundColor: cores.primaria, borderRadius: 9, paddingVertical: 7, paddingHorizontal: 10 },
  smallBtnText: { color: cores.branco, fontSize: 12, fontWeight: '700' },
  smallBtnGhost: { borderWidth: 1, borderColor: cores.borda, borderRadius: 9, paddingVertical: 7, paddingHorizontal: 10 },
  smallBtnGhostText: { color: cores.texto, fontSize: 12, fontWeight: '700' },
  filtros: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 12,
    gap: 8,
    flexWrap: 'wrap',
    backgroundColor: cores.fundo,
    borderTopWidth: 1,
    borderTopColor: cores.bordaSuave,
  },
  filtroChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: cores.borda,
    backgroundColor: cores.superficie,
  },
  filtroChipAtivo: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  filtroTexto: { color: cores.texto, fontSize: 13, fontWeight: '600' },
  filtroTextoAtivo: { color: cores.branco },
  erro: { color: cores.critico, paddingHorizontal: 16, paddingBottom: 8 },
  legenda: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingBottom: 12,
    gap: 12,
    flexWrap: 'wrap',
    backgroundColor: cores.fundo,
  },
  legendaItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendaBolinha: { width: 10, height: 10, borderRadius: 5 },
  legendaTexto: { fontSize: 12, color: cores.textoSecundario },
});

export default TelaInicial;
