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
// Contours écrits en écarts d'un point au suivant, deux fois plus légers. u : unités par degré (dix-millièmes ici, millièmes dans europe.json)
const deplie=(l,u=1e3)=>{const r=[];for(let i=0,x=0,y=0;i<l.length;i+=2)r.push(norm([(x+=l[i])/u,(y+=l[i+1])/u]));return r};
const SHAPES=Object.fromEntries(Object.entries(BORDERS).map(([n,rs])=>[n,rs.map(r=>deplie(r,1e4))]));
// Les contours tournent dans un sens et les trous dans l'autre (outils/europe.py) : deux pays peuvent se chevaucher
const inside=(rs,x,y)=>{let k=0;for(const r of rs)for(let i=0,j=r.length-1;i<r.length;j=i++){const[a,b]=r[i],[c,d]=r[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)k+=b>y?1:-1}return k!==0};
const COV=new Map();
const cover=(rs,c)=>{let m=COV.get(rs);if(!m)COV.set(rs,m=new Map());const k=c.z+'/'+c.x+'/'+c.y;let v=m.get(k);if(v)return v;const n=2**c.z,x0=c.x/n,x1=(c.x+1)/n,y0=c.y/n,y1=(c.y+1)/n;
 look:{for(const r of rs)for(let i=1;i<r.length;i++){const[a,b]=r[i-1],[p,q]=r[i];if(Math.max(a,p)>=x0&&Math.min(a,p)<=x1&&Math.max(b,q)>=y0&&Math.min(b,q)<=y1){v='edge';break look}}
 v=inside(rs,(x0+x1)/2,(y0+y1)/2)?'full':'none'}
 if(m.size>4000)m.clear();m.set(k,v);return v};
