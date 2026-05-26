import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { supabase } from '../services/supabase';
import { clearAuthToken } from '../services/api';

const AuthContext = createContext({
  session: null,
  user: null,
  carregandoSessao: true,
  entrar: async () => {},
  cadastrar: async () => {},
  sair: async () => {},
});

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);

  useEffect(() => {
    let ativo = true;

    async function restaurarSessao() {
      await clearAuthToken();
      const { data } = await supabase.auth.getSession();
      if (!ativo) return;
      setSession(data.session);
      setCarregandoSessao(false);
    }

    restaurarSessao();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, novaSession) => {
        setSession(novaSession);
      }
    );

    return () => {
      ativo = false;
      subscription.unsubscribe();
    };
  }, []);

  const entrar = async (email, senha) => {
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password: senha,
    });

    if (error) throw new Error(error.message);
    if (!data.user?.email_confirmed_at && !data.user?.confirmed_at) {
      await supabase.auth.signOut();
      setSession(null);
      throw new Error('Confirme seu e-mail antes de entrar no app.');
    }

    setSession(data.session);
    return data.user;
  };

  const cadastrar = async ({ nome, email, senha }) => {
    const { data, error } = await supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password: senha,
      options: {
        data: { nome: nome.trim(), name: nome.trim() },
      },
    });

    if (error) throw new Error(error.message);

    if (data.session) {
      await supabase.auth.signOut();
      setSession(null);
    }

    return { user: data.user, needsConfirmation: true };
  };

  const sair = async () => {
    await clearAuthToken();
    const { error } = await supabase.auth.signOut();
    if (error) throw new Error(error.message);
    setSession(null);
  };

  const value = useMemo(
    () => ({
      session,
      user: session?.user ?? null,
      carregandoSessao,
      entrar,
      cadastrar,
      sair,
    }),
    [session, carregandoSessao]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
