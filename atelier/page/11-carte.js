// ---------- Carte ----------
const ZONE=L.latLngBounds([PARTAGE.ZONE.slice(0,2),PARTAGE.ZONE.slice(2)]); // France entière, Alpes suisses et italiennes
let v;try{v=JSON.parse(store.get('view'))}catch{}
if(!v||!ZONE.contains([v[0],v[1]]))v=[45.9237,6.8694,14];
const map=L.map('map',{zoomControl:false,maxBounds:ZONE.pad(.08),maxBoundsViscosity:1,minZoom:6,maxZoom:18}).setView([v[0],v[1]],v[2]);
map.attributionControl.setPrefix(false);
map.createPane('nat').style.zIndex=250;map.createPane('slope').style.zIndex=300;map.createPane('saved').style.zIndex=390;
let nat=[],three=false,gl=null,lock=false;
const layers=()=>{nat.forEach(l=>l.remove());bad=0;
 if(three)return;
 const pose=(shape,f)=>new Clipped({pane:'nat',shape,url:f.url||(()=>''),paint:peint(f),maxNativeZoom:(f.url?f:NEIGE).max,maxZoom:18,attribution:(f.url?f:NEIGE).credit}).addTo(map);nat=unis()?[pose('',fondDe('fr'))]:Object.keys(PAYS).map(c=>pose(c,fondDe(c)))};
const slopes=new Clipped({pane:'slope',shape:'fr',quiet:true,url:wmts(G+'SLOPES.MOUNTAIN','png',0),maxNativeZoom:16,maxZoom:18,minZoom:10,opacity:.55});

const paysDe=()=>{const p=map.getCenter(),x=norm([p.lng,p.lat]);return Object.keys(PAYS).find(c=>inside(SHAPES[c],...x))||''};
// Le satellite d'hiver ne couvre que les Alpes : ailleurs, le même fond montre les photos aériennes d'été
const neigeIci=()=>{const p=map.getCenter();return map.getZoom()<9||auxAlpes(...norm([p.lng,p.lat]))};
const what=()=>{const c=paysDe(),f=c&&fondDe(c),s=!c?unis()?'Satellite Sentinel-2':'Hors zone':three&&f.relief?f.relief[ECH.n][2]:f.dit?f.dit(map.getZoom()):f.g==='hiver'?neigeIci()?'Satellite Sentinel-2':'Photo aérienne IGN':f.n;
 $('info').textContent=s;Promise.resolve().then(()=>dater())};
// Coordonnées du point blanc au centre, et longueur que représente la petite barre (64 pixels au plus)
const aim=()=>{const p=map.getCenter(),m=64*40075016.7*Math.cos(p.lat*Math.PI/180)/256/2**map.getZoom(),u=10**Math.floor(Math.log10(m)),d=[5,2,1].find(v=>v*u<=m)*u;$('gps').textContent=p.lat.toFixed(5)+', '+p.lng.toFixed(5);$('ed').textContent=d>=1000?d/1000+' km':d+' m';$('ec').style.width=64*d/m+'px'};map.on('move zoom',aim);aim();
map.on('moveend',()=>{const p=map.getCenter();store.set('view',JSON.stringify([p.lat,p.lng,map.getZoom()]));what()});
layers();what();

// ---------- Commandes ----------
$('zi').onclick=()=>map.zoomIn();$('zo').onclick=()=>map.zoomOut();
$('sl').onclick=()=>{const on=!map.hasLayer(slopes);on?slopes.addTo(map):slopes.remove();$('sl').setAttribute('aria-pressed',on);$('po').hidden=!on;compte();mirror();store.set('pentes',on?'1':'');legendeP();if(on)MESURE.vu('pen');if(on)say('Pentes : couche IGN, France uniquement.',4000)};
// Les couleurs de la couche de l'IGN, d'après sa légende officielle. Elle ne dit rien sous 30°
const legendeP=()=>{const on=map.hasLayer(slopes);$('pgs').hidden=!on;$('pgl').hidden=!on||map.getZoom()<10};map.on('zoomend',legendeP);
for(const i of['pgl','pgs'])$(i).innerHTML=[['#f1e70b','30 à 35°'],['#f86f21','35 à 40°'],['#f80000','40 à 45°'],['#cb87ba','plus de 45°']].map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('');
// Le chiffre sur le bouton : ce qui est posé par-dessus la carte, pentes, avalanche et refuges
const compte=()=>{const n=['sl','bv','ri'].filter(k=>$(k).getAttribute('aria-pressed')==='true').length;$('opn').textContent=n;$('opn').hidden=!n;$('op').setAttribute('aria-label',n?`Fond de carte, ${n} par-dessus`:'Fond de carte')};
$('so').oninput=e=>{slopes.setOpacity(e.target.value/100);mirror()};
// Panneau : une ligne pour changer partout d'un coup, puis chaque pays avec ses cartes et ses satellites
const PARTOUT_A=(c,g)=>Object.values(PAYS[c].o).some(f=>f.g===g); // ce pays propose-t-il ce genre de fond ?
const ETE={ete:'Satellite été',hiver:'Satellite hiver'},PARTOUT={ete:['Photo','sat'],carte:['Carte','topo'],hiver:['Hiver','neige']};
{const D=(t,o={},...c)=>{const e=Object.assign(document.createElement(t),o);e.append(...c);return e};
 const vue=(c,k)=>{const P=PAYS[c],f=P.o[k],i=new Image(),v=f.g==='hiver'?P.o.sat:f,z=Math.min(13,v.max),d=13-z;i.loading='lazy';i.alt='';i.className=f.g==='hiver'?k:'';i.src=v.url({z,x:P.ou[0]>>d,y:P.ou[1]>>d});return i};
 const bouton=(c,k)=>{const b=D('button',{type:'button',onclick:()=>{choix[c]=k;fond(true)}},vue(c,k),D('span',{textContent:PAYS[c].o[k].n}));b.dataset.f=k;b.dataset.c=c;return b};
 const rang=(c,g)=>Object.keys(PAYS[c].o).filter(k=>PAYS[c].o[k].g===g).map(k=>bouton(c,k)),groupe=(c,t,g)=>{const e=D('div',{className:'fg'},D('h4',{textContent:t}),D('div',{className:'fr'},...rang(c,g)));e.setAttribute('role','group');e.setAttribute('aria-label',`${PAYS[c].nom}, ${t.toLowerCase()}`);return e};
 $('ft').append(...Object.entries(PARTOUT).map(([g,[t,k]])=>{const b=D('button',{type:'button',onclick:()=>{for(const c in PAYS)choix[c]=PAYS[c].o[k]?k:'sat';fond(true)}},vue('fr',k),D('span',{textContent:t}));b.dataset.g=g;return b}));
 $('fpl').onclick=()=>{const o=$('fc').hidden;$('fc').hidden=!o;$('fpl').setAttribute('aria-expanded',o);if(o)$('fpl').scrollIntoView({block:'start'})};
 $('fc').append(...Object.keys(PAYS).map(c=>D('section',{},D('h3',{textContent:PAYS[c].nom}),groupe(c,'Cartes','carte'),D('div',{className:'fs'},...Object.entries(ETE).map(([g,t])=>PARTOUT_A(c,g)?groupe(c,c==='fr'&&g==='hiver'?t+' (Alpes)':t,g):'')))))}
