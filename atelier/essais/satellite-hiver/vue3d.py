#!/usr/bin/env python3
"""Essai « satellite hiver » en 3D : l'image fabriquée par fabriquer.py, posée sur le relief.

  python3 atelier/essais/satellite-hiver/vue3d.py DOSSIER_2D SORTIE

DOSSIER_2D est la sortie de fabriquer.py. N'entre pas dans l'appli. Autour du massif, pour l'horizon :
l'image du 19 mars seule, à 20 m. Relief : IGN LiDAR HD et RGE ALTI en France, Terrain Tiles ailleurs.
"""
import io, json, math, shutil, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, rasterio
from PIL import Image
from rasterio.enums import Resampling
from rasterio.transform import from_bounds as grille
from rasterio.warp import reproject, transform_bounds
from scipy.ndimage import binary_erosion, gaussian_filter as flou
import fabriquer as F

LARGE = (284000, 5028000, 384000, 5128000)  # UTM 32 nord : 100 km de côté, à 20 m
NL = 5000
M = 20037508.342789244
HORIZON = [f"{d}/2026/3/S2B_{d.replace('/', '')}_20260319_0_L2A" for d in ("32/T/LR", "32/T/LS", "31/T/GL", "31/T/GM", "31/T/GK", "32/T/LQ")]
UTM, MERC = "EPSG:32632", "EPSG:3857"


def bornes(z, x, y):
    t = 2 * M / 2**z
    return x * t - M, M - (y + 1) * t, (x + 1) * t - M, M - y * t


