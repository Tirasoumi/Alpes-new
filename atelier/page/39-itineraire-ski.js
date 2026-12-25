// ---------- Aller à ski : le trajet par pistes et remontées sans dépasser une couleur, avec les ouvertures du jour quand la station les publie ----------
const PISTER=(()=>{
 // Les ouvertures sont recopiées par le robot (robot/ouvertures.mjs). Un bulletin ne vaut que dans la zone de sa station : des rectangles sud, ouest, nord, est (Peisey, tout près, a ses propres pistes)
 const DIRECT='https://raw.githubusercontent.com/Tirasoumi/Alpes-new/ouvertures/',dans=(S,q)=>S.z.some(z=>q[0]>z[0]&&q[1]>z[1]&&q[0]<z[2]&&q[1]<z[3]),STATIONS=[{id:'la-plagne',nom:'La Plagne',z:[[45.455,6.6,45.53,6.79],[45.53,6.6,45.6,6.757]]}],FRAIS=90*6e4,
 NIV={novice:0,easy:1,intermediate:2,advanced:3,expert:3,extreme:3},NOMS=['verte','bleue','rouge','noire'],TEINTE=['novice','easy','intermediate','advanced'].map(k=>PISTE[k][1]),FONCE='#17364f',
 // Hypothèses du temps : 20 km/h sur les pistes, vitesse courante de chaque remontée, et 4 min pour l'atteindre, attendre et repartir
 SKI=5.5,PIED=1,ATTENTE=240,ALLURE={cable_car:8,gondola:5,mixed_lift:4.5,chair_lift:3.5,funicular:7,rope_tow:1.5,magic_carpet:.7},DESCEND=/^(cable_car|gondola|mixed_lift|funicular)$/;
 let A=null,B=null,max=+(store.get('ski.max')??1),T=null,O=null,PP=[],style=store.get('ski.style')||'v',choix='',v=0,tour=0,etat='',ouvert=false;const gT=L.layerGroup().addTo(map),dessus=map.createPane('aski');dessus.style.zIndex=650;dessus.style.pointerEvents='none';const kb=L.svg({pane:'aski'});

 // ----- Ouvertures -----
 const mots=n=>flat(n).split(' ').map(w=>({saint:'st',i:'1',ii:'2',iii:'3'})[w]||w).filter(w=>!/^(le|la|les|l|du|de|des|d|piste|tk|tke|tsd?)$/.test(w)).map(w=>w==='bas'?w:w.replace(/s$/,'')),BOUT=/^(haut|bas)$/;
 const GENRE=[[/GONDOLA|FUNITEL/,/gondola|mixed_lift|cable_car/],[/TRAM/,/cable_car|funicular/],[/CHAIRLIFT/,/chair_lift|mixed_lift/],[/SURFACE/,/drag|platter|t-bar|j-bar/],[/CARPET/,/magic_carpet/],[/ROPE/,/rope_tow/]];
 const lireDirect=async S=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(DIRECT+S.id+'.json',{signal:c.signal,cache:'no-cache'});if(!r.ok)return null;const o=await r.json();if(o.format!==1||!(o.maj>0)||!Array.isArray(o.p)||!Array.isArray(o.r))return null;
   const M=new Map();for(const k of['p','r'])for(const x of o[k]){const n=mots(String(x[0]).split(' - ')[0]).join(' ');if(n){const c=k+n;M.has(c)?M.get(c).push(x):M.set(c,[x])}}return{...o,S,M}}catch{return null}finally{clearTimeout(t)}};
 // Ce qu'on peut faire du bulletin : « direct » en journée ; « veille » quand le domaine est fermé (seules comptent les fermetures annoncées) ; « rien » s'il est trop vieux
 const mode=o=>{if(!o)return'rien';const age=Date.now()-o.maj,h=new Date().getHours(),R=o.r.filter(x=>x[2]!=='h'),n=R.filter(x=>x[2]==='o').length;if(age<FRAIS)return n>=R.length/4||h>=9&&h<16?'direct':'veille';return(h<9||h>=17)&&age<16*36e5?'veille':'rien'};
 const ANNONCE=/PISTE FERM|^FERM.{0,3}$|MANQUE DE NEIGE|INTERDIT|POUR LA SAISON/i,PARTIE=/PARTI|JUSQU|UNIQUEMENT/i;
 // Etat d'une piste ou remontée de la carte. o ouverte, f fermée, m ouverte en partie, ? inconnu
 const etatDe=(o,m,w,k)=>{const rien={e:'?',m:''};if(m==='rien'||!w.n||!o||!dans(o.S,w.l[0]))return rien;
  const N=mots(w.n),nu=N.filter(x=>!BOUT.test(x));let X=o.M.get(k+N.join(' '));
  // « Levasset » sur la carte, « Levasset haut » et « Levasset bas » au bulletin, ou l'inverse
  if(!X&&k==='p'&&nu.length)X=nu.length<N.length?o.M.get('p'+nu.join(' ')):['haut','bas'].flatMap(b=>o.M.get('p'+[...nu,b].join(' '))||[]);if(!X?.length)return rien;
  if(X.length>1){const Y=k==='p'?X.filter(x=>x[1]===NIV[w.c]):X.filter(x=>GENRE.some(([a,b])=>a.test(x[1])&&b.test(w.t)));if(Y.length)X=Y}
  const un=x=>m==='veille'?ANNONCE.test(x[5])||x[2]==='h'?'f':PARTIE.test(x[5])?'m':'o':x[2]!=='o'?'f':PARTIE.test(x[5])?'m':'o',E=new Set(X.map(un)),x=X.find(x=>x[5])||X[0],fins=X.map(x=>x[4]).filter(Boolean);
  return{e:E.size===1?[...E][0]:'m',m:x[5]||'',s:x[2],fin:fins.length?Math.min(...fins):null}};

 // ----- Le réseau : un nœud par point, les pistes dans le sens de la pente, de courts raccords à plat -----
 const reseau=async(a,b)=>{const m=.035,z=[Math.min(a.q[0],b.q[0])-m,Math.min(a.q[1],b.q[1])-m*1.4,Math.max(a.q[0],b.q[0])+m,Math.max(a.q[1],b.q[1])+m*1.4],[x0,y0]=norm([z[1],z[2]]).map(v=>Math.floor(v*2048)),[x1,y1]=norm([z[3],z[0]]).map(v=>Math.floor(v*2048)),K=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)K.push([x,y]);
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
  const pas=60,kx=111195*Math.cos(a.q[0]*rad),case_=q=>[Math.floor(q[0]*111195/pas),Math.floor(q[1]*kx/pas)],M=new Map();N.forEach((q,i)=>{const k=case_(q).join();M.has(k)?M.get(k).push(i):M.set(k,[i])});const P={x:'m'};
  for(const[i,x]of new Map(bouts)){const[u,w]=case_(N[i]);for(let p=-1;p<2;p++)for(let q=-1;q<2;q++)for(const j of M.get((u+p)+','+(w+q))||[]){if(i===j)continue;const d=dist(N[i],N[j]);if(d>(x==='r'?60:40))continue;const h=N[j][2]-N[i][2];if(h<12)G[i].push([j,d/PIED+5,P]);if(h>-12)G[j].push([i,d/PIED+5,P])}}
  return{N,G,I}};
 // File d'attente : le moins coûteux sort d'abord
 const file=()=>{const H=[];return{H,pousse:(c,i)=>{let k=H.length;H.push([c,i]);while(k){const p=k-1>>1;if(H[p][0]<=c)break;H[k]=H[p];k=p}H[k]=[c,i]},tire:()=>{const r=H[0],l=H.pop();if(H.length){let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[k]=H[c];k=c}H[k]=l}return r}}};
 // Le plus rapide (Dijkstra). juge donne pour chaque piste ou remontée un coefficient, 0 pour l'interdire ; fin, l'heure limite en secondes après le départ
 const chemin=(R,S,F,niv,juge,fin)=>{const{N,G}=R,D=new Float64Array(N.length).fill(1/0),V=new Array(N.length),{H,pousse,tire}=file(),but=new Set(F.map(f=>f[0]));
  const TR=new Float64Array(N.length);for(const[i,c]of S){D[i]=c;TR[i]=c;pousse(c,i)}
  while(H.length){const[c,i]=tire();if(c>D[i])continue;if(but.has(i)){const L=[];let j=i;while(V[j]){L.push([V[j][0],j,V[j][1]]);j=V[j][0]}return{t:TR[i],L:L.reverse()}}
   for(const[j,d,x]of G[i]){let k=1;if(x.x!=='m'){if(x.x==='p'&&x.c>niv)continue;k=juge(x);if(!k)continue;const f=fin(x);if(f!=null&&TR[i]+(x.x==='r'?ATTENTE:0)>f)continue}const n=c+d*k;if(n<D[j]){D[j]=n;TR[j]=TR[i]+d;V[j]=[i,x];pousse(n,j)}}}return null};
 // Les styles de trajet : « v » le plus rapide, 1 à 3 le plus possible de cette couleur, « d » le plus de descente
 const NOMST={v:'Le plus rapide',1:'Max de bleues',2:'Max de rouges',3:'Max de noires',d:'Max de descente'},stylesDe=n=>[...(n>0?[1,2,3].slice(0,n).map(String):[]),'d'];
 // Tous les chemins depuis le départ, ou vers l'arrivée (G retourné), en préférant ce que poids allège. M : temps, mètres de la couleur voulue, mètres des autres, descente
 const arbre=(R,G,S,st,poids,envers)=>{const n=R.N.length,D=new Float64Array(n).fill(1/0),V=new Array(n),M=[0,1,2,3].map(()=>new Float64Array(n)),{H,pousse,tire}=file();for(const[i,c]of S){D[i]=c;M[0][i]=c;pousse(c,i)}
  while(H.length){const[c,i]=tire();if(c>D[i])continue;for(const[j,d,x]of G[i]){const k=poids(x);if(!k)continue;const z=c+d*k;if(z>=D[j])continue;const p=x.x==='p',e=p?dist(R.N[i],R.N[j]):0,u=p&&String(x.c)===st;D[j]=z;V[j]=[i,x,d];M[0][j]=M[0][i]+d;M[1][j]=M[1][i]+(u?e:0);M[2][j]=M[2][i]+(p&&!u?e:0);M[3][j]=M[3][i]+(p?Math.max(0,(R.N[i][2]-R.N[j][2])*(envers?-1:1)):0);pousse(z,j)}}return{D,V,M}};
 const note=(st,t,u,a,h)=>st==='d'?h-t*.05:u-a-t*2,mesure=(R,r)=>{const m=[0,0,0,0],h=r.L.reduce((n,[a,b,x])=>{if(x.x!=='p')return n;m[x.c]+=dist(R.N[a],R.N[b]);return n+Math.max(0,R.N[a][2]-R.N[b][2])},0);return{pc:m,h}};
 // Le meilleur trajet d'un style : on essaie de passer par chaque point du réseau, sans reprendre deux fois la même piste, en une fois et demie le temps du plus rapide, plus 10 min
 const styler=(R,S,F,st,niv,juge,fin,vite)=>{if(!R.J){R.J=R.G.map(()=>[]);R.G.forEach((l,i)=>l.forEach(([j,d,x])=>R.J[j].push([i,d,x])))}
  const n=R.N.length,limite=vite.t*1.5+600,q=mesure(R,vite),k0=+st||0,vaut=(t,q)=>note(st,t,q.pc[k0],q.pc.reduce((a,b)=>a+b,0)-q.pc[k0],q.h),seuil=vaut(vite.t,q)+(st==='d'?Math.max(100,q.h*.15):300),C=[],s0=new Set(S.map(x=>x[0])),but=new Set(F.map(x=>x[0]));
  for(const[aime,autre]of[[1,1],[.3,3]]){const poids=x=>x.x==='m'?1:x.x==='p'&&x.c>niv?0:juge(x)*(x.x==='r'?1:st==='d'||x.c===k0?aime:autre),a=arbre(R,R.G,S,st,poids),b=arbre(R,R.J,F,st,poids,true),vu=new Set();
   for(let i=0;i<n;i++){if(a.D[i]===1/0||b.D[i]===1/0)continue;const[t,u,o,h]=a.M.map((m,k)=>m[i]+b.M[k][i]);if(t>limite)continue;const p=note(st,t,u,o,h);if(p<seuil)continue;const c=Math.round(p*10);if(!vu.has(c)){vu.add(c);C.push([p,i,a,b])}}}
  C.sort((x,y)=>y[0]-x[0]);
  essai:for(const[,i,a,b]of C.slice(0,600)){let L=[],j=i;while(a.V[j]){const v=a.V[j];L.push([v[0],j,v[1],v[2]]);j=v[0]}L.reverse();j=i;while(b.V[j]){const v=b.V[j];L.push([j,v[0],v[1],v[2]]);j=v[0]}
   // Il commence au dernier passage près du départ et s'arrête dès qu'il est arrivé
   const z=L.findIndex(l=>but.has(l[1]));L=L.slice(0,z+1);j=L.length-1;while(j>0&&!s0.has(L[j][0]))j--;L=L.slice(Math.max(0,j));if(!L.length)continue;
   const pris=new Set();let h=S.find(x=>x[0]===L[0][0])?.[1]||0;for(let k=0;k<L.length;k++){const[u,w,x,d]=L[k];const c=x.x==='r'?x:Math.min(u,w)+'.'+Math.max(u,w);if(pris.has(c)&&x.x!=='m')continue essai;pris.add(c);if(x.x!=='m'){const f=fin(x);if(f!=null&&h+(x.x==='r'?ATTENTE:0)>f)continue essai}h+=d}
   const c={t:h,L:L.map(l=>l.slice(0,3))};if(vaut(h,mesure(R,c))>=seuil)return c}return null};
 // Nœuds d'où partir ou arriver : ceux tout près, sinon les plus proches jusqu'à 400 m
 const autour=(R,q)=>{const L=R.N.map((n,i)=>[i,dist(q,n)]).filter(x=>x[1]<400).sort((a,b)=>a[1]-b[1]);const m=L[0]?.[1];return m==null?[]:L.filter(x=>x[1]<=Math.max(60,m+15)).map(([i,d])=>[i,d/PIED])};
 const nomDe=x=>x.n?(x.x==='r'?MONTE[MONTE[x.t]?x.t:'drag'][0].split(' (')[0]+' '+x.n:/^piste/i.test(x.n)?x.n:'Piste '+x.n):x.x==='r'?MONTE[MONTE[x.t]?x.t:'drag'][0].split(' (')[0]+' sans nom':`Piste ${NOMS[x.c]} sans nom`;
 // Étapes lisibles : les morceaux d'une même piste réunis, les bouts sans nom de moins de 150 m passés sous silence s'ils n'ont rien de spécial
 const etapes=(R,r,E)=>{const O=[];for(const[a,b,x]of r.L){const z=O[O.length-1],d=dist(R.N[a],R.N[b]);if(z&&(x.x==='m'?z.x.x==='m':z.x===x||x.x==='p'&&z.x.x==='p'&&z.x.n===x.n&&z.x.c===x.c)){z.l.push(R.N[b]);z.d+=d}else O.push({x,d,l:[R.N[a],R.N[b]],...(x.x==='m'?{e:''}:E(x))})}return O};
 const lisibles=S=>{const V=[];for(const s of S){if(s.x.x==='m'||s.x.x==='p'&&!s.x.n&&s.d<150)continue;const z=V[V.length-1];if(z&&z.x.x==='p'&&s.x.x==='p'&&z.x.n===s.x.n&&z.x.c===s.x.c){z.d+=s.d;z.dz+=s.l[0][2]-s.l[s.l.length-1][2];if(s.e!==z.e)z.e=s.e==='f'||z.e==='f'?'f':s.e==='m'||z.e==='m'?'m':'?';continue}V.push({...s,dz:s.l[0][2]-s.l[s.l.length-1][2]})}return V};

 const liste=(B,e,t)=>{const N=B.filter(b=>b[1]===e).map(b=>b[0]);return N.length?t+N.join(', ')+'.':''},fermes=B=>[liste(B,'f','Fermé d’après la station : '),liste(B,'h','Fermé avant ton passage : ')].filter(Boolean).join(' ');
 // ----- Calcul -----
 const calculer=async()=>{if(!A||!B)return peindre();const me=++tour;if(dist(A.q,B.q)<120){T=null;etat='Le départ et l’arrivée sont au même endroit.';v++;tracer();return peindre()}if(dist(A.q,B.q)>25000){T=null;etat='C’est trop loin : 25 km au plus entre le départ et l’arrivée.';v++;tracer();return peindre()}
  etat='…';peindre();let R;try{const S=STATIONS.find(s=>dans(s,A.q)||dans(s,B.q));const[r,o]=await Promise.all([reseau(A,B),S?lireDirect(S):null]);R=r;if(me===tour)O=o}catch{if(me===tour){T=null;etat='Les pistes ou le relief n’ont pas pu être lus. Vérifie le réseau.';v++;tracer();peindre()}return}if(me!==tour)return;
  const m=mode(O),vu=new Map(),E=x=>{if(!vu.has(x))vu.set(x,etatDe(O,m,x.w,x.x));return vu.get(x)},S=R?autour(R,A.q):[],F=R?autour(R,B.q):[],d=new Date(),h0=d.getHours()*3600+d.getMinutes()*60,juge=x=>({f:0,m:1.4,'?':1.15})[E(x).e]??1,fin=x=>m==='direct'&&E(x).fin!=null?E(x).fin*60-h0:null;
  T=null;PP=[];etat='';if(!S.length||!F.length)etat=(S.length?'L’arrivée':'Le départ')+' est à plus de 400 m d’une piste ou d’une remontée.';
  else{const r=chemin(R,S,F,max,juge,fin),libre=m==='rien'?r:chemin(R,S,F,max,()=>1,()=>null);
   // Ce qui ferme le chemin habituel : c'est ce qui explique un détour
   const bloque=libre?[...new Map(libre.L.map(l=>l[2]).filter(x=>x.x!=='m'&&(E(x).e==='f'||fin(x)!=null&&fin(x)<libre.t)).map(x=>[nomDe(x),E(x)])).entries()].map(([n,e])=>[n,e.e==='f'?'f':'h']):[];
   if(r){const fiche=(st,r)=>{const X=etapes(R,r,E);return{sts:[st],X,V:lisibles(X),t:r.t,m,bloque:st==='v'?bloque:[],...mesure(R,r),d:X.reduce((n,s)=>n+(s.x.x==='p'?s.d:0),0),n:new Set(X.filter(s=>s.x.x==='r').map(s=>s.x)).size}},vus=new Map();
    for(const st of['v',...stylesDe(max)]){const c=st==='v'?r:styler(R,S,F,st,max,juge,fin,r);if(!c)continue;const k=c.L.map(l=>l[1]).join();if(vus.has(k))vus.get(k).sts.push(st);else{const p=fiche(st,c);vus.set(k,p);PP.push(p)}}
    T=PP.find(p=>p.sts.includes(style))||PP[0]}
   else{let plus='';for(let n=max+1;n<4&&!plus;n++)if(chemin(R,S,F,n,juge,fin))plus=` Il en existe un en acceptant les ${NOMS[n]}s.`;etat=(bloque.length?`Pas de trajet en ce moment. ${fermes(bloque)}`:`Pas de trajet trouvé sans dépasser les ${NOMS[max]}s.`)+plus}}
  v++;tracer();peindre();if(T)cadrer()};

 // ----- Sur la carte -----
 const lignesT=()=>(T?.X||[]).map(s=>[s.l,s.x.x==='p'?TEINTE[s.x.c]:FONCE,s.x.x]);
 const tracer=()=>{gT.clearLayers();STA.pale();mirror();if(three)return;const o={renderer:kc,interactive:false,smoothFactor:1},D=lignesT();if(D.length)L.polyline(D.map(d=>d[0]),{...o,color:'#fff',weight:11}).addTo(gT);for(const[l,c,x]of D)L.polyline(l,{...o,color:c,weight:x==='r'?4.5:6,...(x==='m'?{dashArray:'2 7',weight:4}:{})}).addTo(gT);
  for(const p of[A,B])if(p&&(T||ouvert))for(const[r,c]of[[11,'#fff'],[9,'#0c1a28'],[5.5,p===A?'#0c1a28':'#fff']])L.circleMarker(p.q,{renderer:kb,interactive:false,radius:r,stroke:false,fillColor:c,fillOpacity:1}).addTo(gT)};
 const cadrer=()=>{const b=L.latLngBounds(T.X.flatMap(s=>s.l.map(q=>[q[0],q[1]]))),h=innerWidth<800?$('kl').offsetHeight+30:40,g=innerWidth<800?30:480;if(three)gl.fitBounds([[b.getWest(),b.getSouth()],[b.getEast(),b.getNorth()]],{padding:{top:innerWidth<800?125:130,bottom:Math.min(h,innerHeight-260),left:g,right:50},maxZoom:15,pitch:40,duration:900});else map.fitBounds(b,{paddingTopLeft:[g,130],paddingBottomRight:[70,h],maxZoom:16})};

 // ----- Le panneau -----
 const min=t=>{const n=Math.max(1,Math.round(t/60));return n<60?`${n} min`:`${Math.floor(n/60)} h ${String(n%60).padStart(2,'0')}`},hm=n=>`${Math.floor(n/60)} h ${String(n%60).padStart(2,'0')}`,heureDe=t=>{const d=new Date(t);return hm(d.getHours()*60+d.getMinutes())},km=d=>d<950?`${nf.format(Math.round(d/10)*10)} m`:`${nk.format(d/1000)} km`;
 const effacer=()=>{tour++;A=B=T=O=null;PP=[];etat=choix='';ouvert=false;v++;tracer();panel('');document.body.classList.remove('pin')};
 const source=()=>{if(!O)return'Ouvertures du jour inconnues ici : vérifie-les auprès de la station.';const m=mode(O),j=new Date(O.maj).toDateString()===new Date().toDateString()?'':'hier ';return m==='direct'?`Ouvertures de ${O.nom} relevées à ${heureDe(O.maj)}.`:m==='veille'?`Domaine fermé en ce moment. Trajet préparé avec les seules fermetures annoncées par ${O.nom} (${j}${heureDe(O.maj)}).`:`Le dernier relevé de ${O.nom} est trop ancien : ouvertures inconnues.`};
 const peindre=()=>{if(!ouvert||choix)return;const lieu=(k,t,p,vide)=>{const b=el('button',{type:'button',className:'kb',onclick:()=>pointer(k)},el('span',{},el('small',{},t),el('b',{},p?.n||vide)));return b};
  const x=croix();x.onclick=effacer;const niv=el('div',{className:'nv4',role:'group','aria-label':'Couleur à ne pas dépasser'},...NOMS.map((n,i)=>{const b=el('button',{type:'button','aria-pressed':String(i===max),onclick:()=>{max=i;store.set('ski.max',String(i));calculer()}},el('i',{}),n[0].toUpperCase()+n.slice(1));b.firstChild.style.background=TEINTE[i];return b}));
  const S=[];if(etat==='…')S.push(el('small',{},'Calcul du trajet…'));else if(etat)S.push(el('p',{className:'vi',role:'status'},etat));
  if(T){const d=new Date(Date.now()+T.t*1000);S.push(el('div',{className:'st'},...[['Temps estimé',min(T.t)],...(T.m==='direct'?[['Arrivée vers',heureDe(d)]]:[]),['À ski',km(T.d)],...(T.m==='direct'?[]:[['Remontées',String(T.n)]])].map(([a,b])=>el('div',{},el('small',{},a),el('b',{},b)))));
   if(PP.length>1)S.unshift(el('small',{className:'cou'},'Trajets possibles'),el('div',{className:'pps',role:'group','aria-label':'Trajets possibles'},...PP.map(p=>{const tot=p.pc.reduce((a,b)=>a+b,0)||1,g=el('i',{role:'img','aria-label':p.pc.map((d,i)=>d/tot<.005?'':`${Math.round(d/tot*100)} % de ${NOMS[i]}s`).filter(Boolean).join(', ')},...p.pc.map((d,i)=>{const e=el('u',{});e.style.cssText=`flex:${d} 0 0;background:${TEINTE[i]}`;return d?e:''}).filter(Boolean));return el('button',{type:'button','aria-pressed':String(p===T),onclick:()=>{T=p;style=p.sts[0];store.set('ski.style',style);v++;tracer();peindre();cadrer()}},el('small',{},p.sts.map((k,i)=>i?NOMST[k].replace('Max ',''):NOMST[k]).join(' et ')),el('b',{},min(p.t)),g,el('small',{},`${nf.format(Math.round(p.h/10)*10)} m de descente`))})));
   const sans=stylesDe(max).filter(k=>!PP.some(p=>p.sts.includes(k))).map(k=>k==='d'?'de descente':`de ${NOMS[k]}s`);if(sans.length)S.push(el('small',{},`Pas de trajet avec nettement plus ${sans.join(' ou ')} sans trop rallonger.`));
   S.push(el('small',{},source()));if(T.bloque.length)S.push(el('p',{className:'vi'},'Trajet adapté. '+fermes(T.bloque)));
   S.push(el('ol',{className:'ets','aria-label':'Étapes'},...T.V.map(s=>{const i=el('i',{}),r=s.x.x==='r',D=[r?'':`${s.x.n?NOMS[s.x.c][0].toUpperCase()+NOMS[s.x.c].slice(1)+', ':''}${km(s.d)}, ${nf.format(Math.max(0,Math.round(s.dz)))} m de descente`,s.e==='m'?s.m?s.m[0]+s.m.slice(1).toLowerCase():'Ouverte en partie':s.e==='?'&&T.m!=='rien'?'État inconnu':'',T.m==='direct'&&r&&s.fin?`Ferme à ${hm(s.fin)}`:''].filter(Boolean).join('. ');if(r)i.innerHTML=AD(MONTE[MONTE[s.x.t]?s.x.t:'drag'][1]);else i.style.background=TEINTE[s.x.c];return el('li',{className:r?'r':'p'},i,el('span',{},el('b',{},nomDe(s.x)),...(D?[el('small',{},D)]:[])))})));
   S.push(el('small',{},'Temps : 20 km/h sur les pistes, 4 min d’accès et d’attente par remontée. La signalisation et les pisteurs passent toujours avant l’appli.'))}
  const h=$('kl').hidden?0:$('kl').scrollTop;$('kl').classList.add('long');$('kl').replaceChildren(x,el('h2',{},'Aller à ski'),el('div',{className:'dea'},lieu('a','Départ',A,'Choisir sur la carte'),lieu('b','Arrivée',B,'Choisir sur la carte')),...(A?.n==='Ma position'?[]:[el('button',{type:'button',className:'lk',onclick:moi},'Partir de ma position')]),el('small',{className:'cou'},'Couleur à ne pas dépasser'),niv,...S,...(A&&B&&!T&&etat!=='…'?[el('small',{},source())]:[]));$('kl').hidden=false;$('kl').scrollTop=h;document.body.classList.add('pin')};
 const montrer=()=>{panel('');ouvert=true;choix='';peindre();tracer()};
 const pointer=k=>{choix=k;panel('');document.body.classList.remove('pin');if(map.getZoom()<13)map.setZoom(13);say(k==='a'?'Touche la piste ou la remontée d’où tu pars.':'Touche la piste ou la remontée où tu vas.',0,['Annuler',()=>{choix='';A||B?montrer():effacer()}])};
 const moi=()=>{if(!navigator.geolocation)return say('Position indisponible dans ce navigateur.',5000);say('Recherche de ta position…');navigator.geolocation.getCurrentPosition(p=>{say('');if(!ouvert)return;A={q:[p.coords.latitude,p.coords.longitude],n:'Ma position'};B?calculer():(tracer(),peindre())},()=>say('Position refusée ou introuvable. Choisis le départ sur la carte.',6000),{enableHighAccuracy:true,timeout:15000})};
 // Le plus proche bout d'une remontée, ou l'endroit touché sur une piste
 const poser=(k,o,q)=>{const l=o.lines[0],r=o.x==='r';let p=q;if(r)p=dist(q,l[0])<=dist(q,l[l.length-1])?l[0]:l[l.length-1];else{let m=1/0;for(const z of o.lines)for(const w of dense(z,20)){const d=dist(q,w);if(d<m){m=d;p=w}}}
  const n=r?`${MONTE[o.k][0].split(' (')[0]} ${o.n||'sans nom'}`:o.n?/^piste/i.test(o.n)?o.n:`Piste ${o.n}`:o.c?`Piste ${o.c[0]}`:'Piste sans nom',t={q:p,n};k==='a'?A=t:B=t};
 // Un toucher pendant le choix d'un départ ou d'une arrivée
 const clic=e=>{if(!choix)return false;const o=STA.sous(e);if(!o){say('Touche une piste ou une remontée. Zoome si besoin.',0,['Annuler',()=>{choix='';A||B?montrer():effacer()}]);return true}poser(choix,o,[e.latlng.lat,e.latlng.lng]);choix='';say('');ouvert=true;if(A&&B)montrer(),calculer();else if(B)montrer(),moi();else montrer();return true};
 // Toucher le trajet rouvre son panneau
 const rouvrir=e=>{if(!T||!$('kl').hidden)return false;const n=256*2**map.getZoom(),q=norm([e.latlng.lng,e.latlng.lat]).map(x=>x*n);if(ecart({lines:T.X.map(s=>s.l)},q,n,14)>14)return false;montrer();return true};
 // Depuis la fiche d'une piste (son départ) ou d'une remontée (sa gare du bas)
 const vers=(o,haut)=>{const l=o.lines[0];ouvert=true;B=null;T=null;poser('b',o,o.x==='r'?haut:haut||l[0]);montrer();A?calculer():moi()};
 const ouvrir=()=>{if(!favs().includes('piste'))return;if(!known3.has('piste')){known3.add('piste');store.set('connus',JSON.stringify([...known3]));prefs()}montrer()};
 $('ms').onclick=()=>{menu(false);ouvrir()};
 return{clic,rouvrir,vers,lignes:lignesT,get bouts(){return T?[[A.q,'#0c1a28'],[B.q,'#fff']]:[]},refaire:()=>{tracer();if(T&&ouvert&&!$('kl').hidden){cadrer();if(three)gl.once('idle',()=>{if(three&&T&&ouvert)cadrer()})}},effacer,get v(){return v},get choisit(){return!!choix}}})();
