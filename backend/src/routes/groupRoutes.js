const router = require('express').Router();
const { autenticar } = require('../middleware/auth');
const grupos = require('../controllers/groupController');
const despesas = require('../controllers/expenseController');
const acertos = require('../controllers/settlementController');

router.use(autenticar); // todas as rotas de grupo exigem autenticação

// Grupos
router.get('/', grupos.listar);
router.post('/', grupos.criar);
router.get('/:id', grupos.detalhar);
router.put('/:id', grupos.editar);
router.delete('/:id', grupos.remover);

// Membros
router.post('/:id/members', grupos.adicionarMembro);
router.delete('/:id/members/:idUsuario', grupos.removerMembro);

// Despesas
router.post('/:id/expenses', despesas.registrar);
router.put('/:id/expenses/:idDespesa', despesas.editar);
router.delete('/:id/expenses/:idDespesa', despesas.remover);

// Acerto otimizado e histórico
router.get('/:id/settlement', acertos.gerar);
router.post('/:id/settlement/confirm', acertos.confirmar);
router.get('/:id/history', acertos.historico);

module.exports = router;
