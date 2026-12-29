// ---------- Itinéraire ----------
// wps : points posés. segs[i] relie wps[i] à wps[i+1] : {snap, pts:[[lat,lon,alt]…] ou null tant que le calcul n'est pas fini}.
let routes=[],wps=[],segs=[],rid=null,act=null,goal='temps',chg=true,past=[],mode='snap',tracing=false,busy=false,dos='',step=0;
const R6=6371008.8,rad=Math.PI/180;
const dist=(a,b)=>{const u=Math.sin((b[0]-a[0])*rad/2),w=Math.sin((b[1]-a[1])*rad/2);return 2*R6*Math.asin(Math.sqrt(u*u+Math.cos(a[0]*rad)*Math.cos(b[0]*rad)*w*w))};
const dense=(p,step)=>{const o=[p[0]];for(let i=1;i<p.length;i++){const n=Math.min(500,Math.max(1,Math.ceil(dist(p[i-1],p[i])/step)));for(let k=1;k<=n;k++)o.push([p[i-1][0]+(p[i][0]-p[i-1][0])*k/n,p[i-1][1]+(p[i][1]-p[i-1][1])*k/n])}return o};

// Altitude : tuiles de relief Terrarium (altitude codée dans la couleur)
const DZ=13,dem=new Map();
const demTile=(x,y)=>{const k=x+'/'+y;if(!dem.has(k))dem.set(k,new Promise((ok,ko)=>{const im=new Image();im.crossOrigin='anonymous';
 im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0);ok(g.getImageData(0,0,256,256).data)};
 im.onerror=()=>{dem.delete(k);ko(new Error('relief'))};im.src=`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${DZ}/${k}.png`}));return dem.get(k)};
const px=async(X,Y)=>{const d=await demTile(X>>8,Y>>8),i=((Y&255)*256+(X&255))*4;return d[i]*256+d[i+1]+d[i+2]/256-32768};
const alt=async([la,lo])=>{const[u,w]=norm([lo,la]),n=256*2**DZ,x=u*n-.5,y=w*n-.5,X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y;
 const[a,b,c,d]=await Promise.all([px(X,Y),px(X+1,Y),px(X,Y+1),px(X+1,Y+1)]);return(a*(1-f)+b*f)*(1-g)+(c*(1-f)+d*f)*g};
// Le relief a une maille de 10 à 30 m : à flanc de falaise, il invente des bosses. On lisse le long du tracé (en mètres de part et d'autre), davantage sur route.
const SOFT={route:250,gravel:110,vtt:80};
const smooth=(q,e,L)=>{const n=q.length,D=new Float64Array(n),S=new Float64Array(n+1);for(let i=0;i<n;i++){if(i)D[i]=D[i-1]+dist(q[i-1],q[i]);S[i+1]=S[i]+e[i]}
 let a=0,b=0;return q.map((v,i)=>{const w=Math.min(L,D[i],D[n-1]-D[i]);while(D[i]-D[a]>w)a++;while(a>0&&D[i]-D[a-1]<=w)a--;while(b<n-1&&D[b+1]-D[i]<=w)b++;while(b>i&&D[b]-D[i]>w)b--;return(S[b+1]-S[a])/(b+1-a)})};
// Altitudes de toute une liste de points : charge les tuiles une fois, puis calcule d'un trait
const alts=async P=>{const n=256*2**DZ,T=new Map(),Q=P.map(p=>{const[u,w]=norm([p[1],p[0]]),x=u*n-.5,y=w*n-.5;for(const X of[Math.floor(x),Math.floor(x)+1])for(const Y of[Math.floor(y),Math.floor(y)+1])T.set((X>>8)+'/'+(Y>>8),null);return[x,y]});
 await Promise.all([...T.keys()].map(async k=>{T.set(k,await demTile(...k.split('/').map(Number)))}));
 const h=(X,Y)=>{const d=T.get((X>>8)+'/'+(Y>>8)),i=((Y&255)*256+(X&255))*4;return d[i]*256+d[i+1]+d[i+2]/256-32768};
 return Q.map(([x,y])=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,g=y-Y;return(h(X,Y)*(1-f)+h(X+1,Y)*f)*(1-g)+(h(X,Y+1)*(1-f)+h(X+1,Y+1)*f)*g})};
const withAlt=async(p,k=act)=>{const q=dense(p,30);try{const e=smooth(q,await alts(q),SOFT[k]||45);return q.map((v,i)=>[v[0],v[1],Math.round(e[i]*10)/10])}catch{return q}};

// Suivi des sentiers : calcul IGN en France, sinon moteurs OpenStreetMap essayés l'un après l'autre
class NoPath extends Error{}
const get=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);
 try{const r=await fetch(u,{signal:c.signal});return[r.ok,await r.text(),r.status]}catch(e){throw new Error(c.signal.aborted?'délai dépassé':'réseau')}finally{clearTimeout(t)}};
const poly6=e=>{const o=[];let i=0,la=0,lo=0;const n=()=>{let v=0,s=0,c;do{c=e.charCodeAt(i++)-63;v|=(c&31)<<s;s+=5}while(c>=32);return v&1?~(v>>1):v>>1};while(i<e.length){la+=n();lo+=n();o.push([la/1e6,lo/1e6])}return o};
const valhalla=(costing,options,alternates=0,spot)=>async(a,b)=>{const[ok,x,n]=await get('https://valhalla1.openstreetmap.de/route?json='+encodeURIComponent(JSON.stringify({locations:[a,b].map(p=>({lat:p[0],lon:p[1],...spot})),costing,costing_options:{[costing]:options},alternates,directions_type:'none'})));
 if(!ok){if(/"error_code":\s*(171|442)\b/.test(x))throw new NoPath();throw new Error(n)}const d=JSON.parse(x);return[d.trip,...(d.alternates||[]).map(v=>v.trip)].map(t=>poly6(t.legs[0].shape))};
// Mètres non goudronnés, ou sur piste, sentier ou trottoir. Refuse un tracé interdit aux vélos (voie rapide).
const rough=async p=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),12000);try{const x=await fetch('https://valhalla1.openstreetmap.de/trace_attributes',{method:'POST',signal:c.signal,body:JSON.stringify({shape:p.map(q=>({lat:q[0],lon:q[1]})),shape_match:'edge_walk',costing:'bicycle',filters:{attributes:['edge.length','edge.surface','edge.use'],action:'include'}})}),d=await x.json();
 if(!d.edges)return d.error_code===443||d.error_code===442?Infinity:null;return d.edges.reduce((n,e)=>n+(!/^paved/.test(e.surface)||/track|path|footway|steps|pedestrian|mountain/.test(e.use)?e.length*1000:0),0)}catch{return null}finally{clearTimeout(t)}};
const ll=p=>p[1].toFixed(6)+','+p[0].toFixed(6);
const brouter=profile=>async(a,b)=>{const[ok,x,n]=await get('https://brouter.de/brouter?lonlats='+encodeURIComponent(ll(a)+'|'+ll(b))+`&profile=${profile}&alternativeidx=0&format=geojson`);
 if(!ok||x[0]!=='{'){if(/not mapped|no track found|island/i.test(x))throw new NoPath();throw new Error(n)}return JSON.parse(x).features[0].geometry.coordinates.map(p=>[p[1],p[0]])};
const osrm=net=>async(a,b)=>{const[ok,x,n]=await get(`https://routing.openstreetmap.de/routed-${net}/route/v1/driving/${ll(a)};${ll(b)}?overview=full&geometries=geojson`);
 if(!ok){if(/NoRoute|NoSegment/.test(x))throw new NoPath();throw new Error(n)}return JSON.parse(x).routes[0].geometry.coordinates.map(p=>[p[1],p[0]])};
const within=(k,p)=>inside(SHAPES[k],...norm([p[1],p[0]]));
const ign=async(a,b)=>{if(!within('fr',a)||!within('fr',b))throw new Error('hors de France');
 const[ok,x,n]=await get(`https://data.geopf.fr/navigation/itineraire?resource=bdtopo-osrm&profile=pedestrian&optimization=shortest&start=${ll(a)}&end=${ll(b)}&geometryFormat=geojson&getSteps=false`);
 if(!ok){if(n===404||/no path|not found/i.test(x))throw new NoPath();throw new Error(n)}return JSON.parse(x).geometry.coordinates.map(p=>[p[1],p[0]])};

