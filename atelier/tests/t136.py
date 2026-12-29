# Reconnaître les sommets : les noms se calent tout seuls sur les crêtes de l'image, malgré une boussole fausse qui dérive et un grand-angle inconnu ; jamais sur une image qui ne montre pas ces crêtes
import os,sys
ICI=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(ICI,'t113.py')).read().split('\nwith sync_playwright')[0])
import base64
D=np.pi/180;G=np.random.default_rng(3)
PICS=[(f'Pic {i}',LA+d*math.cos(a*D)/111195,LO+d*math.sin(a*D)/k,int(1500+d*.13+G.uniform(-250,450))) for i,(a,d) in enumerate((a+G.uniform(-4,4),G.uniform(4000,11000)) for a in range(0,360,11))]
def horizon():
  A=np.arange(0,360,.1)*D;d=np.arange(100,14000,20.);X=np.sin(A)[:,None]*d;Y=np.cos(A)[:,None]*d;h=np.full(X.shape,1000.)
  for _,a,o,s in PICS:h=np.maximum(h,s-np.hypot(Y-(a-LA)*111195,X-(o-LO)*k)*.9)
  return np.arctan((h-1002)/d-d*.87/(2*6371008)).max(1)
HZ=horizon();TX=G.normal(0,22,(400,720))
def photo(cap,penche,roulis,large=92,faux=0,W=540,H=960):
  F=H/2/math.tan(large*D/2);x,y=np.meshgrid(np.arange(W)+.5-W/2,H/2-np.arange(H)-.5);c,s=math.cos(roulis*D),math.sin(roulis*D);u=(x*c-y*s)/F;v=(x*s+y*c)/F;ce,se=math.cos(penche*D),math.sin(penche*D);f=ce-v*se;z=se+v*ce
  az=(np.arctan2(u,f)/D+cap)%360;el=np.arctan2(z,np.hypot(u,f));sol=el<(np.zeros_like(el) if faux else np.interp(az,np.arange(0,360,.1),HZ,period=360))
  I=np.dstack([110+60*(1-y/H),170+30*(1-y/H),np.full_like(y,240)]);n=TX[((el+90)/.5).astype(int)%400,(az/.5).astype(int)%720];I[sol]=np.clip(120+n[sol],0,255)[:,None];q=io.BytesIO();Image.fromarray(np.clip(I+G.normal(0,2,I.shape),0,255).astype('uint8')).save(q,'JPEG',quality=88);return'data:image/jpeg;base64,'+base64.b64encode(q.getvalue()).decode()
