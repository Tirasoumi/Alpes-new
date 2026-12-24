const three=false,key='',store={get:()=>''};const wmts=(layer,fmt,priv,style='normal')=>c=>`https://data.geopf.fr/${priv?'private/':''}wmts?${priv?'apikey='+encodeURIComponent(key)+'&':''}SERVICE=WMTS&VERSION=1.0.0&REQUEST=GetTile&LAYER=${layer}&STYLE=${style}&FORMAT=image/${fmt}&TILEMATRIXSET=PM&TILEMATRIX=${c.z}&TILEROW=${c.y}&TILECOL=${c.x}`;
const swiss=l=>c=>`https://wmts.geo.admin.ch/1.0.0/${l}/default/current/3857/${c.z}/${c.x}/${c.y}.jpeg`;
const fetchTile=(url,signal)=>fetch(url,{signal}).then(r=>{if(!r.ok)throw new Error(r.status);return r.blob()}).then(b=>createImageBitmap(b));
const TIF=new Map(),BLK=new Map(),SCN=new Map();let blkSize=0;
const part=async(u,a,b)=>{const r=await fetch(u,{headers:{Range:`bytes=${a}-${b}`}});if(r.status!==206)throw new Error(r.status);return r.arrayBuffer()};
const once=(m,k,f)=>{if(!m.has(k)){const p=f();m.set(k,p);p.catch(()=>m.delete(k))}return m.get(k)};
// En-tête d'un GeoTIFF optimisé : la grille pleine résolution puis ses réductions
const tif=u=>once(TIF,u,async()=>{const d=new DataView(await part(u,0,65535));if(d.getUint16(0)!==0x4949)throw new Error('tiff');const L=[];
 for(let o=d.getUint32(4,true);o&&o<65000;){const n=d.getUint16(o,true),T={};for(let i=0;i<n;i++){const p=o+2+i*12;T[d.getUint16(p,true)]=[d.getUint16(p+2,true),d.getUint32(p+4,true),p+8]}
  const all=t=>{const[y,c,p]=T[t]||[3,0,0],s=y===3?2:4,q=c*s>4?d.getUint32(p,true):p;return Array.from({length:c},(_,i)=>s===2?d.getUint16(q+i*s,true):d.getUint32(q+i*s,true))};
  L.push({w:all(256)[0],h:all(257)[0],t:all(322)[0],bits:all(258)[0],n:all(277)[0]||1,pre:all(317)[0],at:all(324),len:all(325)});o=d.getUint32(o+2+n*12,true)}
 return L});
const block=(u,l,i)=>{const k=u+l+'/'+i;if(BLK.has(k)){const v=BLK.get(k);BLK.delete(k);BLK.set(k,v);return v.p}
 const v={size:0};v.p=(async()=>{const q=(await tif(u))[l],W=q.t*q.n,N=W*q.t,a=q.at[i],A=q.bits===16?new Uint16Array(N):new Uint8Array(N);if(!q.len[i])return A;
  const s=new Blob([await part(u,a,a+q.len[i]-1)]).stream().pipeThrough(new DecompressionStream('deflate')),b=await new Response(s).arrayBuffer();A.set(q.bits===16?new Uint16Array(b,0,N):new Uint8Array(b,0,N));
  if(q.pre===2)for(let y=0;y<q.t;y++)for(let x=y*W+q.n,e=(y+1)*W;x<e;x++)A[x]+=A[x-q.n];
  v.size=A.byteLength;blkSize+=v.size;for(const[j,o]of BLK){if(blkSize<7e7)break;if(j!==k&&o.size){blkSize-=o.size;BLK.delete(j)}}return A})();
 v.p.catch(()=>BLK.delete(k));BLK.set(k,v);return v.p};
// Longitude, latitude vers la projection UTM des images (WGS84)
const utm=(zone,lo,la)=>{const r=Math.PI/180,f=la*r,l=(lo-(zone*6-183))*r,e=.00669438,p=e/(1-e),s=Math.sin(f),c=Math.cos(f),N=6378137/Math.sqrt(1-e*s*s),T=(s/c)**2,C=p*c*c,A=l*c;
 const M=6378137*((1-e/4-3*e*e/64-5*e**3/256)*f-(3*e/8+3*e*e/32+45*e**3/1024)*Math.sin(2*f)+(15*e*e/256+45*e**3/1024)*Math.sin(4*f)-35*e**3/3072*Math.sin(6*f));
 return[5e5+.9996*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*p)*A**5/120),.9996*(M+N*s/c*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*p)*A**6/720))]};
