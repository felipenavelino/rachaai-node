// Formatação de moeda e saldos em pt-BR.

export function formatarReais(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

// Saldo com sinal explícito e rótulo: usado em "+ R$ 45,00" / "− R$ 30,00".
export function formatarSaldo(valor) {
  const n = Number(valor || 0);
  const abs = formatarReais(Math.abs(n));
  if (Math.abs(n) < 0.005) return { texto: 'quite', tom: 'neutro' };
  if (n > 0) return { texto: `+ ${abs}`, tom: 'positivo' };
  return { texto: `− ${abs}`, tom: 'negativo' };
}

export function iniciais(nomeOuApelido = '') {
  const partes = nomeOuApelido.trim().split(/\s+/);
  if (partes.length === 0 || partes[0] === '') return '?';
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[partes.length - 1][0]).toUpperCase();
}

// Paleta determinística por nome — mesma pessoa, mesma cor (como nos protótipos).
const PALETA = [
  'bg-marca-500',
  'bg-sky-500',
  'bg-amber-500',
  'bg-violet-500',
  'bg-rose-500',
  'bg-teal-500',
  'bg-indigo-500',
  'bg-orange-500',
];

export function corDoAvatar(chave = '') {
  let soma = 0;
  for (let i = 0; i < chave.length; i++) soma += chave.charCodeAt(i);
  return PALETA[soma % PALETA.length];
}

export function dataCurta(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: 'short',
  });
}
