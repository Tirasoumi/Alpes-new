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
const OTM={max:16,credit:MAPS.it.credit,url:c=>topo(c)},EOXS=SAT.it;
// Cartes et photos nationales des autres pays, à partir du zoom PRES10 ; de plus loin, OpenTopoMap et Sentinel-2, plus lisibles et moins de demandes
const PRES10=10,ignEs=(serveur,l)=>c=>`https://www.ign.es/wmts/${serveur}?service=WMTS&request=GetTile&version=1.0.0&Format=image/jpeg&layer=${l}&style=default&tilematrixset=GoogleMapsCompatible&TileMatrix=${c.z}&TileRow=${c.y}&TileCol=${c.x}`,
 arcgis=l=>c=>`https://ags.cuzk.gov.cz/arcgis1/rest/services/${l}/MapServer/tile/${c.z}/${c.y}/${c.x}`,wms=(u,l)=>c=>{const w=40075016.7/2**c.z,m=20037508.343;return`${u}?SERVICE=WMS&VERSION=1.1.1&REQUEST=GetMap&LAYERS=${l}&STYLES=&SRS=EPSG:3857&FORMAT=image/png&TRANSPARENT=TRUE&WIDTH=256&HEIGHT=256&BBOX=${[c.x*w-m,m-(c.y+1)*w,(c.x+1)*w-m,m-c.y*w]}`};
const MTN={n:'IGN Espagne',max:17,credit:'© Instituto Geográfico Nacional de España',url:ignEs('mapa-raster','MTN')},PNOA={n:'Photo IGN Espagne',max:18,credit:'PNOA, © Instituto Geográfico Nacional de España',url:ignEs('pnoa-ma','OI.OrthoimageCoverage')};
const NATIO={
 no:{topo:{n:'Kartverket',max:17,credit:'© Kartverket',url:c=>`https://cache.kartverket.no/v1/service?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=topo&STYLE=default&FORMAT=image/png&tileMatrixSet=webmercator&tileMatrix=${c.z}&tileRow=${c.y}&tileCol=${c.x}`}},
 cz:{topo:{n:'ČÚZK',max:16,credit:'© ČÚZK',url:arcgis('ZTM_WM')},sat:{n:'Photo ČÚZK',max:18,credit:'© ČÚZK',url:arcgis('ORTOFOTO_WM')}},
 is:{topo:{n:'LMI Islande',max:15,credit:'Based on data from National Land Survey of Iceland',url:wms('https://gis.lmi.is/mapcache/web-mercator/','LMI_Kort')}},
 ic:{topo:MTN,sat:PNOA},
 at:{sat:{n:'Photo basemap.at',max:18,credit:'Datenquelle: basemap.at',url:c=>`https://mapsneu.wien.gv.at/basemap/bmaporthofoto30cm/normal/google3857/${c.z}/${c.y}/${c.x}.jpeg`}},
 pl:{sat:{n:'Photo GUGiK',max:18,credit:'© GUGiK, geoportal.gov.pl',url:c=>`https://mapy.geoportal.gov.pl/wss/service/PZGIK/ORTO/WMTS/StandardResolution?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTOFOTOMAPA&STYLE=default&FORMAT=image/jpeg&tileMatrixSet=EPSG:3857&tileMatrix=EPSG:3857:${c.z}&tileRow=${c.y}&tileCol=${c.x}`}},
 nl:{sat:{n:'Photo PDOK',max:18,credit:'Beeldmateriaal.nl, PDOK',url:c=>`https://service.pdok.nl/hwh/luchtfotorgb/wmts/v1_0/Actueel_ortho25/EPSG:3857/${c.z}/${c.x}/${c.y}.jpeg`}},
 lu:{sat:{n:'Photo geoportail.lu',max:18,credit:'© Administration du cadastre et de la topographie, Luxembourg',url:c=>`https://wmts.geoportail.lu/opendata/wmts/ortho_latest/GLOBAL_WEBMERCATOR_4_V3/${c.z}/${c.x}/${c.y}.jpeg`}}};
