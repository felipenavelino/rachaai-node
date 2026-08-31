/**
 * Conexão com o PostgreSQL via pool de conexões (biblioteca `pg`).
 *
 * O pool é injetável: durante os testes, `setPool()` substitui o pool real por
 * um banco em memória (pg-mem), permitindo rodar a suíte sem um servidor
 * PostgreSQL ativo.
 */
require('dotenv').config();
const { Pool } = require('pg');

let pool;

function createDefaultPool() {
  // Se DATABASE_URL estiver definida, usa-a; senão, monta a partir das partes.
  if (process.env.DATABASE_URL) {
    return new Pool({ connectionString: process.env.DATABASE_URL });
  }
  return new Pool({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT) || 5432,
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    database: process.env.DB_NAME || 'rachaai',
  });
}

function getPool() {
  if (!pool) pool = createDefaultPool();
  return pool;
}

/** Substitui o pool (usado pelos testes com pg-mem). */
function setPool(novoPool) {
  pool = novoPool;
}

/** Atalho para executar consultas parametrizadas. */
function query(text, params) {
  return getPool().query(text, params);
}

module.exports = { getPool, setPool, query };
