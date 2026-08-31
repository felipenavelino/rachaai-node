import { useEffect, useState } from 'react';
import api, { mensagemDeErro } from '../api/client.js';
import { EmptyState } from '../components/ui.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';

const ICONE = {
  despesa: '🧾',
  acerto: '⚖',
  grupo: '👥',
  membro: '🙋',
  pagamento: '💸',
};

function tempoRelativo(iso) {
  const diff = (Date.now() - new Date(iso)) / 1000;
  if (diff < 60) return 'agora';
  if (diff < 3600) return `há ${Math.floor(diff / 60)} min`;
  if (diff < 86400) return `há ${Math.floor(diff / 3600)} h`;
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' });
}

export default function Notifications() {
  const [lista, setLista] = useState(null);
  const [erro, setErro] = useState('');

  function carregar() {
    api.get('/notifications')
      .then(({ data }) => setLista(data.notificacoes))
      .catch((e) => setErro(mensagemDeErro(e)));
  }

  useEffect(() => { carregar(); }, []);

  async function marcarLida(idNotificacao) {
    try {
      await api.put(`/notifications/${idNotificacao}/read`);
      setLista((l) => l.map((n) => (n.id_notificacao === idNotificacao ? { ...n, lida: true } : n)));
    } catch (e) { setErro(mensagemDeErro(e)); }
  }

  async function marcarTodas() {
    try {
      await api.put('/notifications/read-all');
      setLista((l) => l.map((n) => ({ ...n, lida: true })));
    } catch (e) { setErro(mensagemDeErro(e)); }
  }

  async function remover(idNotificacao) {
    try {
      await api.delete(`/notifications/${idNotificacao}`);
      setLista((l) => l.filter((n) => n.id_notificacao !== idNotificacao));
    } catch (e) { setErro(mensagemDeErro(e)); }
  }

  if (erro && !lista) return <p className="rounded-xl bg-divida-50 px-4 py-3 text-divida-700">{erro}</p>;
  if (!lista) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  const temNaoLida = lista.some((n) => !n.lida);

  return (
    <div className="mx-auto max-w-2xl space-y-5 surge">
      <div className="flex items-center justify-between">
        <h1 className="font-marca text-2xl font-bold text-tinta">Notificações</h1>
        {temNaoLida && (
          <button onClick={marcarTodas} className="btn-fantasma">Marcar todas como lidas</button>
        )}
      </div>

      {lista.length === 0 ? (
        <EmptyState titulo="Nenhuma notificação" descricao="Avisos sobre despesas, acertos e novos membros aparecem aqui." />
      ) : (
        <ul className="space-y-2">
          {lista.map((n) => (
            <li
              key={n.id_notificacao}
              className={`carta flex items-start gap-3 p-4 ${n.lida ? '' : 'border-marca-200 bg-marca-50/40'}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-bruma text-lg">
                {ICONE[n.tipo] || '🔔'}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${n.lida ? 'text-slate-600' : 'font-medium text-tinta'}`}>{n.mensagem}</p>
                <p className="mt-0.5 text-xs text-slate-400">{tempoRelativo(n.data)}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {!n.lida && (
                  <button
                    onClick={() => marcarLida(n.id_notificacao)}
                    className="text-xs font-semibold text-marca-700 hover:underline"
                  >
                    Marcar lida
                  </button>
                )}
                <button
                  onClick={() => remover(n.id_notificacao)}
                  className="rounded-lg p-1 text-slate-400 transition hover:bg-divida-50 hover:text-divida-600"
                  aria-label="Excluir notificação"
                  title="Excluir"
                >
                  🗑
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
