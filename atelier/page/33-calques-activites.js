const NETS={ski:skiMap,raq:[],...Object.fromEntries(['hiking','cycling','mtb'].map(k=>[k,[L.tileLayer(`https://tile.waymarkedtrails.org/${k}/{z}/{x}/{y}.png`,{pane:'slope',minZoom:7,maxZoom:18,maxNativeZoom:17,bounds:ZONE.pad(.02),opacity:.9,attribution:'© Waymarked Trails (CC-BY-SA)'})]]))};
const ABOUT={hiking:'Itinéraires balisés : GR, tours et boucles, d’après OpenStreetMap. En zoomant, touche un tracé pour voir sa fiche.',cycling:'Véloroutes et circuits VTT balisés, d’après OpenStreetMap.',mtb:'Circuits VTT balisés (OpenStreetMap) et itinéraires décrits sur Camptocamp. En zoomant, touche un tracé pour voir sa fiche.',ski:'Traces de ski de rando en France et en Suisse, à partir du zoom 10. En zoomant, touche une trace pour voir sa fiche. Elles ne disent rien du risque d’avalanche.',raq:'Itinéraires à raquettes décrits sur Camptocamp, à partir du zoom 10. Touche un tracé pour voir sa fiche. Ils ne disent rien du risque d’avalanche.',piste:'Stations de ski à 20 km autour du centre de la carte, d’après OpenStreetMap. Zoome pour voir les pistes et les remontées, puis touche-les pour le détail.'};
let known3=new Set();try{const o=JSON.parse(store.get('connus'));if(Array.isArray(o))known3=new Set(o)}catch{}
// Les activités appartiennent au compte : sans connexion, il n'y en a pas
const favs=()=>user?[...new Set((remote.prefs[0]?.acts||[]).map(k=>k==='pied'?'rando':k))].filter(k=>NET[k]):[];
const setFavs=acts=>saveItem('prefs',{id:'profil',acts,pace:mine,elec,maj:Date.now()});
// Mes vitesses : gardées sur l'appareil, et dans le compte quand il y en a un
let vk=null,vt=0,seenP=null;
const pullPace=()=>{const p=user&&remote.prefs[0];if(vt||!p||!p.pace||p===seenP)return;seenP=p;const n=okPace(p.pace),e=Array.isArray(p.elec)?okElec(p.elec):elec;if(JSON.stringify([n,e])===JSON.stringify([mine,elec]))return;mine=n;elec=e;store.set('vitesses',JSON.stringify(mine));store.set('elec',JSON.stringify(elec))};
const setPace=(i,v)=>{const c=cle(vk),d=deBase(c),p=[...pace(vk)];if(i===null)delete mine[c];else{p[i]=Math.min(LIM[i][1],Math.max(LIM[i][0],Math.round(v*10)/10));if(p.every((x,j)=>x===d[j]))delete mine[c];else mine[c]=p}garderVit()};
// Électrique ou non, activité par activité
const setElec=on=>{elec=okElec(on?[...elec,vk]:elec.filter(k=>k!==vk));garderVit()};
const garderVit=()=>{store.set('vitesses',JSON.stringify(mine));store.set('elec',JSON.stringify(elec));clearTimeout(vt);vt=setTimeout(()=>{vt=0;if(user&&remote.prefs.length)setFavs(remote.prefs[0].acts)},700);speedBox()};
const speedBox=()=>{const F=favs().filter(k=>ACTS[k]);if(!vk)vk=F[0]||(ACTS[store.get('activite')]?store.get('activite'):'rando');const s=$('vs');s.replaceChildren(...[...F,...Object.keys(ACTS).filter(k=>!F.includes(k))].map(k=>new Option(ACTS[k].name+(mine[cle(k)]?' (réglée)':''),k)));s.value=vk;
 const p=pace(vk),d=deBase(cle(vk)),E=elec.includes(vk);$('ve').hidden=!ACTS[vk].elec;$('ve').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===E)));[0,1,2].forEach(i=>{const R=$('v'+i),n=R.querySelector('input');R.hidden=i>=p.length;if(R.hidden)return;if(document.activeElement!==n)n.value=String(p[i]).replace('.',',');R.querySelector('small').textContent=['km/h','m/h','m/h'][i]+(p[i]===d[i]?'':` · base ${nd.format(d[i])}`)});
 $('vn').hidden=!ACTS[vk].velo;$('vn').textContent=(p.length>2?'La vitesse de descente sert dès 5 % de pente. Au-dessous, on compte comme à plat.':'À vélo, la descente est comptée comme du plat.')+(E?' En électrique, la montée est une estimation : elle dépend du vélo et de l’assistance. Corrige-la après ta première sortie.':'');$('vr').hidden=!mine[cle(vk)]};