// Ski de rando : aucun moteur n'existe, donc on assemble les tracés officiels en réseau et on y cherche le plus court chemin.
// France : IGN et Fondation Petzl. Suisse : Club alpin et swisstopo. Italie : OpenStreetMap, très partiel.
const cells=new Map(),quick=(ms,p)=>Promise.race([p,new Promise((_,ko)=>setTimeout(()=>ko(new Error('délai dépassé')),ms))]);
const skiCell=(X,Y)=>{const k=X+'/'+Y;if(!cells.has(k)){const p=(async()=>{const w=X/10,z=Y/10,e=(X+1)/10,n=(Y+1)/10,mid=[[z,w],[z,e],[n,w],[n,e],[z+.05,w+.05]],on=c=>mid.some(q=>within(c,q)),out=[],jobs=[];
  const txt=async u=>{const[ok,x,c]=await get(u);if(!ok)throw new Error(c);return JSON.parse(x)};
  const add=(id,g)=>{for(const l of g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:[])if(l.length>1)out.push([id,l.map(q=>[q[1],q[0]])])};
  if(on('fr'))jobs.push(txt(`https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=TRACES.RANDO.HIVERNALE:traces_rando_hivernale&OUTPUTFORMAT=application/json&SRSNAME=EPSG:4326&BBOX=${w},${z},${e},${n},EPSG:4326&COUNT=5000`).then(d=>d.features.forEach(f=>add(f.id,f.geometry))));
  if(on('ch'))jobs.push((async()=>{for(let o=0;o<200;o+=50){const d=await txt(`https://api3.geo.admin.ch/rest/services/all/MapServer/identify?geometryType=esriGeometryEnvelope&geometry=${w},${z},${e},${n}&mapExtent=${w},${z},${e},${n}&imageDisplay=500,500,96&tolerance=0&layers=all:ch.swisstopo-karto.skitouren&sr=4326&geometryFormat=geojson&returnGeometry=true&limit=50&offset=${o}`);d.results.forEach(f=>add(f.id,f.geometry));if(d.results.length<50)break}})());
  if(on('it'))jobs.push(quick(jobs.length?3500:12000,txt('https://overpass-api.de/api/interpreter?data='+encodeURIComponent(`[out:json][timeout:10];way["piste:type"="skitour"](${z},${w},${n},${e});out geom;`)).then(d=>d.elements.forEach(f=>out.push(['o'+f.id,f.geometry.map(q=>[q.lat,q.lon])])))));
  const R=await Promise.allSettled(jobs);if(R.length&&R.every(q=>q.status==='rejected'))throw R[0].reason;if(R.some(q=>q.status==='rejected'))setTimeout(()=>cells.delete(k),3e5);return out})();
  cells.set(k,p);p.catch(()=>cells.delete(k))}return cells.get(k)};
const ski=async(a,b)=>{const m=.012,x0=Math.floor((Math.min(a[1],b[1])-m)*10),x1=Math.floor((Math.max(a[1],b[1])+m)*10),y0=Math.floor((Math.min(a[0],b[0])-m)*10),y1=Math.floor((Math.max(a[0],b[0])+m)*10);
 if((x1-x0+1)*(y1-y0+1)>12)throw new NoPath('Points trop éloignés pour le ski de rando : ajoute un point intermédiaire.');
 const jobs=[];for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)jobs.push(skiCell(x,y));
 const lines=new Map();(await Promise.all(jobs)).flat().forEach(([id,l])=>lines.set(id+'|'+l[0]+'|'+l.length,l));
 const N=[],E=[],ix=new Map(),grid=new Map(),G=p=>[Math.floor(p[0]*740),Math.floor(p[1]*510)]; // mailles d'environ 150 m
 const node=p=>{const k=p[0].toFixed(5)+','+p[1].toFixed(5);let i=ix.get(k);if(i===undefined){i=N.length;ix.set(k,i);N.push(p);E.push([]);const g=G(p).join();grid.has(g)?grid.get(g).push(i):grid.set(g,[i])}return i};
 const link=(i,j,c)=>{if(i!==j){E[i].push([j,c]);E[j].push([i,c])}},ends=[];
 for(const l of lines.values()){const q=dense(l,40),own=new Set();let v=node(q[0]);own.add(v);const first=v;for(let i=1;i<q.length;i++){const w=node(q[i]);link(v,w,dist(N[v],N[w]));v=w;own.add(w)}ends.push([first,own],[v,own])}
 // Les tracés publiés ne se touchent pas toujours : raccorde leurs extrémités à trois voisins au plus, à moins de 150 m, en comptant ces mètres triple
 for(const[i,own]of ends){const[g,h]=G(N[i]),c=[],pick=[];for(let u=-1;u<2;u++)for(let w=-1;w<2;w++)for(const j of grid.get((g+u)+','+(h+w))||[])if(!own.has(j)){const d=dist(N[i],N[j]);if(d<150)c.push([d,j])}
  c.sort((x,y)=>x[0]-y[0]);for(const[d,j]of c){if(pick.length===3)break;if(pick.every(o=>dist(N[o],N[j])>70)){pick.push(j);link(i,j,d*3)}}}
 // Départ et arrivée : tous les tracés proches sont possibles, pas seulement le plus près
 const M=N.length,gate=p=>{const i=N.push(p)-1;E.push([]);for(let j=0;j<M;j++){const d=dist(p,N[j]);if(d<300)link(i,j,d*3)}return i},S=gate(a),T=gate(b);if(!E[S].length||!E[T].length)throw new NoPath();
 let Z=null;if(goal!=='court')try{Z=await alts(N)}catch{}
 const path=cost=>{const D=new Float64Array(N.length).fill(Infinity),P=new Int32Array(N.length).fill(-1),H=[[0,S]];D[S]=0;
  const push=v=>{let i=H.push(v)-1;while(i){const u=(i-1)>>1;if(H[u][0]<=H[i][0])break;[H[u],H[i]]=[H[i],H[u]];i=u}},pop=()=>{const t=H[0],l=H.pop();if(H.length){H[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[i][0]<=H[c][0])break;[H[i],H[c]]=[H[c],H[i]];i=c}}return t};
  while(H.length){const[d,i]=pop();if(i===T)break;if(d>D[i])continue;for(const[j,c]of E[i]){const w=d+cost(c,Z?Z[j]-Z[i]:0);if(w<D[j]){D[j]=w;P[j]=i;push([w,j])}}}
  if(D[T]===Infinity)throw new NoPath();const o=[];for(let i=P[T];i>=0&&i!==S;i=P[i])o.push(N[i]);if(o.length<2)throw new NoPath();return o.reverse()};
 const out=[path(c=>c)];if(Z){const[v,u,w]=pace('ski');out.push(path(goal==='plat'?(c,z)=>Math.max(z,0)+c*.01:(c,z)=>c/v/1000+(z>0?z/u:-z/w)))}return out};

