// ---------- Aller à ski : le trajet par pistes et remontées sans dépasser une couleur, avec les ouvertures du jour quand la station les publie ----------
const PISTER=(()=>{
 // Les ouvertures sont recopiées par le robot (robot/ouvertures.mjs). Un bulletin ne vaut que dans la zone de sa station : des rectangles sud, ouest, nord, est. La liste des stations vient du robot aussi (stations.json) ; sans elle, seule La Plagne est connue
 const DIRECT='https://raw.githubusercontent.com/Tirasoumi/Alpes-new/ouvertures/',dans=(S,q)=>S.z.some(z=>q[0]>z[0]&&q[1]>z[1]&&q[0]<z[2]&&q[1]<z[3]),STATIONS=[{id:'la-plagne',nom:'La Plagne',z:[[45.455,6.6,45.53,6.79],[45.53,6.6,45.6,6.757]]}],FRAIS=210*6e4,RELIT=18e5,
 NIV={novice:0,easy:1,intermediate:2,advanced:3,expert:3,extreme:3},NOMS=['verte','bleue','rouge','noire'],TEINTE=['novice','easy','intermediate','advanced'].map(k=>PISTE[k][1]),FONCE='#17364f',
 // Hypothèses du temps : 20 km/h sur les pistes, vitesse courante de chaque remontée, et 4 min pour l'atteindre, attendre et repartir
 SKI=5.5,PIED=1,ATTENTE=240,ALLURE={cable_car:8,gondola:5,mixed_lift:4.5,chair_lift:3.5,funicular:7,rope_tow:1.5,magic_carpet:.7},DESCEND=/^(cable_car|gondola|mixed_lift|funicular)$/;
 let A=null,B=null,max=+(store.get('ski.max')??1),T=null,O=null,PP=[],style=store.get('ski.style')||'v',choix='',v=0,tour=0,etat='',ouvert=false,court=false,G=null,luO=0;let presse=false;const gT=L.layerGroup().addTo(map),dessus=map.createPane('aski');dessus.style.zIndex=650;dessus.style.pointerEvents='none';

 // ----- Ouvertures -----
 let liste1=null;const annuaire=()=>liste1||=(async()=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const o=await(await fetch(DIRECT+'stations.json',{signal:c.signal})).json();if(o.format!==1||!o.s?.length)throw 0;STATIONS.length=0;STATIONS.push(...o.s);EV=new WeakMap()}finally{clearTimeout(t)}})().catch(()=>{setTimeout(()=>{liste1=null},6e4)});
 // Noms comparés sans accents, articles ni sortes (« TSD DE FRESSE », « R3 Homme de Pierre », « Télésiège du Gonçon »). outils/stations-ski.mjs lit ces quatre lignes : garder leur forme
 const mots=n=>flat(n.replace(/\(.*?\)/g,' ')).split(' ').map(w=>({saint:'st',i:'1',ii:'2',iii:'3',inferieur:'bas',inferieure:'bas',superieur:'haut',superieure:'haut'})[w]||w).filter(w=>!/^(le|la|les|l|du|de|des|d|piste|tk|tke|tsd?)$/.test(w)).map(w=>w==='bas'?w:w.replace(/s$/,'')),BOUT=/^(haut|bas)$/;
 const SORTE=/^(telesieges?|teleskis?|telecabines?|telemix|telepheriques?|funiculaire|funitel|tapis( roulant)?|fil neige|t(k|ke|sk|s|sd|sdc|sf|sc|scd|c|cd|d|mx|ph|p)\d*)( (debrayable|fixe|\d places))* (?=.)/,motsR=n=>mots(flat(n.replace(/\(.*?\)/g,' ').replace(/^\s*(\d+-|R\d+ )|\s[RV]\d+\s*$/g,'')).replace(SORTE,''));
 const GENRE=[[/GONDOLA|FUNITEL/,/gondola|mixed_lift|cable_car/],[/TRAM/,/cable_car|funicular|gondola/],[/CHAIRLIFT/,/chair_lift|mixed_lift/],[/SURFACE/,/drag|platter|t-bar|j-bar|rope_tow/],[/CARPET/,/magic_carpet/],[/ROPE/,/rope_tow/]];
 // Certaines stations annoncent le matin ce qui est prévu et ne le changent plus : la moitié au moins « prévu », presque rien « ouvert »
 const prevu=L=>{const X=L.filter(x=>x[2]!=='h'),n=e=>X.filter(x=>x[2]===e).length;return n('p')>=X.length/2&&n('o')<X.length/4&&X.length>0};
 const lireDirect=async S=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(DIRECT+S.id+'.json',{signal:c.signal,cache:'no-cache'});if(!r.ok)return null;const o=await r.json();if(o.format!==1||!(o.maj>0)||!Array.isArray(o.p)||!Array.isArray(o.r))return null;
   const M=new Map();for(const k of['p','r'])for(const x of o[k]){const n=(k==='r'?motsR:mots)(String(x[0]).split(' - ')[0]).join(' ');if(n){const c=k+n;M.has(c)?M.get(c).push(x):M.set(c,[x])}}return{...o,S,M,prevu:{p:prevu(o.p),r:prevu(o.r)}}}catch{return null}finally{clearTimeout(t)}};
 // Quatre relevés par jour (8 h 30, 10 h, 12 h 30, 15 h) : un bulletin sert 3 h 30, soit l'écart entre deux relevés plus une heure de retard du robot. Relire la copie plus souvent que toutes les 30 min (RELIT) ne sert à rien
 // Ce qu'on peut faire du bulletin : « direct » en journée ; « veille » quand le domaine est fermé (seules comptent les fermetures annoncées) ; « rien » s'il est trop vieux
 // Un relevé d'avant l'ouverture montre tout fermé : il ne dit rien de la journée
 const minutes=t=>{const d=new Date(t);return d.getHours()*60+d.getMinutes()},heures=o=>[[3,540],[4,990]].map(([i,v])=>{const l=o.r.filter(x=>x[2]!=='h'&&x[i]!=null).map(x=>x[i]).sort((a,b)=>a-b);return l.length?l[l.length>>1]:v});
 const mode=o=>{if(!o)return'rien';const age=Date.now()-o.maj,h=minutes(Date.now()),r=minutes(o.maj),[debut,fin]=heures(o),R=o.r.filter(x=>x[2]!=='h'),n=R.filter(x=>x[2]==='o').length;if(age<FRAIS)return h<debut-30||h>=fin+30?'veille':n>=R.length/4||r>=debut+15&&h<fin-30?'direct':'veille';return(h<debut||h>=fin+30)&&age<18*36e5?'veille':'rien'};
 const ANNONCE=/PISTE FERM|^FERM.{0,3}$|MANQUE DE NEIGE|INTERDIT|POUR LA SAISON/i,PARTIE=/PARTI|JUSQU|UNIQUEMENT/i;
 // Etat d'une piste ou remontée de la carte. o ouverte, f fermée, m ouverte en partie, ? inconnu
 const etatDe=(o,m,w,k)=>{const rien={e:'?',m:''};if(m==='rien'||!w.n||!o||!dans(o.S,w.l[0]))return rien;
  const N=(k==='r'?motsR:mots)(w.n),nu=N.filter(x=>!BOUT.test(x));let X=o.M.get(k+N.join(' '));
  // « Levasset » sur la carte, « Levasset haut » et « Levasset bas » au bulletin, ou l'inverse
  if(!X&&k==='p'&&nu.length)X=nu.length<N.length?o.M.get('p'+nu.join(' ')):['haut','bas'].flatMap(b=>o.M.get('p'+[...nu,b].join(' '))||[]);if(!X?.length)return rien;
  // Un téléski et un télésiège portent souvent le même nom : jamais l'état de l'un pour l'autre
  if(k==='r'){X=X.filter(x=>{const G=GENRE.filter(([a])=>a.test(x[1]));return!w.t||!G.length||G.some(([,b])=>b.test(w.t))});if(!X.length)return rien}else if(X.length>1){const Y=X.filter(x=>x[1]===NIV[w.c]);if(Y.length)X=Y}
  // Pas partie au relevé de 10 h, prévue à 10 h 15 (ou en retard), et il est 11 h : sans doute ouverte, mais personne ne l'a confirmé. Certaines stations écrivent « fermé » avec l'heure d'ouverture
  const pv=!!o.prevu[k],passee=x=>m==='direct'&&/[prf]/.test(x[2])&&!ANNONCE.test(x[5])&&(x[3]!=null&&x[3]>=minutes(o.maj)?x[3]<=minutes(Date.now()):x[2]!=='f'&&Date.now()-o.maj>45*6e4),un=x=>!pv&&passee(x)?'?':pv&&x[2]==='p'?PARTIE.test(x[5])?'m':ANNONCE.test(x[5])?'f':'o':m==='veille'&&!pv?ANNONCE.test(x[5])||x[2]==='h'?'f':PARTIE.test(x[5])?'m':'o':x[2]!=='o'?'f':PARTIE.test(x[5])?'m':'o',E=new Set(X.map(un)),x=X.find(x=>x[5])||X[0],fins=X.map(x=>x[4]).filter(Boolean);
  return{e:E.size===1?[...E][0]:E.has('?')&&!E.has('f')?'?':'m',m:x[5]||'',s:x[2],pv,deb:X.length===1?x[3]:null,fin:fins.length?Math.min(...fins):null}};

 // Une ligne pour la fiche d'une piste ou d'une remontée : ouverte, fermée, ou ce qu'on ne sait pas. Un relevé sert deux minutes
 const decrit=q=>({n:q.b||q.n,l:q.lines[0],c:q.cc,t:q.k});
 const depuis=o=>Date.now()-o.maj>36e5?', à vérifier sur place':'';
 let dernier=null;const ouverture=async q=>{await annuaire();const S=STATIONS.find(s=>dans(s,q.lines[0][0]));if(!S)return{e:'?',t:'Ouverture du jour inconnue ici.'};if(!dernier||Date.now()-dernier.t>12e4||dernier.S!==S)dernier={t:Date.now(),S,o:lireDirect(S)};const o=await dernier.o;if(!o){dernier=null;return{e:'?',t:'Ouverture inconnue.',d:'Le relevé de la station n’a pas pu être lu.'}}
  // La fiche et le plan disent la même chose : un relevé plus frais redessine le plan
  if(D.get(S.id)?.maj!==o.maj){D.set(S.id,o);EV=new WeakMap();STA.etats()}
  const m=mode(o),x=etatDe(o,m,decrit(q),q.x),mot=x.m&&!/PARTIELLEMENT OUVERTE/i.test(x.m)?x.m[0]+x.m.slice(1).toLowerCase()+'.':'',vu=` Relevé de ${heureDe(o.maj)}${depuis(o)}.`,h=minutes(Date.now());if(m==='rien')return{e:'?',t:'Ouverture inconnue.',d:'Le dernier relevé de la station est trop ancien.'};if(x.e==='?'&&x.s)return{e:'?',t:x.s==='r'?'Retardée au dernier relevé.':x.deb?`Ouverture prévue à ${hm(x.deb)}, pas confirmée.`:'Ouverture prévue, pas confirmée.',d:mot+vu};if(x.e==='?')return{e:'?',t:'Ouverture inconnue.',d:'Absente du relevé de la station.'};
  const encore=/[pr]/.test(x.s);if(x.e==='f'&&(m==='veille'||ANNONCE.test(x.m)||!encore&&!(x.deb>h)))return{e:'f',t:'Fermée d’après la station.',d:(ANNONCE.test(x.m)&&!/MANQUE|INTERDIT|SAISON/i.test(x.m)?'':mot)+vu};
  if(x.e==='f')return{e:'f',t:x.deb>h?`Pas encore ouverte, prévue à ${hm(x.deb)}.`:'Pas encore ouverte.',d:mot+vu};
  if(x.pv&&x.e!=='f'&&x.s==='p'&&h<(x.fin??960)&&new Date(o.maj).toDateString()===new Date().toDateString())return{e:x.e,t:x.e==='m'?'Prévue ouverte en partie aujourd’hui.':'Prévue ouverte aujourd’hui.',d:mot+(x.deb&&x.fin?` Horaires annoncés : ${hm(x.deb)} à ${hm(x.fin)}.`:'')+vu};
  const[debut,fin]=heures(o);if(m==='veille')return{e:'?',t:h>=debut&&h<fin-30?'Ouverture pas encore confirmée.':'Domaine fermé en ce moment.',d:mot+(x.deb&&x.fin?` Horaires annoncés : ${hm(x.deb)} à ${hm(x.fin)}.`:'')+(h>=debut&&h<fin-30?vu:'')};
  return{e:x.e,t:x.e==='m'?'Ouverte en partie.':x.fin?`Ouverte, ferme à ${hm(x.fin)}.`:'Ouverte.',d:mot+vu}};

 // ----- Sur le plan : ce que la station annonce fermé -----
 // Relu toutes les 30 min tant que des pistes d'une station connue sont à l'écran
 const D=new Map(),LU=new Map();let EV=new WeakMap(),annonce=false;
 // Prévue ou retardée : pas encore ouverte, mais pas fermée non plus. Le plan ne la barre pas, la fiche le dit
 const etat1=q=>{if(q.a||!D.size)return null;if(EV.has(q))return EV.get(q);const S=STATIONS.find(s=>dans(s,q.lines[0][0])),o=S&&D.get(S.id),e=o?{...etatDe(o,mode(o),decrit(q),q.x),o}:null;if(e?.e==='f'&&/[pr]/.test(e.s))e.e='a';EV.set(q,e);return e};
 const plan=async()=>{if(document.hidden||!netOn('piste')||map.getZoom()<12)return;await annuaire();const L=[...STA.P,...STA.R],V=STATIONS.filter(s=>L.some(q=>dans(s,q.lines[0][0]))&&Date.now()-(LU.get(s.id)||0)>RELIT);if(!V.length)return;V.forEach(s=>LU.set(s.id,Date.now()));
  for(const s of V){const o=await lireDirect(s);if(o)D.set(s.id,o);else LU.set(s.id,Date.now()-RELIT+6e4)}EV=new WeakMap();STA.etats();
  annoncerPlan(V)};
 const annoncerPlan=(V,n=0)=>{if(annonce||G||tracing||!netOn('piste')||n>9)return;if(!$('msg').hidden)return void setTimeout(annoncerPlan,3000,V,n+1);const vu=map.getBounds(),s=V.find(s=>[...STA.P,...STA.R].some(q=>{const e=etat1(q);return e?.e==='f'&&e.o.S===s&&q.lines.some(l=>l.some(p=>vu.contains([p[0],p[1]])))}));if(s){annonce=true;say(`En pointillé : fermé d’après la station (${s.nom}), relevé de ${heureDe(D.get(s.id).maj)}.`,7000)}};
 // Une station déjà lue : le message vient quand ses pistes fermées arrivent à l'écran
 map.on('moveend',()=>{if(!annonce&&D.size)annoncerPlan(STATIONS.filter(s=>D.has(s.id)),9)});
 setInterval(plan,60000);document.addEventListener('visibilitychange',()=>plan());

 // Ce qu'on regarde autour du départ et de l'arrivée, en degrés : les pistes comme les bulletins
 const MARGE=.035;
 // ----- Le réseau : un nœud par point, les pistes dans le sens de la pente, de courts raccords à plat -----
 const reseau=async(a,b)=>{const m=MARGE,z=[Math.min(a.q[0],b.q[0])-m,Math.min(a.q[1],b.q[1])-m*1.4,Math.max(a.q[0],b.q[0])+m,Math.max(a.q[1],b.q[1])+m*1.4],[x0,y0]=norm([z[1],z[2]]).map(v=>Math.floor(v*2048)),[x1,y1]=norm([z[3],z[0]]).map(v=>Math.floor(v*2048)),K=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)K.push([x,y]);
  const C=await STA.brut(K),W=new Map(),Q=new Map(),ici=w=>w.l.some(q=>q[0]>z[0]&&q[1]>z[1]&&q[0]<z[2]&&q[1]<z[3]);for(const c of C){c.q.forEach(q=>q.m.forEach(i=>Q.set(i,q)));for(const x of['p','r'])for(const w of c[x])if(!w.a&&ici(w))W.set(x+w.id,{x,w})}
  const N=[],G=[],cle=new Map(),bouts=[],I=[],noeud=(q,k)=>{if(k&&cle.has(k))return cle.get(k);N.push([q[0],q[1],0]);G.push([]);if(k)cle.set(k,N.length-1);return N.length-1};
  for(const{x,w}of W.values()){const r=Q.get(w.id),i={x,id:w.id,n:w.n||(x==='p'&&r?.n)||w.f||r?.f||'',c:NIV[w.c||r?.c],t:w.t,w:{...w,n:w.n||r?.n||w.f||r?.f||'',c:w.c||r?.c}};if(x==='p'&&i.c==null)continue;
   // Les pistes qui se croisent partagent un point de la carte ; une remontée ne se prend qu'à ses bouts
   const l=[];w.l.forEach((q,j)=>{if(x==='r'&&j&&j<w.l.length-1)return;if(x==='p'&&j){const p=w.l[j-1],n=Math.ceil(dist(p,q)/40);for(let k=1;k<n;k++)l.push(noeud([p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]))}l.push(noeud(q,x==='p'?q.join():''))});i.l=l;I.push(i);bouts.push([l[0],x],[l[l.length-1],x])}
  if(!N.length)return null;(await alts(N)).forEach((h,i)=>{N[i][2]=h});
  for(const i of I){const l=i.l,a=N[l[0]][2],b=N[l[l.length-1]][2],d=long(i.w.l);i.d=d;
   if(i.x==='r'){const[s,t]=a<=b?[l[0],l[1]]:[l[1],l[0]],du=/^(\d+)(?::(\d\d))?$/.exec(i.w.d||''),c=(du?du[1]*60+ +(du[2]||0):d/(ALLURE[i.t]||2.5))+ATTENTE;G[s].push([t,c,i]);if(DESCEND.test(i.t))G[t].push([s,c+300,i]);continue}
   const plat=Math.abs(a-b)<=Math.max(3,d*.015),bas=a>=b;for(let j=1;j<l.length;j++){const u=l[j-1],w=l[j],e=dist(N[u],N[w]);if(bas||plat)G[u].push([w,e/(bas?SKI:PIED),i]);if(!bas||plat)G[w].push([u,e/(bas?PIED:SKI),i])}}
  // Raccords : d'un bout de piste ou de remontée à ce qui passe tout près, sans remonter plus de 12 m
  const pas=60,kx=111195*Math.cos(a.q[0]*rad),case_=q=>[Math.floor(q[0]*111195/pas),Math.floor(q[1]*kx/pas)],M=new Map();N.forEach((q,i)=>{const k=case_(q).join();M.has(k)?M.get(k).push(i):M.set(k,[i])});const P={x:'m'},relie=new Set();
  for(const[i,x]of new Map(bouts)){const[u,w]=case_(N[i]);for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(const j of M.get((u+p)+','+(w+q))||[]){if(i===j)continue;const d=dist(N[i],N[j]);if(d>(x==='r'?60:40))continue;const h=N[j][2]-N[i][2];if(h<12)G[i].push([j,d/PIED+5,P]);if(h>-12)G[j].push([i,d/PIED+5,P]);if(x==='r')relie.add(i)}}
  // Une gare un peu à l'écart (Glaciers à Roche de Mio, 80 m) : on y va à pied depuis ce qui passe le plus près, jusqu'à 130 m
  for(const[i,x]of new Map(bouts)){if(x!=='r'||relie.has(i))continue;const[u,w]=case_(N[i]),V=[];for(let p=-3;p<4;p++)for(let q=-3;q<4;q++)for(const j of M.get((u+p)+','+(w+q))||[]){const d=dist(N[i],N[j]);if(i!==j&&d<=130&&Math.abs(N[j][2]-N[i][2])<20)V.push([d,j])}V.sort((a,b)=>a[0]-b[0]);for(const[d,j]of V){if(d>V[0][0]+25)break;G[i].push([j,d/PIED+5,P]);G[j].push([i,d/PIED+5,P])}}
  return{N,G,I}};
 // File d'attente : le moins coûteux sort d'abord
 const file=()=>{const H=[];return{H,pousse:(c,i)=>{let k=H.length;H.push([c,i]);while(k){const p=k-1>>1;if(H[p][0]<=c)break;H[k]=H[p];k=p}H[k]=[c,i]},tire:()=>{const r=H[0],l=H.pop();if(H.length){let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[k]=H[c];k=c}H[k]=l}return r}}};
 // Le plus rapide (Dijkstra). juge donne pour chaque piste ou remontée un coefficient, 0 pour l'interdire ; fin, l'heure limite en secondes après le départ
 const chemin=(R,S,F,niv,juge,fin)=>{const{N,G}=R,D=new Float64Array(N.length).fill(1/0),V=new Array(N.length),{H,pousse,tire}=file(),but=new Set(F.map(f=>f[0]));
  const TR=new Float64Array(N.length);for(const[i,c]of S){D[i]=c;TR[i]=c;pousse(c,i)}
  while(H.length){const[c,i]=tire();if(c>D[i])continue;if(but.has(i)){const L=[];let j=i;while(V[j]){L.push([V[j][0],j,V[j][1],V[j][2]]);j=V[j][0]}return{t:TR[i],L:L.reverse()}}
   for(const[j,d,x]of G[i]){let k=1;if(x.x!=='m'){if(x.x==='p'&&x.c>niv)continue;k=juge(x);if(!k)continue;const f=fin(x);if(f!=null&&TR[i]+(x.x==='r'?ATTENTE:0)>f)continue}const n=c+d*k;if(n<D[j]){D[j]=n;TR[j]=TR[i]+d;V[j]=[i,x,d];pousse(n,j)}}}return null};
 // Les styles de trajet : « v » le plus rapide, 1 à 3 le plus possible de cette couleur, « d » le plus de descente
 const NOMST={v:'Le plus rapide',1:'Max de bleues',2:'Max de rouges',3:'Max de noires',d:'Max de descente'},stylesDe=n=>[...(n>0?[1,2,3].slice(0,n).map(String):[]),'d'];
 // Tous les chemins depuis le départ, ou vers l'arrivée (G retourné), en préférant ce que poids allège. M : temps, mètres de la couleur voulue, mètres des autres, descente
 const arbre=(R,G,S,st,poids,envers)=>{const n=R.N.length,D=new Float64Array(n).fill(1/0),V=new Array(n),M=[0,1,2,3].map(()=>new Float64Array(n)),{H,pousse,tire}=file();for(const[i,c]of S){D[i]=c;M[0][i]=c;pousse(c,i)}
  while(H.length){const[c,i]=tire();if(c>D[i])continue;for(const[j,d,x]of G[i]){const k=poids(x);if(!k)continue;const z=c+d*k;if(z>=D[j])continue;const p=x.x==='p',e=p?dist(R.N[i],R.N[j]):0,u=p&&String(x.c)===st;D[j]=z;V[j]=[i,x,d];M[0][j]=M[0][i]+d;M[1][j]=M[1][i]+(u?e:0);M[2][j]=M[2][i]+(p&&!u?e:0);M[3][j]=M[3][i]+(p?Math.max(0,(R.N[i][2]-R.N[j][2])*(envers?-1:1)):0);pousse(z,j)}}return{D,V,M}};
 const note=(st,t,u,a,h)=>st==='d'?h-t*.05:u-a-t*2,mesure=(R,r)=>{const m=[0,0,0,0],h=r.L.reduce((n,[a,b,x])=>{if(x.x!=='p')return n;m[x.c]+=dist(R.N[a],R.N[b]);return n+Math.max(0,R.N[a][2]-R.N[b][2])},0);return{pc:m,h}};
 // Le meilleur trajet d'un style : on essaie de passer par chaque point du réseau, sans reprendre deux fois la même piste, en une fois et demie le temps du plus rapide, plus 10 min
 const styler=(R,S,F,st,niv,juge,fin,vite)=>{if(!R.J){R.J=R.G.map(()=>[]);R.G.forEach((l,i)=>l.forEach(([j,d,x])=>R.J[j].push([i,d,x])))}
  const n=R.N.length,limite=vite.t*1.5+600,q=mesure(R,vite),k0=+st||0,assez=(u,tot)=>st==='d'||u>=q.pc[k0]+300&&u>=tot*.2,vaut=(t,q)=>note(st,t,q.pc[k0],q.pc.reduce((a,b)=>a+b,0)-q.pc[k0],q.h),seuil=vaut(vite.t,q)+(st==='d'?Math.max(100,q.h*.15):300),C=[],s0=new Set(S.map(x=>x[0])),but=new Set(F.map(x=>x[0]));
  for(const[aime,autre]of[[1,1],[.3,3]]){const poids=x=>x.x==='m'?1:x.x==='p'&&x.c>niv?0:juge(x)*(x.x==='r'?1:st==='d'||x.c===k0?aime:autre),a=arbre(R,R.G,S,st,poids),b=arbre(R,R.J,F,st,poids,true),vu=new Set();
   for(let i=0;i<n;i++){if(a.D[i]===1/0||b.D[i]===1/0)continue;const[t,u,o,h]=a.M.map((m,k)=>m[i]+b.M[k][i]);if(t>limite||!assez(u,u+o))continue;const p=note(st,t,u,o,h);if(p<seuil)continue;const c=Math.round(p*10);if(!vu.has(c)){vu.add(c);C.push([p,i,a,b])}}}
  C.sort((x,y)=>y[0]-x[0]);
  essai:for(const[,i,a,b]of C.slice(0,600)){let L=[],j=i;while(a.V[j]){const v=a.V[j];L.push([v[0],j,v[1],v[2]]);j=v[0]}L.reverse();j=i;while(b.V[j]){const v=b.V[j];L.push([j,v[0],v[1],v[2]]);j=v[0]}
   // Il commence au dernier passage près du départ et s'arrête dès qu'il est arrivé
   const z=L.findIndex(l=>but.has(l[1]));L=L.slice(0,z+1);j=L.length-1;while(j>0&&!s0.has(L[j][0]))j--;L=L.slice(Math.max(0,j));if(!L.length)continue;
   const pris=new Set();let h=S.find(x=>x[0]===L[0][0])?.[1]||0;for(let k=0;k<L.length;k++){const[u,w,x,d]=L[k];const c=x.x==='r'?x:Math.min(u,w)+'.'+Math.max(u,w);if(pris.has(c)&&x.x!=='m')continue essai;pris.add(c);if(x.x!=='m'){const f=fin(x);if(f!=null&&h+(x.x==='r'?ATTENTE:0)>f)continue essai}h+=d}
   const c={t:h,L},w=mesure(R,c);if(assez(w.pc[k0],w.pc.reduce((a,b)=>a+b,0))&&vaut(h,w)>=seuil)return c}return null};
 // Nœuds d'où partir ou arriver : ceux tout près, sinon les plus proches jusqu'à 400 m
 const autour=(R,q)=>{const L=R.N.map((n,i)=>[i,dist(q,n)]).filter(x=>x[1]<400).sort((a,b)=>a[1]-b[1]);const m=L[0]?.[1];return m==null?[]:L.filter(x=>x[1]<=Math.max(60,m+15)).map(([i,d])=>[i,d/PIED])};
 const nomDe=x=>x.n?(x.x==='r'?MONTE[MONTE[x.t]?x.t:'drag'][0].split(' (')[0]+' '+x.n:/^piste/i.test(x.n)?x.n:'Piste '+x.n):x.x==='r'?MONTE[MONTE[x.t]?x.t:'drag'][0].split(' (')[0]+' sans nom':`Piste ${NOMS[x.c]} sans nom`;
 // Étapes lisibles : les morceaux d'une même piste réunis, les bouts sans nom de moins de 150 m passés sous silence s'ils n'ont rien de spécial
 const etapes=(R,r,E)=>{const O=[];for(const[a,b,x,t]of r.L){const z=O[O.length-1],d=dist(R.N[a],R.N[b]);if(z&&(x.x==='m'?z.x.x==='m':z.x===x||x.x==='p'&&z.x.x==='p'&&z.x.n===x.n&&z.x.c===x.c)){z.l.push(R.N[b]);z.d+=d;z.t+=t}else O.push({x,d,t,l:[R.N[a],R.N[b]],...(x.x==='m'?{e:''}:E(x))})}return O};
 // k : le rang de l'étape lisible où mène chaque morceau, saut s'il n'est pas montré
 const lisibles=S=>{const V=[];for(const s of S){s.k=V.length;if(s.saut=s.x.x==='m'||s.x.x==='p'&&!s.x.n&&s.d<150)continue;const z=V[V.length-1];if(z&&z.x.x==='p'&&s.x.x==='p'&&z.x.n===s.x.n&&z.x.c===s.x.c){s.k--;z.d+=s.d;z.dz+=s.l[0][2]-s.l[s.l.length-1][2];if(s.e!==z.e)z.e=s.e==='f'||z.e==='f'?'f':s.e==='m'||z.e==='m'?'m':'?';continue}V.push({...s,dz:s.l[0][2]-s.l[s.l.length-1][2]})}return V};

 const liste=(B,e,t)=>{const N=B.filter(b=>b[1]===e).map(b=>b[0]);return N.length?t+N.join(', ')+'.':''},fermes=B=>[liste(B,'f','Fermé d’après la station : '),liste(B,'h','Fermé avant ton passage : ')].filter(Boolean).join(' ');
 // Un trajet passe souvent d'une station à la voisine : les bulletins de toutes celles du coin, chacun pour sa zone
 const autourDe=async(a,b)=>{await annuaire();const[x,y]=[MARGE,MARGE*1.4].map((m,i)=>[Math.min(a[i],b[i])-m,Math.max(a[i],b[i])+m]);return(await Promise.all(STATIONS.filter(s=>s.z.some(z=>z[0]<x[1]&&z[2]>x[0]&&z[1]<y[1]&&z[3]>y[0])).map(lireDirect))).filter(Boolean)};
 const lecteur=O=>{const K=new Map(O.map(o=>[o,mode(o)]));return(w,k)=>{const o=O.find(o=>dans(o.S,w.l[0])),m=K.get(o)||'rien';return{...etatDe(o,m,w,k),o,dir:m==='direct'}}};
 // Ce que le trajet doit à chaque bulletin : tous en direct, tous inconnus, ou mélangés. trou : une partie sans bulletin
 const parcouru=X=>{const V=X.filter(s=>s.x.x!=='m'),Q=[...new Set(V.map(s=>s.o).filter(Boolean))],K=new Set(Q.map(mode));return{Q,trou:V.some(s=>!s.o),m:!K.size?'rien':K.size===1?[...K][0]:'mixte'}};
 // ----- Calcul -----
 const calculer=async muet=>{if(!A||!B)return peindre();if(!muet)arreter();const me=++tour;if(dist(A.q,B.q)<120){T=null;etat='Le départ et l’arrivée sont au même endroit.';v++;tracer();return peindre()}if(dist(A.q,B.q)>25000){T=null;etat='C’est trop loin : 25 km au plus entre le départ et l’arrivée.';v++;tracer();return peindre()}
  etat='…';peindre();let R;try{const[r,o]=await Promise.all([reseau(A,B),autourDe(A.q,B.q)]);R=r;if(me===tour){O=o;luO=Date.now()}}catch{if(me===tour){T=null;etat='Les pistes ou le relief n’ont pas pu être lus. Vérifie le réseau.';v++;tracer();peindre()}return}if(me!==tour)return;
  const lu=lecteur(O),vu=new Map(),E=x=>{if(!vu.has(x))vu.set(x,lu(x.w,x.x));return vu.get(x)},S=R?autour(R,A.q):[],F=R?autour(R,B.q):[],d=new Date(),h0=d.getHours()*3600+d.getMinutes()*60,juge=x=>({f:0,m:1.4,'?':1.15})[E(x).e]??1,fin=x=>E(x).dir&&E(x).fin!=null?E(x).fin*60-h0:null;
  T=null;PP=[];etat='';if(!S.length||!F.length)etat=(S.length?'L’arrivée':'Le départ')+' est à plus de 400 m d’une piste ou d’une remontée.';
  else{const r=chemin(R,S,F,max,juge,fin),libre=O.every(o=>mode(o)==='rien')?r:chemin(R,S,F,max,()=>1,()=>null);
   // Ce qui ferme le chemin habituel : c'est ce qui explique un détour
   const bloque=libre?[...new Map(libre.L.map(l=>l[2]).filter(x=>x.x!=='m'&&(E(x).e==='f'||fin(x)!=null&&fin(x)<libre.t)).map(x=>[nomDe(x),E(x)])).entries()].map(([n,e])=>[n,e.e==='f'?'f':'h']):[];
   if(r){const fiche=(st,r)=>{const X=etapes(R,r,E);return{sts:[st],X,V:lisibles(X),t:r.t,...parcouru(X),bloque:st==='v'?bloque:[],...mesure(R,r),d:X.reduce((n,s)=>n+(s.x.x==='p'?s.d:0),0),n:new Set(X.filter(s=>s.x.x==='r').map(s=>s.x)).size}},vus=new Map();
    for(const st of['v',...stylesDe(max)]){const c=st==='v'?r:styler(R,S,F,st,max,juge,fin,r);if(!c)continue;const k=c.L.map(l=>l[1]).join();if(vus.has(k))vus.get(k).sts.push(st);else{const p=fiche(st,c);vus.set(k,p);PP.push(p)}}
    T=PP.find(p=>p.sts.includes(style))||PP[0]}
   else{let plus='';for(let n=max+1;n<4&&!plus;n++)if(chemin(R,S,F,n,juge,fin))plus=` Il en existe un en acceptant les ${NOMS[n]}s.`;etat=(bloque.length?`Pas de trajet en ce moment. ${fermes(bloque)}`:`Pas de trajet trouvé sans dépasser les ${NOMS[max]}s.`)+plus}}
  v++;tracer();if(!T)court=false;if(muet)return;peindre();if(T)cadrer()};

 // ----- Sur la carte -----
 const lignesT=()=>(T?.X||[]).map(s=>[s.l,s.x.x==='p'?TEINTE[s.x.c]:FONCE,s.x.x]);
 const tracer=()=>{gT.clearLayers();STA.pale();mirror();if(three)return;const o={renderer:kc,interactive:false,smoothFactor:1},D=lignesT();if(D.length)L.polyline(D.map(d=>d[0]),{...o,color:'#fff',weight:11}).addTo(gT);for(const[l,c,x]of D)L.polyline(l,{...o,color:c,weight:x==='r'?4.5:6,...(x==='m'?{dashArray:'2 7',weight:4}:{})}).addTo(gT);
  for(const[p,k]of[[B,'ski-arr'],[A,'ski-dep']])if(p&&(T||ouvert))L.marker(p.q,{pane:'aski',interactive:false,keyboard:false,zIndexOffset:k==='ski-dep'?1000:0,icon:L.divIcon({className:'epi '+k,iconSize:[EPI.w,EPI.h],iconAnchor:[EPI.w/2,EPI.h-3],html:EPI.svg(k)})}).addTo(gT)};
 // En 3D, le relief décale le tracé de plusieurs centaines de pixels : on corrige jusqu'à ce qu'il tienne dans la place libre, sauf si le doigt a bougé la carte
 let cad=0;const ajuster=(id,z,n)=>{if(id!==cad||!T||!three||!n||G?.suivi)return;const p=T.X.flatMap(s=>s.l),P=p.filter((_,i)=>i%Math.ceil(p.length/80)===0||i===p.length-1).map(q=>gl.project([q[1],q[0]])),X=P.map(q=>q.x),Y=P.map(q=>q.y),a=Math.min(...X),b=Math.max(...X),c=Math.min(...Y),d=Math.max(...Y);if(![a,b,c,d].every(isFinite))return;
  const dz=Math.max(-.8,Math.min(1,Math.log2(Math.min((z[1]-z[0])/Math.max(b-a,1),(z[3]-z[2])/Math.max(d-c,1))))),m=Math.min(1,2**dz),dx=((a+b)-(z[0]+z[1]))/2,dy=((c+d)-(z[2]+z[3]))/2;if(Math.abs(dz)<.15&&Math.hypot(dx,dy)<20)return;const o=gl.project(gl.getCenter());gl.easeTo({center:gl.unproject([o.x+dx/m*.95,o.y+dy/m*.9]),zoom:Math.min(15,gl.getZoom()+dz),duration:400});gl.once('moveend',()=>ajuster(id,z,n-1))};
 const cadrer=()=>{const b=L.latLngBounds(T.X.flatMap(s=>s.l.map(q=>[q[0],q[1]]))),etroit=innerWidth<800,h=G?120+($('enr').hidden?0:92):etroit?$('kl').offsetHeight+40:40,g=etroit||G?34:480,t=G?$('gui').offsetTop+$('gui').offsetHeight+24:court?50:130;if(three){const id=++cad,z=[g,innerWidth-(G?70:50),t+30,innerHeight-Math.min(h,innerHeight-260)];gl.fitBounds([[b.getWest(),b.getSouth()],[b.getEast(),b.getNorth()]],{padding:{top:t,bottom:Math.min(h,innerHeight-260),left:g,right:G?70:50},maxZoom:15,pitch:40,duration:900});for(const e of['moveend','idle'])gl.once(e,()=>ajuster(id,z,4))}else map.fitBounds(b,{paddingTopLeft:[g,t],paddingBottomRight:[G?76:34,h],maxZoom:16})};

 // ----- Le panneau -----
 const min=t=>{const n=Math.max(1,Math.round(t/60));return n<60?`${n} min`:`${Math.floor(n/60)} h ${String(n%60).padStart(2,'0')}`},hm=n=>`${Math.floor(n/60)} h ${String(n%60).padStart(2,'0')}`,heureDe=t=>{const d=new Date(t);return hm(d.getHours()*60+d.getMinutes())},km=d=>d<950?`${nf.format(Math.round(d/10)*10)} m`:`${nk.format(d/1000)} km`;
 const effacer=()=>{tour++;arreter();presse=false;court=false;A=B=T=O=null;PP=[];etat=choix='';ouvert=false;v++;tracer();panel('');document.body.classList.remove('pin','skv')};
 const dit1=o=>{const m=mode(o),h=minutes(Date.now()),j=new Date(o.maj).toDateString()===new Date().toDateString()?'':'hier ',a=j+heureDe(o.maj);return o.nom+' : '+(m==='rien'?'dernier relevé trop ancien, ouvertures inconnues.':m==='direct'?`ouvertures ${o.prevu.r?'prévues aujourd’hui, relevées':'relevées'} à ${a}${depuis(o)}.`:h>=heures(o)[0]&&h<heures(o)[1]-30?`dernier relevé avant l’ouverture (${a}), seules les fermetures annoncées comptent.`:`domaine fermé en ce moment. Trajet préparé avec les seules fermetures annoncées (${a}).`)};
 const source=()=>{const Q=T?T.Q:(O||[]).filter(o=>[A,B].some(p=>p&&dans(o.S,p.q)));return Q.length?Q.map(dit1).join(' ')+(T?.trou?' Ailleurs sur le trajet, ouvertures inconnues.':''):'Ouvertures du jour inconnues ici : vérifie-les auprès de la station.'};
 // Les trajets proposés, à toucher pour changer
 const cartes=()=>el('div',{className:'pps',role:'group','aria-label':'Trajets possibles'},...PP.map(p=>{const tot=p.pc.reduce((a,b)=>a+b,0)||1,g=el('i',{role:'img','aria-label':p.pc.map((d,i)=>d/tot<.005?'':`${Math.round(d/tot*100)} % de ${NOMS[i]}s`).filter(Boolean).join(', ')},...p.pc.map((d,i)=>{const e=el('u',{});e.style.cssText=`flex:${d} 0 0;background:${TEINTE[i]}`;return d?e:''}).filter(Boolean));return el('button',{type:'button','aria-pressed':String(p===T),onclick:()=>{T=p;style=p.sts[0];store.set('ski.style',style);v++;tracer();peindre();cadrer()}},el('small',{},p.sts.map((k,i)=>i?NOMST[k].replace('Max ',''):NOMST[k]).join(' et ')),el('b',{},min(p.t)),g,el('small',{},`${nf.format(Math.round(p.h/10)*10)} m de descente`))}));
 const actions=b=>el('div',{className:'act2'},b,el('button',{type:'button',className:'bt',onclick:partir},'C’est parti'));
 // Le trajet en entier sur la carte, et le choix en bas de l'écran
 // La couleur à ne pas dépasser se change aussi sans ouvrir le détail
 const niv=()=>el('div',{className:'nv4',role:'group','aria-label':'Couleur à ne pas dépasser'},...NOMS.map((n,i)=>{const b=el('button',{type:'button','aria-pressed':String(i===max),onclick:()=>{max=i;store.set('ski.max',String(i));calculer()}},el('i',{}),n[0].toUpperCase()+n.slice(1));b.firstChild.style.background=TEINTE[i];return b}));
 const apercu=()=>{FICHE=['aller court',()=>{if(!T)return;court=true;montrer()}];const x=croix();x.onclick=effacer;const c=cartes(),g=$('kl').querySelector('.pps.apr')?.scrollLeft||0;c.classList.add('apr');$('kl').classList.remove('long');$('kl').replaceChildren(x,el('h2',{},'Vers '+B.n),el('small',{className:'cou'},'Couleur à ne pas dépasser'),niv(),c,...(T.bloque.length?[el('p',{className:'vi'},'Trajet adapté. '+fermes(T.bloque))]:[]),el('small',{},source()),actions(el('button',{type:'button',className:'b2',onclick:()=>{court=false;peindre();$('kl').scrollTop=0;cadrer()}},'Voir le détail')));$('kl').hidden=false;c.scrollLeft=g;const s=c.querySelector('[aria-pressed=true]');if(s&&(s.offsetLeft<c.scrollLeft||s.offsetLeft+s.offsetWidth>c.scrollLeft+c.clientWidth))c.scrollLeft=s.offsetLeft-8;document.body.classList.add('pin')};
 const peindre=()=>{if(!ouvert||choix||presse)return;document.body.classList.toggle('skv',court&&!!T);if(court&&T)return apercu();{const a=A,b=B;FICHE=T?['aller détail',()=>{if(!T)return;court=false;montrer()}]:['aller',()=>{tour++;A=a;B=b;T=null;PP=[];etat='';court=false;v++;montrer()}]}const lieu=(k,t,p,vide)=>{const b=el('button',{type:'button',className:'kb',onclick:()=>pointer(k)},el('span',{},el('small',{},t),el('b',{},p?.n||vide)));return b};
  const x=croix();x.onclick=effacer;
  const S=[];if(etat==='…')S.push(el('small',{},'Calcul du trajet…'));else if(etat)S.push(el('p',{className:'vi',role:'status'},etat));
  if(T){const d=new Date(Date.now()+T.t*1000);S.push(el('div',{className:'st'},...[['Temps estimé',min(T.t)],...(T.m==='direct'?[['Arrivée vers',heureDe(d)]]:[]),['À ski',km(T.d)],...(T.m==='direct'?[]:[['Remontées',String(T.n)]])].map(([a,b])=>el('div',{},el('small',{},a),el('b',{},b)))));
   if(PP.length>1)S.unshift(el('small',{className:'cou'},'Trajets possibles'),cartes());S.unshift(actions(el('button',{type:'button',className:'b2',onclick:()=>{court=true;peindre();cadrer()}},'Voir sur la carte')));
   const sans=stylesDe(max).filter(k=>!PP.some(p=>p.sts.includes(k))).map(k=>k==='d'?'de descente':`de ${NOMS[k]}s`);if(sans.length)S.push(el('small',{},`Pas de trajet avec nettement plus ${sans.join(' ou ')} sans trop rallonger.`));
   S.push(el('small',{},source()));if(T.bloque.length)S.push(el('p',{className:'vi'},'Trajet adapté. '+fermes(T.bloque)));
   S.push(el('ol',{className:'ets','aria-label':'Étapes'},...T.V.map(s=>{const i=el('i',{}),r=s.x.x==='r',D=[r?'':`${s.x.n?NOMS[s.x.c][0].toUpperCase()+NOMS[s.x.c].slice(1)+', ':''}${km(s.d)}, ${nf.format(Math.max(0,Math.round(s.dz)))} m de descente`,s.e==='m'?s.m?s.m[0]+s.m.slice(1).toLowerCase():'Ouverte en partie':s.e==='?'&&T.m!=='rien'?s.s?'Pas confirmée':'État inconnu':'',s.dir&&r&&s.fin?`Ferme à ${hm(s.fin)}`:''].filter(Boolean).join('. ');if(r)i.innerHTML=AD(MONTE[MONTE[s.x.t]?s.x.t:'drag'][1]);else i.style.background=TEINTE[s.x.c];return el('li',{className:r?'r':'p'},i,el('span',{},el('b',{},nomDe(s.x)),...(D?[el('small',{},D)]:[])))})));
   S.push(el('button',{type:'button',className:'lr',onclick:()=>gpx(`Ski vers ${B.n}`,[],[{name:`Ski vers ${B.n}`,act:'piste',pts:T.X.flatMap((s,i)=>i?s.l.slice(1):s.l).map(q=>[q[0],q[1],Math.round(q[2])])}])},'Télécharger le trajet (GPX)'));
   S.push(el('small',{},'Temps : 20 km/h sur les pistes, 4 min d’accès et d’attente par remontée. La signalisation et les pisteurs passent toujours avant l’appli.'))}
  const h=$('kl').hidden?0:$('kl').scrollTop;$('kl').classList.add('long');$('kl').replaceChildren(x,el('h2',{},'Aller à ski'),el('div',{className:'dea'},lieu('a','Départ',A,'Choisir sur la carte'),lieu('b','Arrivée',B,'Choisir sur la carte')),...(A?.n==='Ma position'?[]:[el('button',{type:'button',className:'lk',onclick:moi},'Partir de ma position')]),el('small',{className:'cou'},'Couleur à ne pas dépasser'),niv(),...S,...(A&&B&&!T&&etat!=='…'?[el('small',{},source())]:[]));$('kl').hidden=false;$('kl').scrollTop=h;document.body.classList.add('pin')};
 const montrer=()=>{MESURE.vu('ski');presse=false;document.body.classList.remove('skv');panel('');ouvert=true;choix='';peindre();tracer()};
 const pointer=k=>{choix=k;court=false;panel('');document.body.classList.remove('pin','skv');if(map.getZoom()<13)map.setZoom(13);say(k==='a'?'Touche la piste ou la remontée d’où tu pars.':'Touche la piste ou la remontée où tu vas.',0,['Annuler',()=>{choix='';A||B?montrer():effacer()}])};
 const moi=()=>{if(!navigator.geolocation)return say('Position indisponible dans ce navigateur.',5000);say('Recherche de ta position…');ICI.une(p=>{say('');if(!ouvert)return;A={q:[p.coords.latitude,p.coords.longitude],n:'Ma position'};court=true;B?calculer():(tracer(),peindre())},()=>say('Position refusée ou introuvable. Choisis le départ sur la carte.',6000),{enableHighAccuracy:true,timeout:15000})};
 // Le plus proche bout d'une remontée, ou l'endroit touché sur une piste
 const poser=(k,o,q)=>{const l=o.lines[0],r=o.x==='r';let p=q;if(r)p=dist(q,l[0])<=dist(q,l[l.length-1])?l[0]:l[l.length-1];else{let m=1/0;for(const z of o.lines)for(const w of dense(z,20)){const d=dist(q,w);if(d<m){m=d;p=w}}}
  const n=r?`${MONTE[o.k][0].split(' (')[0]} ${o.n||'sans nom'}`:o.n?/^piste/i.test(o.n)?o.n:`Piste ${o.n}`:o.c?`Piste ${o.c[0]}`:'Piste sans nom',t={q:p,n};k==='a'?A=t:B=t};
 // Un toucher pendant le choix d'un départ ou d'une arrivée
 const clic=e=>{if(!choix)return false;const o=STA.sous(e);if(!o){say('Touche une piste ou une remontée. Zoome si besoin.',0,['Annuler',()=>{choix='';A||B?montrer():effacer()}]);return true}poser(choix,o,[e.latlng.lat,e.latlng.lng]);choix='';say('');ouvert=true;if(A&&B)court=true,montrer(),calculer();else if(B)montrer(),moi();else montrer();return true};
 // Toucher le trajet rouvre son panneau
 const rouvrir=e=>{if(!T||G||!$('kl').hidden)return false;const n=256*2**map.getZoom(),q=norm([e.latlng.lng,e.latlng.lat]).map(x=>x*n);if(ecart({lines:T.X.map(s=>s.l)},q,n,14)>14)return false;montrer();return true};
 // Depuis la fiche d'une piste ou d'une remontée : on part aussitôt vers son départ. Le panneau ne s'ouvre que s'il y a un choix à faire
 const vers=(o,haut,fin)=>{effacer();poser('b',o,haut);if(fin)B.n+=', arrivée';ouvert=presse=true;say('Recherche de ta position…',0,['Annuler',()=>{effacer();say('')}]);const b=B,suite=()=>presse&&B===b,rate=()=>{montrer();say('Position refusée ou introuvable. Choisis le départ sur la carte.',6000)};
  if(!navigator.geolocation)return rate();
  ICI.une(async p=>{if(!suite())return;A={q:[p.coords.latitude,p.coords.longitude],n:'Ma position'};if(dist(A.q,B.q)<120){effacer();return say('Tu y es déjà, à moins de 120 m.',5000)}
   say('Calcul du trajet…',0,['Annuler',()=>{effacer();say('')}]);await calculer();if(!suite())return;say('');if(!T)return montrer();presse=false;partir();
   // Lancé sans passer par l'aperçu : ce qu'on ne sait pas des ouvertures se dit ici
   const m=[T.bloque.length?'Trajet adapté. '+fermes(T.bloque):'',T.m==='direct'&&!T.trou&&!T.Q.some(o=>o.prevu.r)?'':source()].filter(Boolean).join(' ');if(G&&m)say(m,12000)},()=>{if(suite())rate()},{enableHighAccuracy:true,timeout:15000})};
 // ----- C'est parti : le guidage, étape par étape, d'après le GPS -----
 const LOIN=80,projeter=(q,a,b)=>{const c=Math.cos(q[0]*rad),x=(b[1]-a[1])*c,y=b[0]-a[0],u=(q[1]-a[1])*c,w=q[0]-a[0],n=x*x+y*y,k=n?Math.max(0,Math.min(1,(u*x+w*y)/n)):0;return[k,dist(q,[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])]};
 // Le trajet à plat : chaque segment sait où il commence, en mètres et en secondes, et à quelle étape il mène
 const derouler=()=>{const Q=[],F=[];let d=0,t=0;for(const s of T.X)for(let j=1;j<s.l.length;j++){const a=s.l[j-1],b=s.l[j],e=dist(a,b),z=s.t*(s.d?e/s.d:1);Q.push({a,b,d,e,t,z,k:s.k,saut:s.saut});d+=e;t+=z;if(!s.saut)F[s.k]=d}return{Q,F,d,t}};
 const ecran=$('gui');let G1,G2,G3,G4,G5,G6,G7,G8,G9;
 const batir=()=>{if(G1)return;G1=el('i',{'aria-hidden':'true'});G2=el('small',{});G3=el('b',{});G4=el('small',{});G5=el('small',{});G6=el('button',{type:'button',className:'b2',onclick:()=>{if(!G)return;G.suivi=!G.suivi;G.suivi?suivre(true):cadrer();afficher()}});G7=croix();G8=el('button',{type:'button',className:'b2',onclick:()=>G&&reprendre('')},'Partir d’ici');G9=el('p',{className:'vi'});
  G7.setAttribute('aria-label','Arrêter le guidage');G7.onclick=()=>{arreter();montrer();cadrer()};
  ecran.append(el('div',{className:'g1'},G1,el('span',{role:'status'},G2,G3,G4),G7),G9,G5,el('div',{className:'g2'},G6,G8));};
 const hauteur=()=>document.body.style.setProperty('--hg',ecran.offsetHeight+'px');
 const afficher=()=>{if(!G)return;const g=G,s=g.Q[g.i],V=T.V,k=Math.min(s.k,V.length-1),e=V[k],r=e?.x.x==='r',reste=Math.max(0,g.t-s.t-s.z*g.f),long=g.d-g.p,vieux=g.vu&&Date.now()-g.vu>20000;
  let haut='',nom=e?nomDe(e.x):B.n,bas='';if(!g.vu){haut='Recherche du GPS…';bas=g.flou?'Position trop imprécise pour l’instant':''}
  else if(g.avant){haut='Rejoins le trajet';bas=`À ${km(g.ecart)} de toi, à vol d’oiseau`}
  else if(g.hors){haut='Tu t’éloignes du trajet';bas=g.loin?`Il est à ${km(g.loin)}, à vol d’oiseau`:''}
  else if(s.k>=V.length){haut='Rejoins l’arrivée';nom=B.n;bas=`Encore ${km(long)}`}
  else if(s.saut){haut='Rejoins';bas=`Dans ${km(Math.max(10,g.debut(k)-g.p))}`}
  else{const m=g.F[k]-g.p,n=V[k+1];haut=r?(e.d-m>40?'Tu es sur':'Prends'):'Suis';bas=(r?e.d-m>40?'En haut : ':'Puis ':`Dans ${km(Math.max(10,m))} : `)+(n?nomDe(n.x):'arrivée')}
  G2.textContent=haut;G3.textContent=nom;G4.textContent=bas;if(g.k!==k){if(g.k!=null&&!g.avant)navigator.vibrate?.([80,60,80]);g.k=k}
  G1.className=r?'r':'p';if(r){const n=MONTE[MONTE[e.x.t]?e.x.t:'drag'][1];if(g.ic!==n)G1.innerHTML=AD(n);g.ic=n;G1.style.background=''}else{g.ic='';G1.textContent='';G1.style.background=e?TEINTE[e.x.c]:FONCE}
  G5.textContent=vieux?'Signal GPS perdu. Dernière position connue.':[`Encore ${min(reste)}`,`arrivée vers ${heureDe(Date.now()+reste*1000)}`].join(', ')+'.'+(r&&!g.avant&&e.dir&&e.fin?` La remontée ferme à ${hm(e.fin)}.`:'');
  G9.textContent=g.mot;G9.hidden=!g.mot;G6.textContent=g.suivi?'Voir tout le trajet':'Me suivre';G8.hidden=!(g.avant&&g.vu&&g.ecart>LOIN&&g.ecart<8000);hauteur();if(g.vu)annoncer(g,`${haut} : ${nom}`,vieux?'Signal GPS perdu. Dernière position connue.':[bas&&bas+'.',g.intro?'':g.mot,`Fin du trajet vers ${heureDe(Date.now()+reste*1000)}.`].filter(Boolean).join(' '))};
 const suivre=net=>{if(!G?.q||!G.suivi||tracing||!$('prof').hidden||!$('kl').hidden)return;if(net)return void map.setView(G.q,Math.max(15,Math.min(17,map.getZoom())));const p=map.latLngToContainerPoint(G.q),s=map.getSize();if(Math.abs(p.x-s.x/2)>s.x*.2||Math.abs(p.y-s.y/2)>s.y*.14)map.panTo(G.q)};
 const libre=()=>{cad++;if(G?.suivi){G.suivi=false;afficher()}};map.on('dragstart',libre);
 const dire=(t,ms=20000,intro)=>{if(!G)return;G.mot=t;G.intro=intro;const g=G;clearTimeout(g.dt);if(ms)g.dt=setTimeout(()=>{if(G===g){g.mot='';afficher()}},ms);afficher()};
 // Où en est-on ? Le point du trajet le plus proche, sans sauter plus loin que ce que permet le temps passé
 const situer=(q,t,partout)=>{const g=G,loin=g.avant||partout?1/0:g.p+100+18*Math.max(1,(t-g.t1)/1000),pres=g.avant||partout?-1:g.p-150;let m=null;g.Q.forEach((s,i)=>{if(s.d+s.e<pres||s.d>loin)return;const[k,d]=projeter(q,s.a,s.b),n=d+(g.avant?s.d*.002:Math.abs(s.d+k*s.e-g.p)*.02);if(!m||n<m.n)m={n,d,i,k,p:s.d+k*s.e}});return m};
 const recu=(q,acc,t)=>{const g=G;if(!g)return;if(acc>100){g.flou=true;return afficher()}const premier=!g.vu;g.vu=Date.now();g.q=q;ICI.poser(q,acc);
  const tol=Math.max(LOIN,Math.min(acc,60)+40);let m=situer(q,t);
  // Au réveil de l'écran, le téléphone peut redonner d'abord l'ancienne position : pendant une minute, puis avant tout nouveau calcul, on cherche sur le trajet entier
  if(!(m&&m.d<=tol)&&(Date.now()<(g.reveil||0)||g.hors>=2)){const n=situer(q,t,true);if(n&&n.d<=tol)m=n}const pres=m&&m.d<=tol;
  g.loin=m?.d;if(pres){if(g.fixe){g.fixe=false;g.mot=''}g.avant=false;g.hors=0;g.i=m.i;g.f=m.k;g.p=m.p;g.t1=t}else if(g.avant&&m){g.ecart=m.d;g.i=m.i;g.f=m.k;g.p=m.p}
  // Trois positions de suite loin du trajet, sur 10 secondes au moins : on recalcule d'ici
  else if(!g.hors){g.hors=1;g.th=t}else if(++g.hors>=3&&t-g.th>=10000&&Date.now()>(g.pas||0)){g.hors=0;reprendre('Tu as quitté le trajet. En voici un nouveau.');return}
  if(!g.avant&&(g.d-g.p<40||g.d-g.p<300&&dist(q,B.q)<40)){const n=B.n;
   // Téléphone verrouillé : l'arrivée reste affichée une minute
   if(document.hidden&&g.w!=null){g.fini=true;poster(g,'Tu es arrivé',n+'.').finally(()=>setTimeout(()=>lacher(g),6e4))}arreter();navigator.vibrate?.([200,100,200]);effacer();return say(`Tu es arrivé : ${n}.`,8000)}
  afficher();suivre(premier)};
 // Un nouveau trajet depuis la position, en gardant l'ancien s'il n'y en a pas d'autre
 const reprendre=async mot=>{const g=G;if(!g?.q||g.occupe)return;g.occupe=true;const av=[A,T,PP,O];A={q:g.q,n:'Ma position'};await calculer(true);if(G!==g)return;g.occupe=false;g.pas=Date.now()+30000;
  if(!T){const e=etat;[A,T,PP,O]=av;etat='';v++;tracer();g.fixe=true;return dire('Pas de nouveau trajet d’ici : '+e[0].toLowerCase()+e.slice(1),0)}placer(g);dire(mot);if(g.suivi)suivre();else cadrer()};
 const placer=g=>{Object.assign(g,derouler(),{i:0,f:0,p:0,k:null,avant:true,ecart:0,hors:0,t1:Date.now()});g.debut=k=>{const s=g.Q.find(s=>s.k===k&&!s.saut);return s?s.d:g.d};if(g.q){const m=situer(g.q,Date.now());if(m){g.avant=m.d>LOIN;g.ecart=m.d;g.i=m.i;g.f=m.k;g.p=m.p}}};
 // Toutes les 5 minutes et au réveil : une étape à venir fermée, ou qui le sera avant d'y arriver, demande un autre trajet. Les ouvertures, elles, ne sont relues que toutes les 30 minutes
 const relire=async()=>{const g=G,t=T,Q=t?STATIONS.filter(s=>t.X.some(e=>e.x.x!=='m'&&dans(s,e.x.w.l[0]))):[];if(!g||!Q.length||document.hidden&&!window.Native||g.occupe||Date.now()-g.vu<6e4)return;g.vu=Date.now();let N=[];if(Date.now()-g.lu>=RELIT){g.lu=Date.now();N=(await Promise.all(Q.map(lireDirect))).filter(Boolean);if(!N.length)g.lu=Date.now()-RELIT+3e5;if(G!==g||T!==t||g.occupe)return}O=[...N,...(O||[]).filter(o=>!N.some(n=>n.id===o.id))];T.Q=O.filter(o=>Q.some(s=>s.id===o.id));T.trou=T.X.some(e=>e.x.x!=='m'&&!O.some(o=>dans(o.S,e.x.w.l[0])));const lu=lecteur(O),d=new Date(),h=d.getHours()*60+d.getMinutes(),i0=g.Q[g.i],t0=i0.t+i0.z*g.f;
  for(const s of T.X){if(s.x.x==='m'||s.k<i0.k||s.k===i0.k&&!i0.saut&&(s.x.x==='p'||i0.e*g.f>40))continue;const e=lu(s.x.w,s.x.x),q=g.Q.find(z=>z.a===s.l[0]),tard=e.dir&&e.fin!=null&&q&&h+(q.t-t0)/60>e.fin;if(e.e!=='f'&&!tard||g.dits.has(s.x))continue;g.dits.add(s.x);const n=nomDe(s.x);return reprendre(`${n} ${e.e==='f'?'est annoncé comme fermé par la station':'ferme avant ton passage'}. Voici un autre trajet.`)}};
 const veiller=async()=>{const g=G;if(!g||document.hidden)return;if(window.Native){if(!g.dit){g.dit=true;dire('Le balisage et les pisteurs passent avant l’appli. Regarde l’écran à l’arrêt. Tu peux verrouiller le téléphone : '+(service()?'la consigne s’affiche dans une notification, sans bruit.':'ta position reste suivie, sans bruit.'),12000,true)}return}let w=null;try{w=await navigator.wakeLock?.request('screen')}catch{}if(G!==g)return void w?.release?.();g.verrou=w;if(!g.dit){g.dit=true;dire('Le balisage et les pisteurs passent avant l’appli. Regarde l’écran à l’arrêt. '+(w?'Il reste allumé : verrouillé, le guidage se met en pause.':'Garde-le allumé : s’il s’éteint, le guidage se met en pause.'),12000)}};
 document.addEventListener('visibilitychange',()=>{if(G&&!document.hidden){G.reveil=Date.now()+6e4;if(!window.Native)ecouter(G);veiller();relire();afficher();suivre()}});
 // Relancé à chaque retour sur la page : après un écran verrouillé, certains téléphones ne donnent plus la position
 // Dans l'appli Android, le suivi passe par le service de l'enregistrement, qui continue téléphone verrouillé
 const refus=g=>{if(G!==g)return;arreter();montrer();say('Le guidage a besoin de ta position. Autorise-la, puis recommence.',7000,window.Native?.reglages?['Ouvrir les réglages',()=>Native.reglages()]:null)};
 const place=(g,la,lo,acc)=>{
  // Arrivé, téléphone verrouillé : Android retarde les minuteries des pages cachées, la position suivante coupe donc aussi le suivi
  if(g.fini&&Date.now()-g.tp>6e4)lacher(g);if(G!==g)return;recu([la,lo],acc??50,Date.now());if(Date.now()-g.vu>=3e5)relire()};
 // La consigne sur l'écran verrouillé : la notification du suivi montre le texte de l'écoute la plus récente. On ouvre donc la nouvelle avant de fermer l'ancienne, pour que le suivi ne s'arrête jamais
 const service=()=>window.Native&&window.Capacitor?.Plugins?.BackgroundGeolocation;
 const poster=async(g,titre,texte)=>{const S=service();if(!S||g.poste)return;g.poste=true;g.titre=titre;g.texte=texte;g.tp=Date.now();try{const id=await S.addWatcher({backgroundTitle:titre,backgroundMessage:texte,requestPermissions:true,stale:false,distanceFilter:0},(l,e)=>{if(e){if(e.code==='NOT_AUTHORIZED')refus(g)}else if(l)place(g,l.latitude,l.longitude,l.accuracy)}),av=g.w;g.w=id;if(av!=null)S.removeWatcher({id:av}).catch(()=>{});if(G!==g&&!g.fini)lacher(g)}catch{if(g.w==null&&G===g)parNative(g)}finally{g.poste=false}};
 const lacher=g=>{const S=service();if(S&&g.w!=null)S.removeWatcher({id:g.w}).catch(()=>{});g.w=null};
 // Une nouvelle consigne part tout de suite ; la distance seule, toutes les 20 s au plus
 const annoncer=(g,titre,texte)=>{if(g.w==null||titre===g.titre&&(texte===g.texte||Date.now()-g.tp<20000))return;poster(g,titre,texte)};
 const parNative=g=>Native.suivre(c=>place(g,c.la,c.lo,c.acc),code=>{if(code==='NOT_AUTHORIZED')refus(g)}).then(s=>{G===g?g.stop=s:s()}).catch(()=>refus(g));
 const ecouter=g=>{if(window.Native?.suivre){service()?poster(g,'Guidage à ski','Recherche du GPS…'):parNative(g);setTimeout(()=>G===g&&Native.notifications?.(),2500);return}if(g.id!=null)navigator.geolocation.clearWatch(g.id);g.id=navigator.geolocation.watchPosition(p=>{if(G===g)recu([p.coords.latitude,p.coords.longitude],p.coords.accuracy??50,Date.now())},e=>{if(e.code===1)refus(g)},{enableHighAccuracy:true,maximumAge:0,timeout:30000})};
 const partir=()=>{if(!T)return;MESURE.vu('dir');if(!navigator.geolocation&&!window.Native)return say('Position indisponible dans ce navigateur.',5000);arreter();ouvert=false;court=true;panel('');document.body.classList.remove('pin','skv');
  batir();const g=G={suivi:true,mot:'',dits:new Set(),lu:luO,vu:Date.now()-luO>=RELIT?0:Date.now()};placer(g);store.set('ski.guide',JSON.stringify({B,t:Date.now()}));ecran.hidden=false;document.body.classList.add('gui');afficher();cadrer();
  ecouter(g);
  g.tic=setInterval(()=>{if(G!==g)return;if(!document.hidden||g.w!=null)afficher();if(Date.now()-g.vu>=3e5)relire()},5000);veiller()};
 const arreter=()=>{if(!G)return;const g=G;G=null;g.stop?.();if(!g.fini)lacher(g);if(g.id!=null)navigator.geolocation.clearWatch(g.id);clearInterval(g.tic);clearTimeout(g.dt);g.verrou?.release?.();store.set('ski.guide','');ecran.hidden=true;document.body.classList.remove('gui')};
 // Page rechargée pendant un guidage de moins de 3 heures : on propose de le reprendre
 setTimeout(()=>{let g=null;try{g=JSON.parse(store.get('ski.guide')||'null')}catch{}if(!g?.B||Date.now()-g.t>3*36e5)return void(g&&store.set('ski.guide',''));if(ouvert||tracing||G)return;say(`Guidage interrompu vers ${g.B.n}.`,15000,['Reprendre',()=>{store.set('ski.guide','');A=null;B=g.B;ouvert=true;court=true;montrer();moi()}])},2500);
 return{clic,rouvrir,vers,etat:etat1,ouverture,plan,lignes:lignesT,get bouts(){return T?[[B.q,'ski-arr'],[A.q,'ski-dep']]:[]},refaire:()=>{tracer();if(G){if(!G.suivi)cadrer();return}if(T&&ouvert&&!$('kl').hidden){cadrer();if(three)gl.once('idle',()=>{if(three&&T&&ouvert)cadrer()})}},effacer,libre,get v(){return v},get choisit(){return!!choix},get attend(){return presse?'position':choix||(ouvert&&etat==='…'?'calcul':'')},
  // « Retour » quitte le trajet, sauf pendant le guidage
  quitter:()=>{if(choix||presse)say('');choix='';presse=false;if(!G)effacer()},renoncer:()=>{if(presse){effacer();return say('')}tour++;if(etat==='…')etat='';choix='';presse=false;say('');panel('')}}})();
