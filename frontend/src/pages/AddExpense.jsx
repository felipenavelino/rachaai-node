import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { mensagemDeErro } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import { Spinner } from '../components/ProtectedRoute.jsx';
import { formatarReais } from '../utils/format.js';

const CATEGORIAS = ['Alimentação', 'Transporte', 'Mercado', 'Hospedagem', 'Lazer', 'Contas', 'Outros'];

export default function AddExpense() {
  const { id, idDespesa } = useParams();
  const editando = Boolean(idDespesa);
  const { usuario } = useAuth();
  const navigate = useNavigate();

  const [membros, setMembros] = useState(null);
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  const [descricao, setDescricao] = useState('');
  const [valor, setValor] = useState('');
  const [categoria, setCategoria] = useState('Alimentação');
  const [pagador, setPagador] = useState(null);
  const [tipoDivisao, setTipoDivisao] = useState('igual');
  const [participantes, setParticipantes] = useState(new Set());
  const [valoresCustom, setValoresCustom] = useState({}); // id -> string

  useEffect(() => {
    api.get(`/groups/${id}`).then(({ data }) => {
      setMembros(data.membros);

      if (editando) {
        // Modo edição: pré-carrega a despesa existente.
        const d = data.despesas.find((x) => Number(x.id_despesa) === Number(idDespesa));
        if (!d) { setErro('Despesa não encontrada.'); return; }
        setDescricao(d.descricao);
        setValor(String(d.valor));
        setCategoria(d.categoria || 'Outros');
        setPagador(Number(d.id_pagador));

        const divs = d.divisoes || [];
        const valores = divs.map((x) => Number(x.valor_devido));
        const todosIguais = valores.length > 0 && valores.every((v) => Math.abs(v - valores[0]) < 0.01);
        if (todosIguais) {
          setTipoDivisao('igual');
          setParticipantes(new Set(divs.map((x) => Number(x.id_usuario))));
        } else {
          setTipoDivisao('personalizada');
          const mapa = {};
          divs.forEach((x) => { mapa[x.id_usuario] = String(x.valor_devido); });
          setValoresCustom(mapa);
        }
      } else {
        setPagador(usuario?.id_usuario ?? usuario?.id ?? data.membros[0]?.id_usuario);
        setParticipantes(new Set(data.membros.map((m) => m.id_usuario)));
      }
    }).catch((e) => setErro(mensagemDeErro(e)));
  }, [id, usuario, editando, idDespesa]);

  function alternarParticipante(idUsuario) {
    setParticipantes((s) => {
      const novo = new Set(s);
      if (novo.has(idUsuario)) novo.delete(idUsuario);
      else novo.add(idUsuario);
      return novo;
    });
  }

  const valorNum = Number(valor) || 0;

  // Prévia da divisão igual.
  const previewIgual = useMemo(() => {
    const n = participantes.size;
    if (!n || !valorNum) return 0;
    return valorNum / n;
  }, [participantes, valorNum]);

  // Soma da divisão personalizada para validação visual.
  const somaCustom = useMemo(
    () => Object.values(valoresCustom).reduce((acc, v) => acc + (Number(v) || 0), 0),
    [valoresCustom]
  );

  async function aoEnviar(e) {
    e.preventDefault();
    setErro('');

    if (!descricao.trim()) return setErro('Informe a descrição.');
    if (!(valorNum > 0)) return setErro('Informe um valor maior que zero.');

    let corpo = {
      descricao: descricao.trim(),
      valor: valorNum,
      categoria,
      id_pagador: pagador,
      tipo_divisao: tipoDivisao,
    };

    if (tipoDivisao === 'igual') {
      if (participantes.size === 0) return setErro('Selecione ao menos um participante.');
      corpo.participantes = [...participantes];
    } else {
      const divisoes = membros
        .map((m) => ({ id_usuario: m.id_usuario, valor_devido: Number(valoresCustom[m.id_usuario]) || 0 }))
        .filter((d) => d.valor_devido > 0);
      if (divisoes.length === 0) return setErro('Defina pelo menos um valor na divisão personalizada.');
      if (Math.abs(somaCustom - valorNum) > 0.01)
        return setErro(`A soma da divisão (${formatarReais(somaCustom)}) precisa ser igual ao valor total (${formatarReais(valorNum)}).`);
      corpo.divisoes = divisoes;
    }

    setEnviando(true);
    try {
      if (editando) {
        await api.put(`/groups/${id}/expenses/${idDespesa}`, corpo);
      } else {
        await api.post(`/groups/${id}/expenses`, corpo);
      }
      navigate(`/app/grupos/${id}`, { replace: true });
    } catch (err) {
      setErro(mensagemDeErro(err));
    } finally {
      setEnviando(false);
    }
  }

  if (erro && !membros) return <p className="rounded-xl bg-divida-50 px-4 py-3 text-divida-700">{erro}</p>;
  if (!membros) return <div className="flex justify-center py-20"><Spinner className="h-8 w-8" /></div>;

  return (
    <div className="mx-auto max-w-xl surge">
      <Link to={`/app/grupos/${id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-marca-700">
        ‹ Voltar ao grupo
      </Link>
      <h1 className="font-marca text-2xl font-bold text-tinta">
        {editando ? 'Editar despesa' : 'Adicionar despesa'}
      </h1>

      <form onSubmit={aoEnviar} className="carta mt-6 space-y-5 p-6">
        {erro && <p className="rounded-xl bg-divida-50 px-4 py-3 text-sm text-divida-700" role="alert">{erro}</p>}

        <div>
          <label htmlFor="descricao" className="rotulo">Descrição</label>
          <input id="descricao" className="campo" placeholder="Jantar restaurante"
            value={descricao} onChange={(e) => setDescricao(e.target.value)} required />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="valor" className="rotulo">Valor (R$)</label>
            <input id="valor" type="number" min="0" step="0.01" className="campo" placeholder="0,00"
              value={valor} onChange={(e) => setValor(e.target.value)} required />
          </div>
          <div>
            <label htmlFor="categoria" className="rotulo">Categoria</label>
            <select id="categoria" className="campo" value={categoria} onChange={(e) => setCategoria(e.target.value)}>
              {CATEGORIAS.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="pagador" className="rotulo">Quem pagou</label>
          <select id="pagador" className="campo" value={pagador ?? ''} onChange={(e) => setPagador(Number(e.target.value))}>
            {membros.map((m) => (
              <option key={m.id_usuario} value={m.id_usuario}>
                {m.apelido}{Number(m.id_usuario) === Number(usuario?.id_usuario || usuario?.id) ? ' (você)' : ''}
              </option>
            ))}
          </select>
        </div>

        {/* Tipo de divisão */}
        <div>
          <label className="rotulo">Como dividir</label>
          <div className="grid grid-cols-2 gap-2 rounded-xl bg-bruma p-1">
            {[['igual', 'Igualmente'], ['personalizada', 'Personalizada']].map(([valorTipo, rotulo]) => (
              <button
                key={valorTipo}
                type="button"
                onClick={() => setTipoDivisao(valorTipo)}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition ${
                  tipoDivisao === valorTipo ? 'bg-white text-marca-700 shadow-carta' : 'text-slate-500'
                }`}
              >
                {rotulo}
              </button>
            ))}
          </div>
        </div>

        {tipoDivisao === 'igual' ? (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">
              Participantes — cada um paga{' '}
              <strong className="text-tinta">{formatarReais(previewIgual)}</strong>
            </p>
            {membros.map((m) => (
              <label key={m.id_usuario} className="flex cursor-pointer items-center gap-3 rounded-xl border border-slate-100 px-3 py-2 hover:bg-bruma">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-marca-500"
                  checked={participantes.has(m.id_usuario)}
                  onChange={() => alternarParticipante(m.id_usuario)}
                />
                <Avatar nome={m.nome_completo} apelido={m.apelido} url={m.avatar_url} tamanho="sm" />
                <span className="text-sm font-medium text-tinta">{m.apelido}</span>
              </label>
            ))}
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-500">Valor de cada um</span>
              <span className={Math.abs(somaCustom - valorNum) < 0.01 && valorNum ? 'text-marca-700' : 'text-divida-600'}>
                Soma: {formatarReais(somaCustom)} / {formatarReais(valorNum)}
              </span>
            </div>
            {membros.map((m) => (
              <div key={m.id_usuario} className="flex items-center gap-3 rounded-xl border border-slate-100 px-3 py-2">
                <Avatar nome={m.nome_completo} apelido={m.apelido} url={m.avatar_url} tamanho="sm" />
                <span className="flex-1 text-sm font-medium text-tinta">{m.apelido}</span>
                <input
                  type="number" min="0" step="0.01"
                  className="w-28 rounded-lg border border-slate-200 px-3 py-1.5 text-right text-sm focus:border-marca-500 focus:outline-none focus:ring-2 focus:ring-marca-100"
                  placeholder="0,00"
                  value={valoresCustom[m.id_usuario] ?? ''}
                  onChange={(e) => setValoresCustom((v) => ({ ...v, [m.id_usuario]: e.target.value }))}
                />
              </div>
            ))}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Link to={`/app/grupos/${id}`} className="btn-secundario">Cancelar</Link>
          <button type="submit" className="btn-primario" disabled={enviando}>
            {enviando ? <Spinner className="h-5 w-5" /> : editando ? 'Salvar alterações' : 'Salvar despesa'}
          </button>
        </div>
      </form>
    </div>
  );
}