// Chaque activité a son réseau et ses moteurs, essayés dans l'ordre
// `best` : demandes comparées entre elles selon la priorité. `use` : secours, essayés un par un si aucune n'aboutit.
// `pace` : km/h à plat, m/h en montée, m/h en descente ; sert au temps estimé. `elec` : la même chose à vélo électrique, estimée. `voie` : propose « Par la route ».
const GOALS={temps:'Meilleur temps',court:'Plus court',plat:'Moins de D+'};
const IGN=['IGN',ign],BR=p=>['BRouter',brouter(p)],OS=n=>['OSRM',osrm(n)];
const V=(costing,o,strict)=>g=>[['Valhalla',valhalla(costing,o,2)],...(g==='court'?[['Valhalla',valhalla(costing,{...o,...strict,shortest:true},1)]]:g==='plat'?[['Valhalla',valhalla(costing,{...o,use_hills:0},2)]]:[])];
const foot=o=>V('pedestrian',{use_tracks:1,...o}),bike=(o,strict)=>V('bicycle',o,strict),plus=f=>g=>[IGN,...f(g)];
// Vélo de route : routes goudronnées, points calés sur de vraies rues. Secours : routes ouvertes aux voitures, sans autoroute.
const TAR={bicycle_type:'Road',use_roads:1,use_hills:.6,avoid_bad_surfaces:1},STREET={search_filter:{min_road_class:'residential'}};
const byCar=valhalla('auto',{use_highways:0,use_tolls:0,use_tracks:0,exclude_unpaved:true},0,STREET);
const ACTS={
 rando:{detour:3,found:'Sentier balisé',name:'À pied',on:'Sur sentiers',none:'sentier',pace:[4,300,500],best:plus(foot({max_hiking_difficulty:4,use_hills:1,walkway_factor:.8})),use:[BR('hiking-mountain'),OS('foot')]},
 trail:{detour:3,found:'Sentier connu',name:'Trail',on:'Sur sentiers',none:'sentier',pace:[9,800,1600],best:plus(foot({max_hiking_difficulty:4,use_hills:1,walkway_factor:.5,sidewalk_factor:1.5})),use:[BR('hiking-mountain')]},
 alpi:{detour:2.5,found:'Sentier connu',name:'Alpinisme',on:'Sur sentiers',none:'sentier',pace:[4,300,500],best:plus(foot({max_hiking_difficulty:6,use_hills:1})),use:[BR('hiking-mountain'),OS('foot')]},
 glace:{detour:2.5,found:'Sentier connu',name:'Cascade de glace',on:'Sur sentiers',none:'sentier',pace:[4,300,500],best:plus(foot({max_hiking_difficulty:6,use_hills:1})),use:[BR('hiking-mountain'),OS('foot')]},
 route:{detour:Infinity,found:'Route',name:'Vélo de route',on:'Sur routes',none:'route cyclable',pace:[25,800],velo:true,elec:[25,1100],tar:true,best:g=>[['Valhalla',valhalla('bicycle',TAR,2,STREET)],...(g==='court'?[['Valhalla',valhalla('bicycle',{...TAR,shortest:true},1,STREET)]]:[['Valhalla',valhalla('bicycle',{...TAR,use_hills:0},1,STREET)]])],use:[['Valhalla',valhalla('bicycle',TAR)],BR('fastbike'),OS('bike')]},
 gravel:{detour:2.5,found:'Itinéraire gravel connu',name:'Gravel',on:'Sur chemins',none:'chemin cyclable',pace:[18,650],velo:true,elec:[18,1000],best:bike({bicycle_type:'Cross',use_roads:.2,use_hills:.6,avoid_bad_surfaces:.1}),use:[BR('trekking'),OS('bike')]},
 vtt:{detour:2.5,found:'Itinéraire VTT connu',name:'VTT',on:'Sur chemins',none:'chemin cyclable',pace:[13,550,1500],velo:true,elec:[13,1000,1500],voie:true,best:bike({bicycle_type:'Mountain',use_roads:0,use_hills:.9,avoid_bad_surfaces:0}),use:[BR('trekking'),OS('bike')]},
 ski:{detour:3,found:'Itinéraire de ski connu',name:'Ski de rando',on:'Sur tracés',none:'tracé de ski de rando',pace:[4,400,2000],best:()=>[['Tracés',ski]],use:[]},
 // Sur les sentiers d'été, faute d'un réseau d'hiver : dit au premier tracé (33-calques-activites.js)
 raq:{detour:3,found:'Sentier connu',name:'Raquettes',on:'Sur sentiers',none:'sentier',pace:[3,300,500],best:plus(foot({max_hiking_difficulty:3,use_hills:1,walkway_factor:.8})),use:[BR('hiking-mountain'),OS('foot')]},
 // Hike & fly : le tracé est la montée à pied, le vol ne se trace pas
 para:{detour:3,found:'Sentier connu',name:'Parapente',on:'Sur sentiers',none:'sentier',pace:[4,300,500],best:plus(foot({max_hiking_difficulty:5,use_hills:1,walkway_factor:.8})),use:[BR('hiking-mountain'),OS('foot')]},
 autre:{detour:3,found:'Chemin connu',name:'Autre',on:'Sur chemins',none:'chemin',pace:[4,300,500],best:plus(foot({max_hiking_difficulty:6,use_hills:1})),use:[BR('hiking-mountain'),OS('foot')]}};
const long=t=>{let d=0;for(let i=1;i<t.length;i++)d+=dist(t[i-1],t[i]);return d};
// Vitesses réglées par l'utilisateur, par activité ; à défaut, celles d'ACTS
const nd=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}),LIM=[[1,60],[50,3000],[50,10000]];
// À vélo électrique, les vitesses réglées sont rangées à part, sous « vtt-e » : on retrouve les siennes en changeant de vélo
const deBase=c=>{const k=c.replace(/-e$/,''),A=Object.hasOwn(ACTS,k)&&ACTS[k];return A?c===k?A.pace:A.elec:null};
// Une vitesse de descente ajoutée depuis (VTT) complète un ancien réglage au lieu de l'effacer
const okPace=o=>Object.fromEntries(Object.entries(o&&typeof o==='object'?o:{}).map(([k,v])=>{const d=deBase(k);return[k,d&&Array.isArray(v)&&v.length===2&&d.length===3&&/^vtt/.test(k)?[...v,d[2]]:v,d]}).filter(([,v,d])=>d&&Array.isArray(v)&&v.length===d.length&&v.every((x,i)=>Number.isFinite(x)&&x>=LIM[i][0]&&x<=LIM[i][1])).map(([k,v])=>[k,v]));
const okElec=o=>(Array.isArray(o)?o:[]).filter((k,i,t)=>ACTS[k]?.elec&&t.indexOf(k)===i).sort();
let mine={},elec=[];try{mine=okPace(JSON.parse(store.get('vitesses')))}catch{}try{elec=okElec(JSON.parse(store.get('elec')))}catch{}
const cle=k=>elec.includes(k)?k+'-e':k,pace=k=>mine[cle(k)]||deBase(cle(k));
// Temps de marche classique : le plus long des deux temps (plat ou dénivelé), plus la moitié de l'autre
const hours=(d,up,dn,k)=>{const[v,u,w]=pace(k),h=d/1000/v,z=up/u+(w?dn/w:0);return Math.max(h,z)+Math.min(h,z)/2};
// Temps d'une suite de points. En VTT, une descente de plus de 5 % ne s'ajoute pas au plat : elle se compte seule, à la vitesse de descente, sans dépasser deux fois celle du plat
const temps=(t,k,plus=0)=>{const[u,n]=climb(t),[v,m,w]=pace(k);let d=long(t),hs=0;
 if(ACTS[k].velo&&w)for(let i=0;i<t.length-1;){let j=i,l=0;while(j<t.length-1&&l<100){l+=dist(t[j],t[j+1]);j++}const z=t[i][2]-t[j][2];if(l&&z/l>.05){d-=l;hs+=Math.max(z/w,l/2000/v)}i=j}
 d+=plus;return{h:hours(Math.max(0,d),u,hs||ACTS[k].velo?0:n,k)+hs,hd:Math.max(0,d)/1000/v,hz:u/m+(w&&!ACTS[k].velo?n/w:0),hs}};
// Temps d'un tracé enregistré ou en cours : hors sentier compté 40 % plus long, portage au rythme de la marche
const estim=(S,k)=>{const t=S.flatMap(v=>v.pts);if(!t.length||t.some(p=>p[2]==null))return null;const d=S.reduce((n,v)=>n+long(v.pts),0),[u,n]=climb(t),off=k!=='ski'&&S.some(v=>v.off),walk=S.some(v=>v.walk),mix=S.some(v=>v.off||v.walk),T=temps(t,k);
 return{d,u,n,off,walk,mix,...T,h:mix?S.reduce((s,v)=>{const q=v.walk?'rando':k;return s+temps(v.pts,q).h*(v.off&&q!=='ski'?1.4:1)},0):T.h}};
const clock=h=>{const q=Math.max(1,Math.round(h*12))*5;return q<60?q+' min':Math.floor(q/60)+' h '+String(q%60).padStart(2,'0')};
const speeds=(k,e)=>{const[a,b,c]=pace(k);return`${mine[cle(k)]?'Tes vitesses':'Hypothèses'}${elec.includes(k)?' en électrique':''} : ${nd.format(a)} km/h à plat, ${b} m/h en montée${c?`, ${c} m/h en descente`:', descente comptée comme du plat'}${e.off?', +40 % hors sentier':''}${e.walk?', portage au rythme de la marche':''}, sans pauses`};
// Hors sentier : chemin le plus logique sur le relief (contourne les pentes raides, limite la montée). Ne connaît ni barres, ni crevasses, ni rivières.
const SHY={ski:27,raq:27,alpi:40,glace:40},WALK=[4,300,500];
const wild=async(a,b)=>{if(dist(a,b)>12000)throw new NoPath('Points trop éloignés pour un calcul hors sentier : ajoute un point intermédiaire.');
 const g=goal,k=act||'rando',V={temps:[WALK[0]*1000/WALK[1],WALK[0]*500/WALK[2]],court:[3,1],plat:[45,2]},want=['temps','court','plat'];
 const R=await travail('hors',{a,b,ref:SHY[act]||32,V:want.map(v=>V[v])}),best=Math.min(...R.map(r=>r.steep))+.1;
 // Plusieurs façons de pondérer la pente : garde celle qui répond le mieux à la priorité
 const L=await Promise.all(R.map(async r=>{let v=long(r.p);if(g!=='court'){const z=climb(r.p.map((p,i)=>[p[0],p[1],r.z[i]]));v=g==='plat'?z[0]+v/1000:hours(v,z[0],z[1],ACTS[k].velo?'rando':k)}return{v:v+(r.steep>best?1e9:0),r}}));
 return L.sort((x,y)=>x.v-y.v)[0].r};
