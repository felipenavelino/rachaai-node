const router = require('express').Router();
const ctrl = require('../controllers/authController');
const { autenticar } = require('../middleware/auth');

router.post('/register', ctrl.registrar);
router.post('/login', ctrl.login);
router.get('/me', autenticar, ctrl.perfil);
router.put('/me', autenticar, ctrl.atualizarPerfil);

module.exports = router;
