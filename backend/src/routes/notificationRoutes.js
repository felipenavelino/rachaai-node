const router = require('express').Router();
const { autenticar } = require('../middleware/auth');
const ctrl = require('../controllers/notificationController');

router.use(autenticar);
router.get('/', ctrl.listar);
router.put('/read-all', ctrl.marcarTodasLidas);
router.put('/:id/read', ctrl.marcarLida);
router.delete('/:id', ctrl.remover);

module.exports = router;
