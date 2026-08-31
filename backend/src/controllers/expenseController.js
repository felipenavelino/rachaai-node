/**
 * Controller de despesas.
 * RF5 (Registrar Despesa), RF6 (Definir Divisão: igualitária ou personalizada),
 * edição e exclusão de despesas, e RF11 (notifica participantes).
 */
const { query } = require('../config/db');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { ehMembro } = require('../utils/groupData');
const { toCents } = require('../utils/settlement');

/**
 * Monta a lista de divisões (rateio) de uma despesa a partir do corpo recebido,
 * validando os valores. Reutilizada por registrar e editar.
 * @returns {Array<{id_usuario:number, valor_devido:number}>}
 */
async function montarListaDivisoes(idGrupo, valorNum, corpo) {
  const { tipo_divisao = 'igual', participantes, divisoes } = corpo;

  if (tipo_divisao === 'personalizada') {
    if (!Array.isArray(divisoes) || divisoes.length === 0) {
      throw new AppError('Informe as divisões personalizadas.', 400);
    }
    const soma = divisoes.reduce((s, d) => s + toCents(d.valor_devido), 0);
    if (soma !== toCents(valorNum)) {
      throw new AppError(
        'A soma das divisões personalizadas deve ser igual ao valor da despesa.',
        400
      );
    }
    return divisoes.map((d) => ({
      id_usuario: Number(d.id_usuario),
      valor_devido: Number(Number(d.valor_devido).toFixed(2)),
    }));
  }

  // Divisão igualitária entre os participantes (ou todos os membros).
  let ids =
    Array.isArray(participantes) && participantes.length
      ? participantes.map(Number)
      : (await query(`SELECT id_usuario FROM membro_grupo WHERE id_grupo = $1`, [idGrupo])).rows.map(
          (r) => Number(r.id_usuario)
        );

  const n = ids.length;
  if (n === 0) throw new AppError('Nenhum participante para o rateio.', 400);

  // Reparte em centavos e distribui o resto para os primeiros, somando exato.
  const totalCents = toCents(valorNum);
  const base = Math.floor(totalCents / n);
  const resto = totalCents - base * n;
  return ids.map((id, idx) => {
    const cents = base + (idx < resto ? 1 : 0);
    return { id_usuario: id, valor_devido: Number((cents / 100).toFixed(2)) };
  });
}

// POST /api/groups/:id/expenses — RF5/RF6.
const registrar = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }

  const { descricao, valor, categoria, id_pagador } = req.body;
  if (!descricao || !descricao.trim()) throw new AppError('Informe a descrição.', 400);
  const valorNum = Number(valor);
  if (!(valorNum > 0)) throw new AppError('O valor deve ser positivo.', 400);
  const pagador = Number(id_pagador) || req.usuario.id;

  const listaDivisoes = await montarListaDivisoes(idGrupo, valorNum, req.body);

  const { rows } = await query(
    `INSERT INTO despesa (id_grupo, id_pagador, descricao, valor, categoria)
     VALUES ($1, $2, $3, $4, $5) RETURNING *`,
    [idGrupo, pagador, descricao.trim(), valorNum, categoria || 'Outros']
  );
  const despesa = rows[0];

  for (const d of listaDivisoes) {
    await query(
      `INSERT INTO divisao (id_despesa, id_usuario, valor_devido) VALUES ($1, $2, $3)`,
      [despesa.id_despesa, d.id_usuario, d.valor_devido]
    );
  }

  await notificarNovaDespesa(idGrupo, despesa, listaDivisoes, pagador);

  res.status(201).json({ despesa, divisoes: listaDivisoes });
});

// PUT /api/groups/:id/expenses/:idDespesa — edita uma despesa e refaz o rateio.
const editar = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  const idDespesa = Number(req.params.idDespesa);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }

  const { rows: existentes } = await query(
    `SELECT * FROM despesa WHERE id_despesa = $1 AND id_grupo = $2`,
    [idDespesa, idGrupo]
  );
  if (!existentes[0]) throw new AppError('Despesa não encontrada.', 404);

  const atual = existentes[0];
  const descricao = req.body.descricao ?? atual.descricao;
  const categoria = req.body.categoria ?? atual.categoria;
  const valorNum = req.body.valor !== undefined ? Number(req.body.valor) : Number(atual.valor);
  const pagador = req.body.id_pagador !== undefined ? Number(req.body.id_pagador) : Number(atual.id_pagador);

  if (!descricao || !String(descricao).trim()) throw new AppError('Informe a descrição.', 400);
  if (!(valorNum > 0)) throw new AppError('O valor deve ser positivo.', 400);

  // Recalcula o rateio (usa o novo corpo; se não vier divisão, reparte igual).
  const listaDivisoes = await montarListaDivisoes(idGrupo, valorNum, req.body);

  // Validado tudo: aplica as mudanças (atualiza despesa e regrava divisões).
  await query(
    `UPDATE despesa SET descricao = $1, valor = $2, categoria = $3, id_pagador = $4
      WHERE id_despesa = $5`,
    [String(descricao).trim(), valorNum, categoria || 'Outros', pagador, idDespesa]
  );
  await query(`DELETE FROM divisao WHERE id_despesa = $1`, [idDespesa]);
  for (const d of listaDivisoes) {
    await query(
      `INSERT INTO divisao (id_despesa, id_usuario, valor_devido) VALUES ($1, $2, $3)`,
      [idDespesa, d.id_usuario, d.valor_devido]
    );
  }

  const { rows } = await query(`SELECT * FROM despesa WHERE id_despesa = $1`, [idDespesa]);
  res.json({ despesa: rows[0], divisoes: listaDivisoes });
});

// DELETE /api/groups/:id/expenses/:idDespesa — exclui a despesa (divisões via CASCADE).
const remover = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  const idDespesa = Number(req.params.idDespesa);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }

  const { rows } = await query(
    `DELETE FROM despesa WHERE id_despesa = $1 AND id_grupo = $2 RETURNING id_despesa`,
    [idDespesa, idGrupo]
  );
  if (!rows[0]) throw new AppError('Despesa não encontrada.', 404);
  res.json({ mensagem: 'Despesa excluída com sucesso.' });
});

// Notifica os demais participantes sobre a nova despesa (RF11).
async function notificarNovaDespesa(idGrupo, despesa, listaDivisoes, pagador) {
  const { rows } = await query(`SELECT nome FROM grupo WHERE id_grupo = $1`, [idGrupo]);
  const nomeGrupo = rows[0]?.nome || 'grupo';
  for (const d of listaDivisoes) {
    if (d.id_usuario === pagador) continue;
    await query(
      `INSERT INTO notificacao (id_usuario, tipo, mensagem)
       VALUES ($1, 'nova_despesa', $2)`,
      [
        d.id_usuario,
        `Nova despesa "${despesa.descricao}" em ${nomeGrupo}: você deve R$ ${d.valor_devido.toFixed(2)}.`,
      ]
    );
  }
}

module.exports = { registrar, editar, remover };
