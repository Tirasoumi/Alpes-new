// ---------- Neige récente : images Sentinel-2 lues directement dans l'archive publique ----------
const TIF=new Map(),BLK=new Map(),SCN=new Map();let blkSize=0;
const part=async(u,a,b)=>{const r=await fetch(u,{headers:{Range:`bytes=${a}-${b}`}});if(r.status!==206)throw new Error(r.status);return r.arrayBuffer()};
const memo=(m,k,f)=>{if(!m.has(k)){const p=f();m.set(k,p);p.catch(()=>m.delete(k))}return m.get(k)};
// En-tête d'un GeoTIFF optimisé : la grille pleine résolution puis ses réductions
const tif=u=>memo(TIF,u,async()=>{const d=new DataView(await part(u,0,65535));if(d.getUint16(0)!==0x4949)throw new Error('tiff');const L=[];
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
// Images des 45 derniers jours, par carreau de 0,5° ; les plus nuageuses sont écartées
const STAC='https://earth-search.aws.element84.com/v1/search';
const scenes=(lo,la)=>{const a=Math.floor(lo*2)/2,b=Math.floor(la*2)/2;return memo(SCN,a+'/'+b,async()=>{const now=new Date(),old=new Date(now-45*864e5);
 const r=await fetch(STAC,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({collections:['sentinel-2-l2a'],bbox:[a,b,a+.5,b+.5],limit:150,datetime:old.toISOString().slice(0,19)+'Z/'+now.toISOString().slice(0,19)+'Z',query:{'eo:cloud_cover':{lt:75}},fields:{include:['id','properties.eo:cloud_cover','properties.datetime','properties.proj:epsg','properties.proj:code','properties.s2:nodata_pixel_percentage','assets.visual.href','assets.green.href','assets.visual.proj:transform'],exclude:['links']}})});
 if(!r.ok)throw new Error(r.status);const seen=new Set();
 return(await r.json()).features.map(f=>{const p=f.properties,t=f.assets.visual['proj:transform'];return{id:f.id,mgrs:f.id.split('_')[1],day:p.datetime.slice(0,10),cloud:p['eo:cloud_cover'],zone:+String(p['proj:epsg']||p['proj:code']).slice(-2),x:t[2],y:t[5],rgb:f.assets.visual.href,g:f.assets.green.href}}).filter(s=>{const k=s.mgrs+s.day;return!seen.has(k)&&seen.add(k)})})};
let day=null; // date choisie, sinon la plus récente assez dégagée
const rank=s=>{const age=(Date.now()-Date.parse(s.day))/864e5;return day?Math.abs(Date.parse(s.day)-Date.parse(day))/864e5+s.cloud/1e3:s.cloud+age*.7};
const TONE=Uint8Array.from({length:4096},(_,i)=>Math.min(255,Math.round(255*Math.min(1,(i*3/10500))**.62)));
const neige=async c=>{const n=2**c.z,S=256,t=document.createElement('canvas');t.width=t.height=S;const g=t.getContext('2d'),I=g.createImageData(S,S),D=I.data;
 const lo=lngOf((c.x+.5)/n),la=latOf((c.y+.5)/n),corners=[[lo,la],...[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>[lngOf((c.x+a)/n),latOf((c.y+b)/n)])];
 const all=new Map();for(const l of await Promise.all(corners.map(q=>scenes(...q))))for(const s of l)all.set(s.id,s);
 const lv=c.z>=14?0:c.z===13?1:c.z===12?2:c.z===11?3:4,G=8,st=S/G;let hole=S*S,tries=0;
 for(const s of[...all.values()].sort((a,b)=>rank(a)-rank(b))){if(!hole||tries>5)break;
  const P=[];let hit=false;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const[x,y]=utm(s.zone,lngOf((c.x+i/G)/n),latOf((c.y+j/G)/n)),a=(x-s.x)/10,b=(s.y-y)/10;P.push(a,b);if(a>=0&&b>=0&&a<10980&&b<10980)hit=true}
  if(!hit)continue;tries++;let H,K;try{[H,K]=await Promise.all([tif(s.rgb),tif(s.g)])}catch{continue}
  const h=H[lv],k=K[lv],fx=h.w/10980,X=new Int32Array(S*S).fill(-1),Y=new Int32Array(S*S),need=new Set(),nk=new Set(),ch=Math.ceil(h.w/h.t),ck=Math.ceil(k.w/k.t);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=y*S+x;if(D[o*4+3])continue;const i=x/st|0,j=y/st|0,u=x/st-i+.5/st,v=y/st-j+.5/st,q=(j*(G+1)+i)*2,w=q+(G+1)*2,m=(1-u)*(1-v),m1=u*(1-v),m2=(1-u)*v,m3=u*v;
   const a=(P[q]*m+P[q+2]*m1+P[w]*m2+P[w+2]*m3)*fx|0,b=(P[q+1]*m+P[q+3]*m1+P[w+1]*m2+P[w+3]*m3)*fx|0;if(a<0||b<0||a>=h.w||b>=h.h)continue;X[o]=a;Y[o]=b;need.add((b/h.t|0)*ch+(a/h.t|0));nk.add((b/k.t|0)*ck+(a/k.t|0))}
  if(!need.size)continue;const A={},B={};try{await Promise.all([...[...need].map(async i=>{A[i]=await block(s.rgb,lv,i)}),...[...nk].map(async i=>{B[i]=await block(s.g,lv,i)})])}catch{continue}
  for(let o=0;o<S*S;o++){if(X[o]<0)continue;const a=X[o],b=Y[o],q=((b%h.t)*h.t+a%h.t)*3,T=A[(b/h.t|0)*ch+(a/h.t|0)],e=B[(b/k.t|0)*ck+(a/k.t|0)][(b%k.t)*k.t+a%k.t];if(!e)continue;
   const r=T[q],v=T[q+1],l=T[q+2],L=TONE[Math.min(4095,e/3|0)],w=v>248||!v?0:1,i=o*4; // teinte de l'image couleur, luminosité de la bande verte : la neige n'est plus brûlée
   D[i]=w?Math.min(255,L*(.35+.65*r/v)):L;D[i+1]=L;D[i+2]=w?Math.min(255,L*(.35+.65*Math.min(1.5,l/v))):L;D[i+3]=255;hole--}}
 if(hole===S*S)throw new Error('image');g.putImageData(I,0,0);return t};
