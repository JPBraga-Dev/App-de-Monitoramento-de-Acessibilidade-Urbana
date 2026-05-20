import { useState } from 'react';
import { SafeAreaView, View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

const GREEN = '#21B06B';
const HEADER = '#1F7D4A';
const BG = '#1F2329';
const CARD = '#232930';
const TXT = '#E8E8E8';

function TelaCadastroLocal({ navigation }) {
  const [tipo, setTipo] = useState('Estab.');
  const [nome, setNome] = useState('');
  const [endereco, setEndereco] = useState('');
  const [obs, setObs] = useState('');

  return (
    <SafeAreaView style={s.screen}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={20} color="#fff" />
        </TouchableOpacity>
        <Text style={s.headerTitle}>Registrar Local</Text>
      </View>
      <ScrollView contentContainerStyle={s.content}>
        <Text style={s.block}>Nome do local</Text>
        <TextInput value={nome} onChangeText={setNome} style={s.input} placeholder="Ex: Praca da Republica" placeholderTextColor="#A7A7A7" />

        <Text style={s.block}>Tipo do local</Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {['Praca', 'Predio', 'Estab.', 'Rua'].map((i) => (
            <TouchableOpacity key={i} style={[s.typeBox, tipo === i && s.typeBoxOn]} onPress={() => setTipo(i)}>
              <Text style={[s.typeText, tipo === i && { color: '#fff' }]}>{i}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={s.geoBox}>
          <Text style={{ color: '#2D6C4A', fontSize: 13 }}>Localizacao atual detectada:</Text>
          <Text style={{ color: '#2D6C4A', fontWeight: '700', fontSize: 13 }}>-3.7319, -38.5267</Text>
          <Text style={{ color: '#2D9CDB', position: 'absolute', right: 12, top: 14 }}>Atualizar</Text>
        </View>

        <Text style={s.block}>Endereco (opcional)</Text>
        <TextInput value={endereco} onChangeText={setEndereco} style={s.input} placeholder="Rua, numero, bairro" placeholderTextColor="#A7A7A7" />

        <Text style={s.block}>Observacoes iniciais</Text>
        <TextInput value={obs} onChangeText={setObs} style={s.input} placeholder="Descreva brevemente o local" placeholderTextColor="#A7A7A7" />

        <TouchableOpacity style={s.btn} onPress={() => navigation.navigate('Avaliar')}>
          <Text style={s.btnTxt}>CONTINUAR -> AVALIAR</Text>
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
  block: { marginTop: 16, color: TXT, fontSize: 18, fontWeight: '700' },
  input: { height: 42, borderWidth: 1, borderColor: '#51606F', borderRadius: 10, backgroundColor: CARD, paddingHorizontal: 10, color: TXT },
  typeBox: { width: 78, height: 66, borderRadius: 14, borderWidth: 1, borderColor: '#51606F', backgroundColor: CARD, justifyContent: 'center', alignItems: 'center' },
  typeBoxOn: { backgroundColor: GREEN, borderColor: GREEN },
  typeText: { color: TXT, fontSize: 11, fontWeight: '500' },
  geoBox: {
    marginTop: 10,
    borderWidth: 1,
    borderColor: GREEN,
    borderRadius: 12,
    backgroundColor: '#1E3B2F',
    paddingHorizontal: 10,
    paddingVertical: 10,
    position: 'relative',
  },
  btn: { marginTop: 24, height: 54, borderRadius: 14, backgroundColor: '#1F8D57', alignItems: 'center', justifyContent: 'center' },
  btnTxt: { color: '#fff', fontSize: 17, fontWeight: '700' },
});

export default TelaCadastroLocal;

