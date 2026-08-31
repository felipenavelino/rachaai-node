import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import api, { mensagemDeErro } from '../api/client.js';
import Avatar from '../components/Avatar.jsx';
import { EmptyState } from '../components/ui.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';
import { formatarReais } from '../utils/format.js';

function CartaoTransferencia({ t, onConfirmar, confirmando, confirmada }) {
  return (
    <div className={`carta flex flex-wrap items-center gap-3 p-4 ${confirmada ? 'opacity-60' : ''}`}>
      <div className="flex items-center gap-2">
        <Avatar apelido={t.de_apelido} tamanho="sm" />
        <span className="text-sm font-semibold text-tinta">{t.de_apelido}</span>
      </div>
      <span className="text-slate-300">→</span>
      <span className="font-semibold text-divida-600">{formatarReais(t.valor)}</span>
      <span className="text-slate-300">→</span>
      <div className="flex items-center gap-2">
        <Avatar apelido={t.para_apelido} tamanho="sm" />
        <span className="text-sm font-semibold text-tinta">{t.para_apelido}</span>
      </div>
      <div className="ml-auto">
        {confirmada ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-marca-50 px-3 py-1.5 text-sm font-semibold text-marca-700">
            ✓ Confirmado
          </span>
        ) : (
          <button onClick={onConfirmar} className="btn-primario py-2" disabled={confirmando}>
            {confirmando ? <Spinner className="h-4 w-4" /> : '✓ Confirmar'}
          </button>
        )}
      </div>
    </div>
  );
}

export default function Settlement() {
  const { id } = useParams();
  const [dados, setDados] = useState(null);
  const [nomeGrupo, setNomeGrupo] = useState('');
  const [erro, setErro] = useState('');
  const [confirmando, setConfirmando] = useState(null);
  const [confirmadas, setConfirmadas] = useState(new Set());

  const carregar = useCallback(() => {
    Promise.all([
      api.get(`/groups/${id}/settlement`),
      api.get(`/groups/${id}`),
    ])
      .then(([acerto, grupo]) => {
        setDados(acerto.data);
        setNomeGrupo(grupo.data.grupo.nome);
      })
      .catch((e) => setErro(mensagemDeErro(e)));
  }, [id]);

  useEffect(() => { carregar(); }, [carregar]);

  async function confirmar(t, indice) {
    setConfirmando(indice);
    setErro('');
    try {
      await api.post(`/groups/${id}/settlement/confirm`, {
        id_pagador: t.de,
        id_recebedor: t.para,
        valor: t.valor,
      });
      setConfirmadas((s) => new Set(s).add(indice));
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setConfirmando(null);
    }
  }

  if (erro && !dados) return <p className="rounded-xl bg-divida-50 px-4 py-3 text-divida-700">{erro}</p>;
  if (!dados) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  const { transferencias, total_transferencias } = dados;
  const todasConfirmadas = total_transferencias > 0 && confirmadas.size === total_transferencias;

  return (
    <div className="mx-auto max-w-2xl space-y-5 surge">
      <div>
        <Link to={`/app/grupos/${id}`} className="mb-2 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-marca-700">
          ‹ Voltar ao grupo
        </Link>
        <h1 className="font-marca text-2xl font-bold text-tinta">Acerto do grupo · {nomeGrupo}</h1>
      </div>

      {erro && <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700">{erro}</p>}

      {total_transferencias === 0 ? (
        <EmptyState
          titulo="Tudo quite por aqui! 🎉"
          descricao="Ninguém deve nada a ninguém neste grupo. Quando houver dívidas, o acerto otimizado aparece aqui."
          acao={<Link to={`/app/grupos/${id}`} className="btn-secundario">Voltar ao grupo</Link>}
        />
      ) : (
        <>
          <div className="flex items-start gap-3 rounded-xl2 bg-marca-50 p-4 text-marca-800">
            <span className="text-xl">⚖</span>
            <p className="text-sm">
              {total_transferencias === 1 ? 'Apenas 1 transferência resolve' : `Apenas ${total_transferencias} transferências resolvem`}{' '}
              todas as dívidas do grupo — o menor número possível de pagamentos.
            </p>
          </div>

          <div className="space-y-3">
            {transferencias.map((t, i) => (
              <CartaoTransferencia
                key={i}
                t={t}
                indice={i}
                confirmando={confirmando === i}
                confirmada={confirmadas.has(i)}
                onConfirmar={() => confirmar(t, i)}
              />
            ))}
          </div>

          <p className="text-center text-sm text-slate-500">
            Ao confirmar, os saldos do grupo são atualizados e o histórico registra o pagamento.
          </p>

          {todasConfirmadas && (
            <div className="carta bg-marca-50 p-5 text-center text-marca-800">
              <p className="font-marca text-lg font-bold">Grupo acertado! 🎉</p>
              <Link to={`/app/grupos/${id}`} className="btn-primario mt-3">Ver saldos atualizados</Link>
            </div>
          )}
        </>
      )}
    </div>
  );
}