const clip=(g,rs,c)=>{const n=2**c.z;g.beginPath();for(const r of rs)r.forEach(([x,y],j)=>g[j?'lineTo':'moveTo']((x*n-c.x)*256,(y*n-c.y)*256));g.clip()};
const up=(c,max)=>{const d=Math.max(0,c.z-max);return[{z:c.z-d,x:c.x>>d,y:c.y>>d},256/2**d,c.x-(c.x>>d<<d),c.y-(c.y>>d<<d)]};
const lngOf=u=>u*360-180,latOf=w=>Math.atan(Math.sinh(Math.PI*(1-2*w)))*180/Math.PI;
// Le satellite d'hiver ne couvre que les Alpes (choix de Thibault) : sud, ouest, nord, est
const ALPES=[43.45,4.9,47.65,14],[AX0,AY1]=norm([ALPES[1],ALPES[0]]),[AX1,AY0]=norm([ALPES[3],ALPES[2]]),auxAlpes=(x,y)=>x>=AX0&&x<=AX1&&y>=AY0&&y<=AY1;
const wide=(z,y)=>40075016.7*Math.cos(latOf((y+.5)/2**z)*Math.PI/180)/256/2**z;
// Assemble une tuile à partir des cartes nationales, chacune découpée à sa frontière
// Chaque carte : [contour, adresse, zoom le plus fin, calcul, cartes de secours, zoom le plus large]
const assemble=async(list,c,signal,Z=256)=>{let T=list.filter(v=>c.z>=(v[5]||0)).map(v=>({v,rs:SHAPES[v[0]]})).map(o=>({...o,how:o.rs?cover(o.rs,c):'full'})).filter(o=>o.how!=='none');
 T=T.filter((o,i)=>!T.slice(i+1).some(q=>q.how==='full')); // inutile de demander ce qu'une carte entière recouvre
 const image=async(url,max,secours=[])=>{for(const s of[{url,max},...secours]){const u=up(c,s.max);try{return[await fetchTile(s.url(u[0]),signal),u]}catch(e){if(signal?.aborted)throw e;if(s===secours.at(-1)||!secours.length)throw e}}};
 if(T.length===1&&T[0].how==='full'&&c.z<=T[0].v[2]&&Z===256){const[,url,max,paint,secours]=T[0].v;try{if(paint)return await paint(c,signal);const[im,u]=await image(url,max,secours);if(u[1]===256)return im;const t=cvs(256);ctx(t).drawImage(im,u[2]*im.width*u[1]/256,u[3]*im.width*u[1]/256,im.width*u[1]/256,im.width*u[1]/256,0,0,256,256);im.close?.();return t}catch(e){if(signal?.aborted)throw e;const t=cvs(256);ctx(t);t.miss=true;return t}}
 const t=cvs(Z),g=ctx(t);g.scale(Z/256,Z/256);
 await Promise.all(T.map(async({v:[,url,max,paint,secours],rs,how})=>{let[q,,i,j]=up(c,max),im;
  try{if(paint)im=await paint(q,signal);else[im,[q,,i,j]]=await image(url,max,secours)}catch(e){if(signal?.aborted)throw e;t.miss=true;return}
  return()=>{g.save();if(how==='edge')clip(g,rs,c);const f=im.width*2**(q.z-c.z);g.drawImage(im,i*f,j*f,f,f,0,0,256,256);g.restore();im.close?.()}})).then(D=>D.forEach(d=>d?.())); // dessinées dans l'ordre de la liste, quel que soit l'ordre d'arrivée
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
// ---------- Satellite d'hiver : la vraie image Sentinel-2, sans photo d'été ni neige calculée ----------
// Les ombres sont éclaircies d'une même courbe partout, rien d'autre n'est modifié. L'ancien mélange avec la photo aérienne, trop gris, a été écarté par Thibault le 25 décembre 2026.
const doux=(a,b,x)=>{const t=x<=a?0:x>=b?1:(x-a)/(b-a);return t*t*(3-2*t)};
const flou=(A,Z,r)=>{if(r<1)return A;const O=new Float32Array(Z*Z),T=new Float32Array(Z*Z),q=1/(2*r+1),M=Z-1;for(let y=0;y<Z;y++){const o=y*Z;let s=A[o]*r;for(let x=0;x<=r;x++)s+=A[o+(x<M?x:M)];for(let x=0;x<Z;x++){T[o+x]=s*q;const i=x+r+1,j=x-r;s+=A[o+(i<M?i:M)]-A[o+(j>0?j:0)]}}
 for(let x=0;x<Z;x++){let s=T[x]*r;for(let y=0;y<=r;y++)s+=T[(y<M?y:M)*Z+x];for(let y=0;y<Z;y++){O[y*Z+x]=s*q;const i=y+r+1,j=y-r;s+=T[(i<M?i:M)*Z+x]-T[(j>0?j:0)*Z+x]}}return O};
const garde=(m,n)=>{while(m.size>n)m.delete(m.keys().next().value)};
// Relief échantillonné sur la tuile c et ses abords : N pixels de côté, m pixels de marge
const nappe=async(get,zt,c,N,m)=>{const k=256*2**(zt-c.z),W=N+2*m,at=(o,i)=>(o+(i-m+.5)/N)*k-.5,x0=Math.floor(at(c.x,0))>>8,x1=Math.floor(at(c.x,W-1)+1)>>8,y0=Math.floor(at(c.y,0))>>8,y1=Math.floor(at(c.y,W-1)+1)>>8,nx=x1-x0+1,T=await Promise.all(Array.from({length:nx*(y1-y0+1)},(_,i)=>get(zt,x0+i%nx,y0+(i/nx|0)))),O=new Float32Array(W*W);
 const h=(X,Y)=>T[((Y>>8)-y0)*nx+(X>>8)-x0][(Y&255)*256+(X&255)];
 for(let y=0;y<W;y++){const V=at(c.y,y),Y=Math.floor(V),q=V-Y;for(let x=0;x<W;x++){const U=at(c.x,x),X=Math.floor(U),p=U-X;O[y*W+x]=(h(X,Y)*(1-p)+h(X+1,Y)*p)*(1-q)+(h(X,Y+1)*(1-p)+h(X+1,Y+1)*p)*q}}return O};
const SOL=[...PHOTO,EOX]; // en Italie, faute de photo aérienne libre : mosaïque Sentinel-2 d'été
const MANT=new Map();
const borne=(x,a,b)=>x<a?a:x>b?b:x;
// Nuages au-dessus du secteur (carré d'environ 14 km), et non sur toute l'image de 110 km : tout le secteur garde ainsi la même date dès qu'une image y est dégagée
// Classes 8 et 9 : nuages ; 10 : voile mince
const CIEL=new Map(),SCL=u=>u.replace(/B03(\.\w+)$/,'SCL$1');
const ciel=(s,q)=>{garde(CIEL,400);return once(CIEL,s.id+'/'+q.x+'/'+q.y,async()=>{const n=2**q.z,L=await tif(SCL(s.g));let lv=0;while(lv<L.length-1&&109800/L[lv+1].w<=330)lv++;const{w,t}=L[lv],ch=Math.ceil(w/t);let nu=0,vu=0;
 for(let j=0;j<24;j++)for(let i=0;i<24;i++){const[x,y]=utm(s.zone,lngOf((q.x+(i+.5)/24)/n),latOf((q.y+(j+.5)/24)/n)),a=Math.floor((x-s.x)/109800*w),b=Math.floor((s.y-y)/109800*w);if(a<0||b<0||a>=w||b>=w)continue;const v=(await block(SCL(s.g),lv,(b/t|0)*ch+(a/t|0)))[(b%t)*t+a%t];if(!v)continue;vu++;if(v>7&&v<11)nu++}
 return vu<30?null:100*nu/vu})};
const trier=async(A,c,fresh)=>{A.sort((a,b)=>rank(a,fresh)-rank(b,fresh));if(!fresh||c.z<11)return A;const[q]=up(c,11),n=2**q.z,lo=lngOf((q.x+.5)/n),la=latOf((q.y+.5)/n);
 // Seules comptent les images qui couvrent le milieu du secteur ; les voisines ne servent qu'à boucher les trous
 const ici=A.filter(s=>{const[x,y]=utm(s.zone,lo,la);return x>s.x&&x<s.x+109800&&y<s.y&&y>s.y-109800}).slice(0,6),N=await Promise.all(ici.map(s=>ciel(s,q).catch(()=>null)));
 const R=ici.map((s,i)=>({s,r:N[i]===null?1e3+i:N[i]*10+(Date.now()-Date.parse(s.day))/864e5*1.5+s.vide*.02})).sort((a,b)=>a.r-b.r).map(o=>o.s);return[...R,...A.filter(s=>!R.includes(s))]};
// Image d'une tuile (zoom 14 au plus, « cote » pixels de côté) et de ses abords : clarté naturelle, de 0 à 1, dans les trois couleurs
const manteau=async(c,fresh,cote)=>{const n=2**c.z,res=wide(c.z,c.y)*256/cote,m=4,S=cote+2*m,N=S*S,F=new Uint8Array(N),R=[0,1,2].map(()=>new Float32Array(N)),at=(x,y)=>[lngOf((c.x+x)/n),latOf((c.y+y)/n)],e=m/cote,all=new Map();let miss=false,day='',sol=null;
 for(const l of await Promise.all((c.z>10?[[.5,.5],[-e,-e],[1+e,-e],[-e,1+e],[1+e,1+e]]:[0,.5,1].flatMap(a=>[0,.5,1].map(b=>[a,b]))).map(q=>scenes(...at(...q),fresh))))for(const s of l)if(!ABIME.has(s.id))all.set(s.id,s);
 const G=8,st=S/G,late=new Uint8Array(N);let hole=N,tries=0;
 for(const s of await trier([...all.values()],c,fresh)){if(hole<(tries?N*.012:1)||tries>(fresh?3:9))break;
  const P=[];let lx=9,ly=9,hx=-9,hy=-9;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const[x,y]=utm(s.zone,...at((i*st-m)/cote,(j*st-m)/cote)),a=(x-s.x)/109800,b=(s.y-y)/109800;P.push(a,b);if(a<lx)lx=a;if(a>hx)hx=a;if(b<ly)ly=b;if(b>hy)hy=b}
  if(hx<0||hy<0||lx>=1||ly>=1)continue;const pos=(x,y,o)=>{const u=x/st,v=y/st,i=u|0,j=v|0,p=u-i,q=v-j,z=(j*(G+1)+i)*2+o,w=z+(G+1)*2;return(P[z]*(1-p)+P[z+2]*p)*(1-q)+(P[w]*(1-p)+P[w+2]*p)*q};
  if(tries){let use=false;for(let y=4;y<S&&!use;y+=8)for(let x=4;x<S;x+=8){if(F[y*S+x])continue;const a=pos(x,y,0),b=pos(x,y,1);if(a>=0&&b>=0&&a<1&&b<1){use=true;break}}if(!use)continue}
  tries++;const T=[],bande=b=>s.g.replace(/B03(\.\w+)$/,b+'$1');
  // Les trois couleurs au plus fin (10 m), et le classement qui repère les nuages
  try{await Promise.all([[s.g,10],[bande('B04'),10],[bande('B02'),10],[bande('SCL'),20]].map(async([u,min],rang)=>{const L=await tif(u);let lv=0;while(lv<L.length-1&&109800/L[lv+1].w<=Math.max(min,res*1.3)+.5)lv++;const q=L[lv],W=q.w-1,ch=Math.ceil(q.w/q.t),A={},J=[],cl=v=>v<0?0:v>W?W:v;
   for(let b=cl(ly*q.w-1)/q.t|0;b<=(cl(hy*q.w+1)/q.t|0);b++)for(let a=cl(lx*q.w-1)/q.t|0;a<=(cl(hx*q.w+1)/q.t|0);a++){const i=b*ch+a;J.push(block(u,lv,i).then(d=>{A[i]=d}))}await Promise.all(J);T[rang]={w:q.w,W,ch,t:q.t,A}}))}catch(e){if(e.message==='tiff')ABIME.add(s.id);else miss=true;continue}
  const get=({w,W,ch,t,A},u,v)=>{let x=u*w-.5,y=v*w-.5;x=x<0?0:x>W?W:x;y=y<0?0:y>W?W:y;const a=x|0,b=y|0,p=x-a,r=y-b,a1=a<W?a+1:a,b1=b<W?b+1:b,i=(b/t|0)*ch,i1=(b1/t|0)*ch,j=a/t|0,j1=a1/t|0,k=(b%t)*t,k1=(b1%t)*t;return(A[i+j][k+a%t]*(1-p)+A[i+j1][k+a1%t]*p)*(1-r)+(A[i1+j][k1+a%t]*(1-p)+A[i1+j1][k1+a1%t]*p)*r};
  // Classement fourni avec l'image : 8 et 9 sont des nuages. On prend alors une image plus ancienne, où l'endroit est dégagé. Il se trompe sur des points isolés en bordure de neige : il faut un vrai groupe
  const nuage=({w,W,ch,t,A},u,v)=>{const X=u*w|0,Y=v*w|0;let q=0;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const x=borne(X+i*2,0,W),y=borne(Y+j*2,0,W),n=A[(y/t|0)*ch+(x/t|0)]?.[(y%t)*t+x%t];if(n===8||n===9)q++}return q>5};
  let pris=0;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x;if(F[k])continue;const a=pos(x+.5,y+.5,0),b=pos(x+.5,y+.5,1);if(a<0||b<0||a>=1||b>=1)continue;const g=get(T[0],a,b);if(!g)continue;const voile=nuage(T[3],a,b);
   if(voile&&late[k])continue;R[0][k]=get(T[1],a,b)*.975e-4;R[1][k]=g*1e-4;R[2][k]=get(T[2],a,b)*1.05e-4; // neige au soleil blanche, sans jaune
   if(voile){late[k]=1;continue}F[k]=1;late[k]=0;hole--;pris++}
  if(!day&&pris>N*.45){day=s.day;sol=[s.az||158,s.el||30]}}
 if(hole===N&&!late.some(v=>v))throw new Error('image');
 // Endroits sans aucune image : signalés, puis remplis par la mosaïque sans nuages
 const nul=new Uint8Array(N);let trou=false;for(let k=0;k<N;k++)if(!F[k]&&!late[k]){nul[k]=1;trou=true}
 // Même courbe pour tous les points, donc sans raccord : ombres éclaircies, un peu moins bleues, neige jamais brûlée
 for(let k=0;k<N;k++){const y=(R[0][k]+R[1][k]+R[2][k])/3,l=borne(y/1.25,1e-4,1),q=l**.55+.14*Math.exp(-12*l),v=(1-.58*(1-doux(.2,.55,l)))*(.4+.6*doux(0,.03,l));for(let z=0;z<3;z++)R[z][k]=borne(q*(1+(R[z][k]/Math.max(y,1e-4)-1)*v),0,1)}
 return{R,nul:trou?nul:null,S,m,day,miss,sol}};
