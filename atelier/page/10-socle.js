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
const MAPS={
 it:{max:16,credit:'© OpenTopoMap (CC-BY-SA), OpenStreetMap',url:c=>topo(c)},
 fr:{max:16,credit:'© IGN',url:c=>(c.z>=14?ign25:ignMix)(c)},
 ch:{max:16,credit:'© swisstopo',url:c=>(c.z>=14?ch25:chMix)(c)}};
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
 es:{nom:'Espagne et Andorre',ou:[4097,3017],o:{topo:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.it,n:'Sentinel-2',g:'ete',dit:()=>'Satellite Sentinel-2'}}},
 eu:{nom:'Autres pays',ou:[4384,2878],o:{topo:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.it,n:'Sentinel-2',g:'ete',dit:()=>'Satellite Sentinel-2'}}}};
// ---------- Mes pays ----------
// Seuls les pays choisis s'affichent. Les quatre premiers ont un contour précis et leurs propres cartes ; les autres (« eu ») partagent les mêmes fonds et passent dessous
const EUROPE=/*EUROPE*/,NOMS={fr:'France',ch:'Suisse',it:'Italie',es:'Espagne et Andorre',...Object.fromEntries(Object.entries(EUROPE).map(([c,[n]])=>[c,n]))};
let mesPays=['fr','ch','it','es'];try{const o=JSON.parse(store.get('pays')).filter(c=>NOMS[c]);if(o.length)mesPays=o}catch{}
const TRACES=new Map(),traceDe=c=>{if(!EUROPE[c])return SHAPES[c];if(!TRACES.has(c))TRACES.set(c,EUROPE[c][1].map(l=>{const r=[];for(let i=0,x=0,y=0;i<l.length;i+=2)r.push(norm([(x+=l[i])/1000,(y+=l[i+1])/1000]));return r}));return TRACES.get(c)};
const autresPays=()=>mesPays.filter(c=>EUROPE[c]),contourEu=()=>{SHAPES.eu=autresPays().flatMap(traceDe)};contourEu();
const affiches=()=>Object.keys(PAYS).filter(c=>c==='eu'?SHAPES.eu.length:mesPays.includes(c));
// Rectangle autour d'un ou de plusieurs pays
const autour=C=>{const X=[],Y=[];for(const c of C)for(const r of traceDe(c))for(const[x,y]of r){X.push(x);Y.push(y)}const m=(T,f)=>T.reduce((a,b)=>f(a,b));return L.latLngBounds([latOf(m(Y,Math.max)),lngOf(m(X,Math.min))],[latOf(m(Y,Math.min)),lngOf(m(X,Math.max))])};
// ---------- Calculs en arrière-plan ----------
// Deux ou trois fils ; les tuiles voisines vont au même fil, qui garde en mémoire les images sources.
let POOL=null,jobId=0;const pool=()=>{if(POOL)return POOL;if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return POOL=[];
 try{const u=URL.createObjectURL(new Blob([$('calc').textContent],{type:'text/javascript'}));POOL=Array.from({length:(navigator.hardwareConcurrency||4)>=8?3:2},()=>{const w=new Worker(u),J=w.jobs=new Map();
  w.onmessage=({data:d})=>{const j=J.get(d.id);J.delete(d.id);if(!j)d.bmp?.close();else d.err?j.ko(new Error(d.err)):j.ok(d)};w.onerror=()=>{for(const j of J.values())j.ko(new Error('calcul'));J.clear()};return w})}catch{POOL=[]}return POOL};
const calc=(kind,c,o={},signal)=>{const P=pool();if(!P.length)return tuile(kind,c,o,signal);const k=Math.max(0,c.z-12),w=P[((c.x>>k)+(c.y>>k)*2)%P.length],id=++jobId;
 return new Promise((ok,ko)=>{if(signal?.aborted)return ko(new DOMException('','AbortError'));w.jobs.set(id,{ok,ko});w.postMessage({id,kind,c:{z:c.z,x:c.x,y:c.y},o});signal?.addEventListener('abort',()=>{if(!w.jobs.delete(id))return;w.postMessage({stop:id});ko(new DOMException('','AbortError'))},{once:true})})};