// Si un serveur ne répond pas : une autre carte prend sa place, puis celle de l'agence allemande de cartographie, qui couvre toute l'Europe
const BKG={max:16,credit:'© BKG, TopPlusOpen (dl-de/by-2-0)',url:c=>`https://sgx.geodatenzentrum.de/wmts_topplus_open/tile/1.0.0/web/default/WEBMERCATOR/${c.z}/${c.y}/${c.x}.png`};
const secoursDe=f=>f.g==='hiver'?[]:f.g==='ete'?f.url===EOXS.url?[]:[EOXS]:f.url===OTM.url?[BKG]:[OTM,BKG];
// Fonds au choix, pays par pays : cartes, satellite d'été, satellite d'hiver. Le nom affiché en bas dépend du zoom.
const HIVERS={neige:{n:'Plein hiver',g:'hiver',fresh:false},recente:{n:'Récent',g:'hiver',fresh:true}};
const PAYS={
 fr:{nom:'France',ou:[4252,2916],o:{topo:{...MAPS.fr,n:'IGN 1/25 000',g:'carte',dit:z=>z>=14?'IGN 1/25 000':z>=13?'IGN 1/100 000':z>=11?'IGN 1/250 000':'IGN, vue d’ensemble'},clair:{max:18,credit:'© IGN',url:wmts(G+'PLANIGNV2','png',0),n:'Plan IGN',g:'carte'},otm:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.fr,n:'Photo IGN',g:'ete',dit:()=>'Photo aérienne IGN'},...HIVERS}},
 ch:{nom:'Suisse',ou:[4271,2914],o:{topo:{...MAPS.ch,n:'swisstopo',g:'carte',dit:z=>z>=14?'swisstopo 1/25 000':'swisstopo, vue d’ensemble'},clair:{max:16,credit:'© swisstopo',url:swiss('ch.swisstopo.pixelkarte-farbe-winter'),n:'Carte d’hiver',g:'carte'},otm:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.ch,n:'Swissimage',g:'ete',dit:()=>'Photo aérienne swisstopo'},...HIVERS}},
 it:{nom:'Italie',ou:[4269,2916],o:{topo:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.it,n:'Sentinel-2',g:'ete',dit:()=>'Satellite Sentinel-2'},...HIVERS}},
 es:{nom:'Espagne et Andorre',ou:[4097,3017],o:{topo:{...MTN,url:c=>(c.z<PRES10?OTM:MTN).url(c),credit:MTN.credit,g:'carte',dit:z=>z<PRES10?'OpenTopoMap':'IGN Espagne'},otm:{...OTM,n:'OpenTopoMap',g:'carte'},
  sat:{...PNOA,url:c=>(c.z<PRES10?EOXS:PNOA).url(c),credit:PNOA.credit,g:'ete',dit:z=>z<PRES10?'Satellite Sentinel-2':'Photo aérienne IGN Espagne'}}},
 eu:{nom:'Autres pays',ou:[4384,2878],o:{topo:{...OTM,n:'Carte du pays',g:'carte',dit:()=>'OpenTopoMap'},otm:{...OTM,n:'OpenTopoMap',g:'carte'},sat:{...SAT.it,n:'Satellite d’été',g:'ete',dit:()=>'Satellite Sentinel-2'}}}};
