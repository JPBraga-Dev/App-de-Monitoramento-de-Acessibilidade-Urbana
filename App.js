import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { DarkTheme, NavigationContainer } from '@react-navigation/native';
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
import TelaDetalheLocal from './src/screens/TelaDetalheLocal';
import TelaRedefinirSenha from './src/screens/TelaRedefinirSenha';
import { AuthProvider, useAuth } from './src/contexts/AuthContext';
import { PlacesProvider } from './src/contexts/PlacesContext';
import { cores } from './src/theme/styles';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const linking = {
  prefixes: [
    Linking.createURL('/'),
    'acessibilidadeurbana://',
    'exp+acessibilidadeurbana://',
  ],
  config: {
    screens: {
      Login: 'login',
      CriarConta: 'criar-conta',
      RecuperarSenha: 'recuperar-senha',
      RedefinirSenha: 'redefinir-senha',
      DetalheLocal: 'local/:localId',
      Estatisticas: 'estatisticas',
    },
  },
};

const temaNavegacao = {
  ...DarkTheme,
  dark: true,
  colors: {
    ...DarkTheme.colors,
    primary: cores.primaria,
    background: cores.fundo,
    card: cores.superficie,
    text: cores.texto,
    border: cores.borda,
    notification: cores.critico,
  },
};

const iconesAbas = {
  Inicio: 'home-variant',
  Mapa: 'map-marker-radius',
  Buscar: 'magnify',
  Avaliar: 'star-check',
  CadastroLocal: 'map-marker-plus',
  Ranking: 'trophy',
};

function TabsApp() {
  const insets = useSafeAreaInsets();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: cores.branco,
        tabBarInactiveTintColor: cores.textoSecundario,
        tabBarActiveBackgroundColor: cores.primariaEscura,
        tabBarStyle: {
          backgroundColor: cores.superficie,
          borderTopColor: cores.borda,
          borderTopWidth: 1,
          height: 60 + insets.bottom,
          paddingTop: 6,
          paddingBottom: insets.bottom > 0 ? insets.bottom : 8,
          elevation: 14,
          shadowColor: '#000000',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: 0.2,
          shadowRadius: 10,
        },
        tabBarItemStyle: {
          borderRadius: 12,
          marginHorizontal: 1,
          marginVertical: 4,
          paddingHorizontal: 0,
        },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700', marginBottom: 2 },
        tabBarIcon: ({ color, focused }) => (
          <MaterialCommunityIcons
            name={iconesAbas[route.name] ?? 'circle-outline'}
            size={focused ? 22 : 20}
            color={color}
          />
        ),
      })}>
      <Tab.Screen
        name="Inicio"
        component={TelaHome}
        options={{
          tabBarLabel: 'Inicio',
        }}
      />
      <Tab.Screen
        name="Mapa"
        component={TelaInicial}
        options={{
          tabBarLabel: 'Mapa',
        }}
      />
      <Tab.Screen
        name="Buscar"
        component={TelaBuscarLocais}
        options={{
          tabBarLabel: 'Buscar',
        }}
      />
      <Tab.Screen
        name="Avaliar"
        component={TelaAvaliar}
        options={{
          tabBarLabel: 'Avaliar',
        }}
      />
      <Tab.Screen
        name="CadastroLocal"
        component={TelaCadastroLocal}
        options={{
          tabBarLabel: 'Cadastro',
        }}
      />
      <Tab.Screen
        name="Ranking"
        component={TelaRanking}
        options={{
          tabBarLabel: 'Ranking',
        }}
      />
    </Tab.Navigator>
  );
}

function Rotas() {
  const { session, carregandoSessao } = useAuth();

  if (carregandoSessao) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: cores.fundo }}>
        <ActivityIndicator size="large" color={cores.primaria} />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false, contentStyle: { backgroundColor: cores.fundo } }}>
      {session ? (
        <>
          <Stack.Screen name="App" component={TabsApp} />
          <Stack.Screen name="Estatisticas" component={TelaEstatisticasRegiao} />
          <Stack.Screen name="DetalheLocal" component={TelaDetalheLocal} />
          <Stack.Screen name="RedefinirSenha" component={TelaRedefinirSenha} />
        </>
      ) : (
        <>
          <Stack.Screen name="Login" component={TelaLogin} />
          <Stack.Screen name="CriarConta" component={TelaCriarConta} />
          <Stack.Screen name="RecuperarSenha" component={TelaRecuperarSenha} />
          <Stack.Screen name="RedefinirSenha" component={TelaRedefinirSenha} />
        </>
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <PlacesProvider>
          <NavigationContainer theme={temaNavegacao} linking={linking}>
            <StatusBar style="light" backgroundColor={cores.primariaEscura} />
            <Rotas />
          </NavigationContainer>
        </PlacesProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
