# Lu par Python avant chaque test (PYTHONPATH, voir lancer.sh) : l'avertissement de départ est déjà accepté, sinon il couvre l'écran.
# Un test qui veut le voir met AVERTI=0 dans os.environ avant d'ouvrir le navigateur.
import os
try:
  from playwright.sync_api import Browser
  def poser(f):
    def g(self,*a,**k):
      c=f(self,*a,**k)
      if os.environ.get('AVERTI')!='0':c.add_init_script("try{localStorage['alpes.averti']='1'}catch{}")
      return c
    return g
  Browser.new_context=poser(Browser.new_context);Browser.new_page=poser(Browser.new_page)
except ImportError:pass