// ---------- Mes pays ----------
// Seuls les pays choisis s'affichent. Les quatre premiers ont un contour précis et leurs propres cartes ; les autres (« eu ») partagent les mêmes fonds et passent dessous
const AUTRES=/*EUROPE*/,NOMS={fr:'France',ch:'Suisse',it:'Italie',es:'Espagne et Andorre',...AUTRES.noms};
// Rien de gardé au premier lancement : ne pas laisser « null » lever une erreur, le navigateur relit alors tout le script pour l'expliquer (0,3 s)
let mesPays=['fr','ch','it','es'];try{const o=(JSON.parse(store.get('pays'))||[]).filter(c=>NOMS[c]);if(o.length)mesPays=o}catch{}
// Les contours des autres pays viennent de europe.json, lu seulement quand il sert. Ceux des pays choisis sont gardés sur l'appareil pour l'ouverture suivante
let EUROPE={},tousLus=null;try{const o=JSON.parse(store.get('contours'));if(o?.v===AUTRES.v)EUROPE=o.c}catch{}
const TRACES=new Map(),traceDe=c=>{if(!AUTRES.noms[c])return SHAPES[c];if(!EUROPE[c])return[];if(!TRACES.has(c))TRACES.set(c,EUROPE[c][1].map(r=>deplie(r)));return TRACES.get(c)};
const autresPays=()=>mesPays.filter(c=>EUROPE[c]);
// Les cartes nationales s'arrêtent un peu avant la frontière : au-delà, elles sont blanches
const contourEu=()=>{const A=autresPays();store.set('contours',A.length?JSON.stringify({v:AUTRES.v,c:Object.fromEntries(A.map(c=>[c,EUROPE[c]]))}):'');SHAPES.eu=A.flatMap(traceDe);SHAPES.raide=mesPays.filter(c=>c!=='fr'&&c!=='ch').flatMap(traceDe);for(const c of A)if(NATIO[c])SHAPES['eu-'+c]=EUROPE[c][2]?EUROPE[c][2].map(r=>deplie(r)):traceDe(c)};contourEu();
const lireContours=()=>tousLus||=(async()=>{for(const u of['europe.json','https://tirasoumi.github.io/Alpes-new/europe.json'])try{const r=await fetch(u,{signal:AbortSignal.timeout(20000)}),o=r.ok&&await r.json();if(o?.at){EUROPE=o;return}}catch{}throw new Error('contours')})().catch(e=>{tousLus=null;throw e});
// Andorre n'est pas sur les cartes espagnoles
SHAPES.ad=[deplie([1654,42491,4,2,3,-3,14,-4,12,0,23,13,6,27,10,21,12,8,1,2,9,7,7,2,14,0,-15,13,-37,13,9,16,-3,6,-115,9,-8,2,-2,2,-55,26,-9,-4,-5,2,-6,-2,-4,-4,-41,0,0,-5,-7,-5,-2,-4,3,-1,-1,-4,7,-11,-1,-2,-8,-7,-4,0,-8,-4,-15,1,-12,-4,-10,-8,-7,-23,10,-5,-17,-19,-4,-14,4,-5,21,2,15,-9,2,-12,-15,-9,-24,-6,-3,-4,32,-36,2,-13,13,-7,70,-5,18,10,10,10,61,6,33,11,13,28])];
const affiches=()=>Object.keys(PAYS).filter(c=>c==='eu'?SHAPES.eu.length:mesPays.includes(c));
// Rectangle autour d'un ou de plusieurs pays
const autour=C=>{const X=[],Y=[];if(!C.some(c=>traceDe(c).length))return L.latLngBounds(PARTAGE.EUROPE.slice(0,2),PARTAGE.EUROPE.slice(2));for(const c of C)for(const r of traceDe(c))for(const[x,y]of r){X.push(x);Y.push(y)}const m=(T,f)=>T.reduce((a,b)=>f(a,b));return L.latLngBounds([latOf(m(Y,Math.max)),lngOf(m(X,Math.min))],[latOf(m(Y,Math.min)),lngOf(m(X,Math.max))])};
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
const choix={fr:'topo',ch:'topo',it:'topo',es:'topo',eu:'topo'};{let o=null;try{o=JSON.parse(store.get('fonds'))}catch{}if(!o){const k=store.get('fond')==='sat'?'sat':store.get('carte'),v={sat:'sat',neige:store.get('neige')==='recente'?'recente':'neige',relief:'neige',hiver:'clair',otm:'otm'}[k]||'topo';o={fr:v,ch:v,it:v,es:v}}for(const c in PAYS)if(PAYS[c].o[o?.[c]])choix[c]=o[c];for(const c of['es','eu'])if(!PAYS[c].o[o?.[c]]&&PAYS.fr.o[choix.fr].g!=='carte')choix[c]='sat'}
const fondDe=c=>PAYS[c].o[choix[c]],hiverDe=c=>fondDe(c).g==='hiver',unis=()=>{const A=affiches();return hiverDe('fr')&&['fr','ch','it'].every(c=>A.includes(c)&&choix[c]===choix.fr)&&A.every(c=>hiverDe(c)||choix[c]==='sat')}, // même hiver partout : une seule couche, sans découpe entre pays
 touche=c=>affiches().some(p=>cover(SHAPES[p],c)!=='none')
