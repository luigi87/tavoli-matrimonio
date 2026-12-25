{
/* collegamento ai dati: una connessione sempre aperta, che si riapre da sola */
let docs={},pronto=false,ws=null,attesa=400,n=0,timer=0,coda=[],visto=0,nuova=false,tocco=Date.now();
const subs=[],inVolo=new Map(),base=location.pathname.replace(/\/$/,'');
const emit=()=>subs.forEach(f=>f());
const metti=([k,v])=>{if(v)docs[k]=v;else delete docs[k]};
const vivo=()=>ws&&ws.readyState===1&&pronto;
function invia(id){const x=inVolo.get(id);if(x&&vivo())ws.send(JSON.stringify({id,salva:x.map(q=>[q.k,q.v])}))}
function svuota(){
  if(!coda.length)return;const id=++n,q=coda;coda=[];inVolo.set(id,q);invia(id);
  setTimeout(()=>{const x=inVolo.get(id);if(x){inVolo.delete(id);x.forEach(y=>y.no({code:'unavailable'}))}},15000);
}
function collega(){
  if(ws&&ws.readyState<2)return;
  const s=ws=new WebSocket(location.origin.replace(/^http/,'ws')+base+'/dati');visto=Date.now();
  s.onmessage=e=>{
    if(s!==ws)return;visto=Date.now();if(e.data==='pong')return;const x=JSON.parse(e.data);
    if(x.tutto){docs=x.tutto;pronto=true;attesa=400;nuova=x.ver!=='__VERSIONE__';for(const id of inVolo.keys())invia(id);emit()}
    else if(x.cambi){x.cambi.forEach(metti);emit()}
    else{const id=x.ok||x.no,q=inVolo.get(id);if(!q)return;inVolo.delete(id);
      if(x.ok){q.forEach(y=>metti([y.k,y.v]));q.forEach(y=>y.ok());emit()}else q.forEach(y=>y.no({code:'invalid_argument'}))}
  };
  s.onclose=()=>{if(s!==ws)return;ws=null;setTimeout(collega,attesa);attesa=Math.min(attesa*2,15000)};
}
const riapri=()=>{const s=ws;ws=null;try{s?.close()}catch{}attesa=400;collega()};
setInterval(()=>{if(document.hidden||!ws||ws.readyState!==1)return;if(Date.now()-visto>45000)riapri();else ws.send('ping')},20000);
/* versione nuova: si ricarica solo quando nessuno sta toccando la pagina */
const aggiorna=()=>{if(nuova&&!inVolo.size&&!coda.length&&window.tavoli?.libera()){let u=0;try{u=+sessionStorage.ricarica||0;if(Date.now()-u<60000)return;sessionStorage.ricarica=Date.now();sessionStorage.stato=JSON.stringify(window.tavoli.stato())}catch{return}location.reload()}};
['pointerdown','keydown','wheel','touchmove'].forEach(e=>document.addEventListener(e,()=>tocco=Date.now(),{passive:true,capture:true}));
setInterval(()=>{if(Date.now()-tocco>120000)aggiorna()},5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(!vivo()||Date.now()-visto>25000)riapri();setTimeout(aggiorna,1500)});
addEventListener('online',riapri);
try{window.tavoliStato=JSON.parse(sessionStorage.stato||'null');sessionStorage.removeItem('stato')}catch{}
const scrivi=(k,v)=>new Promise((ok,no)=>{coda.push({k,v,ok,no});clearTimeout(timer);timer=setTimeout(svuota,20)});
const db={doc:k=>({set:v=>scrivi(k,v),delete:()=>scrivi(k,null)}),
  collection:c=>({onSnapshot(f){const g=()=>f({docs:Object.keys(docs).filter(k=>k.startsWith(c+'/')).map(k=>({id:k.slice(c.length+1),data:()=>docs[k]})),metadata:{fromCache:false}});subs.push(g);if(pronto)g()}})};
const downloads={async save({filename,data}){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/csv;charset=utf-8'}));a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),9000)}};
window.tavoli3D='/sala3d.js?v=__TRED__';window.tavoliSfondo=base+'/sfondo.jpg?v=__FOTO__';
window.claude={use:async x=>x==='db'?db:x==='downloads'?downloads:null};
collega();
}
