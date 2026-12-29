// ---------- Mes points ----------
let pts=[],folders=[],cur=null,held=0,down=false;
// Sans compte : gardé dans ce navigateur (local). Avec un compte : dans Firebase (remote), et le local y est versé.
const okItem={points:p=>p&&p.id&&isFinite(p.lat)&&isFinite(p.lon),routes:p=>p&&p.id&&typeof p.data==='string',folders:p=>p&&p.id&&typeof p.name==='string',prefs:p=>p&&p.id&&Array.isArray(p.acts),seances:p=>p&&p.id&&typeof p.d==='string'&&Array.isArray(p.v)};
const read=k=>{try{const o=JSON.parse(store.get(k));return Array.isArray(o)?o.filter(okItem[k]):[]}catch{return[]}};
const local={points:read('points'),routes:read('routes'),folders:read('folders'),prefs:[],seances:read('seances')},remote={points:[],routes:[],folders:[],prefs:[],seances:[]};let user=null,cloud=null;
const writeLocal=(k,v)=>{try{localStorage.setItem('alpes.'+k,JSON.stringify(v));local[k]=v;return true}catch{say('Impossible d’enregistrer : le stockage de ce navigateur est bloqué ou plein.',7000);return false}};
const merged=k=>{const m=new Map(remote[k].map(p=>[p.id,p]));for(const p of local[k]){const q=m.get(p.id);if(!q||(p.maj||0)>(q.maj||0))m.set(p.id,p)}return[...m.values()]};
const lists=()=>{pts=merged('points').map(p=>({name:'',note:'',alt:null,...p}));routes=merged('routes').map(p=>p.act==='pied'?{...p,act:'rando'}:p);folders=merged('folders').sort((a,b)=>a.name.localeCompare(b.name,'fr'));prefs();pins();shelf();rows();$('aq').hidden=!!user||OFFLINE;$('aq').textContent=`Sans compte : ${local.routes.length} itinéraire${local.routes.length>1?'s':''} sur ${FREE.routes} et ${local.points.length} point${local.points.length>1?'s':''} sur ${FREE.points}, gardés sur cet appareil.`;if(tracing)kind()};
const cloudFail=e=>say(e?.code==='permission-denied'?'Le compte a refusé l’enregistrement. Reconnecte-toi.':'La synchronisation a échoué. Vérifie le réseau.',7000);
// Sans compte : trois itinéraires et neuf points au plus, sur l'appareil. Ce qui existe déjà reste modifiable.
const FREE={routes:3,points:9},OFFLINE=location.protocol==='file:'&&!window.Cloud;
const full=(k,n=1)=>!user&&!OFFLINE&&FREE[k]&&local[k].length+n>FREE[k];
let after=null;
const gate=(k,go,why)=>{after=go||null;$('gtp').textContent=`Sans compte, tu peux garder ${FREE.routes} itinéraires et ${FREE.points} points sur cet appareil. ${why||`Tu as atteint la limite de ${k==='routes'?'3 itinéraires':'9 points'}.`}`;$('gte').hidden=true;$('gto').disabled=false;say('');$('gt').hidden=false;$('gt').scrollTop=0;$('gto').focus({preventScroll:true});return false};
$('gtl').onclick=()=>{after=null;$('gt').hidden=true};
$('gto').onclick=()=>{const no=t=>{$('gte').textContent=t;$('gte').hidden=!t;$('gto').disabled=false};if(!cloud)return no('Connexion impossible pour l’instant. Vérifie le réseau, puis réessaie.');no('');$('gto').disabled=true;cloud.login().then(()=>$('gto').disabled=false,e=>no(authText(e)))};
const saveItem=(k,p)=>{if(full(k)&&!local[k].some(x=>x.id===p.id))return gate(k);if((k==='routes'?!p.gps:k==='points')&&!(user?remote:local)[k].some(x=>x.id===p.id))MESURE.plus(k==='routes'?'iti':'pts');if(!user)return writeLocal(k,[...local[k].filter(x=>x.id!==p.id),p])&&(lists(),true);
 if(JSON.stringify(p).length>900000){say('Itinéraire trop long pour être enregistré.',12000,k==='routes'&&['Exporter',()=>gpx(p.name,[],tk(p),1)]);return false}
 remote[k]=[...remote[k].filter(x=>x.id!==p.id),p];cloud.put(k,p).catch(cloudFail);lists();return true};