// De près, un point du satellite fait 10 m. Le dessin plus fin vient du relief mesuré au laser par l'IGN (LiDAR HD) : arêtes, couloirs, ravins, éclairés par le soleil du jour de l'image.
// Seul ce que le satellite ne peut pas voir est ajouté : l'ombrage est divisé par sa moyenne sur une dizaine de mètres. C'est la forme du sol, sans la neige : rien n'est inventé, mais rien ne dit si un couloir est rempli.
const LASER='IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93';
const dessin=async(c,n,sol)=>{const zt=Math.min(17,c.z+Math.log2(n)),N=256*n,res=wide(c.z,c.y)/n,r=Math.max(1,Math.round(6/res)),m=2*r+2,S=N+2*m,H=await nappe((z,x,y)=>bil(LASER,{z,x,y}),zt,c,N,m);
 const A=(sol?.[0]??158)*Math.PI/180,E=(sol?.[1]??30)*Math.PI/180,sx=Math.cos(E)*Math.sin(A),sy=-Math.cos(E)*Math.cos(A),sz=Math.sin(E),w=1/(2*res),B=new Float32Array(S*S),O=new Float32Array(S*S).fill(1),P=new Float32Array(S*S),Q=new Float32Array(S*S),bon=h=>h>1&&h<4900;
 for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x,a=H[x?k-1:k],b=H[x<S-1?k+1:k],d=H[y?k-S:k],e=H[y<S-1?k+S:k];if(!(bon(a)&&bon(b)&&bon(d)&&bon(e))){B[k]=.6;O[k]=0;continue}
  const p=(b-a)*w,q=(e-d)*w,l=1/Math.sqrt(1+p*p+q*q);P[k]=p;Q[k]=q;B[k]=.12+.4*l+.6*Math.max(0,(sz-p*sx-q*sy)*l)} // ciel, puis soleil
 const M=flou(flou(B,S,r),S,r),V=flou(flou(O,S,r),S,r);for(let k=0;k<S*S;k++)O[k]=V[k]>.999?borne(B[k]/M[k],.45,1.7):1;const p=flou(flou(P,S,r),S,r),q=flou(flou(Q,S,r),S,r),D=p.map((v,k)=>Math.hypot(v,q[k]));return{O,S,m,D}}; // D : pente générale, sans les creux
