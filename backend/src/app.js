/**
 * Definição da aplicação Express (separada do listen para facilitar os testes).
 */
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const groupRoutes = require('./routes/groupRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const { errorHandler } = require('./middleware/errorHandler');

function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json());

  // Healthcheck
  app.get('/api/health', (req, res) => res.json({ status: 'ok', servico: 'RachaAí API' }));

  // Rotas
  app.use('/api/auth', authRoutes);
  app.use('/api/groups', groupRoutes);
  app.use('/api/notifications', notificationRoutes);

  // 404
  app.use((req, res) => res.status(404).json({ erro: 'Rota não encontrada.' }));

  // Tratamento de erros (sempre por último)
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