const CARE='Calculé sur le relief seul, sans tenir compte des barres, des crevasses ni des torrents : à vérifier.';
const offroad=async(a,b)=>{const t=await wild(a,b);return{p:t.p,off:true,walk:!!ACTS[act||'rando'].velo,av:t.steep>.1?'Il y a des passages très raides hors sentier.':'',note:t.steep>.1?`Hors sentier, avec des passages très raides. ${CARE}`:null}};
// Ce qu'un tronçon a de particulier, gardé avec lui : ligne droite faute de chemin, mètres hors sentier à chacun de ses bouts, remarque
const reserve=s=>({...(s.miss?{miss:true}:{}),...(s.hs?.some(Boolean)?{hs:s.hs}:{}),...(s.av?{av:s.av}:{})});

// Meilleur trajet d'un réseau. `far` : écart accepté entre les points posés et le réseau
const net=async(a,b,A,far)=>{const k=act||'rando',g=goal;let none=null,line=Promise.resolve();const why=[];
 const ask=async([n,m])=>{try{const q=await m(a,b),ok=(Array.isArray(q[0][0])?q:[q]).filter(p=>p.length>1&&dist(a,p[0])<=far&&dist(b,p[p.length-1])<=far&&dist(a,p[0])+dist(b,p[p.length-1])<Math.max(300,dist(a,b)));if(!ok.length)throw new NoPath();return ok}
  catch(e){if(e instanceof NoPath)none=none?.message?none:e;else if(e.message!=='hors de France')why.push(n+' : '+e.message);return[]}};
 // Une seule demande à la fois par serveur : ils sont gratuits et partagés
 const got=(await Promise.all(A.best(g).map(q=>q[0]==='Valhalla'?line=line.then(()=>ask(q)):ask(q)))).flat();
 if(!got.length&&(A.tar||!(none&&!why.length)))for(const q of A.use){got.push(...await ask(q));if(got.length)break}
 if(!got.length)throw none||new Error(why.join(', '));
 const rate=async p=>{const t=await withAlt(p),d=long(t),z=t.every(q=>q[2]!=null)?climb(t):null,gap=dist(a,p[0])+dist(b,p[p.length-1]),e=d+3*gap;return{v:g==='court'?e:!z?Infinity:g==='plat'?z[0]+gap/4+e/1000:temps(t,k,3*gap).h,d,h:z?temps(t,k).h:d/1000/pace(k)[0],up:z&&z[0],p}};
 const all=await Promise.all(got.map(rate));
 all.sort((x,y)=>x.v===y.v?x.d-y.d:x.v-y.v);if(A.tar){// le premier trajet propre dans l'ordre de la priorité ; à défaut, le plus propre
  const seen=[];let sure=!why.length;for(const q of all){if(seen.some(o=>Math.abs(o.d-q.d)<20))continue;const m=await rough(q.p);if(m===null){sure=false;continue}q.bad=m;seen.push(q);if(m<=300)break}
  if(!seen.some(q=>q.bad<=300))for(const p of await ask(['Valhalla',byCar])){const q=await rate(p);q.bad=await rough(p);if(q.bad!==null)seen.push(q)}
  const ok=seen.filter(q=>q.bad<Infinity).sort((x,y)=>x.bad-y.bad),q=ok[0]||all[0];q.sure=sure;
  if(q.bad>300&&q.bad<Infinity)q.note=`Attention : environ ${nk.format(q.bad/1000)} km sur chemin ou non goudronnés, aucune route trouvée pour les éviter.`;return q}
 all[0].sure=!why.length;return all[0]};
const ALL={best:g=>[IGN,...foot({max_hiking_difficulty:6,use_hills:1})(g)],use:[BR('hiking-mountain'),OS('foot')]};
const quiet=e=>{if(e instanceof NoPath)return null;throw e};
const nomAct=k=>k==='piste'?'Ski':k==='escalade'?'Escalade':ACTS[k]?.name||'Autre activité';
const known=new Map();
// 1. le réseau de l'activité ; 2. à défaut, ou s'il impose un grand détour, les sentiers d'été ; 3. sinon le terrain.
// Un itinéraire connu écarté est proposé, jamais imposé.
const follow=async(a,b,k=act||'rando')=>{const A=ACTS[k],bike=!!A.velo,D=dist(a,b),near=bike?300:Math.min(300,Math.max(40,24*156543*Math.cos(a[0]*rad)/2**map.getZoom()));
 const id=[k,act,goal,pace(k),pace(act||'rando'),near,...a,...b].join();if(known.has(id))return known.get(id);
 // Au-delà de la précision du doigt, le point ne bouge pas : il est relié au réseau par le terrain
 const join=async p=>{const hs=[0,0],z=p[p.length-1],side=async(u,v,i)=>{if(dist(u,v)<=near)return[];let q=[u,v];try{q=(await wild(u,v)).p}catch{}hs[i]=Math.round(long(q));return q},t=[...await side(a,p[0],0),...p,...await side(z,b,1)],off=hs[0]+hs[1];return{p:t,off,hs:off>150?hs:[0,0]}};
 let lost=null;const N=await net(a,b,A,300).catch(e=>{if(!(e instanceof NoPath)&&k!=='ski')throw e;lost=e;return null});
 const done=async(q,note,alt,sure=true)=>{const base=note,j=q.off?{p:q.p,off:0}:await join(q.p);if(j.off>150)note=(note?note+' ':'')+`${nf.format(Math.round(j.off/10)*10)} m hors sentier. ${CARE}`;
  const dit=q.off?/très raides/.test(note)?'Il y a des passages très raides hors sentier.':/portage/.test(note)?'Portage probable hors sentier.':'':base;
  const o={p:j.p,off:q.off,walk:bike&&q!==N,note,av:dit||'',hs:j.hs,alt:null};if(alt){const x=await join(alt.p);o.alt={...alt,p:x.p,hs:x.hs,text:alt.text+(x.off>150?` Dont ${nf.format(Math.round(x.off/10)*10)} m hors sentier pour le rejoindre.`:'')}}if(sure){if(known.size>80)known.clear();known.set(id,o)}return o};
 const on=N&&dist(a,N.p[0])<=near&&dist(b,N.p[N.p.length-1])<=near;
 if(N&&(k==='ski'?on&&N.d<=1.6*D+300:N.d<=A.detour*D+300))return done(N,N.note||null,null,N.sure);
 const W=await net(a,b,ALL,Math.min(3000,D*.6)).catch(quiet);
 const offer=q=>q&&{p:q.p,text:`${q===N?A.found:'Sentier connu'} : ${nk.format(q.d/1000)} km${q.up==null?'':`, D+ ${nf.format(q.up)} m`}.`};
 let best=N&&(k!=='ski'||on)&&!(W&&(bike?N.d>1.8*W.d:N.h>1.5*W.h))?N:W;
 if(!bike&&(!best||best.d>4*D+1000)){const t=await wild(a,b).catch(e=>{if(e instanceof NoPath&&!best&&!N)throw e;return null});if(t&&(!best||t.steep<.05||best.d>8*D+3000))return done({p:t.p,off:true},`Pas de sentier direct : passage tracé sur le terrain.${t.steep>.1?' Il y a des passages très raides.':''} ${CARE}`,offer(best||N))}
 if(bike&&!best){const t=await wild(a,b);return done({p:t.p,off:true},`Aucun chemin connu : passage tracé sur le terrain, portage probable. ${CARE}`)}
 if(!best){if(N)return done(N,null,null);throw lost||new NoPath()}
 if(best===N)return done(N,null,null,N.sure);
 return done(best,k==='ski'?'Tracé sur les sentiers d’été.':bike?(N?'Tracé plus direct par les sentiers, portage possible.':`Pas de ${A.none} connu jusque-là : tracé sur les sentiers, portage possible.`).replace('route cyclable connu','route cyclable connue'):dist(a,best.p[0])<=300&&dist(b,best.p[best.p.length-1])<=300?'Passe par des sentiers de haute montagne, parfois difficiles.':null,offer(N),best.sure)};