// Photos d'été sur toute la tuile, au même nombre de pixels que la neige
const ete=async(c,n,signal)=>{const Z=256*n,d=Math.log2(n),[t,g]=sheet256(Z);t.day='';await Promise.all(Array.from({length:n*n},(_,k)=>{const i=k%n,j=k/n|0;return assemble([...SOL,['es',EOX[1],14]],{z:c.z+d,x:c.x*n+i,y:c.y*n+j},signal).then(p=>{g.drawImage(p,i*256,j*256);if(p.miss)t.miss=true;p.close?.()})}));return t};
const neige=async(c,o,signal)=>{if(c.z<9)return fetchTile(EOX[1](c),signal);
 const k=2**c.z,x0=c.x/k,x1=(c.x+1)/k,y0=c.y/k,y1=(c.y+1)/k;if(x1<=AX0||x0>=AX1||y1<=AY0||y0>=AY1)return ete(c,o.n,signal);
 if(x0>=AX0&&x1<=AX1&&y0>=AY0&&y1<=AY1)return neigeAlpes(c,o,signal);
 // Tuile à cheval sur la limite : neige du côté des Alpes, photo d'été de l'autre
 const[e,s]=await Promise.all([ete(c,o.n,signal),neigeAlpes(c,o,signal)]),g=e.getContext('2d'),Z=e.width,X=v=>(v-x0)*k*Z,Y=v=>(v-y0)*k*Z;g.save();g.beginPath();g.rect(X(AX0),Y(AY0),X(AX1)-X(AX0),Y(AY1)-Y(AY0));g.clip();g.drawImage(s,0,0,Z,Z);g.restore();e.day=s.day;e.miss=!!e.miss||!!s.miss;return e};
const neigeAlpes=async(c,o,signal)=>{const old=()=>assemble([...PHOTO,EOX],c,signal).then(t=>{t.miss=true;return t});
 const Z=256*o.n,b=c.z<14?Z:256,[q,f,i0,j0]=up(c,14),fs=f*b/256/Z,ox=4+i0*f*b/256-.5,oy=4+j0*f*b/256-.5;garde(MANT,14);let M;
 try{M=await once(MANT,[!!o.fresh,b,q.z,q.x,q.y].join('/'),()=>manteau(q,o.fresh,b))}catch{if(signal?.aborted)throw new Error('annulé');return old()}
 if(signal?.aborted)throw new Error('annulé');
 const[t,g]=sheet256(Z),I=g.createImageData(Z,Z),D=I.data,S=M.S;t.day=M.day;t.miss=M.miss;let vide=false,L=null;
 if(c.z>=14&&cover(SHAPES.fr,c)!=='none')try{L=await dessin(c,o.n,M.sol)}catch{t.miss=true}if(signal?.aborted)throw new Error('annulé');
 // Agrandie sans marches d'escalier : quatre points voisins dans chaque sens
 const poids=v=>{const i=Math.floor(v),p=v-i;return[i,((2-p)*p-1)*p/2,((3*p-5)*p*p+2)/2,((4-3*p)*p+1)*p/2,(p-1)*p*p/2]},Px=Array.from({length:Z},(_,x)=>poids(ox+(x+.5)*fs));
 for(let y=0;y<Z;y++){const[Y,...h]=poids(oy+(y+.5)*fs);for(let x=0;x<Z;x++){const[X,...w]=Px[x],i=(y*Z+x)*4;if(M.nul&&M.nul[Y*S+X]){vide=true;continue}
  let e=L?L.O[(y+L.m)*L.S+x+L.m]:1;if(e!==1){const u=M.R[1][Y*S+X],p=doux(.45,.75,L.D[(y+L.m)*L.S+x+L.m]);e=1+(e-1)*(1-(1-p)*doux(.42,.58,u))} // neige peu pentue, glaciers : le laser, relevé en été, y dessinerait des crevasses absentes de l'image
  for(let z=0;z<3;z++){const A=M.R[z];let v=0;for(let r=0;r<4;r++){const k=(Y+r-1)*S+X;v+=h[r]*(w[0]*A[k-1]+w[1]*A[k]+w[2]*A[k+1]+w[3]*A[k+2])}D[i+z]=255*(e<1?v*e:v+(1-v)*(1-1/e)*.8)}D[i+3]=255}}
 g.putImageData(I,0,0);
 if(vide)try{const[Q,F,i,j]=up(c,14);g.globalCompositeOperation='destination-over';g.drawImage(await fetchTile(EOX[1](Q)),i*F,j*F,F,F,0,0,Z,Z);g.globalCompositeOperation='source-over'}catch{t.miss=true}
 return t};

