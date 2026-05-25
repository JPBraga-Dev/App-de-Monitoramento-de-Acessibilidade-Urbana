import { useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';

const COORDENADAS_PADRAO = {
  latitude: '-3.7319',
  longitude: '-38.5267',
  regiao: 'Centro',
};

const TIPOS = ['Praça', 'Prédio', 'Estabelecimento', 'Rua'];

function TelaCadastroLocal({ navigation }) {
  const { criarLocal } = usePlaces();
  const [tipo, setTipo] = useState('Estabelecimento');
  const [nome, setNome] = useState('');
  const [endereco, setEndereco] = useState('');
  const [latitude, setLatitude] = useState(COORDENADAS_PADRAO.latitude);
  const [longitude, setLongitude] = useState(COORDENADAS_PADRAO.longitude);
  const [regiao, setRegiao] = useState(COORDENADAS_PADRAO.regiao);
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);

  const atualizarLocalizacao = () => {
    setLatitude(COORDENADAS_PADRAO.latitude);
    setLongitude(COORDENADAS_PADRAO.longitude);
    setRegiao((atual) => atual || COORDENADAS_PADRAO.regiao);
    Alert.alert('Localização preenchida', 'Usamos coordenadas padrão de Fortaleza. Você pode editar latitude e longitude manualmente.');
  };

  const validar = () => {
    if (!nome.trim()) return 'Informe o nome do local.';
    if (!tipo.trim()) return 'Selecione o tipo do local.';
    if (!endereco.trim()) return 'Informe o endereço.';
    if (!regiao.trim()) return 'Informe o bairro ou região.';

    const lat = Number(latitude.replace(',', '.'));
    const lng = Number(longitude.replace(',', '.'));
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) return 'Latitude inválida.';
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) return 'Longitude inválida.';

    return null;
  };

  const continuar = async () => {
    const erroValidacao = validar();
    if (erroValidacao) {
      setErro(erroValidacao);
      return;
    }

    setCarregando(true);
    setErro(null);
    try {
      const local = await criarLocal({
        name: nome.trim(),
        category: tipo,
        address: endereco.trim(),
        latitude: Number(latitude.replace(',', '.')),
        longitude: Number(longitude.replace(',', '.')),
        region_name: regiao.trim(),
        notes: obs.trim() || null,
      });

      navigation.navigate('Avaliar', {
        localId: local.id,
        local,
        refresh: Date.now(),
      });
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregando(false);
    }
  };

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color={cores.branco} />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Registrar Local</Text>
      </View>
      <ScrollView contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
        <Text style={s.block}>Nome do local</Text>
        <TextInput
          value={nome}
          onChangeText={setNome}
          style={s.input}
          placeholder="Ex: Praça da República"
          placeholderTextColor={cores.textoSecundario}
        />

        <Text style={s.block}>Tipo do local</Text>
        <View style={s.typeRow}>
          {TIPOS.map((item) => (
            <TouchableOpacity key={item} style={[s.typeBox, tipo === item && s.typeBoxOn]} onPress={() => setTipo(item)}>
              <Text style={[s.typeText, tipo === item && { color: cores.branco }]} numberOfLines={1}>{item}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={s.geoBox} onPress={atualizarLocalizacao} activeOpacity={0.85}>
          <View>
            <Text style={s.geoLabel}>Localização atual detectada:</Text>
            <Text style={s.geoValue}>{latitude}, {longitude}</Text>
          </View>
          <Text style={s.geoAction}>Atualizar</Text>
        </TouchableOpacity>

        <Text style={s.block}>Endereço</Text>
        <TextInput
          value={endereco}
          onChangeText={setEndereco}
          style={s.input}
          placeholder="Rua, número, bairro"
          placeholderTextColor={cores.textoSecundario}
        />

        <Text style={s.block}>Bairro / região</Text>
        <TextInput
          value={regiao}
          onChangeText={setRegiao}
          style={s.input}
          placeholder="Ex: Centro"
          placeholderTextColor={cores.textoSecundario}
        />

        <View style={s.coordsRow}>
          <View style={s.coordField}>
            <Text style={s.block}>Latitude</Text>
            <TextInput
              value={latitude}
              onChangeText={setLatitude}
              style={s.input}
              keyboardType="decimal-pad"
              placeholder="-3.7319"
              placeholderTextColor={cores.textoSecundario}
            />
          </View>
          <View style={s.coordField}>
            <Text style={s.block}>Longitude</Text>
            <TextInput
              value={longitude}
              onChangeText={setLongitude}
              style={s.input}
              keyboardType="decimal-pad"
              placeholder="-38.5267"
              placeholderTextColor={cores.textoSecundario}
            />
          </View>
        </View>

        <Text style={s.block}>Observações iniciais</Text>
        <TextInput
          value={obs}
          onChangeText={setObs}
          style={[s.input, s.textArea]}
          placeholder="Descreva brevemente o local"
          placeholderTextColor={cores.textoSecundario}
          multiline
        />

        {erro ? <Text style={s.erro}>{erro}</Text> : null}

        <TouchableOpacity style={[s.btn, carregando && s.btnDisabled]} onPress={continuar} disabled={carregando}>
          {carregando ? (
            <ActivityIndicator color={cores.branco} />
          ) : (
            <Text style={s.btnTxt}>CONTINUAR - AVALIAR</Text>
          )}
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: { height: 84, backgroundColor: cores.primariaEscura, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, gap: 12 },
  headerTitle: { color: cores.branco, fontSize: 16, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 24 },
  block: { marginTop: 16, color: cores.texto, fontSize: 18, fontWeight: '700' },
  input: { minHeight: 42, borderWidth: 1, borderColor: cores.borda, borderRadius: 10, backgroundColor: cores.superficie, paddingHorizontal: 10, paddingVertical: 10, color: cores.texto },
  textArea: { minHeight: 86, textAlignVertical: 'top' },
  typeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  typeBox: { minWidth: 130, height: 54, borderRadius: 14, borderWidth: 1, borderColor: cores.borda, backgroundColor: cores.superficie, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 10 },
  typeBoxOn: { backgroundColor: cores.primaria, borderColor: cores.primaria },
  typeText: { color: cores.texto, fontSize: 12, fontWeight: '600' },
  geoBox: {
    marginTop: 14,
    borderWidth: 1,
    borderColor: cores.primaria,
    borderRadius: 12,
    backgroundColor: cores.superficieAtiva,
    paddingHorizontal: 10,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  geoLabel: { color: cores.texto, fontSize: 13 },
  geoValue: { color: cores.texto, fontWeight: '700', fontSize: 13 },
  geoAction: { color: cores.primaria, fontWeight: '700' },
  coordsRow: { flexDirection: 'row', gap: 10 },
  coordField: { flex: 1 },
  erro: { color: cores.critico, marginTop: 14, lineHeight: 20 },
  btn: { marginTop: 24, height: 54, borderRadius: 14, backgroundColor: cores.primariaPressionada, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.65 },
  btnTxt: { color: cores.branco, fontSize: 17, fontWeight: '700' },
});

export default TelaCadastroLocal;
