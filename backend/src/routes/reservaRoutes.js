import { Router } from 'express';
import { getDisponibilidade, createReserva, getMinhasReservas, cancelarReserva } from '../controllers/reservaController.js';
import { validateBody } from '../middlewares/auth.validador.js';
import { reservaSchema } from '../schema/reserva.schema.js';
import { checkAuth } from '../middlewares/auth.middleware.js';

const router = Router();

// Rota pública: quantas mesas ainda estão livres em um dia
router.get('/disponibilidade/:data', getDisponibilidade);

// Rotas protegidas: qualquer usuário logado
router.post('/', checkAuth, validateBody(reservaSchema), createReserva);
router.get('/minhas', checkAuth, getMinhasReservas);
router.patch('/:id/cancelar', checkAuth, cancelarReserva);

export default router;
