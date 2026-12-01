import { separador, colunas, formatarPreco } from './impressora.js';

// Horário atual no formato '19:42'
const horaAgora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// Cupom que sai na COZINHA quando o garçom lança um pedido (sem preços)
// itens: [{ nome, quantidade }]
export const montarCupomCozinha = (numeroMesa, pedidoId, itens, observacoes) => {
  const linhas = [
    { texto: 'COZINHA', alinhamento: 'centro', grande: true },
    separador(),
    { texto: `MESA ${numeroMesa}`, alinhamento: 'centro', grande: true },
    colunas(`Pedido #${pedidoId}`, horaAgora(), true),
    separador(),
  ];

  for (const item of itens) {
    linhas.push({ texto: `${item.quantidade}x ${item.nome}`, negrito: true });
  }

  if (observacoes) {
    linhas.push(separador());
    linhas.push({ texto: `Obs: ${observacoes}`, negrito: true });
  }

  return linhas;
};

// Cupom da CONTA, que sai no caixa quando a mesa é fechada (com preços)
// itens: [{ nome, quantidade, subtotal }] já somados por prato
export const montarCupomConta = (numeroMesa, abertaEm, itens, total) => {
  const linhas = [
    { texto: 'RESTAURANTE LEGAL', alinhamento: 'centro', grande: true },
    { texto: 'Conta da mesa', alinhamento: 'centro' },
    separador(),
    { texto: `MESA ${numeroMesa}`, alinhamento: 'centro', grande: true },
    {
      texto: `Aberta as ${new Date(abertaEm).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}` +
        ` - Fechada as ${horaAgora()}`,
    },
    separador(),
  ];

  for (const item of itens) {
    linhas.push(colunas(`${item.quantidade}x ${item.nome}`, formatarPreco(item.subtotal)));
  }

  linhas.push(separador());
  linhas.push(colunas('TOTAL', formatarPreco(total), true));
  linhas.push({ texto: '' });
  linhas.push({ texto: 'Obrigado pela preferencia!', alinhamento: 'centro' });

  return linhas;
};
