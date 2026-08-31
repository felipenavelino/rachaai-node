/**
 * Controller de acertos.
 * RF8 (Gerar Acerto Otimizado), RF9 (Confirmar Pagamento) e RF10 (Histórico).
 */
const { query } = require('../config/db');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const { saldosDoGrupo, ehMembro } = require('../utils/groupData');
const { otimizarAcerto } = require('../utils/settlement');

// GET /api/groups/:id/settlement — calcula o acerto otimizado (não persiste).
const gerar = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }

  const saldos = await saldosDoGrupo(idGrupo);
  const transferencias = otimizarAcerto(saldos);

  // Enriquece com apelidos para exibição "quem paga a quem".
  const ids = new Set();
  transferencias.forEach((t) => { ids.add(t.de); ids.add(t.para); });
  const apelidos = await mapaApelidos([...ids]);

  res.json({
    transferencias: transferencias.map((t) => ({
      ...t,
      de_apelido: apelidos.get(t.de),
      para_apelido: apelidos.get(t.para),
    })),
    total_transferencias: transferencias.length,
  });
});

// POST /api/groups/:id/settlement/confirm — registra a quitação (RF9).
const confirmar = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }
  const { id_pagador, id_recebedor, valor } = req.body;
  if (!id_pagador || !id_recebedor || !(Number(valor) > 0)) {
    throw new AppError('Informe pagador, recebedor e valor válido.', 400);
  }
  if (Number(id_pagador) === Number(id_recebedor)) {
    throw new AppError('Pagador e recebedor devem ser diferentes.', 400);
  }

  const { rows } = await query(
    `INSERT INTO acerto (id_grupo, id_pagador, id_recebedor, valor, status)
     VALUES ($1, $2, $3, $4, 'confirmado') RETURNING *`,
    [idGrupo, id_pagador, id_recebedor, Number(valor)]
  );

  // Notifica o recebedor da confirmação de pagamento (RF11).
  const apelidos = await mapaApelidos([Number(id_pagador)]);
  await query(
    `INSERT INTO notificacao (id_usuario, tipo, mensagem)
     VALUES ($1, 'confirmacao_quitacao', $2)`,
    [
      id_recebedor,
      `${apelidos.get(Number(id_pagador)) || 'Um membro'} confirmou o pagamento de R$ ${Number(valor).toFixed(2)}.`,
    ]
  );

  res.status(201).json({ acerto: rows[0] });
});

// GET /api/groups/:id/history — despesas + acertos confirmados (RF10).
const historico = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }

  const { rows: despesas } = await query(
    `SELECT d.id_despesa, d.descricao, d.valor, d.categoria, d.data,
            u.apelido AS pagador
       FROM despesa d JOIN usuario u ON u.id_usuario = d.id_pagador
      WHERE d.id_grupo = $1 ORDER BY d.data DESC`,
    [idGrupo]
  );

  const { rows: acertos } = await query(
    `SELECT a.id_acerto, a.valor, a.status, a.data,
            p.apelido AS pagador, r.apelido AS recebedor
       FROM acerto a
       JOIN usuario p ON p.id_usuario = a.id_pagador
       JOIN usuario r ON r.id_usuario = a.id_recebedor
      WHERE a.id_grupo = $1 ORDER BY a.data DESC`,
    [idGrupo]
  );

  res.json({ despesas, acertos });
});

async function mapaApelidos(ids) {
  const mapa = new Map();
  if (!ids.length) return mapa;
  const placeholders = ids.map((_, i) => `$${i + 1}`).join(', ');
  const { rows } = await query(
    `SELECT id_usuario, apelido FROM usuario WHERE id_usuario IN (${placeholders})`,
    ids
  );
  rows.forEach((r) => mapa.set(Number(r.id_usuario), r.apelido));
  return mapa;
}

module.exports = { gerar, confirmar, historico };
