#!/bin/bash
# Aggiorna il link dei tavoli del matrimonio sul TUO account Google.
# Lavora solo nella cartella TavoliMatrimonio dentro la tua Home e non installa nulla nel sistema.
set -u
D="$HOME/TavoliMatrimonio"
QUI="$(cd "$(dirname "$0")" && pwd)/$(basename "$0")"
C="$D/node_modules/.bin/clasp"
dire() { printf '\n\033[1m%s\033[0m\n' "$1"; }
errore() { printf '\n\033[1;31mMi sono fermato: %s\033[0m\nFai uno screenshot di questa finestra e mandalo a Claude.\n' "$1"; exit 1; }
invio() { printf '\n>>> %s\n>>> Poi torna qui e premi Invio. ' "$1"; read -r _ </dev/tty || exit 1; }
g() { "$C" -A "$D/.accesso.json" "$@"; }
cd "$D" 2>/dev/null && [ -s .clasp.json ] || errore "non trovo la cartella TavoliMatrimonio con il progetto: senza quella creerei un link diverso"
mkdir -p src

dire "1/5  Preparo gli strumenti (circa un minuto)"
case "$(uname -m)" in
  arm64) N="node-v22.24.0-darwin-arm64"; H="3c50870c74752340f1413be9b5005f1b1d71dbbe8e1a890a9425568614a75b5b";;
  *)     N="node-v22.24.0-darwin-x64";   H="c31d8e8e0312aa534472f9bbc08745cc00df11ec32038a29a52c34a486478741";;
esac
if [ ! -x "$D/$N/bin/node" ]; then
  curl -fL --progress-bar -o node.tgz "https://nodejs.org/dist/v22.24.0/$N.tar.gz" || errore "download di Node non riuscito, controlla la connessione"
  [ "$(shasum -a 256 node.tgz | cut -d' ' -f1)" = "$H" ] || errore "il file scaricato non corrisponde all'originale"
  tar -xzf node.tgz || errore "non riesco ad aprire Node"
fi
export PATH="$D/$N/bin:$PATH"
if [ ! -x "$C" ]; then
  [ -f package.json ] || echo '{"private":true}' > package.json
  npm install --silent --no-fund --no-audit @google/clasp@3.4.1 || errore "installazione dello strumento di Google non riuscita"
fi

dire "2/5  Entra con il tuo Gmail nella pagina che si apre"
echo "Se ci sono caselle da spuntare, spuntale tutte, poi conferma."
g login || errore "accesso a Google non riuscito"
trap 'g logout >/dev/null 2>&1' EXIT   # alla fine esce dall'account

dire "3/5  Progetto trovato: uso quello esistente"

dire "4/5  Carico la nuova versione (invitati e posti restano come sono)"
awk 'f{print} /^#__CODICE__$/{f=1}' "$QUI" > src/codice.js
[ -s src/codice.js ] || errore "file incompleto, riscaricalo"
cat > src/appsscript.json <<'J'
{"timeZone":"Europe/Rome","runtimeVersion":"V8","exceptionLogging":"STACKDRIVER","webapp":{"executeAs":"USER_DEPLOYING","access":"ANYONE_ANONYMOUS"}}
J
g push -f || errore "caricamento non riuscito"

dire "5/5  Aggiorno il link"
g create-deployment -d Tavoli -i __LINK_ID__ >registro.txt 2>&1 || { cat registro.txt; errore "aggiornamento del link non riuscito"; }
ID=__LINK_ID__
URL="https://script.google.com/macros/s/$ID/exec"
# prova senza account
prova() { for _ in 1 2 3 4; do curl -sL --max-time 30 "$URL" | grep "Tavoli del matrimonio" >/dev/null && return 0; sleep 4; done; return 1; }
if ! prova; then
  echo "Il link c'e', ma Google vuole ancora una conferma da te."
  open "$URL"
  invio "Nella pagina che si e' aperta conferma le eventuali autorizzazioni."
  prova || { echo "$URL"; errore "il link non si apre ancora senza account"; }
fi
printf '%s' "$URL" | pbcopy
open "$URL"
dire "AGGIORNATO! Il link e' lo stesso di prima"
echo; echo "$URL"; echo
echo "Ricaricate la pagina per vedere le novita. Puoi chiudere questa finestra."
exit 0
#__CODICE__
