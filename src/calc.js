// Calculs lourds : partagés par la page et par des fils d'arrière-plan (« workers »), pour que la carte reste fluide.
const BORDERS=/*BORDERS*/;
const EN_FOND=typeof document==='undefined';
const cvs=(w,h=w)=>{let t;if(EN_FOND)t=new OffscreenCanvas(w,h);else{t=document.createElement('canvas');t.width=w;t.height=h}return t};
const ctx=t=>{const g=t.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return g};
const sheet256=(n=256)=>{const t=cvs(n);return[t,ctx(t)]};
// Le serveur de l'IGN laisse parfois traîner une tuile plusieurs secondes : au bout d'une seconde et demie, on la redemande et on garde la première arrivée
const aller=(url,signal)=>fetch(url,{signal}).then(r=>{if(!r.ok)throw new Error(r.status);return r.blob()});
const presse=(url,signal)=>new Promise((ok,ko)=>{let n=1,t=setTimeout(()=>{n++;aller(url+'&essai=2',signal).then(ok,rate)},1500);const rate=e=>{if(!--n){clearTimeout(t);ko(e)}};aller(url,signal).then(b=>{clearTimeout(t);ok(b)},rate)});
const fetchTile=(url,signal,o)=>(url.startsWith('https://data.geopf.fr/')?presse:aller)(url,signal).then(b=>createImageBitmap(b,o||{}));
// ---------- Découpe de chaque carte nationale à sa frontière ----------
const norm=([lon,lat])=>{const s=Math.sin(lat*Math.PI/180);return[(lon+180)/360,.5-Math.log((1+s)/(1-s))/(4*Math.PI)]};
const SHAPES=Object.fromEntries(Object.entries(BORDERS).map(([n,rs])=>[n,rs.map(r=>r.map(norm))]));
const BOXES=Object.fromEntries(Object.entries(SHAPES).map(([n,rs])=>[n,rs.map(r=>r.reduce((b,[x,y])=>[Math.min(b[0],x),Math.min(b[1],y),Math.max(b[2],x),Math.max(b[3],y)],[9,9,-9,-9]))]));
const inside=(rs,x,y)=>{let k=false;for(const r of rs)for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)k=!k}return k};
const COV=new Map();
const cover=(rs,c)=>{let m=COV.get(rs);if(!m)COV.set(rs,m=new Map());const k=c.z+'/'+c.x+'/'+c.y;let v=m.get(k);if(v)return v;const n=2**c.z,x0=c.x/n,x1=(c.x+1)/n,y0=c.y/n,y1=(c.y+1)/n;
 look:{for(const r of rs)for(let i=1;i<r.length;i++){const[a,b]=r[i-1],[p,q]=r[i];if(Math.max(a,p)>=x0&&Math.min(a,p)<=x1&&Math.max(b,q)>=y0&&Math.min(b,q)<=y1){v='edge';break look}}
 v=inside(rs,(x0+x1)/2,(y0+y1)/2)?'full':'none'}
 if(m.size>4000)m.clear();m.set(k,v);return v};
const clip=(g,rs,c)=>{const n=2**c.z;g.beginPath();for(const r of rs)r.forEach(([x,y],j)=>g[j?'lineTo':'moveTo']((x*n-c.x)*256,(y*n-c.y)*256));g.clip('evenodd')};
const up=(c,max)=>{const d=Math.max(0,c.z-max);return[{z:c.z-d,x:c.x>>d,y:c.y>>d},256/2**d,c.x-(c.x>>d<<d),c.y-(c.y>>d<<d)]};
const lngOf=u=>u*360-180,latOf=w=>Math.atan(Math.sinh(Math.PI*(1-2*w)))*180/Math.PI;
// Le satellite d'hiver ne couvre que les Alpes (choix de Thibault) : sud, ouest, nord, est
const ALPES=[43.45,4.9,47.65,14],[AX0,AY1]=norm([ALPES[1],ALPES[0]]),[AX1,AY0]=norm([ALPES[3],ALPES[2]]),auxAlpes=(x,y)=>x>=AX0&&x<=AX1&&y>=AY0&&y<=AY1;
const wide=(z,y)=>40075016.7*Math.cos(latOf((y+.5)/2**z)*Math.PI/180)/256/2**z;
// Assemble une tuile à partir des cartes nationales, chacune découpée à sa frontière
const assemble=async(list,c,signal,Z=256)=>{const T=list.map(v=>({v,rs:SHAPES[v[0]]})).map(o=>({...o,how:o.rs?cover(o.rs,c):'full'})).filter(o=>o.how!=='none');
 if(T.length===1&&T[0].how==='full'&&c.z<=T[0].v[2]&&Z===256){const[,url,,paint]=T[0].v;try{return await(paint?paint(c,signal):fetchTile(url(c),signal))}catch(e){if(signal?.aborted)throw e;const t=cvs(256);ctx(t);t.miss=true;return t}}
 const t=cvs(Z),g=ctx(t);g.scale(Z/256,Z/256);
 await Promise.all(T.map(async({v:[,url,max,paint],rs,how})=>{const[q,,i,j]=up(c,max);let im;
  try{im=paint?await paint(q,signal):await fetchTile(url(q),signal)}catch(e){if(signal?.aborted)throw e;t.miss=true;return}
  g.save();if(how==='edge')clip(g,rs,c);const f=im.width*2**(q.z-c.z);g.drawImage(im,i*f,j*f,f,f,0,0,256,256);g.restore();im.close?.()}));
 return t};
// Photos aériennes nationales
const PHOTO=[['fr',c=>`https://data.geopf.fr/wmts?SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&FORMAT=image/jpeg&TILEMATRIXSET=PM&TILEMATRIX=${c.z}&TILEROW=${c.y}&TILECOL=${c.x}`,18],['ch',c=>`https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/${c.z}/${c.x}/${c.y}.jpeg`,18]];
const EOX=['it',c=>`https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${c.z}/${c.y}/${c.x}.jpg`,14];

