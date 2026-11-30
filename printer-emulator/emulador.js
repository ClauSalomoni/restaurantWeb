// Emulador simples de impressora térmica (ESC/POS)
//
// Funciona como uma impressora térmica de rede de verdade:
// - recebe os bytes ESC/POS na porta 9100 (porta padrão dessas impressoras)
// - mostra cada cupom impresso no terminal
// - mostra os cupons como "papel" no navegador: http://localhost:9101
//
// Não precisa instalar nada, só usa módulos que já vêm com o Node.

import net from 'net';
import http from 'http';

const PORTA_IMPRESSORA = 9100;
const PORTA_TELA = 9101;
const LARGURA = 48; // quantidade de caracteres por linha numa bobina de 80mm

// Códigos dos comandos ESC/POS que o emulador entende
const ESC = 0x1b;
const GS = 0x1d;
const LF = 0x0a; // quebra de linha
const CR = 0x0d;

const ESTILO_PADRAO = { alinhamento: 'left', negrito: false, grande: false };

// Todos os cupons impressos desde que o emulador foi ligado
// Cada cupom: { horario: '14:32:10', linhas: [{ texto, alinhamento, negrito, grande }] }
let cupons = [];

// Lê os bytes recebidos e transforma em cupons com linhas e estilos
const interpretarBytes = (bytes) => {
  const cuponsNovos = [];
  let linhas = [];
  let textoAtual = '';
  let estilo = { ...ESTILO_PADRAO };
  let estiloDaLinha = null; // estilo de quando a linha começou a ser escrita

  const fecharLinha = () => {
    linhas.push({ texto: textoAtual, ...(estiloDaLinha || estilo) });
    textoAtual = '';
    estiloDaLinha = null;
  };

  const fecharCupom = () => {
    if (textoAtual) fecharLinha();
    if (linhas.length > 0) {
      cuponsNovos.push({ horario: new Date().toLocaleTimeString('pt-BR'), linhas });
    }
    linhas = [];
  };

  let i = 0;
  while (i < bytes.length) {
    const byte = bytes[i];

    if (byte === ESC) {
      const comando = bytes[i + 1];
      const valor = bytes[i + 2];

      if (comando === 0x40) {
        // ESC @ -> reinicia a impressora (volta ao estilo padrão)
        estilo = { ...ESTILO_PADRAO };
        i += 2;
      } else if (comando === 0x45) {
        // ESC E n -> negrito (1 liga, 0 desliga)
        estilo.negrito = valor === 1;
        i += 3;
      } else if (comando === 0x61) {
        // ESC a n -> alinhamento (0 esquerda, 1 centro, 2 direita)
        estilo.alinhamento = ['left', 'center', 'right'][valor] || 'left';
        i += 3;
      } else if (comando === 0x64) {
        // ESC d n -> avança n linhas em branco
        if (textoAtual) fecharLinha();
        for (let linha = 0; linha < valor; linha++) fecharLinha();
        i += 3;
      } else {
        // Outros comandos ESC (ex: tabela de caracteres) são ignorados
        i += 3;
      }
    } else if (byte === GS) {
      const comando = bytes[i + 1];

      if (comando === 0x21) {
        // GS ! n -> tamanho da letra (0 normal, qualquer outro valor = grande)
        estilo.grande = bytes[i + 2] !== 0;
        i += 3;
      } else if (comando === 0x56) {
        // GS V -> corta o papel, ou seja, o cupom terminou
        fecharCupom();
        i += bytes[i + 2] >= 65 ? 4 : 3;
      } else {
        i += 3;
      }
    } else if (byte === LF) {
      fecharLinha();
      i++;
    } else if (byte === CR) {
      i++;
    } else {
      // É um caractere de texto normal
      if (!textoAtual) estiloDaLinha = { ...estilo };
      textoAtual += String.fromCharCode(byte);
      i++;
    }
  }

  // Se a conexão acabou sem o comando de corte, considera o cupom terminado mesmo assim
  fecharCupom();
  return cuponsNovos;
};

// ---------- Terminal ----------

// Alinha o texto dentro da largura do papel (texto grande ocupa o dobro do espaço)
const alinharTexto = (linha) => {
  const largura = linha.grande ? LARGURA / 2 : LARGURA;
  const texto = linha.texto.slice(0, largura);
  const sobra = largura - texto.length;

  let resultado = texto.padEnd(largura);
  if (linha.alinhamento === 'center') {
    resultado = ' '.repeat(Math.floor(sobra / 2)) + texto + ' '.repeat(Math.ceil(sobra / 2));
  }
  if (linha.alinhamento === 'right') {
    resultado = texto.padStart(largura);
  }

  // No terminal não dá pra aumentar a letra, então espaçamos as letras
  return linha.grande ? resultado.split('').join(' ') + ' ' : resultado;
};

