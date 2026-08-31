import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api, { salvarToken, lerToken } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [carregando, setCarregando] = useState(true);

  // Ao montar, se houver token salvo, recupera o usuário atual.
  useEffect(() => {
    async function recuperarSessao() {
      if (!lerToken()) {
        setCarregando(false);
        return;
      }
      try {
        const { data } = await api.get('/auth/me');
        setUsuario(data.usuario);
      } catch {
        salvarToken(null);
      } finally {
        setCarregando(false);
      }
    }
    recuperarSessao();
  }, []);

  const entrar = useCallback(async (email, senha) => {
    const { data } = await api.post('/auth/login', { email, senha });
    salvarToken(data.token);
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  const cadastrar = useCallback(async (dados) => {
    const { data } = await api.post('/auth/register', dados);
    salvarToken(data.token);
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  const atualizarPerfil = useCallback(async (dados) => {
    const { data } = await api.put('/auth/me', dados);
    setUsuario(data.usuario);
    return data.usuario;
  }, []);

  const sair = useCallback(() => {
    salvarToken(null);
    setUsuario(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{ usuario, carregando, entrar, cadastrar, atualizarPerfil, sair }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de AuthProvider');
  return ctx;
}
