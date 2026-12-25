// ---------- Notifications des sorties, page fermée ----------
// L'envoi est fait par un script Google (notifications/Code.js), à la demande de l'auteur d'une sortie. Chacun choisit, groupe par groupe.
const NOTIF=(()=>{
 // Adresse du script. Vide : rien n'est proposé
 const ENVOI='https://script.google.com/macros/s/AKfycbylNPMjelMEKc68vh5niPp-vj_tXJpmh1pyTHqnMqOSIRV2wBPZTeZmZqDUXYWVR7in/exec',HIER=864e5;
 let A=[],lu=false;
 const ici=()=>{try{const o=JSON.parse(store.get('notif')||'null');return o&&o.u===user?.uid?o:null}catch{return null}},garder=t=>store.set('notif',t?JSON.stringify({u:user.uid,t,le:Date.now()}):'');
 // Ce que ce téléphone sait faire : « oui », ou la raison du non
 const etat=()=>window.Native?'appli':!('serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window)?/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1?'iphone':'navigateur':Notification.permission==='denied'?'refus':'oui';
 const DIT={appli:'Pas encore dans l’appli Android. Pour l’instant, l’annonce s’affiche quand tu ouvres l’appli.',iphone:'Sur iPhone, ajoute d’abord GROSSECARTE à l’écran d’accueil : bouton Partager, « Sur l’écran d’accueil ». Puis ouvre-la depuis son icône.',navigateur:'Ce navigateur ne sait pas recevoir de notification.',refus:'Les notifications sont bloquées pour GROSSECARTE. Autorise-les dans les réglages du navigateur, puis reviens ici.'};
 const actif=g=>etat()==='oui'&&Notification.permission==='granted'&&!!ici()&&A.includes(g);
 const changer=async(b,g)=>{const oui=!actif(g);
  // La demande du navigateur doit suivre le geste, avant toute attente
  if(oui&&Notification.permission!=='granted'){b.disabled=true;const p=await Notification.requestPermission();b.disabled=false;if(p!=='granted'){say(p==='denied'?DIT.refus:'Sans ton autorisation, aucune notification ne peut arriver.',6000);return GR.redire()}}
  if(!await GR.outils.faire(b,async()=>{if(oui)garder(await cloud.inscrireAppareil(ici()?.t));await cloud.alerter(g,oui)},e=>{console.warn('notification',e);say('Ce navigateur n’a pas pu s’inscrire aux notifications. Réessaie dans un instant.',6000)}))return;
  A=oui?[...new Set([...A,g])]:A.filter(x=>x!==g);say(oui?'C’est noté : les sorties de ce groupe t’enverront une notification.':'Ce groupe ne t’enverra plus de notification.',4000);GR.redire()};
 // Sur la page du groupe
 const reglage=G=>{if(!ENVOI||!cloud?.alerter||!lu)return[];const e=etat(),on=actif(G.id),t=el('div',{},el('h2',{},'Me prévenir des sorties'),el('p',{className:'so'},e!=='oui'?DIT[e]:on?'Une notification à chaque sortie proposée ou annulée, même page fermée.':'Éteint. Tu verras les sorties en ouvrant GROSSECARTE.'));
  if(e!=='oui')return[el('section',{},...t.childNodes)];const b=el('button',{type:'button',className:'it',role:'switch','aria-checked':String(on),'aria-label':'Me prévenir des sorties',onclick:()=>changer(b,G.id)},el('i',{}));return[el('section',{className:'prt'},t,b)]};
 const compte=async()=>{A=[];lu=false;if(!ENVOI||!user||!cloud?.mesAlertes)return;const u=user.uid;
  try{const v=await cloud.mesAlertes();if(user?.uid!==u)return;A=v.g;lu=true;const o=ici();
   // Une fois par jour, on vérifie l'adresse de cet appareil ; si elle a été oubliée, on la remet
   if(o&&etat()==='oui'&&Notification.permission==='granted'&&(Date.now()-o.le>HIER||!v.j.includes(o.t)))garder(await cloud.inscrireAppareil(o.t))}catch(e){console.warn('notifications',e)}
  if(user?.uid===u)GR.redire()};
 // Rend le nombre de membres prévenus, ou null si l'envoi n'a pas pu se faire. La sortie, elle, est déjà enregistrée
 const envoyer=async(g,s)=>{if(!ENVOI||!cloud?.envoyerAlerte)return null;try{const r=await cloud.envoyerAlerte(ENVOI,g,s);if(!r.ok)console.warn('notification',r.m);return r.ok?r.n:null}catch(e){console.warn('notification',e);return null}};
 const phrase=n=>n>1?`${n} membres ont reçu une notification.`:'1 membre a reçu une notification.';
 // Notification touchée alors que la page est déjà ouverte
 navigator.serviceWorker?.addEventListener('message',e=>{if(/^#sortie=\w+\/\w+$/.test(e.data?.aller||''))location.hash=e.data.aller});
 return{reglage,compte,envoyer,phrase,get appareil(){return ici()?.t}}})();
