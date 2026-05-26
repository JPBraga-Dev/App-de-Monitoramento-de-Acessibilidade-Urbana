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
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { cores } from '../theme/styles';
import { usePlaces } from '../contexts/PlacesContext';

const LIMITES_FORTALEZA = {
  minLat: -3.92,
  maxLat: -3.65,
  minLng: -38.65,
  maxLng: -38.38,
};

const TIPOS = ['Praça', 'Prédio', 'Estabelecimento', 'Rua'];
const MAP_PROVIDER = PROVIDER_DEFAULT;
const REGIAO_FORTALEZA = {
  latitude: -3.7319,
  longitude: -38.5267,
  latitudeDelta: 0.08,
  longitudeDelta: 0.08,
};

function coordenadasDentroDeFortaleza(lat, lng) {
  return (
    lat >= LIMITES_FORTALEZA.minLat &&
    lat <= LIMITES_FORTALEZA.maxLat &&
    lng >= LIMITES_FORTALEZA.minLng &&
    lng <= LIMITES_FORTALEZA.maxLng
  );
}

function montarEndereco(info) {
  if (info.displayName) {
    return info.displayName
      .split(',')
      .map((parte) => parte.trim())
      .filter(Boolean)
      .slice(0, 4)
      .join(', ');
  }

  return [
    info.street || info.road,
    info.streetNumber || info.house_number,
    info.district || info.suburb || info.neighbourhood,
    info.city || info.town || info.municipality,
  ]
    .filter(Boolean)
    .join(', ');
}

