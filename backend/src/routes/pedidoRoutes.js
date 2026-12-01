import { Router } from 'express';
import { createPedido } from '../controllers/pedidoController.js';
import { validateBody } from '../middlewares/auth.validador.js';
import { pedidoSchema } from '../schema/pedido.schema.js';
import { checkAuth } from '../middlewares/auth.middleware.js';

const router = Router();

// Rota protegida: qualquer usuário logado pode fazer pedido para a própria reserva
router.post('/', checkAuth, validateBody(pedidoSchema), createPedido);

export default router;
