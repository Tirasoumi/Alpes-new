# Tirer vers le bas, en haut d'une page, pour la relire : groupes, sorties, classement. La page « Suivi de l'appli » est dans t94. Base factice et groupes de t90
import os
ICI=os.path.dirname(os.path.abspath(__file__));CORPS='''
    pg.clock.resume();cdp=c.new_cdp_session(pg)
    def tirer(de=200,n=170,dx=0,lache=True,photo=None):
      E=lambda t,P:cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':P});E('touchStart',[{'x':200,'y':de}])
      for i in range(1,13):E('touchMove',[{'x':200+dx*i/12,'y':de+n*i/12}]);pg.wait_for_timeout(16)
      if photo:ph(photo)
      if lache:E('touchEnd',[]);pg.wait_for_timeout(250)
    def lu():pg.wait_for_function("document.querySelector('#raf').hidden",timeout=6000)
    titre=lambda:pg.inner_text('#gdh');rond=lambda:not pg.evaluate("document.querySelector('#raf').hidden");neuf=lambda g,n:pg.evaluate("([g,n])=>{const d=JSON.parse(localStorage.zG);d.G[g]={...d.G.an,nom:n};localStorage.zG=JSON.stringify(d)}",[g,n])
    mes();neuf('g2','Les Rouleuses');pg.wait_for_timeout(300);egal('pas encore relu','Les Rouleuses' in noms(),False)
    tirer(n=60);egal('geste trop court : rien',(rond(),'Les Rouleuses' in noms()),(False,False));tirer(n=170,dx=260);egal('geste de côté : rien',(rond(),'Les Rouleuses' in noms()),(False,False));tirer(de=500,n=-200);egal('vers le haut : rien',rond(),False);pg.evaluate('gd.scrollTop=0')
    tirer(n=80,photo='debut');tirer(photo='tirer');egal('relecture montrée',rond(),True);lu();egal('groupes relus','Les Rouleuses' in noms(),True);ph('relu')
    c.set_offline(True);neuf('g3','Hors réseau');tirer();egal('sans réseau',(rond(),'Hors réseau' in noms()),(False,False));dit('sans réseau : dit',msg(),'Pas de réseau');c.set_offline(False)
    bt('Les Rouleurs').click();pg.wait_for_timeout(700);pg.evaluate('gd.scrollTop=0');tirer();lu();dit('groupe relu',gd(),'Les Rouleurs','Sorties à venir','Col du Galibier')
    bt('Voir le classement').click();pg.wait_for_timeout(400);cl=titre();pg.evaluate("window.zR=0;const r=Cloud.resultats;Cloud.resultats=(...a)=>{window.zR++;return r?r(...a):[]}");pg.evaluate('gd.scrollTop=0');tirer();lu();egal('classement relu',pg.evaluate('zR')>0,True);egal('toujours le classement',titre(),cl)
    pg.evaluate('retour()');pg.wait_for_timeout(300);egal('retour au groupe',titre(),'Les Rouleurs')
    bt('Voir les sorties passées').click();pg.wait_for_timeout(300);tirer();lu();egal('sorties passées relues',titre(),'Sorties passées');pg.evaluate('retour()')
    bt('Proposer une sortie').click();pg.wait_for_timeout(300);k=titre();tirer();egal('jamais pendant qu’on écrit',(rond(),titre()),(False,k));c.close()
print('errors',er)
'''
exec(open(os.path.join(ICI,'t90.py')).read().split('    # Huit jours')[0].replace('/t90-','/t104-')+CORPS)
