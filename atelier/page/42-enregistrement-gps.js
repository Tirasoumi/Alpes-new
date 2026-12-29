// ---------- Enregistrement GPS d'une sortie : suivi, statistiques, records ----------
const ENR=(()=>{
 const BLOC=60,VMAX={piste:46,ski:42,raq:9,rando:9,trail:12,alpi:9,glace:9,para:28,route:34,gravel:30,vtt:30,autre:45},ACT=['piste','ski','raq','rando','trail','alpi','glace','para','route','gravel','vtt','autre'];
 // Distances (km) et montées (m) dont on cherche le meilleur temps
 const KM={rando:[5,10],trail:[1,5,10,21.1,42.2],route:[5,10,20,50,100],gravel:[5,10,20,50,100],vtt:[5,10,20,50]},UP={rando:[500,1000],trail:[500,1000],alpi:[500,1000],ski:[500,1000],raq:[500,1000],vtt:[500],route:[500,1000]};
 let E=null,P=[],arret=null,tic=0,verrou=null,vu=null,rejets=0,D=0,U=0,H=null,ref=null,trou=true,suivi=true,vit=null,signal=0,ligne=[],n0=0,der=0,perte=0,vague=0,bas=0,fige=0;const MANQUE=45000;const gE=L.layerGroup().addTo(map);
 const duree=t=>{t=Math.round(t);const h=Math.floor(t/3600),m=Math.floor(t%3600/60);return h?`${h} h ${String(m).padStart(2,'0')}`:m?`${m} min${t<600&&t%60?' '+String(t%60).padStart(2,'0'):''}`:`${t} s`},chrono=t=>{t=Math.max(0,Math.floor(t));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=String(t%60).padStart(2,'0');return h?`${h}:${String(m).padStart(2,'0')}:${s}`:`${m}:${s}`},v1=v=>nd.format(v)+' km/h',ecoule=()=>E?(E.ec+(E.etat==='cours'?Date.now()-E.dep:0))/1000:0;
 // Chaque bloc de points est écrit sur l'appareil : une appli fermée ou un téléphone éteint ne perd pas la sortie
 const garder=()=>store.set('enr',JSON.stringify(E)),
 // À l'arrêt, aucun point ne s'ajoute : on note toutes les dix secondes que le suivi vit encore, et la dernière position, pour ne pas perdre ce temps si l'appli se ferme
 vivant=()=>{const t=Date.now();if(E?.etat!=='cours'||t-(E.vif||0)<1e4)return;E.vif=t;E.vu=vu;garder()},bloc=()=>{const b=Math.floor((P.length-1)/BLOC);store.set('enr.'+b,JSON.stringify(P.slice(b*BLOC,(b+1)*BLOC)))},vider=()=>{try{localStorage.removeItem('alpes.enr');for(let b=0;localStorage.getItem('alpes.enr.'+b)!=null;b++)localStorage.removeItem('alpes.enr.'+b)}catch{}};
 // Hauteur d'après la pression (hPa), atmosphère standard. Seuls les écarts servent : la météo la décale dans la journée
 const barHaut=p=>44330.8*(1-(p/1013.25)**.190263);let parBar=false;
 const compter=q=>{const l=P[P.length-2],bar=q[6]!=null,z=bar?barHaut(q[6]):q[2];if(l&&!q[5])D+=dist(l,q);if(z!=null){if(bar!==parBar){H=ref=null;parBar=bar}H=H==null||q[5]?z:H+(z-H)*.2;if(ref==null)ref=H;else if(E?.act==='para'&&q[4]>3)ref=H;else if(H-ref>=8){U+=H-ref;ref=H}else if(H-ref<=-8){bas+=ref-H;ref=H}}if(q[5])ligne.push([]);ligne[ligne.length-1]?.push([q[0],q[1]])};
 const poserPt=q=>{P.push(q);compter(q);bloc();if(!document.hidden){dessiner();suivreCarte(q)}};
 const dessiner=()=>{gE.clearLayers();if(!E)return;if(!three){const l=ligne.filter(x=>x.length>1),o={interactive:false,smoothFactor:1.5};L.polyline(l,{...o,color:teint('--bord'),weight:7,opacity:.9}).addTo(gE);L.polyline(l,{...o,color:teint('--carte'),weight:4}).addTo(gE)}n0++;mirror()};
  const suivreCarte=q=>{if(!suivi||tracing||look||cur||!$('prof').hidden)return;const p=map.latLngToContainerPoint([q[0],q[1]]),s=map.getSize(),h=grand&&innerWidth<800?$('enr').offsetHeight:0,y=s.y-h;if(Math.abs(p.x-s.x/2)>s.x*.22||Math.abs(p.y-y/2)>y*.18)map.panTo(h?map.containerPointToLatLng([p.x,p.y+h/2]):[q[0],q[1]])};
 map.on('dragstart',()=>{suivi=false});
 const recu=c=>{if(!E||E.etat!=='cours')return;signal=Date.now();vivant();if(!document.hidden)ICI.poser([c.la,c.lo],c.acc);if(c.acc>40){E.flou=true;if(c.acc>900&&++vague===4)say('Le téléphone ne donne qu’une position approximative : le tracé ne peut pas s’enregistrer. Autorise la position précise dans ses réglages.',12000,window.Native?.reglages?['Ouvrir les réglages',()=>Native.reglages()]:null);return}E.flou=false;vague=0;
  // Temps passé sans position exploitable : téléphone verrouillé, économie d'énergie, tunnel. On le dit au lieu de le cacher
  if(der&&!trou&&c.t-der>MANQUE){E.manque=(E.manque||0)+Math.round((c.t-der)/1000);garder();perte=c.t-der;if(!document.hidden)alerter()}der=c.t;if(!E.t0)E.t0=c.t;vit=c.v!=null&&c.v>=0?c.v:null;
  const q=[r6(c.la),r6(c.lo),c.z==null?null:Math.round(c.z*10)/10,Math.round((c.t-E.t0)/100)/10,vit==null?null:Math.round(vit*10)/10,0,...(c.hp?[Math.round(c.hp*100)/100]:[])],l=P[P.length-1];
  if(q[2]!=null&&E.dz==null){E.dz=0;const z=q[2];alt([q[0],q[1]]).then(h=>{if(E)E.dz=Math.round(z-h)}).catch(()=>{})}
  if(!l||trou){q[5]=1;trou=false;vu=q;garder();return poserPt(q)}
  const dt=q[3]-l[3],d=dist(l,q);if(dt<=0)return;
  // Saut impossible pour l'activité : position aberrante, sauf si elle se confirme
  if(d/dt>(VMAX[E.act]||45)&&d>c.acc*2){if(++rejets<6)return;q[5]=1}rejets=0;if(vit==null)vit=d/dt;vu=q;if(d<Math.max(3,Math.min(12,c.acc*.4)))return;poserPt(q)};
 const alerter=()=>{if(!perte)return;const m=duree(perte/1000);perte=0;say(window.Native?`Le téléphone n’a donné aucune position pendant ${m}. Le mode économie d’énergie peut couper le GPS écran éteint : désactive-le pendant ta sortie.`:`Aucune position pendant ${m} : dans un navigateur, le suivi s’arrête quand l’écran s’éteint ou que tu changes d’appli.`,12000)};
 const echec=code=>{if(!E)return;if(code==='NOT_AUTHORIZED'||code===1){pause();say(window.Native?'La localisation du téléphone est coupée, ou GROSSECARTE n’y a pas accès.':'La position n’est pas autorisée pour cette page.',8000,window.Native?.reglages?['Ouvrir les réglages',()=>Native.reglages()]:null)}else if(code===2)E.flou=true};
 const capter=async()=>{relacher();if(window.Native?.suivre){let fini=false,stop=null;arret=()=>{fini=true;stop?.()};try{const s=await Native.suivre(recu,echec);if(fini)s();else stop=s;setTimeout(()=>Native.notifications?.(),2500)}catch(e){echec(e?.code||'NOT_AUTHORIZED')}return}
  if(!navigator.geolocation)return echec(1);const id=navigator.geolocation.watchPosition(p=>recu({la:p.coords.latitude,lo:p.coords.longitude,acc:p.coords.accuracy,z:p.coords.altitude,v:p.coords.speed,t:p.timestamp}),e=>echec(e.code),{enableHighAccuracy:true,maximumAge:0,timeout:30000});arret=()=>navigator.geolocation.clearWatch(id);veille()};
 const relacher=()=>{arret?.();arret=null};
 // Dans un navigateur, le suivi s'arrête si l'écran s'éteint : on le garde allumé
 const veille=async()=>{if(window.Native||E?.etat!=='cours'||document.hidden)return;try{verrou=await navigator.wakeLock?.request('screen')}catch{}};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&E){if(!window.Native&&E.etat==='cours')capter();dessiner();panneau();alerter()}});
 // Grand affichage : l'altitude, ce qui reste à monter sur l'itinéraire suivi, et le profil qui se remplit. Déplacer la carte le réduit
 let grand=false,rang=0;const agrandir=o=>{grand=o;panneau()};map.on('dragstart',()=>{if(E&&grand)agrandir(false)});
 const reste=()=>{const p=E.iti&&trajet(E.iti),t=p&&lineOf(p),q=P[P.length-1];if(!t||t.length<2||t.some(x=>x[2]==null))return null;let b=null;if(q){const cherche=a=>{for(let i=a;i<t.length;i++){const d=dist(q,t[i]);if(!b||d<b[0]-5)b=[d,i]}};cherche(Math.max(0,rang-20));if(b[0]>80){b=null;cherche(0)}if(b[0]<=80)rang=b[1]}const i=rang;let u=0,r=t[i][2];for(let j=i+1;j<t.length;j++){if(t[j][2]-r>=8){u+=t[j][2]-r;r=t[j][2]}else if(r-t[j][2]>=8)r=t[j][2]}return{t,i,u,loin:!!b&&b[0]>80}};
 const large=()=>{const z=P[P.length-1]?.[2],R=reste();$('ez').textContent=z!=null?nf.format(z-(E.dz??0)):'–';$('ez').hidden=z==null;$('eu').textContent=z!=null?'mètres':'Altitude inconnue';$('er').textContent=!R?'':R.loin?'Loin du tracé prévu':P.length?`encore ${nf.format(R.u)} m à monter`:`${nf.format(R.u)} m à monter`;$('eq').hidden=!R;if(!R)return;
  const D=[0];for(let i=1;i<R.t.length;i++)D.push(D[i-1]+dist(R.t[i-1],R.t[i]));let a=1/0,b=-1/0;for(const q of R.t){a=Math.min(a,q[2]);b=Math.max(b,q[2])}const T=D[D.length-1]||1,h=Math.max(100,b-a),X=i=>(D[i]/T*320).toFixed(1),s=Math.ceil(R.t.length/160),I=R.t.map((_,i)=>i).filter(i=>i%s===0||i===R.t.length-1),l='M'+I.map(i=>X(i)+' '+(70-(R.t[i][2]-a)/h*62).toFixed(1)).join('L');
  $('eq').innerHTML=`<svg viewBox="0 0 320 74" preserveAspectRatio="none" aria-hidden="true"><clipPath id="eqc"><path d="M0 0H${X(R.i)}V74H0z"/></clipPath><path d="${l}V74H0z" opacity=".16"/><path d="${l}V74H0z" opacity=".45" clip-path="url(#eqc)"/><path class="l" d="${l}"/></svg>`};
 $('eg').onclick=()=>agrandir(!grand);
 const panneau=()=>{const on=!!E&&E.etat!=='fini';$('enr').hidden=!on;document.body.classList.toggle('enr',on);if(!on){document.body.classList.remove('egr');return}const p=E.etat==='pause';$('enr').classList.toggle('off',p);$('en1').textContent=chrono(ecoule());$('en2').textContent=p?`En pause · ${nk.format(D/1000)}\u00a0km`:`${nk.format(D/1000)} km · ${E.act==='piste'?`${nf.format(bas)} m descendus`:`D+ ${nf.format(U)} m`}`;
  const vieux=Date.now()-signal>12000;$('en3').textContent=!P.length?'GPS…':vit==null||vieux?'–':v1(vieux?0:vit*3.6);const z=P[P.length-1]?.[2];$('en4').textContent=!P.length?'Recherche du signal':vieux&&Date.now()-signal>30000||E.flou?'Signal faible':z!=null&&!grand?`${nf.format(z-(E.dz??0))} m`:'';$('ep').textContent=p?'Reprendre':'Pause';$('ef').hidden=!p;$('enr').classList.toggle('gr',grand);document.body.classList.toggle('egr',grand);$('eg').setAttribute('aria-expanded',grand);$('eg').setAttribute('aria-label',grand?'Réduire les chiffres':'Agrandir les chiffres');$('ea').hidden=!grand;if(grand)large();else $('eq').hidden=true};
 const battre=()=>{clearInterval(tic);tic=setInterval(()=>{vivant();if(!document.hidden)panneau()},1000);panneau()};
 const demarrer=(act,iti)=>{MESURE.vu('gps');grand=true;rang=0;E={act,...(iti?{iti}:{}),etat:'cours',ec:0,dep:Date.now()};P=[];ligne=[];der=perte=vague=0;D=U=bas=0;fige=Date.now()+1200;H=ref=vit=vu=null;parBar=false;trou=true;suivi=true;signal=Date.now();vider();garder();store.set('enr.act',act);close();panel('');sheet(null,true);capter();battre();dessiner();say(window.Native?'C’est parti. Tu peux verrouiller le téléphone, le suivi continue.':'C’est parti. Laisse l’écran allumé sur cette page, sinon le suivi s’arrête.',7000)};
 // La dernière position entendue ferme le tronçon : le temps passé à l'arrêt juste avant compte aussi dans la sortie
 const fermer=q=>{const l=P[P.length-1];if(l&&q&&q[3]>l[3]&&!q[5])poserPt(q)};
 const pause=()=>{if(E?.etat!=='cours')return;fermer(vu);fige=Date.now()+800;E.ec+=Date.now()-E.dep;E.etat='pause';trou=true;relacher();verrou?.release?.();garder();panneau()},reprendre=()=>{if(!E)return;fige=Date.now()+800;E.etat='cours';E.dep=Date.now();signal=Date.now();trou=true;suivi=true;garder();capter();battre()};
 // ---- Analyse
 const mediane=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length?b[b.length>>1]:0};
 // Descentes d'un profil : débuts et fins, 30 m perdus d'affilée au moins
 const descentes=Z=>{const R=[];let dir=0,h=0,l=0;for(let i=1;i<Z.length;i++){if(dir>=0){if(Z[i]>Z[h])h=i;if(Z[h]-Z[i]>=30){dir=-1;l=i}}if(dir<=0){if(Z[i]<Z[l])l=i;if(Z[i]-Z[l]>=30){if(dir<0)R.push([h,l]);dir=1;h=i}}}if(dir<0)R.push([h,l]);return R};
 // Parapente : ce qui est monté en vol, en remontée ou en voiture n'est pas monté à pied. Porté : plus de 14 km/h tenus sur 30 secondes, plus de 40 m au-dessus du sol, ou une montée qu'aucun marcheur chargé ne tient une minute (1 500 m par heure : télésiège lent, téléski)
 const enVol=(P,Q,T,zg,zd)=>{const n=P.length,A=new Uint8Array(n),Z=zg||zd;if(Z)for(let i=0,j=0;i<n;i++){while(j<n-1&&T[j]-T[i]<60)j++;const t=T[j]-T[i];if(t>=45&&(Z[j]-Z[i])/t>.42)A.fill(1,i,j+1)}for(let i=0,j=0;i<n;i++){while(j<n-1&&T[j]-T[i]<30)j++;const t=T[j]-T[i];if(t>=15&&dist(Q[i],Q[j])/t>3.9)A.fill(1,i,j+1);if(zg&&zd&&zg[i]-zd[i]>40)A[i]=1}return A};
 // Le baromètre voit chaque mètre, mais la météo et l'air froid le font dériver : on garde ses variations, recalées sur l'altitude de la carte ou du GPS par une moyenne de vingt minutes
 const auBaro=(P,Z)=>{const n=P.length;if(P.filter(q=>q[6]!=null).length<n*.8)return null;let l=P.find(q=>q[6]!=null)[6];const b=P.map(q=>barHaut(l=q[6]??l)),mb=b.reduce((a,v)=>a+v,0)/n,mz=Z.reduce((a,v)=>a+v,0)/n;
  // Dans l'air froid, une même différence de pression fait moins de mètres : l'échelle se lit sur la sortie elle-même si elle monte assez
  let c=0,v=0,lo=1/0,hi=-1/0;for(let i=0;i<n;i++){c+=(b[i]-mb)*(Z[i]-mz);v+=(b[i]-mb)**2;lo=Math.min(lo,b[i]);hi=Math.max(hi,b[i])}const k=hi-lo>150?Math.max(.85,Math.min(1.1,c/v)):1,e=b.map((x,i)=>Z[i]-k*x),R=[];let s=0,g=0,d=0;
  for(let i=0;i<n;i++){while(d<n&&P[d][3]<=P[i][3]+600)s+=e[d++];while(P[g][3]<P[i][3]-600)s-=e[g++];R.push(k*b[i]+s/(d-g))}return R};
 const analyser=async(P,act)=>{const n=P.length,T=[0],C=[0],B=[0];for(let i=1;i<n;i++)B.push(B[i-1]+(P[i][5]?1:0));
  // Le tremblement du GPS allonge la distance : on le lisse, plus fort quand on va lentement
  const W=/rando|raq|alpi|glace|trail|ski|para|autre/.test(act)?4.5:act==='piste'?1.5:2.5,Q=P.map((q,i)=>{let a=0,b=0,k=0;const m=Math.min(...[-1,1].map(s=>{let j=i;while(P[j+s]&&B[j+s]===B[i]&&Math.abs(P[j+s][3]-q[3])<=W)j+=s;return Math.abs(j-i)}));for(let j=i-m;j<=i+m;j++){a+=P[j][0];b+=P[j][1];k++}return[a/k,b/k]});
  for(let i=1;i<n;i++){const c=!P[i][5];T.push(T[i-1]+(c?P[i][3]-P[i-1][3]:0));C.push(C[i-1]+(c?dist(Q[i-1],Q[i]):0))}
  let zd=null,zg=null;try{zd=await Promise.race([alts(P),new Promise((_,k)=>setTimeout(()=>k(new Error('lent')),20000))])}catch{}
  // Décalage entre le GPS et le relief : la médiane ; en parapente, les points les plus bas, car un long vol se passe loin du sol
  if(P.filter(q=>q[2]!=null).length>n*.8){let l=P.find(q=>q[2]!=null)[2];const b=P.map(q=>l=q[2]??l);zg=b.map((_,i)=>{const w=b.slice(Math.max(0,i-5),i+6).sort((x,y)=>x-y).slice(2,-2);return(w.length?w:[b[i]]).reduce((a,v)=>a+v,0)/(w.length||1)});if(zd){const E=zg.map((v,i)=>v-zd[i]).sort((a,b)=>a-b),k=act==='para'?E[n*.1|0]:mediane(E);zg=zg.map(v=>v-k)}}
  // Sur les remontées, le sol monte et descend sous le siège : l'altitude du GPS est alors plus juste que le relief
  const Z0=/^(piste|para)$/.test(act)&&zg?zg:zd?[...smooth(P,zd,SOFT[act]||45)]:zg,Zb=Z0&&auBaro(P,Z0),Z=Zb||Z0,g={d:Math.round(C[n-1]),dur:Math.round(T[n-1]),t0:P.t0||Date.now()};const air=act==='para'?enVol(P,Q,T,zg,zd):null;let u=0,d=0,V=[0];
  if(Z){let r=Z[0];for(let i=1;i<n;i++){if(P[i][5]||air?.[i]){r=Z[i]}else if(Z[i]-r>=8){u+=Z[i]-r;r=Z[i]}else if(r-Z[i]>=8){d+=r-Z[i];r=Z[i]}V.push(u)}let a=1/0,b=-1/0;for(const z of Z){a=Math.min(a,z);b=Math.max(b,z)}g.lo=Math.round(a);g.hi=Math.round(b)}
  g.u=Math.round(u);g.n=Math.round(d);if(Zb){let x=0,y=0,r=Z0[0];for(let i=1;i<n;i++){const v=Z0[i];if(P[i][5]||air?.[i])r=v;else if(v-r>=8){x+=v-r;r=v}else if(r-v>=8){y+=r-v;r=v}}g.b=[Math.round(x),Math.round(y)]}const lent=/rando|raq|alpi|glace|trail|ski|para/.test(act)?.3:.8;let m=0;for(let i=1;i<n;i++){const t=T[i]-T[i-1];if(t>0&&(C[i]-C[i-1])/t>lent)m+=t}g.mov=Math.round(m);
  // Parapente : distance, temps en mouvement et altitudes ne parlent que de ce qui est fait à pied ; le reste est compté à part
  if(air){let d=0,s=0,v=0,a=1/0,b=-1/0;for(let i=1;i<n;i++){const t=T[i]-T[i-1],l=C[i]-C[i-1];if(air[i]){v+=t;continue}d+=l;if(t>0&&l/t>lent)s+=t;if(Z){a=Math.min(a,Z[i]);b=Math.max(b,Z[i])}}g.d=Math.round(d);g.mov=Math.round(s);g.vl=Math.round(v);if(b>=a){g.lo=Math.round(a);g.hi=Math.round(b)}else{delete g.lo;delete g.hi}}
  // Descentes : au moins 30 m perdus d'affilée
  let R=[];if(Z&&/ski|piste/.test(act)){R=descentes(Z);
   // Avec les pistes de la carte : descendre en cabine n'est pas skier, et on compte les pistes suivies
   try{const S=await Promise.race([STA.descentes(R.map(([x,y])=>Q.slice(x,y+1))),new Promise((_,k)=>setTimeout(()=>k(new Error('lent')),8000))]);R=R.filter((_,i)=>!S[i].r);g.pi=[...new Set(S.flatMap(x=>x.r?[]:x.p))]}catch{}
   if(Zb&&act==='piste')g.b[1]=Math.round(R.reduce((a,[x,y])=>a+Z0[x]-Z0[y],0));g.nb=R.length;g.dr=Math.round(R.reduce((a,[x,y])=>a+Z[x]-Z[y],0));g.ds=Math.round(R.reduce((a,[x,y])=>a+C[y]-C[x],0));g.dd=Math.round(Math.max(0,...R.map(([x,y])=>Z[x]-Z[y])))}
  // Vitesse max tenue 3 secondes, d'après la vitesse Doppler du GPS quand elle existe
  const dans=act==='piste'?i=>R.some(([x,y])=>i>=x&&i<=y):()=>true,brute=P.map((q,i)=>i&&!q[5]?dist(P[i-1],q)/Math.max(.5,q[3]-P[i-1][3]):0),
  // Sans vitesse Doppler, un point bien plus rapide que ses voisins est un saut du GPS
  saut=j=>P[j][4]==null&&brute[j]>5+1.5*mediane(brute.slice(Math.max(1,j-5),j+6).filter((_,k,a)=>a.length>1));let vm=0;for(let j=1,i=0;j<n;j++){if(P[j][5]||P[j][3]-P[j-1][3]>4||saut(j)){i=j;continue}while(i<j-1&&T[j]-T[i+1]>=3)i++;const t=T[j]-T[i];if(t<3||t>8||!dans(j))continue;let v=(C[j]-C[i])/t;const w=[];for(let k=i;k<=j;k++)if(P[k][4]!=null)w.push(P[k][4]);if(w.length===j-i+1)v=Math.min(w.reduce((a,x)=>a+x,0)/w.length,v*1.35+1);vm=Math.max(vm,v)}g.vm=Math.round(vm*36)/10;
  // Temps le plus court pour gagner X sur une grandeur croissante (distance ou montée)
  const vite=(A,X)=>{let b=null;for(let j=1,i=0;j<n;j++){while(i<j&&A[j]-A[i+1]>=X)i++;if(A[j]-A[i]<X)continue;const k=A[i+1]-A[i],t0=k>0?T[i]+(T[i+1]-T[i])*Math.min(1,(A[j]-X-A[i])/k):T[i],t=T[j]-t0;if(b==null||t<b)b=t}return b&&Math.round(b)};
  g.k={};for(const x of KM[act]||[]){const t=vite(C,x*1000);if(t)g.k[x]=t}g.m={};if(Z)for(const x of UP[act]||[]){const t=vite(V,x);if(t)g.m[x]=t}
  // Tracé allégé pour la carte, à 3 m près
  let tol=3,I;const c0=Math.cos(P[0][0]*Math.PI/180)*111195,pt=P.map((q,i)=>Object.assign(L.point(q[1]*c0,q[0]*111195),{i}));do{I=L.LineUtil.simplify(pt,tol).map(p=>p.i);tol*=1.6}while(I.length>4000);
  return{g,h:I.map(i=>Math.round(P[i][3])),pts:I.map(i=>Z?[P[i][0],P[i][1],Math.round(Z[i]*10)/10]:[P[i][0],P[i][1]])}};
 // À ski de piste, seulement ce qui est descendu skis aux pieds : ni les cabines, ni les creux sous les remontées
 const skie=g=>g.dr??g.n??0,allure=(k,t,act)=>/trail|rando/.test(act)?`${chrono(t/k)} /km`:v1(k/t*3600),
 chiffres=(g,act,court)=>{const v=g.mov?g.d/g.mov*3.6:0,s=act==='piste';return[...(court?[]:[[s?'Distance avec remontées':act==='para'?'Distance à pied':'Distance',`${nk.format(g.d/1000)} km`],['Durée',duree(g.dur)]]),...(s?[['Descentes',g.nb?String(g.nb):''],['Distance skiée',g.ds?`${nk.format(g.ds/1000)} km`:''],['Dénivelé skié',skie(g)?`${nf.format(skie(g))} m`:''],['Plus longue descente',g.dd?`${nf.format(g.dd)} m`:'']]:[...(court?[]:[act==='para'?['Monté à pied',`${nf.format(g.u)} m`]:['Dénivelé',`+${nf.format(g.u)} m, −${nf.format(g.n)} m`]]),['Vitesse moyenne',v?v1(v):'']]),...(g.b?[['Mesure du dénivelé','Baromètre'],['Sans le baromètre',s?`${nf.format(g.b[1])} m`:act==='para'?`${nf.format(g.b[0])} m`:`+${nf.format(g.b[0])} m, −${nf.format(g.b[1])} m`]]:[]),[act==='para'?'En marche':'En mouvement',duree(g.mov)],['En vol ou en remontée',g.vl?duree(g.vl):''],['Sans signal GPS',g.mq?duree(g.mq):''],['Vitesse max',g.vm>0&&!/rando|raq|alpi|glace|para/.test(act)?v1(g.vm):''],['Altitude',g.hi!=null?`${nf.format(g.lo)} à ${nf.format(g.hi)} m`:''],
  ...Object.entries(g.k||{}).sort((a,b)=>a[0]-b[0]).map(([k,t])=>[`${nd.format(k)} km le plus rapide`,`${chrono(t)} (${allure(k,t,act)})`]),...Object.entries(g.m||{}).sort((a,b)=>a[0]-b[0]).map(([k,t])=>[`${nf.format(k)} m D+ le plus rapide`,`${chrono(t)} (${nf.format(k/t*3600)} m/h)`])].filter(x=>x[1])},
 bref=(g,act)=>[`${nk.format((act==='piste'&&g.ds||g.d)/1000)} km`,duree(g.dur),act==='piste'?`${nf.format(skie(g))} m de descente`:act==='para'?`${nf.format(g.u)} m montés à pied`:`D+ ${nf.format(g.u)} m`,g.vm>0&&!/rando|raq|alpi|glace|para/.test(act)?`max ${v1(g.vm)}`:''].filter(Boolean).join(' · ');
 const finir=async()=>{if(!E)return;const act=E.act;relacher();if(vu&&P.length&&vu[3]>P[P.length-1][3]&&!vu[5])P.push(vu);if(P.length<3||D<30){E=null;vider();gE.clearLayers();panneau();return say('Trace trop courte : rien n’a été enregistré.',6000)}
  E.etat='fini';garder();panneau();say('Calcul de tes statistiques…');P.t0=E.t0;const jr=new Date(E.t0).toLocaleDateString('sv');let r;try{r=await analyser(P,act)}catch(e){E.etat='pause';garder();panneau();return say('Le calcul a échoué. Ta trace est gardée, réessaie.',6000)}
  const{g,pts,h}=r;if(E.manque)g.mq=E.manque;const a=pts[0],b=pts[pts.length-1],id=uid(),eid=uid(),quand=new Date(E.t0).toLocaleDateString('fr-FR',{day:'numeric',month:'long'});let nom=`${nomAct(act)} du ${quand}`;
  try{const o=await Promise.race([lieux(pts,g.d/1000,true),new Promise(k=>setTimeout(k,5000))]),h=g.hi!=null&&pts.reduce((m,q)=>q[2]>m[2]?q:m,pts[0]),s=h&&dist(h,a)>400&&act!=='piste'?await Promise.race([lieux([h,h],0,true),new Promise(k=>setTimeout(k,4000))]):null,f=[s?.dep,o?.arr,o?.dep].find(x=>x&&!x.loin&&(x!==o?.arr||dist(a,b)>400));if(f)nom=`${f.n}, ${quand}`}catch{}
  const p={id,name:nom.slice(0,80),act,but:'temps',dossier:newFolder('Mes sorties')?.id||'',km:Math.round(g.d/10)/100,up:g.u,dn:g.n,maj:Date.now(),data:JSON.stringify({wps:[a.slice(0,2),b.slice(0,2)],segs:[{snap:false,pts}],h}),gps:JSON.stringify(g),log:JSON.stringify([{id:eid,d:jr,e:0,t:[],g:1}])};
  // Avec un compte, la sortie reste aussi sur l'appareil jusqu'à ce que le serveur l'ait reçue
  const mettre=()=>{if(!user)return saveItem('routes',p);const surPlace=writeLocal('routes',[...local.routes.filter(x=>x.id!==id),p]);remote.routes=[...remote.routes.filter(x=>x.id!==id),p];cloud.put('routes',p).then(()=>{if(surPlace)writeLocal('routes',local.routes.filter(x=>x.id!==id))}).catch(cloudFail);lists();return true};
  const garde=()=>{if(!mettre()){E.etat='pause';garder();panneau();return false}MESURE.plus('gps');E=null;P=[];vider();gE.clearLayers();n0++;panneau();say('');bilan(id,eid);return true};if(full('routes')){E.etat='pause';garder();panneau();return gate('routes',garde,'Ta trace est gardée : connecte-toi pour l’enregistrer.')}garde()};
 const bilan=(id,eid)=>{const p=trajet(id);if(!p)return close();page('bilan '+id,()=>bilan(id,eid));const g=gpsDe(p),e=logOf(p).find(x=>x.id===eid),n=el('input',{type:'text',value:p.name,maxLength:80,'aria-label':'Nom de la sortie',onchange:()=>{const v=n.value.trim(),q=trajet(id);if(v&&q&&v!==q.name)saveItem('routes',{...q,name:v,maj:Date.now()})}}),big=(v,t)=>el('div',{},el('b',{},v),el('small',{},t)),s=p.act==='piste';let sur=0;
  const sup=el('button',{type:'button',className:'b2 w',onclick:()=>{if(Date.now()-sur>4000){sur=Date.now();sup.textContent='Confirmer la suppression ?';setTimeout(()=>sup.textContent='Supprimer cette sortie',4000);return}if(!dropItem('routes',id))return;close();say('Sortie supprimée.',3000)}},'Supprimer cette sortie');
  vue('Sortie enregistrée',el('section',{className:'fo'},n,el('div',{className:'gb'},big(`${nk.format((s&&g.ds||g.d)/1000)} km`,s?'skiés':'parcourus'),big(duree(g.dur),'au total'),s?big(`${nf.format(skie(g))} m`,'de descente'):big(`${nf.format(g.u)} m`,p.act==='para'?'montés à pied':'de montée'),/rando|raq|alpi|glace|para/.test(p.act)?big(`${nf.format(g.hi??0)} m`,'altitude max'):big(v1(g.vm),'vitesse max'))),el('section',{},el('h2',{},'Détail'),lignes(chiffres(g,p.act))),
   el('button',{type:'button',className:'bt',onclick:()=>noter(id,eid)},e?.e?'Modifier mes ressentis':'Noter mes ressentis'),el('button',{type:'button',className:'b2',onclick:()=>{n.blur();close();if(!e?.e)say('Sortie ajoutée. Tu pourras la compléter dans Profil, « Mes sorties ».',6000);else say('Sortie ajoutée à « Mes sorties ».',4000)}},e?.e?'Terminé':'Compléter plus tard'),el('button',{type:'button',className:'b2',onclick:()=>{n.blur();close();panel('');sheet(trajet(id),false,true)}},'Voir sur la carte'),sup)};
 // ---- Records personnels, par activité
 const records=k=>{page('records'+(k||''),()=>records(k));const G=routes.map(p=>[p,gpsDe(p)]).filter(x=>x[1]),A=ACT.filter(a=>G.some(([p])=>p.act===a));k=A.includes(k)?k:A[0];const L=G.filter(([p])=>p.act===k),top=(t,f,dit,min)=>{let b=null;for(const x of L){const v=f(x[1]);if(v>0&&(!b||(min?v<b[0]:v>b[0])))b=[v,x[0]]}return b&&[t,dit(b[0]),b[1]]},s=k==='piste',m=v=>`${nf.format(v)} m`,km=v=>`${nk.format(v/1000)} km`;
  const T=[!/rando|raq|alpi|glace|para/.test(k)&&top('Vitesse max',g=>g.vm,v1),k!=='para'&&top(s?'Plus grande distance skiée':'Plus longue distance',g=>s?g.ds:g.d,km),s?top('Plus gros dénivelé skié',skie,m):top(k==='para'?'Plus grande montée à pied':'Plus gros D+',g=>g.u,m),(s||k==='ski')&&top('Plus longue descente',g=>g.dd,m),s&&top('Descentes dans la journée',g=>g.nb,String),top('Altitude max',g=>g.hi,m),...(KM[k]||[]).map(x=>top(`${nd.format(x)} km`,g=>g.k?.[x],t=>`${chrono(t)} (${allure(x,t,k)})`,true)),...(UP[k]||[]).map(x=>top(`${nf.format(x)} m D+`,g=>g.m?.[x],t=>`${chrono(t)} (${nf.format(x/t*3600)} m/h)`,true))].filter(Boolean);
  vue('Mes records',el('section',{},el('h2',{},nomAct(k)),el('p',{className:'so'},`${L.length} ${L.length>1?'sorties enregistrées':'sortie enregistrée'}, ${km(L.reduce((a,x)=>a+(s?x[1].ds||0:x[1].d),0))} au total.`),...T.map(([t,v,p])=>el('button',{type:'button',className:'re',onclick:()=>{close();panel('');sheet(trajet(p.id),false,true)}},el('span',{},t),el('b',{},v),el('small',{},p.name)))));
  if(A.length>1)$('gdn').replaceChildren(...A.map(a=>el('button',{type:'button','aria-pressed':String(a===k),onclick:()=>records(a)},nomAct(a))))};
 const choisir=()=>{if(E)return say('Un enregistrement est déjà en cours.',4000);if(full('routes'))return gate('routes',choisir);page('enregistrer',()=>choisir());const F=favs(),A=[...F,...ACT.filter(a=>!F.includes(a))];let k=A.includes(store.get('enr.act'))?store.get('enr.act'):A[0];
  const B=A.map(a=>{const b=el('button',{type:'button','aria-pressed':String(a===k),onclick:()=>{k=a;B.forEach(x=>x.setAttribute('aria-pressed',String(x===b)))}},a==='autre'?'':ICO(a),nomAct(a));return b});
  vue('Enregistrer une trace',el('section',{},el('h2',{},'Quelle activité ?'),el('p',{className:'so'},window.Native?'Le GPS suit ta sortie, même téléphone verrouillé. Ne ferme pas l’appli depuis la liste des applis récentes.':'Dans un navigateur, garde la page ouverte et l’écran allumé. L’appli Android, elle, enregistre écran éteint.')),el('div',{className:'ga',role:'group','aria-label':'Activité'},...B),el('button',{type:'button',className:'bt',onclick:()=>demarrer(k)},'Démarrer'))};
 // Depuis la fiche d'un itinéraire : même activité, et l'avancement se lit sur son profil
 const partir=p=>{if(E)return say('Un enregistrement est déjà en cours.',4000);if(full('routes'))return gate('routes',()=>partir(p));if(p.id){mask(p.id,false);mask(keyOf(p),false)}demarrer(ACT.includes(p.act)?p.act:'autre',p.id);pins()};
 $('mg').onclick=$('eb').onclick=()=>{menu(false);choisir()};// Les boutons changent sous le doigt : « Pause » remplace « Démarrer », « Terminer » remplace « Pause ». Un double appui ne doit rien arrêter
 $('ep').onclick=()=>Date.now()<fige?0:E?.etat==='cours'?pause():reprendre();$('ef').onclick=()=>{if(Date.now()>=fige)finir()};
 // Enregistrement interrompu (appli fermée, page rechargée) : on le retrouve
 const retrouver=()=>{let e=null;try{e=JSON.parse(store.get('enr'))}catch{}if(!e?.act)return;E=e;P=[];for(let b=0;;b++){const t=store.get('enr.'+b);if(t==null)break;try{P.push(...JSON.parse(t))}catch{break}}const Q=P;P=[];for(const q of Q){P.push(q);compter(q)}vu=P[P.length-1]||null;if(E.etat==='cours')fermer(E.vu);trou=true;
  if(E.etat==='cours'){const f=Math.min(Date.now(),Math.max(P.length?E.t0+P[P.length-1][3]*1000:0,E.vif||0));E.ec+=Math.max(0,f-E.dep);E.dep=Date.now();reprendre();say('Enregistrement retrouvé, le suivi reprend. Ce que tu as fait entre-temps n’est pas compté.',7000)}else{E.etat='pause';battre()}dessiner()};
 return{descentes,skie,partir,choisir,records,bref,chiffres,duree,bilan,retrouver,get lignes(){return E?ligne:[]},get v(){return n0},suivre:()=>{suivi=true},lacher:()=>{suivi=false},get libre(){return!E},get actif(){return E?.etat==='cours'}}})();
