#!/usr/bin/env python3
"""Essai « satellite hiver » : neige du 1er décembre 2026 dans la lumière du 19 mars (Sentinel-2), sur le Mont-Blanc.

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
from scipy.ndimage import gaussian_filter as flou, maximum_filter as maxi, uniform_filter as moyenne

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[2]
ARCHIVE = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/"
# nom : image, azimut et hauteur du soleil au passage (lus dans sa fiche), part de l'écart d'ombre gardée
IMAGES = {
    "dec": ("32/T/LR/2026/12/S2A_32TLR_20261201_1_L2A", 169.486, 21.944, .3),  # 1er décembre 2026, dernier passage dégagé au 24
    "ombres": ("32/T/LR/2026/3/S2B_32TLR_20260319_0_L2A", 159.276, 42.065, .45),  # 19 mars 2026
}
CADRE = (318000, 5066000, 352000, 5099000)  # UTM 32 nord, en mètres
L, H = 3400, 3300  # 10 m par pixel, la finesse d'origine
TUILE = 1024
# Secteurs nets de près : carrés de 5,12 km, comptés depuis le coin nord-ouest du cadre, côté France
SECTEURS = {"midi": (3, 3), "chamonix": (3, 2), "montets": (4, 1),
            "houches": (2, 2), "flegere": (3, 1), "leschaux": (4, 2), "gouter": (2, 3)}
COTE, FIN = 512, 8  # côté en pixels satellite ; 8 fois plus fin, soit 1,25 m

os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
os.environ.setdefault("GDAL_HTTP_MAX_RETRY", "3")
if os.environ.get("SSL_CERT_FILE"):
    os.environ.setdefault("CURL_CA_BUNDLE", os.environ["SSL_CERT_FILE"])


def bande(image, nom):
    with rasterio.open(f"/vsicurl/{ARCHIVE}{image}/{nom}.tif") as d:
        return d.read(1, window=fenetre(*CADRE, d.transform), out_shape=(H, L), resampling=Resampling.cubic).astype("f4") * 1e-4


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


def ombres(R, garde=.45):
    """Mêmes mesures : l'écart entre versants est réduit, le dessin fin est un peu renforcé."""
    Y = np.maximum(clarte(R), .004)
    l = np.log2(Y)
    m = moyenne(l, 41)
    v = moyenne(l * l, 41) - m * m
    a = v / (v + .5)
    base = moyenne(a, 41) * l + moyenne(m - a * m, 41)
    ref = math.log2(.85)
    y = 2 ** (ref + (base - ref) * garde + (l - base) * (.5 + .75 * pente(.006, .03, Y)))  # presque noir : surtout du bruit, on ne le renforce pas
    sur = np.clip((Y - .02) / .10, 0, 1)[..., None]  # presque noir : couleur peu sûre, on la retient
    c = R / Y[..., None]
    bleu = pente(1.05, 1.5, c[..., 2] / np.maximum(c[..., 0], .05))[..., None]  # neige à l'ombre : bleu du ciel, adouci
    return ton(y[..., None] * (1 + (c - 1) * (.06 + .84 * sur) * (1 - .5 * bleu)), 1.25, 1.9)


def tuiles(a, nom, sortie):
    im = Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype("u1"))
    for z in (0, 1, 2):
        r = im if z == 0 else im.resize((L >> z, H >> z), Image.LANCZOS)
        for y in range(0, r.height, TUILE):
            for x in range(0, r.width, TUILE):
                t = Image.new("RGB", (TUILE, TUILE), (207, 227, 240))
                t.paste(r.crop((x, y, min(x + TUILE, r.width), min(y + TUILE, r.height))))
                t.save(sortie / "img" / f"{nom}-{z}-{x // TUILE}-{y // TUILE}.jpg", quality=86)


def photo(i, j):
    """Photo aérienne de l'IGN (été), en quatre morceaux demandés l'un après l'autre."""
    n = COTE * FIN // 2
    P = np.zeros((2 * n, 2 * n, 3), "u1")
    for a in (0, 1):
        for b in (0, 1):
            x, y, m = CADRE[0] + (i * 2 + a) * 2560, CADRE[3] - (j * 2 + b) * 2560, 2560
            u = ("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ORTHOIMAGERY.ORTHOPHOTOS"
                 f"&STYLES=&FORMAT=image/jpeg&CRS=EPSG:32632&BBOX={x},{y - m},{x + m},{y}&WIDTH={n}&HEIGHT={n}")
            P[b * n:(b + 1) * n, a * n:(a + 1) * n] = np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(u, timeout=60).read())).convert("RGB"))
    return P


