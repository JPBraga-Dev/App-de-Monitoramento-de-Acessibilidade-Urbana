import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import TelaLogin from './src/screens/TelaLogin';
import TelaCriarConta from './src/screens/TelaCriarConta';
import TelaRecuperarSenha from './src/screens/TelaRecuperarSenha';
import TelaInicial from './src/screens/TelaInicial';
import TelaHome from './src/screens/TelaHome';
import TelaBuscarLocais from './src/screens/TelaBuscarLocais';
import TelaAvaliar from './src/screens/TelaAvaliar';
import TelaCadastroLocal from './src/screens/TelaCadastroLocal';
import TelaRanking from './src/screens/TelaRanking';
import TelaEstatisticasRegiao from './src/screens/TelaEstatisticasRegiao';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { cores } from './src/theme/styles';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

function TabsApp() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.textoSecundario,
        tabBarStyle: { paddingTop: 8, height: 70 },
        tabBarLabelStyle: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
      }}>
      <Tab.Screen
        name="Inicio"
        component={TelaHome}
        options={{
          tabBarLabel: 'Inicio',
          tabBarIcon: () => null,
        }}
      />
      <Tab.Screen
        name="Mapa"
        component={TelaInicial}
        options={{
          tabBarLabel: 'Mapa',
          tabBarIcon: () => null,
        }}
      />
      <Tab.Screen
        name="Buscar"
        component={TelaBuscarLocais}
        options={{
          tabBarLabel: 'Buscar',
          tabBarIcon: () => null,
        }}
      />
      <Tab.Screen
        name="Avaliar"
        component={TelaAvaliar}
        options={{
          tabBarLabel: 'Avaliar',
          tabBarIcon: () => null,
          tabBarActiveTintColor: '#FFFFFF',
          tabBarActiveBackgroundColor: cores.primaria,
        }}
      />
      <Tab.Screen
        name="Cadastro"
        component={TelaCadastroLocal}
        options={{
          tabBarLabel: 'Cadastro',
          tabBarIcon: () => null,
        }}
      />
      <Tab.Screen
        name="Ranking"
        component={TelaRanking}
        options={{
          tabBarLabel: 'Ranking',
          tabBarIcon: () => null,
        }}
      />
    </Tab.Navigator>
  );
}

function Rotas() {
  const { session, carregandoSessao } = useAuth();

  if (carregandoSessao) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {session ? (
        <>
          <Stack.Screen name="App" component={TabsApp} />
          <Stack.Screen name="Estatisticas" component={TelaEstatisticasRegiao} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={TelaLogin} />
          <Stack.Screen name="CriarConta" component={TelaCriarConta} />
          <Stack.Screen name="RecuperarSenha" component={TelaRecuperarSenha} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <NavigationContainer>
          <StatusBar style="light" />
          <Rotas />
        </NavigationContainer>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