// Pente sous le tracé, en couleur : bleu nuit en descente, rose à plat, rouge en montée. Moyenne sur 200 m environ, au plus foncé dès 20 % à vélo, 40 % à pied, 60 % à ski de rando, en ski de piste, en alpinisme et en cascade de glace : sinon toute une montée est de la même couleur
const PENTE=(()=>{const E=['#0c1a28','#5f7f9c','#f0b9cb','#d0386f','#6d0428'],vus=new WeakMap();let on=store.get('pente')==='1';
 const fin=a=>ACTS[a]?.velo?20:/^(ski|piste|alpi|glace)$/.test(a)?60:40;
 const couleur=(s,m)=>{const n=m/10,k=Math.max(-m,Math.min(m,Math.round(s*100/n)*n))/m*2+2,i=Math.min(3,Math.floor(k)),h=c=>[1,3,5].map(j=>parseInt(c.slice(j,j+2),16)),a=h(E[i]),b=h(E[i+1]);return`rgb(${a.map((v,j)=>Math.round(v+(b[j]-v)*(k-i)))})`};
 // Une pente par point ; rien si une altitude manque
 const pentes=t=>{if(!vus.has(t)){let o=null;if(t.length>1&&t.every(q=>q[2]!=null)){const D=[0];for(let i=1;i<t.length;i++)D.push(D[i-1]+dist(t[i-1],t[i]));const T=D[D.length-1],z=(d,k)=>{while(k<t.length-1&&D[k]<d)k++;const e=D[k]-D[k-1];return[t[k][2]-(e?(D[k]-d)/e*(t[k][2]-t[k-1][2]):0),k]};let a=1,b=1;o=t.map((q,i)=>{const u=Math.max(0,D[i]-100),v=Math.min(T,D[i]+100);let x,y;[x,a]=z(u,a);[y,b]=z(v,b);return v>u?(y-x)/(v-u):0})}vus.set(t,o)}return vus.get(t)},teintes=(t,a)=>pentes(t)?.map(s=>couleur(s,fin(a)));
 // Suites de points de même couleur, prêtes à dessiner ; rien si l'option est éteinte
 const morceaux=(t,a)=>{const C=FT.teintes(t)||on&&teintes(t,a);if(!C)return null;const o=[];for(let i=1;i<t.length;i++){const l=o[o.length-1];if(l&&l[0]===C[i])l[1].push([t[i][0],t[i][1]]);else o.push([C[i],[[t[i-1][0],t[i-1][1]],[t[i][0],t[i][1]]]])}return o};
 return{get on(){return on},fin,teintes,morceaux,fond:`linear-gradient(90deg,${E})`,poser(v){on=v;store.set('pente',v?'1':'')}}})();
const gRoute=L.layerGroup().addTo(map),gPts=L.layerGroup().addTo(map);
const track=()=>{const o=[];segs.forEach((s,i)=>{for(const p of s.pts||s.raw||[wps[i],wps[i+1]]){const l=o[o.length-1];if(!l||l[0]!==p[0]||l[1]!==p[1])o.push(p)}});return o};
const climb=t=>{let up=0,dn=0,ref=t[0][2];for(const p of t){const d=p[2]-ref;if(d>=8){up+=d;ref=p[2]}else if(d<=-8){dn-=d;ref=p[2]}}return[up,dn]};
const nf=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0}),nk=new Intl.NumberFormat('fr-FR',{minimumFractionDigits:1,maximumFractionDigits:1});
// Déforme un tronçon dessiné pour qu'il rejoigne ses nouvelles extrémités en gardant son allure
const bend=(v,a,b)=>{const p=v.raw||v.pts;if(!p||p.length<2)return{snap:false,pts:null,raw:[a,b]};const l=[0];for(let i=1;i<p.length;i++)l.push(l[i-1]+dist(p[i-1],p[i]));
 const T=l[l.length-1]||1,z=p[p.length-1];return{snap:false,pts:null,raw:p.map((q,i)=>{const t=l[i]/T;return[0,1].map(k=>q[k]+(a[k]-p[0][k])*(1-t)+(b[k]-z[k])*t)})}};
const GO='<svg viewBox="0 0 24 24"><path d="M6 3.500v17L20 12z" fill="#fff"/></svg>',END='<svg viewBox="0 0 24 24"><path d="M4 2.500V22" stroke="#0c1a28" stroke-width="2.400" stroke-linecap="round"/><path d="M5 3.500h16v12H5z" fill="#fff" stroke="#0c1a28"/><path d="M5 3.500h4v4H5zM13 3.500h4v4h-4zM9 7.500h4v4H9zM17 7.500h4v4h-4zM5 11.500h4v4H5zM13 11.500h4v4h-4z" fill="#0c1a28"/></svg>';
const role=i=>i?i===wps.length-1?'last':'step':'first';
// Bulle « Supprimer » au-dessus du point touché
let bub=null;const bubble=w=>{bub=w||null;const i=wps.indexOf(w);$('bub').hidden=i<0;if(i<0){bub=null;return}
 $('bub').querySelector('span').textContent='Supprimer '+(i?i===wps.length-1?'l’arrivée':'l’étape '+i:'le départ');spot()};
const spot=()=>{if(!bub)return;const p=three?gl.project([bub[1],bub[0]]):map.latLngToContainerPoint(bub),b=$('bub').offsetWidth/2+6;$('bub').style.left=Math.max(b,Math.min(map.getSize().x-b,p.x))+'px';$('bub').style.top=p.y+'px'};
map.on('move zoom',spot);map.on('zoomstart',()=>bubble(null));$('bub').firstChild.onclick=()=>{const i=wps.indexOf(bub);if(i>=0)cut(i)};
// Déplacer un point demande un appui maintenu ; un simple glissement sur un point bouge la carte
let grab=null,freed=0;
// Façon de rejoindre le point suivant, gardée avec le tronçon : hors sentier, ou par la route
const voie=v=>({...(v.wild?{wild:true}:{}),...(v.road?{road:true}:{})});
const lifted=(m,w,end)=>{const e=m.getElement();e.addEventListener('pointerdown',v=>{if(v.button||grab||mode==='free'||fingers.size>1)return;const g=grab={id:v.pointerId,x:v.clientX,y:v.clientY,m,w,end,on:false};
 g.t=setTimeout(()=>{if(grab!==g)return;g.on=true;map.dragging.disable();bubble(null);e.classList.add('up');navigator.vibrate?.(20);
  // Le doigt reste posé sans bouger : propose de supprimer le point
  if(w)g.t=setTimeout(()=>{if(grab!==g||g.moved)return;g.del=true;e.classList.remove('up');bubble(w);navigator.vibrate?.([25,50,25])},550)},350)})};
const release=()=>{const g=grab;if(!g)return;clearTimeout(g.t);grab=null;if(!g.on)return;freed=Date.now();g.m.getElement()?.classList.remove('up');map.dragging.enable();freehand();return g};
window.addEventListener('pointerdown',e=>{if(grab&&e.pointerId!==grab.id){const g=release();if(g)draw()}},true);
window.addEventListener('pointermove',e=>{const g=grab;if(!g||e.pointerId!==g.id)return;const d=Math.hypot(e.clientX-g.x,e.clientY-g.y);if(!g.on){if(d>8)release();return}
 if(g.del)return;if(d>11||g.moved){clearTimeout(g.t);g.moved=true;const b=map.getContainer().getBoundingClientRect();g.m.setLatLng(map.containerPointToLatLng([e.clientX-b.left,e.clientY-b.top]))}},true);