const dropItem=(k,id)=>{if(local[k].some(x=>x.id===id)&&!writeLocal(k,local[k].filter(x=>x.id!==id)))return false;
 if(user){remote[k]=remote[k].filter(x=>x.id!==id);cloud.del(k,id).catch(cloudFail)}lists();return true};
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const where=()=>user?'dans ton compte':'sur cet appareil';
const gPins=L.layerGroup().addTo(map);
// Dossiers de points. Le choix de ce qui est affiché reste propre à l'appareil.
// Couleurs claires bordées de sombre : ce qui est à l'utilisateur ne se confond jamais avec une piste (foncée, bordée de blanc).
// Les clés sont celles des dossiers déjà enregistrés, elles ne changent pas
const TINTS={noir:'#00b5ea',rouge:'#ff7db8',bleu:'#93a8ff',vert:'#4fe0b0',orange:'#ffc233',violet:'#dc9dff'},TINOM={noir:'Cyan',rouge:'Rose',bleu:'Lavande',vert:'Menthe',orange:'Jaune',violet:'Lilas'};
let masked=new Set();try{const o=JSON.parse(store.get('masques'));if(Array.isArray(o))masked=new Set(o)}catch{}
// Une sortie enregistrée au GPS ne se montre que si on l'a demandé : la liste dit lesquelles, à l'inverse des masques
let montrees=new Set();try{const o=JSON.parse(store.get('montrees'));if(Array.isArray(o))montrees=new Set(o)}catch{}
const mask=(id,off)=>{const p=id&&routes.find(x=>x.id===id);if(p&&gpsDe(p)){off?montrees.delete(id):montrees.add(id);return void store.set('montrees',JSON.stringify([...montrees]))}off?masked.add(id):masked.delete(id);store.set('masques',JSON.stringify([...masked]))};
// Un itinéraire se cache seul, ou avec son dossier
const cache=p=>masked.has(keyOf(p))||(gpsDe(p)?!montrees.has(p.id):masked.has(p.id));
const folderOf=p=>folders.find(f=>f.id===p.dossier);
const keyOf=p=>folderOf(p)?.id||'';
const tint=f=>TINTS[f?.color]||TINTS.noir;
const PIN=c=>`<svg viewBox="0 0 32 40"><path d="M16 39C10 29 3 23 3 15a13 13 0 0 1 26 0c0 8-7 14-13 24z" fill="${c}" stroke="var(--bord)" stroke-width="2"/><circle cx="16" cy="15" r="5" fill="var(--bord)"/></svg>`;
// Itinéraires enregistrés : tous ceux des dossiers cochés, à la couleur du dossier
const gSaved=L.layerGroup().addTo(map),lines=new Map();
const lineOf=p=>{const k=p.id+'|'+p.maj;if(!lines.has(k)){let o=[];try{for(const v of JSON.parse(p.data).segs)for(const q of v.pts){const l=o[o.length-1];if(!l||l[0]!==q[0]||l[1]!==q[1])o.push(q)}}catch{o=[]}lines.set(k,o)}return lines.get(k)};
const stats=p=>{const g=p.act==='piste'&&gpsDe(p);return`${g?`${nk.format((g.ds||g.d)/1000)} km · ${nf.format(ENR.skie(g))} m de descente`:`${nk.format(p.km||0)} km${p.up!=null?` · D+ ${nf.format(p.up)} m`:''}`}${p.act==='piste'||ACTS[p.act]?' · '+nomAct(p.act):''}`};
let look=null; // itinéraire dont la fiche est ouverte
// L'itinéraire ouvert passe au-dessus des autres : ses couleurs restent visibles sur un tronçon commun
const dessus=l=>[...l].sort((a,b)=>(a.id===look?.id)-(b.id===look?.id));
const trails=()=>{mirror();map.getPane('saved').style.opacity=tracing?.45:1;gSaved.clearLayers();for(const p of dessus(look?.known?[...routes,look]:routes)){if(cache(p)&&p.id!==look?.id||p.id===rid&&wps.length)continue;const l=lineOf(p).map(q=>[q[0],q[1]]);if(l.length<2)continue;
  const c=p.known?KN[p.known.k]:tint(folderOf(p)),sel=p.id===look?.id,f=look&&!sel?.5:1,K=sel&&PENTE.morceaux(lineOf(p),p.act),w=K?7:sel?6:4,o={pane:'saved',interactive:false};L.polyline(l,{...o,color:p.known||K?'#fff':teint('--bord'),weight:w+(K?5:3),opacity:K?1:.9*f}).addTo(gSaved);if(!K)L.polyline(l,{...o,color:c,weight:w,opacity:f}).addTo(gSaved);if(K)K.forEach(([k,s])=>L.polyline(s,{...o,color:k,weight:w}).addTo(gSaved));
  const t=document.createElement('span');t.textContent=p.name;t.style.borderColor=c;if(sel){t.className='sel';for(const[q,x]of[[l[0],'#fff'],[l[l.length-1],c]])L.circleMarker(q,{pane:'saved',interactive:false,radius:7,color:teint('--bord'),weight:3,fillColor:x,fillOpacity:1}).addTo(gSaved)}else if(look)t.className='pale';
  L.polyline(l,{pane:'saved',weight:26,opacity:0}).addTo(gSaved).on('click',e=>{if(tracing)return;L.DomEvent.stopPropagation(e);if(Date.now()-held<600||!cur&&REF.clic(e,10))return;sheet(p,false,true)});
  L.marker(l[l.length>>1],{interactive:false,zIndexOffset:sel?900:0,keyboard:false,icon:L.divIcon({className:'rn',html:t,iconSize:null,iconAnchor:[0,-6]})}).addTo(gSaved)}};
