import { useCallback, useMemo, useState } from 'react';
import { Text, View, TouchableOpacity, Alert, ScrollView, TextInput, StyleSheet } from 'react-native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { cores } from '../theme/styles';
import { useAuth } from '../contexts/AuthContext';
import { usePlaces } from '../contexts/PlacesContext';

function Estrelas({ value }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons
          key={n}
          name="star"
          size={12}
          color={n <= Math.round(value) ? cores.estrela : cores.textoSecundario}
          style={{ marginRight: 1 }}
        />
      ))}
    </View>
  );
}

function TelaHome() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, sair } = useAuth();
  const { locais, carregarLocais } = usePlaces();
  const [busca, setBusca] = useState('');

  const nome = user?.user_metadata?.nome ?? user?.user_metadata?.name ?? user?.email ?? 'usuário';
  const primeiroNome = String(nome).split(' ')[0];

  useFocusEffect(
    useCallback(() => {
      carregarLocais().catch(() => {});
    }, [carregarLocais])
  );

  const totais = useMemo(() => {
    const totalLocais = locais.length;
    const totalAvaliacoes = locais.reduce((acc, l) => acc + Number(l.review_count ?? 0), 0);
    const somaNotas = locais.reduce((acc, l) => acc + Number(l.nota ?? 0), 0);
    const mediaGeral = totalLocais ? somaNotas / totalLocais : 0;
    return { totalLocais, totalAvaliacoes, mediaGeral };
  }, [locais]);

  const recentes = useMemo(() => {
    return [...locais]
      .filter((l) => Number(l.review_count ?? 0) > 0)
      .sort((a, b) => {
        const da = new Date(a.updated_at ?? a.created_at ?? 0).getTime();
        const db = new Date(b.updated_at ?? b.created_at ?? 0).getTime();
        return db - da;
      })
      .slice(0, 4);
  }, [locais]);

  const confirmarSair = () => {
    Alert.alert('Sair', 'Deseja mesmo encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: sair },
    ]);
  };

  const submeterBusca = () => {
    navigation.navigate('Buscar', { busca });
  };

  return (
    <View style={s.screen}>
      <View style={[s.header, { paddingTop: insets.top + 12 }]}>
        <View style={s.logo}>
          <MaterialCommunityIcons name="wheelchair-accessibility" size={26} color={cores.branco} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={s.saudacao}>Olá, {primeiroNome}!</Text>
          <Text style={s.sub}>Bem-vindo ao Acesse Cidade</Text>
        </View>
        <TouchableOpacity onPress={confirmarSair} style={s.sairBtn}>
          <Ionicons name="log-out-outline" size={20} color={cores.branco} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={[s.content, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={s.searchWrap}>
          <Ionicons name="search-outline" size={18} color={cores.primaria} style={{ marginRight: 6 }} />
          <TextInput
            value={busca}
            onChangeText={setBusca}
            placeholder="Buscar local rapidamente..."
            placeholderTextColor={cores.textoSecundario}
            style={s.searchInput}
            returnKeyType="search"
            onSubmitEditing={submeterBusca}
          />
          {busca ? (
            <TouchableOpacity onPress={submeterBusca}>
              <Ionicons name="arrow-forward-circle" size={26} color={cores.primaria} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={s.statsRow}>
          <View style={s.statBox}>
            <Text style={s.statValor}>{totais.totalLocais}</Text>
            <Text style={s.statLabel}>locais</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statValor}>{totais.mediaGeral.toFixed(1)}</Text>
            <Text style={s.statLabel}>nota média</Text>
          </View>
          <View style={s.statBox}>
            <Text style={s.statValor}>{totais.totalAvaliacoes}</Text>
            <Text style={s.statLabel}>avaliações</Text>
          </View>
        </View>

        <View style={s.acoesRow}>
          <TouchableOpacity style={s.acaoBtn} onPress={() => navigation.navigate('CadastroLocal')}>
            <Ionicons name="add-circle-outline" size={20} color={cores.branco} />
            <Text style={s.acaoTexto}>Cadastrar local</Text>
          </TouchableOpacity>
          <TouchableOpacity style={s.acaoBtnGhost} onPress={() => navigation.navigate('Estatisticas')}>
            <Ionicons name="stats-chart-outline" size={20} color={cores.primaria} />
            <Text style={s.acaoTextoGhost}>Estatísticas</Text>
          </TouchableOpacity>
        </View>

        <Text style={s.section}>Avaliados recentemente</Text>
        {recentes.length ? (
          recentes.map((local) => (
            <TouchableOpacity
              key={local.id}
              activeOpacity={0.88}
              style={s.recenteCard}
              onPress={() => navigation.navigate('DetalheLocal', { localId: local.id, local })}>
              <View style={{ flex: 1 }}>
                <Text style={s.recenteNome} numberOfLines={1}>{local.nome}</Text>
                <Text style={s.recenteSub} numberOfLines={1}>{local.tipo} — {local.bairro}</Text>
                <View style={s.recenteNotaRow}>
                  <Estrelas value={local.nota} />
                  <Text style={s.recenteNotaTxt}>{Number(local.nota).toFixed(1)} ({local.review_count})</Text>
                </View>
              </View>
              <Ionicons name="chevron-forward" size={22} color={cores.textoSecundario} />
            </TouchableOpacity>
          ))
        ) : (
          <View style={s.emptyCard}>
            <Ionicons name="information-circle-outline" size={28} color={cores.primaria} />
            <Text style={s.emptyTitulo}>Nenhuma avaliação ainda</Text>
            <Text style={s.emptyTexto}>Cadastre um local e seja o primeiro a avaliá-lo.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: cores.fundo },
  header: {
    backgroundColor: cores.primariaEscura,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    gap: 12,
  },
  logo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saudacao: { color: cores.branco, fontSize: 18, fontWeight: '800' },
  sub: { color: cores.branco, opacity: 0.85, fontSize: 12, marginTop: 2 },
  sairBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16 },
  searchWrap: {
    height: 50,
    borderWidth: 2,
    borderColor: cores.primaria,
    borderRadius: 24,
    paddingHorizontal: 14,
    backgroundColor: cores.superficie,
    flexDirection: 'row',
    alignItems: 'center',
  },
  searchInput: { flex: 1, color: cores.texto, fontSize: 15 },
  statsRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  statBox: {
    flex: 1,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  statValor: { color: cores.primaria, fontWeight: '800', fontSize: 22 },
  statLabel: { color: cores.textoSecundario, fontSize: 11, marginTop: 2 },
  acoesRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  acaoBtn: {
    flex: 1,
    backgroundColor: cores.primaria,
    borderRadius: 14,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  acaoTexto: { color: cores.branco, fontWeight: '800', fontSize: 14 },
  acaoBtnGhost: {
    flex: 1,
    borderWidth: 1,
    borderColor: cores.primaria,
    borderRadius: 14,
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  acaoTextoGhost: { color: cores.primaria, fontWeight: '800', fontSize: 14 },
  section: { color: cores.texto, fontSize: 18, fontWeight: '700', marginTop: 22, marginBottom: 10 },
  recenteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    gap: 10,
  },
  recenteNome: { color: cores.texto, fontWeight: '700', fontSize: 14 },
  recenteSub: { color: cores.textoSecundario, fontSize: 12, marginTop: 2 },
  recenteNotaRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  recenteNotaTxt: { color: cores.primaria, fontWeight: '700', fontSize: 12 },
  emptyCard: {
    borderWidth: 1,
    borderColor: cores.bordaSuave,
    borderRadius: 12,
    backgroundColor: cores.superficie,
    padding: 16,
    alignItems: 'center',
  },
  emptyTitulo: { color: cores.texto, fontWeight: '800', fontSize: 15, marginTop: 8 },
  emptyTexto: { color: cores.textoSecundario, marginTop: 6, textAlign: 'center', lineHeight: 18 },
});

export default TelaHome;
