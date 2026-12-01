import net from 'net';

// Endereço da impressora térmica. Para usar uma impressora de verdade,
// é só trocar o PRINTER_HOST no .env pelo IP dela.
const HOST = process.env.PRINTER_HOST || 'localhost';
const PORTA = Number(process.env.PRINTER_PORT) || 9100;

// Quantidade de caracteres por linha numa bobina de 80mm
export const LARGURA = 48;

// Comandos ESC/POS (a "língua" das impressoras térmicas)
const INICIAR = [0x1b, 0x40]; // ESC @ -> reinicia a impressora
const NEGRITO = { ligado: [0x1b, 0x45, 1], desligado: [0x1b, 0x45, 0] }; // ESC E n
const ALINHAMENTO = {
  esquerda: [0x1b, 0x61, 0], // ESC a n
  centro: [0x1b, 0x61, 1],
  direita: [0x1b, 0x61, 2],
};
const TAMANHO = { normal: [0x1d, 0x21, 0x00], grande: [0x1d, 0x21, 0x11] }; // GS ! n
const AVANCAR_E_CORTAR = [0x1b, 0x64, 4, 0x1d, 0x56, 0x00]; // avança 4 linhas e corta o papel
const QUEBRA_DE_LINHA = 0x0a;

// Impressoras térmicas não entendem acentos em UTF-8 por padrão,
// então trocamos 'São João' por 'Sao Joao' para não sair caractere estranho.
const removerAcentos = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '');

// ---------- Ajudantes para montar as linhas do cupom ----------

// Linha tracejada para separar as partes do cupom
export const separador = () => ({ texto: '-'.repeat(LARGURA) });

// Coloca um texto na esquerda e outro na direita, ex: '2x Risoto ........ R$ 168,00'
export const colunas = (esquerda, direita, negrito = false) => {
  const espacoDisponivel = LARGURA - direita.length - 1;
  const textoEsquerda = esquerda.slice(0, espacoDisponivel);
  const espacos = LARGURA - textoEsquerda.length - direita.length;

  return { texto: textoEsquerda + ' '.repeat(espacos) + direita, negrito };
};

// Transforma 168 em 'R$ 168,00'
export const formatarPreco = (valor) => `R$ ${Number(valor).toFixed(2).replace('.', ',')}`;

// ---------- Montagem e envio ----------

// Cada linha é um objeto: { texto, alinhamento: 'esquerda' | 'centro' | 'direita', negrito, grande }
const montarBytes = (linhas) => {
  const bytes = [...INICIAR];

  for (const linha of linhas) {
    bytes.push(...ALINHAMENTO[linha.alinhamento || 'esquerda']);
    bytes.push(...(linha.negrito ? NEGRITO.ligado : NEGRITO.desligado));
    bytes.push(...(linha.grande ? TAMANHO.grande : TAMANHO.normal));
    bytes.push(...Buffer.from(removerAcentos(linha.texto || ''), 'latin1'));
    bytes.push(QUEBRA_DE_LINHA);
  }

  bytes.push(...AVANCAR_E_CORTAR);
  return Buffer.from(bytes);
};

// Envia o cupom para a impressora. Devolve uma Promise, então dá pra usar com await.
export const imprimir = (linhas) => {
  return new Promise((resolve, reject) => {
    const conexao = net.createConnection({ host: HOST, port: PORTA }, () => {
      // Conectou: manda os bytes e fecha a conexão
      conexao.end(montarBytes(linhas), resolve);
    });

    // Se a impressora não responder em 5 segundos, desiste
    conexao.setTimeout(5000, () => {
      conexao.destroy(new Error('A impressora não respondeu.'));
    });

    conexao.on('error', (err) => {
      // ECONNREFUSED = não tem nada escutando nesse endereço (impressora ou emulador desligado)
      if (err.code === 'ECONNREFUSED') {
        return reject(
          new Error(
            `Nenhuma impressora encontrada em ${HOST}:${PORTA}. ` +
              'Ela está ligada? Para testar, ligue o emulador: cd printer-emulator && npm start'
          )
        );
      }
      reject(new Error(`Não foi possível imprimir em ${HOST}:${PORTA} (${err.message})`));
    });
  });
};
