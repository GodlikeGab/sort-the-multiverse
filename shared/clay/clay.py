"""
Turns drawn things (lists of [colour, path, detail?] on a 48 x 48 stage) into small sculpted objects.
Each layer is a slab of clay: it swells from its edge, takes the light from the upper left and shades
what lies under it. make.mjs calls it; README.md here says what it needs.
    python clay.py layers.json out/ [--size 320]
"""
import json, os, re, sys
import numpy as np, skia
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as blur, shift
from PIL import Image

N = 768                 # the size it is worked out at
U = N / 48              # pixels to a unit of the stage
L = np.array([-0.52, -0.66, 0.74]); L = L / np.linalg.norm(L)
V = np.array([0, 0, 1.0]); H = (L + V) / np.linalg.norm(L + V)

def lin(c): c = np.asarray(c, float); return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def gam(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)
def colour(h):
    h = h.lstrip('#')
    if len(h) in (3, 4): h = ''.join(x * 2 for x in h)
    return lin([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]), (int(h[6:8], 16) / 255 if len(h) == 8 else 1.0)

def mask(d):
    s = skia.Surface(N, N); c = s.getCanvas(); c.clear(skia.ColorTRANSPARENT)
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="{N}" height="{N}"><path d="{d}" fill="#000"/></svg>'.encode()
    dom = skia.SVGDOM.MakeFromStream(skia.MemoryStream(svg)); dom.setContainerSize(skia.Size(N, N)); dom.render(c)
    return s.toarray()[:, :, 3].astype(float) / 255

ELL = re.compile(r'^M\S+ \S+A\S+ \S+ \S+ 1 1 \S+ \S+A\S+ \S+ \S+ 1 1 \S+ \S+Z$')
BOX = re.compile(r'^M\S+ \S+h\S+a.*v.*h-')

def swell(m, d, detail):
    """How high the slab stands, in units, over its own face."""
    e = edt(m > 0.5) / U
    top = e.max() or 1
    if detail: R, k = min(top, 0.8), 0.55
    elif ELL.match(d): R, k = top, 0.82
    elif BOX.match(d): R, k = min(top, 2.4), 0.8
    else: R, k = min(top, 5.5), 0.82
    x = np.clip(e / R, 0, 1)
    h = R * k * np.sqrt(np.clip(1 - (1 - x) ** 2, 0, 1))
    s = (0.14 if detail else 0.3 + R * 0.07) * U
    # smoothed without letting the edge leak outward
    w = blur(m, s) + 1e-4
    return blur(h * m, s) / w

def render(layers, size):
    rgb = np.zeros((N, N, 3)); a = np.zeros((N, N)); base = np.zeros((N, N))
    yy, xx = np.mgrid[0:N, 0:N] / U
    for c, d, *q in layers:
        detail = bool(q and q[0]); col, op = colour(c); m = mask(d)
        if m.max() < 0.5: continue
        # its shadow on what is there already
        if a.max() > 0:
            r = 0.42 if detail else 1.0
            sh = shift(blur(m, r * U * 0.9), (r * U * 1.05, r * U * 0.7), order=1)
            ao = blur(m, r * U * 0.55)
            k = (0.34 if detail else 0.62) * sh + (0.2 if detail else 0.3) * ao
            rgb *= (1 - np.clip(k, 0, 0.86) * (1 - m))[..., None]
        h = swell(m, d, detail)
        gy, gx = np.gradient(h, 1 / U)
        n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
        dif = np.clip(n @ L, 0, 1)
        sky = 0.5 - 0.5 * n[..., 1]
        spec = np.clip(n @ H, 0, 1) ** 46
        rim = (1 - n[..., 2]) ** 2.2 * np.clip(-(n[..., 0] * 0.6 + n[..., 1] * 0.8), 0, 1)
        lit = 0.17 + 0.26 * sky + 1.04 * dif
        lit *= 1.06 - 0.007 * (yy + xx * 0.5)          # the whole thing falls off away from the light
        pal = col[None, None] * lit[..., None]
        deep = col ** 1.35                              # shade keeps its colour
        t = np.clip((0.62 - lit) / 0.62, 0, 1)[..., None]
        pal = pal * (1 - t * 0.35) + deep[None, None] * lit[..., None] * t * 0.35 * 1.4
        gloss = 0.12 if detail else 0.3
        pal = pal + (spec * gloss + rim * 0.34)[..., None] * (0.55 + 0.45 * col)
        # a cool light from behind on the right, so that dark things stand out from a dark page
        back = (1 - n[..., 2]) ** 2.4 * np.clip(n[..., 0] * 0.8 + n[..., 1] * 0.35, 0, 1)
        pal = pal + (back * (0.1 if detail else 0.3))[..., None] * np.array([0.42, 0.78, 0.92])
        k = (m * op)[..., None]
        rgb = rgb * (1 - k) + pal * k
        a = a + m * op * (1 - a)
    out = np.dstack([gam(rgb / np.maximum(a, 1e-3)[..., None]), a])
    im = Image.fromarray((np.clip(out, 0, 1) * 255 + 0.5).astype(np.uint8), 'RGBA')
    pre = np.asarray(im).astype(float); al = pre[..., 3:] / 255
    small = Image.fromarray(np.dstack([pre[..., :3] * al, pre[..., 3:]]).clip(0, 255).astype(np.uint8), 'RGBA').resize((size, size), Image.LANCZOS)
    p = np.asarray(small).astype(float); al = np.maximum(p[..., 3:], 1) / 255
    return Image.fromarray(np.dstack([np.clip(p[..., :3] / al, 0, 255), p[..., 3:]]).astype(np.uint8), 'RGBA')

if __name__ == '__main__':
    args = sys.argv[1:]; size = 320
    if '--size' in args: i = args.index('--size'); size = int(args[i + 1]); del args[i:i + 2]
    src, out = args
    os.makedirs(out, exist_ok=True)
    for key, layers in json.load(open(src)).items():
        render(layers, size).save(f'{out}/{key}.webp', quality=86, method=6)
        print(key)
