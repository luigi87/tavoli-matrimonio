# tavoli-matrimonio

App per disporre gli invitati a un tavolo imperiale (o a più tavoli), in due e dal telefono.

- `index.html`: l'app. Ogni modifica pubblicata su `main` arriva da sola a chi usa il link, di solito entro 5-10 minuti.
- `google/ponte.html` e `google/Codice.gs`: la parte su Google Apps Script. Conserva i dati, carica `index.html` da qui e tiene una copia di riserva. Se cambiano, serve `google/prepara.py` e un aggiornamento dal Mac.

Questo repository è pubblico: niente nomi degli invitati, niente link dell'app, niente dati personali. I dati stanno solo nel progetto Google.