// ---------- Satellite hiver : images Sentinel-2 lues directement dans l'archive publique ----------
const ABIME=new Set(); // quelques fichiers de l'archive sont vides : on prend l'image suivante
const TIF=new Map(),BLK=new Map(),SCN=new Map();let blkSize=0;
const part=async(u,a,b)=>{const r=await fetch(u,{headers:{Range:`bytes=${a}-${b}`}});if(r.status!==206)throw new Error(r.status);return r.arrayBuffer()};
const once=(m,k,f)=>{if(!m.has(k)){const p=f();m.set(k,p);p.catch(()=>m.delete(k))}return m.get(k)};
// En-tête d'un GeoTIFF optimisé : la grille pleine résolution puis ses réductions
const tif=u=>once(TIF,u,async()=>{const d=new DataView(await part(u,0,16383));if(d.getUint16(0)!==0x4949)throw new Error('tiff');const L=[];
 for(let o=d.getUint32(4,true);o&&o<16000;){const n=d.getUint16(o,true),T={};for(let i=0;i<n;i++){const p=o+2+i*12;T[d.getUint16(p,true)]=[d.getUint16(p+2,true),d.getUint32(p+4,true),p+8]}
  const all=t=>{const[y,c,p]=T[t]||[3,0,0],s=y===3?2:4,q=c*s>4?d.getUint32(p,true):p;return Array.from({length:c},(_,i)=>s===2?d.getUint16(q+i*s,true):d.getUint32(q+i*s,true))};
  L.push({w:all(256)[0],h:all(257)[0],t:all(322)[0],bits:all(258)[0],n:all(277)[0]||1,pre:all(317)[0],at:all(324),len:all(325)});o=d.getUint32(o+2+n*12,true)}
 return L});
const block=(u,l,i)=>{const k=u+l+'/'+i;if(BLK.has(k)){const v=BLK.get(k);BLK.delete(k);BLK.set(k,v);return v.p}
 const v={size:0};v.p=(async()=>{const q=(await tif(u))[l],W=q.t*q.n,N=W*q.t,a=q.at[i],A=q.bits===16?new Uint16Array(N):new Uint8Array(N);if(!q.len[i])return A;
  const s=new Blob([await part(u,a,a+q.len[i]-1)]).stream().pipeThrough(new DecompressionStream('deflate')),b=await new Response(s).arrayBuffer();A.set(q.bits===16?new Uint16Array(b,0,N):new Uint8Array(b,0,N));
  if(q.pre===2){const m=q.n;for(let y=0;y<q.t;y++)for(let x=y*W+m,e=(y+1)*W;x<e;x++)A[x]+=A[x-m]}
  v.size=A.byteLength;blkSize+=v.size;for(const[j,o]of BLK){if(blkSize<4.5e7)break;if(j!==k&&o.size){blkSize-=o.size;BLK.delete(j)}}return A})();
 v.p.catch(()=>BLK.delete(k));BLK.set(k,v);return v.p};
// Longitude, latitude vers la projection UTM des images (WGS84)
const utm=(zone,lo,la)=>{const r=Math.PI/180,f=la*r,l=(lo-(zone*6-183))*r,e=.00669438,p=e/(1-e),s=Math.sin(f),c=Math.cos(f),N=6378137/Math.sqrt(1-e*s*s),T=(s/c)**2,C=p*c*c,A=l*c;
 const M=6378137*((1-e/4-3*e*e/64-5*e**3/256)*f-(3*e/8+3*e*e/32+45*e**3/1024)*Math.sin(2*f)+(15*e*e/256+45*e**3/1024)*Math.sin(4*f)-35*e**3/3072*Math.sin(6*f));
 return[5e5+.9996*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*p)*A**5/120),.9996*(M+N*s/c*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*p)*A**6/720))]};
// Deux séries par carreau de 0,5° : le plein hiver (mi-février à début avril des trois dernières années, soleil haut et neige basse) ou les 45 derniers jours
const STAC='https://earth-search.aws.element84.com/v1/search';
const spans=fresh=>{const n=new Date(),i=d=>d.toISOString().slice(0,19)+'Z',Y=n.getFullYear()-(n.getMonth()<3?1:0);return fresh?[[i(new Date(n-45*864e5)),i(n),75]]:[0,1,2].map(k=>[`${Y-k}-02-12T00:00:00Z`,`${Y-k}-04-08T00:00:00Z`,12])};
const scenes=(lo,la,fresh)=>{const a=Math.floor(lo*2)/2,b=Math.floor(la*2)/2;return once(SCN,[fresh,a,b].join('/'),async()=>{
 const F=await Promise.all(spans(fresh).map(async([d,e,cloud])=>{const r=await fetch(STAC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({collections:['sentinel-2-l2a'],bbox:[a,b,a+.5,b+.5],limit:150,datetime:d+'/'+e,query:{'eo:cloud_cover':{lt:cloud}},fields:{include:['id','properties.eo:cloud_cover','properties.datetime','properties.proj:epsg','properties.proj:code','properties.s2:nodata_pixel_percentage','properties.view:sun_azimuth','properties.view:sun_elevation','assets.visual.href','assets.green.href','assets.visual.proj:transform'],exclude:['links']}})});if(!r.ok)throw new Error(r.status);return(await r.json()).features}));
 const seen=new Set();return F.flat().map(f=>{const p=f.properties,t=f.assets.visual['proj:transform'];return{id:f.id,mgrs:f.id.split('_')[1],day:p.datetime.slice(0,10),cloud:p['eo:cloud_cover'],vide:p['s2:nodata_pixel_percentage']||0,zone:+String(p['proj:epsg']||p['proj:code']).slice(-2),x:t[2],y:t[5],rgb:f.assets.visual.href,g:f.assets.green.href,az:p['view:sun_azimuth'],el:p['view:sun_elevation']}}).filter(s=>{const k=s.mgrs+s.day;return!seen.has(k)&&seen.add(k)})})};
