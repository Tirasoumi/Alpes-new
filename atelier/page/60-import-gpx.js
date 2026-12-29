// ---------- Import GPX ----------
let gpxIn=null;
const readGpx=(text,file)=>{const x=new DOMParser().parseFromString(text,'application/xml'),all=(e,n)=>[...e.getElementsByTagNameNS('*',n)],kid=(e,n)=>[...e.children].find(c=>c.localName===n)?.textContent.trim()||'';
 if(x.querySelector('parsererror')||x.documentElement.localName!=='gpx')throw new Error('format');
 const at=e=>{const la=parseFloat(e.getAttribute('lat')),lo=parseFloat(e.getAttribute('lon')),h=parseFloat(kid(e,'ele'));return Math.abs(la)<=90&&Math.abs(lo)<=180?[r6(la),r6(lo),isFinite(h)?Math.round(h*10)/10:null]:null};
 const line=(e,n)=>{const o=[];for(const v of all(e,n)){const p=at(v),l=o[o.length-1];if(p&&!(l&&l[0]===p[0]&&l[1]===p[1]))o.push(p)}
  return{name:kid(e,'name').slice(0,80),type:kid(e,'type'),pts:o}};
 // Un tracé en plusieurs morceaux : une courte coupure (signal perdu, pause) est recollée ; au-delà de 500 m, le trou n'a pas été parcouru, chaque partie devient un tracé
 const trk=e=>{const S=all(e,'trkseg').map(s=>line(s,'trkpt').pts).filter(l=>l.length>1),w=line(e,'trkpt'),P=[];for(const l of S){const d=P[P.length-1];if(d&&dist(d[d.length-1],l[0])<=500)P[P.length-1]=d.concat(l);else P.push(l)}
  return P.length<2?[w]:P.map((pts,i)=>({...w,pts,partie:i+1}))};
 let ways=all(x,'trk').flatMap(trk).filter(w=>w.pts.length>1);if(!ways.length)ways=all(x,'rte').map(e=>line(e,'rtept')).filter(w=>w.pts.length>1);
 const meta=[...x.documentElement.children].find(c=>c.localName==='metadata'),base=((meta&&kid(meta,'name'))||file.replace(/\.[^.]*$/,'').replace(/_+/g,' ')).slice(0,74);
 ways.forEach((w,i)=>{w.name=w.partie&&(w.name||base)?`${(w.name||base).slice(0,68)}, partie ${w.partie}`:w.name||base+(ways.length>1?' '+(i+1):'')||'Tracé importé'});
 const marks=all(x,'wpt').map(e=>({p:at(e),name:kid(e,'name').slice(0,80),note:(kid(e,'desc')||kid(e,'cmt')).slice(0,1000)})).filter(w=>w.p);
 return{ways,marks}};
const importer=on=>{if(on)MESURE.vu('gpx');$('ig').hidden=!on;document.body.classList.toggle('imp',on);if(!on)gpxIn=null};
$('ik').append(...Object.entries(ACTS).map(([k,v])=>new Option(v.name,k)));
$('mi').onclick=()=>{menu(false);if(full('routes'))return gate('routes');$('gi').value='';$('gi').click()};
$('gi').onchange=()=>{const f=$('gi').files[0];if(f)lireGpx(f)};
const lireGpx=async f=>{let g;
 if(f.size>25e6)return say('Ce fichier est trop gros (25 Mo au maximum).',7000);
 try{g=readGpx(await f.text(),f.name)}catch{return say(`« ${f.name} » n’est pas un fichier GPX lisible.`,7000)}
 await lireContours().catch(()=>{});const on=p=>ZONE.contains([p[0],p[1]])&&!nonChoisi(p),n=g.ways.length;g.ways=g.ways.filter(w=>w.pts.some(on));g.marks=g.marks.filter(m=>on(m.p));
 if(!g.ways.length)return n?say('Ce tracé est hors des pays que tu as choisis.',7000,['Choisir mes pays',()=>$('fcp').onclick()]):say('Ce fichier GPX ne contient aucun tracé.',7000);
 card(null);sheet(null,true);panel('');gpxIn=g;const one=g.ways.length===1,km=g.ways.reduce((t,w)=>t+long(w.pts),0)/1000,t=flat(g.ways[0].type),k=Object.keys(ACTS).find(k=>t&&(flat(ACTS[k].name)===t||k===t))||({hiking:'rando',walking:'rando',running:'trail','trail running':'trail',cycling:'route','road biking':'route','mountain biking':'vtt','gravel cycling':'gravel','backcountry skiing':'ski',snowshoeing:'raq',raquette:'raq',mountaineering:'alpi'})[t]||(ACTS[store.get('activite')]?store.get('activite'):'rando');
 $('ii').textContent=(one?'':g.ways.length+' tracés · ')+nk.format(km)+' km';$('ia').hidden=!one;$('ia').value=one?g.ways[0].name:'';$('ik').value=k;pickF(usual(k),'if','iz');
 $('iw').hidden=!g.marks.length;$('ic').checked=true;$('iw').lastChild.textContent=g.marks.length>1?`Importer aussi les ${g.marks.length} points du fichier`:'Importer aussi le point du fichier';$('io').disabled=false;$('io').textContent='Importer';importer(true)};
