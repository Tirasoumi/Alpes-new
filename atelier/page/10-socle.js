<script>{
const $=i=>document.getElementById(i);
const store={get(k){try{return localStorage.getItem('alpes.'+k)}catch{return null}},set(k,v){try{localStorage.setItem('alpes.'+k,v)}catch{}}};
const AD=(k,p='i')=>`<svg class="ad" viewBox="0 0 48 48" aria-hidden="true"><use href="#${p}-${k}"/></svg>`; // une icône de la charte : pleine (i) pour la montagne, au trait (t) pour les menus
const teint=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const SHARED='ign_scan_ws';let key=store.get('key')||SHARED; // la page et les calculs partagent les découpes et l'assemblage : voir le bloc « calc »

// ---------- Sources de tuiles ----------
const wmts=(layer,fmt,priv,style='normal')=>c=>`https://data.geopf.fr/${priv?'private/':''}wmts?${priv?'apikey='+encodeURIComponent(key)+'&':''}SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=${layer}&STYLE=${style}&FORMAT=image/${fmt}&TILEMATRIXSET=PM&TILEMATRIX=${c.z}&TILEROW=${c.y}&TILECOL=${c.x}`;
const swiss=l=>c=>`https://wmts.geo.admin.ch/1.0.0/${l}/default/current/3857/${c.z}/${c.x}/${c.y}.jpeg`;
const G='GEOGRAPHICALGRIDSYSTEMS.';
const ignMix=wmts(G+'MAPS','jpeg',1),ign25=wmts(G+'MAPS.SCAN25TOUR','jpeg',1);
const chMix=swiss('ch.swisstopo.pixelkarte-farbe'),ch25=swiss('ch.swisstopo.pixelkarte-farbe-pk25.noscale');
// 1/25 000 à partir du zoom 14 ; en dézoomant, les cartes multi-échelles prennent le relais (1/100 000, 1/250 000…).
// En 3D, une vue montre plusieurs niveaux de zoom à la fois : `relief` donne, pour chaque échelle, une carte qui garde le même dessin du premier plan à l'horizon.
// L'échelle est celle du premier plan ; elle change quand on dézoome (ECH, dans 12-vue-3d.js). Chaque ligne : adresse ou dessin, zoom le plus fin, nom.
const REG=wmts('IGNF_CARTES_SCAN-REGIONAL','jpeg',0,'SCANREG'),MILLION=wmts('IGNF_CARTES_SCAN-1000','jpeg',0,'SCAN1000');
// L'IGN ne donne le 1/100 000 qu'au zoom 13 : un peu plus loin, on le réduit nous-mêmes (quatre images). Tout au fond, où plus rien ne se lit, le 1/25 000 réduit a les mêmes couleurs, en une image
const cent=async(c,signal)=>{const d=13-c.z;if(d>1)return fetchTile(ign25(c),signal);if(d<1)return fetchTile(ignMix(c),signal);const[t,g]=sheet256(),L=[];
 for(let i=0;i<2;i++)for(let j=0;j<2;j++){const q={z:13,x:c.x*2+i,y:c.y*2+j};if(cover(SHAPES.fr,q)!=='none')L.push(fetchTile(ignMix(q),signal).then(b=>{g.drawImage(b,i*128,j*128,128,128);b.close()}))}
 // Une image manque : le 1/25 000 réduit plutôt qu'un trou
 try{await Promise.all(L);return t}catch(e){if(signal?.aborted)throw e;return fetchTile(ign25(c),signal)}};
const MAPS={
 it:{max:16,credit:'© OpenTopoMap (CC-BY-SA), OpenStreetMap',url:c=>topo(c)},
 fr:{max:16,credit:'© IGN',url:c=>(c.z>=14?ign25:ignMix)(c),relief:[[ign25,16,'IGN 1/25 000'],[cent,13,'IGN 1/100 000'],[REG,12,'IGN 1/250 000'],[MILLION,10,'IGN 1/1 000 000']]},
 ch:{max:16,credit:'© swisstopo',url:c=>(c.z>=14?ch25:chMix)(c),relief:[[ch25,16,'swisstopo 1/25 000'],...[[100,16],[200,16],[500,14]].map(([k,m])=>[swiss(`ch.swisstopo.pixelkarte-farbe-pk${k}.noscale`),m,`swisstopo 1/${k} 000`])]}};
// Vue satellite : photos aériennes nationales ; images Sentinel-2 en Italie, faute de service libre plus précis
const SAT={
 it:{max:14,credit:'Sentinel-2 cloudless par EOX (Copernicus 2020)',url:c=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${c.z}/${c.y}/${c.x}.jpg`},
 fr:{max:18,credit:'© IGN',url:wmts('ORTHOIMAGERY.ORTHOPHOTOS','jpeg',0)},
 ch:{max:18,credit:'© swisstopo',url:swiss('ch.swisstopo.swissimage')}};
const OTM={max:16,credit:MAPS.it.credit,url:c=>topo(c)};
// Fonds au choix, pays par pays : cartes, satellite d'été, satellite d'hiver. Le nom affiché en bas dépend du zoom.
const HIVERS={neige:{n:'Plein hiver',g:'hiver',fresh:false},recente:{n:'Récent',g:'hiver',fresh:true}};
const PAYS={
 fr:{nom:'France',ou:[4252,2916],o:{topo:{...MAPS.fr,n:'IGN 1/25 000',g:'carte',dit:z=>z>=14?'IGN 1/25 000':z>=13?'IGN 1/100 000':z>=11?'IGN 1/250 000':'IGN, vue d’ensemble'},clair:{max:18,credit:'© IGN',url:wmts(G+'PLANIGNV2','png',0),n:'Plan IGN',g:'carte'},otm:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.fr,n:'Photo IGN',g:'ete',dit:()=>'Photo aérienne IGN'},...HIVERS}},
 ch:{nom:'Suisse',ou:[4271,2914],o:{topo:{...MAPS.ch,n:'swisstopo',g:'carte',dit:z=>z>=14?'swisstopo 1/25 000':'swisstopo, vue d’ensemble'},clair:{max:16,credit:'© swisstopo',url:swiss('ch.swisstopo.pixelkarte-farbe-winter'),n:'Carte d’hiver',g:'carte'},otm:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.ch,n:'Swissimage',g:'ete',dit:()=>'Photo aérienne swisstopo'},...HIVERS}},
 it:{nom:'Italie',ou:[4269,2916],o:{topo:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.it,n:'Sentinel-2',g:'ete',dit:()=>'Satellite Sentinel-2'},...HIVERS}},
 es:{nom:'Espagne et Andorre',ou:[4097,3017],o:{topo:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.it,n:'Sentinel-2',g:'ete',dit:()=>'Satellite Sentinel-2'}}}};
// ---------- Calculs en arrière-plan ----------
// Deux ou trois fils ; les tuiles voisines vont au même fil, qui garde en mémoire les images sources.
let POOL=null,jobId=0;const pool=()=>{if(POOL)return POOL;if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return POOL=[];
 try{const u=URL.createObjectURL(new Blob([$('calc').textContent],{type:'text/javascript'}));POOL=Array.from({length:(navigator.hardwareConcurrency||4)>=8?3:2},()=>{const w=new Worker(u),J=w.jobs=new Map();
  w.onmessage=({data:d})=>{const j=J.get(d.id);J.delete(d.id);if(!j)d.bmp?.close();else d.err?j.ko(new Error(d.err)):j.ok(d)};w.onerror=()=>{for(const j of J.values())j.ko(new Error('calcul'));J.clear()};return w})}catch{POOL=[]}return POOL};
const calc=(kind,c,o={},signal)=>{const P=pool();if(!P.length)return tuile(kind,c,o,signal);const k=Math.max(0,c.z-12),w=P[((c.x>>k)+(c.y>>k)*2)%P.length],id=++jobId;
 return new Promise((ok,ko)=>{if(signal?.aborted)return ko(new DOMException('','AbortError'));w.jobs.set(id,{ok,ko});w.postMessage({id,kind,c:{z:c.z,x:c.x,y:c.y},o});signal?.addEventListener('abort',()=>{if(!w.jobs.delete(id))return;w.postMessage({stop:id});ko(new DOMException('','AbortError'))},{once:true})})};
const travail=(kind,o)=>{const P=pool();if(!P.length)return TRAVAUX[kind](o);const w=P[P.length-1],id=++jobId;return new Promise((ok,ko)=>{w.jobs.set(id,{ok:d=>ok(d.out),ko});w.postMessage({id,kind,o})})};
setTimeout(()=>{const f=()=>POOL?.length?POOL[0].postMessage({kind:'menage'}):menage().catch(()=>{});window.requestIdleCallback?requestIdleCallback(f):f()},25000);
const DAYS=new Map();
const neigeO=fresh=>({n:three||devicePixelRatio>1.4?2:1,d3:three,fresh}),dayKey=(c,fresh)=>[fresh,c.z,c.x,c.y].join('/');
const neigeT=(c,signal,fresh)=>{const k=dayKey(c,fresh);return calc('neige',c,neigeO(fresh),signal).then(r=>{if(DAYS.size>900)DAYS.clear();DAYS.set(k,r.day);return r.bmp})};

// Choix de chaque pays. Reprend l'ancien réglage, commun aux trois
const choix={fr:'topo',ch:'topo',it:'topo',es:'topo'};{let o=null;try{o=JSON.parse(store.get('fonds'))}catch{}if(!o){const k=store.get('fond')==='sat'?'sat':store.get('carte'),v={sat:'sat',neige:store.get('neige')==='recente'?'recente':'neige',relief:'neige',hiver:'clair',otm:'otm'}[k]||'topo';o={fr:v,ch:v,it:v,es:v}}for(const c in PAYS)if(PAYS[c].o[o?.[c]])choix[c]=o[c];if(!PAYS.es.o[o?.es]&&PAYS.fr.o[choix.fr].g!=='carte')choix.es='sat'}
const fondDe=c=>PAYS[c].o[choix[c]],hiverDe=c=>fondDe(c).g==='hiver',unis=()=>hiverDe('fr')&&choix.fr===choix.ch&&choix.ch===choix.it&&choix.es==='sat'; // même hiver partout : une seule couche, sans découpe
const peint=f=>f.g==='hiver'?(c,g)=>neigeT(c,g,f.fresh):undefined,NEIGE={max:17,credit:'Copernicus Sentinel-2, IGN, swisstopo'};
const topo=c=>`https://${'abc'[(c.x+c.y)%3]}.tile.opentopomap.org/${c.z}/${c.x}/${c.y}.png`;

// Les tuiles qui n'ont pas pu se charger sont redemandées au retour du réseau, et de temps en temps tant qu'il en manque (télécabine, fond de vallon)
let bad=0;const MANQUE=new Map(),RESEAU='Pas de réseau : les cartes ne peuvent pas se charger.',reprise=()=>{const L=[...MANQUE];MANQUE.clear();for(const[t,f]of L)if(t.isConnected)f()},arrivee=t=>{MANQUE.delete(t);if(bad){bad=0;if($('msg').firstChild?.textContent===RESEAU||$('msg').textContent.startsWith('Les cartes IGN ne se chargent pas'))say('')}};
addEventListener('online',()=>setTimeout(reprise,300));setInterval(()=>{if(MANQUE.size&&!document.hidden&&navigator.onLine!==false)reprise()},15000);
const rate6=()=>{if(++bad===6)say(navigator.onLine===false?RESEAU:'Les cartes IGN ne se chargent pas. Vérifie le réseau, ou la clé IGN dans les réglages.')};
const Clipped=L.GridLayer.extend({
 onAdd(m){if(!this.stops){this.stops=new Map();this.on('tileunload',e=>{this.stops.get(e.tile)?.abort();this.stops.delete(e.tile)})}return L.GridLayer.prototype.onAdd.call(this,m)},
 createTile(c,done){const o=this.options,rs=SHAPES[o.shape],how=rs?cover(rs,c):'full';
 if(how==='none'){const t=document.createElement('i');setTimeout(()=>done(null,t));return t}
 if(o.paint){const t=document.createElement('canvas'),a=new AbortController();t.width=t.height=1;this.stops.set(t,a);
  const peins=()=>Promise.resolve().then(()=>o.paint(c,a.signal)).then(im=>{t.width=t.height=im.width||256;const g=t.getContext('2d');if(how==='edge'){g.scale(t.width/256,t.width/256);clip(g,rs,c);g.setTransform(1,0,0,1,0,0)}g.drawImage(im,0,0);im.close?.();arrivee(t);done(null,t)}).catch(e=>{if(!a.signal.aborted){MANQUE.set(t,peins);done(new Error('tuile'),t)}});peins();return t}
 const img=new Image(),t=how==='full'?img:document.createElement('canvas');img.decoding='async';img.alt='';
 const va=()=>{img.secours=false;img.src=o.url(c)},rien=()=>{if(t===img)img.removeAttribute('src');MANQUE.set(t,va);done(new Error('tuile'),t)};
 const lent=o.url(c).startsWith('https://data.geopf.fr/')&&setTimeout(()=>{const j=new Image();j.onload=()=>{if(!img.naturalWidth&&!img.secours)img.src=j.src};j.src=o.url(c)+'&essai=2'},1500); // tuile IGN qui traîne : on la redemande
 img.onload=()=>{clearTimeout(lent);if(t!==img){t.width=t.height=256;const g=t.getContext('2d');clip(g,rs,c);g.drawImage(img,0,0,256,256)}if(img.secours&&!o.quiet)MANQUE.delete(t);else arrivee(t);done(null,t)};
 img.onerror=()=>{if(o.quiet)return rien();if(img.secours)return rien();if(o.shape==='it'||o.shape==='es'){rate6();return rien()}
  clearTimeout(lent);img.secours=true;img.src=topo(c); // carte nationale en panne : OpenTopoMap en secours
  if(o.shape==='fr'||navigator.onLine===false)rate6()};
 va();return t}});
// Messages temporaires. Balayé du doigt, un message part ; le même (aux chiffres près) ne revient pas avant deux minutes
const TU=new Map(),genre=s=>String(s).replace(/\d+/g,'#');let mt;const say=(s,ms,go)=>{if(s&&!go&&TU.get(genre(s))>Date.now())return;clearTimeout(mt);$('msg').style.cssText='';$('msg').textContent=s;if(go){const b=document.createElement('button');b.type='button';b.textContent=go[0];b.onclick=()=>{say('');go[1]()};$('msg').append(b)}$('msg').hidden=!s;if(ms)mt=setTimeout(()=>say(''),ms)};
{const m=$('msg');let g=null;const fin=e=>{if(!g||e.pointerId!==g.id)return;const{dx,dy,x}=g,t=Date.now()-g.t,v=Math.abs(x?dx:dy)/Math.max(t,1);g=null;if(!m.hidden&&(Math.abs(dx)>70||Math.abs(dy)>40||v>.5&&(Math.abs(dx)>25||Math.abs(dy)>18))&&e.type==='pointerup'){TU.set(genre(m.firstChild?.textContent||''),Date.now()+12e4);m.style.transition='transform .16s ease-in,opacity .16s';m.style.transform=x?`translateX(${dx<0?-110:110}%)`:`translateY(${dy<0?-160:160}%)`;m.style.opacity=0;clearTimeout(mt);mt=setTimeout(()=>say(''),170)}else{m.style.transition='transform .16s,opacity .16s';m.style.transform='';m.style.opacity=''}};
 m.addEventListener('pointerdown',e=>{if(e.button||g)return;g={id:e.pointerId,X:e.clientX,Y:e.clientY,dx:0,dy:0,t:Date.now(),x:true,on:false};m.style.transition='none'});
 m.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.X,dy=e.clientY-g.Y;if(!g.on){if(Math.hypot(dx,dy)<8)return;g.on=true;g.x=Math.abs(dx)>=Math.abs(dy);try{m.setPointerCapture(e.pointerId)}catch{}}g.dx=g.x?dx:0;g.dy=g.x?0:dy;m.style.transform=g.x?`translateX(${dx}px)`:`translateY(${g.dy}px)`;m.style.opacity=Math.max(.35,1-Math.abs(g.x?dx:g.dy)/260)});
 for(const t of['pointerup','pointercancel'])m.addEventListener(t,fin)}

