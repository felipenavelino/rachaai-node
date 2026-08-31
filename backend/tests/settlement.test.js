/**
 * Testes unitários do cálculo do acerto otimizado (Seção 6 da especificação).
 * Não exigem banco de dados.
 */
const {
  calcularSaldos,
  otimizarAcerto,
  gerarAcertoOtimizado,
} = require('../src/utils/settlement');

describe('calcularSaldos', () => {
  test('saldo = pagou - devia, soma dos saldos é zero', () => {
    // Ana paga 100, dividido igualmente entre Ana(1) e Bruno(2): cada um deve 50.
    const despesas = [
      { id_pagador: 1, valor: 100, divisoes: [
        { id_usuario: 1, valor_devido: 50 },
        { id_usuario: 2, valor_devido: 50 },
      ] },
    ];
    const saldos = calcularSaldos(despesas, [1, 2]);
    expect(saldos.get(1)).toBe(50);  // pagou 100, devia 50
    expect(saldos.get(2)).toBe(-50); // pagou 0, devia 50
    const total = [...saldos.values()].reduce((a, b) => a + b, 0);
    expect(total).toBe(0);
  });

  test('membro sem despesas tem saldo zero', () => {
    const saldos = calcularSaldos([], [1, 2, 3]);
    expect(saldos.get(3)).toBe(0);
  });
});

describe('otimizarAcerto', () => {
  test('cenário do protótipo: Ana +45, Bruno -30, Carla -15, Diego 0', () => {
    const saldos = new Map([[1, 45], [2, -30], [3, -15], [4, 0]]);
    const t = otimizarAcerto(saldos);

    // Apenas 2 transferências resolvem todas as dívidas (como no protótipo).
    expect(t).toHaveLength(2);
    expect(t).toContainEqual({ de: 2, para: 1, valor: 30 }); // Bruno -> Ana
    expect(t).toContainEqual({ de: 3, para: 1, valor: 15 }); // Carla -> Ana
  });

  test('grupo já quitado não gera transferências', () => {
    expect(otimizarAcerto(new Map([[1, 0], [2, 0]]))).toEqual([]);
  });

  test('nº de transferências nunca excede (nº de pessoas - 1)', () => {
    const saldos = new Map([[1, 60], [2, -10], [3, -20], [4, -30]]);
    const t = otimizarAcerto(saldos);
    expect(t.length).toBeLessThanOrEqual(3);
    // Todo o crédito de 60 da pessoa 1 é coberto.
    const recebido = t.filter((x) => x.para === 1).reduce((s, x) => s + x.valor, 0);
    expect(recebido).toBeCloseTo(60, 2);
  });

  test('aceita objeto simples além de Map', () => {
    const t = otimizarAcerto({ 1: 10, 2: -10 });
    expect(t).toEqual([{ de: 2, para: 1, valor: 10 }]);
  });

  test('saldos com centavos são tratados sem erro de ponto flutuante', () => {
    const saldos = new Map([[1, 0.1], [2, 0.2], [3, -0.3]]);
    const t = otimizarAcerto(saldos);
    const total = t.reduce((s, x) => s + x.valor, 0);
    expect(total).toBeCloseTo(0.3, 2);
    // Pessoa 3 deve pagar exatamente 0.30 no total.
    const pago3 = t.filter((x) => x.de === 3).reduce((s, x) => s + x.valor, 0);
    expect(pago3).toBeCloseTo(0.3, 2);
  });

  test('cada transferência casa maior devedor com maior credor', () => {
    const saldos = new Map([[1, 50], [2, 40], [3, -70], [4, -20]]);
    const t = otimizarAcerto(saldos);
    // Maior devedor (3, -70) paga primeiro ao maior credor (1, +50).
    expect(t[0]).toEqual({ de: 3, para: 1, valor: 50 });
  });
});

describe('gerarAcertoOtimizado (ponta a ponta)', () => {
  test('das despesas direto às transferências', () => {
    const despesas = [
      { id_pagador: 1, valor: 90, divisoes: [
        { id_usuario: 1, valor_devido: 30 },
        { id_usuario: 2, valor_devido: 30 },
        { id_usuario: 3, valor_devido: 30 },
      ] },
    ];
    const t = gerarAcertoOtimizado(despesas, [1, 2, 3]);
    expect(t).toContainEqual({ de: 2, para: 1, valor: 30 });
    expect(t).toContainEqual({ de: 3, para: 1, valor: 30 });
    expect(t).toHaveLength(2);
  });
});
