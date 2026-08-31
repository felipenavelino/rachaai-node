/**
 * Controller de notificações (RF11 — Tela de Notificações).
 */
const { query } = require('../config/db');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

// GET /api/notifications
const listar = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id_notificacao, tipo, mensagem, lida, data
       FROM notificacao WHERE id_usuario = $1
      ORDER BY data DESC, id_notificacao DESC`,
    [req.usuario.id]
  );
  const naoLidas = rows.filter((n) => !n.lida).length;
  res.json({ notificacoes: rows, nao_lidas: naoLidas });
});

// PUT /api/notifications/:id/read
const marcarLida = asyncHandler(async (req, res) => {
  await query(
    `UPDATE notificacao SET lida = TRUE
      WHERE id_notificacao = $1 AND id_usuario = $2`,
    [Number(req.params.id), req.usuario.id]
  );
  res.json({ mensagem: 'Notificação marcada como lida.' });
});

// PUT /api/notifications/read-all
const marcarTodasLidas = asyncHandler(async (req, res) => {
  await query(`UPDATE notificacao SET lida = TRUE WHERE id_usuario = $1`, [req.usuario.id]);
  res.json({ mensagem: 'Todas as notificações foram marcadas como lidas.' });
});

// DELETE /api/notifications/:id — remove uma notificação do usuário.
const remover = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `DELETE FROM notificacao WHERE id_notificacao = $1 AND id_usuario = $2 RETURNING id_notificacao`,
    [Number(req.params.id), req.usuario.id]
  );
  if (!rows[0]) throw new AppError('Notificação não encontrada.', 404);
  res.json({ mensagem: 'Notificação removida.' });
});

module.exports = { listar, marcarLida, marcarTodasLidas, remover };
