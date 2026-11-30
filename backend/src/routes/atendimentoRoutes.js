import { Router } from 'express';
import {
  getMesas,
  abrirMesa,
  getSessoesAbertas,
  createPedidoMesa,
  fecharSessao,
} from '../controllers/atendimentoController.js';
import { validateBody } from '../middlewares/auth.validador.js';
import { pedidoMesaSchema } from '../schema/atendimento.schema.js';
import { checkAuth, checkRole } from '../middlewares/auth.middleware.js';

const router = Router();

// Atendimento presencial (app dos funcionários): todas as rotas exigem ADMIN ou EMPLOYEE ativo
router.use(checkAuth, checkRole(['ADMIN', 'EMPLOYEE']));

router.get('/mesas', getMesas);
router.post('/mesas/:numero/abrir', abrirMesa);
router.get('/sessoes', getSessoesAbertas);
router.post('/sessoes/:id/pedidos', validateBody(pedidoMesaSchema), createPedidoMesa);
router.post('/sessoes/:id/fechar', fecharSessao);

export default router;
