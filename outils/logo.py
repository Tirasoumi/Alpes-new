#!/usr/bin/env python3
"""Refait icon-192.png, icon-512.png et l'icône Android d'après atelier/icones/logo.svg (demande Playwright).

  python3 outils/logo.py

Le dessin : la Grande Casse vue du nord-est, une trace de ski sépare la neige au soleil et l'ombre (choix de Thibault, 25 décembre 2026).
L'icône Android (ic_mountain.xml, dans app/) ne change sur les téléphones qu'avec un nouvel APK."""
import os
import re
from playwright.sync_api import sync_playwright
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
svg = open(os.path.join(RACINE, 'atelier', 'icones', 'logo.svg')).read()

# Android ne montre que les 72 unités du milieu d'un dessin de 108 et le découpe en rond ou en carré arrondi, selon le téléphone.
# Le dessin de 512 occupe ces 72 unités. Il est prolongé vers le bas, car Android fait parfois glisser l'icône.
BAS = 660
fond, montagne, neige, trace = re.search(r'<path fill="(#\w+)" d="M0 0h512', svg)[1], *re.findall(r'<path fill="(#\w+)" d="(M[^"]+z)"/>', svg)[1:]


def points(d):
    n = [float(x) for x in re.findall(r'-?\d+(?:\.\d+)?', d)]
    return list(zip(n[::2], n[1::2]))


def suite(a, b):
    """Le point où la droite de a vers b atteint le bas."""
    return b[0] + (b[0] - a[0]) * (BAS - b[1]) / (b[1] - a[1]), BAS


def chemin(P):
    return 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in P) + ' Z'


M, N, T = points(montagne[1]), points(neige[1]), points(trace[1])
M = [suite(M[1], M[0]), *M[1:-1], suite(M[-2], M[-1])]
b = max(range(len(N)), key=lambda i: N[i][1] if N[i][0] > 0 else 0)
N = [*N[:b + 1], suite(N[b - 1], N[b]), (-120, BAS), (-120, 0)]
g = next(i for i in range(len(T)) if T[i + 1][1] > T[i][1] and T[i][1] > 500 and T[i + 1][0] > T[i][0])
T = [*T[:g + 1], suite(T[g - 1], T[g]), suite(T[g + 2], T[g + 1]), *T[g + 1:]]
RES = os.path.join(RACINE, 'app', 'android', 'app', 'src', 'main', 'res')
trait = lambda c, P: f'        <path android:fillColor="{c.upper()}" android:pathData="{chemin(P)}" />\n'
open(os.path.join(RES, 'drawable', 'ic_mountain.xml'), 'w').write(f'''<?xml version="1.0" encoding="utf-8"?>
<!-- Fabriqué par outils/logo.py d'après atelier/icones/logo.svg -->
<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <group android:translateX="18" android:translateY="18" android:scaleX="0.140625" android:scaleY="0.140625">
        <clip-path android:pathData="{chemin(M)}" />
{trait(montagne[0], M)}{trait(neige[0], N)}{trait(trace[0], T)}    </group>
</vector>
''')
open(os.path.join(RES, 'values', 'ic_launcher_background.xml'), 'w').write(f'''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">{fond}</color>
</resources>
''')
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    for t in (192, 512):
        pg = nav.new_page(viewport={'width': t, 'height': t})
        pg.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{t}px;height:{t}px}}</style>{svg}')
        pg.screenshot(path=os.path.join(RACINE, f'icon-{t}.png'))
    nav.close()
