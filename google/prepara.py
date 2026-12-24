"""Prepara lo script da lanciare sul Mac quando cambia la parte Google (ponte.html o Codice.gs).
Uso: python3 google/prepara.py ID_DEL_DEPLOYMENT CARTELLA_FUORI_DAL_REPO
Il link non va mai messo in questo repository."""
import json, pathlib, sys
q = pathlib.Path(__file__).parent
js = lambda x: json.dumps(x, ensure_ascii=True).replace('</', '<\\/')
app = (q.parent / 'index.html').read_text('utf-8')
ponte = (q / 'ponte.html').read_text('utf-8')
assert ponte.count('"__RISERVA__"') == 1 and ponte.count('"__DATI__"') == 1
ponte = ponte.replace('"__RISERVA__"', js(app).replace('<!--', '<\\!--'))
gs = (q / 'Codice.gs').read_text('utf-8') + 'var PONTE = [\n' + ',\n'.join(json.dumps(r) for r in ponte.split('\n')) + '\n];\n'
gs.encode('ascii')
f = pathlib.Path(sys.argv[2])
(f / 'codice-tavoli.txt').write_text(gs)
(f / 'aggiorna-tavoli.sh').write_text((q / 'aggiorna.sh').read_text('utf-8').replace('__LINK_ID__', sys.argv[1]) + gs)
print('pronto', len(gs))
