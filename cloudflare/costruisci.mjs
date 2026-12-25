// Prepara la cartella pubblica: l'app (index.html) piu' il collegamento ai dati e l'icona
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
const qui = new URL('./', import.meta.url), leggi = f => readFileSync(new URL(f, qui), 'utf8');
let html = leggi('../index.html');
const cambia = (a, b) => { if (html.split(a).length !== 2) throw new Error('Punto non trovato in index.html: ' + a); html = html.replace(a, () => b); };
const font = html.match(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis[^>]*>/);
if (!font) throw new Error('Font non trovati');
cambia(font[0], `<meta name="robots" content="noindex"><meta name="referrer" content="no-referrer"><meta name="theme-color" content="#6b1235">
<meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Tavoli">
<link rel="apple-touch-icon" href="/icona-180.png"><link rel="icon" href="/icona-192.png"><link rel="manifest" href="__BASE__/manifest.webmanifest">
<style>@font-face{font-family:"Yeseva One";src:url(/yeseva.woff2) format("woff2");font-display:swap}@font-face{font-family:Figtree;font-weight:300 900;src:url(/figtree.woff2) format("woff2");font-display:swap}</style>`);
cambia('<script>\n{\n', '<script>\n' + leggi('ponte.js') + leggi('invito.js') + '</script>\n<script>\n{\n');
const ver = createHash('sha256').update(html).digest('hex').slice(0, 12);
html = html.replaceAll('__VERSIONE__', ver);
mkdirSync(new URL('pubblico/', qui), { recursive: true });
cpSync(new URL('statici/', qui), new URL('pubblico/', qui), { recursive: true });
writeFileSync(new URL('pubblico/app.txt', qui), html);
writeFileSync(new URL('versione.js', qui), `export const VERSIONE = '${ver}';\n`);
console.log('app pronta', ver);
