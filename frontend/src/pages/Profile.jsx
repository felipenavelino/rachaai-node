import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { mensagemDeErro } from '../api/client.js';
import Avatar from '../components/Avatar.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';

export default function Profile() {
  const { usuario, atualizarPerfil, sair } = useAuth();
  const [form, setForm] = useState({
    nome_completo: usuario?.nome_completo || '',
    apelido: usuario?.apelido || '',
    avatar_url: usuario?.avatar_url || '',
  });
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  function mudar(campo) {
    return (e) => setForm((f) => ({ ...f, [campo]: e.target.value }));
  }

  async function aoEnviar(e) {
    e.preventDefault();
    setMsg('');
    setErro('');
    setEnviando(true);
    try {
      await atualizarPerfil({
        nome_completo: form.nome_completo,
        apelido: form.apelido,
        avatar_url: form.avatar_url || null,
      });
      setMsg('Perfil atualizado.');
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl surge">
      <Link to="/app" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-marca-700">
        ‹ Voltar
      </Link>
      <h1 className="font-marca text-2xl font-bold text-tinta">Meu perfil</h1>

      <div className="carta mt-6 p-6">
        <div className="mb-6 flex items-center gap-4">
          <Avatar nome={form.nome_completo} apelido={form.apelido} url={form.avatar_url} tamanho="xl" />
          <div>
            <p className="font-marca text-lg font-bold text-tinta">{usuario?.apelido}</p>
            <p className="text-sm text-slate-500">{usuario?.email}</p>
          </div>
        </div>

        <form onSubmit={aoEnviar} className="space-y-4">
          {msg && <p className="rounded-xl bg-marca-50 px-4 py-3 text-sm text-marca-700">{msg}</p>}
          {erro && <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700">{erro}</p>}

          <div>
            <label htmlFor="nome" className="rotulo">Nome completo</label>
            <input id="nome" className="campo" value={form.nome_completo} onChange={mudar('nome_completo')} required />
          </div>
          <div>
            <label htmlFor="apelido" className="rotulo">Apelido</label>
            <input id="apelido" className="campo" value={form.apelido} onChange={mudar('apelido')} required />
          </div>
          <div>
            <label htmlFor="avatar" className="rotulo">URL do avatar (opcional)</label>
            <input id="avatar" className="campo" placeholder="https://..." value={form.avatar_url} onChange={mudar('avatar_url')} />
          </div>
          <div>
            <label className="rotulo">E-mail</label>
            <input className="campo bg-bruma text-slate-500" value={usuario?.email || ''} disabled />
          </div>

          <button type="submit" className="btn-primario w-full py-3" disabled={enviando}>
            {enviando ? <Spinner className="h-5 w-5" /> : 'Salvar alterações'}
          </button>
        </form>
      </div>

      <button onClick={sair} className="btn-secundario mt-4 w-full text-divida-600">
        Sair da conta
      </button>
    </div>
  );
}
