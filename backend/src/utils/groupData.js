/**
 * Funções de apoio para carregar dados de um grupo e calcular saldos,
 * reaproveitadas pelo dashboard, pela tela do grupo e pelo acerto.
 */
const { query } = require('../config/db');
const { calcularSaldos } = require('./settlement');

/** IDs dos membros de um grupo. */
async function membrosDoGrupo(idGrupo) {
  const { rows } = await query(
    `SELECT id_usuario FROM membro_grupo WHERE id_grupo = $1`,
    [idGrupo]
  );
  return rows.map((r) => Number(r.id_usuario));
}

/** Despesas do grupo, cada uma com suas divisões aninhadas. */
async function despesasComDivisoes(idGrupo) {
  const { rows: despesas } = await query(
    `SELECT d.id_despesa, d.id_pagador, d.descricao, d.valor, d.categoria, d.data,
            u.apelido AS pagador_apelido, u.nome_completo AS pagador_nome
       FROM despesa d
       JOIN usuario u ON u.id_usuario = d.id_pagador
      WHERE d.id_grupo = $1
      ORDER BY d.data DESC, d.id_despesa DESC`,
    [idGrupo]
  );

  if (despesas.length === 0) return [];

  const ids = despesas.map((d) => d.id_despesa);
  const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
  const { rows: divisoes } = await query(
    `SELECT id_divisao, id_despesa, id_usuario, valor_devido
       FROM divisao
      WHERE id_despesa IN (${placeholders})`,
    ids
  );

  const porDespesa = new Map();
  for (const div of divisoes) {
    if (!porDespesa.has(div.id_despesa)) porDespesa.set(div.id_despesa, []);
    porDespesa.get(div.id_despesa).push(div);
  }
  for (const d of despesas) d.divisoes = porDespesa.get(d.id_despesa) || [];
  return despesas;
}

/**
 * Saldo líquido de cada membro do grupo, considerando apenas despesas
 * (acertos confirmados zeram parte das dívidas via registro de pagamento;
 * para simplicidade do MVP, o saldo é derivado das despesas + acertos pagos).
 */
async function saldosDoGrupo(idGrupo) {
  const membros = await membrosDoGrupo(idGrupo);
  const despesas = await despesasComDivisoes(idGrupo);
  const saldos = calcularSaldos(despesas, membros);

  // Acertos confirmados ajustam os saldos: pagador reduz dívida, recebedor
  // reduz crédito (o pagamento real já aconteceu fora do app).
  const { rows: acertos } = await query(
    `SELECT id_pagador, id_recebedor, valor
       FROM acerto WHERE id_grupo = $1 AND status = 'confirmado'`,
    [idGrupo]
  );
  for (const a of acertos) {
    const p = Number(a.id_pagador);
    const r = Number(a.id_recebedor);
    const v = Number(a.valor);
    saldos.set(p, Number(((saldos.get(p) || 0) + v).toFixed(2)));
    saldos.set(r, Number(((saldos.get(r) || 0) - v).toFixed(2)));
  }
  return saldos;
}

/** Garante que o usuário pertence ao grupo (autorização). */
async function ehMembro(idUsuario, idGrupo) {
  const { rows } = await query(
    `SELECT 1 FROM membro_grupo WHERE id_usuario = $1 AND id_grupo = $2`,
    [idUsuario, idGrupo]
  );
  return rows.length > 0;
}

/** Papel do usuário no grupo: 'admin', 'comum' ou null se não for membro. */
async function papelNoGrupo(idUsuario, idGrupo) {
  const { rows } = await query(
    `SELECT papel FROM membro_grupo WHERE id_usuario = $1 AND id_grupo = $2`,
    [idUsuario, idGrupo]
  );
  return rows[0]?.papel || null;
}

/** Verdadeiro se o usuário é administrador do grupo. */
async function ehAdmin(idUsuario, idGrupo) {
  return (await papelNoGrupo(idUsuario, idGrupo)) === 'admin';
}

/** Id de quem criou o grupo (não pode ser removido nem sair). */
async function idCriador(idGrupo) {
  const { rows } = await query(`SELECT id_criador FROM grupo WHERE id_grupo = $1`, [idGrupo]);
  return rows[0] ? Number(rows[0].id_criador) : null;
}

/**
 * Verdadeiro se o usuário tem "movimentação financeira" no grupo: pagou alguma
 * despesa ou participa de alguma divisão. Usado para impedir a remoção de um
 * membro que ainda tem impacto nos saldos (o que quebraria o rateio).
 */
async function temMovimentacao(idUsuario, idGrupo) {
  const { rows: pagou } = await query(
    `SELECT 1 FROM despesa WHERE id_grupo = $1 AND id_pagador = $2 LIMIT 1`,
    [idGrupo, idUsuario]
  );
  if (pagou.length) return true;
  const { rows: deve } = await query(
    `SELECT 1
       FROM divisao dv
       JOIN despesa d ON d.id_despesa = dv.id_despesa
      WHERE d.id_grupo = $1 AND dv.id_usuario = $2
      LIMIT 1`,
    [idGrupo, idUsuario]
  );
  return deve.length > 0;
}

module.exports = {
  membrosDoGrupo,
  despesasComDivisoes,
  saldosDoGrupo,
  ehMembro,
  papelNoGrupo,
  ehAdmin,
  idCriador,
  temMovimentacao,
};