const pins=()=>{trails();gPins.clearLayers();const show=pts.filter(p=>!masked.has(keyOf(p))||p.id===cur?.id);if(cur&&!pts.some(p=>p.id===cur.id))show.push(cur);
 for(const p of show){const m=L.marker([p.lat,p.lon],{keyboard:false,zIndexOffset:-200,icon:L.divIcon({className:'pt',html:PIN(tint(folderOf(p))),iconSize:[40,40],iconAnchor:[20,39]})}).addTo(gPins);
  if(p.name){const t=document.createElement('span');t.textContent=p.name;m.getElement().append(t)}
  m.on('click',()=>{if(tracing)map.fire('click',{latlng:m.getLatLng()});else card(p)})}};
const newFolder=name=>{name=name.trim().slice(0,40);if(!name)return null;const old=folders.find(f=>flat(f.name)===flat(name));if(old)return old;
 const used=folders.map(f=>f.color),f={id:uid(),name,color:Object.keys(TINTS).slice(1).find(c=>!used.includes(c))||'bleu',maj:Date.now()};return saveItem('folders',f)?f:null};
// Petit constructeur d'éléments : le texte n'est jamais interprété comme du HTML
const el=(t,o={},...c)=>{const e=document.createElement(t);for(const[k,v]of Object.entries(o))k.startsWith('on')||k in e?e[k]=v:e.setAttribute(k,v);e.append(...c);return e};
// Plein hiver ou image récente, et date de l'image affichée au centre
let dn=0;const dater=async()=>{const ici=paysDe(),on=(ici?hiverDe(ici):unis())&&neigeIci(),me=++dn,fresh=on&&fondDe(ici||'fr').fresh;$('nd').hidden=!on;if(!on)return;$('n1').setAttribute('aria-pressed',!fresh);$('n2').setAttribute('aria-pressed',fresh);if(map.getZoom()<9)return;
 const p=map.getCenter(),z=Math.min(17,Math.round(map.getZoom())),[u,v]=norm([p.lng,p.lat]);const c={z,x:Math.floor(u*2**z),y:Math.floor(v*2**z)},k=dayKey(c,fresh);let t='Sentinel-2',d=DAYS.get(k);if(d===undefined)$('info').textContent='Chargement de la neige…';if(d===undefined)try{for(let i=0;i<12&&DAYS.get(k)===undefined&&!three;i++){await new Promise(r=>setTimeout(r,250));if(me!==dn)return}if(DAYS.get(k)===undefined)(await neigeT(c,undefined,fresh)).close?.();d=DAYS.get(k)}catch{}t=d?'Image '+d.split('-').reverse().join('/'):d===''?'Image d’hiver indisponible':t;
 if(me===dn)$('info').textContent=t};
