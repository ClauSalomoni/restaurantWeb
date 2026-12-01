import { Op } from 'sequelize';
import { Reservation, Table } from '../models/relations.js';
import { HORARIO_INICIO, intervaloDoDia } from '../utils/horarios.js';

// Busca as reservas confirmadas de um dia
const buscarReservasDoDia = (data) => {
  return Reservation.findAll({
    where: {
      status: 'CONFIRMED',
      reservationDate: { [Op.between]: intervaloDoDia(data) },
    },
  });
};

// GET /reservas/disponibilidade/:data
export const getDisponibilidade = async (req, res) => {
  try {
    const { data } = req.params;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) {
      return res.status(400).json({ error: 'Data inválida. Use o formato AAAA-MM-DD.' });
    }

    const totalMesas = await Table.count();
    const reservasDoDia = await buscarReservasDoDia(data);

    return res.json({
      data,
      mesasDisponiveis: totalMesas - reservasDoDia.length,
    });
  } catch (error) {
    console.error('Erro ao buscar disponibilidade:', error);
    return res.status(500).json({ error: 'Erro ao buscar disponibilidade.' });
  }
};

// POST /reservas (Protegida: precisa estar logado)
export const createReserva = async (req, res) => {
  try {
    const { data } = req.body; // '2024-10-18'
    const userId = req.user.id;

    // 1. Só abre sexta, sábado e domingo
    const diaSemana = new Date(`${data}T00:00:00`).getDay();
    const horario = HORARIO_INICIO[diaSemana];

    if (!horario) {
      return res.status(400).json({ error: 'Reservas apenas para sexta, sábado e domingo.' });
    }

    // 2. Não deixa reservar um horário que já passou
    const dataReserva = new Date(`${data}T${horario}:00`);

    if (dataReserva < new Date()) {
      return res.status(400).json({ error: 'Não é possível reservar uma data que já passou.' });
    }

    const reservasDoDia = await buscarReservasDoDia(data);

    // 3. Cada usuário só pode ter uma reserva por dia
    const jaReservou = reservasDoDia.find((reserva) => reserva.userId === userId);

    if (jaReservou) {
      return res.status(400).json({ error: 'Você já tem uma reserva para esse dia.' });
    }

    // 4. Procura a primeira mesa que ainda não está reservada nesse dia
    const idsMesasOcupadas = reservasDoDia.map((reserva) => reserva.tableId);
    const mesas = await Table.findAll({ order: [['number', 'ASC']] });
    const mesaLivre = mesas.find((mesa) => !idsMesasOcupadas.includes(mesa.id));

    if (!mesaLivre) {
      return res.status(400).json({ error: 'Não há mais mesas disponíveis nesse dia.' });
    }

    const reserva = await Reservation.create({
      reservationDate: dataReserva,
      userId,
      tableId: mesaLivre.id,
    });

    return res.status(201).json({
      message: 'Reserva confirmada!',
      reserva: {
        id: reserva.id,
        data: reserva.reservationDate,
        mesa: mesaLivre.number,
        status: reserva.status,
      },
    });
  } catch (error) {
    console.error('Erro ao criar reserva:', error);
    return res.status(500).json({ error: 'Erro ao criar reserva.' });
  }
};

// GET /reservas/minhas (Protegida: lista as reservas do usuário logado)
export const getMinhasReservas = async (req, res) => {
  try {
    const reservas = await Reservation.findAll({
      where: { userId: req.user.id },
      include: [{ model: Table, attributes: ['number'] }], // traz o número da mesa junto
      order: [['reservationDate', 'DESC']], // mais recentes primeiro
    });

    const formattedReservas = reservas.map((reserva) => ({
      id: reserva.id,
      data: reserva.reservationDate,
      status: reserva.status,
      mesa: reserva.Table ? reserva.Table.number : null,
    }));

    return res.json(formattedReservas);
  } catch (error) {
    console.error('Erro ao buscar reservas do usuário:', error);
    return res.status(500).json({ error: 'Erro ao buscar suas reservas.' });
  }
};

// PATCH /reservas/:id/cancelar (Protegida: só o dono da reserva pode cancelar)
export const cancelarReserva = async (req, res) => {
  try {
    const { id } = req.params;

    // Buscando pelo id E pelo userId, um cliente nunca acha a reserva de outro
    const reserva = await Reservation.findOne({
      where: { id, userId: req.user.id },
    });

    if (!reserva) {
      return res.status(404).json({ error: 'Reserva não encontrada.' });
    }

    if (reserva.status !== 'CONFIRMED') {
      return res.status(400).json({ error: 'Só é possível cancelar reservas confirmadas.' });
    }

    if (reserva.reservationDate < new Date()) {
      return res.status(400).json({ error: 'Não é possível cancelar uma reserva que já passou.' });
    }

    reserva.status = 'CANCELLED';
    await reserva.save();

    return res.status(200).json({ message: 'Reserva cancelada com sucesso.' });
  } catch (error) {
    console.error('Erro ao cancelar reserva:', error);
    return res.status(500).json({ error: 'Erro ao cancelar reserva.' });
  }
};