const mostrarNoTerminal = (cupom) => {
  console.log(`\n🧾 Cupom recebido às ${cupom.horario}`);
  console.log('┌' + '─'.repeat(LARGURA) + '┐');
  for (const linha of cupom.linhas) {
    // Texto maior que a largura do papel continua na linha de baixo, como na impressora de verdade
    const largura = linha.grande ? LARGURA / 2 : LARGURA;
    const pedacos = [];
    for (let inicio = 0; inicio < linha.texto.length; inicio += largura) {
      pedacos.push(linha.texto.slice(inicio, inicio + largura));
    }
    if (pedacos.length === 0) pedacos.push('');

    for (const pedaco of pedacos) {
      const texto = alinharTexto({ ...linha, texto: pedaco }).slice(0, LARGURA);
      // \x1b[1m liga o negrito no terminal e \x1b[0m desliga
      console.log('│' + (linha.negrito ? `\x1b[1m${texto}\x1b[0m` : texto) + '│');
    }
  }
  console.log('└' + '─'.repeat(LARGURA) + '┘ ✂');
};

// ---------- Navegador ----------

// Evita que um texto do cupom seja interpretado como HTML
const escaparHtml = (texto) =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const montarHtmlDosCupons = () => {
  if (cupons.length === 0) {
    return '<p class="vazio">Nenhum cupom impresso ainda. Aguardando na porta ' + PORTA_IMPRESSORA + '...</p>';
  }

  // Mais recentes primeiro
  return [...cupons]
    .reverse()
    .map((cupom) => {
      const linhas = cupom.linhas
        .map((linha) => {
          const classes = [linha.negrito ? 'negrito' : '', linha.grande ? 'grande' : ''].join(' ');
          return `<div class="${classes}" style="text-align:${linha.alinhamento}">${escaparHtml(linha.texto) || '&nbsp;'}</div>`;
        })
        .join('');

      return `<div class="cupom"><p class="horario">Impresso às ${cupom.horario}</p><div class="papel">${linhas}</div></div>`;
    })
    .join('');
};

const PAGINA = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Emulador de Impressora Térmica</title>
  <style>
    body { background: #303033; font-family: sans-serif; color: white; margin: 0; padding: 20px; }
    header { display: flex; justify-content: space-between; align-items: center; max-width: 900px; margin: 0 auto 20px; }
    button { background: #A23E18; color: white; border: none; padding: 8px 16px; border-radius: 4px; cursor: pointer; }
    #cupons { display: flex; flex-wrap: wrap; gap: 24px; justify-content: center; }
    .horario { font-size: 12px; color: #C8C5CA; margin: 0 0 6px; }
    .papel {
      background: #fffef8; color: #222; width: ${LARGURA}ch; padding: 16px 12px 28px;
      font-family: 'Courier New', monospace; font-size: 13px; line-height: 1.35;
      white-space: pre-wrap; word-break: break-all; box-shadow: 0 4px 12px rgba(0,0,0,0.5);
      /* borda de baixo "serrilhada", como papel cortado */
      clip-path: polygon(0 0, 100% 0, 100% calc(100% - 6px), 95% 100%, 90% calc(100% - 6px), 85% 100%, 80% calc(100% - 6px), 75% 100%, 70% calc(100% - 6px), 65% 100%, 60% calc(100% - 6px), 55% 100%, 50% calc(100% - 6px), 45% 100%, 40% calc(100% - 6px), 35% 100%, 30% calc(100% - 6px), 25% 100%, 20% calc(100% - 6px), 15% 100%, 10% calc(100% - 6px), 5% 100%, 0 calc(100% - 6px));
    }
    .negrito { font-weight: bold; }
    .grande { font-size: 2em; line-height: 1.2; }
    .vazio { color: #C8C5CA; text-align: center; }
  </style>
</head>
<body>
  <header>
    <h1>🖨️ Impressora Térmica (porta ${PORTA_IMPRESSORA})</h1>
    <form method="POST" action="/limpar"><button>Limpar cupons</button></form>
  </header>
  <div id="cupons"></div>
  <script>
    // Busca os cupons a cada 1,5 segundo para aparecerem sozinhos na tela
    const atualizar = async () => {
      const res = await fetch('/cupons');
      document.getElementById('cupons').innerHTML = await res.text();
    };
    atualizar();
    setInterval(atualizar, 1500);
  </script>
</body>
</html>`;

// ---------- Servidores ----------

// 1. A "impressora": recebe os bytes ESC/POS
const impressora = net.createServer((conexao) => {
  const pedacos = [];

  conexao.on('data', (pedaco) => pedacos.push(pedaco));

  conexao.on('end', () => {
    const cuponsNovos = interpretarBytes(Buffer.concat(pedacos));
    for (const cupom of cuponsNovos) {
      cupons.push(cupom);
      mostrarNoTerminal(cupom);
    }
  });

  conexao.on('error', (err) => console.error('Erro na conexão com a impressora:', err.message));
});

impressora.listen(PORTA_IMPRESSORA, () => {
  console.log(`🖨️  Impressora térmica emulada escutando na porta ${PORTA_IMPRESSORA}`);
});

// 2. A tela no navegador para ver os cupons
const tela = http.createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(PAGINA);
  }

  if (req.method === 'GET' && req.url === '/cupons') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(montarHtmlDosCupons());
  }

  if (req.method === 'POST' && req.url === '/limpar') {
    cupons = [];
    res.writeHead(303, { Location: '/' });
    return res.end();
  }

  res.writeHead(404);
  res.end('Não encontrado');
});

tela.listen(PORTA_TELA, () => {
  console.log(`👀 Veja os cupons em http://localhost:${PORTA_TELA}`);
});