for(const t of['pointerup','pointercancel'])window.addEventListener(t,e=>{if(!grab||e.pointerId!==grab.id)return;const g=release();if(!g||g.del)return;if(g.moved&&t==='pointerup')g.end(g.m.getLatLng());else{draw();if(t==='pointerup'){if(g.w)bubble(g.w);if(g.sur)poserSur(g.sur)}}},true);
const draw=()=>{if(grab?.on)return;release();bubble(null);gRoute.clearLayers();gPts.clearLayers();
 segs.forEach((s,i)=>{const p=(s.pts||s.raw||[wps[i],wps[i+1]]).map(q=>[q[0],q[1]]);
  const K=s.pts&&!s.off&&PENTE.morceaux(s.pts,act);
  L.polyline(p,{color:K?'#fff':teint('--bord'),weight:K?11:8,opacity:K?1:.9,interactive:false}).addTo(gRoute);L.polyline(p,{color:teint('--carte'),weight:4,opacity:s.pts?1:.5,dashArray:!s.pts?'4 8':s.off?'11 7':null,interactive:false}).addTo(gRoute);
  if(K)K.forEach(([c,l])=>L.polyline(l,{color:c,weight:6,interactive:false}).addTo(gRoute))});
 if(tracing)wps.forEach((w,i)=>{const m=L.marker(w,{keyboard:false,icon:L.divIcon({className:'wp '+role(i),html:`<i>${{first:GO,last:END}[role(i)]||''}</i>`,iconSize:[40,40]})}).addTo(gPts);
  m.on('click',()=>{if(mode!=='free'&&Date.now()-freed>400)bubble(bub===w?null:w)});
  lifted(m,w,q=>{i=wps.indexOf(w)<0?i:wps.indexOf(w);keep();wps=wps.with?wps.with(i,[q.lat,q.lng]):wps.map((v,j)=>j===i?[q.lat,q.lng]:v);
   segs=segs.map((v,j)=>j===i||j===i-1?(v.snap?{snap:true,...voie(v),pts:null}:bend(v,wps[j],wps[j+1])):v);draw();run()})});
 // Un « + » au milieu de chaque tronçon assez long : le glisser ajoute une étape
 if(tracing&&mode!=='free')segs.forEach((v,i)=>{if(!v.pts||v.pts.length<2)return;const[a,b]=[wps[i],wps[i+1]].map(p=>map.latLngToContainerPoint(p)),k=v.pts.length>>1,c=map.latLngToContainerPoint([v.pts[k][0],v.pts[k][1]]);if(Math.min(c.distanceTo(a),c.distanceTo(b))<38)return;
  const m=L.marker([v.pts[k][0],v.pts[k][1]],{keyboard:false,zIndexOffset:-100,icon:L.divIcon({className:'wp mid',html:'<i>+</i>',iconSize:[40,40]})}).addTo(gPts),put=q=>segs[i]===v?split(i,v,[q.lat,q.lng]):draw();m.on('click',()=>{if(Date.now()-freed>400)put(m.getLatLng())});lifted(m,null,put)});
 mirror();const t=track(),wait=segs.some(s=>!s.pts);let h,e=null;
 if(!wps.length)h=mode==='free'?'Dessine avec un doigt. Deux doigts pour déplacer la carte.':'Touche la carte pour poser le départ.';
 else if(!segs.length)h='Touche la carte pour poser le point suivant.';
 else{const d=long(t);h=`<b>${nk.format(d/1000)} km`;
  if(wait)h+='</b><small>Calcul du tracé…';else if(e=estim(segs,act||'rando'))h+=` · ≈ ${clock(e.h)}</b><small>D+ ${nf.format(e.u)} m · D− ${nf.format(e.n)} m`;else h+='</b><small>Dénivelé indisponible';h+='</small>'}
 $('st').innerHTML=h;$('hy').textContent=(act==='raq'?'Sentiers d’été : vérifie le risque d’avalanche. ':'')+(e?speeds(act||'rando',e)+'.':'');$('ru').disabled=!past.length;$('rs').disabled=!segs.length||wait;$('rar').hidden=!boucler();
 store.set('route',JSON.stringify({on:tracing&&!!act,rid,chg,act,but:goal,dos,name:$('gn').value,wps,segs:segs.map(s=>s.pts?{snap:s.snap,...voie(s),off:s.off,walk:s.walk,...reserve(s),pts:s.pts}:{snap:s.snap,...voie(s),pts:null,raw:s.raw})}))};
// Le retour par le même chemin. Rien à proposer tant que ça calcule, ou si le tracé revient déjà à son départ
const boucler=()=>mode!=='free'&&segs.length>0&&segs.every(s=>s.pts?.length>1)&&dist(wps[0],wps[wps.length-1])>150;
$('rar').onclick=()=>{if(!boucler())return;keep();const R=[],W=[];
 // Les tronçons de même nature n'en font qu'un : pas de seconde étape cachée sous chaque étape de l'aller
 for(let i=segs.length-1;i>=0;i--){const{raw,fix,...s}=segs[i],p=[...s.pts].reverse(),l=R[R.length-1],k=v=>[v.snap,v.off,v.walk,v.wild,v.road,v.miss].map(Boolean).join();
  if(l&&k(l)===k(s)){l.pts=[...l.pts,...p.slice(1)];l.hs=[0,1].map(j=>(l.hs?.[j]||0)+(s.hs?.[1-j]||0));if(s.av&&!(l.av||'').includes(s.av))l.av=[l.av,s.av].filter(Boolean).join(' ');W[W.length-1]=[...wps[i]]}else{R.push({...s,...(s.hs?{hs:[s.hs[1],s.hs[0]]}:{}),pts:p});W.push([...wps[i]])}}
 wps=[...wps,...W];segs=[...segs,...R];draw();say(ACTS[act||'rando'].velo?'Retour ajouté par le même chemin. Vérifie les sens interdits.':'Retour ajouté par le même chemin.',4000)};
const drawn=v=>!v.snap&&!v.miss;
// Retire un point : ses deux tronçons n'en font plus qu'un ; un dessin à la main garde sa forme
const cut=i=>{keep();const a=segs[i-1],b=segs[i];wps=wps.filter((_,j)=>j!==i);
 if(!a||!b)segs=a?segs.slice(0,-1):segs.slice(1);
 else segs=[...segs.slice(0,i-1),drawn(a)||drawn(b)?{snap:false,pts:null,raw:[a,b].flatMap(v=>v.pts||v.raw||[]).map(p=>[p[0],p[1]])}:{snap:true,...voie({wild:a.wild&&b.wild,road:a.road&&b.road}),pts:null},...segs.slice(i+1)];
 if(!wps.length)segs=[];draw();run()};
const split=(i,v,q,k=v.pts.length>>1)=>{if(segs[i]!==v)return;keep();const a=wps[i],b=wps[i+1],two=drawn(v)?[bend({pts:v.pts.slice(0,k+1)},a,q),bend({pts:v.pts.slice(k)},q,b)]:[0,1].map(()=>({snap:true,...voie(v),pts:null}));
 wps=[...wps.slice(0,i+1),q,...wps.slice(i+1)];segs=[...segs.slice(0,i),...two,...segs.slice(i+1)];draw();run()};
map.on('zoomend',()=>{if(tracing&&wps.length>1&&!ink)draw()});
// Endroit du tracé sous le doigt : tronçon, rang du sommet suivant et point exact
const surTrace=(ll,px=13)=>{const n=256*2**map.getZoom(),W=a=>norm([a[1],a[0]]).map(v=>v*n),q=W([ll.lat,ll.lng]);let o=null;
 segs.forEach((v,i)=>{if(!v.pts)return;let a=W(v.pts[0]);for(let k=1;k<v.pts.length;k++){const b=W(v.pts[k]),x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((q[0]-a[0])*x+(q[1]-a[1])*y)/(x*x+y*y||1))),d=Math.hypot(a[0]+t*x-q[0],a[1]+t*y-q[1]);if(d<=px&&(!o||d<o.d))o={d,i,v,k,t};a=b}});
 if(!o)return null;const a=o.v.pts[o.k-1],b=o.v.pts[o.k];o.q=a.map((z,j)=>z==null||b[j]==null?z:z+(b[j]-z)*o.t);return o};
// Pose une étape sur le tracé sans rien recalculer : il garde sa forme tant qu'on ne la déplace pas
const poserSur=o=>{const{i,v,k,q}=o;if(segs[i]!==v)return;keep();const{raw,fix,...r}=v;wps=[...wps.slice(0,i+1),[q[0],q[1]],...wps.slice(i+1)];
 segs=[...segs.slice(0,i),{...r,hs:[v.hs?.[0]||0,0],pts:[...v.pts.slice(0,k),q]},{...r,hs:[0,v.hs?.[1]||0],pts:[q,...v.pts.slice(k)]},...segs.slice(i+1)];draw()};
const suite=q=>{keep();const but=!wps.length&&VOL.arrivee();if(but){wps=[[q.lat,q.lng],but];segs=[{snap:true,pts:null}];draw();return run()}wps=[...wps,[q.lat,q.lng]];if(wps.length>1)segs=[...segs,{snap:true,...voie({wild:mode==='wild',road:mode==='road'}),pts:null}];draw();run()};
const keep=()=>{past.push([wps,segs,rid,$('gn').value,act,goal,chg,dos]);chg=true;if(past.length>60)past.shift()};
// Calcule les tronçons en attente un par un, dans l'ordre
const run=async()=>{if(busy)return;busy=true;let i;
 while((i=segs.findIndex(s=>!s.pts))>=0){const s=segs[i],a=wps[i],b=wps[i+1];let p=s.raw||[a,b];
  let said=null;
  if(s.snap)try{const w=s.fix?{p:s.fix,hs:s.hs}:s.wild?await offroad(a,b):await follow(a,b,s.road?'route':undefined),f=w.p;s.off=!!w.off;s.walk=!!w.walk;s.av=w.av||'';s.hs=w.hs;if(w.note||w.alt)said=w;
    // Le tracé commence et finit sur le sentier : les points s'y recalent
    const A=i?a:f[0],B=segs.length===i+1?f[f.length-1]:b;p=[A,...f,B];
    if(segs[i]===s){wps=wps.slice();if(wps[i]===a)wps[i]=A;if(wps[i+1]===b&&segs.length===i+1)wps[i+1]=B;else p[p.length-1]=wps[i+1]}
   }catch(e){s.snap=false;s.miss=true;if(segs[i]===s)say(e instanceof NoPath?(e.message||`Aucun ${ACTS[s.road?'route':act||'rando'].none} connu près de ces points.`).replace('Aucun route cyclable connu','Aucune route cyclable connue')+' Tronçon tracé en ligne droite : tu peux l’annuler et le dessiner à main levée.':'Le calcul du tracé ne répond pas : tronçon tracé en ligne droite. Tu peux l’annuler et le dessiner à main levée. ('+e.message+')',9000)}
  s.pts=await withAlt(p.filter((q,k)=>!k||q[0]!==p[k-1][0]||q[1]!==p[k-1][1]));draw();
  if(said&&segs[i]===s)say([said.note,said.alt?.text].filter(Boolean).join(' '),said.alt?20000:9000,said.alt&&['Suivre l’itinéraire connu',()=>{if(!segs.includes(s))return;keep();segs=segs.map(v=>v===s?{snap:true,pts:null,fix:said.alt.p,hs:said.alt.hs}:v);draw();run()}])}
 busy=false;draw()};
