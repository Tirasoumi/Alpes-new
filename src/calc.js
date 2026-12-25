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
const TIF=new Map(),BLK=new Map(),SCN=new Map(),SNW=new Map();let blkSize=0;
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
  v.size=A.byteLength;blkSize+=v.size;for(const[j,o]of BLK){if(blkSize<3e7)break;if(j!==k&&o.size){blkSize-=o.size;BLK.delete(j)}}return A})();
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
// Rendu : exposition, saturation, teinte des ombres, force des détails
const PH={k:.3,lo:.36,hi:1.2,sat:.9,exp:2.05,pow:.7,det:.95,dets:.1,blue:.44};
const FILM=Uint8Array.from({length:4096},(_,i)=>Math.round(255*(1-Math.exp(-PH.exp*(i/1600)**PH.pow)))),film=v=>FILM[v<=0?0:v>=2.55?4095:v*1600|0];
const terra=async(c,signal)=>{const im=await fetchTile(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${c.z}/${c.x}/${c.y}.png`,signal,{colorSpaceConversion:'none',premultiplyAlpha:'none'}),[,g]=sheet256();g.drawImage(im,0,0);im.close();const d=g.getImageData(0,0,256,256).data,H=new Float32Array(65536);for(let i=0;i<65536;i++)H[i]=d[i*4]*256+d[i*4+1]+d[i*4+2]/256-32768;return H};
// Agrandit une grille de 256 valeurs de côté quand la tuile est plus fine que le relief disponible
const zoomed=(G,f,i,j)=>{if(f===256)return G;const O=new Float32Array(65536),v=f/256;for(let y=0;y<256;y++){const Y=Math.max(0,Math.min(255,j*f+(y+.5)*v-.5)),b=Y|0,b1=Math.min(255,b+1)*256,q=Y-b;for(let x=0;x<256;x++){const X=Math.max(0,Math.min(255,i*f+(x+.5)*v-.5)),a=X|0,a1=Math.min(255,a+1),p=X-a,B=b*256;O[y*256+x]=(G[B+a]*(1-p)+G[B+a1]*p)*(1-q)+(G[b1+a]*(1-p)+G[b1+a1]*p)*q}}return O};
// Lumière reçue par chaque pente au moment de la photo. Les images publiées sont « corrigées du relief », ce qui grise les versants à l'ombre : on rétablit les ombres naturelles.
const sunlit=async c=>{const[q,f,i,j]=up(c,14),H=await terra(q),w=wide(q.z,q.y),R=q.z>13?3:q.z>12?2:1,gx=new Float32Array(65536),gy=new Float32Array(65536); // écart large : pas de rayures dues au pas des altitudes
 for(let y=0;y<256;y++){const e=Math.max(0,y-R),d=Math.min(255,y+R),ky=1/((d-e)*w);for(let x=0;x<256;x++){const a=Math.max(0,x-R),b=Math.min(255,x+R),o=y*256+x;gx[o]=(H[y*256+b]-H[y*256+a])/((b-a)*w);gy[o]=(H[d*256+x]-H[e*256+x])*ky}}
 return(az,el)=>{const A=az*Math.PI/180,E=el*Math.PI/180,sx=Math.cos(E)*Math.sin(A),sy=-Math.cos(E)*Math.cos(A),sz=Math.sin(E),F=new Float32Array(65536);for(let o=0;o<65536;o++){const p=gx[o],q=gy[o],v=(sz-p*sx-q*sy)/Math.sqrt(1+p*p+q*q);F[o]=Math.max(PH.lo,Math.min(PH.hi,(Math.max(0,v)+PH.k)/(sz+PH.k)))}return zoomed(F,f,i,j)}};
// Finesse de l'image lue : là où la photo aérienne apporte les détails, une réduction suffit et pèse quatre fois moins
const level=(c,o)=>Math.max(o.d3?1:0,Math.min(4,(cover(SHAPES.it,c)==='full'||(o.d3?c.z===13:c.z>12)?14:15)-c.z));
const satNeige=async(c,o)=>{const n=2**c.z,S=256,[t,g]=sheet256(),I=g.createImageData(S,S),D=I.data;
 const at=(a,b)=>[lngOf((c.x+a)/n),latOf((c.y+b)/n)],light=sunlit(c).catch(()=>null),all=new Map();
 for(const l of await Promise.all((c.z>10?[[.5,.5],[0,0],[1,0],[0,1],[1,1]]:[0,.5,1].flatMap(a=>[0,.5,1].map(b=>[a,b]))).map(q=>scenes(...at(...q),o.fresh))))for(const s of l)if(!ABIME.has(s.id))all.set(s.id,s);
 const lv=level(c,o),G=8,st=S/G;let hole=S*S,tries=0;
 for(const s of[...all.values()].sort((a,b)=>rank(a,o.fresh)-rank(b,o.fresh))){if(hole<(tries?40:1)||tries>15)break;
  const P=[];let hit=false;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const[x,y]=utm(s.zone,...at(i/G,j/G)),a=(x-s.x)/10,b=(s.y-y)/10;P.push(a,b);if(a>=0&&b>=0&&a<10980&&b<10980)hit=true}
  if(!hit)continue;
  // Cette image recouvre-t-elle un endroit encore vide ? Sinon, inutile de la charger
  if(tries){let use=false;for(let j=0;j<S&&!use;j+=8)for(let i=0;i<S;i+=8){if(D[(j*S+i)*4+3])continue;const q=((j/st|0)*(G+1)+(i/st|0))*2,a=P[q]+(P[q+2]-P[q])*(i%st)/st,b=P[q+1]+(P[q+(G+1)*2+1]-P[q+1])*(j%st)/st;if(a>=0&&b>=0&&a<10980&&b<10980){use=true;break}}if(!use)continue}
  tries++;let H,K;try{[H,K]=await Promise.all([tif(s.rgb),tif(s.g)])}catch(e){if(e.message==='tiff')ABIME.add(s.id);else t.miss=true;continue}
  const h=H[lv],k=K[lv],fx=h.w/10980,X=new Float32Array(S*S).fill(-1),Y=new Float32Array(S*S),ch=Math.ceil(h.w/h.t),ck=Math.ceil(k.w/k.t),W=h.w-1,need=new Set(),nk=new Set();let lx=1e9,ly=1e9,hx=-1,hy=-1;
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const o=y*S+x;if(D[o*4+3])continue;const i=x/st|0,j=y/st|0,u=x/st-i+.5/st,v=y/st-j+.5/st,q=(j*(G+1)+i)*2,w=q+(G+1)*2,m=(1-u)*(1-v),m1=u*(1-v),m2=(1-u)*v,m3=u*v;
   const a=(P[q]*m+P[q+2]*m1+P[w]*m2+P[w+2]*m3)*fx-.5,b=(P[q+1]*m+P[q+3]*m1+P[w+1]*m2+P[w+3]*m3)*fx-.5;if(a<-.5||b<-.5||a>W+.5||b>W+.5)continue;const A=a<0?0:a>W?W:a,B=b<0?0:b>W?W:b;X[o]=A;Y[o]=B;if(A<lx)lx=A;if(A>hx)hx=A;if(B<ly)ly=B;if(B>hy)hy=B}
  if(hx<0)continue;for(const[z,t,n]of[[need,h.t,ch],[nk,k.t,ck]])for(let b=ly/t|0;b<=(Math.min(W,(hy|0)+1)/t|0);b++)for(let a=lx/t|0;a<=(Math.min(W,(hx|0)+1)/t|0);a++)z.add(b*n+a);
  const A={},B={};try{await Promise.all([...[...need].map(async i=>{A[i]=await block(s.rgb,lv,i)}),...[...nk].map(async i=>{B[i]=await block(s.g,lv,i)})])}catch{t.miss=true;continue}
  // Teinte de l'image couleur, luminosité de la bande verte : la neige n'est pas brûlée. Interpolé entre les quatre pixels voisins.
  const li=await light,F=li&&s.el?li(s.az,s.el):null,ht=h.t,kt=k.t;let R0=0,G0=0,L0=0,Q=0;
  const add=(a,b,f)=>{const q=((b%ht)*ht+a%ht)*3,T=A[(b/ht|0)*ch+(a/ht|0)],r=T[q],v=T[q+1],l=T[q+2];if(!r&&!v&&!l)return;const e=B[(b/kt|0)*ck+(a/kt|0)][(b%kt)*kt+a%kt]*f*1e-4,w=v>248?0:PH.sat,m=(r+4)/(v+4),p=(l+4)/(v+4);
   R0+=e*(1-w+w*(m>2?2:m));G0+=e;L0+=e*(1-w+w*(p>1.8?1.8:p));Q+=f};
  for(let o=0;o<S*S;o++){const x=X[o];if(x<0)continue;const y=Y[o],a=x|0,b=y|0,u=x-a,v=y-b,a1=a<W?a+1:a,b1=b<W?b+1:b;R0=G0=L0=Q=0;const p=(1-u)*(1-v),q=u*(1-v),r=(1-u)*v,z=u*v;if(p>0)add(a,b,p);if(q>0)add(a1,b,q);if(r>0)add(a,b1,r);if(z>0)add(a1,b1,z);if(Q<.01)continue;
   const i=o*4,l=F?F[o]:1,e=l/Q,d=l<1?(1-l)*PH.blue:0;D[i]=film(R0*e*(1-d));D[i+1]=film(G0*e);D[i+2]=film(L0*e*(1+d));D[i+3]=255;hole--;if(o===32896)t.day=s.day}}
 if(hole===S*S)throw new Error('image');
 // Derniers vides : mosaïque Sentinel-2 sans nuages
 if(hole>40)try{const[q,f,i,j]=up(c,14),[,b]=sheet256();b.drawImage(await fetchTile(EOX[1](q)),i*f,j*f,f,f,0,0,S,S);const E=b.getImageData(0,0,S,S).data;for(let o=0;o<D.length;o+=4)if(!D[o+3]){D[o]=E[o];D[o+1]=E[o+1];D[o+2]=E[o+2];D[o+3]=255}}catch{t.miss=true}
 g.putImageData(I,0,0);return t};
// ---------- Rendu net : la photo aérienne nationale, enneigée d'après le satellite ----------
// Le satellite dit, tous les 10 à 20 m, quelle part du sol est sous la neige et dans quelle lumière ; la photo aérienne dit où sont les rochers, les arbres et les toits.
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
// Manteau neigeux d'une tuile (zoom 14 au plus) : part enneigée et lumière. Bandes verte et infrarouge moyen : la neige brille dans l'une et pas dans l'autre.
const manteau=async(c,fresh,fin)=>{const n=2**c.z,m=32,S=256+2*m,N=S*S,F=new Float32Array(N).fill(-1),V=new Float32Array(N),K=new Float32Array(N),at=(a,b)=>[lngOf((c.x+a)/n),latOf((c.y+b)/n)],e=m/256,all=new Map(),res=wide(c.z,c.y);let miss=false,day='',az=0,el=0;
 for(const l of await Promise.all((c.z>10?[[.5,.5],[-e,-e],[1+e,-e],[-e,1+e],[1+e,1+e]]:[0,.5,1].flatMap(a=>[0,.5,1].map(b=>[a,b]))).map(q=>scenes(...at(...q),fresh))))for(const s of l)if(!ABIME.has(s.id))all.set(s.id,s);
 const G=8,st=S/G,late=new Float32Array(N).fill(-1);let hole=N,tries=0;
 for(const s of[...all.values()].sort((a,b)=>rank(a,fresh)-rank(b,fresh))){if(hole<(tries?N*.012:1)||tries>9)break;
  const P=[];let lx=9,ly=9,hx=-9,hy=-9;for(let j=0;j<=G;j++)for(let i=0;i<=G;i++){const[x,y]=utm(s.zone,...at((i*st-m)/256,(j*st-m)/256)),a=(x-s.x)/109800,b=(s.y-y)/109800;P.push(a,b);if(a<lx)lx=a;if(a>hx)hx=a;if(b<ly)ly=b;if(b>hy)hy=b}
  if(hx<0||hy<0||lx>=1||ly>=1)continue;const pos=(x,y,o)=>{const u=x/st,v=y/st,i=u|0,j=v|0,p=u-i,q=v-j,z=(j*(G+1)+i)*2+o,w=z+(G+1)*2;return(P[z]*(1-p)+P[z+2]*p)*(1-q)+(P[w]*(1-p)+P[w+2]*p)*q};
  if(tries){let use=false;for(let y=4;y<S&&!use;y+=8)for(let x=4;x<S;x+=8){if(F[y*S+x]>=0)continue;const a=pos(x,y,0),b=pos(x,y,1);if(a>=0&&b>=0&&a<1&&b<1){use=true;break}}if(!use)continue}
  tries++;const R=[];try{for(const[u,min]of[[s.g,fin?10:20],[s.g.replace(/B03(\.\w+)$/,'B11$1'),20]]){const L=await tif(u);let lv=0;while(lv<L.length-1&&109800/L[lv+1].w<=Math.max(min,res*1.6)+.5)lv++;const q=L[lv],W=q.w-1,ch=Math.ceil(q.w/q.t),A={},J=[],cl=v=>v<0?0:v>W?W:v;
   for(let b=cl(ly*q.w-1)/q.t|0;b<=(cl(hy*q.w+1)/q.t|0);b++)for(let a=cl(lx*q.w-1)/q.t|0;a<=(cl(hx*q.w+1)/q.t|0);a++){const i=b*ch+a;J.push(block(u,lv,i).then(d=>{A[i]=d}))}await Promise.all(J);R.push({w:q.w,W,ch,t:q.t,A})}}catch(e){if(e.message==='tiff')ABIME.add(s.id);else miss=true;continue}
  const get=({w,W,ch,t,A},u,v)=>{let x=u*w-.5,y=v*w-.5;x=x<0?0:x>W?W:x;y=y<0?0:y>W?W:y;const a=x|0,b=y|0,p=x-a,r=y-b,a1=a<W?a+1:a,b1=b<W?b+1:b,i=(b/t|0)*ch,i1=(b1/t|0)*ch,j=a/t|0,j1=a1/t|0,k=(b%t)*t,k1=(b1%t)*t;return(A[i+j][k+a%t]*(1-p)+A[i+j1][k+a1%t]*p)*(1-r)+(A[i1+j][k1+a%t]*(1-p)+A[i1+j1][k1+a1%t]*p)*r};
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x;if(F[k]>=0)continue;const a=pos(x+.5,y+.5,0),b=pos(x+.5,y+.5,1);if(a<0||b<0||a>=1||b>=1)continue;const g=get(R[0],a,b);if(!g)continue;const i=get(R[1],a,b),d=(g-i)/(g+i+1),f=Math.max(0,Math.min(1,(d-.05)/.42))*Math.max(0,Math.min(1,(g-150)/500));
   if(g>2600&&d<.32){if(late[k]<0){late[k]=f;V[k]=g*1e-4}continue} // brillant sans être de la neige : un nuage, sans doute
   F[k]=f;K[k]=doux(.62,.82,d);V[k]=g*1e-4;hole--;if(!el&&k>N*.45){day=s.day;az=s.az;el=s.el}}}
 if(hole===N&&!late.some(v=>v>=0))throw new Error('image');for(let k=0;k<N;k++)if(F[k]<0)F[k]=late[k]<0?0:late[k];
 // Lumière : pente vue du soleil au moment de la photo, adoucie
 const H=await nappe(haut,Math.max(0,c.z-1),c,256,m).catch(()=>null),E=(el||42)*Math.PI/180,A=(az||158)*Math.PI/180,sx=Math.cos(E)*Math.sin(A),sy=-Math.cos(E)*Math.cos(A),sz=Math.sin(E),B=new Float32Array(N).fill(1);
 if(H){const h=flou(flou(H,S,Math.max(1,Math.round(7/res))),S,Math.max(1,Math.round(7/res))),w=1/(2*res);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const k=y*S+x,p=(h[x<S-1?k+1:k]-h[x?k-1:k])*w,q=(h[y<S-1?k+S:k]-h[y?k-S:k])*w,v=(sz-p*sx-q*sy)/Math.sqrt(1+p*p+q*q);B[k]=Math.min(1.25,(Math.max(0,v)+PH.k)/(sz+PH.k))}}
 const L=new Float32Array(N);for(let k=0;k<N;k++)L[k]=film(V[k]*B[k])/255;
 // Part enneigée : pixel satellite comparé à la neige la plus claire des environs. Lumière : celle de la neige seule, ombres portées comprises.
 const r1=Math.max(1,Math.round(35/res)),r2=Math.max(1,Math.round(30/res)),ref=flou(maxi(L,S,r1),S,r2),moy=flou(L,S,Math.round(8/res)),J=new Float32Array(N),part=new Float32Array(N),lum=new Float32Array(N),sol=new Float32Array(N);
 for(let k=0;k<N;k++)J[k]=V[k]*B[k];const Jm=flou(J,S,Math.round(6/res)),Jr=flou(maxi(J,S,r1),S,r2);
 for(let k=0;k<N;k++){const q=moy[k]/Math.max(.12,ref[k]);const s=K[k];part[k]=F[k]*(s+(1-s)*doux(.28,.8,q));const t=Math.max(s,doux(.8,.95,q)),e=Jm[k]*t+Jr[k]*(1-t);lum[k]=Math.min(1,(e/NT.exp)**NT.gam);sol[k]=Math.max(lum[k]*.9,.3+.55*Math.min(1.1,B[k])*(1-.5*F[k]))}
 return{part,lum,sol,S,m,day,miss}};
const RAMPE=[[48,57,74],[98,115,140],[152,167,188],[211,217,226],[254,253,250]];
const TEINTE=Uint8Array.from({length:768},(_,i)=>{const v=(i/3|0)/255*4,a=Math.min(3,v|0),t=v-a;return Math.round(RAMPE[a][i%3]*(1-t)+RAMPE[a+1][i%3]*t)});
const NT={mic:.6,rk:.9,sat:.78,bord:.35,exp:1.28,gam:.74,con:1.12};
// Photos d'été sur toute la tuile, au même nombre de pixels que la neige
const ete=async(c,n,signal)=>{const Z=256*n,d=Math.log2(n),[t,g]=sheet256(Z);t.day='';await Promise.all(Array.from({length:n*n},(_,k)=>{const i=k%n,j=k/n|0;return assemble([...SOL,['es',EOX[1],14]],{z:c.z+d,x:c.x*n+i,y:c.y*n+j},signal).then(p=>{g.drawImage(p,i*256,j*256);if(p.miss)t.miss=true;p.close?.()})}));return t};
const neige=async(c,o,signal)=>{if(c.z<9)return fetchTile(EOX[1](c),signal);
 const k=2**c.z,x0=c.x/k,x1=(c.x+1)/k,y0=c.y/k,y1=(c.y+1)/k;if(x1<=AX0||x0>=AX1||y1<=AY0||y0>=AY1)return ete(c,o.n,signal);
 if(x0>=AX0&&x1<=AX1&&y0>=AY0&&y1<=AY1)return neigeAlpes(c,o,signal);
 // Tuile à cheval sur la limite : neige du côté des Alpes, photo d'été de l'autre
 const[e,s]=await Promise.all([ete(c,o.n,signal),neigeAlpes(c,o,signal)]),g=e.getContext('2d'),Z=e.width,X=v=>(v-x0)*k*Z,Y=v=>(v-y0)*k*Z;g.save();g.beginPath();g.rect(X(AX0),Y(AY0),X(AX1)-X(AX0),Y(AY1)-Y(AY0));g.clip();g.drawImage(s,0,0,Z,Z);g.restore();e.day=s.day;e.miss=!!e.miss||!!s.miss;return e};
const neigeAlpes=async(c,o,signal)=>{const old=()=>assemble([...PHOTO,EOX],c,signal).then(t=>{t.miss=true;return t});
 const n=o.n,Z=256*n,seul=c.z<11||['fr','ch','it'].every(p=>cover(SHAPES[p],c)==='none');
 const sat=()=>{garde(SNW,12);return once(SNW,[!!o.fresh,!!o.d3,c.z,c.x,c.y].join('/'),()=>satNeige(c,o))};
 if(seul){let s;try{s=await sat()}catch{return old()}const[t,g]=sheet256(Z);g.drawImage(s,0,0,Z,Z);t.day=s.day;t.miss=!!s.miss;return t}
 const[q,f,i0,j0]=up(c,14),d=Math.log2(n);garde(MANT,14);
 const photo=async()=>{const[t,g]=sheet256(Z),O=[];for(let i=0;i<n;i++)for(let j=0;j<n;j++)O.push(assemble(SOL,{z:c.z+d,x:c.x*n+i,y:c.y*n+j},signal).then(p=>{g.drawImage(p,i*256,j*256);if(p.miss)t.miss=true;p.close?.()}));await Promise.all(O);return t};
 const res=wide(c.z,c.y)/n,zm=c.z>14?c.z-1:c.z,Nm=c.z>14?128:256,Rm=Math.max(1,Math.round(22*Nm/(res*Z))),mm=4*Rm+2;
 const[a,b,e]=await Promise.allSettled([once(MANT,[!!o.fresh,c.z>14,q.z,q.x,q.y].join('/'),()=>manteau(q,o.fresh,c.z>14)),photo(),nappe(clair,zm,c,Nm,mm)]);
 if(signal?.aborted)throw new Error('annulé');if(a.status==='rejected'||b.status==='rejected')return old();
 const M=a.value,t=b.value,g=t.getContext('2d'),I=g.getImageData(0,0,Z,Z),D=I.data,A=new Float32Array(Z*Z);t.day=M.day;t.miss=!!t.miss||M.miss||e.status==='rejected';let vide=false;
 for(let k=0;k<Z*Z;k++)A[k]=(D[k*4]*.3+D[k*4+1]*.59+D[k*4+2]*.11)/255;const Y=flou(A,Z,Math.round(.8/res));
 // Clarté moyenne et contraste autour de chaque point, calculés sur une photo réduite qui déborde de la tuile : pas de raccord visible
 const W=Nm+2*mm,C=e.status==='fulfilled'?e.value:flou(new Float32Array(W*W).fill(.45),W,1),m1=flou(flou(C,W,Rm),W,Rm),v0=new Float32Array(W*W);for(let k=0;k<W*W;k++)v0[k]=(C[k]-m1[k])**2;const v1=flou(flou(v0,W,Rm),W,Rm);
 const bl=(G,w,X,V)=>{const a=X|0,b=V|0,p=X-a,r=V-b,k=b*w+a;return(G[k]*(1-p)+G[k+1]*p)*(1-r)+(G[k+w]*(1-p)+G[k+w+1]*p)*r},fs=f/Z,fm=Nm/Z;
 for(let y=0;y<Z;y++){const Vs=M.m+j0*f+(y+.5)*fs-.5,Vm=mm+(y+.5)*fm-.5;for(let x=0;x<Z;x++){const k=y*Z+x,i=k*4;if(D[i+3]<255){vide=true;continue}
  const Xs=M.m+i0*f+(x+.5)*fs-.5,Xm=mm+(x+.5)*fm-.5,p=bl(M.part,M.S,Xs,Vs),l=bl(M.lum,M.S,Xs,Vs),h=Y[k]-bl(m1,W,Xm,Vm),mo=Y[k]-h;
  let al=p<.012?0:p>.985?1:1/(1+Math.exp(-(h/Math.sqrt(bl(v1,W,Xm,Vm)*1.5+7e-4)+.59*Math.log(p/(1-p)))/NT.bord));
  const r=h/(mo+.12),mic=1+NT.mic*(r<-.5?-.5:r>.25?.25:r),T=(Math.max(0,Math.min(1,l*mic))*255|0)*3,s=(.36+.74*bl(M.sol,M.S,Xs,Vs))*NT.rk*(.35+A[k])**(NT.con-1)*1.05,w=A[k]*255*(1-NT.sat);
  for(let z=0;z<3;z++)D[i+z]=al*TEINTE[T+z]+(1-al)*(D[i+z]*NT.sat+w)*s}}
 g.putImageData(I,0,0);
 if(vide)try{const s=await sat();g.globalCompositeOperation='destination-over';g.drawImage(s,0,0,Z,Z);g.globalCompositeOperation='source-over'}catch{t.miss=true}
 return t};

// ---------- Altitudes de la vue 3D : LiDAR HD de l'IGN en France à partir du zoom 14, complété ailleurs par Terrain Tiles ----------
const bil=async(l,c,signal)=>{const w=40075016.7/2**c.z,m=20037508.343,r=await fetch(`https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=${l}&STYLES=normal&FORMAT=image/x-bil;bits=32&CRS=EPSG:3857&BBOX=${[c.x*w-m,m-(c.y+1)*w,(c.x+1)*w-m,m-c.y*w]}&WIDTH=256&HEIGHT=256`,{signal});if(!r.ok)throw new Error(r.status);const b=await r.arrayBuffer();if(b.byteLength!==262144)throw new Error('bil');return new Float32Array(b)};
const relief3=async(c,signal)=>{const[q,f,i,j]=up(c,14),H=zoomed(await terra(q,signal),f,i,j),how=c.z<14?'none':cover(SHAPES.fr,c);let miss=false;
 if(how!=='none')for(const l of['IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G','ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES'])try{const F=await bil(l,c,signal);let n=0;for(let k=0;k<65536;k++)if(F[k]>1&&F[k]<4900&&Math.abs(F[k]-H[k])<600)H[k]=F[k];else n++;if(n<2e3||how==='edge')break}catch(e){if(signal?.aborted)throw e;miss=true}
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
// ---------- Pentes raides calculées, là où aucune carte officielle n'est libre ----------
// Relief libre à 30 m environ, lu au plus au zoom 13 : plus fin, il n'apprend rien de plus. Comparé à la carte de l'IGN dans les Alpes, il voit à peu près trois pentes de plus de 30° sur quatre
const RAIDES=[[45,'#cb87ba'],[40,'#f80000'],[35,'#f86f21'],[30,'#f1e70b']].map(([a,h])=>[a,...[1,3,5].map(i=>parseInt(h.slice(i,i+2),16))]); // couleurs de la carte des pentes de l'IGN
const pente=async c=>{const zt=Math.max(12,Math.min(13,c.z)),k=2**Math.max(0,zt-c.z),N=256*k,m=2**Math.min(4,Math.max(0,c.z-zt)),H=await nappe(haut,zt,c,N,m),W=N+2*m,pas=2*m*wide(c.z,c.y)/k,S=RAIDES.map(([a,...q])=>[Math.tan(a*Math.PI/180)**2,...q]);
 let[t,g]=sheet256(N);const I=g.createImageData(N,N),D=I.data;
 for(let y=0,o=0;y<N;y++)for(let x=0;x<N;x++,o+=4){const i=(y+m)*W+x+m,dx=(H[i+m]-H[i-m])/pas,dy=(H[i+m*W]-H[i-m*W])/pas,p=dx*dx+dy*dy;for(const[s,r,v,b]of S)if(p>=s){D[o]=r;D[o+1]=v;D[o+2]=b;D[o+3]=255;break}}
 g.putImageData(I,0,0);if(k>1){const[u,h]=sheet256();h.drawImage(t,0,0,256,256);t=u}return t};
const TUILES='grossecarte-tuiles-10',MAXT=1500;
const tuile=async(kind,c,o,signal)=>{const dem=kind==='dem'||kind==='pente',u='https://tuiles.invalid/'+[kind,dem?'':o.fresh?new Date().toISOString().slice(0,10):'hiver',dem?'':o.n+(o.d3?'r':''),c.z,c.x,c.y].join('/'),raw=dem?{colorSpaceConversion:'none',premultiplyAlpha:'none'}:{};let box=null;
 try{box=await caches.open(TUILES);const r=await box.match(u);if(r)return{bmp:await createImageBitmap(await r.blob(),raw),day:r.headers.get('x-day')||''}}catch{}
 const t=kind==='pente'?await pente(c):dem?await relief3(c,signal):await neige(c,o,signal);if(!t.getContext)return{bmp:t,day:''};const bmp=await createImageBitmap(t,raw),day=t.day||'';
 if(box&&!t.miss)(async()=>{const type=dem?'image/png':'image/webp',b=t.convertToBlob?await t.convertToBlob({type,quality:.86}):await new Promise(ok=>t.toBlob(ok,type,.86));await box.put(u,new Response(b,{headers:{'content-type':b.type,'x-day':day}}))})().catch(()=>{});
 return{bmp,day}};
const menage=async()=>{const b=await caches.open(TUILES),k=await b.keys();if(k.length>MAXT)for(const q of k.slice(0,k.length-MAXT*.75))await b.delete(q);const d=new Date().toISOString().slice(0,10);for(const q of k){const p=new URL(q.url).pathname.split('/');if(p[1]==='neige'&&p[2]!=='hiver'&&p[2]!==d)await b.delete(q)}};
// En arrière-plan : les dernières tuiles demandées passent d'abord, celles qui ont quitté l'écran sont abandonnées
if(EN_FOND){const wait=[],live=new Map();let on=0;
 const next=()=>{while(on<4&&wait.length){const q=wait.pop();on++;const a=new AbortController();live.set(q.id,a);(q.kind==='hors'?hors(q.o).then(out=>({out})):tuile(q.kind,q.c,q.o,a.signal)).then(r=>a.signal.aborted?r.bmp?.close():postMessage({id:q.id,...r},r.bmp?[r.bmp]:[]),e=>{if(!a.signal.aborted)postMessage({id:q.id,err:String(e?.message||e)})}).finally(()=>{on--;live.delete(q.id);next()})}};
 onmessage=e=>{const q=e.data;if(q.stop){const i=wait.findIndex(w=>w.id===q.stop);if(i>=0)wait.splice(i,1);else live.get(q.stop)?.abort()}else if(q.kind==='menage')menage().catch(()=>{});else{wait.push(q);next()}}}