// ---------- Altitudes de la vue 3D : LiDAR HD de l'IGN en France à partir du zoom 14, complété ailleurs par Terrain Tiles ----------
// Une seule demande à l'IGN sert quatre tuiles voisines
const BIL=new Map();
const bil=async(l,c)=>{const q={z:c.z-1,x:c.x>>1,y:c.y>>1};garde(BIL,24);const F=await once(BIL,[l,q.z,q.x,q.y].join('/'),async()=>{const w=40075016.7/2**q.z,m=20037508.343,r=await fetch(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=normal&FORMAT=image/x-bil;bits=32&CRS=EPSG:3857&BBOX=${[q.x*w-m,m-(q.y+1)*w,(q.x+1)*w-m,m-q.y*w]}&WIDTH=512&HEIGHT=512`);if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(b.byteLength!==1048576)throw new Error('bil');return new Float32Array(b)});
 const O=new Float32Array(65536),o=(c.y&1)*256*512+(c.x&1)*256;for(let y=0;y<256;y++)O.set(F.subarray(o+y*512,o+y*512+256),y*256);return O};
const relief3=async(c,signal)=>{const[q,f,i,j]=up(c,14),H=zoomed(await terra(q,signal),f,i,j),how=c.z<14?'none':cover(SHAPES.fr,c),bon=new Uint8Array(65536);let miss=false,n=65536;
 // Le relief de secours est en marches d'escalier de près : pris au zoom 14, puis adouci, et seulement là où le laser manque
 if(how!=='none')for(const l of[LASER,'ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES'])try{const F=l===LASER?await bil(l,c):zoomed(await bil(l,q),f,i,j);if(signal?.aborted)throw new DOMException('','AbortError');for(let k=0;k<65536;k++)if(!bon[k]&&F[k]>1&&F[k]<4900&&Math.abs(F[k]-H[k])<600){H[k]=F[k];bon[k]=1;n--}if(n<2e3||how==='edge')break}catch(e){if(signal?.aborted)throw e;miss=true}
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

// ---------- Reconnaître les sommets : ce que le relief laisse voir depuis un point ----------
// Plus c'est loin, plus la grille est grosse : [zoom du relief, jusqu'à tant de mètres]
const ANNEAUX=[[12,5e3],[11,15e3],[10,3e4],[9,55e3],[8,12e4]],TERRE=6371008,COURBE=.87/(2*TERRE); // la réfraction de l'air rattrape environ 13 % de la courbure
const SOLS=new Map();
// Gardé sur l'appareil : un horizon déjà vu s'ouvre sans réseau
const solDe=(z,x,y)=>{garde(SOLS,70);return once(SOLS,[z,x,y].join('/'),async()=>{const u=`https://tuiles.invalid/relief/${z}/${x}/${y}`;let box=null,b=null;try{box=await caches.open(TUILES);b=await(await box.match(u))?.blob()}catch{}
 if(!b){b=await aller(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,AbortSignal.timeout(20000));box?.put(u,new Response(b)).catch(()=>{})}
 const im=await createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),[,g]=sheet256();g.drawImage(im,0,0);im.close();const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let i=0;i<65536;i++){const h=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;H[i]=h>-500&&h<4900?h:0}return H})};
// Le relief autour d'un point, puis de quoi suivre un rayon : altitude à d mètres dans une direction
const autour=async q=>{const[X,Y]=norm([q[1],q[0]]),large=40075016.7*Math.cos(q[0]*Math.PI/180),T=[];let manque=0,total=0,avant=0;
 await Promise.all(ANNEAUX.map(([z,r],i)=>{const n=2**z,k=n/large,a=r*k*1.03,x=X*n,y=Y*n,M=T[i]=new Map(),J=[],dedans=avant*k*.97;avant=r;
  for(let u=Math.floor(x-a);u<=Math.floor(x+a);u++)for(let v=Math.floor(y-a);v<=Math.floor(y+a);v++){const px=Math.max(u-x,0,x-u-1),py=Math.max(v-y,0,y-v-1),lx=Math.max(x-u,u+1-x),ly=Math.max(y-v,v+1-y);if(Math.hypot(px,py)>a||Math.hypot(lx,ly)<dedans)continue;total++;J.push(solDe(z,u,v).then(H=>M.set(u*n+v,H),()=>{manque++}))}return Promise.all(J)}));
 const s0=Math.sin(q[0]*Math.PI/180),c0=Math.cos(q[0]*Math.PI/180);
 const lit=(i,x,y)=>{for(;i<ANNEAUX.length;i++){const n=2**ANNEAUX[i][0],a=x*n,b=y*n,u=Math.floor(a),v=Math.floor(b),H=T[i].get(u*n+v);if(!H)continue;const p=Math.max(0,Math.min(254.99,(a-u)*256-.5)),r=Math.max(0,Math.min(254.99,(b-v)*256-.5)),e=p|0,f=r|0,o=f*256+e,P=p-e,R=r-f;return(H[o]*(1-P)+H[o+1]*P)*(1-R)+(H[o+256]*(1-P)+H[o+257]*P)*R}return NaN};
 const vers=(sa,ca,d)=>{const t=d/TERRE,sd=Math.sin(t),cd=Math.cos(t),s=s0*cd+c0*sd*ca,l=Math.atan2(sa*sd*c0,cd-s0*s);let i=0;while(i<ANNEAUX.length-1&&d>ANNEAUX[i][1])i++;return lit(i,X+l/(2*Math.PI),.5-Math.log((1+s)/(1-s))/(4*Math.PI))};
 return{lit,vers,manque,total,sol:lit(0,X,Y)}};
const PAS=(()=>{const L=[];for(let d=60;d<12e4;d+=Math.max(25,d*.012))L.push(d);return L})();
// Tout le tour d'horizon. « plans » : hauteur apparente du relief par tranche de distance, pour le dessiner. « cretes » : là où le relief en cache un autre [hauteur, distance], de la plus proche au ciel
const horizon=async({q,N=2880,B=12,K=8})=>{const A=await autour(q);if(!Number.isFinite(A.sol))throw new Error('relief');const oeil=A.sol+2,plans=new Float32Array(N*B).fill(-2),cretes=new Float32Array(N*K*2),bande=PAS.map(d=>Math.max(0,Math.min(B-1,Math.floor(Math.log(d/300)/Math.log(400)*B))));
 for(let a=0;a<N;a++){const t=a/N*2*Math.PI,sa=Math.sin(t),ca=Math.cos(t),C=[];let m=-9,me=0,md=0;
  for(let j=0;j<PAS.length;j++){const d=PAS[j],h=A.vers(sa,ca,d);if(h!==h)continue;const e=Math.atan((h-oeil)/d-d*COURBE),k=a*B+bande[j];if(e>plans[k])plans[k]=e;if(e>m){if(md&&d>md*1.05+60)C.push([me,md]);m=me=e;md=d}}
  if(md)C.push([me,md]);C.slice(-K).forEach(([e,d],i)=>{cretes[(a*K+i)*2]=e;cretes[(a*K+i)*2+1]=d})}
 return{plans,cretes,N,B,K,z:Math.round(A.sol),manque:A.manque/A.total}};
