import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { mensagemDeErro } from '../api/client.js';
import { EmptyState } from '../components/ui.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';
import { formatarReais } from '../utils/format.js';

function dataLonga(iso) {
  return new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

export default function History() {
  const { id } = useParams();
  const [eventos, setEventos] = useState(null);
  const [nomeGrupo, setNomeGrupo] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    Promise.all([
      api.get(`/groups/${id}/history`),
      api.get(`/groups/${id}`),
    ])
      .then(([hist, grupo]) => {
        const despesas = hist.data.despesas.map((d) => ({
          tipo: 'despesa',
          id: `d${d.id_despesa}`,
          data: d.data,
          titulo: d.descricao,
          sub: `${d.pagador} pagou${d.categoria ? ` · ${d.categoria}` : ''}`,
          valor: d.valor,
        }));
        const acertos = hist.data.acertos.map((a) => ({
          tipo: 'acerto',
          id: `a${a.id_acerto}`,
          data: a.data,
          titulo: `${a.pagador} pagou ${a.recebedor}`,
          sub: a.status === 'confirmado' ? 'Acerto confirmado' : 'Acerto pendente',
          valor: a.valor,
        }));
        const todos = [...despesas, ...acertos].sort((x, y) => new Date(y.data) - new Date(x.data));
        setEventos(todos);
        setNomeGrupo(grupo.data.grupo.nome);
      })
      .catch((e) => setErro(mensagemDeErro(e)));
  }, [id]);

  if (erro) return <p className="rounded-xl bg-divida-50 px-4 py-3 text-divida-700">{erro}</p>;
  if (!eventos) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  return (
    <div className="mx-auto max-w-2xl space-y-5 surge">
      <div>
        <Link to={`/app/grupos/${id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-marca-700">
          ‹ Voltar ao grupo
        </Link>
        <h1 className="font-marca text-2xl font-bold text-tinta">Histórico · {nomeGrupo}</h1>
        <p className="text-sm text-slate-500">Todas as despesas e acertos do grupo, do mais recente ao mais antigo.</p>
      </div>

      {eventos.length === 0 ? (
        <EmptyState titulo="Nada por aqui ainda" descricao="As despesas e acertos do grupo aparecerão nesta linha do tempo." />
      ) : (
        <ol className="relative space-y-3 border-l-2 border-slate-100 pl-5">
          {eventos.map((ev) => (
            <li key={ev.id} className="relative">
              <span
                className={`absolute -left-[27px] top-3 flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                  ev.tipo === 'despesa' ? 'bg-marca-100 text-marca-700' : 'bg-sky-100 text-sky-700'
                }`}
              >
                {ev.tipo === 'despesa' ? '🧾' : '⚖'}
              </span>
              <div className="carta flex items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <p className="truncate font-medium text-tinta">{ev.titulo}</p>
                  <p className="text-sm text-slate-500">{ev.sub} · {dataLonga(ev.data)}</p>
                </div>
                <span className={`shrink-0 font-semibold ${ev.tipo === 'despesa' ? 'text-tinta' : 'text-marca-700'}`}>
                  {formatarReais(ev.valor)}
                </span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
