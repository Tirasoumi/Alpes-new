#!/usr/bin/env python3
"""Assemble index.html à partir de atelier/page/, dans l'ordre des noms de fichiers."""
import base64, glob, hashlib, json, os, re
ICI = os.path.dirname(os.path.abspath(__file__)); RACINE = os.path.dirname(ICI)
lire = lambda *p: open(os.path.join(*p), encoding='utf-8').read()
image = lambda n: base64.b64encode(open(os.path.join(ICI, 'lib', n), 'rb').read()).decode()

def ecarts(r):
    """Contour en écarts d'un point au suivant, en dix-millièmes de degré : sans perte, voir « deplie » dans src/calc.js."""
    p = [(round(x * 1e4), round(y * 1e4)) for x, y in r]
    return [v for (a, b), (x, y) in zip([(0, 0)] + p, p) for v in (x - a, y - b)]

# Les contours des autres pays pèsent 52 ko : la page n'a que leurs noms, et lit europe.json quand un de ces pays est choisi
CONTOURS = lire(RACINE, 'europe.json')
s = ''.join(lire(f) for f in sorted(glob.glob(os.path.join(ICI, 'page', '*'))))
css = re.sub(r'url\((?!data)[^)]*\)', 'none', lire(ICI, 'lib', 'leaflet.css'))
js = lire(ICI, 'lib', 'leaflet.js').replace('//# sourceMappingURL=leaflet.js.map', '')
for a, b in (('/*ICONES*/', lire(RACINE, 'charte', 'icones.svg')), ('/*PARTAGE*/', lire(RACINE, 'src', 'partage.js')), ('/*CALC*/', lire(RACINE, 'src', 'calc.js')),
             ('/*LEAFLET_CSS*/', css), ('/*LEAFLET_JS*/', js), ('/*BORDERS*/', json.dumps({c: [ecarts(r) for r in R] for c, R in json.loads(lire(ICI, 'lib', 'frontieres.json')).items()}, separators=(',', ':'))), ('/*EUROPE*/', json.dumps({'v': hashlib.sha256(CONTOURS.encode()).hexdigest()[:8], 'noms': {c: x[0] for c, x in json.loads(CONTOURS).items()}}, ensure_ascii=False, separators=(',', ':'))),
             # Essai seulement : une autre branche de données que celle du site (DONNEES=donnees-europe atelier/fabriquer.sh)
             ('/*DONNEES*/', f"https://raw.githubusercontent.com/Tirasoumi/Alpes-new/{os.environ['DONNEES']}/" if os.environ.get('DONNEES') else ''),
             ('/*GRANDE_CASSE*/', image('grande-casse.webp')), ('/*CRETE*/', lire(ICI, 'lib', 'grande-casse-crete.json'))):
    s = s.replace(a, b)

# Ce qui n'existe qu'en ligne : installation, icône, couleur de la barre, hors connexion
T = '<title>GROSSECARTE</title>'
assert T in s
s = s.replace(T, T + '\n<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icon-192.png"><link rel="apple-touch-icon" href="icon-192.png"><meta name="theme-color" content="#ffffff">', 1)
s = s.replace('Ouverte comme simple fichier, l’appli n’y a pas toujours accès.', 'Autorise la localisation pour ce site dans Chrome.')
i = s.rindex('}</script></body>')
s = s[:i] + "if('serviceWorker'in navigator&&location.protocol==='https:'&&!window.Native)navigator.serviceWorker.register('sw.js').catch(()=>{});\n" + s[i:]
# Les commentaires restent dans les sources : ils pèseraient 28 ko sur 450 à l'ouverture (PRODUIT.md)
# outils/robot.py contrôle que la page contient bien le src/partage.js du robot, allégé de la même façon
# Les commentaires du style aussi (2 ko)
s = re.sub(r'<style>.*?</style>', lambda m: re.sub(r'/\*.*?\*/', '', m[0], flags=re.S), s, flags=re.S)
# Les commentaires de fin de ligne et les retraits partent aussi (1,5 ko)
def allege(x):
    for m, r in ((r'^[ \t]*//.*\n', ''), (r'([;{},)\]])[ \t]+// [^`\n]*$', r'\1'), (r'^[ \t]+', '')):
        x = re.sub(m, r, x, flags=re.M)
    return x
s = allege(s)
open(os.path.join(RACINE, 'index.html'), 'w', encoding='utf-8').write(s)
print('index.html :', len(s), 'caractères')
