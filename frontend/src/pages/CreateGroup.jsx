import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { mensagemDeErro } from '../api/client.js';
import { Spinner } from '../components/ProtectedRoute.jsx';

export default function CreateGroup() {
  const navigate = useNavigate();
  const [nome, setNome] = useState('');
  const [descricao, setDescricao] = useState('');
  const [emails, setEmails] = useState(['']);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  function mudarEmail(i, valor) {
    setEmails((lista) => lista.map((e, idx) => (idx === i ? valor : e)));
  }
  function adicionarLinha() {
    setEmails((lista) => [...lista, '']);
  }
  function removerLinha(i) {
    setEmails((lista) => lista.filter((_, idx) => idx !== i));
  }

  async function aoEnviar(e) {
    e.preventDefault();
    setErro('');
    setEnviando(true);
    const membros = emails.map((x) => x.trim()).filter(Boolean);
    try {
      const { data } = await api.post('/groups', { nome, descricao, membros });
      navigate(`/app/grupos/${data.grupo.id_grupo}`, { replace: true });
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
      <h1 className="font-marca text-2xl font-bold text-tinta">Criar grupo</h1>
      <p className="mt-1 text-sm text-slate-500">
        Você entra automaticamente como administrador. Convide os outros pelo e-mail.
      </p>

      <form onSubmit={aoEnviar} className="carta mt-6 space-y-5 p-6">
        {erro && (
          <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700" role="alert">{erro}</p>
        )}
        <div>
          <label htmlFor="nome" className="rotulo">Nome do grupo</label>
          <input id="nome" className="campo" placeholder="Viagem Praia"
            value={nome} onChange={(e) => setNome(e.target.value)} required />
        </div>
        <div>
          <label htmlFor="descricao" className="rotulo">Descrição (opcional)</label>
          <input id="descricao" className="campo" placeholder="Feriado em Floripa"
            value={descricao} onChange={(e) => setDescricao(e.target.value)} />
        </div>

        <div>
          <label className="rotulo">Convidar membros por e-mail</label>
          <div className="space-y-2">
            {emails.map((email, i) => (
              <div key={i} className="flex gap-2">
                <input
                  type="email"
                  className="campo"
                  placeholder="amigo@email.com"
                  value={email}
                  onChange={(e) => mudarEmail(i, e.target.value)}
                />
                {emails.length > 1 && (
                  <button type="button" onClick={() => removerLinha(i)}
                    className="btn-secundario px-3" aria-label="Remover">
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={adicionarLinha} className="btn-fantasma mt-2 px-2">
            + Adicionar outro
          </button>
          <p className="mt-1 text-xs text-slate-400">
            Apenas e-mails já cadastrados no RachaAí entram no grupo.
          </p>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Link to="/app" className="btn-secundario">Cancelar</Link>
          <button type="submit" className="btn-primario" disabled={enviando || !nome.trim()}>
            {enviando ? <Spinner className="h-5 w-5" /> : 'Criar grupo'}
          </button>
        </div>
      </form>
    </div>
  );
}