const RUB={act:['pa','Mes activités'],sav:['fo','Mes sauvegardes'],vit:['pv','Mes vitesses'],pay:['py','Mes pays'],reg:['pz','Réglages']};let here=null,plusHaut=0;
// k : une rubrique, ou rien pour l'accueil du profil. haut : où reprendre la lecture
const rub=(k,haut=0)=>{const p=$('prof');if(k&&!here)plusHaut=p.scrollTop;here=k;for(const[n,[i]]of Object.entries(RUB))$(i).hidden=n!==k;for(const i of['pm','cou','pst','pcr'])$(i).hidden=!!k;$('ac').hidden=user?k!=='reg':!!k;$('prb').hidden=!k;p.classList.toggle('tete',!k);$('prt').textContent=k?RUB[k][1]:AVIS.pseudo||'Profil';rows();p.scrollTop=haut;SAISON.defile()};
$('prb').onclick=()=>{if(RETOUR.pas>1)return retour();if(here==='sav'&&openF!==null){openF=null;shelf()}rub(null,plusHaut)};
// Jour, nuit, ou selon le soleil
const themes=()=>{$('th').querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String(b.dataset.t===Theme.choix));b.onclick=()=>{Theme.poser(b.dataset.t);themes()}});$('tn').textContent=Theme.choix==='auto'?`Clair le jour, sombre une fois le soleil couché. En ce moment : ${Theme.nuit?'nuit':'jour'}.`:Theme.choix==='nuit'?'Toujours sombre. La carte, elle, garde ses couleurs.':'Toujours clair, même la nuit.';};themes();addEventListener('theme',themes);
const rows=()=>{const N=(n,t)=>`${n} ${t}${n>1?'s':''}`,compte=n=>n?nf.format(n):'',S=routes.reduce((t,p)=>t+logOf(p).length,0)+ESC.seances().length+MONTRE.sorties().length,aj=MONTRE.aAjouter;
 // [rubrique ou titre, nombre à droite, phrase en dessous s'il se passe quelque chose, action, icône]
 const G=[[['sav',compte(routes.length+pts.length),'',()=>rub('sav'),'sauvegardes'],
  ['Mes sorties',compte(S),aj?N(aj,'sortie')+' de ta montre à ajouter':'',()=>carnet(),'sorties'],
  ['Mes groupes','',SOR.dit()||POS.dit()||'',()=>GR.liste(),'groupe'],
  ...(user?[['act',compte(favs().length),'',()=>rub('act'),'activites']]:[])],
 [['Risque d’avalanche','','',()=>bera(),'avalanche'],
  ['Débuter sur Camptocamp','','',()=>guide('c2c'),'livre'],
  ['Comprendre les cotations','','',()=>guide('lire'),'cotations'],
  ['vit','','',()=>rub('vit'),'vitesses']],
 [...(AVIS.modo?[['Modération','',AVIS.aRelire==null?'':AVIS.aRelire?N(AVIS.aRelire,'publication')+' à relire':'Rien à relire',()=>AVIS.moderation(),'refuge']]:[]),
  ...(cloud?.donnerAvis?[['Donner mon avis','',SUI.reponse?'Tu as une réponse':'Une idée, un problème, un merci',()=>SUI.donner(),'avis']]:[]),
  ...(AVIS.modo&&cloud?.lireMesures?[['Suivi de l’appli','',SUI.aLire?SUI.aLire+' avis à lire':'',()=>SUI.resume(),'suivi']]:[]),
  ['Appareils et applications','',MONTRE.reliee?'Santé Connect':'Garmin et autres montres',()=>EXPORT.liste(),'montre'],
  ['pay',compte(mesPays.length),'',()=>rub('pay'),'carte'],
  ['reg','','',()=>rub('reg'),'reglages']]];
 const ligne=([k,n,t,go,d])=>{const b=el('button',{type:'button',onclick:go},el('span',{},el('b',{},RUB[k]?.[1]||k),...(t?[el('small',{},t)]:[])),el('i',{className:'nb'},n));if(RUB[k])b.dataset.r=k;b.insertAdjacentHTML('afterbegin',`<i class="tu">${AD(d,'t')}</i>`);return b};
 $('pm').replaceChildren(...G.map(L=>el('div',{className:'grp'},...L.map(ligne))));
 if(!here)$('prt').textContent=AVIS.pseudo||'Profil';SAISON.rendre();for(const i of['pmo','pde'])$(i).hidden||=!!here;$('rm').hidden=!user};
