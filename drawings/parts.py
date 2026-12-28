"""python drawings/parts.py <folder with the renders> <where to>: the edges and frames of iron.py, cut so that they fit a plate of any size
   (`border-image` in look.css: 20 of the picture's 60 units at every corner). Their middle is clear, so the tile shows through."""
import sys, numpy as np
from PIL import Image
src, to = sys.argv[1:3]
def load(n, w):
    i = Image.open(f'{src}/{n}.png').convert('RGBA'); i = i.resize((w, round(w * i.height / i.width)), Image.LANCZOS); a = np.asarray(i, dtype=float) / 255; return a[..., :3], a[..., 3]
def save(n, c, a, q=88): Image.fromarray((np.clip(np.dstack([c, a]), 0, 1) * 255).round().astype('uint8'), 'RGBA').save(f'{to}/{n}.webp', quality=q, alpha_quality=90, method=6)
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def inside(w, size, r):
    """How far a point lies inside a square of `size` with round corners, in its units."""
    s = (np.arange(w) + .5) / w * size - size / 2; x, y = np.meshgrid(np.abs(s), np.abs(s)); q = size / 2 - r
    return r - (np.hypot(np.maximum(x - q, 0), np.maximum(y - q, 0)) + np.minimum(np.maximum(x - q, y - q), 0))
gray = lambda c: c.mean(2, keepdims=True)
def bright(c): return np.clip(.66 + (c - .12) * 1.5, .16, 1) * np.array([.975, .99, 1])          # ground bright
def hot(c): return np.clip(gray(c) * 1.9, 0, 1.4) * np.array([.62, .95, 1.02]) + np.array([.0, .10, .14])
# A plate: the shoulder is the picture's, and it runs out into the tile. A round one the same.
for n, d, w in (('rim', inside(240, 60, 14), 240), ('stud', None, 240)):
    c, a = load(n, w)
    if d is None:
        s = (np.arange(w) + .5) / w * 64 - 32; d = 31 - np.hypot(*np.meshgrid(s, s))
    m = a * (1 - step(3.0, 6.4, d))
    for k, f in (('', lambda c: c * 1.12), ('-bright', bright), ('-hot', hot)): save(n + k, f(c), m)
if True:
    # What is sunk: the far wall in shade, the near lip in the light.
    c, a = load('well', 240); d = inside(240, 60, 14); save('well', c * 1.1, a * (1 - step(1.6, 8, d)) * step(-.4, .2, d))
    c, a = load('frame', 384); save('frame', c * 1.15, a)
    c, a = load('boss', 496); save('boss', c * 1.12, a)
    for n in ('far', 'near'): c, a = load(n, 1000); save(n, c * 1.1, a, 82)
# The signs of the taskbar (signs.py), all in one picture: a row of steel, a row with the fire lit.
import os
if os.path.exists(f'{src}/anvil-hot.png'):
    P = 96; sheet = np.zeros((2 * P, 5 * P, 4))
    for i, n in enumerate(('anvil', 'chest', 'lens', 'swords', 'brazier')):
        for j, s in enumerate(('cold', 'hot')):
            c, a = load(f'{n}-{s}', P); g = c.mean(2, keepdims=True)
            fire = step(.03, .12, c[..., 2:] - c[..., :1]) if s == 'hot' else 0                       # what burns, or is lit by it
            lift = np.clip(c, 0, 1) ** .74 * 1.08
            burn = np.clip(g ** 1.5 * 1.55, 0, 1.2) * np.array([.42, .98, 1.1]) + np.clip(g - .72, 0, 1) * 1.1
            sheet[j * P:(j + 1) * P, i * P:(i + 1) * P] = np.dstack([np.clip(lift * (1 - fire) + burn * fire, 0, 1), a])
    save('signs', sheet[..., :3], sheet[..., 3], 90)
# The back of a card, cut to its edge.
if os.path.exists(f'{src}/back.png'):
    i = Image.open(f'{src}/back.png').convert('RGB'); w, h = i.size; x, y = w * 2 / 104, h / 2 - w * 139.7 / 208
    a = np.asarray(i.crop((round(x), round(y), round(w - x), round(h - y))), dtype=float) / 255
    Image.fromarray((np.clip(a ** .92 * 1.42, 0, 1) * 255).astype('uint8')).save(f'{to}/back.webp', quality=84, method=6)
