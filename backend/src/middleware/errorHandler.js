/**
 * Tratamento centralizado de erros e utilitário para controllers assíncronos.
 */

// Envolve um handler async para encaminhar rejeições ao errorHandler.
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

// Erro de aplicação com status HTTP associado.
class AppError extends Error {
  constructor(mensagem, status = 400) {
    super(mensagem);
    this.status = status;
  }
}

function errorHandler(err, req, res, _next) {
  // Violação de unicidade do PostgreSQL (ex.: e-mail já cadastrado).
  if (err.code === '23505') {
    return res.status(409).json({ erro: 'Registro já existente (valor duplicado).' });
  }
  // Violação de chave estrangeira.
  if (err.code === '23503') {
    return res.status(400).json({ erro: 'Referência inválida (registro relacionado inexistente).' });
  }

  const status = err.status || 500;
  if (status === 500) console.error(err);

  res.status(status).json({ erro: err.message || 'Erro interno do servidor.' });
}

module.exports = { asyncHandler, AppError, errorHandler };