CAMERA="""navigator.mediaDevices.getUserMedia=async()=>{const c=document.createElement('canvas');c.width=540;c.height=960;const g=c.getContext('2d',{alpha:false});setInterval(()=>{if(window.IMG)g.drawImage(IMG,0,0)},50);return c.captureStream(20)}"""
# cap vrai, erreur de la boussole ; l'autre capteur part de n'importe où
CAPTEURS="""()=>{window.S={v:0,e:0,on:true};setInterval(()=>{if(S.on)for(const[t,c]of[['deviceorientation',S.v-77],['deviceorientationabsolute',S.v-3.27+S.e]])dispatchEvent(Object.assign(new Event(t),{alpha:(720-c)%360,beta:90,gamma:0}))},16)}"""
with sync_playwright() as p:
  b=p.chromium.launch(executable_path=os.environ.get('CHROME','/usr/bin/google-chrome'),args=['--no-sandbox'])
  for TH,W,HA in(('jour',390,800),('nuit',360,640)):
    def neuf():
      global c,pg
      c=b.new_context(viewport={'width':W,'height':HA},has_touch=True,device_scale_factor=1,permissions=['geolocation','camera'],service_workers='block',geolocation={'latitude':LA,'longitude':LO,'accuracy':8});pg=c.new_page();pg.set_default_timeout(8000);pg.on('pageerror',lambda e:er.append(str(e)));pg.add_init_script(MOCK);pg.add_init_script(CAMERA);pg.route(re.compile('^https'),rt2)
      pg.goto('http://localhost:8124/version.json');pg.evaluate("([t,v])=>{localStorage['alpes.theme']=t;localStorage['alpes.view']=v;localStorage['alpes.pos.dem']='9'}",[TH,f'[{LA},{LO},13]']);pg.goto('http://localhost:8124/index.html');pg.wait_for_timeout(1500);pg.evaluate(CAPTEURS)
    def voir(v,e,**o):pg.evaluate("async([s,v,e])=>{const i=new Image;i.src=s;await i.decode();window.IMG=i;S.v=v;S.e=e}",[photo(v,o.pop('penche',4),o.pop('roulis',1),**o),v,e])
    cap=lambda:int(re.search(r'(\d+)°',pg.inner_text('#pah'))[1]);pab=lambda:pg.inner_text('#pab').replace('\u202f',' ')
    def cale(v,s=20000):
      try:pg.wait_for_function("v=>{const a=+/(\\d+)°/.exec(pah.textContent)?.[1];return Math.abs((a-v+540)%360-180)<=1&&/calés sur les crêtes/.test(pab.textContent)}",arg=v,timeout=s);return True
      except Exception:return(cap(),pab()[:60])
    neuf();pg.click('#cim');voir(40,14);pg.wait_for_function("document.querySelectorAll('#pan button').length>0",timeout=30000)
    egal('calé tout seul, boussole fausse de 14°',cale(40),True);voir(62,5);egal('tourné, boussole qui a dérivé : toujours calé',cale(62),True)
    pg.wait_for_function("localStorage['alpes.cim.optique']");L=pg.evaluate("JSON.parse(localStorage['alpes.cim.optique'])");egal('angle de vue mesuré',(abs(L[1]/D-92)<3,abs(L[2]/D-4)<1),(True,True));pg.screenshot(path=f'{OUT}/t136-{TH}-cale.png')
    # Un sommet connu tombe sur sa pointe dans l'image
    voir(62,30);pg.evaluate("S.e=45");pg.wait_for_timeout(1500);egal('boussole qui saute : rien ne bouge',cale(62,3000),True)
    pg.mouse.move(60,HA*.3);pg.mouse.down();pg.mouse.move(130,HA*.3,steps=3);pg.mouse.up();pg.wait_for_timeout(2500);dit('le doigt garde la main',pab(),'Calé au doigt');egal('le doigt a déplacé',cap()!=62,True);pg.screenshot(path=f'{OUT}/t136-{TH}-doigt.png')
    pg.locator('#pab button',has_text='Caler sur les crêtes').click();egal('recalé à la demande',cale(62),True)
    # Rouvert : l'angle de vue est retenu, une seule direction suffit
    pg.click('#pax');voir(200,-12);pg.click('#cim');egal('rouvert, calé sans tourner',cale(200),True);c.close()
    # Le doigt avant tout calage : l'appli continue de chercher, mesure l'angle de vue, et finit le travail
    neuf();pg.click('#cim');voir(40,14,faux=1);pg.wait_for_function("document.querySelectorAll('#pan button').length>0",timeout=30000);pg.mouse.move(60,HA*.3);pg.mouse.down();pg.mouse.move(130,HA*.3,steps=3);pg.mouse.up();pg.wait_for_timeout(1500);dit('le doigt ne coupe pas la recherche',pab(),'finiront de se caler')
    pg.screenshot(path=f'{OUT}/t136-{TH}-cherche.png');z=cap();pg.locator('#pab button',has_text='Annuler mon réglage').click();pg.wait_for_timeout(400);egal('glissement annulé',(abs(cap()-54)<=1,z!=cap(),'Calé au doigt' in pab()),(True,True,False));pg.mouse.move(60,HA*.3);pg.mouse.down();pg.mouse.move(130,HA*.3,steps=3);pg.mouse.up();voir(52,14,faux=1);pg.wait_for_function("localStorage['alpes.cim.optique']",timeout=15000);egal('angle de vue mesuré sans crêtes',abs(pg.evaluate("JSON.parse(localStorage['alpes.cim.optique'])[1]")/D-92)<3,True)
    voir(62,9);egal('calé après le doigt',cale(62),True);c.close()
    # Une image sans ces crêtes (mer de nuages) : on ne prétend pas être calé
    neuf();pg.click('#cim');voir(40,14,faux=1);pg.wait_for_function("document.querySelectorAll('#pan button').length>0",timeout=30000);pg.wait_for_timeout(5000);voir(70,14,faux=1);pg.wait_for_timeout(4000);egal('horizon plat : pas calé',('calés sur' in pab(),abs(cap()-84)<=1),(False,True));c.close()
  b.close()
print('errors',er)
