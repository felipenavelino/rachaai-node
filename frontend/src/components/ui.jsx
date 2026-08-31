import { formatarSaldo } from '../utils/format.js';

// Etiqueta de saldo com cor: verde (recebe), coral (paga), cinza (quite).
export function SaldoTag({ valor, prefixo, tamanho = 'md' }) {
  const { texto, tom } = formatarSaldo(valor);
  const cores = {
    positivo: 'text-marca-700',
    negativo: 'text-divida-600',
    neutro: 'text-slate-400',
  };
  const escala = tamanho === 'lg' ? 'text-lg' : 'text-sm';
  return (
    <span className={`font-semibold ${cores[tom]} ${escala}`}>
      {prefixo}
      {texto}
    </span>
  );
}

export function EmptyState({ titulo, descricao, acao }) {
  return (
    <div className="carta flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="mb-1 flex h-12 w-12 items-center justify-center rounded-full bg-marca-50 text-2xl">
        ✦
      </div>
      <h3 className="font-marca text-lg font-bold text-tinta">{titulo}</h3>
      {descricao && <p className="max-w-sm text-sm text-slate-500">{descricao}</p>}
      {acao && <div className="mt-2">{acao}</div>}
    </div>
  );
}
