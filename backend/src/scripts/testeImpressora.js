// Imprime um cupom de exemplo para testar a impressora (ou o emulador).
// Uso: npm run teste:impressora
import 'dotenv/config';
import { imprimir, separador, colunas, formatarPreco } from '../services/impressora.js';

const cupomDeTeste = [
  { texto: 'RESTAURANTE LEGAL', alinhamento: 'centro', grande: true },
  { texto: 'Reserva antecipada', alinhamento: 'centro' },
  separador(),
  { texto: 'RESERVA #12', negrito: true },
  { texto: 'Cliente: João da Silva' },
  { texto: 'Data: sábado, 19/10/2024 às 19:00' },
  { texto: 'Mesa: 7' },
  separador(),
  { texto: 'PEDIDO #34', negrito: true },
  colunas('2x Risoto de Cogumelos', formatarPreco(168)),
  colunas('1x Steak Tartare Clássico', formatarPreco(58)),
  { texto: 'Obs: sem castanhas, por favor' },
  separador(),
  colunas('TOTAL', formatarPreco(226), true),
  { texto: '' },
  { texto: `Impresso em ${new Date().toLocaleString('pt-BR')}`, alinhamento: 'centro' },
];

imprimir(cupomDeTeste)
  .then(() => console.log('✅ Cupom de teste enviado para a impressora.'))
  .catch((error) => {
    console.error('❌', error.message);
    process.exitCode = 1;
  });
