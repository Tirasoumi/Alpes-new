// ---------- Mes itinéraires ----------
const r6=v=>Math.round(v*1e6)/1e6;
// Fiche d'itinéraire. p : itinéraire enregistré ; sheet(null) : celui en cours de création ; close : ferme la fiche
let sureS=0;
const sheet=(p,close=false,zoom=false)=>{const was=look;look=close?null:p;sureS=0;FT.oublier();$('sv').hidden=close;document.body.classList.toggle('pin',!close&&!tracing||!!cur);if(close){TIV.range();spotAt(null);PR=null;if(was)trails();return}
 if(p){if(p.known)MESURE.vu('con');panel('');if(cur)card(null);document.body.classList.add('pin')}
 const w=p.known;$('sd').textContent='Supprimer';$('sn').value=p.name;pickF(keyOf(p),'sf','sz');$('sy').hidden=!w;$('sy').textContent=w?'Ajouter à mes itinéraires':'Enregistrer les changements';$('se').hidden=$('sd').hidden=!!w;$('sp').hidden=!!w||!user||!cloud?.publierTrace||lineOf(p).length<2;
 fiche(p);PREP.fiche(p);$('sg').disabled=enLecture.has(p);
 carnetFiche(p);const k=ACTS[p.act]?p.act:'rando';let e=null;try{e=estim(JSON.parse(p.data).segs,k)}catch{}
 // Quatre chiffres de même taille. Celui qui se règle est un bouton
 const gros=(...L)=>$('si').replaceChildren(...L.map(([v,u,t,f])=>{const c=[el('span',{},el('b',{},v),u?' '+u:''),el('small',{},t)];if(!f)return el('span',{},...c);const b=el('button',{type:'button','aria-label':`${t} : ${v}. Régler mes vitesses`,onclick:f},...c);b.lastChild.insertAdjacentHTML('beforeend','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20l1-5L16 4l4 4L9 19z"/></svg>');return b}));
 gros([nk.format(p.km||0),'km','Distance'],...(e?[[clock(e.h),'','Temps estimé',()=>tune(k)],[nf.format(e.u),'m','Montée'],[nf.format(e.n),'m','Descente']]:[]));$('sj').textContent=ACTS[k].name+(w?'':` · ${folderOf(p)?.name||'Sans dossier'}`);$('sgo').hidden=!!w;
 $('sk').textContent=e?`${speeds(k,e)}.${e.mix?'':` ${ACTS[k].velo&&e.hs?`Hors descente : distance ${clock(e.hd)}, montée ${clock(e.hz)}, le plus long plus la moitié de l’autre. Descente ${clock(e.hs)}.`:`Distance ${clock(e.hd)}, dénivelé ${clock(e.hz)} : le plus long, plus la moitié de l’autre.`}`}`:'Altitudes absentes : ni profil ni temps estimé. ';
 if(e)$('sk').append(' ',el('button',{type:'button',className:'lk',onclick:()=>tune(k)},'Régler mes vitesses'));
 const G=gpsDe(p);$('svm').hidden=!G;$('svc').checked=!!G&&!cache(p);if(G){const s=p.act==='piste';gros([nk.format((s&&G.ds||G.d)/1000),'km',s&&G.ds?'Skiés':'Distance'],[ENR.duree(G.dur),'','Durée'],...(s?[[nf.format(ENR.skie(G)),'m','Descente']]:[[nf.format(G.u),'m','Montée'],[nf.format(G.n),'m','Descente']]));$('sj').textContent=`${nomAct(p.act)} · ${folderOf(p)?.name||'Sans dossier'}`;$('sgo').hidden=true;$('sk').replaceChildren(lignes(ENR.chiffres(G,p.act,true)));$('se').hidden=true}
 trails();profile(p);FT.ouvrir(p);$('sv').scrollTop=0;TIV.mettre();if(zoom&&lineOf(p).length)map.fitBounds(L.latLngBounds(lineOf(p).map(q=>[q[0],q[1]])),{paddingTopLeft:[30,innerWidth<800?135:80],paddingBottomRight:[30,$('sv').offsetHeight+25],maxZoom:15})};
