/**
 * Cálculo do Acerto Otimizado (Seção 6 da especificação).
 *
 * A funcionalidade central da RachaAí: a partir do saldo líquido de cada
 * membro, determina o MENOR conjunto possível de transferências que quita o
 * grupo, usando uma estratégia gulosa (greedy) de simplificação de dívidas.
 *
 * Estratégia:
 *   1. Separa membros em credores (saldo > 0) e devedores (saldo < 0).
 *   2. Repetidamente, o MAIOR devedor transfere ao MAIOR credor o MENOR dos
 *      dois valores absolutos, abatendo integralmente ao menos um saldo por
 *      iteração. Como cada passo zera ao menos uma pessoa, o procedimento
 *      termina em poucas operações (no máximo n-1 transferências).
 */

// Centavos evitam erros de ponto flutuante ao trabalhar com dinheiro.
const toCents = (valor) => Math.round(Number(valor) * 100);
const toReais = (cents) => Number((cents / 100).toFixed(2));

/**
 * Calcula o saldo líquido de cada participante a partir das despesas.
 *
 * saldo = (total que a pessoa PAGOU) - (total que a pessoa DEVIA)
 *
 * @param {Array} despesas  Lista de despesas, cada uma com:
 *   { id_pagador, valor, divisoes: [{ id_usuario, valor_devido }] }
 * @param {Array<number>} membros  IDs de todos os membros do grupo.
 * @returns {Map<number, number>} Mapa id_usuario -> saldo (em reais).
 */
function calcularSaldos(despesas, membros = []) {
  const saldosCents = new Map();
  for (const id of membros) saldosCents.set(Number(id), 0);

  const add = (id, cents) => {
    const key = Number(id);
    saldosCents.set(key, (saldosCents.get(key) || 0) + cents);
  };

  for (const despesa of despesas) {
    add(despesa.id_pagador, toCents(despesa.valor)); // pagou: credita
    for (const div of despesa.divisoes || []) {
      add(div.id_usuario, -toCents(div.valor_devido)); // deve: debita
    }
  }

  const saldos = new Map();
  for (const [id, cents] of saldosCents) saldos.set(id, toReais(cents));
  return saldos;
}

/**
 * A partir dos saldos líquidos, produz a lista otimizada de transferências.
 *
 * @param {Map<number, number>|Object} saldos  id_usuario -> saldo (reais).
 * @returns {Array<{de: number, para: number, valor: number}>}
 *   Lista de transferências no formato "de paga R$ valor para para".
 */
function otimizarAcerto(saldos) {
  const entradas =
    saldos instanceof Map ? Array.from(saldos.entries()) : Object.entries(saldos);

  // Trabalha em centavos para precisão exata.
  const credores = []; // { id, valor } com valor > 0
  const devedores = []; // { id, valor } com valor > 0 (módulo da dívida)

  for (const [id, saldo] of entradas) {
    const cents = toCents(saldo);
    if (cents > 0) credores.push({ id: Number(id), valor: cents });
    else if (cents < 0) devedores.push({ id: Number(id), valor: -cents });
  }

  // Maior valor primeiro: sempre casamos o maior credor com o maior devedor.
  credores.sort((a, b) => b.valor - a.valor);
  devedores.sort((a, b) => b.valor - a.valor);

  const transferencias = [];
  let i = 0; // índice do maior credor
  let j = 0; // índice do maior devedor

  while (i < credores.length && j < devedores.length) {
    const credor = credores[i];
    const devedor = devedores[j];
    const valor = Math.min(credor.valor, devedor.valor); // abate o menor

    transferencias.push({
      de: devedor.id,
      para: credor.id,
      valor: toReais(valor),
    });

    credor.valor -= valor;
    devedor.valor -= valor;

    if (credor.valor === 0) i++; // credor quitado
    if (devedor.valor === 0) j++; // devedor quitado
  }

  return transferencias;
}

/**
 * Conveniência: das despesas direto às transferências otimizadas.
 */
function gerarAcertoOtimizado(despesas, membros) {
  const saldos = calcularSaldos(despesas, membros);
  return otimizarAcerto(saldos);
}

module.exports = { calcularSaldos, otimizarAcerto, gerarAcertoOtimizado, toCents, toReais };
