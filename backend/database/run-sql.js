/**
 * Executa um arquivo .sql contra o banco configurado (.env).
 * Uso: node database/run-sql.js <arquivo.sql>   (caminho relativo a /database)
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { getPool } = require('../src/config/db');

async function main() {
  const arquivo = process.argv[2];
  if (!arquivo) {
    console.error('Uso: node database/run-sql.js <arquivo.sql>');
    process.exit(1);
  }
  const caminho = path.isAbsolute(arquivo) ? arquivo : path.join(__dirname, arquivo);
  const sql = fs.readFileSync(caminho, 'utf8');

  const pool = getPool();
  try {
    await pool.query(sql);
    console.log(`✔ Executado: ${path.basename(caminho)}`);
  } catch (e) {
    console.error(`✖ Erro ao executar ${path.basename(caminho)}:`, e.message);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

main();
