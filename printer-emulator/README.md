# Emulador de Impressora Térmica

Finge ser uma impressora térmica de rede (ESC/POS, bobina de 80mm) para testar as impressões sem precisar da impressora física.

## Como usar

```bash
cd printer-emulator
npm start
```

- A "impressora" escuta na porta **9100** (a porta padrão das impressoras térmicas de rede).
- Os cupons aparecem no terminal e em **http://localhost:9101**.

Para mandar um cupom de teste, com o emulador ligado:

```bash
cd backend
npm run teste:impressora
```

## Trocando pela impressora de verdade

O backend envia para `PRINTER_HOST:PRINTER_PORT` (no `.env` do backend). Para usar uma impressora física é só colocar o IP dela:

```
PRINTER_HOST=192.168.0.50
PRINTER_PORT=9100
```

## Comandos ESC/POS que o emulador entende

| Comando | Bytes | O que faz |
| :--- | :--- | :--- |
| `ESC @` | `1B 40` | Reinicia a impressora |
| `ESC E n` | `1B 45 n` | Negrito (1 liga, 0 desliga) |
| `ESC a n` | `1B 61 n` | Alinhamento (0 esquerda, 1 centro, 2 direita) |
| `ESC d n` | `1B 64 n` | Avança n linhas |
| `GS ! n` | `1D 21 n` | Tamanho da letra (0 normal, outro = grande) |
| `GS V` | `1D 56 ...` | Corta o papel (fim do cupom) |

Os acentos são removidos no backend antes de imprimir, porque as impressoras térmicas não entendem UTF-8 por padrão.