const pickF=(id,sel='pf',inp='nf')=>{const l=$(sel);l.replaceChildren(new Option('Sans dossier',''),...folders.map(f=>new Option(f.name,f.id)),new Option('+ Nouveau dossier…','+'));l.value=id;if(l.selectedIndex<0)l.value='';$(inp).hidden=true;$(inp).value=''};
for(const[sel,inp]of[['pf','nf'],['sf','sz'],['gf','gz'],['if','iz']])$(sel).onchange=e=>{const n=e.target.value==='+';$(inp).hidden=!n;if(n)$(inp).focus()};
const picked=(sel,inp)=>{const d=$(sel).value;if(d!=='+')return d;const v=$(inp).value;if(!v.trim()){say('Donne un nom au nouveau dossier.',4000);$(inp).focus();return null}return newFolder(v)?.id??null};
let sure=0;const card=p=>{cur=p;sure=0;$('pd').textContent='Supprimer';if(p){panel('');sheet(null,true)}$('pin').hidden=!p;document.body.classList.toggle('pin',!!p);pins();if(!p)return;
 const low=map.latLngToContainerPoint([p.lat,p.lon]).y-(map.getSize().y-$('pin').offsetHeight-60);if(low>0)map.panBy([0,low]); // garde le point visible au-dessus de la fiche
 $('pn').value=p.name;$('pt').value=p.note;pickF(p.dossier||'');$('pd').hidden=!pts.some(x=>x.id===p.id);
 const info=()=>{if(cur===p)$('pi').textContent=(p.alt!=null?nf.format(p.alt)+' m · ':'')+p.lat.toFixed(5)+', '+p.lon.toFixed(5)};info();
 if(p.alt==null)alt([p.lat,p.lon]).then(h=>{p.alt=Math.round(h);info()}).catch(()=>{})};
