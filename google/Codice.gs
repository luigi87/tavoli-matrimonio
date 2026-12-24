// Tavoli del matrimonio: parte che gira su Google Apps Script e conserva i dati.
// PONTE viene aggiunto da google/prepara.py.
function doGet() {
  var dati = null;
  try { dati = leggi(null); } catch (e) {}
  var testo = JSON.stringify(dati).replace(/</g, '\\u003c');
  return HtmlService.createHtmlOutput(PONTE.join('\n').replace('"__DATI__"', function () { return testo; }))
    .setTitle('Tavoli del matrimonio').addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function leggi(rev) {
  var tutto = PropertiesService.getScriptProperties().getProperties(), docs = {};
  tutto.rev = tutto.rev || '1';
  if (tutto.rev === rev) return null;
  Object.keys(tutto).forEach(function (k) { if (k.indexOf('/') > 0) docs[k] = JSON.parse(tutto[k]); });
  return { rev: tutto.rev, docs: JSON.stringify(docs) };
}
function salva(testo) {
  var righe = JSON.parse(testo);
  if (!Array.isArray(righe) || righe.length > 1500) throw new Error('Richiesta non valida');
  righe.forEach(function (r) {
    if (!/^[a-z]{1,20}\/[\w-]{1,40}$/.test(r[0]) || JSON.stringify(r[1]).length > 8800) throw new Error('Dato non valido');
  });
  var l = LockService.getScriptLock();
  l.waitLock(20000);
  try {
    var p = PropertiesService.getScriptProperties(), nuovi = {};
    righe.forEach(function (r) {
      if (r[1]) nuovi[r[0]] = JSON.stringify(r[1]);
      else { delete nuovi[r[0]]; p.deleteProperty(r[0]); }
    });
    nuovi.rev = String(Number(p.getProperty('rev') || 1) + 1);
    p.setProperties(nuovi);
  } finally { l.releaseLock(); }
  return true;
}