for(const[i,f]of[['n1',false],['n2',true]])$(i).onclick=()=>{const k=f?'recente':'neige';if(!Object.keys(PAYS).some(c=>hiverDe(c)&&choix[c]!==k))return;for(const c in PAYS)if(hiverDe(c))choix[c]=k;fond('date');say(f?'Vraie image satellite, la plus dégagée de ces dernières semaines.':'Vraie image satellite, prise entre février et avril. Ce n’est pas l’enneigement du jour.',5000)};
// Heures d'une sortie enregistrée, un point après l'autre : Strava et d'autres les demandent. Un tracé modifié depuis n'en a plus
const heures=p=>{try{const t0=gpsDe(p)?.t0,h=t0&&JSON.parse(p.data).h;return h?.length===lineOf(p).length?h.map(s=>t0+s*1000):null}catch{return null}};
// Toutes les parties d'un itinéraire, avec sa source : un dossier exporté sert de copie de secours
const tk=p=>[lineOf(p),...suites(p)].filter(l=>l.length>1).map((pts,i,A)=>({name:p.name+(A.length>1?`, partie ${i+1}`:''),act:p.act,src:sourceDe(p,troue(p)),pts,h:i?null:heures(p)}));
// Petite photo aérienne avec le tracé, faite des mêmes images que la carte
const vignette=(p,W,H,marge=10)=>{const b=el('span',{className:'vgn','aria-hidden':'true'}),l=lineOf(p);b.style.width=typeof W==='number'?W+'px':'100%';b.style.height=H+'px';const w=typeof W==='number'?W:Math.min(innerWidth,560);if(l.length<2)return b;const N=l.map(q=>norm([q[1],q[0]])),X=N.map(q=>q[0]),Y=N.map(q=>q[1]);let x0=1,x1=0,y0=1,y1=0;for(let i=0;i<X.length;i++){x0=Math.min(x0,X[i]);x1=Math.max(x1,X[i]);y0=Math.min(y0,Y[i]);y1=Math.max(y1,Y[i])}const cx=(x0+x1)/2,cy=(y0+y1)/2,c=Object.keys(PAYS).find(k=>inside(SHAPES[k],cx,cy))||'it',S=PAYS[c].o.sat,z=Math.max(7,Math.min(S.max,15,Math.floor(Math.log2(Math.min((w-2*marge)/Math.max(x1-x0,1e-7),(H-2*marge)/Math.max(y1-y0,1e-7))/256)))),n=256*2**z,ox=cx*n-w/2,oy=cy*n-H/2;
 for(let x=Math.floor(ox/256);x*256<ox+w;x++)for(let y=Math.floor(oy/256);y*256<oy+H;y++){const i=el('img',{alt:'',loading:'lazy',decoding:'async'});i.style.left=x*256-ox+'px';i.style.top=y*256-oy+'px';i.onerror=()=>i.remove();i.src=S.url({z,x,y});b.append(i)}
 const s=Math.ceil(N.length/200),d='M'+N.filter((_,i)=>i%s===0||i===N.length-1).map(q=>(q[0]*n-ox).toFixed(1)+' '+(q[1]*n-oy).toFixed(1)).join('L'),t=el('span');t.innerHTML=`<svg width="${w}" height="${H}" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="${d}" stroke="var(--bord)" stroke-width="5"/><path d="${d}" stroke-width="3"/></svg>`;t.firstChild.lastChild.setAttribute('stroke',tint(folderOf(p)));b.append(t.firstChild);return b};
