/**
 * Popula o banco com os dados de exemplo (seed.sql).
 * Uso: npm run db:seed   (requer schema já criado).
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getPool } = require('../src/config/db');

async function main() {
  const sql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');
  const pool = getPool();
  try {
    await pool.query(sql);
    console.log('✔ Banco populado com dados de exemplo.');
    console.log('  Usuários: ana@email.com, bruno@email.com, carla@email.com, diego@email.com');
    console.log('  Senha de todos: senha123');
  } catch (e) {
    console.error('✖ Erro ao popular o banco:', e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
