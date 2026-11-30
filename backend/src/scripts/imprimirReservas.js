// Imprime todas as reservas confirmadas de um dia, uma folha por mesa.
//
// Uso: npm run imprimir:reservas -- 2024-10-18   (sem data = hoje)
import 'dotenv/config';
import sequelize from '../database/init.js';
import { imprimirReservasDoDia } from '../services/impressaoReservas.js';
import { formatarDataISO } from '../utils/horarios.js';

const data = process.argv[2] || formatarDataISO(new Date());

imprimirReservasDoDia(data)
  .then((quantidade) => {
    if (quantidade === 0) {
      console.log(`⚠️  Nenhuma reserva confirmada no dia ${data}.`);
      console.log('   Para imprimir outro dia: npm run imprimir:reservas -- AAAA-MM-DD');
      return;
    }
    console.log(`✅ ${quantidade} reserva(s) do dia ${data} impressa(s).`);
  })
  .catch((error) => {
    console.error('❌', error.message);
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