const rank=(s,fresh)=>{const t=Date.parse(s.day),age=(Date.now()-t)/864e5;return s.vide*.08+(fresh?s.cloud+age*1.5:s.cloud+age/365*2+Math.abs(t-Date.parse(s.day.slice(0,4)+'-03-10'))/864e5*.08)};
const terra=async(c,signal)=>{const im=await fetchTile(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${c.z}/${c.x}/${c.y}.png`,signal,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),[,g]=sheet256();g.drawImage(im,0,0);im.close();const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let i=0;i<65536;i++)H[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;return H};
// Agrandit une grille de 256 valeurs de côté quand la tuile est plus fine que le relief disponible
const zoomed=(G,f,i,j)=>{if(f===256)return G;const O=new Float32Array(65536),v=f/256;for(let y=0;y<256;y++){const Y=Math.max(0,Math.min(255,j*f+(y+.5)*v-.5)),b=Y|0,b1=Math.min(255,b+1)*256,q=Y-b;for(let x=0;x<256;x++){const X=Math.max(0,Math.min(255,i*f+(x+.5)*v-.5)),a=X|0,a1=Math.min(255,a+1),p=X-a,B=b*256;O[y*256+x]=(G[B+a]*(1-p)+G[B+a1]*p)*(1-q)+(G[b1+a]*(1-p)+G[b1+a1]*p)*q}}return O};
// ---------- Rendu net : la photo aérienne nationale, enneigée d'après le satellite ----------
// Le satellite dit, tous les 10 à 20 m, où est la neige, dans quelle lumière et de quelle couleur ; la photo aérienne dit où sont les rochers, les arbres et les toits.
// Traitement « ombres éclaircies », choisi par Thibault le 24 décembre 2026. Version d'étude : atelier/essais/satellite-hiver
const doux=(a,b,x)=>{const t=x<=a?0:x>=b?1:(x-a)/(b-a);return t*t*(3-2*t)};
const flou=(A,Z,r)=>{if(r<1)return A;const O=new Float32Array(Z*Z),T=new Float32Array(Z*Z),q=1/(2*r+1),M=Z-1;for(let y=0;y<Z;y++){const o=y*Z;let s=A[o]*r;for(let x=0;x<=r;x++)s+=A[o+(x<M?x:M)];for(let x=0;x<Z;x++){T[o+x]=s*q;const i=x+r+1,j=x-r;s+=A[o+(i<M?i:M)]-A[o+(j>0?j:0)]}}
 for(let x=0;x<Z;x++){let s=T[x]*r;for(let y=0;y<=r;y++)s+=T[(y<M?y:M)*Z+x];for(let y=0;y<Z;y++){O[y*Z+x]=s*q;const i=y+r+1,j=y-r;s+=T[(i<M?i:M)*Z+x]-T[(j>0?j:0)*Z+x]}}return O};
const maxi=(A,S,r)=>{const T=new Float32Array(S*S),O=new Float32Array(S*S);for(let y=0;y<S;y++)for(let x=0;x<S;x++){let m=0;for(let k=Math.max(0,x-r),e=Math.min(S-1,x+r);k<=e;k++){const v=A[y*S+k];if(v>m)m=v}T[y*S+x]=m}for(let y=0;y<S;y++)for(let x=0;x<S;x++){let m=0;for(let k=Math.max(0,y-r),e=Math.min(S-1,y+r);k<=e;k++){const v=T[k*S+x];if(v>m)m=v}O[y*S+x]=m}return O};
const garde=(m,n)=>{while(m.size>n)m.delete(m.keys().next().value)};
// Couche plus grossière (relief, photo réduite) échantillonnée sur la tuile c et ses abords : N pixels de côté, m pixels de marge
const nappe=async(get,zt,c,N,m)=>{const k=256*2**(zt-c.z),W=N+2*m,at=(o,i)=>(o+(i-m+.5)/N)*k-.5,x0=Math.floor(at(c.x,0))>>8,x1=Math.floor(at(c.x,W-1)+1)>>8,y0=Math.floor(at(c.y,0))>>8,y1=Math.floor(at(c.y,W-1)+1)>>8,nx=x1-x0+1,T=await Promise.all(Array.from({length:nx*(y1-y0+1)},(_,i)=>get(zt,x0+i%nx,y0+(i/nx|0)))),O=new Float32Array(W*W);
 const h=(X,Y)=>T[((Y>>8)-y0)*nx+(X>>8)-x0][(Y&255)*256+(X&255)];
 for(let y=0;y<W;y++){const V=at(c.y,y),Y=Math.floor(V),q=V-Y;for(let x=0;x<W;x++){const U=at(c.x,x),X=Math.floor(U),p=U-X;O[y*W+x]=(h(X,Y)*(1-p)+h(X+1,Y)*p)*(1-q)+(h(X,Y+1)*(1-p)+h(X+1,Y+1)*p)*q}}return O};
const SOL=[...PHOTO,EOX]; // en Italie, faute de photo aérienne libre : mosaïque Sentinel-2 d'été
const HAUT=new Map(),PIX=new Map(),MANT=new Map();
const haut=(z,x,y)=>{garde(HAUT,30);return once(HAUT,z+'/'+x+'/'+y,()=>terra({z,x,y}))};
// Clarté (0 à 1) d'une tuile de photo aérienne ; -1 hors des trois pays
const clair=(z,x,y)=>{garde(PIX,60);return once(PIX,z+'/'+x+'/'+y,async()=>{const t=await assemble(SOL,{z,x,y});if(t.miss)throw new Error('photo');let D;if(t.getContext)D=t.getContext('2d').getImageData(0,0,256,256).data;else{const[,g]=sheet256();g.drawImage(t,0,0);t.close?.();D=g.getImageData(0,0,256,256).data}
 const Y=new Float32Array(65536);for(let k=0;k<65536;k++)Y[k]=D[k*4+3]<255?-1:(D[k*4]*.3+D[k*4+1]*.59+D[k*4+2]*.11)/255;return Y})};
// Adoucit à peu près comme un flou gaussien ; e et res en mètres
const gau=(A,S,e,res)=>{const r=Math.round(1.1*e/res);return r<1?A:flou(flou(A,S,r),S,r)};
const borne=(x,a,b)=>x<a?a:x>b?b:x;
// Courbe d'exposition : garde du dessin dans la neige la plus claire
const ton=x=>{x=(x>0?x:0)/1.25;return(x>.8?.8+.2*Math.tanh((x-.8)*4.5):x)**(1/1.9)};
// Lumière reçue par chaque pente au passage du satellite. Les images publiées sont « corrigées du relief », ce qui grise les versants à l'ombre : on rétablit les ombres naturelles.
const soleil=(h,S,res,az,el)=>{const A=(az||158)*Math.PI/180,E=(el||42)*Math.PI/180,sx=Math.cos(E)*Math.sin(A),sy=-Math.cos(E)*Math.cos(A),sz=Math.sin(E),w=1/(2*res),B=new Float32Array(S*S).fill(1);
 if(h)for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x,p=(h[x<S-1?k+1:k]-h[x?k-1:k])*w,q=(h[y<S-1?k+S:k]-h[y?k-S:k])*w,v=(sz-p*sx-q*sy)/Math.sqrt(1+p*p+q*q);B[k]=borne(((v>0?v:0)+.3)/(sz+.3),.36,1.25)}return B};
// Manteau neigeux d'une tuile (zoom 14 au plus) et de ses abords : part enneigée, clarté et couleur. La neige brille dans la bande verte et pas dans l'infrarouge moyen.
// Nuages au-dessus du secteur (carré d'environ 14 km), et non sur toute l'image de 110 km : tout le secteur garde ainsi la même date dès qu'une image y est dégagée
const CIEL=new Map(),SCL=u=>u.replace(/B03(\.\w+)$/,'SCL$1');
const ciel=(s,q)=>{garde(CIEL,400);return once(CIEL,s.id+'/'+q.x+'/'+q.y,async()=>{const n=2**q.z,L=await tif(SCL(s.g));let lv=0;while(lv<L.length-1&&109800/L[lv+1].w<=330)lv++;const{w,t}=L[lv],ch=Math.ceil(w/t);let nu=0,vu=0;
 for(let j=0;j<24;j++)for(let i=0;i<24;i++){const[x,y]=utm(s.zone,lngOf((q.x+(i+.5)/24)/n),latOf((q.y+(j+.5)/24)/n)),a=Math.floor((x-s.x)/109800*w),b=Math.floor((s.y-y)/109800*w);if(a<0||b<0||a>=w||b>=w)continue;const v=(await block(SCL(s.g),lv,(b/t|0)*ch+(a/t|0)))[(b%t)*t+a%t];if(!v)continue;vu++;if(v===8||v===9)nu++}
 return vu<30?null:100*nu/vu})};
const trier=async(A,c,fresh)=>{A.sort((a,b)=>rank(a,fresh)-rank(b,fresh));if(!fresh||c.z<11)return A;const[q]=up(c,11),n=2**q.z,lo=lngOf((q.x+.5)/n),la=latOf((q.y+.5)/n);
 // Seules comptent les images qui couvrent le milieu du secteur ; les voisines ne servent qu'à boucher les trous
 const ici=A.filter(s=>{const[x,y]=utm(s.zone,lo,la);return x>s.x&&x<s.x+109800&&y<s.y&&y>s.y-109800}).slice(0,6),N=await Promise.all(ici.map(s=>ciel(s,q).catch(()=>null)));
 const R=ici.map((s,i)=>({s,r:N[i]===null?1e3+i:N[i]*10+(Date.now()-Date.parse(s.day))/864e5*1.5+s.vide*.02})).sort((a,b)=>a.r-b.r).map(o=>o.s);return[...R,...A.filter(s=>!R.includes(s))]};
const manteau=async(c,fresh)=>{const n=2**c.z,res=wide(c.z,c.y),m=borne(Math.ceil(530/res),16,80),S=256+2*m,N=S*S,F=new Float32Array(N).fill(-1),K=new Float32Array(N),V=new Float32Array(N),R=[0,1,2].map(()=>new Float32Array(N)),W=new Float32Array(N),at=(a,b)=>[lngOf((c.x+a)/n),latOf((c.y+b)/n)],e=m/256,all=new Map();let miss=false,day='';
 for(const l of await Promise.all((c.z>10?[[.5,.5],[-e,-e],[1+e,-e],[-e,1+e],[1+e,1+e]]:[0,.5,1].flatMap(a=>[0,.5,1].map(b=>[a,b]))).map(q=>scenes(...at(...q),fresh))))for(const s of l)if(!ABIME.has(s.id))all.set(s.id,s);
 const H=await nappe(haut,Math.max(0,c.z-1),c,256,m).then(h=>gau(h,S,30,res)).catch(()=>{miss=true;return null});
 const G=8,st=S/G,late=new Uint8Array(N);let hole=N,tries=0;
 for(const s of await trier([...all.values()],c,fresh)){if(hole<(tries?N*.012:1)||tries>(fresh?3:9))break;
  const P=[];let lx=9,ly=9,hx=-9,hy=-9;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const[x,y]=utm(s.zone,...at((i*st-m)/256,(j*st-m)/256)),a=(x-s.x)/109800,b=(s.y-y)/109800;P.push(a,b);if(a<lx)lx=a;if(a>hx)hx=a;if(b<ly)ly=b;if(b>hy)hy=b}
  if(hx<0||hy<0||lx>=1||ly>=1)continue;const pos=(x,y,o)=>{const u=x/st,v=y/st,i=u|0,j=v|0,p=u-i,q=v-j,z=(j*(G+1)+i)*2+o,w=z+(G+1)*2;return(P[z]*(1-p)+P[z+2]*p)*(1-q)+(P[w]*(1-p)+P[w+2]*p)*q};
  if(tries){let use=false;for(let y=4;y<S&&!use;y+=8)for(let x=4;x<S;x+=8){if(F[y*S+x]>=0)continue;const a=pos(x,y,0),b=pos(x,y,1);if(a>=0&&b>=0&&a<1&&b<1){use=true;break}}if(!use)continue}
  tries++;const T=[],bande=b=>s.g.replace(/B03(\.\w+)$/,b+'$1');
  // Vert au plus fin (10 m), les autres bandes à 20 m : la clarté vient du vert, la couleur des rapports entre bandes
  try{await Promise.all([[s.g,10],[bande('B11'),20],[bande('B04'),20],[bande('B02'),20],[s.g,20],[bande('SCL'),20]].map(async([u,min],rang)=>{const L=await tif(u);let lv=0;while(lv<L.length-1&&109800/L[lv+1].w<=Math.max(min,res*1.6)+.5)lv++;const q=L[lv],W=q.w-1,ch=Math.ceil(q.w/q.t),A={},J=[],cl=v=>v<0?0:v>W?W:v;
   for(let b=cl(ly*q.w-1)/q.t|0;b<=(cl(hy*q.w+1)/q.t|0);b++)for(let a=cl(lx*q.w-1)/q.t|0;a<=(cl(hx*q.w+1)/q.t|0);a++){const i=b*ch+a;J.push(block(u,lv,i).then(d=>{A[i]=d}))}await Promise.all(J);T[rang]={w:q.w,W,ch,t:q.t,A}}))}catch(e){if(e.message==='tiff')ABIME.add(s.id);else miss=true;continue}
  const get=({w,W,ch,t,A},u,v)=>{let x=u*w-.5,y=v*w-.5;x=x<0?0:x>W?W:x;y=y<0?0:y>W?W:y;const a=x|0,b=y|0,p=x-a,r=y-b,a1=a<W?a+1:a,b1=b<W?b+1:b,i=(b/t|0)*ch,i1=(b1/t|0)*ch,j=a/t|0,j1=a1/t|0,k=(b%t)*t,k1=(b1%t)*t;return(A[i+j][k+a%t]*(1-p)+A[i+j1][k+a1%t]*p)*(1-r)+(A[i1+j][k1+a%t]*(1-p)+A[i1+j1][k1+a1%t]*p)*r};
  // Classement fourni avec l'image : 8 et 9 sont des nuages. On prend alors une image plus ancienne, où l'endroit est dégagé
  const nuage=({w,W,ch,t,A},u,v)=>{const x=Math.min(W,u*w|0),y=Math.min(W,v*w|0),n=A[(y/t|0)*ch+(x/t|0)][(y%t)*t+x%t];return n===8||n===9};
  const B=soleil(H,S,res,s.az,s.el),gd=borne(.3+((s.el||42)-22)*.0075,.3,.45);let pris=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x;if(F[k]>=0)continue;const a=pos(x+.5,y+.5,0),b=pos(x+.5,y+.5,1);if(a<0||b<0||a>=1||b>=1)continue;const g=get(T[0],a,b);if(!g)continue;const i=get(T[1],a,b),d=(g-i)/(g+i+1),f=borne((d-.05)/.42,0,1)*borne((g-150)/500,0,1),voile=g>2600&&d<.32||nuage(T[5],a,b); // brillant sans être de la neige : un nuage aussi, sans doute
   if(voile&&late[k])continue;const g2=Math.max(get(T[4],a,b),20),o=B[k]*g*1e-4;
   V[k]=g*1e-4;K[k]=d;W[k]=gd;R[0][k]=o*Math.min(4,get(T[2],a,b)/g2);R[1][k]=o;R[2][k]=o*Math.min(4,get(T[3],a,b)/g2);
   if(voile){late[k]=1;continue}F[k]=f;late[k]=0;hole--;pris++}
  if(!day&&pris>N*.45)day=s.day}
 if(hole===N&&!late.some(v=>v))throw new Error('image');
 // Endroits sans aucune image : signalés, puis remplis par la mosaïque sans nuages
 const nul=new Uint8Array(N);let trou=false;for(let k=0;k<N;k++)if(F[k]<0){F[k]=0;if(!late[k]){nul[k]=1;trou=true;R[0][k]=R[1][k]=R[2][k]=.1;W[k]=.45}}
 // Ombres éclaircies : l'écart de clarté entre versants est réduit, le dessin fin un peu renforcé
 const X=new Float32Array(N),X2=new Float32Array(N),r=Math.max(1,Math.round(205/res));for(let k=0;k<N;k++){const y=Math.max(.004,.2126*R[0][k]+.7152*R[1][k]+.0722*R[2][k]);X[k]=Math.log2(y);X2[k]=X[k]*X[k]}
 const mo=flou(X,S,r),ca=flou(X2,S,r),pa=new Float32Array(N),pb=new Float32Array(N);for(let k=0;k<N;k++){const v=Math.max(0,ca[k]-mo[k]*mo[k]);pa[k]=v/(v+.5);pb[k]=mo[k]*(1-pa[k])}
 const ga=flou(pa,S,r),gb=flou(pb,S,r),ref=Math.log2(.85),lum=new Float32Array(N),C=[0,1,2].map(()=>new Float32Array(N)),ombre=new Float32Array(N);
 for(let k=0;k<N;k++){const b=ga[k]*X[k]+gb[k],y=2**(ref+(b-ref)*W[k]+(X[k]-b)*1.25),Y=2**X[k],c0=R[0][k]/Y,c1=R[1][k]/Y,c2=R[2][k]/Y,bl=c2/Math.max(c0,.05),q=(.25+.65*borne((Y-.02)/.1,0,1))*(1-.5*doux(1.05,1.5,bl)); // neige à l'ombre : bleu du ciel, adouci
  const a=ton(y*(1+(c0-1)*q)),d=ton(y*(1+(c1-1)*q)),e=ton(y*(1+(c2-1)*q)),l=Math.max(.02,.2126*a+.7152*d+.0722*e);lum[k]=l;C[0][k]=a/l;C[1][k]=d/l;C[2][k]=e/l;ombre[k]=doux(1.12,1.35,R[2][k]/Math.max(R[0][k],1e-4))}
 // Part enneigée : au soleil, comparée à la neige la plus claire des environs ; à l'ombre (lumière bleue du ciel), à la neige à l'ombre des environs
 const om=gau(ombre,S,10,res),px=d=>Math.max(1,Math.round(d/res)),vo=new Float32Array(N);for(let k=0;k<N;k++)vo[k]=om[k]>.5?V[k]:0;
 const clr=gau(maxi(lum,S,px(30)),S,30,res),so=gau(maxi(vo,S,px(50)),S,40,res),part=new Float32Array(N);
 for(let k=0;k<N;k++){const q=lum[k]/clr[k],t=doux(.72,.9,K[k])*doux(.2,.6,q),p=t+(1-t)*doux(.35,.92,q);part[k]=F[k]*(p*(1-om[k])+doux(.42,.85,V[k]/Math.max(so[k],.02))*om[k])}
 return{part,lum,coul:C.map(A=>gau(A,S,12,res)),nul:trou?nul:null,S,m,day,miss}};
// Lecture d'une grille entre ses points
const bl=(G,w,X,V)=>{const a=X|0,b=V|0,p=X-a,r=V-b,k=b*w+a;return(G[k]*(1-p)+G[k+1]*p)*(1-r)+(G[k+w]*(1-p)+G[k+w+1]*p)*r};
// Neige ou sol en un point de la photo : clarté du mélange. h : écart à la clarté moyenne mo des environs, v : variance, p : part enneigée
const meler=(y,mo,v,p)=>{const h=y-mo,q=borne(p,.003,.997),plein=doux(.78,.97,p); // neige continue : la photo d'été ne doit presque plus y passer
 let al=doux(.02,.08,p)/(1+Math.exp(-(h/Math.sqrt(v+6e-4)+.59*Math.log(q/(1-q)))/.6));al+=(1-al)*plein;return[al*.93*(1+.35*borne(h/(mo+.12),-.4,.25)*(1-plein))+(1-al)*(.04+.62*y),al]};
// Photos d'été sur toute la tuile, au même nombre de pixels que la neige
const ete=async(c,n,signal)=>{const Z=256*n,d=Math.log2(n),[t,g]=sheet256(Z);t.day='';await Promise.all(Array.from({length:n*n},(_,k)=>{const i=k%n,j=k/n|0;return assemble([...SOL,['es',EOX[1],14]],{z:c.z+d,x:c.x*n+i,y:c.y*n+j},signal).then(p=>{g.drawImage(p,i*256,j*256);if(p.miss)t.miss=true;p.close?.()})}));return t};
const neige=async(c,o,signal)=>{if(c.z<9)return fetchTile(EOX[1](c),signal);
 const k=2**c.z,x0=c.x/k,x1=(c.x+1)/k,y0=c.y/k,y1=(c.y+1)/k;if(x1<=AX0||x0>=AX1||y1<=AY0||y0>=AY1)return ete(c,o.n,signal);
 if(x0>=AX0&&x1<=AX1&&y0>=AY0&&y1<=AY1)return neigeAlpes(c,o,signal);
 // Tuile à cheval sur la limite : neige du côté des Alpes, photo d'été de l'autre
 const[e,s]=await Promise.all([ete(c,o.n,signal),neigeAlpes(c,o,signal)]),g=e.getContext('2d'),Z=e.width,X=v=>(v-x0)*k*Z,Y=v=>(v-y0)*k*Z;g.save();g.beginPath();g.rect(X(AX0),Y(AY0),X(AX1)-X(AX0),Y(AY1)-Y(AY0));g.clip();g.drawImage(s,0,0,Z,Z);g.restore();e.day=s.day;e.miss=!!e.miss||!!s.miss;return e};
const neigeAlpes=async(c,o,signal)=>{const old=()=>assemble([...PHOTO,EOX],c,signal).then(t=>{t.miss=true;return t});
 const n=o.n,Z=256*n,seul=c.z<11||['fr','ch','it'].every(p=>cover(SHAPES[p],c)==='none'),[q,f,i0,j0]=up(c,14),d=Math.log2(n);garde(MANT,14);
 const photo=async()=>{const[t,g]=sheet256(Z),O=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)O.push(assemble(SOL,{z:c.z+d,x:c.x*n+i,y:c.y*n+j},signal).then(p=>{g.drawImage(p,i*256,j*256);if(p.miss)t.miss=true;p.close?.()}));await Promise.all(O);return t};
 const res=wide(c.z,c.y)/n,zm=c.z>14?c.z-1:c.z,Nm=c.z>14?128:256,rm=res*Z/Nm,Rm=Math.max(1,Math.round(22/rm)),mm=4*Rm+4;
 const[a,b,e]=await Promise.allSettled([once(MANT,[!!o.fresh,q.z,q.x,q.y].join('/'),()=>manteau(q,o.fresh)),seul?sheet256(Z)[0]:photo(),seul?null:nappe(clair,zm,c,Nm,mm)]);
 if(signal?.aborted)throw new Error('annulé');if(a.status==='rejected'||b.status==='rejected')return old();
 const M=a.value,t=b.value,g=t.getContext('2d'),I=g.getImageData(0,0,Z,Z),D=I.data,fs=f/Z,fm=Nm/Z,W=Nm+2*mm;t.day=M.day;t.miss=!!t.miss||M.miss||e.status==='rejected';let vide=false;
 // Clarté moyenne, contraste et mélange autour de chaque point, calculés sur une photo réduite qui déborde de la tuile : pas de raccord visible
 const C=e.status==='fulfilled'&&e.value,net=!!C;let m1,v1,bas;
 if(net){for(let k=0;k<W*W;k++)if(C[k]<0)C[k]=.45;m1=flou(flou(C,W,Rm),W,Rm);const v0=new Float32Array(W*W);for(let k=0;k<W*W;k++)v0[k]=(C[k]-m1[k])**2;v1=flou(flou(v0,W,Rm),W,Rm);bas=new Float32Array(W*W);
  for(let y=0;y<W;y++)for(let x=0;x<W;x++){const k=y*W+x,X=M.m+i0*f+(x-mm+.5)*f/Nm-.5,Y=M.m+j0*f+(y-mm+.5)*f/Nm-.5;bas[k]=meler(C[k],m1[k],v1[k],bl(M.part,M.S,X,Y))[0]}
  bas=flou(bas,W,Math.round(5/rm))}
 for(let y=0;y<Z;y++){const Vs=M.m+j0*f+(y+.5)*fs-.5,Vm=mm+(y+.5)*fm-.5;for(let x=0;x<Z;x++){const i=(y*Z+x)*4,Xs=M.m+i0*f+(x+.5)*fs-.5;
  if(M.nul&&M.nul[Math.round(Vs)*M.S+Math.round(Xs)]){if(seul||D[i+3]<255){D[i+3]=0;vide=true}continue}
  const l=bl(M.lum,M.S,Xs,Vs);let k=1,al=1,P=null;
  // Moyenné sur 10 m, le résultat redonne l'image satellite. La couleur vient d'elle ; celle de la photo ne teinte qu'un peu ce qui n'est pas enneigé
  if(net&&D[i+3]===255){const Xm=mm+(x+.5)*fm-.5,Y=(D[i]*.3+D[i+1]*.59+D[i+2]*.11)/255,r=meler(Y,bl(m1,W,Xm,Vm),bl(v1,W,Xm,Vm),bl(M.part,M.S,Xs,Vs));k=borne(r[0]/Math.max(.03,bl(bas,W,Xm,Vm)),.25,1.9);al=r[1];P=Math.max(.05,Y)*255}
  for(let z=0;z<3;z++)D[i+z]=255*l*bl(M.coul[z],M.S,Xs,Vs)*k*(P?1+(borne(D[i+z]/P,.7,1.4)-1)*.35*(1-al):1);D[i+3]=255}}
 g.putImageData(I,0,0);
 if(vide)try{const[Q,F,i,j]=up(c,14);g.globalCompositeOperation='destination-over';g.drawImage(await fetchTile(EOX[1](Q)),i*F,j*F,F,F,0,0,Z,Z);g.globalCompositeOperation='source-over'}catch{t.miss=true}
 return t};

// ---------- Neige estimée : ajoutée à l'image satellite sous 2 400 m environ, d'après la limite de neige du bulletin de chaque massif ----------
let MASSIFS=[]; // {nord, sud : limites en mètres ; jour ; P : contours ; b : cadre}
const estimer=async(bmp,c,jour)=>{const n=2**c.z,x0=c.x/n,y0=c.y/n,x1=x0+1/n,y1=y0+1/n,T=MASSIFS.filter(l=>l.b[0]<x1&&l.b[2]>x0&&l.b[1]<y1&&l.b[3]>y0&&!(jour&&jour>=l.jour));if(!T.length||c.z<9)return bmp;
 const Z=bmp.width,W=258,H=await nappe(haut,Math.min(14,c.z),c,256,1),A=new Float32Array(65536),B=new Float32Array(65536),sol=wide(c.z,c.y),[,m]=sheet256();let un=false;
 for(const l of T){m.clearRect(0,0,256,256);m.beginPath();for(const R of l.P){R.forEach((p,i)=>m[i?'lineTo':'moveTo']((p[0]-x0)*n*256,(p[1]-y0)*n*256));m.closePath()}m.fill('evenodd');const M=m.getImageData(0,0,256,256).data;
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){const k=j*256+i,f=M[k*4+3]/255;if(!f)continue;const o=(j+1)*W+i+1,a=(H[o+1]-H[o-1])/(2*sol),b=(H[o+W]-H[o-W])/(2*sol),r=Math.hypot(a,b),h=H[o],s=r<.08?.5:doux(-.2,.6,-b/r),lim=l.nord+(l.sud-l.nord)*s,fin=Math.max(2000,lim+300);
   // Neige continue dès la limite, éparse juste en dessous. Plus haut, l'image reste celle du satellite, crevasses comprises. Rien dans les parois
   const v=f*(.4*doux(lim-250,lim-50,h)+.6*doux(lim-70,lim+100,h))*(1-doux(fin,fin+400,h))*(1-doux(.9,1.5,r));if(v>0){A[k]=Math.min(1,A[k]+v);un=true}B[k]=Math.min(1,Math.max(0,(.643-a*.13-b*.754)/Math.sqrt(1+r*r))/.643)}}
 if(!un)return bmp;
 const[t,g]=sheet256(Z);g.drawImage(bmp,0,0);const[p,q]=sheet256(32);q.imageSmoothingQuality='high';q.drawImage(bmp,0,0,32,32);const[u,w]=sheet256(Z);w.imageSmoothingQuality='high';w.drawImage(p,0,0,Z,Z);bmp.close?.();
 const I=g.getImageData(0,0,Z,Z),D=I.data,F=w.getImageData(0,0,Z,Z).data,e=Z/256,cl=v=>v<0?0:v>254.999?254.999:v;
 for(let j=0;j<Z;j++){const Y=cl((j+.5)/e-.5);for(let i=0;i<Z;i++){const X=cl((i+.5)/e-.5),al=bl(A,256,X,Y);if(al<.01)continue;const o=(j*Z+i)*4,y=(D[o]*.3+D[o+1]*.59+D[o+2]*.11)/255,mo=(F[o]*.3+F[o+1]*.59+F[o+2]*.11)/255,l=bl(B,256,X,Y);
  const k=al*(1-.68*(1-doux(.2,.36,y))),N=255*(.7+.27*l)*(1+borne((y-mo)*.45,-.16,.06)); // arbres et blocs sombres restent en partie visibles
  for(let z=0;z<3;z++){const C=N*(z===0?.95+.05*l:z===1?.98+.015*l:1);if(C>D[o+z])D[o+z]+=(C-D[o+z])*k}}}
 g.putImageData(I,0,0);return createImageBitmap(t)};

// ---------- Altitudes de la vue 3D : LiDAR HD de l'IGN en France à partir du zoom 14, complété ailleurs par Terrain Tiles ----------
// Une seule demande à l'IGN sert quatre tuiles voisines
const BIL=new Map();
const bil=async(l,c)=>{const q={z:c.z-1,x:c.x>>1,y:c.y>>1};garde(BIL,12);const F=await once(BIL,[l,q.z,q.x,q.y].join('/'),async()=>{const w=40075016.7/2**q.z,m=20037508.343,r=await fetch(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=normal&FORMAT=image/x-bil;bits=32&CRS=EPSG:3857&BBOX=${[q.x*w-m,m-(q.y+1)*w,(q.x+1)*w-m,m-q.y*w]}&WIDTH=512&HEIGHT=512`);if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(b.byteLength!==1048576)throw new Error('bil');return new Float32Array(b)});
 const O=new Float32Array(65536),o=(c.y&1)*256*512+(c.x&1)*256;for(let y=0;y<256;y++)O.set(F.subarray(o+y*512,o+y*512+256),y*256);return O};
