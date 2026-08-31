/**
 * Controller de grupos.
 * RF3 (Criar Grupo), RF4 (Adicionar Membros), RF7 (Visualizar Saldos),
 * RF10 (Visualizar Histórico) e dados da Tela Inicial / Dashboard.
 */
const { query } = require('../config/db');
const { asyncHandler, AppError } = require('../middleware/errorHandler');
const {
  saldosDoGrupo,
  despesasComDivisoes,
  ehMembro,
  ehAdmin,
  idCriador,
  temMovimentacao,
} = require('../utils/groupData');

// GET /api/groups  — grupos do usuário + saldo dele em cada um (dashboard).
const listar = asyncHandler(async (req, res) => {
  const idUsuario = req.usuario.id;
  const { rows: grupos } = await query(
    `SELECT g.id_grupo, g.nome, g.descricao, g.data_criacao
       FROM grupo g
       JOIN membro_grupo mg ON mg.id_grupo = g.id_grupo
      WHERE mg.id_usuario = $1`,
    [idUsuario]
  );
  grupos.sort((a, b) => new Date(b.data_criacao) - new Date(a.data_criacao));

  const comSaldo = [];
  let saldoGeral = 0;
  for (const g of grupos) {
    const saldos = await saldosDoGrupo(g.id_grupo);
    const meu = saldos.get(Number(idUsuario)) || 0;
    saldoGeral += meu;
    comSaldo.push({
      ...g,
      total_membros: saldos.size,
      meu_saldo: Number(meu.toFixed(2)),
    });
  }

  res.json({
    saldo_geral: Number(saldoGeral.toFixed(2)),
    grupos: comSaldo,
  });
});

// POST /api/groups — cria grupo; o criador vira admin e primeiro membro.
const criar = asyncHandler(async (req, res) => {
  const { nome, descricao, membros } = req.body;
  if (!nome || !nome.trim()) throw new AppError('Informe o nome do grupo.', 400);

  const { rows } = await query(
    `INSERT INTO grupo (nome, descricao, id_criador)
     VALUES ($1, $2, $3) RETURNING *`,
    [nome.trim(), descricao || null, req.usuario.id]
  );
  const grupo = rows[0];

  // Criador entra como admin.
  await query(
    `INSERT INTO membro_grupo (id_usuario, id_grupo, papel) VALUES ($1, $2, 'admin')`,
    [req.usuario.id, grupo.id_grupo]
  );

  // Membros iniciais (lista de e-mails), se fornecidos.
  if (Array.isArray(membros)) {
    for (const email of membros) {
      await adicionarMembroPorEmail(grupo.id_grupo, email);
    }
  }

  res.status(201).json({ grupo });
});

// Função auxiliar: adiciona membro por e-mail, ignorando duplicados.
async function adicionarMembroPorEmail(idGrupo, email) {
  if (!email) return;
  const { rows } = await query(`SELECT id_usuario FROM usuario WHERE email = $1`, [
    String(email).toLowerCase().trim(),
  ]);
  if (!rows[0]) return; // usuário inexistente é ignorado silenciosamente
  await query(
    `INSERT INTO membro_grupo (id_usuario, id_grupo, papel)
     VALUES ($1, $2, 'comum')
     ON CONFLICT (id_usuario, id_grupo) DO NOTHING`,
    [rows[0].id_usuario, idGrupo]
  );
}

// POST /api/groups/:id/members — RF4 Adicionar Membros.
const adicionarMembro = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }
  const { email } = req.body;
  const { rows } = await query(`SELECT id_usuario, apelido FROM usuario WHERE email = $1`, [
    String(email || '').toLowerCase().trim(),
  ]);
  if (!rows[0]) throw new AppError('Nenhum usuário com esse e-mail.', 404);

  await query(
    `INSERT INTO membro_grupo (id_usuario, id_grupo, papel)
     VALUES ($1, $2, 'comum')
     ON CONFLICT (id_usuario, id_grupo) DO NOTHING`,
    [rows[0].id_usuario, idGrupo]
  );
  res.status(201).json({ mensagem: `${rows[0].apelido} adicionado ao grupo.` });
});