$('sn').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.target.blur()}};
$('sv').oninput=$('sv').onchange=()=>{const p=look;if(p&&!p.known)$('sy').hidden=$('sn').value.trim()===p.name&&$('sf').value===keyOf(p)};
// Profil altimétrique : le doigt (ou les flèches) parcourt le tracé, un repère suit sur la carte
let PR=null,mark=null;
const spotAt=q=>{mark?.remove();mark=null;if(!q)return;const e=el('div',{className:'cu'});mark=three?new maplibregl.Marker({element:e}).setLngLat([q[1],q[0]]).addTo(gl):L.marker([q[0],q[1]],{interactive:false,keyboard:false,zIndexOffset:900,icon:L.divIcon({className:'cu',iconSize:[18,18]})}).addTo(map)};
const profile=p=>{spotAt(null);PR=null;const t=lineOf(p),box=$('pr'),ok=t.length>1&&t.every(q=>q[2]!=null);box.hidden=$('pl').hidden=$('ptq').hidden=!ok;$('ptc').checked=PENTE.on;if(!ok)return;const pm=PENTE.fin(p.act);$('ptl').querySelectorAll('span').forEach((e,i)=>e.textContent=['descente '+pm+' %','plat','montée '+pm+' %'][i]);$('ptl').lastChild.textContent=(pm===60||p.act==='raq'?'Pente de la trace, pas celle du versant, souvent plus raide. ':'')+'Moyenne sur 200 m : un ressaut court n’apparaît pas.';
 const D=[0],U=[0];let ref=t[0][2],up=0;for(let i=1;i<t.length;i++){D.push(D[i-1]+dist(t[i-1],t[i]));const z=t[i][2]-ref;if(z>=8){up+=z;ref=t[i][2]}else if(z<=-8)ref=t[i][2];U.push(up)}
 const W=Math.max(200,box.clientWidth),R=FT.reperes(p),H=146,x0=44,x1=W-8,y0=R.length?36:10,y1=H-20,T=D[D.length-1]||1;let lo=Infinity,hi=-Infinity;for(const q of t){lo=Math.min(lo,q[2]);hi=Math.max(hi,q[2])}
 // Au moins 100 m d'amplitude, pour ne pas dramatiser un tracé plat ; graduations rondes
 const mid=(lo+hi)/2,a=Math.min(lo,mid-50),b=Math.max(hi,mid+50),st=[20,50,100,200,500,1000,2000].find(v=>(b-a)/v<=3.5)||5000,X=d=>x0+(x1-x0)*d/T,Y=z=>y1-(y1-y0)*(z-a)/(b-a);
 const bins=new Map();t.forEach((q,i)=>{const k=Math.round(X(D[i])),o=bins.get(k);if(!o)bins.set(k,[i,i,i]);else{if(q[2]<t[o[0]][2])o[0]=i;if(q[2]>t[o[1]][2])o[1]=i;o[2]=i}});
 const pts=[...bins.values()].flatMap(o=>[...new Set(o)].sort((x,y)=>x-y)).map(i=>X(D[i]).toFixed(1)+' '+Y(t[i][2]).toFixed(1)).join('L');
 let g='';for(let z=Math.ceil(a/st)*st;z<=b;z+=st)g+=`<path d="M${x0} ${Y(z).toFixed(1)}H${x1}" stroke="var(--line)"/><text x="${x0-5}" y="${(Y(z)+4).toFixed(1)}" text-anchor="end">${nf.format(z)}</text>`;
 const kst=[.5,1,2,5,10,20,50,100,200,500].find(v=>T/1000/v<=5)||1000;for(let k=0;k<=T/1000;k+=kst){const x=X(k*1000);if(k===0||x<x1-30)g+=`<text x="${x.toFixed(1)}" y="${H-5}" text-anchor="${k?'middle':'start'}">${String(k).replace('.',',')}</text>`}
 // Refuges, cols et sommets au-dessus du profil, à 30 px au moins l'un de l'autre
 const pris=[];let rep='';for(const r of R){const x=Math.max(x0+10,Math.min(x1-10,X(D[r.i])));if(pris.length>5||pris.some(v=>Math.abs(v-x)<30))continue;pris.push(x);rep+=`<path d="M${x.toFixed(1)} 24V${Y(t[r.i][2]).toFixed(1)}" stroke="var(--soft)" stroke-width="1.5" stroke-dasharray="2 3"/><use href="#i-${r.ic}" x="${(x-11).toFixed(1)}" y="1" width="22" height="22"/>`}
 // En couleur, une bande par pixel, coiffée d'un filet à la couleur du texte : les descentes raides restent lisibles la nuit
 const C=FT.teintes(t)||PENTE.teintes(t,p.act);let bandes='';if(C){let x=x0,y=Y(t[0][2]);for(const o of bins.values()){const i=o[2],X2=X(D[i]),Y2=Y(t[i][2]);if(X2>x)bandes+=`<path d="M${x.toFixed(1)} ${y1}V${y.toFixed(1)}L${(X2+.4).toFixed(1)} ${Y2.toFixed(1)}V${y1}Z" fill="${C[i]}"/>`;x=X2;y=Y2}}
 box.innerHTML=`<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${g}<text x="${x1}" y="${H-5}" text-anchor="end">km</text>${bandes||`<path d="M${x0} ${y1}L${pts}L${x1} ${y1}Z" fill="var(--trace)" opacity=".16"/>`}<path d="M${pts}" fill="none" stroke="var(${bandes?'--ink':'--trace'})" stroke-width="2" stroke-linejoin="round"/>${rep}<g id="pc1" visibility="hidden"><path d="M0 ${y0-4}V${y1}" stroke="var(--ink)"/><circle r="5" fill="var(--ink)" stroke="var(--bg)" stroke-width="2"/></g></svg>`;
 PR={t,D,U,X,Y,x0,x1,T,W,i:-1};box.setAttribute('aria-valuemax',t.length-1);box.setAttribute('aria-valuenow',0);box.setAttribute('aria-valuetext','Départ');
 $('pl').textContent=`Glisse le doigt sur le profil pour le parcourir.`};
