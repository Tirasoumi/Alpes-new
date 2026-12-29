// ---------- Lieux à voir : points de vue, cascades, lacs, grottes et gorges, patrimoine ----------
// Allumés au départ. De loin, rien ; puis les plus connus, et tous les autres à mesure qu'on zoome (« r », donné par robot/lieux.mjs). Un lieu sans place attend le zoom suivant : pas de petit rond.
// Tout vient d'OpenStreetMap, par la copie du robot (lieux/). Photo et texte : Wikimedia Commons et Wikipédia, lus seulement quand on ouvre une fiche.
const LIEUX=(()=>{
 const GENRE={v:['Point de vue','vue'],c:['Cascade','chute'],l:['Lac','lac'],n:['Site naturel','grotte'],p:['Patrimoine','chateau'],s:['Curiosité','curiosite']},CREDIT='lieux à voir : © OpenStreetMap',PROCHE=11,NOMS=14;
 const ORDRE='vclnps',VENTS=['le nord','le nord-est','l’est','le sud-est','le sud','le sud-ouest','l’ouest','le nord-ouest'],T=new Map(),lus=new Map();
 let on=store.get('lieux')!=='0',date='',att=0,apres=0,jeton=0,vues=new Map(),M3=[];const gP=L.layerGroup().addTo(map);
 const nom=o=>o.n?maj1(o.n):GENRE[o.g][0],rang=z=>z>=14?0:z>=13?1:z>=12?2:3,rif=o=>`${nom(o)}${o.n?', '+GENRE[o.g][0].toLowerCase():''}`;
 const cles=()=>{const b=map.getBounds(),A=[];for(let x=Math.floor(b.getWest()*2);x<=Math.floor(b.getEast()*2);x++)for(let y=Math.floor(b.getSouth()*2);y<=Math.floor(b.getNorth()*2);y++)A.push(x+'/'+y);return A};
 // Vrai si la copie du robot a des lieux
 const charger=async A=>{const I=await COPIE.sommaire();if(!I)throw new Error('copie');const S=I.lieux;if(!S)return false;date=S.date;const oui=new Set(S.cases);await Promise.all(A.filter(k=>!T.has(k)).map(async k=>{T.set(k,oui.has(k)?(await COPIE.lire(`lieux/${k.replace('/','-')}.json`,S.date)).filter(o=>GENRE[o.g]):[])}));return true};
 const repere=(o,nm)=>{const e=el('button',{type:'button',className:'rif crs lvu','aria-label':rif(o),onclick:x=>{x.stopPropagation();if(!tracing)fiche(o)}});e.innerHTML=`<i>${AD(GENRE[o.g][1])}</i>${nm?'<b></b>':''}`;if(nm)e.querySelector('b').textContent=nom(o);return e};
 // La place déjà prise à l'écran par les refuges, les courses, les points… : ils passent avant
 // En 3D, les refuges et les points sont dessinés dans l'image : leur place se calcule
 const ecran=m=>three?gl.project([m[1],m[0]]):map.latLngToContainerPoint(m);
 const pris=()=>{const c=(three?$('gl'):map.getContainer()),r=c.getBoundingClientRect(),b=map.getBounds();return[...(three?[...REF.P.map(o=>o.m),...pts.map(p=>[p.lat,p.lon])].filter(m=>b.contains(m)).map(m=>{const p=ecran(m);return[p.x-15,p.y-15,30,30]}):[]),...[...c.querySelectorAll('.rif:not(.lvu),.pt,.gmb,.srm,.sst')].map(e=>{const q=(e.querySelector('i')||e).getBoundingClientRect(),b=e.querySelector('b')?.getBoundingClientRect();return[q.x-r.x,q.y-r.y,Math.max(q.right,b?.right||0)-q.x,q.height]})]};
 const dessiner=()=>{const z=map.getZoom(),V=new Map(),mur=on&&z>=PROCHE;M3.forEach(m=>m.remove());M3=[];
  if(mur){const s=three?{x:innerWidth,y:innerHeight}:map.getSize(),B=pris(),air=z<14?18:14,libre=(x,y,w,h,a)=>!B.some(b=>x-a<b[0]+b[2]&&x+w+a>b[0]&&y-a<b[1]+b[3]&&y+h+a>b[1])&&B.push([x,y,w,h]),min=rang(z),I=[];
   for(const o of cles().flatMap(k=>T.get(k)||[]).filter(o=>(o.r||0)>=min).sort((a,b)=>(b.r||0)-(a.r||0)||ORDRE.indexOf(a.g)-ORDRE.indexOf(b.g)||(a.i<b.i?-1:1))){if(I.length>=(three?40:80))break;const p=ecran(o.m);if(p.x<-20||p.y<-20||p.x>s.x+20||p.y>s.y+20)continue;if(libre(p.x-15,p.y-15,30,30,air))I.push([o,p])}
   for(const[o,p]of I)V.set(o.i,[o,!three&&z>=NOMS&&!!o.n&&!!libre(p.x+19,p.y-9,Math.min(180,o.n.length*7+12),18,2)])}
  for(const[k,m]of vues)if(three||V.get(k)?.[1]!==m.nm){gP.removeLayer(m);vues.delete(k)}
  for(const[k,[o,nm]]of V){if(three){M3.push(new maplibregl.Marker({element:repere(o)}).setLngLat([o.m[1],o.m[0]]).addTo(gl));continue}
   if(vues.has(k))continue;const e=repere(o,nm);L.DomEvent.disableClickPropagation(e);const m=L.marker(o.m,{keyboard:false,zIndexOffset:-600,icon:L.divIcon({className:'gmk',html:e,iconSize:[0,0]})}).addTo(gP);m.nm=nm;vues.set(k,m)}credit()};
 // Les autres repères se posent parfois un peu après : on refait la place une seconde fois
 const maj=dit=>{dessiner();clearTimeout(att);clearTimeout(apres);if(!on||map.getZoom()<PROCHE)return;att=setTimeout(async()=>{try{if(!await charger(cles())){if(dit===true)say('Les lieux à voir ne sont pas encore dans l’appli. Ils arrivent au prochain passage du robot.',5000);return}}catch{if(dit===true)say('Les lieux à voir n’ont pas pu être lus. Déplace un peu la carte pour réessayer.',5000)}dessiner();apres=setTimeout(dessiner,1200)},250)};
 // Cités seulement quand il y en a à l'écran : de loin, la ligne des crédits reste courte
 let cite=false;const credit=()=>{const c=vues.size+M3.length>0;if(c!==cite){cite=c;map.attributionControl[c?'addAttribution':'removeAttribution'](CREDIT)}};
 // ----- Fiche -----
 const lien=(h,t)=>el('a',{className:'lk',href:h,target:'_blank',rel:'noopener'},t),W='https://www.wikidata.org/w/api.php?format=json&origin=*&action=';
 // photo(Q…) : la photo d'un objet de Wikidata. signee(imageinfo) : adresse s, page u, auteur et licence c ; sans licence connue ou d'une autre adresse, rien. Aussi pour la fiche d'un itinéraire
 const photo=async q=>{const f=(await getJ(`${W}wbgetclaims&property=P18&entity=${q}`)).claims?.P18?.[0]?.mainsnak?.datavalue?.value;if(!f)return null;
  return signee(Object.values((await getJ(`https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=500&iiextmetadatafilter=Artist|LicenseShortName&titles=${encodeURIComponent('File:'+f)}`)).query?.pages||{})[0]?.imageinfo?.[0])};
 const signee=p=>{const x=p?.extmetadata||{},lic=x.LicenseShortName?.value;if(!lic||!p.thumburl?.startsWith('https://upload.wikimedia.org/'))return null;return{s:p.thumburl,u:p.descriptionurl,c:`${court(new DOMParser().parseFromString(x.Artist?.value||'','text/html').body.textContent||'Auteur non indiqué',60)}, ${lic}`}};
 const recit=async o=>{let[,l,t]=/^([a-z-]+):(.+)/.exec(o.w||'')||[];t=t?.split('#')[0];const page=(l,t)=>`https://${l}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g,'_'))}`,lue=(l,t)=>getJ(page(l,t)).catch(e=>{if(e.message==='404')return null;throw e});
  let d=l==='fr'&&t?await lue(l,t):null;if(!d&&o.q){const S=(await getJ(`${W}wbgetentities&ids=${o.q}&props=sitelinks&sitefilter=frwiki|enwiki|itwiki|dewiki`)).entities?.[o.q]?.sitelinks||{},k=['fr','en','it','de'].find(k=>S[k+'wiki']);if(k&&(k==='fr'||l==='fr'||!t)){l=k;t=S[k+'wiki'].title}else if(l==='fr')t=''}
  if(!t)return null;d||=await lue(l,t);if(!d?.extract||d.type==='disambiguation')return null;return{t:court(d.extract,600),l,u:`https://${l}.wikipedia.org/wiki/${encodeURIComponent(t.replace(/ /g,'_'))}`}};
 // Une demande à la fois ; une panne n'est pas retenue
 const lire=async o=>{if(lus.has(o.i))return lus.get(o.i);let rate=false;const non=()=>{rate=true;return null},r={p:o.q?await photo(o.q).catch(non):null,t:await recit(o).catch(non)};r.rate=rate;if(!rate)lus.set(o.i,r);return r};
 const LANGUE={en:'en anglais',it:'en italien',de:'en allemand'},montrer=(o,r)=>[...(r.p?[el('a',{className:'lph',href:r.p.u,target:'_blank',rel:'noopener'},el('img',{src:r.p.s,alt:'Photo : '+nom(o),onerror:e=>e.target.parentNode.remove()}),el('small',{},`Photo : ${r.p.c} ↗`))]:[]),
  ...(r.t?[el('div',{className:'rt'},...(r.t.l==='fr'?[]:[el('p',{className:'rx'},`Pas de version française : texte ${LANGUE[r.t.l]||'dans la langue du pays'}.`)]),el('p',{},r.t.t)),lien(r.t.u,'Lire la suite sur Wikipédia (CC BY-SA 4.0) ↗')]:[]),
  ...(r.rate?[el('p',{className:'vi'},navigator.onLine===false?'Pas de réseau : ni photo ni texte pour l’instant.':'La photo ou le texte n’a pas pu être lu.')]:r.t||r.p?[]:[el('p',{className:'vi'},'Personne n’a encore décrit ce lieu.')])];
 const fiche=o=>{const moi=++jeton,m=v=>`${nf.format(v)} m`,G=GENRE[o.g],zone=el('div',{},...(o.q||o.w?[el('small',{style:'margin:8px 4px'},'Lecture de la photo et du texte…')]:montrer(o,{})));
  CO.outils.poser(['lieu '+o.i,()=>fiche(o)],o.m,CO.outils.tete(G[1],nom(o),[o.n?G[0]:'',o.a?m(o.a):'',o.h?`${o.h} m de haut`:'',o.d?`vue vers ${VENTS[Math.round(o.d/45)%8]}`:''].filter(Boolean).join(' · ').replace(/^./,x=>x.toUpperCase())||'Sans nom sur la carte'),zone,
   el('button',{type:'button',className:'rm',onclick:()=>garder(o)},'Enregistrer ce point'),lien(`https://www.openstreetmap.org/${{n:'node',w:'way',r:'relation'}[o.i[0]]}/${o.i.slice(1)}`,'Voir ou corriger sur OpenStreetMap ↗'),el('small',{style:'margin:0 4px 6px'},`Lieu : © les contributeurs d’OpenStreetMap (ODbL), copie du ${new Date(date+'T12:00').toLocaleDateString('fr-FR')}. L’accès n’est pas vérifié.`));
  if(o.q||o.w)lire(o).then(r=>{if(moi===jeton&&zone.isConnected)zone.replaceChildren(...montrer(o,r))})};
 const garder=o=>{if(full('points'))return gate('points',()=>garder(o));card({id:uid(),name:nom(o),note:'',lat:o.m[0],lon:o.m[1],alt:o.a||null,dossier:'',maj:0});dessiner()};
 // Pour la fiche d'un itinéraire : les lieux à moins de « max » mètres d'un tracé [[lat, lon, …], …], dans l'ordre du tracé, même calque éteint. d : écart en mètres, k : indice du point du tracé le plus proche
 const autour=async(l,max=150)=>{const A=new Set(),R=[];if(l.length<2)return R;const E=max/111195*1.6;for(const p of l)for(const i of[-E,E])for(const j of[-E,E])A.add(PARTAGE.CARREAU(p[0]+i,p[1]+j));if(!await charger([...A]))return R;
  const c=Math.cos(l[0][0]*rad),X=l.map(p=>[p[1]*111195*c,p[0]*111195]);for(const o of[...A].flatMap(k=>T.get(k)||[])){const x=o.m[1]*111195*c,y=o.m[0]*111195;let d=max,k=-1;for(let i=1;i<X.length;i++){const[a,b]=[X[i-1],X[i]],u=b[0]-a[0],v=b[1]-a[1],n=u*u+v*v,t=n?Math.max(0,Math.min(1,((x-a[0])*u+(y-a[1])*v)/n)):0,e=Math.hypot(a[0]+t*u-x,a[1]+t*v-y);if(e<=d){d=e;k=t<.5?i-1:i}}if(k>=0)R.push({i:o.i,n:nom(o),nu:!o.n,q:o.m,g:GENRE[o.g][0],icone:GENRE[o.g][1],r:o.r||0,d:Math.round(d),k,ouvrir:()=>fiche(o)})}return R.sort((a,b)=>a.k-b.k)};
 $('lv').setAttribute('aria-pressed',on);$('lv').onclick=()=>{on=!on;store.set('lieux',on?'1':'0');$('lv').setAttribute('aria-pressed',on);if(on)say(map.getZoom()<PROCHE?'Zoome pour voir les points de vue, les cascades, les lacs…':'Les plus connus d’abord. Zoome pour en voir plus.',4000);maj(true)};
 map.on('moveend',maj);setTimeout(maj,1500);
 return{refaire:()=>maj(),autour,photo,signee}})();
