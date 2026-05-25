import { useMemo, useState } from 'react';
import { SafeAreaView, View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LOCAIS } from '../data/dadosAcessibilidade';

const GREEN = '#21B06B';
const HEADER = '#1F7D4A';
const BG = '#1F2329';
const CARD = '#232930';
const TXT = '#E8E8E8';
const MUTED = '#A7AFB8';
const STAR = '#F1B500';

function Linha({ id, label, checks, setChecks }) {
  return (
    <TouchableOpacity style={s.checkRow} onPress={() => setChecks((p) => ({ ...p, [id]: !p[id] }))} activeOpacity={0.9}>
      <View style={[s.checkBox, checks[id] && s.checkBoxOn]}>
        {checks[id] ? <Ionicons name="checkmark" size={13} color="#fff" /> : null}
      </View>
      <Text style={s.checkText}>{label}</Text>
    </TouchableOpacity>
  );
}

function TelaAvaliar({ navigation, route }) {
  const localInicial = route?.params?.localNome;
  const localInicialObj = LOCAIS.find((l) => l.nome === localInicial) ?? LOCAIS[0];
  const [localSelecionadoId, setLocalSelecionadoId] = useState(localInicialObj.id);
  const [notaGeral, setNotaGeral] = useState(4);
  const [checks, setChecks] = useState({
    rampa: true,
    calcada: false,
    sinalizacao: false,
    piso: true,
    vaga: true,
    elevador: true,
    banheiro: true,
  });

  const localSelecionado = useMemo(
    () => LOCAIS.find((l) => l.id === localSelecionadoId) ?? LOCAIS[0],
    [localSelecionadoId]
  );
  const totalMarcados = useMemo(() => Object.values(checks).filter(Boolean).length, [checks]);
  const localNome = localSelecionado.nome;
  const localEndereco = `${localSelecionado.tipo} - ${localSelecionado.bairro}`;

  const salvar = () => {
    Alert.alert('Avaliacao salva', `${localNome}\nCriterios atendidos: ${totalMarcados}/7\nNota: ${notaGeral}/5`);
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Avaliacao de Acessibilidade</Text>
      </View>

      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.block}>Selecionar local</Text>
        <View style={s.locaisWrap}>
          {LOCAIS.map((local) => (
            <TouchableOpacity
              key={local.id}
              onPress={() => setLocalSelecionadoId(local.id)}
              style={[s.localChip, localSelecionadoId === local.id && s.localChipAtivo]}>
              <Text style={[s.localChipTexto, localSelecionadoId === local.id && s.localChipTextoAtivo]} numberOfLines={1}>
                {local.nome}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={s.placeTitle}>{localNome}</Text>
        <Text style={s.placeSub}>{localEndereco}</Text>

        <Text style={s.block}>Checklist de Criterios</Text>
        <Linha id="rampa" label="Rampa de acesso" checks={checks} setChecks={setChecks} />
        <Linha id="calcada" label="Calcada regular" checks={checks} setChecks={setChecks} />
        <Linha id="sinalizacao" label="Sinalizacao sonora" checks={checks} setChecks={setChecks} />
        <Linha id="piso" label="Piso tatil" checks={checks} setChecks={setChecks} />
        <Linha id="vaga" label="Vaga para deficiente" checks={checks} setChecks={setChecks} />
        <Linha id="elevador" label="Elevador/plataforma" checks={checks} setChecks={setChecks} />
        <Linha id="banheiro" label="Banheiro acessivel" checks={checks} setChecks={setChecks} />

        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 12 }}>
          <Text style={{ fontWeight: '700', fontSize: 14, marginRight: 8, color: TXT }}>Nota geral:</Text>
          {[1, 2, 3, 4, 5].map((n) => (
            <TouchableOpacity key={n} onPress={() => setNotaGeral(n)}>
              <Ionicons name="star" size={18} color={n <= notaGeral ? STAR : '#A8A8A8'} style={{ marginRight: 3 }} />
            </TouchableOpacity>
          ))}
        </View>

        <Text style={{ marginTop: 8, color: MUTED }}>{`Criterios atendidos: ${totalMarcados} de 7`}</Text>

        <TouchableOpacity style={s.btn} onPress={salvar}>
          <Text style={s.btnTxt}>SALVAR AVALIACAO</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  header: { height: 84, backgroundColor: HEADER, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  headerTitle: { color: '#fff', fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  placeTitle: { fontSize: 17, fontWeight: '700', color: TXT, marginTop: 10 },
  placeSub: { color: MUTED, marginTop: 2, fontSize: 13 },
  block: { marginTop: 16, color: TXT, fontSize: 18, fontWeight: '700' },
  locaisWrap: { marginTop: 8, gap: 8 },
  localChip: {
    borderWidth: 1,
    borderColor: '#3E4650',
    backgroundColor: CARD,
    borderRadius: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
  },
  localChipAtivo: {
    borderColor: GREEN,
    backgroundColor: '#1E3B2F',
  },
  localChipTexto: { color: TXT, fontSize: 13, fontWeight: '600' },
  localChipTextoAtivo: { color: '#D1FAE5' },
  checkRow: {
    height: 42,
    borderWidth: 1,
    borderColor: '#3E4650',
    borderRadius: 12,
    backgroundColor: CARD,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    marginTop: 7,
    gap: 8,
  },
  checkBox: { width: 18, height: 18, borderRadius: 5, borderWidth: 1, borderColor: '#677280', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  checkBoxOn: { backgroundColor: GREEN, borderColor: GREEN },
  checkText: { flex: 1, color: TXT, fontSize: 15 },
  btn: { marginTop: 24, height: 54, borderRadius: 14, backgroundColor: '#1F8D57', alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '700' },
});

export default TelaAvaliar;
