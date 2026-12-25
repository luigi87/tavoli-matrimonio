// Serve l'app e conserva i dati. Funziona solo il link con la chiave giusta: /t/CHIAVE
import { DurableObject } from 'cloudflare:workers';
import { VERSIONE } from './versione.js';

const testo = (t, status) => new Response(t, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
const impronta = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');

export default {
  async fetch(req, env) {
    const url = new URL(req.url), m = url.pathname.match(/^\/t\/([\w-]{10,60})(\/dati|\/sfondo\.jpg|\/manifest\.webmanifest)?\/?$/);
    if (!m || await impronta(m[1]) !== env.IMPRONTA) return testo('Pagina non trovata: controlla di aver copiato tutto il link.', 404);
    const base = '/t/' + m[1];
    if (m[2] === '/dati') {
      if (req.headers.get('upgrade') !== 'websocket') return testo('Serve una connessione WebSocket.', 426);
      const origine = req.headers.get('origin');
      if (origine && new URL(origine).host !== url.host) return testo('Non permesso.', 403);
      return env.SALA.get(env.SALA.idFromName('sala')).fetch(req);
    }
    if (m[2] === '/sfondo.jpg') { // la foto e' pubblicata cifrata: si apre solo con la chiave del link
      const b = await (await env.FILE.fetch(new URL('/sfondo.bin', url))).arrayBuffer();
      const k = await crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('sfondo:' + m[1])), 'AES-GCM', false, ['decrypt']);
      return new Response(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, k, b.slice(12)), { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, max-age=604800', 'x-content-type-options': 'nosniff' } });
    }
    if (m[2]) return Response.json({ name: 'Tavoli del matrimonio', short_name: 'Tavoli', lang: 'it', start_url: base, scope: base, display: 'standalone', background_color: '#f7cdd6', theme_color: '#6b1235',
      icons: [192, 512].map(n => ({ src: `/icona-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }, { headers: { 'content-type': 'application/manifest+json' } });
    const app = await (await env.FILE.fetch(new URL('/app.txt', url))).text();
    return new Response(app.replace('__BASE__', base), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'content-security-policy': "frame-ancestors 'none'" } });
  }
};

const CHIAVE = /^[a-z]{1,20}\/[\w-]{1,40}$/;
export class Sala extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS docs (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }
  async fetch() {
    const { 0: loro, 1: mio } = new WebSocketPair();
    this.ctx.acceptWebSocket(mio);
    const tutto = {};
    for (const r of this.sql.exec('SELECT k, v FROM docs')) tutto[r.k] = JSON.parse(r.v);
    mio.send(JSON.stringify({ tutto, ver: VERSIONE }));
    return new Response(null, { status: 101, webSocket: loro });
  }
  webSocketMessage(ws, dati) {
    let id = null;
    try {
      const x = JSON.parse(dati); id = x.id;
      if (!Array.isArray(x.salva) || x.salva.length > 1500) throw 0;
      const righe = x.salva.map(([k, v]) => {
        if (!CHIAVE.test(k) || (v !== null && (typeof v !== 'object' || Array.isArray(v)))) throw 0;
        const t = v && JSON.stringify(v); if (t && t.length > 8800) throw 0;
        return [k, t];
      });
      this.ctx.storage.transactionSync(() => {
        for (const [k, t] of righe) t ? this.sql.exec('INSERT INTO docs (k, v) VALUES (?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v', k, t) : this.sql.exec('DELETE FROM docs WHERE k = ?', k);
        if (this.sql.exec('SELECT COUNT(*) n FROM docs').one().n > 3000) throw 0;
      });
      ws.send(JSON.stringify({ ok: id }));
      const agli = JSON.stringify({ cambi: x.salva });
      for (const w of this.ctx.getWebSockets()) if (w !== ws) try { w.send(agli); } catch {}
    } catch { try { ws.send(JSON.stringify({ no: id })); } catch {} }
  }
  webSocketClose(ws, codice) { try { ws.close(codice === 1005 || codice === 1006 ? 1000 : codice); } catch {} }
}