const peint=f=>f.g==='hiver'?(c,g)=>neigeT(c,g,f.fresh):undefined,NEIGE={max:17,credit:'Copernicus Sentinel-2, IGN, swisstopo'};
// Les couches d'un fond, de la première dessinée à la dernière : les pays en commun dessous, puis chaque carte nationale à sa place
const posees=()=>affiches().sort((a,b)=>(b==='eu')-(a==='eu')).flatMap(p=>{const f=fondDe(p),k=choix[p],B=[{...f,shape:p}];
 if(p==='eu')for(const c of autresPays()){const n=NATIO[c]?.[k];if(n)B.push({...n,g:f.g,shape:'eu-'+c,min:PRES10})}
 if(p==='es'&&k!=='otm')B.push({...(k==='sat'?EOXS:OTM),g:f.g,shape:'ad',min:PRES10});return B});
const topo=c=>`https://${'abc'[(c.x+c.y)%3]}.tile.opentopomap.org/${c.z}/${c.x}/${c.y}.png`;

// Un serveur qui échoue six fois de suite est laissé de côté une minute : on passe tout de suite à la carte de secours
const PANNES=new Map(),enPanne=u=>{const p=PANNES.get(u);return p?.n>5&&Date.now()-p.t<6e4},panne=(u,ok)=>{if(ok)PANNES.delete(u);else PANNES.set(u,{n:(PANNES.get(u)?.n||0)+1,t:Date.now()})};
// Les tuiles qui n'ont pas pu se charger sont redemandées au retour du réseau, et de temps en temps tant qu'il en manque (télécabine, fond de vallon)
let bad=0;const CREDITS=new Set(),credit=t=>{if(!CREDITS.has(t)){CREDITS.add(t);map.attributionControl.addAttribution(t)}};
const MANQUE=new Map(),RESEAU='Pas de réseau : les cartes ne peuvent pas se charger.',reprise=()=>{const L=[...MANQUE];MANQUE.clear();for(const[t,f]of L)if(t.isConnected)f()},arrivee=t=>{MANQUE.delete(t);if(bad){bad=0;if($('msg').firstChild?.textContent===RESEAU||$('msg').textContent.startsWith('Les cartes IGN ne se chargent pas'))say('')}};
addEventListener('online',()=>{PANNES.clear();setTimeout(reprise,300)});setInterval(()=>{if(MANQUE.size&&!document.hidden&&navigator.onLine!==false)reprise()},15000);
const rate6=()=>{if(++bad===6)say(navigator.onLine===false?RESEAU:'Les cartes IGN ne se chargent pas. Vérifie le réseau, ou la clé IGN dans les réglages.')};
const Clipped=L.GridLayer.extend({
 onAdd(m){if(!this.stops){this.stops=new Map();this.on('tileunload',e=>{this.stops.get(e.tile)?.abort();this.stops.delete(e.tile)})}return L.GridLayer.prototype.onAdd.call(this,m)},
 createTile(c,done){const o=this.options,rs=SHAPES[o.shape];let how=rs?cover(rs,c):o.shape==='*'&&!touche(c)?'none':'full';if(c.z<(o.min||0)||o.sous?.some(s=>c.z>=(s.min||0)&&cover(SHAPES[s.shape],c)==='full'))how='none'; // rien à demander si une autre carte recouvre tout
 if(how==='none'){const t=document.createElement('i');setTimeout(()=>done(null,t));return t}
 if(o.paint){const t=document.createElement('canvas'),a=new AbortController();t.width=t.height=1;this.stops.set(t,a);
  const peins=()=>Promise.resolve().then(()=>o.paint(c,a.signal)).then(im=>{t.width=t.height=im.width||256;const g=t.getContext('2d');if(how==='edge'){g.scale(t.width/256,t.width/256);clip(g,rs,c);g.setTransform(1,0,0,1,0,0)}g.drawImage(im,0,0);im.close?.();arrivee(t);done(null,t)}).catch(e=>{if(!a.signal.aborted){MANQUE.set(t,peins);done(new Error('tuile'),t)}});peins();return t}
 const img=new Image(),t=how==='full'?img:document.createElement('canvas');img.decoding='async';img.alt='';
 const lent=o.url(c).startsWith('https://data.geopf.fr/')&&setTimeout(()=>{const j=new Image();j.onload=()=>{if(!img.naturalWidth&&!img.secours)img.src=j.src};j.src=o.url(c)+'&essai=2'},1500); // tuile IGN qui traîne : on la redemande
 let fini,suite,muet;const va=()=>{fini=false;suite=[...o.secours||[]];img.secours=false;clearTimeout(muet);if(suite.length&&enPanne(o.url)){img.secours=true;setTimeout(echec)}else{muet=o.quiet?0:setTimeout(attente,12000);img.src=o.url(c)}};
 const rien=()=>{fini=true;if(t===img)img.removeAttribute('src');MANQUE.set(t,va);done(new Error('tuile'),t)};
 const echec=()=>{if(fini)return;clearTimeout(lent);clearTimeout(muet);if(!o.quiet&&!img.secours&&(o.shape==='fr'||navigator.onLine===false))rate6();const s=suite.shift();if(!s)return rien();
  if(!img.secours&&navigator.onLine!==false)panne(o.url);img.secours=true;credit(s.credit); // carte nationale en panne : la suivante prend sa place
  if(c.z<=s.max){muet=setTimeout(attente,12000);img.src=s.url(c)}else assemble([[null,s.url,s.max]],c).then(k=>{if(k.miss)throw 0;k.toBlob(b=>{const u=URL.createObjectURL(b);img.adieu=u;img.src=u})}).catch(echec)};
 const attente=()=>{if(!img.naturalWidth&&t.isConnected)echec()}; // serveur muet
 img.onload=()=>{if(fini)return;fini=true;if(!img.secours)panne(o.url,true);clearTimeout(lent);clearTimeout(muet);if(img.adieu)URL.revokeObjectURL(img.adieu);if(t!==img){t.width=t.height=256;const g=t.getContext('2d');clip(g,rs,c);g.drawImage(img,0,0,256,256)}if(img.secours&&!o.quiet)MANQUE.delete(t);else arrivee(t);done(null,t)};
 img.onerror=echec;va();return t}});
