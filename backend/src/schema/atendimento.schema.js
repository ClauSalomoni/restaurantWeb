import { z } from 'zod';

// Pedido lançado pelo garçom numa mesa (atendimento presencial)
export const pedidoMesaSchema = z.object({
  itens: z
    .array(
      z.object({
        menuItemId: z.number().int().positive(),
        quantidade: z.number().int().min(1, 'A quantidade mínima é 1.').max(50, 'A quantidade máxima é 50.'),
      }),
    )
    .min(1, 'O pedido precisa ter pelo menos 1 item.'),
  observacoes: z.string().max(500, 'As observações podem ter no máximo 500 caracteres.').optional(),
});