// Parmi des sommets [latitude, longitude, altitude ou 0], ceux qu'aucun relief ne cache : [numéro, direction, hauteur apparente, distance]
const enVue=async({q,L})=>{const A=await autour(q),oeil=A.sol+2,R=Math.PI/180,s0=Math.sin(q[0]*R),c0=Math.cos(q[0]*R),O=[];
 L.forEach(([la,lo,z],i)=>{const s=Math.sin(la*R),c=Math.cos(la*R),l=(lo-q[1])*R,cd=s0*s+c0*c*Math.cos(l),d=Math.acos(Math.min(1,cd))*TERRE;if(d<150||d>12e4)return;const az=Math.atan2(Math.sin(l)*c,c0*s-s0*c*Math.cos(l)),sa=Math.sin(az),ca=Math.cos(az);
  // Altitude de la carte si elle s'accorde avec le relief, dont la grille rabote un peu les pointes
  let h=-9;for(const e of[-.006,0,.006])h=Math.max(h,A.vers(sa,ca,d*(1+e))||-9);if(h<-8)return;if(z&&z>h-60&&z<h+350)h=z;const e=Math.atan((h-oeil)/d-d*COURBE),fin=d-Math.max(120,d*.03);
  for(const p of PAS){if(p>=fin)break;const g=A.vers(sa,ca,p);if(Math.atan((g-oeil)/p-p*COURBE)>e+.0012)return}
  O.push([i,(az+2*Math.PI)%(2*Math.PI),e,d])});return O};
// ---------- Caler l'horizon calculé sur les crêtes que voit l'appareil photo ----------
// Le téléphone regarde vers « f », son haut est vers « h » (est, nord, ciel). Corrections : cap et hauteur (rad), puis rotation dans l'image
const pose=(f,h,cap,site,rol)=>{const t=([e,n,z])=>[e*Math.cos(cap)+n*Math.sin(cap),n*Math.cos(cap)-e*Math.sin(cap),z],c=Math.cos(site),s=Math.sin(site);f=t(f);h=t(h);const F=f.map((v,i)=>v*c+h[i]*s),U=h.map((v,i)=>v*c-f[i]*s),R=[F[1]*U[2]-F[2]*U[1],F[2]*U[0]-F[0]*U[2],F[0]*U[1]-F[1]*U[0]],C=Math.cos(rol),S=Math.sin(rol);
 return{f:F,h:U.map((v,i)=>v*C+R[i]*S),r:R.map((v,i)=>v*C-U[i]*S)}};
// Dans chaque colonne de l'image (w sur h, RVBA), les premiers bords francs en partant du ciel : [x, y1, y2, y3], -1 s'il n'y en a pas
const bords=({D,w,h})=>{const O=[],L=new Float32Array(h*3),d=new Float32Array(h);let bruit=[];const col=x=>{for(let y=0;y<h;y++)for(let k=0;k<3;k++){let v=0;for(let i=-1;i<2;i++)v+=D[(y*w+x+i)*4+k];L[y*3+k]=v/3}for(let y=0;y<h-2;y++){let m=0;for(let k=0;k<3;k++)m=Math.max(m,Math.abs(L[(y+2)*3+k]-L[y*3+k]));d[y]=m}};
 for(let x=4;x<w-4;x+=9){col(x);for(let y=2;y<h*.12;y+=3)bruit.push(d[y])}bruit.sort((a,b)=>a-b);const seuil=Math.max(9,Math.min(24,bruit[bruit.length>>1]*5));
 for(let x=2;x<w-2;x+=Math.max(2,Math.round(w/150))){col(x);const C=[];for(let y=2;y<h-3&&C.length<3;y++)if(d[y]>seuil){let m=y;for(let j=y+1;j<=y+(h>>7)&&j<h-3;j++)if(d[j]>d[m])m=j;C.push(m+1);y=m+(h>>8)+1}if(C.length)O.push([x,C[0],C[1]??-1,C[2]??-1])}return O};