function TelaCadastroLocal({ navigation }) {
  const { criarLocal } = usePlaces();
  const [tipo, setTipo] = useState('Estabelecimento');
  const [nome, setNome] = useState('');
  const [endereco, setEndereco] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [regiao, setRegiao] = useState('');
  const [obs, setObs] = useState('');
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [carregandoLocalizacao, setCarregandoLocalizacao] = useState(false);
  const [regiaoMapa, setRegiaoMapa] = useState(REGIAO_FORTALEZA);
  const [mapaAberto, setMapaAberto] = useState(false);

  const buscarEnderecoOpenStreetMap = async (lat, lng) => {
    const params = new URLSearchParams({
      lat: String(lat),
      lon: String(lng),
      format: 'json',
      addressdetails: '1',
    });
    const resposta = await fetch(`https://nominatim.openstreetmap.org/reverse?${params.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AcessibilidadeUrbana/1.0',
      },
    });
    const dados = await resposta.json();
    const address = dados?.address ?? {};

    return {
      street: address.road || address.pedestrian || address.footway,
      streetNumber: address.house_number,
      district: address.suburb || address.neighbourhood || address.city_district,
      city: address.city || address.town || address.municipality,
      displayName: dados?.display_name,
    };
  };

  const preencherEnderecoPorCoordenada = async (lat, lng) => {
    let info = null;

    try {
      info = await buscarEnderecoOpenStreetMap(lat, lng);
    } catch {
      info = null;
    }

    if (!info || (!info.street && !info.district)) {
      try {
        [info] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
      } catch {
        info = null;
      }
    }

    if (!info) return;

    const enderecoEncontrado = montarEndereco(info);
    const bairroEncontrado = info.district || info.suburb || info.neighbourhood;

    if (enderecoEncontrado) setEndereco(enderecoEncontrado);
    if (bairroEncontrado) setRegiao(bairroEncontrado);
  };

  const aplicarCoordenadas = async (lat, lng, preencherEndereco = true) => {
    setLatitude(lat.toFixed(6));
    setLongitude(lng.toFixed(6));
    setRegiaoMapa({
      latitude: lat,
      longitude: lng,
      latitudeDelta: 0.01,
      longitudeDelta: 0.01,
    });

    if (preencherEndereco) {
      await preencherEnderecoPorCoordenada(lat, lng);
    }
  };

  const confirmarCentroDoMapa = async () => {
    const lat = regiaoMapa.latitude;
    const lng = regiaoMapa.longitude;

    if (!coordenadasDentroDeFortaleza(lat, lng)) {
      setErro('Selecione um ponto dentro de Fortaleza.');
      return;
    }

    setErro(null);
    setCarregandoLocalizacao(true);
    try {
      await aplicarCoordenadas(lat, lng, true);
      setMapaAberto(false);
    } finally {
      setCarregandoLocalizacao(false);
    }
  };

  const pedirPermissaoLocalizacao = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      throw new Error('Permita o acesso à localização para capturar as coordenadas do local.');
    }
  };

  const usarLocalizacaoAtual = async () => {
    setCarregandoLocalizacao(true);
    setErro(null);

    try {
      await pedirPermissaoLocalizacao();
      const posicao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });
      const lat = posicao.coords.latitude;
      const lng = posicao.coords.longitude;

      if (!coordenadasDentroDeFortaleza(lat, lng)) {
        throw new Error('A localização encontrada parece estar fora de Fortaleza.');
      }

      await aplicarCoordenadas(lat, lng, true);
      setMapaAberto(true);
      Alert.alert('Localização capturada', 'Endereço e coordenadas foram preenchidos automaticamente.');
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregandoLocalizacao(false);
    }
  };

  const buscarCoordenadasOpenStreetMap = async (consulta) => {
    const params = new URLSearchParams({
      q: consulta,
      format: 'json',
      limit: '1',
      countrycodes: 'br',
      addressdetails: '1',
      viewbox: '-38.65,-3.65,-38.38,-3.92',
      bounded: '1',
    });
    const resposta = await fetch(`https://nominatim.openstreetmap.org/search?${params.toString()}`, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'AcessibilidadeUrbana/1.0',
      },
    });
    const dados = await resposta.json();
    const primeiro = Array.isArray(dados) ? dados[0] : null;
    if (!primeiro) return null;

    return {
      latitude: Number(primeiro.lat),
      longitude: Number(primeiro.lon),
    };
  };

  const buscarCoordenadasPorEndereco = async () => {
    if (!endereco.trim()) {
      setErro('Informe o endereço antes de buscar no mapa.');
      return;
    }

    setCarregandoLocalizacao(true);
    setErro(null);

    try {
      await pedirPermissaoLocalizacao();
      const partesConsulta = [endereco.trim(), regiao.trim(), 'Fortaleza', 'Ceará', 'Brasil'].filter(Boolean);
      let [resultado] = await Location.geocodeAsync(partesConsulta.join(', '));

      if (!resultado) {
        resultado = await buscarCoordenadasOpenStreetMap(partesConsulta.join(', '));
      }

      if (!resultado) {
        throw new Error('Não encontramos esse endereço no mapa.');
      }

      if (!coordenadasDentroDeFortaleza(resultado.latitude, resultado.longitude)) {
        throw new Error('O endereço encontrado parece estar fora de Fortaleza.');
      }

      await aplicarCoordenadas(resultado.latitude, resultado.longitude, true);
      setMapaAberto(true);
      Alert.alert('Local encontrado', 'Confira o ponto no mapa antes de avaliar o local.');
    } catch (error) {
      setErro(error.message);
    } finally {
      setCarregandoLocalizacao(false);
    }
  };

  const selecionarNoMapa = async ({ nativeEvent }) => {
    const { latitude: lat, longitude: lng } = nativeEvent.coordinate;

    if (!coordenadasDentroDeFortaleza(lat, lng)) {
      setErro('Selecione um ponto dentro de Fortaleza.');
      return;
    }

    setErro(null);
    setCarregandoLocalizacao(true);
    try {
      await aplicarCoordenadas(lat, lng, true);
    } finally {
      setCarregandoLocalizacao(false);
    }
  };

  const validar = () => {
    if (!nome.trim()) return 'Informe o nome do local.';
    if (!tipo.trim()) return 'Selecione o tipo do local.';
    if (!endereco.trim()) return 'Escolha o ponto no mapa para preencher o endereço.';
    if (!regiao.trim()) return 'Escolha o ponto no mapa para preencher o bairro ou região.';
    if (!latitude.trim() || !longitude.trim()) return 'Use o GPS, busque o endereço ou ajuste o ponto no mapa.';

    const lat = Number(latitude.replace(',', '.'));
    const lng = Number(longitude.replace(',', '.'));
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return 'Coordenadas inválidas.';
    if (!coordenadasDentroDeFortaleza(lat, lng)) return 'As coordenadas precisam estar dentro de Fortaleza.';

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

        <Text style={s.block}>Endereço</Text>
        <TextInput
          value={endereco}
          onChangeText={setEndereco}
          style={s.input}
          placeholder="Preenchido automaticamente pelo mapa"
          placeholderTextColor={cores.textoSecundario}
        />

        <Text style={s.block}>Bairro / região</Text>
        <TextInput
          value={regiao}
          onChangeText={setRegiao}
          style={s.input}
          placeholder="Preenchido automaticamente pelo mapa"
          placeholderTextColor={cores.textoSecundario}
        />

        <View style={s.geoBox}>
          <View style={{ flex: 1 }}>
            <Text style={s.geoLabel}>Localização do ponto</Text>
            <Text style={s.geoValue}>
              {latitude && longitude ? 'Coordenadas capturadas automaticamente' : 'Ainda não definida'}
            </Text>
          </View>
          {carregandoLocalizacao ? <ActivityIndicator color={cores.primaria} /> : null}
        </View>

        <View style={s.locationActions}>
          <TouchableOpacity
            style={[s.locationBtn, carregandoLocalizacao && s.btnDisabled]}
            onPress={usarLocalizacaoAtual}
            disabled={carregandoLocalizacao}
            activeOpacity={0.85}>
            <Ionicons name="locate-outline" size={18} color={cores.branco} />
            <Text style={s.locationBtnText}>Usar GPS</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[s.locationBtnGhost, carregandoLocalizacao && s.btnDisabled]}
            onPress={buscarCoordenadasPorEndereco}
            disabled={carregandoLocalizacao}
            activeOpacity={0.85}>
            <Ionicons name="search-outline" size={18} color={cores.primaria} />
            <Text style={s.locationBtnGhostText}>Buscar endereço</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.locationBtnGhost} onPress={() => setMapaAberto(true)} activeOpacity={0.85}>
            <Ionicons name="map-outline" size={18} color={cores.primaria} />
            <Text style={s.locationBtnGhostText}>Marcar no mapa</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={s.mapBox} onPress={() => setMapaAberto(true)} activeOpacity={0.9}>
          <MapView
            provider={MAP_PROVIDER}
            style={s.map}
            initialRegion={REGIAO_FORTALEZA}
            region={regiaoMapa}
            scrollEnabled={false}
            zoomEnabled={false}
            rotateEnabled={false}
            pitchEnabled={false}
            pointerEvents="none">
            {latitude && longitude ? (
              <Marker
                coordinate={{ latitude: Number(latitude), longitude: Number(longitude) }}
                title={nome || 'Local selecionado'}
                description={endereco || 'Ponto escolhido no mapa'}
              />
            ) : null}
          </MapView>
          <View pointerEvents="none" style={s.mapHint}>
            <Ionicons name="map-outline" size={14} color={cores.branco} />
            <Text style={s.mapHintText}>Toque para abrir o mapa e marcar o ponto</Text>
          </View>
        </TouchableOpacity>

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

      <Modal visible={mapaAberto} animationType="slide" onRequestClose={() => setMapaAberto(false)}>
        <SafeAreaView style={s.modalScreen}>
          <View style={s.modalHeader}>
            <TouchableOpacity onPress={() => setMapaAberto(false)} style={s.modalIconBtn}>
              <Ionicons name="close" size={22} color={cores.branco} />
            </TouchableOpacity>
            <Text style={s.modalTitle}>Marcar ponto no mapa</Text>
            <TouchableOpacity onPress={confirmarCentroDoMapa} style={s.modalDoneBtn} disabled={carregandoLocalizacao}>
              {carregandoLocalizacao ? <ActivityIndicator color={cores.branco} /> : <Text style={s.modalDoneText}>OK</Text>}
            </TouchableOpacity>
          </View>
          <MapView
            provider={MAP_PROVIDER}
            style={s.modalMap}
            initialRegion={regiaoMapa}
            region={regiaoMapa}
            onRegionChangeComplete={setRegiaoMapa}
            onPress={selecionarNoMapa}>
            {latitude && longitude ? (
              <Marker
                draggable
                coordinate={{ latitude: Number(latitude), longitude: Number(longitude) }}
                title={nome || 'Local selecionado'}
                description={endereco || 'Arraste para ajustar'}
                onDragEnd={selecionarNoMapa}
              />
            ) : null}
          </MapView>
          <View pointerEvents="none" style={s.centerPin}>
            <Ionicons name="location-sharp" size={42} color={cores.critico} />
          </View>
          <View style={s.modalHint}>
            <Text style={s.modalHintText}>Toque no mapa ou arraste o marcador. Endereço, bairro e coordenadas serão preenchidos automaticamente.</Text>
          </View>
        </SafeAreaView>
      </Modal>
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
  locationActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 10 },
  locationBtn: {
    minHeight: 44,
    borderRadius: 12,
    backgroundColor: cores.primaria,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationBtnText: { color: cores.branco, fontWeight: '700' },
  locationBtnGhost: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: cores.primaria,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  locationBtnGhostText: { color: cores.primaria, fontWeight: '700' },
  mapBox: {
    height: 220,
    marginTop: 14,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    backgroundColor: cores.superficie,
  },
  map: { flex: 1 },
  mapHint: {
    position: 'absolute',
    left: 10,
    right: 10,
    bottom: 10,
    minHeight: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(17, 24, 39, 0.82)',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  mapHintText: { color: cores.branco, fontSize: 12, fontWeight: '700' },
  erro: { color: cores.critico, marginTop: 14, lineHeight: 20 },
  btn: { marginTop: 24, height: 54, borderRadius: 14, backgroundColor: cores.primariaPressionada, alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.65 },
  btnTxt: { color: cores.branco, fontSize: 17, fontWeight: '700' },
  modalScreen: { flex: 1, backgroundColor: cores.fundo },
  modalHeader: {
    minHeight: 64,
    backgroundColor: cores.primariaEscura,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 12,
  },
  modalIconBtn: { width: 42, height: 42, alignItems: 'center', justifyContent: 'center' },
  modalTitle: { flex: 1, color: cores.branco, fontSize: 16, fontWeight: '800' },
  modalDoneBtn: { minWidth: 52, height: 38, borderRadius: 10, backgroundColor: cores.primaria, alignItems: 'center', justifyContent: 'center' },
  modalDoneText: { color: cores.branco, fontWeight: '800' },
  modalMap: { flex: 1 },
  centerPin: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -21,
    marginTop: -42,
  },
  modalHint: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 18,
    borderRadius: 10,
    backgroundColor: 'rgba(17, 24, 39, 0.86)',
    padding: 12,
  },
  modalHintText: { color: cores.branco, fontSize: 13, fontWeight: '700', textAlign: 'center' },
});

export default TelaCadastroLocal;