$('ve').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>setElec(!!i));
[['À plat',0],['Montée',1],['Descente',2]].forEach(([t,i])=>{const n=document.createElement('input'),R=$('v'+i),b=q=>{const x=document.createElement('button');x.type='button';x.textContent=q>0?'+':'−';x.setAttribute('aria-label',(q>0?'Augmenter : ':'Réduire : ')+t.toLowerCase());x.onclick=()=>{const v=pace(vk)[i],st=i===0?(v+q*.01<10?.5:1):i===1?50:100;setPace(i,q>0?Math.floor(v/st+1e-6)*st+st:Math.ceil(v/st-1e-6)*st-st)};return x};
 n.type='text';n.inputMode='decimal';n.setAttribute('aria-label',t);n.onfocus=()=>n.select();n.onkeydown=e=>{if(e.key==='Enter')n.blur()};n.onblur=()=>{const v=parseFloat(n.value.replace(/\s/g,'').replace(',','.'));if(v>0&&v!==pace(vk)[i])setPace(i,v);else speedBox()};
 const l=document.createElement('span'),m=document.createElement('small');l.append(t,m);R.append(l,b(-1),n,b(1))});
$('vs').onchange=()=>{vk=$('vs').value;speedBox()};$('vr').onclick=()=>setPace(null);
const tune=k=>{vk=k;$('fb').onclick();rub('vit');speedBox()};
const netOn=k=>favs().some(a=>known3.has(a)&&NET[a].includes(k))||k==='ski'&&tracing&&act==='ski';
const nets=()=>{tracks();netsNow()};
const ICO=k=>{const e=document.createElement('span');e.innerHTML=AD({route:'route',gravel:'gravel',vtt:'vtt',sommet:'sommet',piste:'ski',ski:'skirando',trail:'trail',rando:'rando',alpi:'alpi',raq:'raquettes',glace:'cascade',para:'parapente'}[k]||k);return e.firstChild};
// Pastilles sous la recherche, choix du profil et ordre des activités à la création suivent les préférences
// Camptocamp n'autorise pas la lecture depuis un autre site : on y ouvre la zone affichée
const C2C={alpi:['alpinisme','mountain_climbing,snow_ice_mixed'],ski:['ski de rando','skitouring'],raq:['raquettes','snowshoeing'],glace:['cascade de glace','ice_climbing'],escalade:['escalade','rock_climbing'],para:['parapente','']};
const CHOISIR={alpi:['Choisir une course',()=>CO.choisir()],glace:['Choisir une cascade',()=>GLA.choisir()],escalade:['Choisir une voie',()=>ESC.choisir()],para:['Idées de hike & fly',()=>VOL.choisir()]},MODE={alpi:'Refuges et sommets, avec leur nombre de courses : touche-les. Zoome pour en voir plus.',glace:'Cascades de glace, par secteur : touche un repère. L’appli ne sait pas si elles sont formées.',escalade:'Falaises, grandes voies et blocs, avec leur nombre de voies : touche-les. Zoome pour en voir plus.',para:'Décollages de parapente. « +800 m » : ce que tu montes à pied avant de voler. Touche un repère.'};
const c2c=k=>{const b=map.getBounds(),m=p=>{const q=L.CRS.EPSG3857.project(p);return[Math.round(q.x),Math.round(q.y)]};window.open(`https://www.camptocamp.org/routes?bbox=${[...m(b.getSouthWest()),...m(b.getNorthEast())].join(',')}&act=${C2C[k][1]}`,'_blank','noopener')};
// Le menu des activités : les siennes, puis « Autre activité ». Toutes d'un coup, dans un ordre fixe, si l'on n'en a pas encore : toucher une nouvelle l'ajoute au profil et l'allume
const menuActs=()=>{const F=favs(),K=Object.keys(NET),ici=$('acl').contains(document.activeElement)&&document.activeElement.dataset,voir=()=>{store.set('connus',JSON.stringify([...known3]));prefs()},dire=k=>say(MODE[k]||ABOUT[NET[k][0]],5000),
  item=k=>{const b=document.createElement('button'),mien=F.includes(k);b.type='button';b.dataset[mien?'k':'n']=k;b.setAttribute('aria-pressed',mien&&known3.has(k));b.append(ICO(k),nomAct(k));
   b.onclick=()=>{if(!mien&&!user){actes(false);return gate('prefs',null,'Tes activités se gardent dans ton compte.')}if(mien&&known3.has(k)){known3.delete(k);return voir()}known3.add(k);if(!mien)setFavs([...favs(),k]);voir();if(!toutes)dire(k)};return b};
 const L=(toutes?K:F).map(item);if(!toutes&&F.length<K.length){const b=document.createElement('button');b.type='button';b.dataset.autre='';b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>Autre activité';b.onclick=()=>{toutes=true;say('');menuActs();$('acl').querySelector('[data-n]')?.focus({preventScroll:true})};L.push(b)}
 $('acl').replaceChildren(...L);if(ici)L.find(b=>(b.dataset.k||b.dataset.n)===(ici.k||ici.n))?.focus({preventScroll:true})};
let lastF=null;const prefs=()=>{const F=favs(),k0=F.join();pullPace();speedBox();if(k0!==lastF){lastF=k0;menuActs();
  $('pg').replaceChildren(...Object.keys(NET).map(k=>{const b=document.createElement('button');b.type='button';b.dataset.p=k;b.setAttribute('aria-pressed',F.includes(k));b.append(ICO(k),nomAct(k));b.onclick=()=>{const f=favs();setFavs(f.includes(k)?f.filter(x=>x!==k):[...f,k])};return b}));
  for(const k of[...F.filter(k=>ACTS[k]),...Object.keys(ACTS).filter(k=>!F.includes(k))])$('rg').append(document.querySelector(`[data-a=${k}]`))}
 document.querySelectorAll('#chips [data-k]').forEach(b=>b.setAttribute('aria-pressed',known3.has(b.dataset.k)));MESURE.actives(F.filter(k=>known3.has(k)));
 {const on=F.filter(k=>known3.has(k)),s=document.createElement('span');s.textContent=on.length?nomAct(on[0])+(on.length>1?` +${on.length-1}`:''):F.length?'Activités':'Choisir mes activités';if(!on.length)s.innerHTML=AD('activites','t')+s.innerHTML;$('apl').replaceChildren(...(on.length?[ICO(on[0])]:[]),s);$('apl').insertAdjacentHTML('beforeend','<svg class="fl" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>');$('apl').hidden=false}
 $('cc').replaceChildren(...F.filter(k=>C2C[k]&&known3.has(k)).map(k=>{const b=document.createElement('button'),q=document.createElement('button'),d=document.createElement('div');b.dataset.c=k;b.append(ICO(k),CHOISIR[k]?.[0]||'Camptocamp ↗');if(!CHOISIR[k])b.setAttribute('aria-label',`Courses de ${C2C[k][0]} de cette zone sur Camptocamp`);b.onclick=()=>{if(CHOISIR[k])return CHOISIR[k][1]();if(store.get('tutoc2c'))return c2c(k);guide('c2c',k)};q.className='q';q.textContent='?';q.setAttribute('aria-label',`Comprendre les cotations : ${C2C[k][0]}`);q.onclick=()=>guide(k==='escalade'?'grimpe':k);d.append(b,...(k==='para'?[]:[q]));return d}));nets();STA.maj();CO.maj();GLA.maj();ESC.maj();VOL.maj();mirror()};
// Première connexion : le compte n'a pas encore d'activités, on les demande
const welcome=()=>{if(!$('wel').hidden)return;let f=[];$('wo').disabled=true;const end=()=>{$('wel').hidden=true;setFavs(f);if($('kl').hidden)panel('')};
 $('wg').replaceChildren(...Object.keys(NET).map(k=>{const b=document.createElement('button');b.type='button';b.dataset.w=k;b.setAttribute('aria-pressed',false);b.append(ICO(k),nomAct(k));b.onclick=()=>{const on=!f.includes(k);f=on?[...f,k]:f.filter(x=>x!==k);b.setAttribute('aria-pressed',on);$('wo').disabled=!f.length};return b}));
 $('wo').onclick=()=>{end();say('Tes activités sont sous la barre de recherche. Ouvre leur menu pour voir leurs itinéraires connus.',7000)};$('wl').onclick=()=>{f=[];end()};$('wel').hidden=false;$('wel').scrollTop=0};
// Création en deux étapes (1 : activité et priorité ; 2 : nom et dossier), puis édition (0). 3 : réglages rouverts en cours d'édition.
let pick={};
const kind=()=>{const A=ACTS[act];$('ra').hidden=!step;$('rm1').hidden=!!step;document.body.classList.toggle('ask',!!step);$('r1').hidden=step===2;$('r2').hidden=step===1;$('rb').hidden=step!==2;
 $('rt1').textContent=step===3?'Réglages de l’itinéraire':step===2?ACTS[pick.act]?.name||'':'Nouvel itinéraire';$('rn').textContent=step===3?'Appliquer':step===2?'Commencer le tracé':'Continuer';$('rn').disabled=!!step&&!pick.act;
 document.querySelector('[data-m=snap]').textContent=(A||ACTS.rando).on;$('gm').classList.toggle('q',!!A?.voie);document.querySelector('[data-m=road]').hidden=!A?.voie;if(mode==='road'&&!A?.voie)setMode('snap');$('re1').textContent=$('gn').value.trim()||'Itinéraire sans nom';$('re2').textContent=`${(A||ACTS.rando).name} · ${GOALS[goal]}${folders.some(f=>f.id===dos)?' · '+folders.find(f=>f.id===dos).name:''}`;
 document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.g===pick.goal));document.querySelectorAll('[data-a]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.a===pick.act));
 nets();freehand();map.getPane('saved').style.opacity=tracing?.45:1;mirror()};