const relief3=async(c,signal)=>{const[q,f,i,j]=up(c,14),H=zoomed(await terra(q,signal),f,i,j),how=c.z<14?'none':cover(SHAPES.fr,c);let miss=false;
 if(how!=='none')for(const l of['IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93','ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES'])try{const F=await bil(l,c);if(signal?.aborted)throw new DOMException('','AbortError');let n=0;for(let k=0;k<65536;k++)if(F[k]>1&&F[k]<4900&&Math.abs(F[k]-H[k])<600)H[k]=F[k];else n++;if(n<2e3||how==='edge')break}catch(e){if(signal?.aborted)throw e;miss=true}
 const[t,g]=sheet256(),I=g.createImageData(256,256),D=I.data;for(let k=0;k<65536;k++){const v=H[k]+32768,e=Math.floor(v);D[k*4]=e>>8;D[k*4+1]=e&255;D[k*4+2]=(v-e)*256;D[k*4+3]=255}g.putImageData(I,0,0);t.miss=miss;return t};

// ---------- Hors sentier : chemin le plus logique sur le relief, du point a au point b, pour chaque pondération [montée, descente] ----------
const DEM13=new Map();
const hors=async({a,b,ref,V})=>{const rad=Math.PI/180,n=256*2**13,q=[a,b].map(p=>norm([p[1],p[0]]).map(v=>v*n)),span=Math.max(Math.abs(q[0][0]-q[1][0]),Math.abs(q[0][1]-q[1][1])),k=Math.max(2,Math.ceil(span/170)),m=Math.max(24,span*.35);
 const x0=Math.min(q[0][0],q[1][0])-m,y0=Math.min(q[0][1],q[1][1])-m,W=Math.ceil((Math.abs(q[0][0]-q[1][0])+2*m)/k)+1,H=Math.ceil((Math.abs(q[0][1]-q[1][1])+2*m)/k)+1,L0=k*40075016.7*Math.cos(a[0]*rad)/n;
 const T=new Map(),J=[];if(DEM13.size>60)DEM13.clear();for(let x=Math.floor(x0)>>8;x<=Math.floor(x0+W*k)>>8;x++)for(let y=Math.floor(y0)>>8;y<=Math.floor(y0+H*k)>>8;y++)J.push(once(DEM13,x+'/'+y,()=>terra({z:13,x,y})).then(d=>T.set(x+'/'+y,d)));await Promise.all(J);
 const Z=new Float32Array(W*H),C=new Float32Array(W*H),A=new Float32Array(W*H);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const X=Math.floor(x0+x*k),Y=Math.floor(y0+y*k);Z[y*W+x]=T.get((X>>8)+'/'+(Y>>8))[(Y&255)*256+(X&255)]}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const o=y*W+x,l=Z[x?o-1:o],g=Z[x<W-1?o+1:o],u=Z[y?o-W:o],w=Z[y<H-1?o+W:o],t=Math.atan(Math.hypot((g-l)/(2*L0),(w-u)/(2*L0)))/rad;A[o]=t;C[o]=1+3*(t/ref)**4+(Math.max(l,g,u,w)-Math.min(l,g,u,w)<.02?12:0)} // parfaitement plat : sans doute un lac
 const id=p=>Math.round((p[1]-y0)/k)*W+Math.round((p[0]-x0)/k),S=id(q[0]),E=id(q[1]),ex=E%W,ey=(E-ex)/W;
 const D=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]].map(([x,y])=>[x,y,Math.hypot(x,y)*L0]);
 return V.map(([up,dn])=>{const G=new Float64Array(W*H).fill(Infinity),P=new Int32Array(W*H).fill(-1),h=[];
  const push=v=>{let i=h.push(v)-1;while(i){const u=(i-1)>>1;if(h[u][0]<=h[i][0])break;[h[u],h[i]]=[h[i],h[u]];i=u}},pop=()=>{const t=h[0],l=h.pop();if(h.length){h[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=h.length)break;if(c+1<h.length&&h[c+1][0]<h[c][0])c++;if(h[i][0]<=h[c][0])break;[h[i],h[c]]=[h[c],h[i]];i=c}}return t};
  G[S]=0;push([0,S,0]);while(h.length){const[,o,g]=pop();if(o===E)break;if(g>G[o])continue;const x=o%W,y=(o-x)/W;
   for(const[u,v,l]of D){const X=x+u,Y=y+v;if(X<0||Y<0||X>=W||Y>=H)continue;const t=Y*W+X,z=Z[t]-Z[o],c=g+l*(C[o]+C[t])/2+(z>0?z*up:-z*dn);if(c<G[t]){G[t]=c;P[t]=o;push([c+Math.hypot(X-ex,Y-ey)*L0,t,c])}}}
  let c=[],bad=0,all=0;for(let o=E;o>=0;o=P[o]){c.push([x0+(o%W)*k,y0+Math.floor(o/W)*k]);all++;if(A[o]>ref+5)bad++}c.reverse();c[0]=q[0];if(c.length>1)c[c.length-1]=q[1];else c.push(q[1]);
  for(let t=0;t<2;t++){const o=[c[0]];for(let i=1;i<c.length;i++){const[u,v]=[c[i-1],c[i]];if(i>1)o.push([u[0]*.75+v[0]*.25,u[1]*.75+v[1]*.25]);if(i<c.length-1)o.push([u[0]*.25+v[0]*.75,u[1]*.25+v[1]*.75])}o.push(c[c.length-1]);c=o}
  const p=c.map(([x,y])=>[latOf(y/n),lngOf(x/n)]);p[0]=a;p[p.length-1]=b;
  return{p,z:c.map(([x,y])=>{const i=Math.max(0,Math.min(W-1,Math.round((x-x0)/k))),j=Math.max(0,Math.min(H-1,Math.round((y-y0)/k)));return Z[j*W+i]}),steep:bad/all}})};

