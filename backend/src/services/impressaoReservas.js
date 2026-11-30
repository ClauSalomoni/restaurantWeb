import { Op } from 'sequelize';
import { Reservation, Table, User, Order, OrderItemQuantity, MenuItem } from '../models/relations.js';
import { imprimir, separador, colunas, formatarPreco } from './impressora.js';
import { intervaloDoDia } from '../utils/horarios.js';

// Monta as linhas da folha de UMA reserva (dados da reserva + pedidos antecipados)
export const montarFolhaDaReserva = (reserva) => {
  const data = new Date(reserva.reservationDate);

  const linhas = [
    { texto: 'RESTAURANTE LEGAL', alinhamento: 'centro', grande: true },
    { texto: 'Reserva do dia', alinhamento: 'centro' },
    separador(),
    { texto: `MESA ${reserva.Table.number}`, alinhamento: 'centro', grande: true },
    { texto: `Reserva #${reserva.id}`, negrito: true },
    { texto: `Cliente: ${reserva.User.name}` },
    {
      texto: `Data: ${data.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' })}` +
        ` as ${data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`,
    },
    separador(),
    { texto: 'PEDIDOS ANTECIPADOS', negrito: true },
  ];

  if (reserva.Orders.length === 0) {
    linhas.push({ texto: 'Nenhum pedido antecipado.' });
  }

  let totalDaReserva = 0;

  for (const pedido of reserva.Orders) {
    linhas.push({ texto: `Pedido #${pedido.id}` });

    for (const item of pedido.OrderItemQuantities) {
      const subtotal = Number(item.unitPrice) * item.quantity;
      linhas.push(colunas(`${item.quantity}x ${item.MenuItem.title}`, formatarPreco(subtotal)));
    }

    if (pedido.notes) {
      linhas.push({ texto: `Obs: ${pedido.notes}`, negrito: true });
    }

    totalDaReserva += Number(pedido.totalAmount);
  }

  if (reserva.Orders.length > 0) {
    linhas.push(separador());
    linhas.push(colunas('TOTAL', formatarPreco(totalDaReserva), true));
  }

  linhas.push(separador());
  linhas.push({ texto: `Impresso em ${new Date().toLocaleString('pt-BR')}`, alinhamento: 'centro' });

  return linhas;
};

// Imprime as reservas confirmadas de um dia ('2024-10-18'), uma folha por reserva
export const imprimirReservasDoDia = async (data) => {
  const reservas = await Reservation.findAll({
    where: {
      status: 'CONFIRMED',
      reservationDate: { [Op.between]: intervaloDoDia(data) },
    },
    order: [['reservationDate', 'ASC']],
    include: [
      { model: Table, attributes: ['number'] },
      { model: User, attributes: ['name'] },
      {
        model: Order,
        required: false, // traz a reserva mesmo se ela não tiver pedidos
        where: { status: { [Op.ne]: 'CANCELLED' } },
        include: [{ model: OrderItemQuantity, include: [{ model: MenuItem, attributes: ['title'] }] }],
      },
    ],
  });

  for (const reserva of reservas) {
    await imprimir(montarFolhaDaReserva(reserva));
    console.log(`🖨️  Reserva #${reserva.id} (mesa ${reserva.Table.number}) impressa.`);
  }

  return reservas.length;
};