$('rg').append(...Object.entries(ACTS).map(([k,v])=>{const b=document.createElement('button');b.type='button';b.dataset.a=k;b.append(ICO(k),v.name);b.onclick=()=>{pick.act=k;kind()};return b}));
$('gg').append(...Object.entries(GOALS).map(([k,v])=>{const b=document.createElement('button');b.type='button';b.dataset.g=k;b.textContent=v;b.onclick=()=>{pick.goal=k;kind()};return b}));
// Dossier proposé : celui qui porte le nom de l'activité, sinon celui du dernier itinéraire de cette activité
const usual=k=>folders.find(f=>flat(f.name)===flat(ACTS[k].name))?.id||keyOf(routes.filter(p=>p.act===k).sort((a,b)=>(b.maj||0)-(a.maj||0))[0]||{});
$('rb').onclick=()=>{step=1;kind()};
$('re').onclick=()=>{say('');bubble(null);pick={act,goal,name:$('gn').value};step=3;pickF(dos,'gf','gz');kind();$('ra').scrollTop=0};
$('ra').onsubmit=e=>{e.preventDefault();if(!pick.act)return;
 if(step===1){if(pick.act!==pick.old){pickF(usual(pick.act),'gf','gz');pick.old=pick.act}step=2;return kind()}
 const d=picked('gf','gz');if(d===null)return;const first=step===2,same=pick.act===act&&pick.goal===goal;document.activeElement?.blur();
 if(!first&&wps.length&&(!same||d!==dos||pick.name!==$('gn').value)){const v=$('gn').value;$('gn').value=pick.name;keep();$('gn').value=v}
 act=pick.act;goal=pick.goal;dos=d;store.set('activite',act);store.set('priorite',goal);step=0;
 // Recalcule ce qui suivait le réseau ; ce qui est dessiné à la main ne bouge pas
 const n=same?0:segs.filter(v=>v.snap||v.miss).length;if(n)segs=segs.map(v=>v.snap||v.miss?{snap:true,...voie({wild:v.wild,road:v.road&&ACTS[act].voie}),pts:null}:v);kind();draw();if(n){say('Tracé recalculé.',3000);run()}
 if(act==='raq'&&(first||!same))say('Sentiers d’été : attention aux avalanches.',8000,['Bulletin',()=>bera()])};
