import { useEffect, useState, useCallback } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import api, { mensagemDeErro } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import { SaldoTag, EmptyState } from '../components/ui.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';
import { Modal, ConfirmDialog } from '../components/Modal.jsx';
import { formatarReais, dataCurta } from '../utils/format.js';

function LinhaDespesa({ despesa, grupoId, onExcluir }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <p className="truncate font-medium text-tinta">{despesa.descricao}</p>
        <p className="text-sm text-slate-500">
          {despesa.pagador_apelido} pagou · {dataCurta(despesa.data)}
          {despesa.categoria ? ` · ${despesa.categoria}` : ''}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        <span className="mr-1 font-semibold text-tinta">{formatarReais(despesa.valor)}</span>
        <Link
          to={`/app/grupos/${grupoId}/despesa/${despesa.id_despesa}`}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-bruma hover:text-marca-700"
          aria-label="Editar despesa"
          title="Editar"
        >
          ✎
        </Link>
        <button
          onClick={() => onExcluir(despesa)}
          className="rounded-lg p-1.5 text-slate-400 transition hover:bg-divida-50 hover:text-divida-600"
          aria-label="Excluir despesa"
          title="Excluir"
        >
          🗑
        </button>
      </div>
    </li>
  );
}

export default function GroupView() {
  const { id } = useParams();
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');

  // Adicionar membro
  const [novoEmail, setNovoEmail] = useState('');
  const [addMsg, setAddMsg] = useState('');
  const [addErro, setAddErro] = useState('');
  const [addEnviando, setAddEnviando] = useState(false);

  // Menu de ações do grupo
  const [menuAberto, setMenuAberto] = useState(false);

  // Editar grupo
  const [editAberto, setEditAberto] = useState(false);
  const [editNome, setEditNome] = useState('');
  const [editDescricao, setEditDescricao] = useState('');
  const [editEnviando, setEditEnviando] = useState(false);
  const [editErro, setEditErro] = useState('');

  // Diálogos de confirmação
  const [confExcluirGrupo, setConfExcluirGrupo] = useState(false);
  const [confSair, setConfSair] = useState(false);
  const [despesaParaExcluir, setDespesaParaExcluir] = useState(null);
  const [membroParaRemover, setMembroParaRemover] = useState(null);
  const [processando, setProcessando] = useState(false);
  const [acaoErro, setAcaoErro] = useState('');

  const carregar = useCallback(() => {
    api
      .get(`/groups/${id}`)
      .then(({ data }) => setDados(data))
      .catch((e) => setErro(mensagemDeErro(e)));
  }, [id]);

  useEffect(() => { carregar(); }, [carregar]);

  async function adicionarMembro(e) {
    e.preventDefault();
    setAddMsg('');
    setAddErro('');
    setAddEnviando(true);
    try {
      const { data } = await api.post(`/groups/${id}/members`, { email: novoEmail.trim() });
      setAddMsg(data.mensagem);
      setNovoEmail('');
      carregar();
    } catch (err) {
      setAddErro(mensagemDeErro(err));
    } finally {
      setAddEnviando(false);
    }
  }

  function abrirEdicao() {
    setEditNome(dados.grupo.nome);
    setEditDescricao(dados.grupo.descricao || '');
    setEditErro('');
    setEditAberto(true);
    setMenuAberto(false);
  }

  async function salvarEdicao(e) {
    e.preventDefault();
    setEditErro('');
    setEditEnviando(true);
    try {
      await api.put(`/groups/${id}`, { nome: editNome, descricao: editDescricao });
      setEditAberto(false);
      carregar();
    } catch (err) {
      setEditErro(mensagemDeErro(err));
    } finally {
      setEditEnviando(false);
    }
  }

  async function excluirGrupo() {
    setProcessando(true);
    setAcaoErro('');
    try {
      await api.delete(`/groups/${id}`);
      navigate('/app', { replace: true });
    } catch (err) {
      setAcaoErro(mensagemDeErro(err));
      setProcessando(false);
      setConfExcluirGrupo(false);
    }
  }

  async function sairDoGrupo() {
    setProcessando(true);
    setAcaoErro('');
    try {
      await api.delete(`/groups/${id}/members/${usuario.id_usuario || usuario.id}`);
      navigate('/app', { replace: true });
    } catch (err) {
      setAcaoErro(mensagemDeErro(err));
      setProcessando(false);
      setConfSair(false);
    }
  }

  async function excluirDespesa() {
    setProcessando(true);
    setAcaoErro('');
    try {
      await api.delete(`/groups/${id}/expenses/${despesaParaExcluir.id_despesa}`);
      setDespesaParaExcluir(null);
      carregar();
    } catch (err) {
      setAcaoErro(mensagemDeErro(err));
    } finally {
      setProcessando(false);
    }
  }

  async function removerMembro() {
    setProcessando(true);
    setAcaoErro('');
    try {
      await api.delete(`/groups/${id}/members/${membroParaRemover.id_usuario}`);
      setMembroParaRemover(null);
      carregar();
    } catch (err) {
      setAcaoErro(mensagemDeErro(err));
    } finally {
      setProcessando(false);
    }
  }

  if (erro) return <p className="rounded-xl bg-divida-50 px-4 py-3 text-divida-700">{erro}</p>;
  if (!dados) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  const { grupo, membros, despesas, saldos, total_despesas } = dados;
  const recentes = despesas.slice(0, 5);

  const meuId = Number(usuario?.id_usuario || usuario?.id);
  const souCriador = Number(grupo.id_criador) === meuId;
  const meuPapel = membros.find((m) => Number(m.id_usuario) === meuId)?.papel;
  const souAdmin = meuPapel === 'admin';

  return (
    <div className="space-y-6 surge">
      {/* Cabeçalho do grupo */}
      <div>
        <Link to="/app" className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-marca-700">
          ‹ Grupos
        </Link>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-marca text-2xl font-bold text-tinta">{grupo.nome}</h1>
            <p className="text-sm text-slate-500">
              {membros.length} {membros.length === 1 ? 'membro' : 'membros'} · {total_despesas}{' '}
              {total_despesas === 1 ? 'despesa' : 'despesas'}
              {grupo.descricao ? ` · ${grupo.descricao}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link to={`/app/grupos/${id}/despesa`} className="btn-primario">
              + Adicionar despesa
            </Link>

            {/* Menu de ações */}
            <div className="relative">
              <button
                onClick={() => setMenuAberto((v) => !v)}
                className="btn-secundario px-3"
                aria-haspopup="menu"
                aria-expanded={menuAberto}
                aria-label="Mais ações"
              >
                ⋯
              </button>
              {menuAberto && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setMenuAberto(false)} />
                  <div role="menu" className="absolute right-0 z-20 mt-2 w-52 overflow-hidden rounded-xl border border-slate-100 bg-white py-1 shadow-carta">
                    {souAdmin && (
                      <button onClick={abrirEdicao} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-bruma">
                        Editar grupo
                      </button>
                    )}
                    {!souCriador && (
                      <button
                        onClick={() => { setMenuAberto(false); setConfSair(true); }}
                        className="block w-full px-4 py-2.5 text-left text-sm hover:bg-bruma"
                      >
                        Sair do grupo
                      </button>
                    )}
                    {souAdmin && (
                      <button
                        onClick={() => { setMenuAberto(false); setConfExcluirGrupo(true); }}
                        className="block w-full px-4 py-2.5 text-left text-sm text-divida-600 hover:bg-divida-50"
                      >
                        Excluir grupo
                      </button>
                    )}
                    {!souAdmin && souCriador && (
                      <p className="px-4 py-2.5 text-xs text-slate-400">Nenhuma ação disponível.</p>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {acaoErro && <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700">{acaoErro}</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Despesas recentes */}
        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-marca text-lg font-bold text-tinta">Despesas recentes</h2>
            <Link to={`/app/grupos/${id}/historico`} className="text-sm font-medium text-marca-700 hover:underline">
              Ver histórico
            </Link>
          </div>
          {recentes.length === 0 ? (
            <EmptyState
              titulo="Sem despesas ainda"
              descricao="Adicione a primeira despesa para começar a dividir."
              acao={<Link to={`/app/grupos/${id}/despesa`} className="btn-primario">Adicionar despesa</Link>}
            />
          ) : (
            <ul className="carta divide-y divide-slate-100">
              {recentes.map((d) => (
                <LinhaDespesa key={d.id_despesa} despesa={d} grupoId={id} onExcluir={setDespesaParaExcluir} />
              ))}
            </ul>
          )}
        </section>

        {/* Saldos + acerto */}
        <section>
          <h2 className="mb-3 font-marca text-lg font-bold text-tinta">Saldos</h2>
          <ul className="carta divide-y divide-slate-100">
            {saldos.map((s) => (
              <li key={s.id_usuario} className="flex items-center gap-3 px-4 py-3">
                <Avatar nome={s.nome_completo} apelido={s.apelido} url={s.avatar_url} tamanho="sm" />
                <span className="flex-1 text-sm font-medium text-tinta">
                  {s.apelido} {Number(s.id_usuario) === meuId && <span className="text-slate-400">(você)</span>}
                </span>
                <SaldoTag valor={s.saldo} />
              </li>
            ))}
          </ul>
          <Link to={`/app/grupos/${id}/acerto`} className="btn-primario mt-3 w-full py-3">
            ⚖ Gerar acerto otimizado
          </Link>
        </section>
      </div>

      {/* Membros + adicionar */}
      <section className="carta p-5">
        <h2 className="mb-3 font-marca text-lg font-bold text-tinta">Membros</h2>
        <div className="mb-4 flex flex-wrap gap-3">
          {membros.map((m) => {
            const ehCriador = Number(m.id_usuario) === Number(grupo.id_criador);
            const podeRemover = souAdmin && !ehCriador && Number(m.id_usuario) !== meuId;
            return (
              <div key={m.id_usuario} className="flex items-center gap-2 rounded-full bg-bruma px-2 py-1 pr-3">
                <Avatar nome={m.nome_completo} apelido={m.apelido} url={m.avatar_url} tamanho="sm" />
                <span className="text-sm font-medium text-tinta">{m.apelido}</span>
                {m.papel === 'admin' && (
                  <span className="rounded-full bg-marca-100 px-2 py-0.5 text-[10px] font-bold uppercase text-marca-700">
                    admin
                  </span>
                )}
                {podeRemover && (
                  <button
                    onClick={() => setMembroParaRemover(m)}
                    className="ml-1 text-slate-400 transition hover:text-divida-600"
                    aria-label={`Remover ${m.apelido}`}
                    title="Remover do grupo"
                  >
                    ✕
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <form onSubmit={adicionarMembro} className="flex flex-col gap-2 sm:flex-row">
          <input
            type="email"
            className="campo"
            placeholder="e-mail de quem entra no grupo"
            value={novoEmail}
            onChange={(e) => setNovoEmail(e.target.value)}
            required
          />
          <button type="submit" className="btn-secundario shrink-0" disabled={addEnviando || !novoEmail.trim()}>
            {addEnviando ? <Spinner className="h-5 w-5" /> : 'Adicionar membro'}
          </button>
        </form>
        {addMsg && <p className="mt-2 text-sm text-marca-700">{addMsg}</p>}
        {addErro && <p className="mt-2 text-sm text-divida-600">{addErro}</p>}
      </section>

      {/* Modal: editar grupo */}
      <Modal aberto={editAberto} aoFechar={() => setEditAberto(false)} titulo="Editar grupo">
        <form onSubmit={salvarEdicao} className="space-y-4">
          {editErro && <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700">{editErro}</p>}
          <div>
            <label htmlFor="editNome" className="rotulo">Nome do grupo</label>
            <input id="editNome" className="campo" value={editNome} onChange={(e) => setEditNome(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="editDesc" className="rotulo">Descrição</label>
            <input id="editDesc" className="campo" value={editDescricao} onChange={(e) => setEditDescricao(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secundario" onClick={() => setEditAberto(false)}>Cancelar</button>
            <button type="submit" className="btn-primario" disabled={editEnviando || !editNome.trim()}>
              {editEnviando ? <Spinner className="h-5 w-5" /> : 'Salvar'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirmações */}
      <ConfirmDialog
        aberto={confExcluirGrupo}
        aoFechar={() => setConfExcluirGrupo(false)}
        aoConfirmar={excluirGrupo}
        titulo="Excluir grupo"
        descricao={`Isso remove "${grupo.nome}" e todas as despesas, divisões e acertos do grupo. Esta ação não pode ser desfeita.`}
        rotuloConfirmar="Excluir grupo"
        processando={processando}
      />
      <ConfirmDialog
        aberto={confSair}
        aoFechar={() => setConfSair(false)}
        aoConfirmar={sairDoGrupo}
        titulo="Sair do grupo"
        descricao="Você deixará de participar deste grupo. Só é possível sair se você não tiver despesas ou dívidas pendentes."
        rotuloConfirmar="Sair do grupo"
        processando={processando}
      />
      <ConfirmDialog
        aberto={!!despesaParaExcluir}
        aoFechar={() => setDespesaParaExcluir(null)}
        aoConfirmar={excluirDespesa}
        titulo="Excluir despesa"
        descricao={despesaParaExcluir ? `Excluir "${despesaParaExcluir.descricao}" (${formatarReais(despesaParaExcluir.valor)})? Os saldos serão recalculados.` : ''}
        rotuloConfirmar="Excluir"
        processando={processando}
      />
      <ConfirmDialog
        aberto={!!membroParaRemover}
        aoFechar={() => setMembroParaRemover(null)}
        aoConfirmar={removerMembro}
        titulo="Remover membro"
        descricao={membroParaRemover ? `Remover ${membroParaRemover.apelido} do grupo? Isso só é possível se a pessoa não tiver despesas ou dívidas no grupo.` : ''}
        rotuloConfirmar="Remover"
        processando={processando}
      />
    </div>
  );
}