const newPin=q=>{if(SOR.vise)return;held=Date.now();down=fingers.size>0;if(cur&&($('pn').value||$('pt').value))return; // ne perd pas une saisie en cours
 if(full('points')){down=false;return gate('points',()=>newPin(q))}
 navigator.vibrate?.(15);card({id:uid(),name:'',note:'',lat:q.lat,lon:q.lng,alt:null,dossier:folders.some(f=>f.id===store.get('dossier'))?store.get('dossier'):'',maj:0})};
$('pin').onsubmit=e=>{e.preventDefault();const d=picked('pf','nf');if(d===null)return;
 const p={...cur,dossier:d,name:$('pn').value.trim()||'Point '+(pts.length+1),note:$('pt').value.trim(),maj:Date.now()};
 if(saveItem('points',p)){navigator.storage?.persist?.().catch(()=>{});store.set('dossier',d);if(masked.has(keyOf(p)))mask(keyOf(p),false);document.activeElement?.blur();card(null);say(`Point enregistré ${where()}.`,3000)}};
$('pd').onclick=()=>{if(Date.now()-sure>4000){sure=Date.now();$('pd').textContent='Confirmer ?';armer(()=>{sure=0;$('pd').textContent='Supprimer'},4000);return}
 ARME?.();if(dropItem('points',cur.id))card(null)};