const lngOf=u=>u*360-180,latOf=w=>Math.atan(Math.sinh(Math.PI*(1-2*w)))*180/Math.PI;
// Deux séries par carreau de 0,5° : le plein hiver (mi-février à début avril des trois dernières années, soleil haut et neige basse) ou les 45 derniers jours
const STAC='https://earth-search.aws.element84.com/v1/search';let fresh=store.get('neige')==='recente',sday=null;
const spans=()=>{const n=new Date(),i=d=>d.toISOString().slice(0,19)+'Z',Y=n.getFullYear()-(n.getMonth()<3?1:0);return fresh?[[i(new Date(n-45*864e5)),i(n),75]]:[0,1,2].map(k=>[`${Y-k}-02-12T00:00:00Z`,`${Y-k}-04-08T00:00:00Z`,12])};
const scenes=(lo,la)=>{const a=Math.floor(lo*2)/2,b=Math.floor(la*2)/2;return once(SCN,[fresh,a,b].join('/'),async()=>{
 const F=await Promise.all(spans().map(async([d,e,cloud])=>{const r=await fetch(STAC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({collections:['sentinel-2-l2a'],bbox:[a,b,a+.5,b+.5],limit:150,datetime:d+'/'+e,query:{'eo:cloud_cover':{lt:cloud}},fields:{include:['id','properties.eo:cloud_cover','properties.datetime','properties.proj:epsg','properties.proj:code','assets.visual.href','assets.green.href','assets.visual.proj:transform'],exclude:['links']}})});if(!r.ok)throw new Error(r.status);return(await r.json()).features}));
 const seen=new Set();return F.flat().map(f=>{const p=f.properties,t=f.assets.visual['proj:transform'];return{id:f.id,mgrs:f.id.split('_')[1],day:p.datetime.slice(0,10),cloud:p['eo:cloud_cover'],zone:+String(p['proj:epsg']||p['proj:code']).slice(-2),x:t[2],y:t[5],rgb:f.assets.visual.href,g:f.assets.green.href}}).filter(s=>{const k=s.mgrs+s.day;return!seen.has(k)&&seen.add(k)})})};
