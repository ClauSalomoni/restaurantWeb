import 'dotenv/config'
import express from 'express'
import { sequelize } from './database/init.js'
import { corsConfig } from './middlewares/cors.config.js'
import authRoutes from './routes/authRoutes.js';
import './models/relations.js'
import userRoutes from './routes/userRoutes.js'
import cardapioRoutes from './routes/cardapioRoutes.js';
import reservaRoutes from './routes/reservaRoutes.js';
import pedidoRoutes from './routes/pedidoRoutes.js';
import atendimentoRoutes from './routes/atendimentoRoutes.js';


const app = express()

app.use(corsConfig)
app.use(express.json())

app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/cardapio', cardapioRoutes);
app.use('/reservas', reservaRoutes);
app.use('/pedidos', pedidoRoutes);
app.use('/atendimento', atendimentoRoutes); // usado pelo app dos funcionários (smart-printer-sa)

const port = process.env.SERVER_PORT

app.get('/', (req, res) => {
    return res.json({
        message: 'Aplicação no ar'
    })
})


await sequelize.sync()

// O sync() cria as tabelas novas, mas NÃO adiciona colunas novas em tabelas que já existem.
// Por isso as colunas novas são adicionadas aqui na mão (o IF NOT EXISTS evita erro se elas já existirem).
await sequelize.query('ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "reservationId" INTEGER REFERENCES "Reservations" ("id") ON DELETE SET NULL ON UPDATE CASCADE')
await sequelize.query('ALTER TABLE "Orders" ADD COLUMN IF NOT EXISTS "notes" TEXT')

app.listen(port, () => console.log(`Aplicação rodando em http://localhost:${port}`))