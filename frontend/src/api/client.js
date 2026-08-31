import axios from 'axios';

// Em desenvolvimento o Vite faz proxy de /api para o backend.
// Em produção, defina VITE_API_URL para a URL do servidor.
const baseURL = import.meta.env.VITE_API_URL
  ? `${import.meta.env.VITE_API_URL}/api`
  : '/api';

const api = axios.create({ baseURL });

const CHAVE_TOKEN = 'rachaai_token';

export function lerToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function salvarToken(token) {
  if (token) localStorage.setItem(CHAVE_TOKEN, token);
  else localStorage.removeItem(CHAVE_TOKEN);
}

// Anexa o token JWT a toda requisição autenticada.
api.interceptors.request.use((config) => {
  const token = lerToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Mensagem de erro amigável: usa a do backend quando houver.
export function mensagemDeErro(erro) {
  return (
    erro?.response?.data?.erro ||
    erro?.response?.data?.mensagem ||
    erro?.message ||
    'Algo deu errado. Tente novamente.'
  );
}

export default api;