const scrub=i=>{const P=PR;if(!P)return;const{t,D,U}=P;i=Math.max(0,Math.min(t.length-1,i));P.i=i;let a=i,b=i;while(a>0&&D[i]-D[a]<100)a--;while(b<t.length-1&&D[b]-D[i]<100)b++;const s=D[b]>D[a]?Math.round((t[b][2]-t[a][2])/(D[b]-D[a])*100):0;
 const g=$('pc1');g.setAttribute('visibility','visible');g.setAttribute('transform',`translate(${P.X(D[i])} 0)`);g.lastChild.setAttribute('cy',P.Y(t[i][2]));
 const v=`km ${nk.format(D[i]/1000)} · ${nf.format(t[i][2])} m · D+ ${nf.format(U[i])} m · pente ${s>0?'+':s<0?'−':''}${Math.abs(s)} %`,ici=FT.nom(t,D,i);$('pl').textContent=ici?`km ${nk.format(D[i]/1000)} · ${nf.format(t[i][2])} m`:v;$('pl').prepend(ici?el('b',{},ici):'');$('pr').setAttribute('aria-valuenow',i);$('pr').setAttribute('aria-valuetext',ici+v);spotAt(t[i])};
const near=e=>{const P=PR;if(!P)return;const b=$('pr').getBoundingClientRect(),d=((e.clientX-b.left)*P.W/b.width-P.x0)/(P.x1-P.x0)*P.T;let a=0,z=P.D.length-1;while(z-a>1){const m=(a+z)>>1;P.D[m]<d?a=m:z=m}scrub(Math.abs(P.D[a]-d)<Math.abs(P.D[z]-d)?a:z)};
$('pr').addEventListener('pointerdown',e=>{try{$('pr').setPointerCapture(e.pointerId)}catch{}near(e)});$('pr').addEventListener('pointermove',e=>{if(e.buttons||e.pointerType==='mouse')near(e)});
$('pr').addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key];if(!k||!PR)return;e.preventDefault();scrub((PR.i<0?0:PR.i)+k*Math.max(1,Math.round(PR.t.length/60)))});
$('ptl').querySelector('i').style.background=PENTE.fond;$('ptc').onchange=()=>{FT.oublier();PENTE.poser($('ptc').checked);draw();trails();if(look)profile(look)};
$('svc').onchange=()=>{const p=look;if(!p)return;if($('svc').checked&&masked.has(keyOf(p))){for(const q of routes)if(q.id!==p.id&&keyOf(q)===keyOf(p))mask(q.id,true);mask(keyOf(p),false)}mask(p.id,!$('svc').checked);trails();shelf()};
$('sc').onclick=()=>sheet(null,true);$('sgo').onclick=()=>ENR.partir(look);
// Les autres parties d'un tracé interrompu suivent l'itinéraire gardé, tant que le compte peut les recevoir
const avecSuites=(data,A)=>{if(!A?.length)return{};const t=JSON.stringify({...JSON.parse(data),autres:A.map(l=>l.map(q=>[r6(q[0]),r6(q[1])]))});return t.length<6e5?{data:t}:{}};
$('sv').onsubmit=e=>{e.preventDefault();const{known:w,...o}=look,p=w?{...o,id:uid(),...(w.nfo?{info:JSON.stringify({...w.nfo,wait:false,part:w.part||(w.autres?.length?`${nk.format(o.km)} km`:''),manque:w.manque})}:{}),...avecSuites(o.data,w.autres)}:o,d=picked('sf','sz');if(w&&full('routes'))return gate('routes',()=>$('sv').requestSubmit());if(d===null)return;if(!saveItem('routes',{...p,name:$('sn').value.trim().replace(/\s+/g,' ')||p.name,dossier:d,maj:Date.now()}))return;
 if(masked.has(d))mask(d,false);document.activeElement?.blur();sheet(null,true);lists();say(w?'Ajouté à tes itinéraires.':'Itinéraire enregistré.',3000)};
