{
/* invito ad aggiungere l'app alla schermata Home: solo su iPhone/iPad e solo se non e' gia' aperta dall'icona */
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
let quando=0;try{quando=+localStorage.invitoHome||0}catch{}
if(ios&&!navigator.standalone&&!matchMedia('(display-mode:standalone)').matches&&Date.now()>quando){
  const d=document.createElement('div');d.id='invito';d.setAttribute('role','dialog');d.setAttribute('aria-labelledby','invitoT');
  d.innerHTML=`<style>
#invito{position:fixed;inset:0;z-index:9999;display:flex;align-items:flex-end;justify-content:center;background:rgba(58,10,31,.55);padding:12px 12px calc(12px + env(safe-area-inset-bottom));font-family:Figtree,system-ui,sans-serif}
#invito>div{box-sizing:border-box;width:100%;max-width:420px;max-height:100%;overflow:auto;background:#fffdf8;color:#3a0a1f;border-radius:24px;padding:20px}
#invito header{all:unset;display:flex;gap:14px;align-items:center}
#invito img{width:64px;height:64px;border-radius:15px;flex:none}
#invito h2{margin:0;font:400 22px/1.2 "Yeseva One",serif;color:#6b1235}
#invito ol{list-style:none;margin:16px 0;padding:0;display:grid;gap:12px;font-size:16px;line-height:1.4}
#invito li{display:flex;gap:12px}
#invito li>b{flex:none;width:28px;height:28px;border-radius:50%;background:#ffd84a;display:grid;place-items:center}
#invito li svg{width:20px;height:20px;vertical-align:-3px}
#invito small{display:block;font-size:14px;opacity:.8}
#invito p{display:flex;gap:10px;margin:0}
#invito button{flex:1;min-height:48px;border:0;border-radius:24px;font:600 16px Figtree,system-ui,sans-serif;background:#fbe4e8;color:#6b1235}
#invito button:last-child{background:#6b1235;color:#fff}
</style><div><header><img src="/icona-180.png" alt=""><h2 id="invitoT">Metti i tavoli sulla schermata Home</h2></header>
<ol><li><b>1</b><span>Tocca <strong>Condividi</strong> <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4M7 11H5v10h14V11h-2"/></svg><small>Se non lo vedi, è nel menu •••</small></span></li>
<li><b>2</b><span>Scorri e scegli <strong>Aggiungi alla schermata Home</strong></span></li>
<li><b>3</b><span>Tocca <strong>Aggiungi</strong>, poi apri l’app dalla nuova icona</span></li></ol>
<p><button type="button" data-g="1">Più tardi</button><button type="button" data-g="3650">Ho capito</button></p></div>`;
  d.addEventListener('click',e=>{const g=e.target.closest('button')?.dataset.g;if(!g)return;try{localStorage.invitoHome=Date.now()+g*864e5}catch{}d.remove()});
  document.body.append(d);
}
}