// Une tuile calculée est gardée sur l'appareil : la deuxième fois, elle s'affiche tout de suite et sans réseau
const TUILES='grossecarte-tuiles-11',MAXT=1500;
const tuile=async(kind,c,o,signal)=>{const r=await tuile0(kind,c,o,signal);return kind==='neige'&&o.est?{bmp:await estimer(r.bmp,c,r.day),day:r.day}:r};
const tuile0=async(kind,c,o,signal)=>{const dem=kind==='dem',u='https://tuiles.invalid/'+[kind,dem?'':o.fresh?new Date().toISOString().slice(0,10):'hiver',dem?'':o.n+(o.d3?'r':''),c.z,c.x,c.y].join('/'),raw=dem?{colorSpaceConversion:'none',premultiplyAlpha:'none'}:{};let box=null;
 try{box=await caches.open(TUILES);const r=await box.match(u);if(r)return{bmp:await createImageBitmap(await r.blob(),raw),day:r.headers.get('x-day')||''}}catch{}
 const t=dem?await relief3(c,signal):await neige(c,o,signal);if(!t.getContext)return{bmp:t,day:''};const bmp=await createImageBitmap(t,raw),day=t.day||'';
 if(box&&!t.miss)(async()=>{const type=dem?'image/png':'image/webp',b=t.convertToBlob?await t.convertToBlob({type,quality:.86}):await new Promise(ok=>t.toBlob(ok,type,.86));await box.put(u,new Response(b,{headers:{'content-type':b.type,'x-day':day}}))})().catch(()=>{});
 return{bmp,day}};
