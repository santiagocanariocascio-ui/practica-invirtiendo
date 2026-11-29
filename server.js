// Servidor sin dependencias: sirve la página y entrega precios reales en /api/prices.
// La clave de Finnhub vive en una variable de entorno, nunca en la página.
const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const KEY = process.env.FINNHUB_API_KEY;
const CACHE_MS = 20000; // cuidamos el límite de pedidos del plan gratis

const STOCKS = [
  ['AAPL', 'Apple', 'Acción'], ['MSFT', 'Microsoft', 'Acción'],
  ['NVDA', 'Nvidia', 'Acción'], ['TSLA', 'Tesla', 'Acción'],
  ['AMZN', 'Amazon', 'Acción'], ['MELI', 'Mercado Libre', 'Acción'],
  ['KO', 'Coca-Cola', 'Acción'], ['SPY', 'S&P 500', 'ETF'], ['QQQ', 'Nasdaq 100', 'ETF'],
];
const CRYPTO = [
  ['bitcoin', 'BTC', 'Bitcoin'], ['ethereum', 'ETH', 'Ethereum'], ['solana', 'SOL', 'Solana'],
];

let cache = { t: 0, data: null };

async function getJSON(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(8000) });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.json();
}

async function build() {
  const assets = [];
  const warnings = [];

  if (KEY) {
    const res = await Promise.allSettled(STOCKS.map(async ([sym, name, type]) => {
      const q = await getJSON(`https://finnhub.io/api/v1/quote?symbol=${sym}&token=${KEY}`);
      if (!q.c) throw new Error('sin precio');
      return { id: sym, symbol: sym, name, type, price: q.c, change: q.dp || 0 };
    }));
    res.forEach(r => { if (r.status === 'fulfilled') assets.push(r.value); });
    if (res.some(r => r.status === 'rejected')) warnings.push('Algunas acciones no respondieron.');
  } else {
    warnings.push('Falta la variable FINNHUB_API_KEY: por ahora solo se muestran criptomonedas.');
  }

  try {
    const ids = CRYPTO.map(c => c[0]).join(',');
    const d = await getJSON(`https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`);
    CRYPTO.forEach(([id, sym, name]) => {
      if (d[id] && d[id].usd) assets.push({ id, symbol: sym, name, type: 'Cripto', price: d[id].usd, change: d[id].usd_24h_change || 0 });
    });
  } catch (e) {
    warnings.push('No se pudieron traer las criptomonedas.');
  }

  if (!assets.length) throw new Error(warnings.join(' ') || 'sin datos');
  return { updated: Date.now(), assets, warnings };
}

async function prices() {
  if (cache.data && Date.now() - cache.t < CACHE_MS) return cache.data;
  try {
    cache = { t: Date.now(), data: await build() };
  } catch (e) {
    if (!cache.data) throw e; // si falla, devolvemos lo último que teníamos
  }
  return cache.data;
}

const server = http.createServer(async (req, res) => {
  const url = req.url.split('?')[0];
  if (url === '/api/prices') {
    try {
      const data = await prices();
      res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(data));
    } catch (e) {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: String(e.message || e) }));
    }
    return;
  }
  if (url === '/' || url === '/index.html') {
    // Acepta index.html suelto o dentro de la carpeta public
    const send = (err, buf) => {
      if (err) return false;
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(buf);
      return true;
    };
    fs.readFile(path.join(__dirname, 'index.html'), (e1, b1) => {
      if (send(e1, b1)) return;
      fs.readFile(path.join(__dirname, 'public', 'index.html'), (e2, b2) => {
        if (!send(e2, b2)) { res.writeHead(500); res.end('No se encontró index.html'); }
      });
    });
    return;
  }
  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('No encontrado');
});

server.listen(PORT, () => console.log('Simulador andando en el puerto ' + PORT));