const rank=s=>{const t=Date.parse(s.day),age=(Date.now()-t)/864e5;return sday?Math.abs(t-Date.parse(sday))/864e5+s.cloud/1e3:fresh?s.cloud+age*1.5:s.cloud+age/365*2+Math.abs(t-Date.parse(s.day.slice(0,4)+'-03-10'))/864e5*.08};
const TONE=Uint8Array.from({length:4096},(_,i)=>Math.round(30+225*(1-Math.exp(-1.9*(i*5/1e4)**.8)))); // la neige au soleil garde ses nuances
const satNeige=async c=>{const n=2**c.z,S=256,t=document.createElement('canvas');t.width=t.height=S;const g=t.getContext('2d'),I=g.createImageData(S,S),D=I.data;
 const lo=lngOf((c.x+.5)/n),la=latOf((c.y+.5)/n),corners=[[lo,la],...[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>[lngOf((c.x+a)/n),latOf((c.y+b)/n)])];
 const all=new Map();for(const l of await Promise.all(corners.map(q=>scenes(...q))))for(const s of l)all.set(s.id,s);
 const lv=Math.max(0,Math.min(4,14-c.z+(three?1:0))),G=8,st=S/G;let hole=S*S,tries=0;
 for(const s of[...all.values()].sort((a,b)=>rank(a)-rank(b))){if(!hole||tries>5)break;
  const P=[];let hit=false;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const[x,y]=utm(s.zone,lngOf((c.x+i/G)/n),latOf((c.y+j/G)/n)),a=(x-s.x)/10,b=(s.y-y)/10;P.push(a,b);if(a>=0&&b>=0&&a<10980&&b<10980)hit=true}
  if(!hit)continue;tries++;let H,K;try{[H,K]=await Promise.all([tif(s.rgb),tif(s.g)])}catch{continue}
  const h=H[lv],k=K[lv],fx=h.w/10980,X=new Float32Array(S*S).fill(-1),Y=new Float32Array(S*S),need=new Set(),nk=new Set(),ch=Math.ceil(h.w/h.t),ck=Math.ceil(k.w/k.t),W=h.w-1;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=y*S+x;if(D[o*4+3])continue;const i=x/st|0,j=y/st|0,u=x/st-i+.5/st,v=y/st-j+.5/st,q=(j*(G+1)+i)*2,w=q+(G+1)*2,m=(1-u)*(1-v),m1=u*(1-v),m2=(1-u)*v,m3=u*v;
   const a=(P[q]*m+P[q+2]*m1+P[w]*m2+P[w+2]*m3)*fx-.5,b=(P[q+1]*m+P[q+3]*m1+P[w+1]*m2+P[w+3]*m3)*fx-.5;if(a<-.5||b<-.5||a>W+.5||b>W+.5)continue;X[o]=Math.max(0,Math.min(W,a));Y[o]=Math.max(0,Math.min(W,b));
   const A0=X[o]|0,B0=Y[o]|0,A1=Math.min(W,A0+1),B1=Math.min(W,B0+1);need.add((B0/h.t|0)*ch+(A0/h.t|0)).add((B1/h.t|0)*ch+(A1/h.t|0)).add((B0/h.t|0)*ch+(A1/h.t|0)).add((B1/h.t|0)*ch+(A0/h.t|0));nk.add((B0/k.t|0)*ck+(A0/k.t|0)).add((B1/k.t|0)*ck+(A1/k.t|0)).add((B0/k.t|0)*ck+(A1/k.t|0)).add((B1/k.t|0)*ck+(A0/k.t|0))}
  if(!need.size)continue;const A={},B={};try{await Promise.all([...[...need].map(async i=>{A[i]=await block(s.rgb,lv,i)}),...[...nk].map(async i=>{B[i]=await block(s.g,lv,i)})])}catch{continue}
  // Teinte de l'image couleur, luminosité de la bande verte : la neige n'est pas brûlée. Interpolé entre les quatre pixels voisins.
  let R0=0,G0=0,L0=0,Q=0;const add=(a,b,f)=>{if(f<=0)return;const q=((b%h.t)*h.t+a%h.t)*3,T=A[(b/h.t|0)*ch+(a/h.t|0)],r=T[q],v=T[q+1],l=T[q+2];if(!r&&!v&&!l)return;const e=B[(b/k.t|0)*ck+(a/k.t|0)][(b%k.t)*k.t+a%k.t],L=TONE[Math.min(4095,e/5|0)],w=v>248?0:1;
   R0+=f*(w?L*(.35+.65*(r+12)/(v+12)):L);G0+=f*L;L0+=f*(w?L*(.35+.65*Math.min(1.5,(l+12)/(v+12))):L*1.02);Q+=f};
  for(let o=0;o<S*S;o++){if(X[o]<0)continue;const x=X[o],y=Y[o],a=x|0,b=y|0,u=x-a,v=y-b,a1=Math.min(W,a+1),b1=Math.min(W,b+1);R0=G0=L0=Q=0;add(a,b,(1-u)*(1-v));add(a1,b,u*(1-v));add(a,b1,(1-u)*v);add(a1,b1,u*v);if(Q<.01)continue;const i=o*4;
   D[i]=Math.min(255,R0/Q);D[i+1]=Math.min(255,G0/Q);D[i+2]=Math.min(255,L0/Q);D[i+3]=255;hole--;if(o===32896)t.img=s}}
 if(hole===S*S)throw new Error('image');g.putImageData(I,0,0);return t};
// Tuiles déjà calculées : au-delà du zoom 14, on agrandit celle du dessus
const SNW=new Map();const snow=c=>{const k=[sday,three,c.z,c.x,c.y].join('/');if(SNW.size>60)SNW.delete(SNW.keys().next().value);return once(SNW,k,()=>satNeige(c))};
const up=(c,max)=>{const d=Math.max(0,c.z-max);return[{z:c.z-d,x:c.x>>d,y:c.y>>d},256/2**d,c.x-(c.x>>d<<d),c.y-(c.y>>d<<d)]};
const sheet256=()=>{const t=document.createElement('canvas');t.width=t.height=256;return[t,t.getContext('2d')]};

return{snow,satNeige,up,sheet256,fetchTile,wmts,swiss,scenes,rank}