const menage=async()=>{const b=await caches.open(TUILES),k=await b.keys();if(k.length>MAXT)for(const q of k.slice(0,k.length-MAXT*.75))await b.delete(q);const d=new Date().toISOString().slice(0,10);for(const q of k){const p=new URL(q.url).pathname.split('/');if(p[1]==='neige'&&p[2]!=='hiver'&&p[2]!==d)await b.delete(q)}};
// En arrière-plan : l'image de loin d'abord, puis les dernières tuiles demandées, celles qui ont quitté l'écran sont abandonnées
if(EN_FOND){const wait=[],live=new Map();let on=0;
 const next=()=>{while(on<4&&wait.length){const v=wait.findLastIndex?.(w=>w.kind==='neige'&&w.c.z<12)??-1,q=wait.splice(v,1)[0];on++;const a=new AbortController();live.set(q.id,a);(q.kind==='hors'?hors(q.o).then(out=>({out})):tuile(q.kind,q.c,q.o,a.signal)).then(r=>a.signal.aborted?r.bmp?.close():postMessage({id:q.id,...r},r.bmp?[r.bmp]:[]),e=>{if(!a.signal.aborted)postMessage({id:q.id,err:String(e?.message||e)})}).finally(()=>{on--;live.delete(q.id);next()})}};
 onmessage=e=>{const q=e.data;if(q.stop){const i=wait.findIndex(w=>w.id===q.stop);if(i>=0)wait.splice(i,1);else live.get(q.stop)?.abort()}else if(q.kind==='limites')MASSIFS=q.L;else if(q.kind==='menage')menage().catch(()=>{});else{wait.push(q);next()}}}
