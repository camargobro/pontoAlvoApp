import express from 'express';
import {
  atualizarUsuario,
  apagarUsuario,
  buscarUsuarios,
  criarUsuario,
  login
} from '../controller/usuariosController.js';
import { autenticar } from '../middlewares/autenticacaoUsuario.js';
import { exigirEmpresa, exigirPapel } from '../middlewares/exigirPapel.js';
import { limitarLogin } from '../middlewares/limiteRequisicoes.js';
import { validarObjectId } from '../middlewares/validarObjectId.js';

const router = express.Router();

router.post('/login', limitarLogin, login);

router.use(autenticar);
router.param('id', validarObjectId);
router.get('/', exigirPapel('gestor'), exigirEmpresa, buscarUsuarios);
router.post('/', exigirPapel('gestor'), exigirEmpresa, criarUsuario);
router.put('/:id', exigirPapel('gestor'), exigirEmpresa, atualizarUsuario);
router.delete('/:id', exigirPapel('gestor'), exigirEmpresa, apagarUsuario);

export default router;
