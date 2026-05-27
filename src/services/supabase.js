import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
const supabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

if (!supabaseConfigured) {
  console.warn(
    '[supabase] EXPO_PUBLIC_SUPABASE_URL e/ou EXPO_PUBLIC_SUPABASE_ANON_KEY não definidas. ' +
      'Crie um arquivo .env na raiz do projeto.'
  );
}

const missingConfigError = {
  message:
    'Supabase não configurado. Defina EXPO_PUBLIC_SUPABASE_URL e EXPO_PUBLIC_SUPABASE_ANON_KEY no arquivo .env.',
};

const supabaseFallback = {
  auth: {
    getSession: async () => ({ data: { session: null }, error: missingConfigError }),
    getUser: async () => ({ data: { user: null }, error: missingConfigError }),
    onAuthStateChange: () => ({
      data: {
        subscription: { unsubscribe: () => {} },
      },
    }),
    signInWithPassword: async () => ({ data: null, error: missingConfigError }),
    signUp: async () => ({ data: null, error: missingConfigError }),
    resetPasswordForEmail: async () => ({ data: null, error: missingConfigError }),
    signOut: async () => ({ error: null }),
  },
};

export const supabase = supabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
        flowType: 'pkce',
      },
    })
  : supabaseFallback;

export const isSupabaseConfigured = supabaseConfigured;