const travail=(kind,o)=>{const P=pool();if(!P.length)return hors(o);const w=P[P.length-1],id=++jobId;return new Promise((ok,ko)=>{w.jobs.set(id,{ok:d=>ok(d.out),ko});w.postMessage({id,kind,o})})};
setTimeout(()=>{const f=()=>POOL?.length?POOL[0].postMessage({kind:'menage'}):menage().catch(()=>{});window.requestIdleCallback?requestIdleCallback(f):f()},25000);
const DAYS=new Map();
const neigeO=fresh=>({n:three||devicePixelRatio>1.4?2:1,d3:three,fresh}),dayKey=(c,fresh)=>[fresh,c.z,c.x,c.y].join('/');
const neigeT=(c,signal,fresh)=>{const k=dayKey(c,fresh);return calc('neige',c,neigeO(fresh),signal).then(r=>{if(DAYS.size>900)DAYS.clear();DAYS.set(k,r.day);return r.bmp})};

// Choix de chaque pays. Reprend l'ancien réglage, commun aux trois
const choix={fr:'topo',ch:'topo',it:'topo',es:'topo',eu:'topo'};{let o=null;try{o=JSON.parse(store.get('fonds'))}catch{}if(!o){const k=store.get('fond')==='sat'?'sat':store.get('carte'),v={sat:'sat',neige:store.get('neige')==='recente'?'recente':'neige',relief:'neige',hiver:'clair',otm:'otm'}[k]||'topo';o={fr:v,ch:v,it:v,es:v}}for(const c in PAYS)if(PAYS[c].o[o?.[c]])choix[c]=o[c];for(const c of['es','eu'])if(!PAYS[c].o[o?.[c]]&&PAYS.fr.o[choix.fr].g!=='carte')choix[c]='sat'}
const fondDe=c=>PAYS[c].o[choix[c]],hiverDe=c=>fondDe(c).g==='hiver',unis=()=>{const A=affiches();return hiverDe('fr')&&['fr','ch','it'].every(c=>A.includes(c)&&choix[c]===choix.fr)&&A.every(c=>hiverDe(c)||choix[c]==='sat')}, // même hiver partout : une seule couche, sans découpe entre pays
 touche=c=>affiches().some(p=>cover(SHAPES[p],c)!=='none')
const peint=f=>f.g==='hiver'?(c,g)=>neigeT(c,g,f.fresh):undefined,NEIGE={max:17,credit:'Copernicus Sentinel-2, IGN, swisstopo'};
const topo=c=>`https://${'abc'[(c.x+c.y)%3]}.tile.opentopomap.org/${c.z}/${c.x}/${c.y}.png`;

