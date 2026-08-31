/**
 * Controller de autenticação: cadastro e login de usuários.
 * RF1 (Cadastro de Usuário) e RF2 (Login de Usuário).
 */
const bcrypt = require('bcryptjs');
const { query } = require('../config/db');
const { gerarToken } = require('../middleware/auth');
const { asyncHandler, AppError } = require('../middleware/errorHandler');

const SALT_ROUNDS = 10;

// Remove o hash da senha antes de devolver o usuário ao cliente.
function sanitizar(u) {
  if (!u) return u;
  const { senha_hash, ...resto } = u;
  return resto;
}

// POST /api/auth/register
const registrar = asyncHandler(async (req, res) => {
  const { nome_completo, apelido, email, senha, avatar_url } = req.body;

  if (!nome_completo || !apelido || !email || !senha) {
    throw new AppError('Informe nome completo, apelido, e-mail e senha.', 400);
  }
  if (String(senha).length < 6) {
    throw new AppError('A senha deve ter ao menos 6 caracteres.', 400);
  }

  const senha_hash = await bcrypt.hash(senha, SALT_ROUNDS);

  const { rows } = await query(
    `INSERT INTO usuario (nome_completo, apelido, email, senha_hash, avatar_url)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id_usuario, nome_completo, apelido, email, avatar_url, data_criacao`,
    [nome_completo, apelido, email.toLowerCase().trim(), senha_hash, avatar_url || null]
  );

  const usuario = rows[0];
  res.status(201).json({ usuario, token: gerarToken(usuario) });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, senha } = req.body;
  if (!email || !senha) throw new AppError('Informe e-mail e senha.', 400);

  const { rows } = await query(
    `SELECT * FROM usuario WHERE email = $1`,
    [email.toLowerCase().trim()]
  );
  const usuario = rows[0];

  const ok = usuario && (await bcrypt.compare(senha, usuario.senha_hash));
  if (!ok) throw new AppError('E-mail ou senha inválidos.', 401);

  res.json({ usuario: sanitizar(usuario), token: gerarToken(usuario) });
});

// GET /api/auth/me  (perfil do usuário autenticado)
const perfil = asyncHandler(async (req, res) => {
  const { rows } = await query(
    `SELECT id_usuario, nome_completo, apelido, email, avatar_url, data_criacao
     FROM usuario WHERE id_usuario = $1`,
    [req.usuario.id]
  );
  if (!rows[0]) throw new AppError('Usuário não encontrado.', 404);
  res.json({ usuario: rows[0] });
});

// PUT /api/auth/me  (RF — Tela de Perfil: editar dados pessoais)
const atualizarPerfil = asyncHandler(async (req, res) => {
  const { nome_completo, apelido, avatar_url } = req.body;
  const { rows } = await query(
    `UPDATE usuario
       SET nome_completo = COALESCE($1, nome_completo),
           apelido       = COALESCE($2, apelido),
           avatar_url    = COALESCE($3, avatar_url)
     WHERE id_usuario = $4
     RETURNING id_usuario, nome_completo, apelido, email, avatar_url, data_criacao`,
    [nome_completo ?? null, apelido ?? null, avatar_url ?? null, req.usuario.id]
  );
  if (!rows[0]) throw new AppError('Usuário não encontrado.', 404);
  res.json({ usuario: rows[0] });
});

module.exports = { registrar, login, perfil, atualizarPerfil };
