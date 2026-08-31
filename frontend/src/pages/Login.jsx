import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import AuthShell from './AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { mensagemDeErro } from '../api/client.js';
import { Spinner } from '../components/ProtectedRoute.jsx';

export default function Login() {
  const { entrar } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = location.state?.de || '/app';

  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function aoEnviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    try {
      await entrar(email, senha);
      navigate(destino, { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Entrar"
      subtitulo="Bem-vindo de volta ao RachaAí."
      rodape={
        <>
          Não tem conta?{' '}
          <Link to="/cadastro" className="font-semibold text-marca-700 hover:underline">
            Criar agora
          </Link>
        </>
      }
    >
      <form onSubmit={aoEnviar} className="space-y-4" noValidate>
        {erro && (
          <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700" role="alert">
            {erro}
          </p>
        )}
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            className="campo"
            placeholder="ana@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="senha" className="rotulo">Senha</label>
          <input
            id="senha"
            type="password"
            autoComplete="current-password"
            className="campo"
            placeholder="••••••••"
            value={senha}
            onChange={(e) => setSenha(e.target.value)}
            required
          />
        </div>
        <button type="submit" className="btn-primario w-full py-3" disabled={enviando}>
          {enviando ? <Spinner className="h-5 w-5" /> : 'Entrar'}
        </button>
      </form>

      <p className="mt-5 rounded-xl bg-bruma px-4 py-3 text-center text-xs text-slate-500">
        Demonstração: <strong>ana@email.com</strong> · senha <strong>senha123</strong>
      </p>
    </AuthShell>
  );
}
