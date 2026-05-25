import { Text, View, TouchableOpacity, Alert } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import styles, { cores } from '../theme/styles';
import { useAuth } from '../contexts/AuthContext';

function TelaHome() {
  const { user, sair } = useAuth();
  const navigation = useNavigation();
  const nome = user?.user_metadata?.nome ?? user?.user_metadata?.name ?? user?.name ?? user?.email ?? 'usuário';

  const confirmarSair = () => {
    Alert.alert('Sair', 'Deseja mesmo encerrar a sessão?', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Sair', style: 'destructive', onPress: sair },
    ]);
  };

  return (
    <View style={styles.container_centralizado}>
      <View style={styles.logo_circulo}>
        <MaterialCommunityIcons name="wheelchair-accessibility" size={56} color={cores.branco} />
      </View>
      <Text style={styles.logo_titulo}>Acesse Cidade</Text>

      <Text style={[styles.descricao, { textAlign: 'center', fontSize: 16 }]}>Olá, {nome}!</Text>

      <TouchableOpacity style={styles.botao_primario} onPress={() => navigation.navigate('Buscar')}>
        <Text style={styles.botao_primario_texto}>BUSCAR LOCAIS</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao_primario} onPress={() => navigation.navigate('CadastroLocal')}>
        <Text style={styles.botao_primario_texto}>CADASTRAR LOCAL</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao_primario} onPress={() => navigation.navigate('Estatisticas')}>
        <Text style={styles.botao_primario_texto}>VER ESTATÍSTICAS</Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.botao_primario} onPress={confirmarSair}>
        <Text style={styles.botao_primario_texto}>SAIR</Text>
      </TouchableOpacity>
    </View>
  );
}

export default TelaHome;