// Fichier touché dans une autre appli du téléphone (WhatsApp, mail, téléchargements), appli Android seulement
const gpxRecu=f=>{CIM.fermer();if(!f)return say('Fichier illisible. Enregistre-le sur le téléphone, puis rouvre-le.',7000);
 if(tracing)return say('Tu as un tracé en cours. Termine-le, puis ouvre à nouveau le fichier.',7000);if(full('routes'))return gate('routes',()=>lireGpx(f));
 menu(false);seek(false);if(!$('pano').hidden)CIM.fermer();if(!$('gd').hidden)close();lireGpx(f)};
$('ix').onclick=()=>importer(false);
$('ig').onsubmit=async e=>{e.preventDefault();const g=gpxIn;if(!g||$('io').disabled)return;const again=()=>$('ig').requestSubmit(),wp=$('ic').checked&&!$('iw').hidden?g.marks.length:0;
 if(full('routes',g.ways.length))return gate('routes',again,`Ce fichier contient ${g.ways.length} tracé${g.ways.length>1?'s':''} : il dépasserait la limite.`);
 if(wp&&full('points',wp))return gate('points',again,`Ce fichier contient ${wp} point${wp>1?'s':''}, ce qui dépasserait la limite. Tu peux aussi revenir en arrière et décocher l’import des points.`);
 const d=picked('if','iz');if(d===null)return;$('io').disabled=true;$('io').textContent='Import…';document.activeElement?.blur();
 const act=$('ik').value,done=[],title=$('ia').value.trim();let thin=false;
 for(const w of g.ways){let p=w.pts;if(p.length>20000){const n=Math.ceil(p.length/20000);p=p.filter((_,i)=>i%n===0||i===p.length-1);thin=true}
  // Altitudes du fichier si elles sont complètes, sinon celles du relief
  if(p.some(q=>q[2]==null)||p.every(q=>!q[2]))try{const h=await alts(p);p=p.map((q,i)=>[q[0],q[1],Math.round(h[i]*10)/10])}catch{p=p.map(q=>[q[0],q[1]])}
  const z=p[0][2]!=null?climb(p):[null,null],a=p[0],b=p[p.length-1];
  const q={id:uid(),name:g.ways.length===1&&title||w.name,dossier:d,act,but:'temps',km:Math.round(long(p)/10)/100,up:z[0]&&Math.round(z[0]),dn:z[1]&&Math.round(z[1]),maj:Date.now(),data:JSON.stringify({wps:[[a[0],a[1]],[b[0],b[1]]],segs:[{snap:false,pts:p}]})};
  if(gpxIn!==g)return;if(!saveItem('routes',q)){$('io').disabled=false;$('io').textContent='Importer';return}done.push(q)}
 let n=0;if($('ic').checked&&!$('iw').hidden)for(const m of g.marks)if(saveItem('points',{id:uid(),name:m.name||'Point',note:m.note,lat:m.p[0],lon:m.p[1],alt:m.p[2]==null?null:Math.round(m.p[2]),dossier:d,maj:Date.now()}))n++;
 navigator.storage?.persist?.().catch(()=>{});if(masked.has(d))mask(d,false);importer(false);lists();sheet(done[0],false,true);const f=folders.find(x=>x.id===d);
 say(`${done.length>1?done.length+' tracés importés':'Tracé importé'}${n?` avec ${n} point${n>1?'s':''}`:''} ${f?`dans « ${f.name} »`:where()}.${thin?' Tracé allégé car très long.':''}`,5000)};

