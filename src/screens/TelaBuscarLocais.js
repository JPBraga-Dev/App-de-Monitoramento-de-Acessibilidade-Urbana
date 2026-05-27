import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';

const TIPOS = ['Todos', 'Rua', 'Prédio', 'Estabelecimento', 'Praça'];
const NOTAS = [
  { label: 'Todas', value: '' },
  { label: '1+', value: 1 },
  { label: '2+', value: 2 },
  { label: '3+', value: 3 },
  { label: '4+', value: 4 },
];
const CRITERIOS = [
  { label: 'Todos', value: '' },
  { label: 'Rampa', value: 'ramp' },
  { label: 'Calçada', value: 'sidewalk' },
  { label: 'Sinalização', value: 'sound_signaling' },
  { label: 'Elevador', value: 'elevator' },
];
const MAP_PROVIDER = PROVIDER_DEFAULT;
const REGIAO_FORTALEZA = {
  latitude: -3.7319,
  longitude: -38.5267,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipActive]} activeOpacity={0.9}>
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function TelaBuscarLocais({ navigation }) {
  const insets = useSafeAreaInsets();
  const { locais, carregando, erro, carregarLocais, buscarLocais } = usePlaces();
  const [resultados, setResultados] = useState([]);
  const [localMapa, setLocalMapa] = useState(null);
  const [filtros, setFiltros] = useState({
    busca: '',
    tipo: 'Todos',
    bairro: 'Todos',
    nota: '',
    criterio: '',
  });

  useEffect(() => {
    if (!locais.length) {
      carregarLocais().catch(() => {});
    }
  }, [carregarLocais, locais.length]);

  useEffect(() => {
    setResultados(locais);
    setLocalMapa(null);
  }, [locais]);

  useEffect(() => {
    const timer = setTimeout(() => {
      aplicarFiltros();
    }, 350);

    return () => clearTimeout(timer);
  }, [filtros]);

  const aplicarFiltros = async () => {
    try {
      const filtrados = await buscarLocais({
        search: filtros.busca,
        category: filtros.tipo === 'Todos' ? '' : filtros.tipo,
        region: filtros.bairro === 'Todos' ? '' : filtros.bairro,
        min_rating: filtros.nota,
        criterion: filtros.criterio,
      });
      setResultados(filtrados);
      setLocalMapa(null);
    } catch {
      // O erro ja e exposto pelo contexto abaixo.
    }
  };

  const total = useMemo(() => resultados.length, [resultados]);
  const resultadosComMapa = useMemo(
    () => resultados.filter((local) => local.latitude != null && local.longitude != null),
    [resultados]
  );
  const regioesDisponiveis = useMemo(() => {
    const nomes = locais
      .map((local) => String(local.bairro ?? '').trim())
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b, 'pt-BR'));

    return ['Todos', ...Array.from(new Set(nomes))];
  }, [locais]);

  const mostrarDetalhes = (local) => {
    Alert.alert(
      local.nome,
      [
        `Tipo: ${local.tipo}`,
        `Região: ${local.bairro}`,
        `Endereço: ${local.endereco}`,
        `Nota média: ${local.nota.toFixed(1)} (${local.review_count} avaliações)`,
        local.criterios?.length ? `Critérios: ${local.criterios.join(', ')}` : 'Sem critérios avaliados ainda.',
      ].join('\n')
    );
  };

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={cores.branco} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Buscar Locais</Text>
      </View>

      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={s.searchWrap}>
          <Ionicons name="search-outline" size={18} color={cores.primaria} style={{ marginRight: 6 }} />
          <TextInput
            value={filtros.busca}
            onChangeText={(t) => setFiltros((p) => ({ ...p, busca: t }))}
            placeholder="Ex: Praça do Ferreira..."
            placeholderTextColor={cores.textoSecundario}
            style={s.searchInput}
            returnKeyType="search"
            onSubmitEditing={aplicarFiltros}
          />
        </View>

        <Text style={s.block}>Tipo de local</Text>
        <View style={s.row}>
          {TIPOS.map((item) => (
            <Chip key={item} label={item} active={filtros.tipo === item} onPress={() => setFiltros((p) => ({ ...p, tipo: item }))} />
          ))}
        </View>

        <Text style={s.block}>Bairro / região</Text>
        <View style={s.row}>
          {regioesDisponiveis.map((item) => (
            <Chip key={item} label={item} active={filtros.bairro === item} onPress={() => setFiltros((p) => ({ ...p, bairro: item }))} />
          ))}
        </View>

        <Text style={s.block}>Nota mínima</Text>
        <View style={s.row}>
          {NOTAS.map((item) => (
            <Chip key={item.label} label={item.label} active={filtros.nota === item.value} onPress={() => setFiltros((p) => ({ ...p, nota: item.value }))} />
          ))}
        </View>

        <Text style={s.block}>Critério</Text>
        <View style={s.row}>
          {CRITERIOS.map((item) => (
            <Chip key={item.label} label={item.label} active={filtros.criterio === item.value} onPress={() => setFiltros((p) => ({ ...p, criterio: item.value }))} />
          ))}
        </View>

        <TouchableOpacity style={[s.btn, carregando && s.btnDisabled]} onPress={aplicarFiltros} disabled={carregando}>
          {carregando ? <ActivityIndicator color={cores.branco} /> : <Text style={s.btnTxt}>APLICAR FILTROS ({total})</Text>}
        </TouchableOpacity>

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <Text style={s.resultTitle}>Resultados</Text>
        {carregando && !resultados.length ? <ActivityIndicator color={cores.primaria} style={{ marginTop: 16 }} /> : null}
        {!carregando && !resultados.length ? <Text style={s.emptyText}>Nenhum local encontrado com os filtros atuais.</Text> : null}

        {resultadosComMapa.length ? (
          <View style={s.mapBox}>
            <MapView provider={MAP_PROVIDER} style={s.map} initialRegion={REGIAO_FORTALEZA}>
              {resultadosComMapa.map((local) => (
                <Marker
                  key={String(local.id)}
                  coordinate={{ latitude: local.latitude, longitude: local.longitude }}
                  title={local.nome}
                  description={local.endereco}
                  onPress={() => setLocalMapa(local)}
                />
              ))}
            </MapView>
            {localMapa ? (
              <View style={s.mapSelected}>
                <View style={{ flex: 1 }}>
                  <Text style={s.mapSelectedTitle} numberOfLines={1}>{localMapa.nome}</Text>
                  <Text style={s.mapSelectedSub} numberOfLines={1}>{localMapa.endereco}</Text>
                </View>
                <TouchableOpacity style={s.mapSelectedBtn} onPress={() => navigation.navigate('Mapa', { focusLocalId: localMapa.id, local: localMapa })}>
                  <Text style={s.mapSelectedBtnText}>Abrir</Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </View>
        ) : null}

        {resultados.map((local) => (
          <View key={local.id} style={s.resultCard}>
            <View style={{ flex: 1 }}>
              <Text style={s.resultName}>{local.nome}</Text>
              <Text style={s.resultSub}>{local.tipo} - {local.bairro}</Text>
              <Text style={s.resultAddress} numberOfLines={2}>{local.endereco}</Text>
              <Text style={s.resultRating}>Nota {local.nota.toFixed(1)} / 5.0 - {local.review_count} avaliações</Text>
            </View>
            <View style={s.actionRow}>
              <TouchableOpacity style={s.actionBtn} onPress={() => navigation.navigate('Avaliar', { localId: local.id, local })}>
                <Text style={s.actionText}>Avaliar</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.actionBtn} onPress={() => navigation.navigate('Mapa', { focusLocalId: local.id, local })}>
                <Text style={s.actionText}>Ver no mapa</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.actionBtnGhost} onPress={() => mostrarDetalhes(local)}>
                <Text style={s.actionTextGhost}>Detalhes</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  headerTitle: { color: cores.branco, fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  searchWrap: {
    height: 52,
    borderWidth: 2,
    borderColor: cores.primaria,
    borderRadius: 24,
    paddingHorizontal: 12,
    backgroundColor: cores.superficie,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: { flex: 1, color: cores.texto, fontSize: 15 },
  block: { marginTop: 16, color: cores.texto, fontSize: 18, fontWeight: '700' },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 8 },
  chip: { borderWidth: 1, borderColor: cores.borda, borderRadius: 20, paddingVertical: 8, paddingHorizontal: 16 },
  chipActive: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  chipText: { color: cores.textoSuave, fontSize: 15 },
  chipTextActive: { color: cores.branco, fontWeight: '600' },
  btn: { marginTop: 24, height: 54, borderRadius: 14, backgroundColor: cores.primariaPressionada, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.65 },
  btnTxt: { color: cores.branco, fontSize: 17, fontWeight: '700' },
  erro: { color: cores.critico, marginTop: 14, lineHeight: 20 },
  resultTitle: { marginTop: 24, color: cores.texto, fontSize: 19, fontWeight: '800' },
  emptyText: { color: cores.textoSecundario, marginTop: 12, lineHeight: 20 },
  mapBox: {
    height: 230,
    marginTop: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    backgroundColor: cores.superficie,
  },
  map: { flex: 1 },
  mapSelected: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    minHeight: 52,
    borderRadius: 10,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  mapSelectedTitle: { color: cores.texto, fontSize: 13, fontWeight: '800' },
  mapSelectedSub: { color: cores.textoSecundario, fontSize: 12, marginTop: 2 },
  mapSelectedBtn: { backgroundColor: cores.primaria, borderRadius: 9, paddingVertical: 8, paddingHorizontal: 12 },
  mapSelectedBtnText: { color: cores.branco, fontSize: 12, fontWeight: '800' },
  resultCard: {
    marginTop: 12,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    backgroundColor: cores.superficie,
    padding: 12,
  },
  resultName: { color: cores.texto, fontSize: 16, fontWeight: '800' },
  resultSub: { color: cores.textoSecundario, marginTop: 2, fontSize: 13 },
  resultAddress: { color: cores.textoSuave, marginTop: 6, fontSize: 13 },
  resultRating: { color: cores.primaria, marginTop: 6, fontSize: 13, fontWeight: '700' },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 },
  actionBtn: { backgroundColor: cores.primaria, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10 },
  actionText: { color: cores.branco, fontWeight: '700', fontSize: 12 },
  actionBtnGhost: { borderWidth: 1, borderColor: cores.borda, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 10 },
  actionTextGhost: { color: cores.texto, fontWeight: '700', fontSize: 12 },
});

export default TelaBuscarLocais;
