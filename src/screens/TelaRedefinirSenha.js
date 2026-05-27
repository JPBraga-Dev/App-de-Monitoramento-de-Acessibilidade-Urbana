import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import styles, { cores } from '../theme/styles';
import { supabase } from '../services/supabase';
import { useAuth } from '../contexts/AuthContext';

function TelaRedefinirSenha({ navigation, route }) {
  const { sair } = useAuth();
  const code = route?.params?.code;
  const preview = Boolean(route?.params?.preview);
  const [senha, setSenha] = useState('');
  const [confirmar, setConfirmar] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [trocandoCodigo, setTrocandoCodigo] = useState(Boolean(code));
  const [erroCodigo, setErroCodigo] = useState(null);

  useEffect(() => {
    let ativo = true;
    async function trocar() {
      if (!code) return;
      setTrocandoCodigo(true);
      setErroCodigo(null);
      try {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) throw error;
      } catch (e) {
        if (ativo) setErroCodigo(e.message);
      } finally {
        if (ativo) setTrocandoCodigo(false);
      }
    }
    trocar();
    return () => {
      ativo = false;
    };
  }, [code]);

  const handleSalvar = async () => {
    if (!senha || senha.length < 6) {
      Alert.alert('Atenção', 'A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    if (senha !== confirmar) {
      Alert.alert('Atenção', 'As senhas não coincidem.');
      return;
    }
    if (preview) {
      Alert.alert(
        'Modo demonstração',
        'Em produção, o link recebido por e-mail abriria esta tela com um token válido e a senha seria atualizada via Supabase.'
      );
      return;
    }
    setCarregando(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: senha });
      if (error) throw error;
      await sair();
      Alert.alert('Tudo certo', 'Sua senha foi atualizada. Faça login com a nova senha.');
    } catch (e) {
      Alert.alert('Erro ao redefinir senha', e.message);
    } finally {
      setCarregando(false);
    }
  };

  const semCodigo = !code && !preview;
  const erroFatal = semCodigo || erroCodigo;

  return (
    <ScrollView
      style={styles.container_padrao}
      contentContainerStyle={{ paddingBottom: 40 }}
      keyboardShouldPersistTaps="handled">
      <View style={styles.header}>
        <TouchableOpacity style={styles.botao_voltar} onPress={() => navigation.navigate('Login')}>
          <MaterialCommunityIcons name="arrow-left" size={24} color={cores.texto} />
        </TouchableOpacity>
        <Text style={styles.header_titulo}>Redefinir Senha</Text>
      </View>

      <MaterialCommunityIcons
        name="lock-reset"
        size={64}
        color={cores.primaria}
        style={styles.icone_grande}
      />

      {trocandoCodigo ? (
        <View style={{ alignItems: 'center', marginTop: 20 }}>
          <ActivityIndicator size="large" color={cores.primaria} />
          <Text style={[styles.descricao, { marginTop: 12, textAlign: 'center' }]}>
            Validando link de recuperação...
          </Text>
        </View>
      ) : erroFatal ? (
        <>
          <Text style={styles.titulo_secao}>Link inválido</Text>
          <Text style={styles.descricao}>
            {semCodigo
              ? 'Abra esta tela pelo link enviado por e-mail. Caso não tenha recebido, solicite um novo link.'
              : `Não foi possível validar o link: ${erroCodigo}. Solicite um novo link de recuperação.`}
          </Text>
          <TouchableOpacity
            style={styles.botao_primario}
            onPress={() => navigation.navigate('RecuperarSenha')}>
            <Text style={styles.botao_primario_texto}>SOLICITAR NOVO LINK</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <Text style={styles.titulo_secao}>Crie uma nova senha</Text>
          <Text style={styles.descricao}>Escolha uma senha forte que você não use em outros lugares.</Text>

          <View style={styles.campo}>
            <Text style={styles.label}>Nova senha</Text>
            <TextInput
              style={styles.input}
              placeholder="Mínimo 6 caracteres"
              placeholderTextColor={cores.textoSecundario}
              value={senha}
              onChangeText={setSenha}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          </View>

          <View style={styles.campo}>
            <Text style={styles.label}>Confirmar senha</Text>
            <TextInput
              style={styles.input}
              placeholder="Repita a senha"
              placeholderTextColor={cores.textoSecundario}
              value={confirmar}
              onChangeText={setConfirmar}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
            />
          </View>

          <TouchableOpacity
            style={[styles.botao_primario, carregando && styles.botao_primario_desabilitado]}
            onPress={handleSalvar}
            disabled={carregando}>
            <Text style={styles.botao_primario_texto}>{carregando ? 'SALVANDO...' : 'SALVAR NOVA SENHA'}</Text>
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

export default TelaRedefinirSenha;