// « ciel » : hauteur de l'horizon tout autour. « large » : angle du grand côté de l'image. « connu » : cet angle est déjà mesuré. « doute » : la position de l'objectif par rapport aux capteurs n'est connue qu'à peu près. « suivi » : on est déjà calé, on cherche tout près
// « vues » : une ou plusieurs images prises en tournant, chacune avec ses bords et la position du téléphone dans un même repère. À plusieurs, l'angle de vue se mesure mieux
const caler=({vues,w,h,ciel,cap,site,rol,large,connu,doute,suivi})=>{for(const v of vues)v.B||=bords({D:v.D,w,h});const B=vues.flatMap(v=>v.B),I=vues.flatMap((v,i)=>v.B.map(()=>i)),n=B.length,N=ciel.length,R=Math.PI/180,G=Math.max(w,h)/2,tour=2*Math.PI;if(n<30)return null;
 const X=B.map(b=>b[0]+.5-w/2),Y=[1,2,3].map(k=>B.map(b=>b[k]<0?NaN:h/2-b[k]-.5)),E=new Float64Array(n),Z=new Float64Array(n),MAX=1.1*R;
 // Écart de chaque colonne, en part de demi-image (en angle, un grand angle serait toujours moins bien noté) : un bord plus bas que le premier compte un peu moins bien
 const ecarts=(c,s,r,l)=>{const P=vues.map(v=>pose(v.f,v.u,c,s,r)),F=G/Math.tan(l/2);for(let i=0;i<n;i++){const o=P[I[i]];let m=9;for(let k=0;k<3;k++){const y=Y[k][i];if(y!==y)break;const a=X[i]/F,b=y/F,e=o.f[0]+o.r[0]*a+o.h[0]*b,p=o.f[1]+o.r[1]*a+o.h[1]*b,z=o.f[2]+o.r[2]*a+o.h[2]*b;let t=Math.atan2(e,p)/tour*N;if(t<0)t+=N;const j=t|0,q=t-j,c=ciel[j%N]*(1-q)+ciel[(j+1)%N]*q,v=Math.atan2(z,Math.hypot(e,p))-c;if(Math.abs(v)+k*.12*R<Math.abs(m))m=v+(v<0?-k:k)*.12*R,Z[i]=c}E[i]=m*F/G}return E};
 const note=p=>{let t=0;const e=ecarts(...p);for(let i=0;i<n;i++)t+=Math.min(MAX,Math.abs(e[i]));return t/n+(connu?(doute?.25:1)*(.12*Math.abs(p[1]-site)+.06*Math.abs(p[2]-rol)):0)};
 const affine=(p,pas,tours)=>{let v=note(p);p=[...p];pas=[...pas];for(let t=0;t<tours;t++){let mieux=false;for(let k=0;k<4;k++){if(!pas[k])continue;for(const s of[1,-1]){const q=[...p];q[k]+=s*pas[k];if(q[3]<50*R||q[3]>115*R)continue;
    // Changer l'angle de vue déplace aussi la hauteur : les deux bougent ensemble
    if(k===3){const e=ecarts(...q).slice().sort(),m=e[n>>1]*Math.tan(q[3]/2);if(Math.abs(m)<4*R)q[1]-=m}const x=note(q);if(x<v){v=x;p=q;mieux=true;break}}}if(!mieux)pas=pas.map(x=>x/2)}return[v,p]};
 let best=null,autre=9;
 if(suivi)best=affine([cap,site,rol,large],[.8*R,.4*R,.4*R,connu?0:.5*R],16);
 else{const L=connu?[large]:[60,66,72,78,85,92,99,106].map(a=>a*R),C=[];
  for(const l of L)for(let a=-30;a<=30;a+=.75){let s=site,m;for(let t=0;t<3;t++){const e=ecarts(cap+a*R,s,rol,l).slice().sort();m=e[n>>1]*Math.tan(l/2);s-=Math.max(-6*R,Math.min(6*R,m))}if(Math.abs(s-site)>(connu&&!doute?4:12)*R)continue;C.push([note([cap+a*R,s,rol,l]),[cap+a*R,s,rol,l]])}
  C.sort((a,b)=>a[0]-b[0]);const vus=[];for(const c of C){if(vus.length>=16)break;if(vus.filter(v=>Math.abs(v[1][0]-c[1][0])<2.5*R).length>=3||vus.some(v=>Math.abs(v[1][0]-c[1][0])<1.6*R&&Math.abs(v[1][3]-c[1][3])<4*R))continue;vus.push(c)}
  const fins=vus.map(c=>affine(c[1],[.5*R,.5*R,.8*R,connu?0:2.5*R],22)).sort((a,b)=>a[0]-b[0]);if(!fins.length)return null;best=fins[0];for(const b of fins)if(Math.abs(b[1][0]-best[1][0])>2.5*R)autre=Math.min(autre,b[0])}
 const[v,p]=best,e=ecarts(...p),bon=[];let g=0,dr=0;for(let i=0;i<n;i++)if(Math.abs(e[i])<.35*R){bon.push(i);X[i]<0?g++:dr++}
 // Un horizon plat s'ajuste partout : il faut du relief pour s'y fier
 const mo=t=>t.reduce((a,b)=>a+b,0)/(t.length||1);let reste=0;vues.forEach((_,k)=>{const b=bon.filter(i=>I[i]===k),mx=mo(b.map(i=>X[i])),my=mo(b.map(i=>Z[i]));let sxx=0,sxy=0,syy=0;for(const i of b){sxx+=(X[i]-mx)**2;sxy+=(X[i]-mx)*(Z[i]-my);syy+=(Z[i]-my)**2}reste+=Math.max(0,syy-sxy*sxy/(sxx||1))});const relief=Math.sqrt(reste/(bon.length||1))/R;
 return{cap:p[0],site:p[1],rol:p[2],large:p[3],note:v/R,part:bon.length/n,gauche:g/(n/2),droite:dr/(n/2),relief,net:autre===9?1:autre/v,B:vues[vues.length-1].B}};
// Angle de vue de l'appareil photo, sans connaître le paysage : entre deux images prises en tournant, le décor doit glisser d'autant que le téléphone a tourné
// « gris » : image réduite (w sur h) dont il ne reste que les détails. Rend l'angle du grand côté, la ressemblance des deux images à cet angle, et ce qu'elle vaut à un angle voisin
const gris=({D,w,h,k})=>{const W=Math.floor(w/k),H=Math.floor(h/k),L=new Float32Array(W*H),G=new Float32Array(W*H),r=4;for(let y=0;y<H;y++)for(let x=0;x<W;x++){let t=0;for(let b=0;b<k;b++)for(let a=0;a<k;a++){const o=((y*k+b)*w+x*k+a)*4;t+=D[o]+D[o+1]+D[o+2]}L[y*W+x]=t/(3*k*k)}
 const S=new Float64Array((W+1)*(H+1));for(let y=0;y<H;y++){let t=0;for(let x=0;x<W;x++){t+=L[y*W+x];S[(y+1)*(W+1)+x+1]=S[y*(W+1)+x+1]+t}}
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const a=Math.max(0,x-r),b=Math.min(W,x+r+1),c=Math.max(0,y-r),d=Math.min(H,y+r+1);G[y*W+x]=L[y*W+x]-(S[d*(W+1)+b]-S[c*(W+1)+b]-S[d*(W+1)+a]+S[c*(W+1)+a])/((b-a)*(d-c))}return{G,w:W,h:H}};
const angle=({a,b})=>{const{w,h,G}=a,Q=b.G,R=Math.PI/180,g=Math.max(w,h)/2,pts=[],V=[];for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2)V.push([Math.abs(G[y*w+x]),x,y]);V.sort((p,q)=>q[0]-p[0]);for(const v of V.slice(0,1800))if(v[0]>3)pts.push(v);if(pts.length<300)return null;
 const essai=(l,s,r)=>{const A=pose(a.f,a.u,0,s,r),B=pose(b.f,b.u,0,s,r),F=g/Math.tan(l/2),d=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2],M=[B.r,B.h,B.f].map(p=>[d(p,A.r),d(p,A.h),d(p,A.f)]);let n=0,sa=0,sb=0,aa=0,bb=0,ab=0;
  for(const[,x,y]of pts){const X=x+.5-w/2,Y=h/2-y-.5,z=M[2][0]*X+M[2][1]*Y+M[2][2]*F;if(z<=0)continue;const u=F*(M[0][0]*X+M[0][1]*Y+M[0][2]*F)/z+w/2-.5,v=h/2-.5-F*(M[1][0]*X+M[1][1]*Y+M[1][2]*F)/z;if(u<0||v<0||u>=w-1||v>=h-1)continue;
   const i=u|0,j=v|0,p=u-i,q=v-j,o=j*w+i,c=(Q[o]*(1-p)+Q[o+1]*p)*(1-q)+(Q[o+w]*(1-p)+Q[o+w+1]*p)*q,e=G[y*w+x];n++;sa+=e;sb+=c;aa+=e*e;bb+=c*c;ab+=e*c}
  if(n<150)return -1;return(ab-sa*sb/n)/Math.sqrt((aa-sa*sa/n)*(bb-sb*sb/n)||1)};
 const C=[];for(let l=52;l<=114;l++){let m=[-1];for(let s=-8;s<=8;s+=2){const v=essai(l*R,s*R,0);if(v>m[0])m=[v,l*R,s*R,0]}C.push(m)}let best=C.reduce((p,q)=>q[0]>p[0]?q:p);if(best[0]<=0)return null;
 let pas=[.5*R,1*R,1*R];for(let t=0;t<14;t++){let mieux=false;for(let k=0;k<3;k++)for(const s of[1,-1]){const q=best.slice(1);q[k]+=s*pas[k];const v=essai(...q);if(v>best[0]){best=[v,...q];mieux=true;break}}if(!mieux)pas=pas.map(x=>x/2)}
 let autre=0;for(const c of C)if(Math.abs(c[1]-best[1])>7*R)autre=Math.max(autre,c[0]);return{large:best[1],site:best[2],rol:best[3],net:best[0],autre}};