const fond=on=>{document.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===choix[b.dataset.c]));document.querySelectorAll('[data-g]').forEach(b=>b.setAttribute('aria-pressed',Object.keys(PAYS).every(c=>fondDe(c).g===b.dataset.g||!PARTOUT_A(c,b.dataset.g))));if(!on)return;if(Object.keys(PAYS).some(c=>fondDe(c).g!=='carte'))MESURE.vu('sat');store.set('fonds',JSON.stringify(choix));redo();if(on!=='date'&&hiverDe('fr')&&!neigeIci())say('Le satellite hiver couvre seulement les Alpes. Ici, tu vois les photos aériennes d’été.',6000)};
const redo=()=>{layers();what();if(gl){for(const k of['fond','loin'])gl.getSource(k)?.setTiles([tile3(k)]);if(gl.getSource('dem'))finesse();mirror()}};fond();
// FICHE : [clé, de quoi la rouvrir] pour la fiche montrée dans #kl. LIEU change quand l'appli emmène la carte ailleurs : « retour » y ramène (54-retour.js)
let FICHE=null,LIEU=0,lieux0=0;const partirVers=()=>{LIEU=++lieux0};
// Un bouton attend un second appui : de quoi l'annuler. Rend la fonction, à appeler aussi au second appui
let ARME=null;const armer=(f,ms)=>{ARME?.();const g=ARME=()=>{clearTimeout(t);if(ARME===g)ARME=null;f()},t=setTimeout(g,ms)};
let auPanneau=null;const panel=n=>{auPanneau?.();FICHE=null;actes(false);document.body.classList.remove('skv');$('kl').hidden=true;$('kl').classList.remove('long','haut');$('set').hidden=n!=='set';$('mas').hidden=n!=='mas';$('mb').setAttribute('aria-expanded',n==='mas');$('op').setAttribute('aria-expanded',n==='set');$('prof').hidden=n!=='fo';$(n==='fo'?'fb':'cb').setAttribute('aria-current','page');$(n==='fo'?'cb':'fb').removeAttribute('aria-current');if(n)seek(false);document.body.classList.toggle('save',n==='fo')};
const seek=on=>{document.body.classList.toggle('seek',on);if(on){if(!$('set').hidden||!$('mas').hidden)panel('')}else{$('res').textContent='';$('q').blur()}};
$('q').onfocus=()=>{seek(true);if($('q').value.trim())$('q').select()};$('qx').onclick=()=>{$('q').value='';turnQ++;clearTimeout(wt);seek(false)};$('cb').onclick=$('opx').onclick=()=>panel('');
// Les activités : une seule pastille, son menu montre ou cache les itinéraires de chacune
let toutes=false;const actes=o=>{if(o&&$('acl').hidden){toutes=!favs().length;if(toutes)say('');menuActs()}$('acl').hidden=!o;$('apl').setAttribute('aria-expanded',o)};$('apl').onclick=()=>{const o=$('acl').hidden;panel('');actes(o)};
for(const[b,p]of[['op','set'],['mb','mas']])$(b).onclick=()=>{if($(p).hidden)say('');panel($(p).hidden?p:'')};
let shut=false,klSeul=false;map.on('click',()=>{if(document.body.classList.contains('iso')){shut=true;klSeul=false;return}klSeul=!$('kl').hidden&&$('set').hidden&&$('mas').hidden&&$('prof').hidden&&$('sv').hidden&&!$('res').textContent;shut=!$('kl').hidden||!$('set').hidden||!$('mas').hidden||!$('prof').hidden||!$('sv').hidden||!!$('res').textContent;panel('');sheet(null,true);seek(false)});
$('k').value=key===SHARED?'':key;$('k').onchange=e=>{key=e.target.value.trim()||SHARED;store.set('key',key===SHARED?'':key);say('');layers()};