let bad=0;
const Clipped=L.GridLayer.extend({
 onAdd(m){if(!this.stops){this.stops=new Map();this.on('tileunload',e=>{this.stops.get(e.tile)?.abort();this.stops.delete(e.tile)})}return L.GridLayer.prototype.onAdd.call(this,m)},
 createTile(c,done){const o=this.options,rs=SHAPES[o.shape],how=rs?cover(rs,c):o.shape==='*'&&!touche(c)?'none':'full';
 if(how==='none'){const t=document.createElement('i');setTimeout(()=>done(null,t));return t}
 if(o.paint){const t=document.createElement('canvas'),a=new AbortController();t.width=t.height=1;this.stops.set(t,a);
  Promise.resolve().then(()=>o.paint(c,a.signal)).then(im=>{t.width=t.height=im.width||256;const g=t.getContext('2d');if(how==='edge'){g.scale(t.width/256,t.width/256);clip(g,rs,c);g.setTransform(1,0,0,1,0,0)}g.drawImage(im,0,0);im.close?.();done(null,t)}).catch(e=>{if(!a.signal.aborted)done(new Error('tuile'),t)});return t}
 const img=new Image(),t=how==='full'?img:document.createElement('canvas');img.decoding='async';img.alt='';
 const lent=o.url(c).startsWith('https://data.geopf.fr/')&&setTimeout(()=>{const j=new Image();j.onload=()=>{if(!img.naturalWidth&&!img.secours)img.src=j.src};j.src=o.url(c)+'&essai=2'},1500); // tuile IGN qui traîne : on la redemande
 img.onload=()=>{clearTimeout(lent);if(t!==img){t.width=t.height=256;const g=t.getContext('2d');clip(g,rs,c);g.drawImage(img,0,0,256,256)}if(o.shape==='fr'&&!o.quiet&&!img.secours&&bad){bad=0;say('')}done(null,t)};
 img.onerror=()=>{if(o.quiet||o.shape==='it'||o.shape==='es'||o.shape==='eu'||img.secours){if(t===img)img.removeAttribute('src');return done(new Error('tuile'),t)}
  clearTimeout(lent);img.secours=true;img.src=topo(c); // carte nationale en panne : OpenTopoMap en secours
  if(o.shape==='fr'&&++bad===6)say(navigator.onLine===false?'Pas de réseau : les cartes ne peuvent pas se charger.':'Les cartes IGN ne se chargent pas. Vérifie le réseau, ou la clé IGN dans les réglages.')};
 img.src=o.url(c);return t}});
// Messages temporaires. Balayé du doigt, un message part ; le même (aux chiffres près) ne revient pas avant deux minutes
const TU=new Map(),genre=s=>String(s).replace(/\d+/g,'#');let mt;const say=(s,ms,go)=>{if(s&&!go&&TU.get(genre(s))>Date.now())return;clearTimeout(mt);$('msg').style.cssText='';$('msg').textContent=s;if(go){const b=document.createElement('button');b.type='button';b.textContent=go[0];b.onclick=()=>{say('');go[1]()};$('msg').append(b)}$('msg').hidden=!s;if(ms)mt=setTimeout(()=>say(''),ms)};
{const m=$('msg');let g=null;const fin=e=>{if(!g||e.pointerId!==g.id)return;const{dx,dy,x}=g,t=Date.now()-g.t,v=Math.abs(x?dx:dy)/Math.max(t,1);g=null;if(!m.hidden&&(Math.abs(dx)>70||dy<-40||v>.5&&(Math.abs(dx)>25||dy<-18))&&e.type==='pointerup'){TU.set(genre(m.firstChild?.textContent||''),Date.now()+12e4);m.style.transition='transform .16s ease-in,opacity .16s';m.style.transform=x?`translateX(${dx<0?-110:110}%)`:'translateY(-160%)';m.style.opacity=0;clearTimeout(mt);mt=setTimeout(()=>say(''),170)}else{m.style.transition='transform .16s,opacity .16s';m.style.transform='';m.style.opacity=''}};
 m.addEventListener('pointerdown',e=>{if(e.button||g)return;g={id:e.pointerId,X:e.clientX,Y:e.clientY,dx:0,dy:0,t:Date.now(),x:true,on:false};m.style.transition='none'});
 m.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.X,dy=e.clientY-g.Y;if(!g.on){if(Math.hypot(dx,dy)<8)return;g.on=true;g.x=Math.abs(dx)>=Math.abs(dy);try{m.setPointerCapture(e.pointerId)}catch{}}g.dx=g.x?dx:0;g.dy=g.x?0:Math.min(dy,0);m.style.transform=g.x?`translateX(${dx}px)`:`translateY(${g.dy}px)`;m.style.opacity=Math.max(.35,1-Math.abs(g.x?dx:g.dy*2)/260)});
 for(const t of['pointerup','pointercancel'])m.addEventListener(t,fin)}