$('pc').onclick=()=>card(null);$('pj').onclick=()=>{const{lat,lon}=cur;card(null);SIT.ajouter([lat,lon])};
// Appui long au doigt, clic droit à la souris ; jamais pendant la création d'itinéraire
let hold=0,at=null;const calm=()=>{clearTimeout(hold);hold=0};
// Appui maintenu sur le trait : une étape naît sous le doigt et le suit
box.addEventListener('pointerdown',e=>{if(!tracing||step||three||mode==='free'||grab||e.button||fingers.size>1||e.target.closest('.wp,button,a'))return;const o=surTrace(map.mouseEventToLatLng(e));if(!o)return;
 const g=grab={id:e.pointerId,x:e.clientX,y:e.clientY,on:false,sur:o,end:q=>segs[o.i]===o.v?split(o.i,o.v,[q.lat,q.lng],o.k):draw()};
 g.t=setTimeout(()=>{if(grab!==g)return;g.on=true;map.dragging.disable();bubble(null);g.m=L.marker([o.q[0],o.q[1]],{keyboard:false,icon:L.divIcon({className:'wp step up',html:'<i></i>',iconSize:[40,40]})}).addTo(gPts);navigator.vibrate?.(20)},350)});
box.addEventListener('pointerdown',e=>{calm();if(tracing||e.pointerType==='mouse'||fingers.size>1||e.target.closest('.pt,a'))return;at=map.mouseEventToContainerPoint(e);const q=map.mouseEventToLatLng(e);hold=setTimeout(()=>{hold=0;newPin(q)},550)});
box.addEventListener('pointermove',e=>{if(hold&&map.mouseEventToContainerPoint(e).distanceTo(at)>10)calm()});
for(const t of['pointerup','pointercancel'])window.addEventListener(t,()=>{if(hold)calm();else if(down){down=false;held=Date.now()}},true);
map.on('movestart zoomstart',calm);
map.on('contextmenu',e=>{if(tracing||down||Date.now()-held<900)return;calm();newPin(e.latlng)});
map.on('click',()=>{if(cur&&!tracing&&Date.now()-held>600)card(null)});
const far=()=>document.body.classList.toggle('far',map.getZoom()<13);map.on('zoomend',far);far();

