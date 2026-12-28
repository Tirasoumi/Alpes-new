// Dates de gardiennage lues dans les fiches des refuges (SAISONS, dans 32-refuges.js) : phrase, puis ce qu'on doit en conclure à telle date
//   node atelier/tests/saisons.mjs      « ? » : on ne sait pas, et l'appli doit le dire
import fs from 'node:fs';
const F=fs.readFileSync(new URL('../page/32-refuges.js',import.meta.url),'utf8'),S=new Function(F.slice(F.indexOf('const SAISONS='),F.indexOf('// Met en avant'))+';return SAISONS')();
const er=[];
const t=(txt,D,sur=false)=>{const r=Object.entries(D).map(([d,w])=>{const[m,j]=d.split('-');const q=S([[txt,sur]],new Date(2026,m-1,+j,12));if(q.s!==(w==='?'?null:w))er.push([txt.slice(0,70),d,q.s,w])});};
t('Gardé de mi-juin à mi-septembre. Demi-pension.',{'12-27':'h','7-20':'g','6-15':'?','9-15':'?','5-30':'h','10-1':'h'});
t('Gardé du 15 juin au 15 septembre',{'6-14':'?','6-25':'g','12-1':'h'});
t('Le refuge est gardé de mi-février à début mai et de mi-juin à fin septembre.',{'3-10':'g','5-25':'h','7-1':'g','12-27':'h','2-15':'?'});
t('Période de gardiennage : du 01/06/2026 au 30/09/2026',{'6-2':'g','5-30':'h','12-27':'h'});
t("Refuge d'hiver ouvert d'octobre à mai",{'12-27':'h','7-15':'?'});
t('Non gardé de octobre à mai.',{'12-27':'h'});
t("Hors période de gardiennage (d'octobre à mai), un local de 12 places.",{'12-27':'h'});
t("Fermé d'octobre à mai",{'12-27':'h'});
t("Le local d'hiver est fermé de juin à septembre",{'7-15':'g'});
t('Gardé en été',{'12-27':'h','7-20':'g','6-10':'?'});t("Gardé l'été et au printemps",{'12-27':'h','3-1':'?','4-20':'g'});
t("Gardé toute l'année",{'12-27':'g'});t("Ouvert toute l'année",{'12-27':'?'});t("Refuge non gardé toute l'année",{'12-27':'?'});
t("Route fermée de novembre à mai",{'12-27':'?'});t("Accès en 4x4 réglementé juillet et août",{'7-10':'?'});t("Travaux de juin à août 2024",{'7-10':'?'});
t("Gardé du 20 décembre au 10 mai et du 10 juin au 25 septembre",{'1-15':'g','5-30':'h','12-24':'?','12-29':'g'});
t("Gardé de juin à septembre, le reste de l'année un refuge d'hiver de 20 places est ouvert",{'12-27':'h','7-20':'g'});
t("Pas d'eau de octobre à mai",{'12-27':'?'});t('Refuge gardé. Source tarie de juillet à septembre',{'8-1':'?'});
t('Refuge gardé 1ère quinzaine de mars à fin mai',{'12-27':'h'});
t('Gardé les week-ends de mai à juin et tous les jours de juillet à août.',{'12-27':'h','5-20':'?','7-20':'g'});
// Phrases de vraies fiches de Refuges.info
t('Ouverture sans gardiennage : du 1er octobre au 15 mars et du 20 avril au 15 juin (14 places)\nGardiennage : 15 mars au 20 avril et du 15 juin au 30 septembre',{'12-28':'h','4-1':'g','8-1':'g'});
t("*Ouverture d'été :*\n - Du 1er Juin au 30 Septembre.\n\n*Ouverture d'hiver le WE :*\n - Du 1er Mars au 31 Mai\n\n*Fermeture refuge (local hiver ouvert) :*\n - Du 16 Novembre à Fin Février.",{'12-28':'h','8-1':'g','4-10':'?'});
t('Dates de gardiennage 2027 :\n\n-PRINTEMPS : \n\n-Jeudi 11 Mars au dimanche 9 Mai.\n\nPour la période estivale:\n\n-Vendredi 18 Juin au dimanche 12 Septembre.',{'12-28':'h','4-10':'g','6-1':'h','8-1':'g'});
t("Gardée de fin juin à septembre, puis l'hiver pour le ski-alpinisme.",{'12-28':'?','8-1':'g','11-10':'h'});
t('Gardienné de début juillet à fin septembre',{'12-28':'h','8-1':'g'});
t('période de gardiennage : mars/avril et 20 juin - 15 octobre',{'12-28':'h','3-25':'g','8-1':'g'});
t('Ouvert dès fin mars jusqu‘à début mai et dès juin jusqu‘en septembre.',{'12-28':'h','4-10':'g','8-1':'g'});
t('Pour info, le refuge sera à nouveau gardé du 9 Janvier au 13 mars 2027 puis à partir de mi-juin',{'12-28':'h','2-1':'g','8-1':'?'});
t('Ouverture hivernale du 26 décembre 2026 au 11 avril 2027',{'12-10':'h','12-28':'g','2-1':'g','8-1':'?'});
t('Il est gardé pendant toutes les vacances de noël puis sur réservation',{'12-28':'?'});
const c=(x,D)=>t(x,D,true);c('Période estivale ',{'12-27':'h'});c("Période d'ouverture du train. ",{'12-27':'?'});c('Week end de mai et juin selon la météo\nEn continu de juin à fin septembre',{'12-27':'h','7-20':'g'});
c('###Hiver\nFin décembre à fin mars\n\n###Été\nDébut juin à fin septembre',{'1-20':'g','12-27':'?','5-10':'h','7-20':'g','11-1':'h'});c("Abri ouvert toute l'année.",{'12-27':'?'});c('Gardien du refuge : X et Y',{'12-27':'?'});c('Printemps et été',{'12-27':'h'});c('Mi-juin fin à septembre hiver sur demande',{'12-27':'?'});c("Saison d'été et d'hiver (ouverture de la station)",{'12-27':'?'});c('Fin juin - début septembre',{'12-27':'h','7-20':'g'});c('De la mi-juin à la mi-septembre',{'12-27':'h','7-1':'g'});c('Début décembre à fin avril, début mai',{'12-27':'g','5-5':'?','6-20':'h'});c("Le gardiennage a lieu en général de début juin à fin septembre.\nD'octobre à mai le chalet est fermé",{'12-27':'h','7-20':'g'});
console.log('errors',er);
process.exit(er.length?1:0);
