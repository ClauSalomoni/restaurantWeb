import { Op } from 'sequelize';
import { Table, TableSession, Reservation, Order, OrderItemQuantity, MenuItem } from '../models/relations.js';
import { intervaloDoDia, formatarDataISO } from '../utils/horarios.js';
import { imprimir } from '../services/impressora.js';
import { montarCupomCozinha, montarCupomConta } from '../services/impressaoAtendimento.js';

// O que vem junto com cada sessão de mesa: o número da mesa e os pedidos com os itens
const DADOS_DA_SESSAO = [
  { model: Table, attributes: ['number'] },
  {
    model: Order,
    include: [{ model: OrderItemQuantity, include: [{ model: MenuItem, attributes: ['title'] }] }],
  },
];

// Busca uma sessão que ainda está aberta (devolve null se não existir ou já foi fechada)
const buscarSessaoAberta = (id) => {
  return TableSession.findOne({
    where: { id, status: 'OPEN' },
    include: DADOS_DA_SESSAO,
    order: [[Order, 'createdAt', 'ASC']],
  });
};

// Deixa a sessão num formato simples para o front-end
const formatarSessao = (sessao) => {
  let total = 0;

  const pedidos = sessao.Orders.map((pedido) => {
    total += Number(pedido.totalAmount);

    return {
      id: pedido.id,
      horario: pedido.createdAt,
      observacoes: pedido.notes,
      impresso: pedido.printStatus === 'PRINTED',
      total: Number(pedido.totalAmount),
      itens: pedido.OrderItemQuantities.map((item) => ({
        nome: item.MenuItem.title,
        quantidade: item.quantity,
        subtotal: Number(item.unitPrice) * item.quantity,
      })),
    };
  });

  return {
    id: sessao.id,
    mesa: sessao.Table.number,
    abertaEm: sessao.openedAt,
    pedidos,
    total,
  };
};

// GET /atendimento/mesas -> todas as mesas com a situação de agora: LIVRE, OCUPADA ou RESERVADA
export const getMesas = async (req, res) => {
  try {
    const mesas = await Table.findAll({ order: [['number', 'ASC']] });
    const sessoesAbertas = await TableSession.findAll({ where: { status: 'OPEN' } });
    const reservasDeHoje = await Reservation.findAll({
      where: {
        status: 'CONFIRMED',
        reservationDate: { [Op.between]: intervaloDoDia(formatarDataISO(new Date())) },
      },
    });

    const resultado = mesas.map((mesa) => {
      const sessao = sessoesAbertas.find((s) => s.tableId === mesa.id);
      const reservada = reservasDeHoje.some((r) => r.tableId === mesa.id);

      let situacao = 'LIVRE';
      if (reservada) situacao = 'RESERVADA';
      if (sessao) situacao = 'OCUPADA';

      return { numero: mesa.number, situacao, sessaoId: sessao ? sessao.id : null };
    });

    return res.json(resultado);
  } catch (error) {
    console.error('Erro ao listar mesas:', error);
    return res.status(500).json({ error: 'Erro ao listar mesas.' });
  }
};

// POST /atendimento/mesas/:numero/abrir -> abre uma sessão (atendimento) na mesa
export const abrirMesa = async (req, res) => {
  try {
    const numero = Number(req.params.numero);
    if (!Number.isInteger(numero)) {
      return res.status(400).json({ error: 'Número de mesa inválido.' });
    }

    const mesa = await Table.findOne({ where: { number: numero } });
    if (!mesa) {
      return res.status(404).json({ error: 'Mesa não encontrada.' });
    }

    const sessaoAberta = await TableSession.findOne({ where: { tableId: mesa.id, status: 'OPEN' } });
    if (sessaoAberta) {
      return res.status(400).json({ error: `A mesa ${numero} já está ocupada.` });
    }

    // Mesa com reserva confirmada para hoje fica bloqueada para clientes sem reserva
    const reservaDeHoje = await Reservation.findOne({
      where: {
        tableId: mesa.id,
        status: 'CONFIRMED',
        reservationDate: { [Op.between]: intervaloDoDia(formatarDataISO(new Date())) },
      },
    });
    if (reservaDeHoje) {
      return res.status(400).json({ error: `A mesa ${numero} está reservada para hoje.` });
    }

    const sessao = await TableSession.create({
      tableId: mesa.id,
      userId: req.user.id, // funcionário que abriu a mesa
    });

    return res.status(201).json({ message: `Mesa ${numero} aberta!`, sessao: { id: sessao.id, mesa: numero } });
  } catch (error) {
    console.error('Erro ao abrir mesa:', error);
    return res.status(500).json({ error: 'Erro ao abrir mesa.' });
  }
};

