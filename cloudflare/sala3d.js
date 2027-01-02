// La sala in 3D: stessa geometria della pianta (metri; x a destra, y della pianta = z)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const H = .76, caso = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const mat = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: .85, ...o });

export function monta(el, geo, scegli, foto) {
  const r = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
  r.setPixelRatio(Math.min(devicePixelRatio, 2));
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1;
  Object.assign(r.domElement.style, { display: 'block', width: '100%', height: '100%', touchAction: 'none' });
  const scena = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 300);
  scena.background = new THREE.Color('#e9f0ee'); scena.fog = new THREE.Fog('#e9f0ee', 60, 150);
  scena.add(new THREE.HemisphereLight('#ffffff', '#cdbb9c', 2.1));
  // la parete vera della sala, dalla foto; finche' non arriva (o se manca) resta un vetro chiaro
  const vetro = [1, 1].map(() => new THREE.MeshBasicMaterial({ color: '#dfe8e2', toneMapped: false, fog: false })), carte = [];
  if (foto) new THREE.TextureLoader().load(foto, t => {
    if (!vivo) return t.dispose();
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; carte.push(t); vetro.forEach(m => { m.map = t; m.color.set('#fff'); m.needsUpdate = true; }); ridisegna();
  }, undefined, () => {});
  // pavimento di pietra chiara a corsi irregolari
  const pav = document.createElement('canvas'); pav.width = pav.height = 1024;
  { const x = pav.getContext('2d'); x.fillStyle = '#b9a78f'; x.fillRect(0, 0, 1024, 1024);
    for (let y = 0; y < 1024;) { const h = Math.min(1024 - y, [52, 76, 100][caso() * 3 | 0]); for (let a = -caso() * 200; a < 1024;) { const w = 150 + caso() * 230, l = 80 + caso() * 7; x.fillStyle = `hsl(${32 + caso() * 6} ${24 + caso() * 10}% ${l}%)`; x.fillRect(a + 1.5, y + 1.5, w - 3, h - 3); a += w; } y += h; } }
  const pietre = new THREE.CanvasTexture(pav); pietre.colorSpace = THREE.SRGBColorSpace; pietre.wrapS = pietre.wrapT = THREE.RepeatWrapping; pietre.anisotropy = 8; carte.push(pietre);
  const sole = new THREE.DirectionalLight('#fff3df', 1.7); sole.castShadow = true; sole.shadow.mapSize.set(2048, 2048); sole.shadow.bias = -.0006; sole.shadow.normalBias = .03;
  scena.add(sole, sole.target);

  const ctl = new OrbitControls(cam, r.domElement);
  ctl.maxPolarAngle = 1.5; ctl.minDistance = 1.5; ctl.enableDamping = false;
  let vivo = true, atteso = 0, mondo = null, firma = '', persone = null, posti = [], cx = 0, cz = 0, chiave = null, luciSopra = [];
  const ridisegna = () => { if (vivo && !atteso) atteso = requestAnimationFrame(() => { atteso = 0; luciSopra.forEach(l => l && (l.visible = cam.position.y < 4)); r.render(scena, cam); etichetta(); }); };
  ctl.addEventListener('change', ridisegna);

  const nome = document.createElement('div');
  Object.assign(nome.style, { position: 'absolute', left: 0, top: 0, background: '#3a0a1f', color: '#fff', padding: '5px 12px', borderRadius: '16px', font: '600 15px Figtree,sans-serif', pointerEvents: 'none', whiteSpace: 'nowrap', display: 'none' });
  const viste = document.createElement('div');
  Object.assign(viste.style, { position: 'absolute', left: 0, right: 0, bottom: '10px', display: 'flex', gap: '6px', justifyContent: 'center' });
  const v3 = new THREE.Vector3();
  const etichetta = () => {
    const p = chiave && posti.find(q => q.id === chiave); if (!p) { nome.style.display = 'none'; return; }
    v3.set(p.x - cx, 1.55, p.y - cz).project(cam); if (v3.z > 1) { nome.style.display = 'none'; return; }
    nome.textContent = p.nome; nome.style.display = '';
    const w = el.clientWidth, m = nome.offsetWidth / 2 + 6, px = Math.min(w - m, Math.max(m, (v3.x + 1) / 2 * w));
    nome.style.transform = `translate(${px}px,${(1 - v3.y) / 2 * el.clientHeight}px) translate(-50%,-100%)`;
  };

  const o = new THREE.Object3D();
  const tanti = (g, geom, m, lista, ombra = true) => {
    if (!lista.length) { geom.dispose(); return null; }
    const im = new THREE.InstancedMesh(geom, m, lista.length); im.castShadow = ombra; im.receiveShadow = true;
    lista.forEach((q, i) => { o.position.set(q[0], q[1], q[2]); o.rotation.set(q[4] || 0, q[3] || 0, q[5] || 0, 'YXZ'); o.scale.setScalar(q[6] || 1); o.updateMatrix(); im.setMatrixAt(i, o.matrix); });
    im.frustumCulled = false; g.add(im); return im;
  };
  const libera = g => g.traverse(q => { q.geometry?.dispose(); [q.material].flat().forEach(m => m && !vetro.includes(m) && m.dispose()); });
  const scatola = (g, m, w, h, d, X, Y, Z, ombra = true) => { const q = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); q.position.set(X, Y, Z); q.castShadow = ombra; q.receiveShadow = true; g.add(q); return q; };

  function costruisci() {
    if (mondo) { scena.remove(mondo); libera(mondo); }
    const g = mondo = new THREE.Group(); scena.add(g);
    cx = geo.w / 2; cz = geo.h / 2;
    const lun = Math.max(geo.w, geo.h), HP = 4.1, passo = HP * 2000 / 672; // proporzioni della foto
    const LX = Math.max(passo, geo.w + 5), LZ = geo.h + 10.4, z0 = -cz - 2.6, zc = z0 + LZ / 2;
    const prato = new THREE.Mesh(new THREE.CircleGeometry(170, 48), mat('#b7c295')); prato.rotation.x = -Math.PI / 2; prato.position.y = -.08; g.add(prato);
    scatola(g, mat('#e8dcc6'), LX + 5, .04, LZ + 5, 0, -.05, zc, false);
    const pm = new THREE.Mesh(new THREE.PlaneGeometry(LX, LZ), mat('#ffffff', { map: pietre, roughness: .45 })); pietre.repeat.set(LX / 5.5, LZ / 5.5); pm.rotation.x = -Math.PI / 2; pm.position.set(0, 0, zc); pm.receiveShadow = true; g.add(pm);
    // pareti con la foto: si vedono solo da dentro, cosi' da fuori si guarda sempre nella sala
    const parete = (larga, X, Z, giro, pezzi) => { for (let i = 0; i < pezzi; i++) { const w = larga / pezzi, q = new THREE.PlaneGeometry(w, HP), uv = q.attributes.uv, u = Math.min(1, w / passo);
      for (let k = 0; k < uv.count; k++) { const a = .5 + (uv.getX(k) - .5) * u; uv.setX(k, i % 2 ? 1 - a : a); }
      const e = new THREE.Mesh(q, vetro[0]), d = -larga / 2 + w * (i + .5); e.position.set(X + Math.cos(giro) * d, HP / 2, Z - Math.sin(giro) * d); e.rotation.y = giro; g.add(e); } };
    const np = l => Math.max(1, Math.round(l / passo));
    parete(LX, 0, z0, 0, np(LX)); parete(LX, 0, z0 + LZ, Math.PI, np(LX)); parete(LZ, -LX / 2, zc, Math.PI / 2, np(LZ)); parete(LZ, LX / 2, zc, -Math.PI / 2, np(LZ));
    // soffitto di tela a onde, visibile solo da sotto
    const on = Math.round(LZ / .8), sg = new THREE.PlaneGeometry(LX, LZ, 1, on * 8), sp = sg.attributes.position; for (let k = 0; k < sp.count; k++) sp.setZ(k, Math.abs(Math.sin((sp.getY(k) + LZ / 2) / LZ * on * Math.PI)) * .34);
    sg.computeVertexNormals(); const sof = new THREE.Mesh(sg, mat('#f6e8cf', { emissive: '#c9ad80', emissiveIntensity: .5 })); sof.rotation.x = Math.PI / 2; sof.position.set(0, HP + .3, zc); g.add(sof);
    const luci = []; for (let q = 1; q < on; q += 2) { const z = z0 + LZ * q / on; for (let i = 0; i <= 26; i++) luci.push([-LX / 2 + LX * i / 26, HP - .12 - Math.abs(Math.sin(i * Math.PI / 6.5)) * .16, z]); }
    const lu = tanti(g, new THREE.SphereGeometry(.022, 6, 5), new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), luci, false);
    luciSopra = [lu, sof];
    // siepi di limoni fuori dalle vetrate
    const ch = [], li = []; const siepe = (X, Z) => { for (let i = 0; i < 5; i++) { const a = X + (caso() - .5) * 1.2, b = .75 + caso() * 1.1, c = Z + (caso() - .5) * 1.6; ch.push([a, b, c, caso() * 6, caso() * 6, 0, .7 + caso() * .35]); for (let k = 0; k < 4; k++) { const v = caso() * 6.28, w = caso() * 1.4; li.push([a + Math.cos(v) * Math.cos(w) * .92, b + Math.sin(w) * .92, c + Math.sin(v) * Math.cos(w) * .92, v]); } } };
    for (let z = z0; z < z0 + LZ - 3; z += 2.1) { siepe(-LX / 2 - 3.8, z); siepe(LX / 2 + 3.8, z); } for (let X = -LX / 2; X <= LX / 2; X += 2.1) siepe(X, z0 - 5);
    tanti(g, new THREE.IcosahedronGeometry(.95, 1), mat('#7f9a4c', { flatShading: true }), ch); tanti(g, new THREE.SphereGeometry(.09, 8, 6), mat('#ffd02e'), li, false);
    scatola(g, mat('#6fc4cf', { roughness: .15 }), LX * .8, .03, 1.8, 0, -.03, z0 - 2.4, false);
    // tavoli, tovaglie, runner
    const bianca = mat('#fffdf8'), gialla = mat('#ffe08a'), foglie = [], limoni = [], candele = [], fiamme = [], fiori = [];
    const runner = (x0, z0, x1, z1, bimbi) => {
      const L = Math.hypot(x1 - x0, z1 - z0), dx = (x1 - x0) / L, dz = (z1 - z0) / L, a = Math.atan2(dx, dz);
      for (let d = 0; d < L; d += .075) { const k = (caso() - .5) * .2; foglie.push([x0 + dx * d + dz * k, H + .035 + caso() * .03, z0 + dz * d - dx * k, a + (caso() - .5) * 2.4, (caso() - .5) * .5, 0, .8 + caso() * .5]); }
      for (let d = .3, i = 0; d < L; d += .42, i++) { const X = x0 + dx * d, Z = z0 + dz * d, k = i % 2 ? .07 : -.07; if (i % 3 === 1 && !bimbi) { candele.push([X, H + .11, Z]); fiamme.push([X, H + .25, Z]); } else if (i % 3) fiori.push([X + dz * k, H + .07, Z - dx * k]); else limoni.push([X + dz * k, H + .065, Z - dx * k, caso() * 6]); }
    };
    for (const t of geo.tav) {
      const tela = t.bimbi ? gialla : bianca;
      for (const q of t.r) { const X = q.x + q.w / 2 - cx, Z = q.y + q.h / 2 - cz; scatola(g, tela, q.w - .1, H - .04, q.h - (t.u && q !== t.r[0] ? 0 : .1), X, H / 2, Z); scatola(g, tela, q.w, .04, q.h, X, H - .01, Z);
        if (q.w > q.h) runner(q.x + .2 - cx, Z, q.x + q.w - .2 - cx, Z, t.bimbi); else runner(X, q.y + (t.u ? 0 : .15) - cz, X, q.y + q.h - .15 - cz); }
      if (t.tondo) { const q = new THREE.Mesh(new THREE.CylinderGeometry(t.tondo.r, t.tondo.r * .97, H, 40), tela); q.position.set(t.tondo.x - cx, H / 2, t.tondo.y - cz); q.castShadow = q.receiveShadow = true; g.add(q); runner(q.position.x - .3, q.position.z, q.position.x + .3, q.position.z); }
    }
    const fg = new THREE.SphereGeometry(.05, 6, 4); fg.scale(.45, .16, 1.25); tanti(g, fg, mat('#5f7a50'), foglie, false);
    const lg = new THREE.SphereGeometry(.045, 10, 8); lg.scale(1, .95, 1.3); tanti(g, lg, mat('#ffd02e', { roughness: .5 }), limoni); tanti(g, new THREE.IcosahedronGeometry(.045, 0), mat('#ffffff'), fiori);
    tanti(g, new THREE.CylinderGeometry(.022, .022, .2, 8), mat('#fff6e0'), candele, false); const fi = new THREE.SphereGeometry(.018, 6, 6); fi.scale(1, 1.9, 1); tanti(g, fi, new THREE.MeshBasicMaterial({ color: '#ffc44d', toneMapped: false }), fiamme, false);
    // sedie, piatti, bicchieri
    posti = geo.tav.flatMap(t => t.s);
    const sed = [], sch = [], gam = [], pia = [], sot = [], bic = [];
    for (const p of posti) { const X = p.x - cx, Z = p.y - cz, a = Math.atan2(p.dx, p.dy); sed.push([X, .45, Z, a]); sch.push([X - p.dx * .19, .7, Z - p.dy * .19, a]);
      for (const [i, j] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) gam.push([X + (p.dy * i + p.dx * j) * .17, .22, Z + (-p.dx * i + p.dy * j) * .17]);
      const X2 = X + p.dx * .62, Z2 = Z + p.dy * .62; sot.push([X2, H + .018, Z2]); pia.push([X2, H + .03, Z2]); bic.push([X2 + p.dx * .17 + p.dy * .14, H + .08, Z2 + p.dy * .17 - p.dx * .14]); }
    const legno = mat('#f1e8da');
    tanti(g, new THREE.BoxGeometry(.4, .04, .4), legno, sed); tanti(g, new THREE.BoxGeometry(.38, .46, .035), legno, sch); tanti(g, new THREE.CylinderGeometry(.016, .016, .44, 5), legno, gam, false);
    tanti(g, new THREE.CylinderGeometry(.15, .15, .012, 24), mat('#c9a356', { metalness: .4, roughness: .4 }), sot, false); tanti(g, new THREE.CylinderGeometry(.115, .09, .014, 24), mat('#ffffff', { roughness: .3 }), pia, false);
    tanti(g, new THREE.CylinderGeometry(.03, .02, .12, 10), mat('#ffffff', { transparent: true, opacity: .55, roughness: .1 }), bic, false);
    sole.position.set(-lun * .7, lun * .75, lun * .45); const q = sole.shadow.camera, e = lun * .5 + 9; q.left = q.bottom = -e; q.right = q.top = e; q.near = .5; q.far = lun * 3 + 20; q.updateProjectionMatrix();
    vista('sala');
  }
  function siedi() {
    if (persone) { scena.remove(persone); libera(persone); }
    persone = new THREE.Group(); scena.add(persone);
    const ci = posti.filter(p => p.id), corpo = new THREE.CapsuleGeometry(.15, .3, 4, 12), testa = new THREE.SphereGeometry(.125, 16, 12), bianco = new THREE.Color('#e9dcd3');
    const a = tanti(persone, corpo, mat('#ffffff'), ci.map(p => [p.x - cx, .78, p.y - cz])), b = tanti(persone, testa, mat('#ffffff'), ci.map(p => [p.x - cx, 1.24, p.y - cz]));
    ci.forEach((p, i) => { const k = p.id === chiave ? new THREE.Color('#ffd21f') : p.spenta ? bianco : new THREE.Color(p.colore).offsetHSL(0, .12, -.1); a.setColorAt(i, k); b.setColorAt(i, p.spenta ? bianco : new THREE.Color('#f3c9a9')); });
  }
  function vista(q) {
    const t = geo.tav[0], alto = cam.aspect < 1, sy = t.r[0] ? t.r[0].y - cz : -cz;
    if (q === 'alto') { const d = Math.max(geo.h, geo.w / cam.aspect) / 2 / Math.tan(cam.fov * Math.PI / 360) * 1.2, k = geo.h * .06; cam.position.set(0, d, k + .01); ctl.target.set(0, 0, k); }
    else if (q === 'sposi') { const X = t.tx - cx; cam.position.set(X, 2.35, sy - 2.4); ctl.target.set(X, .6, sy + 5); }
    else { cam.position.set(alto ? 0 : 1.2, 3.6, cz + (alto ? 7 : 4.6)); ctl.target.set(0, 1.1, alto ? -cz * .2 : 0); }
    ctl.maxDistance = Math.max(geo.w, geo.h) * 2.6; ctl.update(); ridisegna();
  }
  for (const [k, n] of [['sala', 'Sala'], ['sposi', 'Dagli sposi'], ['alto', 'Dall’alto']]) { const b = document.createElement('button'); b.textContent = n; b.type = 'button'; Object.assign(b.style, { background: '#3a0a1fcc', color: '#fff' }); b.onclick = () => vista(k); viste.append(b); }

  const misura = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 60 : 48; cam.updateProjectionMatrix(); ridisegna(); };
  let giu = null;
  r.domElement.addEventListener('pointerdown', e => { giu = giu || !e.isPrimary ? null : [e.clientX, e.clientY]; });
  r.domElement.addEventListener('pointerup', e => {
    const g = giu; giu = null; if (!g || Math.hypot(e.clientX - g[0], e.clientY - g[1]) > 7) return;
    const q = r.domElement.getBoundingClientRect(); let best = null, m = 1e9;
    for (const p of posti) { v3.set(p.x - cx, 1, p.y - cz); const dist = v3.distanceTo(cam.position); v3.project(cam); if (v3.z > 1) continue;
      const d = Math.hypot((v3.x + 1) / 2 * q.width - e.clientX + q.left, (1 - v3.y) / 2 * q.height - e.clientY + q.top); if (d < Math.max(26, 260 / dist) && d + dist * 1.5 < m) { m = d + dist * 1.5; best = p; } }
    scegli(best);
  });
  const oss = new ResizeObserver(misura);
  const api = {
    aggiorna(n, sel) {
      geo = n; chiave = sel; const f = JSON.stringify(n.tav.map(t => [t.r, t.tondo, t.s.length]));
      if (f !== firma) { firma = f; costruisci(); } else posti = geo.tav.flatMap(t => t.s);
      siedi(); r.shadowMap.needsUpdate = true; ridisegna();
    },
    chiudi() { vivo = false; cancelAnimationFrame(atteso); oss.disconnect(); ctl.dispose(); if (mondo) libera(mondo); if (persone) libera(persone); carte.forEach(t => t.dispose()); vetro.forEach(m => m.dispose()); sole.shadow.map?.dispose(); r.dispose(); r.forceContextLoss(); el.textContent = ''; }
  };
  el.append(r.domElement, nome, viste); misura(); api.aggiorna(geo, null); oss.observe(el);
  return api;
}
