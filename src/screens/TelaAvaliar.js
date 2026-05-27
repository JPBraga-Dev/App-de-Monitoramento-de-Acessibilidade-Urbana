import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';
import { normalizarLocal } from '../services/placesService';

const CHECKLIST = [
  { id: 'ramp', label: 'Rampa de acesso' },
  { id: 'sidewalk', label: 'Calçada regular' },
  { id: 'sound_signaling', label: 'Sinalização sonora' },
  { id: 'tactile_floor', label: 'Piso tátil' },
  { id: 'disabled_parking', label: 'Vaga para PCD' },
  { id: 'elevator', label: 'Elevador/plataforma' },
  { id: 'accessible_bathroom', label: 'Banheiro acessível' },
];

const CHECKS_INICIAIS = {
  ramp: false,
  sidewalk: false,
  sound_signaling: false,
  tactile_floor: false,
  disabled_parking: false,
  elevator: false,
  accessible_bathroom: false,
};

function Linha({ id, label, checks, setChecks }) {
  return (
    <TouchableOpacity style={s.checkRow} onPress={() => setChecks((p) => ({ ...p, [id]: !p[id] }))} activeOpacity={0.9}>
      <View style={[s.checkBox, checks[id] && s.checkBoxOn]}>
        {checks[id] ? <Ionicons name="checkmark" size={13} color={cores.branco} /> : null}
      </View>
      <Text style={s.checkText}>{label}</Text>
    </TouchableOpacity>
  );
}

