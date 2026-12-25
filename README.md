# tavoli-matrimonio

App per disporre gli invitati a un tavolo imperiale (o a più tavoli), in due e dal telefono.

- `index.html`: l'app. Ogni modifica pubblicata su `main` arriva da sola a chi usa il link, di solito entro 5-10 minuti.
- `google/ponte.html` e `google/Codice.gs`: la parte su Google Apps Script. Conserva i dati, carica `index.html` da qui e tiene una copia di riserva. Se cambiano, serve `google/prepara.py` e un aggiornamento dal Mac.
- `cloudflare/` e `wrangler.jsonc`: la versione su Cloudflare. `server.js` conserva i dati e li manda in tempo reale, `ponte.js` li collega all'app, `costruisci.mjs` prepara i file. Il link contiene una chiave: in `wrangler.jsonc` c'è solo la sua impronta. `sala3d.js` è la vista 3D (three.js, licenza MIT), scaricata solo quando si apre. `statici/sfondo.bin` è la foto della sala, cifrata con la chiave del link (`cifra.mjs`). Font: Yeseva One e Figtree, licenza SIL Open Font License 1.1.

Questo repository è pubblico: niente nomi degli invitati, niente link dell'app, niente dati personali. I dati stanno solo nel progetto Google e nel database Cloudflare.