new ResizeObserver(()=>document.body.style.setProperty('--rh',$('route').offsetHeight+'px')).observe($('route'));
const trace=on=>{if(on){card(null);sheet(null,true)}tracing=on;if(!on)step=0;kind();$('route').hidden=!on;document.body.classList.toggle('trace',on);map.doubleClickZoom[on?'disable':'enable']();CO.maj();GLA.maj();ESC.maj();VOL.maj();draw()};
// Tout oublier : rien ne reste d'un tracé abandonné ou enregistré
const blank=()=>{VOL.oublier();wps=[];segs=[];past=[];rid=null;act=null;dos='';$('gn').value='';mode='snap'};
const create=()=>{if(full('routes'))return gate('routes',create);MESURE.vu('tra');blank();setMode('snap');pick={act:ACTS[store.get('activite')]?store.get('activite'):null,goal};step=1;trace(true);lists()};
$('rq').onclick=()=>{if(step===3){$('gn').value=pick.name;step=0;return kind()}blank();trace(false);lists()};
$('rx').onclick=()=>{const old=[wps,segs,rid,$('gn').value,act,goal,chg,dos],lost=rid?chg:wps.length>1;say('');blank();trace(false);lists();
 if(lost)say(old[2]?'Modifications abandonnées.':'Tracé abandonné.',7000,['Annuler l’abandon',()=>{if(tracing)return;restore(old);trace(true);lists();run()}])};
