// Code commun à l'appli et au robot (robot/collecte.mjs) : une seule façon de demander et de ranger les données.
// Le robot se relance tout seul quand ce fichier change, et l'appli ignore une copie dont le FORMAT n'est pas le sien.
const PARTAGE=(()=>{
 const FORMAT=1; // à augmenter dès que la forme des fichiers écrits plus bas change
 const DONNEES='https://raw.githubusercontent.com/Tirasoumi/Alpes-new/donnees/',ZONE=[41.2,-5.3,51.2,14]; // sud, ouest, nord, est : l'emprise de l'appli
 const N=2048; // carreaux du ski : 14 km de côté environ
 const norm=([lon,lat])=>{const s=Math.sin(lat*Math.PI/180);return[(lon+180)/360,.5-Math.log((1+s)/(1-s))/(4*Math.PI)]},lngOf=u=>u*360-180,latOf=w=>Math.atan(Math.sinh(Math.PI*(1-2*w)))*180/Math.PI;
 const coin=(x0,y0,x1,y1,n=N)=>[latOf((y1+1)/n),lngOf(x0/n),latOf(y0/n),lngOf((x1+1)/n)].map(v=>v.toFixed(5)).join();
 const texte=v=>String(v??'').trim(),grand=t=>t?t[0].toUpperCase()+t.slice(1):'';
 // ----- OpenStreetMap : pistes, remontées, stations -----
 const REMONTEES='cable_car|gondola|mixed_lift|chair_lift|drag_lift|t-bar|j-bar|platter|rope_tow|magic_carpet';
 const qPistes=(B,t=25)=>`[out:json][timeout:${t}];(way["piste:type"="downhill"](${B});way["aerialway"~"^(${REMONTEES})$"](${B});way["railway"="funicular"](${B}););out tags geom qt;relation["piste:type"="downhill"]["route"](${B});out body;`;
 const qStations=(B,t=25)=>`[out:json][timeout:${t}];(nwr["landuse"="winter_sports"]["name"](${B});relation["site"="piste"]["name"](${B}););out tags bb;`;
 // Les mêmes choix, pour trier un extrait complet d'OpenStreetMap : filtres d'osmium, puis tri fin
 const FILTRE=['w/piste:type=downhill','w/aerialway='+REMONTEES.replace(/\|/g,','),'w/railway=funicular','r/piste:type=downhill','nwr/landuse=winter_sports','r/site=piste'],MONTE=new Set(REMONTEES.split('|'));
 const estPiste=e=>{const t=e.tags||{};return e.type==='way'?t['piste:type']==='downhill'||MONTE.has(t.aerialway)||t.railway==='funicular':e.type==='relation'&&t['piste:type']==='downhill'&&!!t.route},estStation=e=>{const t=e.tags||{};return!!t.name&&(t.landuse==='winter_sports'||e.type==='relation'&&t.site==='piste')};
 // Range la réponse par carreau : p pistes, r remontées, q itinéraires de pistes. Un objet à cheval va dans chaque carreau traversé
 const pistes=(E,cles)=>{const G=new Map(cles.map(k=>[k,{p:[],r:[],q:[]}])),c=v=>Math.round(v*1e5)/1e5,Q=[];
  for(const e of E){const t=e.tags||{};if(e.type==='relation'){Q.push({n:t['name:fr']||t.name||'',f:t['piste:ref']||t.ref||'',c:t['piste:difficulty']||'',m:(e.members||[]).filter(m=>m.type==='way').map(m=>m.ref)});continue}
   const l=(e.geometry||[]).filter(Boolean).map(q=>[c(q.lat),c(q.lon)]);if(l.length<2)continue;const k=t.aerialway||(t.railway==='funicular'?'funicular':''),w=k?{id:e.id,n:t['name:fr']||t.name||'',f:t.ref||'',t:k,o:+t['aerialway:occupancy']||0,d:t['aerialway:duration']||'',k:+t['aerialway:capacity']||0,l}:{id:e.id,n:t['piste:name']||t['name:fr']||t.name||'',f:t['piste:ref']||t.ref||'',c:t['piste:difficulty']||'',a:t.area==='yes'||t['area:highway']?1:0,g:t['piste:grooming']||'',e:t['piste:lit']||t.lit||'',l};
   for(const h of new Set(l.map(q=>norm([q[1],q[0]]).map(v=>Math.floor(v*N)).join('/'))))G.get(h)?.[k?'r':'p'].push(w)}
  for(const o of G.values()){const I=new Set(o.p.map(w=>w.id));o.q=Q.filter(q=>q.m.some(i=>I.has(i)))}return G};
 const propre=n=>{const t=texte(n).replace(/^(domaines? skiables?|domaine|stations?( de ski)?|skigebiet|ski ?area|ski ?resort|comprensorio( sciistico)?)\s+(alpin\s+)?(de |du |des |d['’]|di |del |della )?/i,m=>/des $/i.test(m)?'Les ':'').trim();return grand(t).slice(0,60)};
 const stations=(E,cles)=>{const G=new Map(cles.map(k=>[k,[]]));for(const e of E){const t=e.tags||{},b=e.bounds||(e.lat!=null?{minlat:e.lat,maxlat:e.lat,minlon:e.lon,maxlon:e.lon}:null),nom=propre(t['name:fr']||t.name);if(!b||!nom||/nordique|langlauf|fondo/i.test(t.name))continue;
   G.get(norm([(b.minlon+b.maxlon)/2,(b.minlat+b.maxlat)/2]).map(v=>Math.floor(v*N)).join('/'))?.push({n:nom,b:[b.minlat,b.minlon,b.maxlat,b.maxlon],u:t.website||t['contact:website']||''})}return G};
 // ----- Camptocamp : refuges et courses, par carreaux d'un demi-degré comme Refuges.info -----
 const C2C='https://api.camptocamp.org/',ABRIS='hut,gite,shelter,bivouac',CARREAU=(lat,lon)=>Math.floor(lon*2)+'/'+Math.floor(lat*2);
 const ACTES={skitouring:'ski',snow_ice_mixed:'neige',mountain_climbing:'alpi',rock_climbing:'escalade',ice_climbing:'glace',hiking:'rando',snowshoeing:'raquettes',paragliding:'parapente',mountain_biking:'vtt',via_ferrata:'via',slacklining:'slack'};
 const loc=d=>(d.locales||[]).find(l=>l.lang==='fr')||(d.locales||[])[0]||{},QUAL={empty:0,draft:1,medium:2,fine:3,great:4};
 const point=d=>{try{const[x,y]=JSON.parse(d.geometry.geom).coordinates,R=20037508.342789244;return[latOf(.5-y/R/2),lngOf(.5+x/R/2)].map(v=>+v.toFixed(5))}catch{return null}};
 // Change dès que quelqu'un corrige la fiche : le robot ne relit que celles-là
 const version=(d,l)=>`${d.version||0}.${l.version||0}.${l.lang||''}`;
 // Une course : numéro, nom, activités, cotation, dénivelé, altitude maximale, qualité de la fiche, orientations, version
 const course=d=>{const l=loc(d),o=v=>v==null?'':String(v),cot=[d.global_rating,d.ski_rating,d.labande_global_rating&&!d.global_rating?d.labande_global_rating:'',d.engagement_rating,d.ice_rating,d.mixed_rating,d.rock_free_rating&&(d.rock_required_rating&&d.rock_required_rating!==d.rock_free_rating?`${d.rock_free_rating}>${d.rock_required_rating}`:d.rock_free_rating),d.aid_rating,d.via_ferrata_rating,d.hiking_rating,d.snowshoe_rating,d.mtb_up_rating,d.mtb_down_rating].map(o).filter(Boolean).join(' ');
  return[d.document_id,[l.title_prefix,l.title].map(texte).filter(Boolean).join(' : '),(d.activities||[]).map(a=>ACTES[a]).filter(Boolean).join(),cot,d.height_diff_up||0,d.elevation_max||0,QUAL[d.quality]??1,(d.orientations||[]).join(),version(d,l)]};
 // Un refuge : ce qui sert à compléter la fiche, puis les numéros de ses courses
 const refuge=(d,R)=>{const oui=v=>v==null?undefined:!!v;return{i:d.document_id,n:texte(loc(d).title),m:point(d),a:d.elevation||0,t:d.waypoint_type,g:d.custodianship||'',p:d.capacity_staffed||0,h:d.capacity||0,o:String(loc(d).access_period||'').trim().slice(0,300),u:texte(d.url),e:{mat:oui(d.matress_unstaffed),couv:oui(d.blanket_unstaffed),gaz:oui(d.gas_unstaffed),poele:oui(d.heating_unstaffed)},r:R}};
 // ----- Camptocamp : itinéraires VTT décrits, avec leur tracé, par carreaux d'un demi-degré -----
 // Texte simple : retire les titres, listes, liens et images de leur mise en forme
 const clair=(v,max=4000)=>{let t=texte(v).replace(/\r/g,'').replace(/\[img[^\]]*\][\s\S]*?\[\/img\]|\[img[^\]]*\]|!\[[^\]]*\]\([^)]*\)/g,'').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g,'$1').replace(/\[\[([^\]]*)\]\]/g,'$1').replace(/\[([^\]]+)\]\((?:https?:|\/)[^)]*\)/g,'$1').replace(/\[url=[^\]]*\]([\s\S]*?)\[\/url\]/g,'$1').replace(/\[\/?[a-z]+[^\]]*\]/g,'').replace(/<[^>]*>/g,'')
  .replace(/^[ \t]*#{1,6}(.*)$/gm,(_,x)=>'\n'+x.replace(/#+/g,' : ').replace(/\{[^}]*\}/g,'')).replace(/\*\*|__/g,'').replace(/^[ \t]*[-*][ \t]+/gm,'• ').replace(/[ \t]+/g,' ').replace(/ +:( +:)+/g,' :').replace(/^ +| +$/gm,'').replace(/\n{3,}/g,'\n\n').trim();
  if(t.length>max){const c=t.slice(0,max);t=c.slice(0,Math.max(c.lastIndexOf('. ')+1,c.lastIndexOf('\n'),max*.8))+'…'}return t};
 // Allège un tracé : retire les points à moins de 8 m de la ligne qui s'en passe
 const alleger=l=>{if(l.length<3)return l;const c=Math.cos(l[0][0]*Math.PI/180),q=l.map(p=>[p[1]*111195*c,p[0]*111195]),g=new Uint8Array(l.length),S=[[0,l.length-1]];g[0]=g[l.length-1]=1;
  while(S.length){const[a,b]=S.pop(),x=q[b][0]-q[a][0],y=q[b][1]-q[a][1],n=x*x+y*y;let m=8,k=0;for(let i=a+1;i<b;i++){const u=q[i][0]-q[a][0],v=q[i][1]-q[a][1],t=n?Math.max(0,Math.min(1,(u*x+v*y)/n)):0,d=Math.hypot(u-t*x,v-t*y);if(d>m){m=d;k=i}}if(k){g[k]=1;S.push([a,k],[k,b])}}return l.filter((_,i)=>g[i])};
 // Le tracé d'un itinéraire : ses lignes en latitude et longitude, vide s'il n'y en a pas
 const lignesDe=d=>{const R=20037508.342789244;try{const g=JSON.parse(d.geometry.geom_detail);return(g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[]).map(m=>m.filter(q=>Number.isFinite(q[0])&&Number.isFinite(q[1])).map(([x,y])=>[+latOf(.5-y/R/2).toFixed(5),+lngOf(.5+x/R/2).toFixed(5)])).filter(m=>m.length>1)}catch{return[]}};
 const vtt=d=>{const l=loc(d),L=lignesDe(d).map(alleger);
  return{i:d.document_id,n:[l.title_prefix,l.title].map(texte).filter(Boolean).join(' : '),a:(d.activities||[]).map(a=>ACTES[a]).filter(Boolean),l:L,s:clair(l.summary,600),d:clair(l.description),r:clair(l.remarks,1500),u:texte(d.mtb_up_rating),v:texte(d.mtb_down_rating),e:texte(d.hiking_mtb_exposition),h:d.height_diff_up||0,z:d.elevation_max||0,p:d.mtb_height_diff_portages||0,q:QUAL[d.quality]??1}};
 // Une course d'alpinisme posée sur la carte (sommets/) : la même ligne, puis sa position (souvent le sommet) et ses refuges [numéro, nom, carreau, type]
 const placee=(d,R=[])=>[...course(d),point(d),R];
 // ----- Description d'une course, rangée à part (courses/N.json) : seulement l'alpinisme -----
 const LOTS=200,LOT=id=>id%LOTS,ALPINISME=c=>c[2].split(',').some(a=>a==='alpi'||a==='neige');
 // Ce qui reste d'une mise en forme mal fermée sur Camptocamp : étoiles, soulignés, barres, cases vides, codes à la place d'un signe. La page s'en sert aussi sur les textes déjà copiés
 const SIGNES={nbsp:' ',amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',frac12:'½',frac14:'¼',frac34:'¾',deg:'°',rsquo:'’',lsquo:'‘',laquo:'«',raquo:'»',hellip:'…',ndash:'–',mdash:'—',rarr:'→',eacute:'é',egrave:'è',agrave:'à'};
 const net=t=>texte(t).replace(/&(?:amp;)?(?:#(\d{2,6})|#x([0-9a-f]{2,5})|([a-z]+\d*));/gi,(m,d,h,n)=>n?SIGNES[n.toLowerCase()]??m:String.fromCodePoint(Math.min(0x10ffff,d?+d:parseInt(h,16)))).replace(/\[ ?\[?[a-z]+\/\d+\|([^\]\n]*)\][^\]\s]?\]?/g,'$1').replace(/\*{2,}/g,'').replace(/(^|[\s(])_([^_\n]+)_(?![\wÀ-ÿ])/g,'$1$2')
  .split('\n').map(l=>/^\s*[_=*·|-]{2,}\s*$/.test(l)?'':l.replace(/^=+> */,'→ ').replace(/=+>/g,'→').replace(/ +\|(?= |$)/g,' ·').replace(/^(##|-) +[#*·]+ */,'$1 ').replace(/·(?: +·)+/g,'·').replace(/^ *· */,'').replace(/ *· *$/,'').trimEnd()).join('\n').replace(/\n{3,}/g,'\n\n').trim();
 // Texte de Camptocamp sans images ni liens. Restent des lignes : « ## » pour un titre, « - » pour une liste
 const simple=t=>{const n={L:0,R:0};return net(texte(t).replace(/\r\n?/g,'\n').replace(/\[img[^\]]*\/\]|\[img[\s\S]*?\[\/img\]|\[video\][\s\S]*?\[\/video\]|\[toc[^\]]*\]/g,'').replace(/\[\[[^\]|]*\|([^\]]*)\]\]/g,'$1').replace(/\[\[([^\]]*)\]\]/g,'').replace(/\[([^\]\n]*)\]\((?:[^()\n]|\([^()\n]*\))*\)/g,'$1').replace(/\[\/?[a-z]+(?:=[^\]]*)?\]/gi,'').replace(/<br ?\/?>/gi,'\n').replace(/<\/?[a-z][^>\n]*>/gi,'').replace(/ *\{#[^}\n]*\}/g,'').replace(/(\*{1,3}|_{2,3})(?=\S)([^\n]*?\S)\1/g,'$2')
  .split('\n').map(l=>{l=l.trim().replace(/^!{2,}\s*/,'').replace(/^#+\s*(.*?)\s*#*$/,(m,x)=>x?'## '+x.replace(/\s+#+\s+/g,' · '):'').replace(/^[*•]\s+/,'- ');
   // Longueurs : « L# | 4c | texte » devient « L1 · 4c · texte »
   if(/^[LR]#/.test(l))l=l.replace(/^([LR])#(\S*)/,(m,k,x)=>{if(!x)return k+ ++n[k];if(/^\+?\d+$/.test(x)){if(x[0]!=='+')return k+(n[k]=+x);const a=n[k]+1;n[k]+=+x;return`${k}${a}-${n[k]}`}return/^[~_|=]/.test(x)?'':k+x}).replace(/\s*(?:\||::)+\s*/g,' · ').replace(/^ · | · $/g,'');
   return l.replace(/\b([LR])#(\d+)/g,'$1$2').replace(/\b([LR])#/g,'$1')}).join('\n').replace(/\n{3,}/g,'\n\n').trim())};
 // Tracé d'une course : g version du tracé sur Camptocamp, l lignes allégées, a 1 s'il est dessiné à grands traits (plus de 100 m entre deux points en moyenne, ou moins de cinq points)
 const metres=(a,b)=>Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*111195*Math.cos(a[0]*Math.PI/180)),versionTrace=d=>d.geometry?.has_geom_detail||d.geometry?.geom_detail?d.geometry.version||1:0;
 const traceDe=d=>{const g=versionTrace(d);if(!g)return;const L=lignesDe(d),n=L.reduce((s,l)=>s+l.length-1,0),m=L.reduce((s,l)=>s+l.slice(1).reduce((t,q,i)=>t+metres(l[i],q),0),0);return m<1?{g}:{g,l:L.map(alleger),...(m/n>100||n<4?{a:1}:{})}};
 // t tracé, v version, l langue, s résumé, d itinéraire, g matériel, r remarques ; z départ, dz début et dd hauteur des difficultés, gl matériel de glacier, j durée en jours, ac accès [nom, altitude]
 const fiche=(d,trace)=>{const l=['fr','en','it','de','es','ca'].map(k=>(d.locales||[]).find(l=>l.lang===k)).find(Boolean)||(d.locales||[])[0];if(!l)return null;
  const o={v:version(d,l),l:l.lang,s:simple(l.summary),d:simple(l.description),g:simple(l.gear),r:simple(l.remarks),z:d.elevation_min,dz:d.difficulties_height,dd:d.height_diff_difficulties,gl:d.glacier_gear,j:(d.durations||[]).join(),t:trace?traceDe(d):null}
  const A=(d.associations?.waypoints||[]).filter(w=>w.waypoint_type==='access').map(w=>[texte(loc(w).title),w.elevation||0]).filter(a=>a[0]);if(A.length)o.ac=A.slice(0,4);for(const k in o)if(o[k]==null||o[k]==='')delete o[k];return o};
 // ----- Escalade : falaises, parois et blocs (grimpe/), avec leurs voies ; textes à part (voies/N.json) -----
 // Une voie : numéro, nom, type (m plusieurs longueurs, s une longueur, b bloc), passage le plus dur, niveau obligatoire, équipement, hauteur grimpée, orientations, exposition, cotation d'ensemble et engagement, artificiel, qualité, version, position
 const voie=d=>{const l=loc(d),t=d.climbing_outdoor_type;return[d.document_id,[l.title_prefix,l.title].map(texte).filter(Boolean).join(' : '),t==='single'?'s':t==='bloc'?'b':t==='multi'||d.height_diff_difficulties>60?'m':'',d.rock_free_rating||'',d.rock_required_rating||'',d.equipment_rating||'',d.height_diff_difficulties||0,(d.orientations||[]).join(),d.exposition_rock_rating||'',[d.global_rating,d.engagement_rating].filter(Boolean).join(' '),d.aid_rating||'',QUAL[d.quality]??1,version(d,l),point(d)]};
 // Un site : i numéro, v version, n nom, m position, a altitude, k genre (s falaise, p paroi, b blocs), q nombre de voies annoncé, c et C cotations extrêmes, h hauteurs, o orientations, p mois, ap approche, pl pluie, en enfants, ro rocher, st style, r numéros des voies
 const MOIS=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'],lieu=d=>{const l=loc(d),T=d.climbing_outdoor_types||[],R=(d.associations?.all_routes?.documents||[]).map(r=>r.document_id),o={i:d.document_id,v:version(d,l),n:texte(l.title),m:point(d),a:d.elevation||0,k:T.length&&T.every(t=>t==='bloc')?'b':T.includes('multi')&&!T.includes('single')||T.includes('multi')&&!d.routes_quantity?'p':'s',q:d.routes_quantity||0,c:d.climbing_rating_min||'',C:d.climbing_rating_max||'',h:[d.height_min,d.height_max].some(Boolean)?[d.height_min||0,d.height_max||0]:0,o:(d.orientations||[]).join(),p:(d.best_periods||[]).map(m=>MOIS.indexOf(m)+1).filter(Boolean).sort((a,b)=>a-b).join(),ap:d.access_time||'',pl:d.rain_proof||'',en:d.children_proof||'',ro:(d.rock_types||[]).join(),st:(d.climbing_styles||[]).join(),r:R};
  for(const k in o)if(!o[k])delete o[k];return o};
 // Texte d'un site : l langue, s résumé, d description, ac accès, pe période ou restriction d'accès
 const falaise=d=>{const l=['fr','en','it','de','es','ca'].map(k=>(d.locales||[]).find(l=>l.lang===k)).find(Boolean)||(d.locales||[])[0]||{},o={v:version(d,loc(d)),l:l.lang,s:simple(l.summary),d:simple(l.description),ac:simple(l.access),pe:simple(l.access_period)};for(const k in o)if(!o[k])delete o[k];return o};
 // Une voie qu'aucun site ne cite rejoint celui qui porte son nom, sinon les voies de même paroi se regroupent
 const plat=t=>texte(t).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/^(le|la|les|l'|l’) ?/,''),PARE=c=>{const i=c[1].indexOf(' : ');return i>0?c[1].slice(0,i):''},presDe=(a,b,d=.02)=>Math.abs(a[0]-b[0])<d&&Math.abs(a[1]-b[1])<d*1.5;
 const ranger=(S,V)=>{const pris=new Set(),X=S.filter(s=>s.m&&s.n).map(s=>({...s,r:(s.r||[]).filter(i=>V.has(i))}));for(const s of X)for(const i of s.r)pris.add(i);const N=new Map();for(const s of X){const k=plat(s.n);N.set(k,[...(N.get(k)||[]),s])}
  const G=new Map();for(const c of V.values()){const p=PARE(c),m=c[13];if(pris.has(c[0])||!m)continue;const s=p&&(N.get(plat(p))||[]).find(s=>presDe(s.m,m));if(s){s.r.push(c[0]);continue}const k=plat(p||c[1]),L=G.get(k)||[],g=p&&L.find(g=>presDe(g.m,m,.01));if(g)g.r.push(c[0]);else{L.push({i:'v'+c[0],n:p||c[1],m,r:[c[0]]});G.set(k,L)}}
  for(const g of[...G.values()].flat()){const T=g.r.map(i=>V.get(i)[2]);g.k=T.every(t=>t==='b')?'b':T.every(t=>t==='s')?'s':'p';X.push(g)}
  const F=new Map();for(const s of X){const k=CARREAU(...s.m),f=F.get(k)||{l:[],v:{}};f.l.push(s);for(const i of s.r)f.v[i]=V.get(i);F.set(k,f)}return F};
 // ----- Cascade de glace (cascades/) : une ligne par itinéraire -----
 // Numéro, nom, glace, hauteur de glace, engagement, danger, mixte, qualité de la fiche, orientations, version, position, 1 pour du dry-tooling
 const GLACE=['ice_climbing'],cascade=d=>{const l=loc(d),n=[l.title_prefix,l.title].map(texte).filter(Boolean).join(' : ');return[d.document_id,n,texte(d.ice_rating),d.height_diff_difficulties||0,texte(d.engagement_rating),texte(d.risk_rating),texte(d.mixed_rating),QUAL[d.quality]??1,(d.orientations||[]).join(),version(d,l),point(d),/dry.?tool/i.test(n)?1:0]};
 // ----- Topos papier : ce que Camptocamp dit d'un livre, et les courses ou sites qu'il décrit. Jamais la couverture, qui n'est pas libre -----
 // ISBN sans tirets, en 13 chiffres ; vide si la clé de contrôle est fausse
 const isbn=v=>{let t=texte(v).split(/[,;/]/)[0].toUpperCase().replace(/[^0-9X]/g,'');const cle=x=>String((10-[...x].reduce((s,c,i)=>s+c*(i%2?3:1),0)%10)%10);if(t.length===10){if([...t].reduce((s,c,i)=>s+(c==='X'?10:+c)*(10-i),0)%11)return'';t='978'+t.slice(0,9);return t+cle(t)}return/^97[89]\d{10}$/.test(t)&&cle(t.slice(0,12))===t[12]?t:''};
 // t titre, a auteur, e éditeur, y année de la dernière édition, n pages, i ISBN, u site du topo, l langues, x 1 si Camptocamp le dit épuisé. Rien pour un site ou un topo numérique : ce n'est pas un livre
 const livre=d=>{const l=loc(d),r=texte(l.summary)+' '+texte(l.description),o={t:texte(l.title),a:texte(d.author).replace(/\s+/g,' '),e:texte(d.editor),y:Math.max(0,...(texte(d.publication_date).match(/\b(1[89]|20)\d\d\b/g)||[]).map(Number)),n:d.nb_pages||0,i:isbn(d.isbn),u:/^https?:\/\/[^\s"<>]+$/.test(texte(d.url))?texte(d.url):'',l:(d.langs||[]).join(),x:/(topo|ouvrage|livre|guide)[^.\n]{0,30} épuisé\b/i.test(r)?1:0};
  if(!o.t||!o.i&&!o.n&&(!o.y||/num[ée]rique|omegaroc/i.test(o.t+r+o.u)))return null;for(const k in o)if(!o[k])delete o[k];return o};
 // Ce que le livre décrit dans la zone : numéros des courses et des sites
 const couvre=d=>['routes','waypoints'].flatMap(k=>(d.associations?.[k]||[]).filter(x=>{const m=point(x);return m&&m[0]>=ZONE[0]&&m[0]<=ZONE[2]&&m[1]>=ZONE[1]&&m[1]<=ZONE[3]}).map(x=>x.document_id));
 return{versionTrace,voie,lieu,falaise,ranger,GLACE,cascade,vtt,placee,isbn,livre,couvre,GRIMPE:['mountain_climbing','snow_ice_mixed','rock_climbing','ice_climbing'],ALPI:['mountain_climbing','snow_ice_mixed'],LOTS,LOT,ALPINISME,simple,net,fiche,FORMAT,DONNEES,ZONE,N,norm,latOf,lngOf,coin,qPistes,qStations,FILTRE,estPiste,estStation,pistes,stations,C2C,ABRIS,CARREAU,course,refuge,point}})();
if(typeof module!=='undefined')module.exports=PARTAGE;
