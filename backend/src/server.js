/**
 * Ponto de entrada do servidor: sobe a API REST da RachaAí.
 */
require('dotenv').config();
const createApp = require('./app');

const PORT = process.env.PORT || 3001;
const app = createApp();

app.listen(PORT, () => {
  console.log(`🪙  RachaAí API rodando em http://localhost:${PORT}`);
  console.log(`   Healthcheck: http://localhost:${PORT}/api/health`);
});