// Messages temporaires. Balayé du doigt, un message part ; le même (aux chiffres près) ne revient pas avant deux minutes
const TU=new Map(),genre=s=>String(s).replace(/\d+/g,'#');let mt;const say=(s,ms,go)=>{if(s&&!go&&TU.get(genre(s))>Date.now())return;clearTimeout(mt);$('msg').style.cssText='';$('msg').textContent=s;if(go){const b=document.createElement('button');b.type='button';b.textContent=go[0];b.onclick=()=>{say('');go[1]()};$('msg').append(b)}$('msg').hidden=!s;if(ms)mt=setTimeout(()=>say(''),ms)};
{const m=$('msg');let g=null;const fin=e=>{if(!g||e.pointerId!==g.id)return;const{dx,dy,x}=g,t=Date.now()-g.t,v=Math.abs(x?dx:dy)/Math.max(t,1);g=null;if(!m.hidden&&(Math.abs(dx)>70||Math.abs(dy)>40||v>.5&&(Math.abs(dx)>25||Math.abs(dy)>18))&&e.type==='pointerup'){TU.set(genre(m.firstChild?.textContent||''),Date.now()+12e4);m.style.transition='transform .16s ease-in,opacity .16s';m.style.transform=x?`translateX(${dx<0?-110:110}%)`:`translateY(${dy<0?-160:160}%)`;m.style.opacity=0;clearTimeout(mt);mt=setTimeout(()=>say(''),170)}else{m.style.transition='transform .16s,opacity .16s';m.style.transform='';m.style.opacity=''}};
 m.addEventListener('pointerdown',e=>{if(e.button||g)return;g={id:e.pointerId,X:e.clientX,Y:e.clientY,dx:0,dy:0,t:Date.now(),x:true,on:false};m.style.transition='none'});
 m.addEventListener('pointermove',e=>{if(!g||e.pointerId!==g.id)return;const dx=e.clientX-g.X,dy=e.clientY-g.Y;if(!g.on){if(Math.hypot(dx,dy)<8)return;g.on=true;g.x=Math.abs(dx)>=Math.abs(dy);try{m.setPointerCapture(e.pointerId)}catch{}}g.dx=g.x?dx:0;g.dy=g.x?0:dy;m.style.transform=g.x?`translateX(${dx}px)`:`translateY(${g.dy}px)`;m.style.opacity=Math.max(.35,1-Math.abs(g.x?dx:g.dy)/260)});
 for(const t of['pointerup','pointercancel'])m.addEventListener(t,fin)}