map.on('click',e=>{if(!tracing||shut||Date.now()-freed<400||mode==='free'||step)return;if(bub)return bubble(null);const o=surTrace(e.latlng);if(o){poserSur(o);return say(three?'Étape ajoutée. Repasse en 2D pour la déplacer.':'Étape ajoutée. Maintiens-la pour la déplacer.',5000,['Finir ici plutôt',()=>{if(past.length&&!$('ru').disabled)$('ru').click();suite(e.latlng)}])}suite(e.latlng);if(wps.length===2&&!store.get('astuce')){store.set('astuce','1');say('Maintiens un point pour le déplacer. Garde le doigt dessus sans bouger pour le supprimer. Touche le trait pour ajouter une étape.',9000)}});
// Main levée : un doigt (ou la souris) dessine, deux doigts déplacent et zooment
const box=map.getContainer(),fingers=new Set();let ink=null;
const drop=()=>{ink?.line.remove();ink=null};
const freehand=()=>{const on=tracing&&!step&&mode==='free';document.body.classList.toggle('draw',on);map.dragging[on?'disable':'enable']();if(!on)drop()};
box.addEventListener('pointerdown',e=>{fingers.add(e.pointerId);if(fingers.size>1)return drop();
 if(!document.body.classList.contains('draw')||e.button||e.target.closest('a')||!$('set').hidden||!$('mas').hidden||!$('prof').hidden||$('res').textContent)return;
 const c=map.mouseEventToContainerPoint(e);ink={id:e.pointerId,px:[c],line:L.polyline([map.containerPointToLatLng(c)],{color:teint('--carte'),weight:4,interactive:false}).addTo(map)};
 try{box.setPointerCapture(e.pointerId)}catch{}},true);
box.addEventListener('pointermove',e=>{if(!ink||e.pointerId!==ink.id)return;const all=e.getCoalescedEvents?.()||[];
 for(const v of all.length?all:[e]){const c=map.mouseEventToContainerPoint(v);if(c.distanceTo(ink.px[ink.px.length-1])>=3){ink.px.push(c);ink.line.addLatLng(map.containerPointToLatLng(c))}}});
const lift=e=>{fingers.delete(e.pointerId);if(!ink||e.pointerId!==ink.id)return;const px=ink.px;drop();if(e.type==='pointercancel')return;
 if(px.length<4){say('Fais glisser ton doigt pour dessiner. Deux doigts pour déplacer la carte.',4000);return}
 // Allège le trait, puis adoucit les tremblements du doigt
 let q=L.LineUtil.simplify(px,1.5);const o=[q[0]];for(let i=1;i<q.length;i++){const a=q[i-1],b=q[i];o.push(L.point(a.x*.75+b.x*.25,a.y*.75+b.y*.25),L.point(a.x*.25+b.x*.75,a.y*.25+b.y*.75))}o.push(q[q.length-1]);
 const g=o.map(c=>{const v=map.containerPointToLatLng(c);return[v.lat,v.lng]});keep();const last=wps[wps.length-1];
 if(last){if(map.latLngToContainerPoint(last).distanceTo(px[0])>40){g.unshift(last);say('Trait relié au point précédent en ligne droite. Pour l’éviter, pars du dernier point.',5000)}else g[0]=last}else wps=[g[0]];
 wps=[...wps,g[g.length-1]];segs=[...segs,{snap:false,pts:null,raw:g}];draw();run()};
for(const t of['pointerup','pointercancel'])window.addEventListener(t,lift,true);
// Tracés de ski affichés sur la carte pendant la création d'un itinéraire à ski
const skiMap=[['fr',wmts('TRACES.RANDO.HIVERNALE','png',0),16],['ch',c=>`https://wmts.geo.admin.ch/1.0.0/ch.swisstopo-karto.skitouren/default/current/3857/${c.z}/${c.x}/${c.y}.png`,16]].map(([shape,url,max])=>new Clipped({pane:'slope',shape,quiet:true,url,maxNativeZoom:max,maxZoom:18,minZoom:10,opacity:.85}));
// Itinéraires connus, par activité. Ski : IGN et swisstopo. Le reste : itinéraires balisés d'OpenStreetMap (Waymarked Trails)
const NET={rando:['hiking'],trail:['hiking'],alpi:[],glace:[],escalade:[],route:['cycling'],gravel:['cycling','mtb'],vtt:['mtb'],ski:['ski'],raq:['raq'],piste:['piste'],para:[]};
const marked=k=>c=>`https://tile.waymarkedtrails.org/${k}/${c.z}/${c.x}/${c.y}.png`;
// Tracés touchables, avec leur nom : ils remplacent les images dès qu'ils sont chargés (zoom 12)
const KN={ski:'#7b2cbf',hiking:'#b35900',cycling:'#0f6296',mtb:'#17803a',raq:'#006a6a',sortie:'#b3124f'},KC=new Map();let KR=[],KV=0,vec=new Set(),kt=0,kn=0,knSig='';
map.createPane('kn').style.cssText='z-index:380;pointer-events:none';const kc=L.canvas({pane:'kn',padding:.3}),gKn=L.layerGroup().addTo(map);map.getPane('kn').style.zIndex=380;
const M6=6378137,fromM=([x,y])=>[Math.atan(Math.sinh(y/M6))*180/Math.PI,x/M6*180/Math.PI],toM=([la,lo])=>[lo*Math.PI/180*M6,Math.log(Math.tan(Math.PI/4+la*Math.PI/360))*M6].map(Math.round),flip=l=>l.map(p=>[p[1],p[0]]);
const getJ=u=>fetch(u).then(r=>{if(!r.ok)throw new Error(r.status);return r.json()});
const parts=g=>g.type==='LineString'?[g.coordinates]:g.type==='MultiLineString'?g.coordinates:g.type==='GeometryCollection'?g.geometries.flatMap(parts):[];
const WFS='https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=TRACES.RANDO.HIVERNALE:traces_rando_hivernale&OUTPUTFORMAT=application/json&SRSNAME=EPSG:4326&COUNT=5000&';
// Met bout à bout les morceaux d'un même itinéraire, du plus long au plus court
const tied=(a,b)=>Math.hypot((a[0]-b[0])*111e3,(a[1]-b[1])*78e3)<12;
const chain=L=>{L=L.filter(l=>l.length>1);const O=[];while(L.length){let c=L.shift(),go=true;while(go){go=false;for(let i=0;i<L.length;i++){const l=L[i],e=c[c.length-1],s=c[0],n=tied(e,l[0])?c.concat(l.slice(1)):tied(e,l[l.length-1])?c.concat(l.slice(0,-1).reverse()):tied(s,l[l.length-1])?l.concat(c.slice(1)):tied(s,l[0])?l.slice(1).reverse().concat(c):null;if(n){c=n;L.splice(i,1);go=true;break}}}O.push(c)}return O.map(c=>[long(c),c]).sort((a,b)=>b[0]-a[0])};
// Un carreau de zoom 11 (14 km) pour un réseau
const knCell=(k,x,y)=>once(KC,[k,x,y].join('/'),async()=>{const n=2048,w=lngOf(x/n),e=lngOf((x+1)/n),N=latOf(y/n),S=latOf((y+1)/n),O=new Map(),c={z:11,x,y};
 if(k!=='ski'){const H=`https://${k}.waymarkedtrails.org/api/v1/list/`,B=[...toM([S,w]),...toM([N,e])].join(','),R=(await getJ(H+`by_area?bbox=${B}&limit=100`)).results;
  R.forEach(q=>{const i=(q.itinerary||[]).filter(Boolean);O.set(q.id,{id:k+q.id,rel:q.id,k,name:q.name||(i.length>1?i[0]+' – '+i[i.length-1]:q.ref)||'Itinéraire balisé',anon:!q.name&&i.length<2,ref:q.ref||'',grp:q.group||'',iti:i,src:'Waymarked Trails, OpenStreetMap',lines:[]})});
  const F=[];for(let i=0;i<R.length;i+=50)F.push(getJ(H+`segments?bbox=${B}&relations=${R.slice(i,i+50).map(q=>q.id).join(',')}`));
  for(const d of await Promise.all(F))for(const f of d.features){const o=O.get(f.id??f.properties?.id);if(o)o.lines.push(...parts(f.geometry).map(l=>l.map(fromM)))}}
 else await Promise.all([cover(SHAPES.fr,c)!=='none'&&getJ(WFS+`BBOX=${w},${S},${e},${N},EPSG:4326`).then(d=>d.features.forEach(f=>{const p=f.properties,t=p.nom_de_la_trace||'Trace de ski';if(!O.has(t))O.set(t,{id:'ski'+t,ign:t,k,name:t,dep:p.toponyme_de_depart||'',arr:p.toponyme_d_arrivee||'',src:'IGN et Fondation Petzl',lines:[],hard:false,seg:new Set()});const o=O.get(t);if(o.seg.has(p.cleabs))return;o.seg.add(p.cleabs);o.hard=o.hard||p.passage_delicat===true;o.lines.push(...parts(f.geometry).map(flip))})),
  cover(SHAPES.ch,c)!=='none'&&(async()=>{for(let o=0;o<400;o+=50){const d=await getJ(`https://api3.geo.admin.ch/rest/services/all/MapServer/identify?geometryType=esriGeometryEnvelope&geometry=${w},${S},${e},${N}&mapExtent=${w},${S},${e},${N}&imageDisplay=500,500,96&tolerance=0&layers=all:ch.swisstopo-karto.skitouren&sr=4326&geometryFormat=geojson&returnGeometry=true&limit=50&offset=${o}`);
   d.results.forEach(f=>{const p=f.properties||{};O.set(f.id,{id:'ski'+f.id,k,name:[p.target_name,p.name_fr||p.name].filter(Boolean).join(', ')||'Itinéraire à ski',src:'swisstopo et Club alpin suisse',arr:p.target_name||'',alt:+p.target_altitude||0,cas:[+p.ascent_altitude?`montée ${nf.format(+p.ascent_altitude)} m`:'',(h=>h?`${+h[1]} h${+h[2]?' '+h[2]:''}`:'')(/^(\d+):(\d+)/.exec(p.ascent_time_label||''))].filter(Boolean).join(', '),cot:p.difficulty_fr,link:/^https:/.test(p.url_sac_fr||'')?p.url_sac_fr:/^https:/.test(p.url_sac_de||'')?p.url_sac_de:'',lines:parts(f.geometry).map(flip)})});if(d.results.length<50)break}})()]);
 return[...O.values()].filter(o=>o.lines.length)});
