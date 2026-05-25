import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';

const TIPOS = ['Todos', 'Rua', 'Prédio', 'Estabelecimento', 'Praça'];
const REGIOES = ['Todos', 'Centro', 'Zona Sul', 'Zona Norte', 'Zona Leste'];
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

function Chip({ label, active, onPress }) {
  return (
    <TouchableOpacity onPress={onPress} style={[s.chip, active && s.chipActive]} activeOpacity={0.9}>
      <Text style={[s.chipText, active && s.chipTextActive]}>{label}</Text>
    </TouchableOpacity>
  );
}

function TelaBuscarLocais({ navigation }) {
  const { locais, carregando, erro, carregarLocais, buscarLocais } = usePlaces();
  const [resultados, setResultados] = useState([]);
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
  }, [locais]);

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
    } catch {
      // O erro já é exposto pelo contexto abaixo.
    }
  };

  const total = useMemo(() => resultados.length, [resultados]);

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
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={cores.branco} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Buscar Locais</Text>
      </View>

      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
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
          {REGIOES.map((item) => (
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
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { height: 84, backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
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