const restore=p=>{[wps,segs,rid]=p;$('gn').value=p[3];act=p[4];goal=p[5];chg=p[6];dos=p[7]};
// Le + ouvre un menu : nouvel itinéraire ou itinéraires enregistrés
const menu=on=>{$('menu').hidden=!on;document.body.classList.toggle('menu',on);$('rt').setAttribute('aria-expanded',on);if(on){say('');panel('');seek(false);$('mq').textContent=`(${routes.length})`}};
$('rt').onclick=()=>menu($('menu').hidden);$('veil').onclick=()=>menu(false);$('mn').onclick=()=>{menu(false);create()};$('mk').onclick=()=>{menu(false);tab='i';$('fb').onclick();rub('sav')};
addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
// Aller au profil, à la carte ou à la recherche referme le menu
for(const i of['nav','top'])$(i).addEventListener('click',e=>{if(!$('menu').hidden&&!e.target.closest('#rt'))menu(false)},true);
const setMode=m=>{mode=m;document.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x.dataset.m===m));freehand();draw()};
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{if(three&&b.dataset.m==='free')view3D(false);setMode(b.dataset.m);if(mode==='road')say('Le prochain point sera rejoint par la route. Reviens sur « Sur chemins » quand tu veux.',6000);if(mode==='wild')say('Le tracé passe au plus logique sur le terrain. '+CARE,7000);if(mode==='free'&&wps.length)say('Dessine avec un doigt. Deux doigts pour déplacer la carte.',4000)});
$('ru').onclick=()=>{const p=past.pop();if(p){restore(p);lists();kind();draw();run()}};
const xml=v=>v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[<>&"]/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]));
const nomGpx=n=>(n.replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/\s+/g,' ').trim().slice(0,80).trim()||'Itinéraire')+'.gpx';
const save=(n,g)=>{const file=nomGpx(n);
 if(window.Native)return Native.share(file,g).catch(e=>{if(!/cancel/i.test(e?.message||''))say('Le partage du fichier a échoué.',5000)});
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([g],{type:'application/gpx+xml'}));a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);say('Fichier GPX enregistré dans les téléchargements.',4000)};
// Un fichier GPX : des points, puis une trace par itinéraire
const texteGpx=(name,list,tracks)=>`<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="GROSSECARTE" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${xml(name)}</name><time>${new Date().toISOString()}</time></metadata>\n${list.map(p=>`<wpt lat="${p.lat.toFixed(6)}" lon="${p.lon.toFixed(6)}">${p.alt!=null?`<ele>${p.alt}</ele>`:''}<name>${xml(p.name)}</name>${p.note?`<desc>${xml(p.note)}</desc>`:''}${folderOf(p)?`<type>${xml(folderOf(p).name)}</type>`:''}</wpt>\n`).join('')}${tracks.map(t=>`<trk><name>${xml(t.name)}</name>${t.src?`<desc>${xml(t.src)}</desc>`:''}<type>${xml(t.act==='piste'?'Ski de piste':(ACTS[t.act]||ACTS.rando).name)}</type><trkseg>\n${t.pts.map(p=>`<trkpt lat="${p[0].toFixed(6)}" lon="${p[1].toFixed(6)}">${p[2]!=null?`<ele>${p[2]}</ele>`:''}</trkpt>`).join('\n')}\n</trkseg></trk>\n`).join('')}</gpx>\n`;
const gpx=(name,list,tracks)=>save(name,texteGpx(name,list,tracks));