const tracks=()=>{clearTimeout(kt);kt=setTimeout(async()=>{const z=map.getZoom(),K=Object.keys(NETS).filter(k=>netOn(k)&&z>=(k==='raq'?10:12)),me=++kn; // les raquettes, peu nombreuses et déjà copiées, se montrent de plus loin
 if(!K.length){if(KR.length||vec.size){KR=[];vec=new Set();knSig='';drawKn();netsNow()}return}
 const b=map.getBounds(),p=map.getCenter(),C=[],T=(a,o)=>norm([o,a]).map(v=>Math.floor(v*2048));let[x0,y0]=T(b.getNorth(),b.getWest()),[x1,y1]=T(b.getSouth(),b.getEast());
 if(three){const[x,y]=T(p.lat,p.lng);x0=Math.min(x0,x-1);x1=Math.max(x1,x+1);y0=Math.min(y0,y-1);y1=Math.max(y1,y+1)}
 for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)C.push([x,y]);
 const ok=new Set(),all=await Promise.all(K.map(k=>Promise.all(C.map(c=>k==='raq'?DECRIT.raq(...c):knCell(k,...c))).then(v=>{ok.add(k);return v.flat()}).catch(()=>[])).concat(K.includes('mtb')?C.map(c=>DECRIT.vtt(...c).catch(()=>[])):[]));if(me!==kn)return;
 // Un itinéraire présent sur plusieurs carreaux n'est gardé qu'une fois
 const R=new Map();for(const o of all.flat()){const q=R.get(o.id);if(q)q.cuts.push(o.lines);else R.set(o.id,{...o,cuts:[o.lines]})}
 KR=[...R.values()].map(o=>{const seen=new Set(),l=o.cuts.flat().filter(v=>{const h=v[0]+'|'+v[v.length-1]+'|'+v.length;return!seen.has(h)&&seen.add(h)});return{...o,lines:o.k==='ski'&&o.ign?chain(l).map(v=>v[1]):l}});vec=ok;const sig=[...ok,...KR.map(o=>o.id+o.cuts.length)].join('|')+tracing;if(sig!==knSig){knSig=sig;drawKn()}netsNow()},350)};
const netsNow=()=>{for(const[k,l]of Object.entries(NETS)){const on=netOn(k)&&!vec.has(k)&&!three;l.forEach(x=>on?x.addTo(map):x.remove())}mirror()};
const drawKn=()=>{KV++;gKn.clearLayers();if(three)return; // en 3D, MapLibre s'en charge
 const o={renderer:kc,interactive:false,smoothFactor:1.5};map.getPane('kn').style.opacity=tracing?.5:1;for(const r of KR)L.polyline(r.lines,{...o,color:'#fff',weight:5,opacity:.7}).addTo(gKn);for(const r of KR)L.polyline(r.lines,{...o,color:KN[r.k],weight:2.6}).addTo(gKn)};
map.on('moveend',()=>tracks());
// Itinéraires connus sous le doigt
const ecart=(r,q,n,px)=>{r.N=r.N||r.lines.map(l=>l.map(p=>norm([p[1],p[0]])));let d=1e9;
  for(const l of r.N)for(let i=1;i<l.length;i++){const ax=l[i-1][0]*n-q[0],ay=l[i-1][1]*n-q[1],bx=l[i][0]*n-q[0],by=l[i][1]*n-q[1];if(Math.min(ax,bx)>px||Math.max(ax,bx)<-px||Math.min(ay,by)>px||Math.max(ay,by)<-px)continue;const u=bx-ax,v=by-ay,t=Math.max(0,Math.min(1,-(ax*u+ay*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(ax+t*u,ay+t*v))}return d};
const under=(ll,px)=>{const n=256*2**map.getZoom(),q=norm([ll.lng,ll.lat]).map(v=>v*n),O=[];for(const r of KR){const d=ecart(r,q,n,px);if(d<=px)O.push([d,r])}return O.sort((a,b)=>a[0]-b[0]||a[1].name.localeCompare(b[1].name,'fr')).map(v=>v[1])};
map.on('click',e=>{if(tracing||cur||Date.now()-held<700)return;if(PISTER.clic(e))return;if(!shut&&PISTER.rouvrir(e))return;if(shut)return void(klSeul&&(REF.clic(e)||STA.clic(e)));if(REF.clic(e))return;const H=e.ids?KR.filter(r=>e.ids.includes(r.id)):under(e.latlng,16);if(!H.length)return void(STA.clic(e)||BER.clic(e));if(H.length===1)return openKn(H[0]);liste(H)});
// Plusieurs itinéraires au même endroit : de quoi les distinguer avant d'ouvrir
const croix=()=>{const b=el('button',{type:'button',className:'cx','aria-label':'Fermer',onclick:()=>{panel('');document.body.classList.remove('pin')}});b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 5l14 14M19 5 5 19"/></svg>';return b};
const liste=H=>{FICHE=['liste '+H.map(r=>r.id).join(),()=>{panel('');liste(H)}];const me=liste.n=(liste.n||0)+1;
 $('kl').replaceChildren(croix(),el('h2',{},`${H.length} itinéraires passent ici`),...H.map((r,j)=>{const i=el('i'),n=el('b',{},r.name),t=el('small',{},enBref(r));i.style.background=KN[r.k];
  if(j<10&&r.rel&&!/INT|NAT/.test(r.grp))detail(r).then(async d=>{if(me!==liste.n)return;r.km=(d.route?.length||0)/1000;const g=d.tags||{};if(r.iti.length<2&&g.from&&g.to)r.iti=[g.from,g.to];if(r.anon||r.iti.length<2)await baptise(r,trait(d));n.textContent=r.name;t.textContent=enBref(r)}).catch(()=>{});
  return el('button',{type:'button',className:'kb',onclick:()=>openKn(r)},i,el('span',{},n,t))}));$('kl').hidden=false;$('kl').scrollTop=0;document.body.classList.add('pin')};
