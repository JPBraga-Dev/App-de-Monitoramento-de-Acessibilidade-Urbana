import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';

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
        tabBarStyle: { paddingTop: 6 },
        tabBarLabelStyle: { fontSize: 11, marginBottom: 2 },
      }}>
      <Tab.Screen
        name="Inicio"
        component={TelaHome}
        options={{
          tabBarLabel: 'Inicio',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="home" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Mapa"
        component={TelaInicial}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="map" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Avaliar"
        component={TelaAvaliar}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="star-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Ranking"
        component={TelaRanking}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="trophy-outline" size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Estatisticas"
        component={TelaEstatisticasRegiao}
        options={{
          tabBarLabel: 'Estatisticas',
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="chart-bar" size={size} color={color} />
          ),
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
          <Stack.Screen name="Buscar" component={TelaBuscarLocais} />
          <Stack.Screen name="CadastroLocal" component={TelaCadastroLocal} />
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
