#!/usr/bin/env python3
"""Essai « satellite hiver » : trois traitements d'une même image Sentinel-2 sur le Mont-Blanc.

  pip install numpy scipy pillow rasterio
  python3 atelier/essais/satellite-hiver/fabriquer.py DOSSIER

Écrit la page et ses tuiles dans DOSSIER. N'entre pas dans l'appli. Rien n'est généré :
seulement les mesures du satellite et les altitudes, passées dans des formules fixes.
"""
import io, math, os, shutil, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_bounds as grille, from_origin
from rasterio.warp import reproject, transform_bounds
from rasterio.windows import from_bounds as fenetre
from scipy.ndimage import gaussian_filter as flou, uniform_filter as moyenne

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
IMAGE = "32/T/LR/2026/3/S2B_32TLR_20260319_0_L2A"  # 19 mars 2026, 0,06 % de nuages
ARCHIVE = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
AZIMUT, HAUTEUR = 159.276, 42.065  # soleil au passage, lu dans la fiche de l'image
CADRE = (318000, 5066000, 352000, 5099000)  # UTM 32 nord, en mètres
L, H = 3400, 3300  # 10 m par pixel, la finesse d'origine
TUILE = 1024

os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "3")
if os.environ.get("SSL_CERT_FILE"):
    os.environ.setdefault("CURL_CA_BUNDLE", os.environ["SSL_CERT_FILE"])


def bande(nom):
    with rasterio.open(f"/vsicurl/{ARCHIVE}{IMAGE}/{nom}.tif") as d:
        return d.read(1, window=fenetre(*CADRE, d.transform)).astype("f4") * 1e-4


def altitudes(z=13):
    o, s, e, n = transform_bounds("EPSG:32632", "EPSG:4326", *CADRE)
    N = 2**z
    col = lambda lo: int((lo + 180) / 360 * N)
    lig = lambda la: int((1 - math.asinh(math.tan(math.radians(la))) / math.pi) / 2 * N)
    x0, x1, y0, y1 = col(o), col(e), lig(n), lig(s)
    G = np.zeros(((y1 - y0 + 1) * 256, (x1 - x0 + 1) * 256), "f4")

    def lire(p):
        x, y = p
        u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
        a = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u).read())).convert("RGB")).astype("f4")
        G[(y - y0) * 256:(y - y0 + 1) * 256, (x - x0) * 256:(x - x0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

    with ThreadPoolExecutor(4) as f:
        list(f.map(lire, [(x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]))
    m = 20037508.342789244
    t = 2 * m / N
    A = np.zeros((H, L), "f4")
    reproject(G, A, src_transform=from_origin(x0 * t - m, m - y0 * t, t / 256, t / 256), src_crs="EPSG:3857",
              dst_transform=grille(*CADRE, L, H), dst_crs="EPSG:32632", resampling=Resampling.cubic)
    return A


def eclairement(az, el, A):
    gy, gx = np.gradient(A, 10)
    a, e = math.radians(az), math.radians(el)
    return (math.sin(e) - gx * math.cos(e) * math.sin(a) + gy * math.cos(e) * math.cos(a)) / np.sqrt(1 + gx * gx + gy * gy)


def ton(x, blanc, gamma):
    """Courbe d'exposition : garde du dessin dans la neige la plus claire."""
    x = np.maximum(x, 0) / blanc
    x = np.where(x > .8, .8 + .2 * np.tanh((x - .8) / .2 * .9), x)
    return x ** (1 / gamma)


clarte = lambda a: a @ np.array([.2126, .7152, .0722], "f4")


def saturer(a, s):
    l = clarte(a)[..., None]
    return l + (a - l) * s


def naturel(R):
    return saturer(ton(R, 1.22, 2.), .95)


def ombres(R):
    """Mêmes mesures : l'écart entre versants est réduit, le dessin fin est un peu renforcé."""
    Y = np.maximum(clarte(R), .004)
    l = np.log2(Y)
    m = moyenne(l, 41)
    v = moyenne(l * l, 41) - m * m
    a = v / (v + .5)
    base = moyenne(a, 41) * l + moyenne(m - a * m, 41)
    ref = math.log2(.85)
    y = 2 ** (ref + (base - ref) * .45 + (l - base) * 1.25)
    sur = np.clip((Y - .02) / .10, 0, 1)[..., None]  # presque noir : couleur peu sûre, on la retient
    return ton(y[..., None] * (1 + (R / Y[..., None] - 1) * (.25 + .65 * sur)), 1.25, 1.9)


def relief(rgb, A):
    """Image d'origine, plus un ombrage de carte (lumière du nord-ouest) calculé sur les altitudes."""
    S = flou(A, 3.5)
    g = sum(p * eclairement(az, 45, S) for az, p in ((315, .6), (270, .2), (0, .2))) / math.sin(math.radians(45))
    a = saturer(ton(rgb, 1.15, 2.1), .55) * np.clip(.7 + .3 * g, .62, 1.1)[..., None]
    return a * (1 + (np.array([.80, .90, 1.06], "f4") - 1) * np.clip(1 - g, 0, 1)[..., None] * .8)


def tuiles(a, nom, sortie):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1"))
    for z in (0, 1, 2):
        r = im if z == 0 else im.resize((L >> z, H >> z), Image.LANCZOS)
        for y in range(0, r.height, TUILE):
            for x in range(0, r.width, TUILE):
                t = Image.new("RGB", (TUILE, TUILE), (207, 227, 240))
                t.paste(r.crop((x, y, min(x + TUILE, r.width), min(y + TUILE, r.height))))
                t.save(sortie / "img" / f"{nom}-{z}-{x // TUILE}-{y // TUILE}.jpg", quality=86)


def main(sortie):
    (sortie / "img").mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(4) as f:
        J = [f.submit(bande, b) for b in ("B04", "B03", "B02")]
        A = f.submit(altitudes)
        rgb, A = np.stack([j.result() for j in J], -1), A.result()
    # Les images publiées sont « corrigées du relief » : on rétablit la lumière reçue par chaque pente
    s = math.sin(math.radians(HAUTEUR))
    k = np.clip((np.maximum(eclairement(AZIMUT, HAUTEUR, flou(A, 3)), 0) + .3) / (s + .3), .36, 1.25)[..., None]
    R = rgb * k
    faits = (("naturel", lambda: naturel(R)), ("ombres", lambda: ombres(R)), ("relief", lambda: relief(rgb, A)))
    with ThreadPoolExecutor(3) as f:
        list(f.map(lambda t: tuiles(t[1](), t[0], sortie), faits))
    shutil.copy(ICI / "page.html", sortie / "index.html")
    for p in ("atelier/lib/leaflet.js", "atelier/lib/leaflet.css", "red-hat-display.woff2", "red-hat-text.woff2"):
        shutil.copy(RACINE / p, sortie)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
