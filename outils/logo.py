#!/usr/bin/env python3
"""Refait icon-192.png et icon-512.png d'après atelier/icones/logo.svg (demande Playwright).

  python3 outils/logo.py

Le dessin : la Grande Casse vue du nord-est, une trace de ski sépare la neige au soleil et l'ombre (choix de Thibault, 25 décembre 2026).
L'icône de l'appli Android est dans app/ : elle ne change qu'avec un nouvel APK."""
import os
from playwright.sync_api import sync_playwright
RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
svg = open(os.path.join(RACINE, 'atelier', 'icones', 'logo.svg')).read()
with sync_playwright() as p:
    nav = p.chromium.launch(executable_path=os.environ.get('CHROME') or None, args=['--no-sandbox'])
    for t in (192, 512):
        pg = nav.new_page(viewport={'width': t, 'height': t})
        pg.set_content(f'<style>body{{margin:0}}svg{{display:block;width:{t}px;height:{t}px}}</style>{svg}')
        pg.screenshot(path=os.path.join(RACINE, f'icon-{t}.png'))
    nav.close()