// GET /atendimento/sessoes -> mesas abertas com os pedidos (usado pela cozinha e pelo caixa)
export const getSessoesAbertas = async (req, res) => {
  try {
    const sessoes = await TableSession.findAll({
      where: { status: 'OPEN' },
      include: DADOS_DA_SESSAO,
      order: [
        [Table, 'number', 'ASC'],
        [Order, 'createdAt', 'ASC'],
      ],
    });

    return res.json(sessoes.map(formatarSessao));
  } catch (error) {
    console.error('Erro ao listar sessões abertas:', error);
    return res.status(500).json({ error: 'Erro ao listar mesas abertas.' });
  }
};

// POST /atendimento/sessoes/:id/pedidos -> lança um pedido na mesa e imprime na cozinha
export const createPedidoMesa = async (req, res) => {
  try {
    const { itens, observacoes } = req.body;

    const sessao = await buscarSessaoAberta(req.params.id);
    if (!sessao) {
      return res.status(404).json({ error: 'Mesa não está aberta.' });
    }

    // 1. Confere todos os pratos antes de salvar. O preço vem do banco, nunca do front-end.
    const itensComPreco = [];
    let total = 0;

    for (const item of itens) {
      const prato = await MenuItem.findByPk(item.menuItemId);

      if (!prato || !prato.available) {
        return res.status(400).json({ error: 'Um dos pratos do pedido não está mais disponível.' });
      }

      itensComPreco.push({
        menuItemId: prato.id,
        nome: prato.title, // usado só no cupom da cozinha
        quantity: item.quantidade,
        unitPrice: prato.price,
      });
      total += Number(prato.price) * item.quantidade;
    }

    // 2. Salva o pedido ligado à sessão da mesa e depois os itens
    const pedido = await Order.create({
      userId: req.user.id, // funcionário que lançou o pedido
      sessionId: sessao.id,
      totalAmount: total.toFixed(2),
      notes: observacoes || null,
    });

    for (const item of itensComPreco) {
      await OrderItemQuantity.create({
        orderId: pedido.id,
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      });
    }

    // 3. Imprime na cozinha. Se a impressora falhar, o pedido continua salvo (fica como FAILED).
    let aviso = null;
    try {
      const itensDoCupom = itensComPreco.map((item) => ({ nome: item.nome, quantidade: item.quantity }));
      await imprimir(montarCupomCozinha(sessao.Table.number, pedido.id, itensDoCupom, observacoes));
      pedido.printStatus = 'PRINTED';
    } catch (erroImpressao) {
      pedido.printStatus = 'FAILED';
      aviso = `Pedido salvo, mas não foi impresso: ${erroImpressao.message}`;
    }
    await pedido.save();

    return res.status(201).json({
      message: `Pedido #${pedido.id} enviado para a cozinha!`,
      pedido: { id: pedido.id, total: Number(pedido.totalAmount) },
      aviso,
    });
  } catch (error) {
    console.error('Erro ao lançar pedido na mesa:', error);
    return res.status(500).json({ error: 'Erro ao lançar pedido.' });
  }
};

// POST /atendimento/sessoes/:id/fechar -> imprime a conta e fecha a mesa
export const fecharSessao = async (req, res) => {
  try {
    const sessao = await buscarSessaoAberta(req.params.id);
    if (!sessao) {
      return res.status(404).json({ error: 'Mesa não está aberta.' });
    }

    const dados = formatarSessao(sessao);

    // Junta os itens iguais de todos os pedidos: 2x Risoto + 1x Risoto = 3x Risoto
    const itensDaConta = [];
    for (const pedido of dados.pedidos) {
      for (const item of pedido.itens) {
        const jaNaConta = itensDaConta.find((i) => i.nome === item.nome);
        if (jaNaConta) {
          jaNaConta.quantidade += item.quantidade;
          jaNaConta.subtotal += item.subtotal;
        } else {
          itensDaConta.push({ ...item });
        }
      }
    }

    // Imprime a conta (só se a mesa pediu alguma coisa). Se falhar, a mesa fecha mesmo assim.
    let aviso = null;
    if (itensDaConta.length > 0) {
      try {
        await imprimir(montarCupomConta(dados.mesa, dados.abertaEm, itensDaConta, dados.total));
      } catch (erroImpressao) {
        aviso = `Mesa fechada, mas a conta não foi impressa: ${erroImpressao.message}`;
      }
    }

    sessao.status = 'CLOSED';
    sessao.closedAt = new Date();
    await sessao.save();

    return res.json({ message: `Mesa ${dados.mesa} fechada!`, total: dados.total, aviso });
  } catch (error) {
    console.error('Erro ao fechar mesa:', error);
    return res.status(500).json({ error: 'Erro ao fechar mesa.' });
  }
};