let filtre=null;
let tab='d',openF=null; // dossier ouvert dans le panneau : null = la liste, '' = « Sans dossier »
const shelf=()=>{const B=$('fo'),act=document.activeElement;if(B.contains(act)&&act.type==='text')return; // ne coupe pas une saisie
 const top=$('prof').scrollTop,inF=id=>pts.filter(p=>keyOf(p)===id),inR=id=>routes.filter(p=>keyOf(p)===id).sort((a,b)=>a.name.localeCompare(b.name,'fr'));if(openF&&!folders.some(f=>f.id===openF))openF=null;
 const dot=f=>{const d=el('span',{className:'dot'});d.style.background=tint(f||undefined);return d};
 const head=[el('div',{className:'seg tabs',role:'group','aria-label':'Contenu'},...[['d','Dossiers'],['i',`Itinéraires (${routes.length})`],['p',`Points (${pts.length})`]].map(([k,n])=>el('button',{type:'button','aria-pressed':String(tab===k),onclick:()=>{tab=k;$('prof').scrollTop=0;shelf()}},n)))];
 const row=(p,sub,go)=>el('li',{},dot(folderOf(p)),el('button',{type:'button',className:'pt1',onclick:go},p.name||'Sans nom',el('small',{},sub+' · '+(folderOf(p)?.name||'Sans dossier'))));
 if(openF===null&&tab==='i'){const L=[...routes].sort((a,b)=>(b.maj||0)-(a.maj||0));
  if(filtre!==null&&!L.some(p=>keyOf(p)===filtre))filtre=null;const F=[...new Set(L.map(keyOf))],V=L.filter(p=>filtre===null||keyOf(p)===filtre);
  B.replaceChildren(...head,...(F.length>1?[el('div',{className:'fil',role:'group','aria-label':'Dossier'},...[[null,'Tous'],...F.map(k=>[k,folders.find(f=>f.id===k)?.name||'Sans dossier'])].map(([k,n])=>el('button',{type:'button','aria-pressed':String(filtre===k),onclick:()=>{filtre=k;shelf()}},n)))]:[]),L.length?el('ul',{className:'cts'},...V.map(p=>{const v=!cache(p),o=el('button',{type:'button',className:'oe','aria-label':(v?'Cacher de la carte : ':'Montrer sur la carte : ')+p.name,'aria-pressed':String(v),onclick:()=>{if(v)mask(p.id,true);else{if(masked.has(keyOf(p))){for(const q of routes)if(q.id!==p.id&&keyOf(q)===keyOf(p))mask(q.id,true);mask(keyOf(p),false)}mask(p.id,false)}pins();shelf()}});o.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z${v?'':'M4 4l16 16'}"/></svg>`;
   return el('li',{},vignette(p,104,104),el('button',{type:'button',className:'pt1',onclick:()=>sheet(p,false,true)},p.name||'Sans nom',el('small',{},stats(p)),el('small',{className:'ds'},dot(folderOf(p)),folderOf(p)?.name||'Sans dossier')),o)})):el('p',{},'Aucun itinéraire enregistré. Crée le premier avec le bouton « Tracer ».'))}
 else if(openF===null&&tab==='p'){const L=[...pts].sort((a,b)=>a.name.localeCompare(b.name,'fr'));
  B.replaceChildren(...head,L.length?el('ul',{},...L.map(p=>row(p,p.alt!=null?nf.format(p.alt)+' m':'Altitude inconnue',()=>{map.setView([p.lat,p.lon],Math.max(15,map.getZoom()));card(p)}))):el('p',{},'Aucun point enregistré. Maintiens le doigt sur la carte pour en créer un.'))}
 else if(openF===null){const rows=[...folders];if(inF('').length||inR('').length||!folders.length)rows.push({id:'',name:'Sans dossier'});
  const all=off=>{if(!off)routes.forEach(p=>mask(p.id,false));for(const f of[...folders,{id:''}])mask(f.id,off);pins();shelf()};
  const inp=el('input',{type:'text',placeholder:'Nouveau dossier','aria-label':'Nom du nouveau dossier',maxLength:40,autocomplete:'off'});
  B.replaceChildren(...head,
   el('ul',{},...rows.map(f=>el('li',{},el('label',{className:'f'},el('input',{type:'checkbox',checked:!masked.has(f.id)&&!(inR(f.id).length&&!inF(f.id).length&&inR(f.id).every(p=>gpsDe(p)&&cache(p))),onchange:e=>{mask(f.id,!e.target.checked);for(const p of inR(f.id))if(gpsDe(p))mask(p.id,!e.target.checked);pins()}}),dot(f),el('span',{className:'nm'},f.name),el('span',{className:'ct'},String(inF(f.id).length+inR(f.id).length))),
     el('button',{type:'button','aria-label':'Ouvrir '+f.name,onclick:()=>{openF=f.id;$('prof').scrollTop=0;shelf()}},'›')))),
   el('div',{className:'row'},el('button',{type:'button',style:'flex:1',onclick:()=>all(false)},'Tout afficher'),el('button',{type:'button',style:'flex:1',onclick:()=>all(true)},'Tout masquer')),
   el('form',{className:'row',style:'margin-top:8px',onsubmit:e=>{e.preventDefault();const v=inp.value;inp.value='';inp.blur();const n=folders.length,f=newFolder(v);if(f){if(folders.length===n)say('Ce dossier existe déjà.',3000);shelf()}}},inp,el('button',{className:'go'},'Créer')),
   ...(pts.length||routes.length?[el('button',{type:'button',className:'wide',onclick:()=>gpx('Mes sauvegardes GROSSECARTE',pts,routes.flatMap(tk),0,routes.length)},'Tout exporter (GPX)')]:[el('p',{},'Maintiens le doigt sur la carte pour créer un point.')]))}
 else{const f=folders.find(x=>x.id===openF),list=inF(openF).sort((a,b)=>a.name.localeCompare(b.name,'fr')),ways=inR(openF),some=list.length+ways.length,name=f?f.name:'Sans dossier';
  const edit=o=>saveItem('folders',{...f,...o,maj:Date.now()});let sure=0;
  const inp=f&&el('input',{type:'text',value:f.name,'aria-label':'Nom du dossier',maxLength:40,autocomplete:'off',onkeydown:e=>{if(e.key==='Enter')inp.blur()},onblur:()=>{const v=inp.value.trim();if(!v||v===f.name){inp.value=f.name;return}
    if(folders.some(x=>x.id!==f.id&&flat(x.name)===flat(v))){inp.value=f.name;say('Un autre dossier porte déjà ce nom.',4000);return}setTimeout(()=>edit({name:v}))}});
  B.replaceChildren(el('div',{className:'row'},el('button',{type:'button','aria-label':'Retour aux dossiers',onclick:()=>{openF=null;shelf()}},'‹'),f?inp:el('h2',{},name)),
   ...(f?[el('div',{className:'sw',role:'group','aria-label':'Couleur'},...Object.entries(TINTS).map(([k,c])=>{const i=el('i');i.style.background=c;return el('button',{type:'button','aria-label':TINOM[k],'aria-pressed':String(tint(f)===c),onclick:()=>edit({color:k})},i)}))]:[]),
   el('button',{type:'button',className:'wide go',onclick:()=>{for(const x of[...folders,{id:''}])mask(x.id,x.id!==openF);ways.forEach(p=>mask(p.id,false));pins();
     if(some)map.fitBounds(L.latLngBounds([...list.map(p=>[p.lat,p.lon]),...ways.flatMap(p=>lineOf(p).map(q=>[q[0],q[1]]))]),{padding:[60,60],maxZoom:14});partirVers();panel('');say(`Seul « ${name} » est affiché.`,3000)}},'Afficher uniquement ce dossier'),
   some?el('ul',{},...ways.map(p=>el('li',{},el('button',{type:'button',className:'pt1',onclick:()=>{mask(openF,false);sheet(p,false,true)}},p.name,el('small',{},stats(p))))),...list.map(p=>el('li',{},el('button',{type:'button',className:'pt1',onclick:()=>{mask(openF,false);map.setView([p.lat,p.lon],Math.max(15,map.getZoom()));card(p)}},p.name+(p.alt!=null?` · ${nf.format(p.alt)} m`:''))))):el('p',{},'Dossier vide. Choisis-le en enregistrant un itinéraire ou un point.'),
   ...(some?[el('button',{type:'button',className:'wide',onclick:()=>gpx(name,list,ways.flatMap(tk),0,ways.length)},'Exporter ce dossier (GPX)')]:[]),
   ...(f?[el('button',{type:'button',className:'wide warn',onclick:e=>{if(Date.now()-sure>4000){sure=Date.now();const b=e.target;b.textContent='Confirmer ? Le contenu est conservé';armer(()=>{sure=0;b.textContent='Supprimer le dossier'},4000);return}ARME?.();
     openF=null;if(some&&!masked.has(f.id))mask('',false);mask(f.id,false);dropItem('folders',f.id);if(some)say('Dossier supprimé. Son contenu est dans « Sans dossier ».',4000)}},'Supprimer le dossier')]:[]))}
 $('prof').scrollTop=top};
$('fb').onclick=()=>{say('');openF=null;card(null);sheet(null,true);panel('fo');rub(null);shelf()};
// Rubriques du profil. null : le menu
