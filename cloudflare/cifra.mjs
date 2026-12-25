// Cifra la foto della sala con la chiave del link: node cloudflare/cifra.mjs FOTO FILE_CON_LA_CHIAVE
import { createHash, webcrypto } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
const [foto, chiave] = process.argv.slice(2), iv = webcrypto.getRandomValues(new Uint8Array(12));
const k = await webcrypto.subtle.importKey('raw', createHash('sha256').update('sfondo:' + readFileSync(chiave, 'utf8').trim()).digest(), 'AES-GCM', false, ['encrypt']);
const c = Buffer.from(await webcrypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, readFileSync(foto)));
writeFileSync(new URL('statici/sfondo.bin', import.meta.url), Buffer.concat([iv, c]));
