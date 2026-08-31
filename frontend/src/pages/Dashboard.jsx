import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { mensagemDeErro } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatarReais } from '../utils/format.js';
import { SaldoTag, EmptyState } from '../components/ui.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';
import { corDoAvatar, iniciais } from '../utils/format.js';

function CartaoGrupo({ grupo }) {
  return (
    <Link
      to={`/app/grupos/${grupo.id_grupo}`}
      className="carta flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-flutua"
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${corDoAvatar(
          grupo.nome
        )} font-marca text-sm font-bold text-white`}
      >
        {iniciais(grupo.nome)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-marca font-bold text-tinta">{grupo.nome}</p>
        <p className="text-sm text-slate-500">
          {grupo.total_membros} {grupo.total_membros === 1 ? 'membro' : 'membros'}
        </p>
      </div>
      <div className="text-right">
        <p className="text-xs text-slate-400">Seu saldo</p>
        <SaldoTag valor={grupo.meu_saldo} />
      </div>
    </Link>
  );
}

export default function Dashboard() {
  const { usuario } = useAuth();
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    api
      .get('/groups')
      .then(({ data }) => setDados(data))
      .catch((e) => setErro(mensagemDeErro(e)));
  }, []);

  if (erro) return <p className="rounded-xl bg-divida-50 px-4 py-3 text-divida-700">{erro}</p>;
  if (!dados) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  const { saldo_geral, grupos } = dados;
  const recebe = saldo_geral > 0.005;
  const deve = saldo_geral < -0.005;

  return (
    <div className="space-y-8 surge">
      {/* Saldo geral */}
      <section className="overflow-hidden rounded-xl2 bg-marca-600 p-6 text-white shadow-flutua sm:p-8">
        <p className="text-sm text-marca-100">Olá, {usuario?.apelido} 👋</p>
        <p className="mt-2 text-sm text-marca-100">Saldo geral</p>
        <p className="font-marca text-3xl font-extrabold sm:text-4xl">
          {formatarReais(Math.abs(saldo_geral))}
        </p>
        <p className="mt-1 text-marca-100">
          {recebe && `Você recebe no total entre ${grupos.length} ${grupos.length === 1 ? 'grupo' : 'grupos'}.`}
          {deve && `Você deve no total entre ${grupos.length} ${grupos.length === 1 ? 'grupo' : 'grupos'}.`}
          {!recebe && !deve && 'Você está quite em todos os grupos. 🎉'}
        </p>
      </section>

      {/* Grupos */}
      <section>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-marca text-xl font-bold text-tinta">Seus grupos</h2>
          <Link to="/app/grupos/novo" className="btn-primario">
            + Novo grupo
          </Link>
        </div>

        {grupos.length === 0 ? (
          <EmptyState
            titulo="Nenhum grupo ainda"
            descricao="Crie um grupo para começar a registrar despesas e dividir contas com seus amigos."
            acao={<Link to="/app/grupos/novo" className="btn-primario">Criar primeiro grupo</Link>}
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {grupos.map((g) => (
              <CartaoGrupo key={g.id_grupo} grupo={g} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