def cases(z, cadre):
    o, s, e, n = transform_bounds(UTM, MERC, *cadre)
    t = 2 * M / 2**z
    return [(z, x, y) for x in range(int((o + M) // t), int((e + M) // t) + 1) for y in range(int((M - n) // t), int((M - s) // t) + 1)]


def lire(u):
    """Télécharge, en réessayant deux fois si le serveur est débordé."""
    for k in range(3):
        try:
            return urllib.request.urlopen(u, timeout=90).read()
        except OSError:
            if k == 2:
                raise
            time.sleep(5 * (k + 1))


def terrain_tiles(z, x, y):
    u = f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"
    a = np.asarray(Image.open(io.BytesIO(lire(u))).convert("RGB")).astype("f4")
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def assembler(z, X, Y, n):
    """n x n tuiles d'altitude à partir de (X, Y), avec une tuile de marge."""
    G = np.zeros(((n + 2) * 256,) * 2, "f4")
    with ThreadPoolExecutor(4) as f:
        q = [(i, j) for i in range(n + 2) for j in range(n + 2)]
        for (i, j), a in zip(q, f.map(lambda p: terrain_tiles(z, X - 1 + p[0], Y - 1 + p[1]), q)):
            G[j * 256:(j + 1) * 256, i * 256:(i + 1) * 256] = a
    return G


def agrandir(G, m, n):
    """Partie centrale de G (marge m) portée à n pixels."""
    k = (G.shape[0] - 2 * m)
    im = Image.fromarray(G)
    return np.asarray(im.resize((n, n), Image.BICUBIC, box=(m, m, m + k, m + k)))


def ign(z, x, y, H):
    """Altitudes de l'IGN là où elles existent, raccordées en douceur au reste."""
    n, bon, V = H.shape[0], np.zeros(H.shape, bool), H.copy()
    b = ",".join(map(str, bornes(z, x, y)))
    for couche in ("IGNF_LIDAR-HD_MNT_ELEVATION.ELEVATIONGRIDCOVERAGE.WGS84G", "ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES"):
        u = ("https://data.geopf.fr/wms-r/wms?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&STYLES=normal&FORMAT=image/x-bil;bits=32"
             f"&LAYERS={couche}&CRS=EPSG:3857&BBOX={b}&WIDTH={n}&HEIGHT={n}")
        a = np.frombuffer(lire(u), "<f4").reshape(n, n)
        ok = (a > 1) & (a < 4900) & (np.abs(a - H) < 600) & ~bon
        V[ok] = a[ok]
        bon |= ok
        if bon.mean() > .99:
            break
    if bon.all():
        return V
    p = np.clip(flou(binary_erosion(bon, iterations=10, border_value=1).astype("f4"), 5), 0, 1) * bon
    return H + (V - H) * p


def ecrire_relief(V, f):
    """Altitude au quart de mètre, codée comme Terrarium."""
    v = np.round((V + 32768) * 4).astype("u4")
    Image.fromarray(np.stack([v >> 10, (v >> 2) & 255, (v & 3) << 6], -1).astype("u1")).save(f)


def relief(sortie):
    for z, x, y in cases(10, LARGE):
        ecrire_relief(agrandir(assembler(11, 2 * x, 2 * y, 2), 256, 512), sortie / f"r-{z}-{x}-{y}.png")
    for z, x, y in cases(13, F.CADRE):
        f = sortie / f"r-{z}-{x}-{y}.png"
        if not f.exists():
            ecrire_relief(ign(z, x, y, agrandir(assembler(13, x, y, 1), 256, 512)), f)


def horizon():
    """L'image du 19 mars à 20 m sur 100 km, même traitement que le massif."""
    g = grille(*LARGE, NL, NL)
    B = np.zeros((3, NL, NL), "f4")
    for im in HORIZON:
        for k, b in enumerate(("B04", "B03", "B02")):
            with rasterio.open(f"/vsicurl/{F.ARCHIVE}{im}/{b}.tif") as d:
                a = d.read(1, out_shape=(5490, 5490))
                t = np.zeros((NL, NL), "f4")
                reproject(a.astype("f4"), t, src_transform=grille(*d.bounds, 5490, 5490), src_crs=d.crs, src_nodata=0,
                          dst_transform=g, dst_crs=UTM, resampling=Resampling.bilinear)
            B[k] = np.where(B[k] > 0, B[k], t)
    R = B.transpose(1, 2, 0) * 1e-4
    A = np.zeros((NL, NL), "f4")
    q = cases(11, LARGE)
    x0, y0 = min(c[1] for c in q), min(c[2] for c in q)
    n = max(max(c[1] for c in q) - x0, max(c[2] for c in q) - y0) + 1
    t = 2 * M / 2**11
    reproject(assembler(11, x0, y0, n), A, src_transform=rasterio.transform.from_origin((x0 - 1) * t - M, M - (y0 - 1) * t, t / 256, t / 256),
              src_crs=MERC, dst_transform=g, dst_crs=UTM, resampling=Resampling.cubic)
    _, az, el, garde = F.IMAGES["ombres"]
    O = np.clip(F.ombres(R * F.lumiere(A / 2, az, el), garde), 0, 1)  # A / 2 : les pentes sont comptées pour des pixels de 10 m
    return (O * 255 + .5).astype("u1"), R.max(-1) > 0


def image(d):
    """Recolle les tuiles de la page 2D."""
    I = np.zeros((F.H, F.L, 3), "u1")
    for y in range(0, F.H, 1024):
        for x in range(0, F.L, 1024):
            t = np.asarray(Image.open(d / f"mix-0-{x // 1024}-{y // 1024}.jpg"))[:F.H - y, :F.L - x]
            I[y:y + 1024, x:x + 1024] = t
    return I


def poser(T, src, cadre, c, plume):
    """Pose une image UTM sur la tuile T, bord adouci sur `plume` pixels de la source."""
    n = T.shape[0]
    b = bornes(*c)
    o, s, e, h = transform_bounds(MERC, UTM, *b)
    p = (cadre[2] - cadre[0]) / src.shape[1]
    m = 8 + plume
    i0, i1 = max(0, int((o - cadre[0]) / p) - m), min(src.shape[1], int((e - cadre[0]) / p) + m)
    j0, j1 = max(0, int((cadre[3] - h) / p) - m), min(src.shape[0], int((cadre[3] - s) / p) + m)
    if i1 - i0 < 2 or j1 - j0 < 2:
        return False
    a = src[j0:j1, i0:i1].astype("f4")
    X, Y = np.arange(i0, i1) + .5, np.arange(j0, j1) + .5
    bord = np.minimum(np.minimum(X, src.shape[1] - X)[None], np.minimum(Y, src.shape[0] - Y)[:, None])
    a = np.dstack([a[..., :3], np.clip(bord / max(plume, .5), 0, 1) * 255 * (a[..., 3] / 255 if a.shape[2] > 3 else 1)])
    fin = p > (b[2] - b[0]) * .696 / n
    D = np.zeros((4, n, n), "f4")
    reproject(a.transpose(2, 0, 1), D, src_transform=rasterio.transform.from_origin(cadre[0] + i0 * p, cadre[3] - j0 * p, p, p), src_crs=UTM,
              dst_transform=grille(*b, n, n), dst_crs=MERC, resampling=Resampling.cubic if fin else Resampling.average)
    w = np.clip(D[3:] / 255, 0, 1).transpose(1, 2, 0)
    T[:] = T * (1 - w) + np.clip(D[:3].transpose(1, 2, 0), 0, 255) * w
    return w.any()


def habiller(d, sortie):
    loin, ok = horizon()
    loin = np.dstack([loin, (ok * 255).astype("u1")])
    pres = image(d)
    S = {}
    for i, j in F.SECTEURS.values():
        a = np.zeros((4096, 4096, 3), "u1")
        for y in range(4):
            for x in range(4):
                a[y * 1024:(y + 1) * 1024, x * 1024:(x + 1) * 1024] = np.asarray(Image.open(d / f"mixnet-3-{i * 4 + x}-{j * 4 + y}.jpg"))
        o, h = F.CADRE[0] + i * 5120, F.CADRE[3] - j * 5120
        S[o, h - 5120, o + 5120, h] = a

    def une(c):
        T = np.full((1024, 1024, 3), (219, 231, 239), "f4")
        poser(T, loin, LARGE, c, 60)
        poser(T, pres, F.CADRE, c, 40)
        for q, a in S.items():
            poser(T, a, q, c, 0)
        T = 255 * np.clip(T / 255, 0, 1) ** .8  # en 3D on regarde surtout des versants à l'ombre : un peu plus de clarté
        Image.fromarray(np.clip(T + .5, 0, 255).astype("u1")).save(sortie / f"i-{c[0]}-{c[1]}-{c[2]}.jpg", quality=84)

    q = {c for z in (8, 9, 10, 11) for c in cases(z, LARGE)} | set(cases(12, F.CADRE))
    for s in S:  # marge de 5 m : pas de tuile pour un simple bord
        q |= {c for z in (13, 14) for c in cases(z, (s[0] + 5, s[1] + 5, s[2] - 5, s[3] - 5))}
    with ThreadPoolExecutor(4) as f:
        list(f.map(une, sorted(q)))


def main(d, sortie):
    t = sortie / "tuiles"
    t.mkdir(parents=True, exist_ok=True)
    relief(t)
    habiller(d / "img", t)
    (sortie / "tuiles.json").write_text(json.dumps(sorted(p.stem for p in t.iterdir())))
    shutil.copy(F.ICI / "vue3d.html", sortie / "index.html")
    for p in ("maplibre-gl.js", "maplibre-gl.css", "red-hat-display.woff2", "red-hat-text.woff2"):
        shutil.copy(F.RACINE / p, sortie)


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
