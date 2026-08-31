import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from './AuthShell.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { mensagemDeErro } from '../api/client.js';
import { Spinner } from '../components/ProtectedRoute.jsx';

export default function Register() {
  const { cadastrar } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    nome_completo: '',
    apelido: '',
    email: '',
    senha: '',
  });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  function mudar(campo) {
    return (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  }

  async function aoEnviar(e) {
    e.preventDefault();
    setErro('');
    if (form.senha.length < 6) {
      setErro('A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    setEnviando(true);
    try {
      await cadastrar(form);
      navigate('/app', { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      titulo="Criar conta"
      subtitulo="Leva menos de um minuto."
      rodape={
        <>
          Já tem conta?{' '}
          <Link to="/login" className="font-semibold text-marca-700 hover:underline">
            Entrar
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
          <label htmlFor="nome" className="rotulo">Nome completo</label>
          <input id="nome" className="campo" placeholder="Ana Oliveira"
            value={form.nome_completo} onChange={mudar('nome_completo')} required />
        </div>
        <div>
          <label htmlFor="apelido" className="rotulo">Como te chamam</label>
          <input id="apelido" className="campo" placeholder="Ana"
            value={form.apelido} onChange={mudar('apelido')} required />
        </div>
        <div>
          <label htmlFor="email" className="rotulo">E-mail</label>
          <input id="email" type="email" autoComplete="email" className="campo" placeholder="ana@email.com"
            value={form.email} onChange={mudar('email')} required />
        </div>
        <div>
          <label htmlFor="senha" className="rotulo">Senha</label>
          <input id="senha" type="password" autoComplete="new-password" className="campo" placeholder="Mínimo de 6 caracteres"
            value={form.senha} onChange={mudar('senha')} required />
        </div>
        <button type="submit" className="btn-primario w-full py-3" disabled={enviando}>
          {enviando ? <Spinner className="h-5 w-5" /> : 'Criar conta'}
        </button>
      </form>
    </AuthShell>
  );
}