const TRAVAUX={hors,horizon,enVue,caler:async o=>caler(o),angle:async o=>angle(o)};

// Une tuile calculée est gardée sur l'appareil : la deuxième fois, elle s'affiche tout de suite et sans réseau
const HAUT=new Map(),haut=(z,x,y)=>{garde(HAUT,30);return once(HAUT,z+'/'+x+'/'+y,()=>terra({z,x,y}))};
// ---------- Pentes raides calculées, là où aucune carte officielle n'est libre ----------
// Relief libre à 30 m environ, lu au plus au zoom 13 : plus fin, il n'apprend rien de plus. Comparé à la carte de l'IGN dans les Alpes, il voit à peu près trois pentes de plus de 30° sur quatre
const RAIDES=[[45,'#cb87ba'],[40,'#f80000'],[35,'#f86f21'],[30,'#f1e70b']].map(([a,h])=>[a,...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))]); // couleurs de la carte des pentes de l'IGN
const pente=async c=>{const zt=Math.max(12,Math.min(13,c.z)),k=2**Math.max(0,zt-c.z),N=256*k,m=2**Math.min(4,Math.max(0,c.z-zt)),H=await nappe(haut,zt,c,N,m),W=N+2*m,pas=2*m*wide(c.z,c.y)/k,S=RAIDES.map(([a,...q])=>[Math.tan(a*Math.PI/180)**2,...q]);
 let[t,g]=sheet256(N);const I=g.createImageData(N,N),D=I.data;
 for(let y=0,o=0;y<N;y++)for(let x=0;x<N;x++,o+=4){const i=(y+m)*W+x+m,dx=(H[i+m]-H[i-m])/pas,dy=(H[i+m*W]-H[i-m*W])/pas,p=dx*dx+dy*dy;for(const[s,r,v,b]of S)if(p>=s){D[o]=r;D[o+1]=v;D[o+2]=b;D[o+3]=255;break}}
 g.putImageData(I,0,0);if(k>1){const[u,h]=sheet256();h.drawImage(t,0,0,256,256);t=u}return t};
const TUILES='grossecarte-tuiles-12',MAXT=1500;
const tuile=async(kind,c,o,signal)=>{const dem=kind==='dem'||kind==='pente',u='https://tuiles.invalid/'+[kind,dem?'':o.fresh?new Date().toISOString().slice(0,10):'hiver',dem?'':o.n+(o.d3?'r':''),c.z,c.x,c.y].join('/'),raw=dem?{colorSpaceConversion:'none',premultiplyAlpha:'none'}:{};let box=null;
 try{box=await caches.open(TUILES);const r=await box.match(u);if(r)return{bmp:await createImageBitmap(await r.blob(),raw),day:r.headers.get('x-day')||''}}catch{}
 const t=kind==='pente'?await pente(c):dem?await relief3(c,signal):await neige(c,o,signal);if(!t.getContext)return{bmp:t,day:''};const bmp=await createImageBitmap(t,raw),day=t.day||'';
 if(box&&!t.miss)(async()=>{const type=dem?'image/png':'image/webp',b=t.convertToBlob?await t.convertToBlob({type,quality:.86}):await new Promise(ok=>t.toBlob(ok,type,.86));await box.put(u,new Response(b,{headers:{'content-type':b.type,'x-day':day}}))})().catch(()=>{});
 return{bmp,day}};
const menage=async()=>{const b=await caches.open(TUILES),k=await b.keys();if(k.length>MAXT)for(const q of k.slice(0,k.length-MAXT*.75))await b.delete(q);const d=new Date().toISOString().slice(0,10);for(const q of k){const p=new URL(q.url).pathname.split('/');if(p[1]==='neige'&&p[2]!=='hiver'&&p[2]!==d)await b.delete(q)}};
// En arrière-plan : l'image de loin d'abord, puis les dernières tuiles demandées, celles qui ont quitté l'écran sont abandonnées
if(EN_FOND){const wait=[],live=new Map();let on=0;
 const next=()=>{while(on<4&&wait.length){const v=wait.findLastIndex?.(w=>w.kind==='neige'&&w.c.z<12)??-1,q=wait.splice(v,1)[0];on++;const a=new AbortController();live.set(q.id,a);(TRAVAUX[q.kind]?TRAVAUX[q.kind](q.o).then(out=>({out})):tuile(q.kind,q.c,q.o,a.signal)).then(r=>a.signal.aborted?r.bmp?.close():postMessage({id:q.id,...r},r.bmp?[r.bmp]:[]),e=>{if(!a.signal.aborted)postMessage({id:q.id,err:String(e?.message||e)})}).finally(()=>{on--;live.delete(q.id);next()})}};
 onmessage=e=>{const q=e.data;if(q.stop){const i=wait.findIndex(w=>w.id===q.stop);if(i>=0)wait.splice(i,1);else live.get(q.stop)?.abort()}else if(q.kind==='menage')menage().catch(()=>{});else{wait.push(q);next()}}}
