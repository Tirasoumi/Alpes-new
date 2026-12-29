// ---------- « Retour » : revenir à l'action d'avant ----------
// L'appli tient le chemin des écrans : E, le dernier est celui qu'on voit. Chaque écran est une liste de couches (C), et de quoi le rouvrir.
// Ouvrir ajoute un écran, fermer retire ce qui est fermé, revenir de soi-même à l'écran d'avant y ramène : pas de boucle.
// Une fiche nouvelle dans #kl : poser FICHE=[clé, de quoi la rouvrir] après panel(''). Une carte qui part ailleurs sans fiche : partirVers() avant de fermer.
const RETOUR=(()=>{let E=[],muet=false;const vu=i=>!$(i).hidden,genre=c=>c.split(' ')[0],MAX=25;
 // De passage : on n'y revient pas une fois le choix fait
 const PASSAGE=new Set(['menu','acl','set','mas','ig','pano','lecture','choix']);
 const PLEIN=new Set(['kl','sv','pin','prof','gd','tra']);
 const etat=()=>{const C=[],q=map.getCenter(),o={vue:[q.lat,q.lng,map.getZoom()],p0:past.length,lieu:LIEU},si=(x,c)=>{if(x)C.push(c);return x};
  si(LIEU,'lieu '+LIEU);si(three,'3d');si(vu('rdb'),'rdb '+$('rdb').dataset.n);si(tracing,'tra');
  if(si(vu('prof'),`prof ${here||''} ${here==='sav'?tab+' '+(openF===null?'*':openF):''}`))o.prof={here,tab,openF,h:$('prof').scrollTop};
  if(si(vu('kl'),'kl '+(FICHE?.[0]||'?')))o.kl={f:FICHE?.[1],h:$('kl').scrollTop,o:$('kl').querySelector('.on [aria-selected=true]')?.dataset.o};
  if(o.kl?.o)C.push('vue '+o.kl.o);
  if(si(look&&vu('sv'),'sv '+(look?.known?.id||look?.id)))o.sv=look;
  si(look&&vu('sv')&&FT.o!=='d','svo '+FT.o);
  if(si(cur,'pin '+cur?.id))o.pin=cur;
  if(si(document.body.classList.contains('seek')||$('res').textContent,'seek'))o.seek=$('q').value;
  si(LECTURE,'lecture');si(PISTER.attend,'choix '+PISTER.attend);
  for(const i of['set','mas','acl','menu','ig','pano'])si(vu(i),i);
  if(si(vu('gd')&&NOW,'gd'))o.gd={now:NOW,gh:[...GH],h:$('gd').scrollTop};
  o.C=C;o.k=C.join('|');return o};
 const fin=()=>E[E.length-1],dans=(A,B)=>A.every(c=>B.includes(c)),genres=e=>e.C.map(genre);
 // Compare l'écran au dernier connu. Le repère de rendez-vous se place sans quitter le formulaire : rien à noter
 const voir=()=>{if(muet||vu('vis'))return;const n=etat(),c=fin();if(!c)return void E.push(n);if(n.k===c.k||n.C.filter(x=>genre(x)!=='vue').join('|')===c.k){n.p0=c.p0;E[E.length-1]=n;return}ARME?.();
  // Fermé : on oublie ce qui l'était au-dessus. Ouvert : l'écran s'ajoute, sauf si c'est celui d'où l'on vient
  const la=i=>{n.p0=E[i].p0;E.length=i;E.push(n)},trouve=()=>E.findLastIndex(e=>e.k===n.k),ferme=dans(n.C,c.C),vide=!n.C.some(x=>PLEIN.has(genre(x)));
  if(ferme&&c.C.some(x=>!n.C.includes(x)&&!PASSAGE.has(genre(x)))){const i=trouve();if(i>=0)return void la(i);// Le bandeau d'une sortie reste affiché : la page d'où il vient aussi
   const parti=c.C.filter(x=>!n.C.includes(x)),bandeau=n.C.some(x=>genre(x)==='rdb');while(E.length&&(bandeau?fin().C.some(x=>parti.includes(x)):!dans(genres(fin()),genres(n))))E.pop()}
  else{while(E.length&&fin().C.some(x=>PASSAGE.has(genre(x))&&!n.C.includes(x)))E.pop();const i=trouve();if(i>=0&&(i>=E.length-2||ferme&&vide))return void la(i)}
  if(fin()?.k!==n.k)E.push(n);if(E.length>MAX)E.shift()};
 // ----- Aller d'un écran à l'autre -----
 const fiches=()=>{panel('');document.body.classList.toggle('pin',!!cur||!!look)},FERMER={gd:()=>close(),pano:()=>CIM.fermer(),ig:()=>importer(false),menu:()=>menu(false),acl:()=>actes(false),set:fiches,mas:fiches,choix:()=>PISTER.renoncer(),lecture:()=>{openKn.n++;LECTURE=0;say('')},seek:()=>seek(false),pin:()=>card(null),sv:()=>sheet(null,true),svo:()=>FT.onglet('d'),kl:fiches,vue:()=>{},prof:fiches,tra:()=>$(step===1?'rq':'rx').click(),rdb:()=>$('rdx').click(),lieu:()=>{},'3d':()=>view3D(false)};
 // Rouvre une couche. Faux si ce qu'elle montrait n'existe plus
 const OUVRIR={'3d':()=>true,lieu:()=>true,rdb:()=>true,tra:()=>false,choix:()=>false,lecture:()=>false,ig:()=>false,pano:()=>false,
  set:()=>{panel('set');return true},mas:()=>{panel('mas');return true},menu:()=>{menu(true);return true},acl:()=>{panel('');actes(true);return true},
  prof:({prof:p})=>{if(p.openF&&!folders.some(f=>f.id===p.openF))return false;panel('fo');openF=p.openF;tab=p.tab;rub(p.here);shelf();$('prof').scrollTop=p.h;return true},
  kl:({kl:f})=>{if(!f.f)return false;f.f();if(f.o)$('kl').querySelector(`.on [data-o="${f.o}"]`)?.click();$('kl').scrollTop=f.h;return vu('kl')},
  vue:({kl:f})=>{const b=$('kl').querySelector(`.on [data-o="${f.o}"]`);if(b?.getAttribute('aria-selected')==='false')b.click();$('kl').scrollTop=f.h;return!!b},
  sv:({sv})=>{const p=sv.known?sv:trajet(sv.id);if(p)sheet(p);return!!p},
  svo:({C})=>{FT.onglet(C.find(x=>genre(x)==='svo').slice(4));return true},
  pin:({pin})=>{const p=pts.find(x=>x.id===pin.id)||(pin.maj?null:pin);if(p)card(p);return!!p},
  seek:({seek:t})=>{$('q').value=t;seek(true);lookup(true);return true},
  // Une page d'un groupe attend que le groupe soit relu
  gd:({gd:g})=>{const m=/^groupe (\S+) ./.exec(g.now[0]);retro=true;try{m?GR.puis(m[1],g.now[1]):g.now[1]()}finally{retro=false}GH.splice(0,GH.length,...g.gh);$('gd').scrollTop=g.h;return vu('gd')}};
 // Un écran qui n'existe plus est sauté
 const aller=k=>{const t=E[k]||{C:[],k:'',lieu:0};muet=true;let att=null,ok=true;try{const c=etat(),ski=x=>x.startsWith('kl aller');
   for(const x of[...c.C].reverse())if(!t.C.includes(x)&&etat().C.includes(x))FERMER[genre(x)]();
   if(c.C.some(ski)&&!t.C.some(x=>ski(x)||/^choix/.test(x)))PISTER.quitter();
   LIEU=t.lieu;if(t.C.includes('3d')&&!three)att=view3D(true);
   let neuf=t.lieu!==c.lieu;const V=etat().C;for(const x of t.C)if(ok&&!V.includes(x)&&x!=='3d'&&!x.startsWith('lieu')&&genre(x)!=='rdb'){neuf=true;ok=OUVRIR[genre(x)](t)!==false}
   if(neuf&&t.vue)map.setView([t.vue[0],t.vue[1]],t.vue[2],{animate:false})}
  catch(e){console.warn('retour',e);ok=false}
  // S'il n'est pas revenu tel quel, on le retire : chaque retour avance, jamais de boucle
  E.length=Math.max(0,k);const poser=()=>{muet=false;const n=etat();if(t.k===n.k&&k>=0){n.p0=t.p0;E.push(n)}else voir()};
  if(!ok&&k>0)return aller(k-1);att?att.then(poser,poser):poser()};
 // Ce qui se défait sans changer d'écran : une bulle, une question, le dernier point d'un tracé, la page d'avant
 const pas1=()=>{const hit=i=>()=>$(i).click(),C=fin().C,haut=C[C.length-1];if(ARME)return ARME;if(vu('vis'))return hit('via');if(vu('mjp'))return hit('mjn');if(bub)return()=>bubble(null);if(vu('gt'))return hit('gtl');
  if(vu('pano')&&CIM.couches>1)return CIM.reculer;if(vu('gd'))return SUI.oter||(GH.length?reculer:null);if(vu('wel'))return hit('wl');if(vu('cch'))return()=>SAISON.fermer();
  if(haut==='tra'){if(step===3)return hit('rq');if(step===2)return hit('rb');if(!step){if(past.length>fin().p0)return hit('ru');
    const avant=E[E.length-2];if(!avant?.C.includes('tra')&&!wps.length&&!rid&&pick.act)return()=>{step=2;kind()}}}
  if(haut&&genre(haut)==='rdb'){const o=document.querySelector('.gmb.lieu .ote:not([hidden])');if(o)return()=>o.previousSibling.click()}return null};
 const retour=()=>{if(vu('sec'))return false;voir();const f=pas1();if(f){f();voir();return true}
  if(!fin().C.length&&E.length<2)return false;let k=E.length-2;
  // Quitter un tracé : l'écran d'avant le tracé
  const C=fin().C;if(C[C.length-1]==='tra'&&!E[k]?.k.includes('tra'))k=E.findLastIndex(e=>!e.C.includes('tra'));
  aller(k);return true};
 // ----- Ce qui change à l'écran -----
 const guet=new MutationObserver(voir);for(const i of['kl','set','mas','prof','gd','sv','pin','acl','menu','ig','pano','vis','rdb','route','gl'])guet.observe($(i),{attributes:true,attributeFilter:['hidden']});
 for(const i of['kl','fo','si','gdb','res'])guet.observe($(i),{childList:true});guet.observe($('kl'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','aria-selected']});guet.observe($('sot'),{subtree:true,attributes:true,attributeFilter:['aria-selected']});guet.observe($('prb'),{attributes:true,attributeFilter:['hidden']});guet.observe(document.body,{attributes:true,attributeFilter:['class']});
 // Avant chaque toucher, on retient où en est la lecture
 for(const t of['pointerdown','click'])addEventListener(t,voir,true);
 return{retour,voir,get pas(){return E.length},
  // Revient à la page (`ou`) d'où cette couche est venue. Faux si elle est oubliée
  avant:(c,ou)=>{voir();const x=fin().C.find(x=>genre(x)===c),i=E.findLastIndex(e=>!e.C.includes(x));if(!x||i<0||!genres(E[i]).includes(ou))return false;aller(i);return true},
  lu:oui=>{if(!oui){const c=fin(),seul=c?.C[c.C.length-1]==='lecture';if(seul&&E.length>1){const m=$('msg').textContent;aller(E.length-2);if(m&&$('msg').hidden)say(m,4000);LECTURE=0;return}LECTURE=0}voir()},
  // Nombre de retours possibles, pour le navigateur
  get couches(){return Math.min(30,E.reduce((n,e)=>n+1+(e.gd?.gh.length||0),0)+(vu('gd')?GH.length+(SUI.oter?1:0):0)+(bub?1:0)+(ARME?1:0)+(vu('pano')?CIM.couches:0)+['vis','gt','wel','cch','mjp'].filter(vu).length+(tracing?past.length+3:0))}}})();
// Le bouton d'Android appelle retour() ; faux s'il n'y a rien à défaire, l'appli passe alors en arrière-plan
window.retour=RETOUR.retour;
// Dans un navigateur, le bouton retour du téléphone suit l'historique de la page : on y tient une entrée par retour possible.
// Elles sont posées au moment d'un toucher, sinon Chrome les ignore.
if(!window.Native&&!window.Capacitor?.isNativePlatform?.()){let hn=history.state?.n||0,sors=false;
 const garde=()=>setTimeout(()=>{for(const but=RETOUR.couches+2;hn<but;)history.pushState({n:++hn},'')},60);for(const t of['click','pointerup'])addEventListener(t,garde,true);
 addEventListener('popstate',e=>{const n=e.state?.n||0,arriere=n<hn;hn=n;if(sors){sors=false;return}if(!arriere||window.retour())return;say('Appuie encore sur retour pour quitter.',3500);if(hn){sors=true;history.go(-hn)}})}
