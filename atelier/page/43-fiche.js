// ---------- Fiche d'un itinéraire : points de passage, revêtement et types de voies, photos autour du tracé ----------
// Tout vient des tuiles OpenFreeMap (OpenStreetMap), déjà lues pour nommer les lieux, et de Wikimedia Commons pour les photos.
// Les lieux et les chemins trouvés restent sur l'appareil : rouvrir une fiche ne redemande rien
const FT=(()=>{let o='d',P=null,T=null,X={},n=0;
 const VOIE={r:['Route','#48616b'],p:['Rue ou petite route','#6f8f9e'],c:['Chemin carrossable','#8a5a2b'],s:['Sentier','#c27a12'],t:['Chemin piéton','#a08c4a'],k:['Piste cyclable','#2b8f89'],h:['Hors des chemins connus','#a83279']},SOL={d:['Revêtu','#48616b'],n:['Non revêtu','#c27a12'],x:['Non précisé','#8b9ba3']};
 const genreVoie=t=>/^(motorway|trunk|primary|secondary|tertiary)$/.test(t.class)?'r':/^(minor|service|busway|raceway)$/.test(t.class)?'p':t.class==='track'?'c':t.class!=='path'?'':t.subclass==='cycleway'?'k':/^(footway|pedestrian|steps|corridor|platform)$/.test(t.subclass)?'t':'s';
 const PRES=25,LIBRE=44,TROP=220,metres=m=>m<950?`${nf.format(Math.max(10,Math.round(m/10)*10))} m`:`${nk.format(m/1000)} km`;
 // ----- Gardé sur l'appareil : les quinze dernières fiches lues -----
 const cle=(p,t)=>[p.known?p.known.id:p.id+'/'+p.maj,t.length,p.km,t[0]?.join()].join('|'),garde=()=>{try{const v=JSON.parse(store.get('fiches'));return v&&typeof v==='object'?v:{}}catch{return{}}};
 const noter=(k,v)=>{const G=garde(),x={...G[k],...v};delete G[k];store.set('fiches',JSON.stringify(Object.fromEntries([...Object.entries(G).slice(-14),[k,x]])))};
 // ----- Points de passage -----
 const passages=async(p,t)=>{const O=await lieux(t,p.km||long(t)/1000),z=t.length-1;if(O.rate)throw new Error('tuiles');const boucle=dist(t[0],t[z])<200,nom=(f,d)=>f&&!f.loin?f.n:d;
  const L=O.par.filter(f=>f.i>0&&f.i<z).map(f=>[f.i,f.n,f.g,f.e]),h=O.haut&&t.indexOf(O.haut.q);
  if(h>0&&h<z&&O.haut.z>Math.max(t[0][2],t[z][2])+30&&!L.some(l=>Math.abs(l[0]-h)<6||O.haut.f&&flat(l[1])===flat(O.haut.f.n)))L.push([h,O.haut.f?.n||'Point haut',O.haut.f?.g||'haut',O.haut.f?.e||0]);
  // Lieux à voir copiés par le robot (55-lieux.js) : les plus connus seulement
  const V=typeof LIEUX==='undefined'?[]:await LIEUX.autour(t,150).catch(()=>[]);for(const v of V.filter(v=>v.r>1&&!v.nu).sort((a,b)=>b.r-a.r||a.d-b.d).slice(0,8))if(v.k>0&&v.k<z&&!L.some(l=>flat(l[1])===flat(v.n)))L.push([v.k,v.n,'voir',0,v.icone]);
  // « Nant Borrant » à côté de « Refuge de Nant Borrant » : une seule ligne, celle du refuge
  const R=L.filter(l=>l[2]==='refuge'),X=L.filter(l=>l[2]==='refuge'||!R.some(q=>dist(t[q[0]],t[l[0]])<200&&(' '+flat(q[1])+' ').includes(' '+flat(l[1])+' ')));
  return[[0,nom(O.dep,'Départ'),'dep',0],...X.sort((a,b)=>a[0]-b[0]),[z,boucle?'Retour au départ':nom(O.arr,'Arrivée'),'arr',0]]};
 // ----- Sur quoi on marche ou roule : le chemin de la carte le plus proche de chaque bout du tracé, à 25 m au plus et dans le même sens -----
 const Z=14,NZ=2**Z,plan=q=>norm([q[1],q[0]]).map(v=>v*NZ);
 const cases=t=>{const C=new Map();for(const q of dense(t,30)){const[u,v]=plan(q);for(const x of new Set([Math.floor(u-.02),Math.floor(u+.02)]))for(const y of new Set([Math.floor(v-.02),Math.floor(v+.02)]))C.set(x+'/'+y,[Z,x,y])}return[...C.values()]};
 const chemins=async t=>{const K=[],M=40075016.7*Math.cos(t[0][0]*rad)/NZ,g=40/M,E=[],G=new Map(),c=v=>Math.floor(v/g),W=t.map(plan);
  for(let i=1;i<W.length;i++){const a=W[i-1],b=W[i],d=dist(t[i-1],t[i]),k=Math.max(1,Math.ceil(d/20));for(let j=0;j<k;j++){const f=(j+.5)/k,x=a[0]+(b[0]-a[0])*f,y=a[1]+(b[1]-a[1])*f,l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;E.push({i,d:d/k,x,y,u:(b[0]-a[0])/l,w:(b[1]-a[1])/l});for(let p=-1;p<2;p++)for(let q=-1;q<2;q++){const z=(c(x)+p)+'/'+(c(y)+q);G.has(z)||G.set(z,[])}}}
  // Quatre tuiles à la fois : ce serveur est gratuit et partagé
  const C=cases(t);let manque=0;for(let i=0;i<C.length;i+=4)for(const[j,L]of(await Promise.all(C.slice(i,i+4).map(q=>tuileT(...q).then(d=>lire(d,genreVoie)).catch(()=>{manque++;return[]})))).entries()){const[,X0,Y0]=C[i+j];
   for(const v of L)for(let k=1;k<v.l.length;k++){const a=[v.l[k-1][0]+X0,v.l[k-1][1]+Y0],b=[v.l[k][0]+X0,v.l[k][1]+Y0],m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/g*2)||1,s={a,b,v:v.v,s:v.s==='paved'?'d':v.s==='unpaved'?'n':'x'};let der='';
    for(let e=0;e<=m;e++){const z=c(a[0]+(b[0]-a[0])*e/m)+'/'+c(a[1]+(b[1]-a[1])*e/m);if(z!==der)G.get(z)?.push(s);der=z}}}
  if(manque)throw new Error('tuiles');
  let av='';for(const q of E){let best=1e9,r=null;for(let p=-1;p<2;p++)for(let k=-1;k<2;k++)for(const s of G.get((c(q.x)+p)+'/'+(c(q.y)+k))||[]){const x=s.b[0]-s.a[0],y=s.b[1]-s.a[1],l=Math.hypot(x,y);if(!l)continue;const f=Math.max(0,Math.min(1,((q.x-s.a[0])*x+(q.y-s.a[1])*y)/l/l)),d=Math.hypot(s.a[0]+f*x-q.x,s.a[1]+f*y-q.y)*M;if(d>PRES)continue;const v=d+12*(1-Math.abs(x*q.u+y*q.w)/l)+(s.v+s.s===av?0:4);if(v<best){best=v;r=s}}
   q.c=r?r.v+r.s:'hx';av=q.c;const l=K[K.length-1];if(l&&l.c===q.c){l.d+=q.d;l.e.push(q)}else K.push({c:q.c,d:q.d,e:[q]})}
  // Un bref écart au croisement d'un autre chemin n'en est pas un
  K.forEach((k,j)=>{if(j&&j<K.length-1&&k.d<45&&K[j-1].c===K[j+1].c)for(const q of k.e)q.c=K[j-1].c});
  const v={},s={},S=Array(t.length);for(const q of E){v[q.c[0]]=(v[q.c[0]]||0)+q.d;s[q.c[1]]=(s[q.c[1]]||0)+q.d;const o=S[q.i]||={};o[q.c]=(o[q.c]||0)+q.d}for(let i=1;i<S.length;i++)S[i]=S[i]&&Object.entries(S[i]).reduce((a,b)=>b[1]>a[1]?b:a)[0]
  // Un trait par bout du tracé, resserré : « sn12 » = douze bouts de sentier non revêtu
  let R='';for(let i=1;i<S.length;){let j=i;while(j<S.length&&S[j]===S[i])j++;R+=(S[i]||'hx')+(j-i);i=j}for(const q of[v,s])for(const k in q)q[k]=Math.round(q[k]);return{v,s,R}};
 // ----- Couleur du tracé et du profil, à la place de la pente -----
 const colorer=w=>{const t=P&&lineOf(P);if(!w||!X.sol||T?.w===w)T=null;else{const C=[];for(const[,c,k]of X.sol.R.matchAll(/([a-z]{2})(\d+)/g))for(let i=0;i<+k;i++)C.push((w==='v'?VOIE[c[0]]:SOL[c[1]])[1]);C.unshift(C[0]);T={w,t,C}}
  const i=PR?.i;profile(P);if(i>=0)scrub(i);trails();sols();if(T)TIV.va('mi')};
 // Ce que veulent dire ces couleurs, au-dessus du profil : la carte se lit sans dérouler la fiche
 const legende=()=>{const z=$('ftl'),N=T?.w==='v'?VOIE:SOL;z.hidden=!T;$('ptq').hidden=!!T||$('pr').hidden;z.replaceChildren(...(T?[el('div',{},...ordre(N,X.sol[T.w]).map(([k])=>{const i=el('i');i.style.background=N[k][1];return el('span',{},i,N[k][0])})),el('button',{type:'button','aria-label':'Retirer ces couleurs',onclick:()=>colorer(T.w)},'Retirer')]:[]))};
 const ordre=(N,D)=>Object.entries(D).filter(([k,d])=>N[k]&&d>0).sort((a,b)=>b[1]-a[1]);
 const barre=(titre,w,N,D)=>{const L=ordre(N,D),S=L.reduce((n,l)=>n+l[1],0)||1,b=el('button',{type:'button',className:'fvo','aria-pressed':String(T?.w===w),'aria-label':`${T?.w===w?'Sur la carte':'Voir sur la carte'} : ${titre}`,onclick:()=>colorer(w)},T?.w===w?'Sur la carte':'Voir sur la carte'),pas=(k,e)=>{e.style.background=N[k][1];return e},pc=d=>d/S<.01?'< 1 %':Math.round(d/S*100)+' %';
  return el('section',{},el('header',{},el('h3',{},titre),b),el('div',{className:'fba','aria-hidden':'true'},...L.map(([k,d])=>{const i=pas(k,el('i'));i.style.flexGrow=d;return i})),el('ul',{},...L.map(([k,d])=>el('li',{},pas(k,el('i')),el('span',{},N[k][0]),el('b',{},pc(d)),el('small',{},metres(d))))))};
 const sols=()=>{legende();const z=$('fsol'),s=X.sol,dit=(t,b)=>z.replaceChildren(el('section',{},el('h3',{},'Revêtement et types de voies'),el('p',{},t),...(b?[el('button',{type:'button',className:'fbt',onclick:()=>{X.oui=true;lireSol()}},b)]:[])));z.hidden=!X.voulu;if(!X.voulu)return;
  if(s){const B=[barre('Revêtement','s',SOL,s.s),barre('Types de voies','v',VOIE,s.v)],flou=(s.s.x||0)>Object.values(s.s).reduce((a,b)=>a+b,0)/2;/* sol surtout inconnu, souvent en montagne : les types de voies d'abord */if(flou)B.reverse();return z.replaceChildren(...B,el('small',{},'D’après le chemin le plus proche dans OpenStreetMap. «\u00a0Non précisé\u00a0» : la carte ne le dit pas.'))}
  X.etat==='trop'?dit('Itinéraire trop long pour le lire en détail.'):X.etat==='long'?dit('Itinéraire long : la lecture demande un bon réseau.','Lire le revêtement'):X.etat==='panne'?dit('Les chemins n’ont pas pu être lus.','Réessayer'):dit('Lecture des chemins…')};
 const lireSol=async()=>{const p=P,t=lineOf(p),me=n,c=cases(t).length;X.etat=c>TROP?'trop':c>LIBRE&&!X.oui||navigator.connection?.saveData&&!X.oui?'long':'';sols();if(X.etat)return;
  try{const s=await chemins(t);noter(cle(p,t),{sol:s});if(me!==n)return;X.sol=s}catch{if(me!==n)return;X.etat='panne'}sols()};
 // ----- Liste des passages : distance, altitude, et le temps estimé depuis le départ -----
 const IC={refuge:'refuge',sommet:'sommet',haut:'sommet',col:'massifs',lac:'eau',village:'gite',hameau:'gite'};
 const liste=()=>{const z=$('sop'),t=lineOf(P),L=X.pas;if(!L)return z.replaceChildren(el('p',{},X.pp?'Les lieux n’ont pas pu être lus.':'Lecture des lieux traversés…'),...(X.pp?[el('button',{type:'button',className:'fbt',onclick:()=>{X.pp=false;liste();lirePas()}},'Réessayer')]:[]));
  const k=ACTS[P.act]?P.act:'rando';let e=null;try{e=!gpsDe(P)&&estim(JSON.parse(P.data).segs,k)}catch{}const tout=e&&temps(t,k).h,alt=t.every(q=>q[2]!=null);let D=0,j=0,up=0,ref=t[0][2];
  z.replaceChildren(el('ol',{},...L.map(([i,nom,g,al,ic])=>{while(j<i){j++;D+=dist(t[j-1],t[j]);if(alt){const d=t[j][2]-ref;if(d>=8){up+=d;ref=t[j][2]}else if(d<=-8)ref=t[j][2]}}
    const b=el('button',{type:'button',onclick:()=>aller(i)}),x=el('i');x.innerHTML=g==='dep'?GO:g==='arr'?END:AD(ic||IC[g]||'sommet');x.className=g;
    b.append(x,el('span',{},el('b',{},nom),el('small',{},[i?`km ${nk.format(D/1000)}`:'Départ',alt?`${nf.format(/col|sommet/.test(g)&&al||Math.round(t[i][2]))} m`:'',i&&alt?`${nf.format(up)} m montés`:''].filter(Boolean).join(' · '))),e&&tout&&i?el('em',{},clock(e.h*(i===t.length-1?1:temps(t.slice(0,i+1),k).h/tout))):'');return el('li',{},b)})),
   el('small',{},`Lieux nommés dans OpenStreetMap, à moins de 250\u00a0m du tracé, les plus grands villages un peu plus loin.${e?' Temps estimés depuis le départ, sans les pauses.':''}`))};
 const lirePas=async()=>{const p=P,t=lineOf(p),me=n;try{const L=await passages(p,t);if(me!==n)return;X.pas=L;if(L.length>2||!/^(Départ|Arrivée)$/.test(L[0][1]))noter(cle(p,t),{pas:L})}catch{if(me!==n)return;X.pp=true}
  liste();if(!$('pr').hidden){const i=PR?.i;profile(p);legende();if(i>=0)scrub(i)}};
 const aller=i=>{const q=lineOf(P)[i];TIV.va('mi');if(PR)scrub(i);else spotAt(q);setTimeout(()=>map.fitBounds([[q[0],q[1]],[q[0],q[1]]],{paddingTopLeft:[30,innerWidth<800?100:60],paddingBottomRight:[30,innerWidth<800?$('sv').offsetHeight+20:60],maxZoom:Math.max(14,map.getZoom())}),innerWidth<800?260:0)};
 // ----- Photos libres prises près du tracé : Wikimedia Commons, lu seulement quand on ouvre l'onglet -----
 const API='https://commons.wikimedia.org/w/api.php?format=json&origin=*&action=query&',sansHtml=h=>new DOMParser().parseFromString(String(h||''),'text/html').body.textContent.replace(/\s+/g,' ').trim();
 const chercher=async t=>{const D=[0];for(let i=1;i<t.length;i++)D.push(D[i-1]+dist(t[i-1],t[i]));const Tt=D[D.length-1],N=Math.min(12,Math.max(1,Math.ceil(Tt/8000))),M=new Map();let partiel=Tt/N/2>9800;const pas=Math.max(1,Math.floor(t.length/1500));
  for(let k=0;k<N;k++){const vise=Tt*(k+.5)/N,q=t[D.findIndex(d=>d>=vise)]||t[0],G=await js(`${API}list=geosearch&gsnamespace=6&gslimit=500&gsradius=${Math.round(Math.min(1e4,Math.max(600,Tt/N/2+200)))}&gscoord=${q[0].toFixed(4)}%7C${q[1].toFixed(4)}`);if(G.error)throw new Error(G.error.code);
   if(G.query?.geosearch?.length>=500)partiel=true;
   for(const g of G.query?.geosearch||[]){if(M.has(g.pageid)||!/\.jpe?g$/i.test(g.title))continue;let d=1e9,i=0;for(let j=0;j<t.length;j+=pas){const v=dist(t[j],[g.lat,g.lon]);if(v<d){d=v;i=j}}if(d<=250)M.set(g.pageid,{id:g.pageid,d,i,km:D[i]/1000})}}
  // Réparties du départ à l'arrivée plutôt que toutes au même endroit
  const B=new Map();for(const f of[...M.values()].sort((a,b)=>a.d-b.d)){const k=Math.min(11,Math.floor(D[f.i]/(Tt||1)*12));B.has(k)?B.get(k).push(f):B.set(k,[f])}
  const S=[];for(let r=0;S.length<24&&[...B.values()].some(b=>b[r]);r++)for(const b of B.values())if(b[r]&&S.length<24)S.push(b[r]);if(!S.length)return{partiel,L:[]};
  const I=(await js(`${API}prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=330&iiextmetadatalanguage=fr&iiextmetadatafilter=Artist%7CLicenseShortName%7CLicenseUrl%7CImageDescription%7CDateTimeOriginal&pageids=${S.map(f=>f.id).join('%7C')}`)).query?.pages||{};
  return{partiel,L:S.flatMap(f=>{const p=I[f.id],v=p?.imageinfo?.[0],m=v?.extmetadata||{},h=/^https:\/\/(upload|thumb)\.wikimedia\.org\//,/* sans les marques de suivi ajoutées à l'adresse */li=sansHtml(m.LicenseShortName?.value);if(!v||!li||!h.test(v.thumburl||''))return[];
   return[{...f,u:v.thumburl.split('?')[0],page:/^https:\/\/commons\.wikimedia\.org\//.test(v.descriptionurl||'')?v.descriptionurl:'',n:court(p.title.replace(/^[^:]+:|\.\w+$/g,'').replace(/_/g,' '),90),a:court(sansHtml(m.Artist?.value)||'auteur non indiqué',80),li,lu:/^https?:\/\/creativecommons\.org\//.test(m.LicenseUrl?.value||'')?m.LicenseUrl.value.replace(/^http:/,'https:'):'',t:court(sansHtml(m.ImageDescription?.value),300),q:(/^\d{4}/.exec(sansHtml(m.DateTimeOriginal?.value))||[''])[0]}]}).sort((a,b)=>a.i-b.i)}};
 const photo=(f,nom)=>{page('photo '+f.id,()=>photo(f,nom));const lien=(t,u)=>u?el('a',{href:u,target:'_blank',rel:'noopener'},t+' ↗'):t;vue('Photo',el('section',{className:'fph'},el('img',{src:f.u.replace(/\/330px-/,'/960px-'),alt:f.n,onerror:e=>{if(e.target.src!==f.u)e.target.src=f.u}}),el('h2',{},f.n),el('p',{className:'so'},`Vers le km ${nk.format(f.km)} de « ${nom} »${f.q?`, prise en ${f.q}`:''}`),...(f.t&&f.t!==f.n?[el('p',{},f.t)]:[]),el('p',{},`Photo : ${f.a}`),el('p',{className:'ln'},lien(f.lu?'Licence '+f.li:'Licence : '+f.li,f.lu),f.page?lien('Voir sur Wikimedia Commons',f.page):'')))};
 const galerie=async(encore)=>{const z=$('sof'),p=P,t=lineOf(p),me=n;if(X.ph&&!encore)return;X.ph=1;z.replaceChildren(el('p',{},'Recherche de photos près du tracé…'));
  let L,partiel;try{({L,partiel}=await chercher(t))}catch{if(me===n){X.ph=0;z.replaceChildren(el('p',{},'Les photos n’ont pas pu être lues. Vérifie le réseau, ou réessaie dans une minute.'),el('button',{type:'button',className:'fbt',onclick:()=>galerie()},'Réessayer'))}return}
  if(me!==n)return;z.replaceChildren(...(L.length?[el('div',{className:'fga'},...L.map(f=>{const b=el('button',{type:'button','aria-label':`${f.n}, km ${nk.format(f.km)}`,onclick:()=>photo(f,p.name)},el('img',{src:f.u,alt:'',loading:'lazy',onerror:()=>b.remove()}),el('span',{},`km ${nk.format(f.km)}`));return b})),el('small',{},'Photos libres de Wikimedia Commons, prises à moins de 250\u00a0m du tracé, du départ à l’arrivée. Touche une photo pour voir son auteur. Elles peuvent être anciennes ou d’une autre saison.')]:[el('p',{},partiel?'Aucune photo libre trouvée, mais tout le tracé n’a pas pu être cherché.':'Aucune photo libre trouvée près de ce tracé.')]))};
 // ----- Onglets -----
 const onglet=k=>{o=k;for(const x of'dpf'){$('so-'+x).setAttribute('aria-selected',String(x===k));$('so-'+x).tabIndex=x===k?0:-1;$('so'+x).hidden=x!==k}if(k==='f'&&P)galerie()};
 for(const x of'dpf')$('so-'+x).onclick=()=>onglet(x);
 $('sot').onkeydown=e=>{const d={ArrowLeft:-1,ArrowRight:1}[e.key];if(!d)return;e.preventDefault();const k='dpf'[('dpf'.indexOf(o)+d+3)%3];onglet(k);$('so-'+k).focus()};
 // Une fiche s'ouvre : ce qui est déjà connu tout de suite, le reste dès qu'il est lu
 const ouvrir=p=>{const t=lineOf(p),me=++n,G=t.length>1&&garde()[cle(p,t)];P=p;T=null;const ok=t.length>1;X={voulu:ok&&!/^(ski|raq|glace|piste)$/.test(p.act),...(G||{})};if(X.pas?.at(-1)?.[0]!==t.length-1)delete X.pas;$('sot').hidden=!ok;$('sof').replaceChildren();onglet('d');sols();if(!ok)return;liste();
  if(X.pas&&!$('pr').hidden)profile(p);(X.pas?Promise.resolve():lirePas()).then(()=>{if(me===n&&X.voulu&&!X.sol)lireSol()})};
 return{ouvrir,onglet,colorer,get o(){return o},teintes:t=>T&&T.t===t?T.C:null,
  // Plus de couleur de revêtement : on revient à la pente
  oublier:()=>{if(T){T=null;sols()}},
  reperes:p=>p===P&&X.pas?['refuge','col','sommet','haut','voir'].flatMap(g=>X.pas.filter(l=>l[2]===g)).map(l=>({i:l[0],ic:l[4]||IC[l[2]]})):[],
  // Nom du lieu sous le doigt, à 60 m près le long du tracé
  nom:(t,D,i)=>{if(!P||!X.pas||lineOf(P)!==t)return'';let b=null;for(const l of X.pas)if(l[2]!=='dep'&&l[2]!=='arr'&&Math.abs(D[l[0]]-D[i])<=Math.max(60,D[D.length-1]/90)&&(!b||Math.abs(l[0]-i)<Math.abs(b[0]-i)))b=l;return b?b[1]+' · ':''}}})();
