/**
 * Cria um PostgreSQL em memória (pg-mem) com o schema da aplicação e injeta o
 * pool resultante no módulo de configuração, permitindo rodar os testes de
 * integração sem um servidor de banco real.
 */
const fs = require('fs');
const path = require('path');
const { newDb } = require('pg-mem');
const { setPool } = require('../../src/config/db');

const schema = fs.readFileSync(
  path.join(__dirname, '..', '..', 'database', 'schema.sql'),
  'utf8'
);

function criarBancoDeTeste() {
  const db = newDb({ autoCreateForeignKeyIndices: true });
  db.public.none(schema);
  const { Pool } = db.adapters.createPg();
  const pool = new Pool();
  setPool(pool);
  return pool;
}

module.exports = { criarBancoDeTeste };