// Enregistre le tracé avec le nom et le dossier choisis au départ, puis quitte l'édition
$('rs').onclick=()=>{if(segs.some(v=>!v.pts)||!segs.length)return;if(full('routes')&&!local.routes.some(x=>x.id===rid))return gate('routes',$('rs').onclick);const t=track(),[up,dn]=t.every(v=>v[2]!=null)?climb(t):[null,null],d=folders.some(f=>f.id===dos)?dos:'',name=$('gn').value.trim()||`${ACTS[act].name} du ${new Date().toLocaleDateString('fr-FR')}`;
 // En texte : la base n'accepte pas les listes de listes
 const data=JSON.stringify({wps:wps.map(v=>v.map(r6)),segs:segs.map(v=>({snap:v.snap,...voie(v),...(v.off?{off:true}:{}),...(v.walk?{walk:true}:{}),...reserve(v),pts:v.pts.map(w=>w[2]==null?[r6(w[0]),r6(w[1])]:[r6(w[0]),r6(w[1]),w[2]])})),...PREP.recues(trajet(rid))}),
  // La source et ses réserves restent après une modification ; les lieux traversés, peut-être faux, non
  av=trajet(rid),src=av&&nfo(av),garde=src?{...avecSuites(data,suites(av)),info:JSON.stringify({...src,t:/, modifié$/.test(src.t)?src.t:src.t+', modifié',a:[],wait:false})}:{};
 const id=rid||uid();if(!saveItem('routes',{id,name,dossier:d,act,but:goal,km:Math.round(long(t)/10)/100,up:up&&Math.round(up),dn:dn&&Math.round(dn),maj:Date.now(),data,...garde,...(trajet(rid)?.log?{log:trajet(rid).log}:{})}))return;
 navigator.storage?.persist?.().catch(()=>{});if(masked.has(d))mask(d,false);blank();trace(false);lists();const f=folders.find(x=>x.id===d);say(`« ${name} » enregistré ${f?`dans « ${f.name} »`:where()}.`,6000,['Exporter',()=>{const p=trajet(id);if(p)telecharger(p)}])};
const load=p=>{if(three)view3D(false);try{const o=JSON.parse(p.data);if(!(o.wps.length>1)||o.segs.length!==o.wps.length-1)throw 0;blank();wps=o.wps;segs=o.segs;rid=p.id;dos=keyOf(p);act=ACTS[p.act]?p.act:'rando';goal=GOALS[p.but]?p.but:'temps';chg=false;$('gn').value=p.name;step=0;if(!tracing)trace(true);setMode('snap');lists();kind();draw();run();say('Maintiens un point pour le déplacer, plus longtemps sans bouger pour le supprimer. Touche le tracé pour ajouter une étape.',7000);
  map.fitBounds(L.latLngBounds(track().map(q=>[q[0],q[1]])),{paddingTopLeft:[30,Math.min(150,map.getSize().y*.2)],paddingBottomRight:[70,320],maxZoom:16})}catch{say('Cet itinéraire est illisible.',5000)}};
$('se').onclick=()=>{const p=look;sheet(null,true);load(p)};
$('sg').onclick=()=>telecharger(look);$('sp').onclick=()=>TRA.partager(look);
$('sd').onclick=()=>{if(Date.now()-sureS>4000){sureS=Date.now();$('sd').textContent=logOf(look).length?'Journal compris ?':'Confirmer ?';setTimeout(()=>$('sd').textContent='Supprimer',4000);return}
 sureS=0;const id=look.id;sheet(null,true);if(dropItem('routes',id)){draw();say('Itinéraire supprimé.',3000)}};
map.on('zoomend',()=>document.body.classList.toggle('far2',map.getZoom()<11));document.body.classList.toggle('far2',map.getZoom()<11);