def pente(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def enneigement(rgb, b11, O):
    """Part du sol sous la neige dans chaque pixel satellite, de 0 à 1."""
    d = (rgb[..., 1] - b11) / (rgb[..., 1] + b11 + 1e-4)
    f = np.clip((d - .05) / .42, 0, 1) * np.clip((rgb[..., 1] - .015) / .05, 0, 1)
    l = clarte(O)
    q = l / flou(maxi(l, 7), 3)  # comparé à la neige la plus claire des environs
    k = pente(.72, .9, d) * pente(.2, .6, q)
    p = k + (1 - k) * pente(.35, .92, q)
    # À l'ombre (lumière bleue du ciel), le rocher est plus sombre que la neige à l'ombre des environs
    g = rgb[..., 1]
    ombre = flou(pente(1.12, 1.35, rgb[..., 2] / np.maximum(rgb[..., 0], .005)), 1)
    r = g / np.maximum(flou(maxi(g * (ombre > .5), 11), 4), .02)
    return f * (p * (1 - ombre) + pente(.42, .85, r) * ombre)


def agrandir(a, x, y, m=4):
    c = a[y - m:y + COTE + m, x - m:x + COTE + m].reshape(COTE + 2 * m, COTE + 2 * m, -1)
    t, k = (COTE + 2 * m) * FIN, m * FIN
    return np.squeeze(np.stack([np.asarray(Image.fromarray(c[..., v]).resize((t, t), Image.BICUBIC))[k:-k, k:-k] for v in range(c.shape[-1])], -1))


def large(a, r):
    """Flou large, calculé au quart de la taille."""
    n = a.shape[0]
    p = np.asarray(Image.fromarray(a).resize((n // 4, n // 4), Image.BOX))
    return np.asarray(Image.fromarray(flou(p, r / 4)).resize((n, n), Image.BILINEAR))


def net(O, part, P, i, j):
    """La photo aérienne dit où sont rochers, arbres et toits ; le satellite, où est la neige et dans quelle lumière.
    Moyenné sur 10 m, le résultat redonne l'image satellite."""
    P = P.astype("f4") / 255
    Y = clarte(P)
    m = large(Y, 22)
    h = Y - m
    e = np.sqrt(large(h * h, 28) + 6e-4)
    p = np.clip(agrandir(part, i * COTE, j * COTE), .003, .997)
    al = 1 / (1 + np.exp(-(h / e + .59 * np.log(p / (1 - p))) / .6))
    al = al * pente(.02, .08, p)
    plein = pente(.78, .97, p)  # neige continue : rien de la photo d'été (crevasses, ombres) ne doit y passer
    al = flou(al + (1 - al) * plein, .7)
    grain = 1 + .35 * np.clip(h / (m + .12), -.4, .25) * (1 - plein)
    c = al * .93 * grain + (1 - al) * (.04 + .62 * Y)
    bas = np.asarray(Image.fromarray(c.astype("f4")).resize((COTE, COTE), Image.BOX))
    k = np.clip(c / np.maximum(agrandir(np.pad(bas, 4, "edge"), 4, 4), .03), .25, 1.35 + .55 * pente(.12, .5, p))[..., None]  # peu de neige : pas de points blancs isolés
    # La couleur vient du satellite ; celle de la photo ne teinte qu'un peu ce qui n'est pas enneigé
    teinte = 1 + (np.clip(P / np.maximum(Y, .05)[..., None], .7, 1.4) - 1) * (.35 * (1 - al))[..., None]
    # Couleur du satellite un peu adoucie : les bandes ne se superposent pas parfaitement, d'où des points colorés
    lO = np.maximum(clarte(O), .02)
    coul = np.stack([flou(O[..., v] / lO, 1.2) for v in range(3)], -1)
    return agrandir(lO, i * COTE, j * COTE)[..., None] * agrandir(coul, i * COTE, j * COTE) * k * teinte


def secteur(O, part, P, nom, i, j, sortie):
    im = Image.fromarray((np.clip(net(O, part, P, i, j), 0, 1) * 255 + .5).astype("u1"))
    for z in (1, 2, 3):  # 5 m, 2,5 m, 1,25 m
        n = 2 ** (z - 1)
        r = im.resize((n * TUILE, n * TUILE), Image.LANCZOS) if z < 3 else im
        for y in range(n):
            for x in range(n):
                r.crop((x * TUILE, y * TUILE, (x + 1) * TUILE, (y + 1) * TUILE)).save(sortie / "img" / f"{nom}net-{z}-{i * n + x}-{j * n + y}.jpg", quality=84)


def lumiere(A, az, el):
    """Les images publiées sont « corrigées du relief » : on rétablit la lumière reçue par chaque pente."""
    s = math.sin(math.radians(el))
    return np.clip((np.maximum(eclairement(az, el, flou(A, 3)), 0) + .3) / (s + .3), .36, 1.25)[..., None]


def preparer(rgb, b11, A, az, el, garde):
    O = np.clip(ombres(rgb * lumiere(A, az, el), garde), 0, 1).astype("f4")
    return O, enneigement(rgb, b11, O).astype("f4")


def actualiser(mars, dec, b11, nuage, pm, pd, A):
    """La neige de décembre dans la lumière du 19 mars. Ne change mars que là où décembre dit clairement autre chose ;
    sous un nuage, ou dans une ombre trop noire pour trancher, mars reste."""
    _, az, el, garde = IMAGES["ombres"]
    k = lumiere(A, az, el)
    g = dec[..., 1]
    d = (g - b11) / (g + b11 + 1e-4)
    e = flou(pd, 1) - flou(pm, 1)
    clair = 1 - flou((maxi(nuage.astype("u1"), 41) > 0).astype("f4"), 6)
    plus = flou(pente(.25, .55, e) * pente(.08, .2, g) * clair, .8)[..., None]
    moins = flou(pente(.25, .55, -e) * (1 - pente(.25, .5, d)) * clair, .8)[..., None]
    q = pd[..., None]
    neuve = q * np.array([.80, .81, .83], "f4") + (1 - q) * np.minimum(mars, .25)
    R = mars * (1 - plus) + neuve * plus
    R = (R * (1 - moins) + np.minimum(dec, .35) * moins) * k
    part = pm + (pd - pm) * np.maximum(plus, moins)[..., 0]
    print("neige ajoutée %.1f %%, retirée %.1f %% de la surface" % (100 * (plus > .5).mean(), 100 * (moins > .5).mean()))
    return np.clip(ombres(R, garde), 0, 1).astype("f4"), part.astype("f4")


def main(sortie):
    (sortie / "img").mkdir(parents=True, exist_ok=True)
    A = altitudes()
    photos = {q: photo(*q) for q in SECTEURS.values()}
    L_ = {}
    for nom, (image, az, el, garde) in IMAGES.items():
        with ThreadPoolExecutor(4) as f:
            *rgb, b11 = f.map(lambda b: bande(image, b), ("B04", "B03", "B02", "B11"))
        rgb = np.stack(rgb, -1)
        L_[nom] = rgb, b11, *preparer(rgb, b11, A, az, el, garde)
    with rasterio.open(f"/vsicurl/{ARCHIVE}{IMAGES['dec'][0]}/SCL.tif") as d:
        nuage = np.isin(d.read(1, window=fenetre(*CADRE, d.transform), out_shape=(H, L)), (8, 9, 10))
    (dec, b11, O, pd), (mars, _, _, pm) = L_["dec"], L_["ombres"]
    mix = actualiser(mars, dec, b11, nuage, pm, pd, A)
    np.savez_compressed(sortie / "neige.npz", **{k: (np.clip(v, 0, 1) * 255 + .5).astype("u1") for k, v in zip(("O", "part"), mix)})  # pour vue3d.py
    for nom, (O, part) in {"mix": mix, "dec": (O, pd)}.items():
        tuiles(O, nom, sortie)
        for (i, j), P in photos.items():
            secteur(O, part, P, nom, i, j, sortie)
    shutil.copy(ICI / "page.html", sortie / "index.html")
    for p in ("atelier/lib/leaflet.js", "atelier/lib/leaflet.css", "red-hat-display.woff2", "red-hat-text.woff2"):
        shutil.copy(RACINE / p, sortie)


if __name__ == "__main__":
    main(Path(sys.argv[1]))