function TelaAvaliar({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const { locais, carregando: carregandoLocais, carregarLocais, criarAvaliacao } = usePlaces();
  const localParam = useMemo(() => normalizarLocal(route?.params?.local), [route?.params?.local]);
  const localIdParam = route?.params?.localId ?? localParam?.id;
  const [localSelecionadoId, setLocalSelecionadoId] = useState(localIdParam ?? null);
  const [notaGeral, setNotaGeral] = useState(4);
  const [checks, setChecks] = useState(CHECKS_INICIAIS);
  const [comentario, setComentario] = useState('');
  const [erro, setErro] = useState(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (localIdParam) setLocalSelecionadoId(localIdParam);
  }, [localIdParam, route?.params?.refresh]);

  useEffect(() => {
    if (!locais.length) carregarLocais().catch((error) => setErro(error.message));
  }, [carregarLocais, locais.length]);

  const locaisDisponiveis = useMemo(() => {
    const todos = localParam ? [localParam, ...locais] : locais;
    const vistos = new Set();
    return todos.filter((local) => {
      if (!local?.id || vistos.has(String(local.id))) return false;
      vistos.add(String(local.id));
      return true;
    });
  }, [localParam, locais]);

  const localSelecionado = useMemo(
    () => locaisDisponiveis.find((local) => String(local.id) === String(localSelecionadoId)) ?? null,
    [localSelecionadoId, locaisDisponiveis]
  );

  const totalMarcados = useMemo(() => Object.values(checks).filter(Boolean).length, [checks]);

  const salvar = async () => {
    if (!localSelecionado?.id) {
      setErro('Selecione um local para avaliar.');
      return;
    }

    setErro(null);
    setSalvando(true);
    try {
      await criarAvaliacao(localSelecionado.id, {
        rating: notaGeral,
        comment: comentario.trim() || null,
        checklist: checks,
      });
      navigation.navigate('Ranking', { refresh: Date.now(), localId: localSelecionado.id });
    } catch (error) {
      setErro(error.message);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={cores.branco} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Avaliação de Acessibilidade</Text>
      </View>

      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <Text style={s.block}>Selecionar local</Text>
        {carregandoLocais && !locaisDisponiveis.length ? <ActivityIndicator color={cores.primaria} style={{ marginTop: 12 }} /> : null}

        {locaisDisponiveis.length ? (
          <View style={s.locaisWrap}>
            {locaisDisponiveis.map((local) => (
              <TouchableOpacity
                key={local.id}
                onPress={() => setLocalSelecionadoId(local.id)}
                style={[s.localChip, String(localSelecionado?.id) === String(local.id) && s.localChipAtivo]}>
                <Text style={[s.localChipTexto, String(localSelecionado?.id) === String(local.id) && s.localChipTextoAtivo]} numberOfLines={1}>
                  {local.nome}
                </Text>
                <Text style={s.localChipSub} numberOfLines={1}>{local.tipo} - {local.bairro}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : null}

        {!locaisDisponiveis.length && !carregandoLocais ? (
          <View style={s.emptyState}>
            <Ionicons name="map-outline" size={38} color={cores.primaria} />
            <Text style={s.emptyTitle}>Nenhum local para avaliar</Text>
            <Text style={s.emptyText}>Cadastre ou busque um local antes de preencher os critérios de acessibilidade.</Text>
            <View style={s.emptyActions}>
              <TouchableOpacity style={s.emptyBtn} onPress={() => navigation.navigate('CadastroLocal')}>
                <Ionicons name="add-circle-outline" size={18} color={cores.branco} />
                <Text style={s.emptyBtnText}>Cadastrar local</Text>
              </TouchableOpacity>
              <TouchableOpacity style={s.emptyBtnGhost} onPress={() => navigation.navigate('Buscar')}>
                <Ionicons name="search-outline" size={18} color={cores.primaria} />
                <Text style={s.emptyBtnGhostText}>Buscar local</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {localSelecionado ? (
          <>
            <Text style={s.placeTitle}>{localSelecionado.nome}</Text>
            <Text style={s.placeSub}>{localSelecionado.endereco || `${localSelecionado.tipo} - ${localSelecionado.bairro}`}</Text>

            <Text style={s.block}>Checklist de critérios</Text>
            {CHECKLIST.map((item) => (
              <Linha key={item.id} id={item.id} label={item.label} checks={checks} setChecks={setChecks} />
            ))}

            <View style={s.starsRow}>
              <Text style={s.starsLabel}>Nota geral:</Text>
              {[1, 2, 3, 4, 5].map((n) => (
                <TouchableOpacity key={n} onPress={() => setNotaGeral(n)}>
                  <Ionicons name="star" size={22} color={n <= notaGeral ? cores.estrela : cores.textoSecundario} style={{ marginRight: 3 }} />
                </TouchableOpacity>
              ))}
            </View>
            <Text style={s.ratingHelper}>{`Nota selecionada: ${notaGeral}/5`}</Text>

            <Text style={s.summary}>{`Critérios atendidos: ${totalMarcados} de ${CHECKLIST.length}`}</Text>

            <Text style={s.block}>Comentário</Text>
            <TextInput
              value={comentario}
              onChangeText={setComentario}
              style={[s.input, s.textArea]}
              placeholder="Conte algo útil sobre a acessibilidade do local"
              placeholderTextColor={cores.textoSecundario}
              multiline
            />

            {erro ? <Text style={s.erro}>{erro}</Text> : null}

            <TouchableOpacity style={[s.btn, salvando && s.btnDisabled]} onPress={salvar} disabled={salvando}>
              {salvando ? <ActivityIndicator color={cores.branco} /> : <Text style={s.btnTxt}>SALVAR AVALIAÇÃO</Text>}
            </TouchableOpacity>
          </>
        ) : erro ? <Text style={s.erro}>{erro}</Text> : null}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 14, gap: 12 },
  headerTitle: { color: cores.branco, fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  placeTitle: { fontSize: 17, fontWeight: '700', color: cores.texto, marginTop: 14 },
  placeSub: { color: cores.textoSecundario, marginTop: 2, fontSize: 13 },
  block: { marginTop: 16, color: cores.texto, fontSize: 18, fontWeight: '700' },
  locaisWrap: { marginTop: 8, gap: 8 },
  localChip: {
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    backgroundColor: cores.superficie,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  localChipAtivo: {
    borderColor: cores.primaria,
    backgroundColor: cores.superficieAtiva,
  },
  localChipTexto: { color: cores.texto, fontSize: 13, fontWeight: '700' },
  localChipTextoAtivo: { color: cores.branco },
  localChipSub: { color: cores.textoSecundario, marginTop: 2, fontSize: 12 },
  emptyState: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    backgroundColor: cores.superficie,
    padding: 16,
    alignItems: 'center',
  },
  emptyTitle: { color: cores.texto, fontSize: 17, fontWeight: '800', marginTop: 10 },
  emptyText: { color: cores.textoSecundario, marginTop: 8, lineHeight: 20, textAlign: 'center' },
  emptyActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 16, justifyContent: 'center' },
  emptyBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: cores.primaria,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyBtnText: { color: cores.branco, fontWeight: '800' },
  emptyBtnGhost: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cores.primaria,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  emptyBtnGhostText: { color: cores.primaria, fontWeight: '800' },
  checkRow: {
    minHeight: 42,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    backgroundColor: cores.superficie,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 8,
    marginTop: 7,
    gap: 8,
  },
  checkBox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: cores.borda, alignItems: 'center', justifyContent: 'center', backgroundColor: cores.superficieElevada },
  checkBoxOn: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  checkText: { flex: 1, color: cores.texto, fontSize: 15 },
  starsRow: { flexDirection: 'row', alignItems: 'center', marginTop: 14 },
  starsLabel: { fontWeight: '700', fontSize: 14, marginRight: 8, color: cores.texto },
  ratingHelper: { marginTop: 6, color: cores.primaria, fontWeight: '700' },
  summary: { marginTop: 8, color: cores.textoSecundario },
  input: { minHeight: 42, borderWidth: 1, borderColor: cores.borda, borderRadius: 10, backgroundColor: cores.superficie, paddingHorizontal: 10, paddingVertical: 10, color: cores.texto },
  textArea: { minHeight: 88, textAlignVertical: 'top' },
  erro: { color: cores.critico, marginTop: 14, lineHeight: 20 },
  btn: { marginTop: 24, height: 54, borderRadius: 14, backgroundColor: cores.primariaPressionada, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.65 },
  btnTxt: { color: cores.branco, fontSize: 17, fontWeight: '700' },
});

export default TelaAvaliar;
