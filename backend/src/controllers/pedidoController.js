import { Reservation, MenuItem, Order, OrderItemQuantity } from '../models/relations.js';

// POST /pedidos (Protegida: pedido antecipado ligado a uma reserva do usuário logado)
export const createPedido = async (req, res) => {
  try {
    const { reservationId, itens, observacoes } = req.body;
    const userId = req.user.id;

    // 1. A reserva precisa ser do usuário, estar confirmada e ainda não ter acontecido
    const reserva = await Reservation.findOne({
      where: { id: reservationId, userId, status: 'CONFIRMED' },
    });

    if (!reserva) {
      return res.status(404).json({ error: 'Reserva não encontrada.' });
    }

    if (reserva.reservationDate < new Date()) {
      return res.status(400).json({ error: 'Essa reserva já passou.' });
    }

    // 2. Confere todos os pratos ANTES de salvar qualquer coisa.
    //    O preço vem do banco, nunca do front-end (senão alguém poderia mandar um preço falso).
    const itensComPreco = [];
    let total = 0;

    for (const item of itens) {
      const prato = await MenuItem.findByPk(item.menuItemId);

      if (!prato || !prato.available) {
        return res.status(400).json({ error: `Um dos pratos do pedido não está mais disponível.` });
      }

      itensComPreco.push({
        menuItemId: prato.id,
        quantity: item.quantidade,
        unitPrice: prato.price,
      });
      total += Number(prato.price) * item.quantidade;
    }

    // 3. Salva o pedido e depois os itens dele
    const pedido = await Order.create({
      userId,
      reservationId: reserva.id,
      totalAmount: total.toFixed(2),
      notes: observacoes || null,
    });

    for (const item of itensComPreco) {
      await OrderItemQuantity.create({ ...item, orderId: pedido.id });
    }

    return res.status(201).json({
      message: 'Pedido confirmado!',
      pedido: { id: pedido.id, total: pedido.totalAmount, status: pedido.status },
    });
  } catch (error) {
    console.error('Erro ao criar pedido:', error);
    return res.status(500).json({ error: 'Erro ao criar pedido.' });
  }
};