// GET /api/groups/:id — detalhes: membros, despesas recentes e saldos.
const detalhar = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehMembro(req.usuario.id, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }

  const { rows: grupos } = await query(`SELECT * FROM grupo WHERE id_grupo = $1`, [idGrupo]);
  if (!grupos[0]) throw new AppError('Grupo não encontrado.', 404);

  const { rows: membros } = await query(
    `SELECT u.id_usuario, u.nome_completo, u.apelido, u.avatar_url, mg.papel, mg.data_entrada
       FROM membro_grupo mg
       JOIN usuario u ON u.id_usuario = mg.id_usuario
      WHERE mg.id_grupo = $1
      ORDER BY mg.data_entrada`,
    [idGrupo]
  );

  const despesas = await despesasComDivisoes(idGrupo);
  const saldosMap = await saldosDoGrupo(idGrupo);

  const saldos = membros.map((m) => ({
    id_usuario: m.id_usuario,
    apelido: m.apelido,
    nome_completo: m.nome_completo,
    avatar_url: m.avatar_url,
    saldo: Number((saldosMap.get(Number(m.id_usuario)) || 0).toFixed(2)),
  }));

  res.json({
    grupo: grupos[0],
    membros,
    total_despesas: despesas.length,
    despesas,
    saldos,
  });
});

// PUT /api/groups/:id — edita nome/descrição do grupo (somente admin).
const editar = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehAdmin(req.usuario.id, idGrupo))) {
    throw new AppError('Apenas administradores podem editar o grupo.', 403);
  }
  const { nome, descricao } = req.body;
  if (nome !== undefined && !String(nome).trim()) {
    throw new AppError('O nome do grupo não pode ficar vazio.', 400);
  }

  const { rows } = await query(
    `UPDATE grupo
        SET nome = COALESCE($1, nome),
            descricao = $2
      WHERE id_grupo = $3
      RETURNING *`,
    [nome ? nome.trim() : null, descricao ?? null, idGrupo]
  );
  if (!rows[0]) throw new AppError('Grupo não encontrado.', 404);
  res.json({ grupo: rows[0] });
});

// DELETE /api/groups/:id — exclui o grupo e tudo que depende dele (somente admin).
// As FKs com ON DELETE CASCADE removem membros, despesas, divisões e acertos.
const remover = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  if (!(await ehAdmin(req.usuario.id, idGrupo))) {
    throw new AppError('Apenas administradores podem excluir o grupo.', 403);
  }
  const { rows } = await query(
    `DELETE FROM grupo WHERE id_grupo = $1 RETURNING id_grupo`,
    [idGrupo]
  );
  if (!rows[0]) throw new AppError('Grupo não encontrado.', 404);
  res.json({ mensagem: 'Grupo excluído com sucesso.' });
});

// DELETE /api/groups/:id/members/:idUsuario — remove um membro (RF4).
// O admin remove qualquer um; um membro comum só pode remover a si mesmo (sair).
// Regras de integridade: o criador não pode ser removido e ninguém com
// movimentação financeira (despesas/divisões) pode sair sem antes zerar isso.
const removerMembro = asyncHandler(async (req, res) => {
  const idGrupo = Number(req.params.id);
  const alvo = Number(req.params.idUsuario);
  const solicitante = req.usuario.id;

  if (!(await ehMembro(solicitante, idGrupo))) {
    throw new AppError('Você não participa deste grupo.', 403);
  }
  const ehProprio = alvo === solicitante;
  if (!ehProprio && !(await ehAdmin(solicitante, idGrupo))) {
    throw new AppError('Apenas administradores podem remover outros membros.', 403);
  }
  if (!(await ehMembro(alvo, idGrupo))) {
    throw new AppError('Este usuário não é membro do grupo.', 404);
  }
  if (alvo === (await idCriador(idGrupo))) {
    throw new AppError(
      'O criador não pode sair do grupo. Transfira a administração ou exclua o grupo.',
      400
    );
  }
  if (await temMovimentacao(alvo, idGrupo)) {
    throw new AppError(
      'Este membro tem despesas ou divisões no grupo. Exclua as despesas relacionadas antes de removê-lo.',
      400
    );
  }

  await query(`DELETE FROM membro_grupo WHERE id_usuario = $1 AND id_grupo = $2`, [
    alvo,
    idGrupo,
  ]);
  res.json({
    mensagem: ehProprio ? 'Você saiu do grupo.' : 'Membro removido do grupo.',
  });
});

module.exports = {
  listar,
  criar,
  adicionarMembro,
  detalhar,
  editar,
  remover,
  removerMembro,
};
