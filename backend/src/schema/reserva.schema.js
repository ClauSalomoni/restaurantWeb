import { z } from 'zod';

export const reservaSchema = z.object({
  data: z.string({ required_error: 'Data é obrigatória.' }).regex(/^\d{4}-\d{2}-\d{2}$/, 'Data inválida. Use o formato AAAA-MM-DD.'),
});
