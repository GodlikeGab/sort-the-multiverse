"""python drawings/maps.py <folder with the renders> <where to>: the pictures as the app takes them (pip install pillow numpy).
   For a mold also a map for the living metal (molten.ts), two gray pictures one above the other: where metal is seen, and how much of its light falls on the iron."""
import sys, numpy as np
from PIL import Image
src, to = sys.argv[1:3]
rgba = lambda n: Image.open(f'{src}/{n}.png').convert('RGBA')
for n in ('mold', 'card', 'basin', 'beam'): rgba(f'{n}-cold').save(f'{to}/{n}.webp', quality=86, method=6)
for n in ('mold', 'card', 'basin'):
    cold, hot, mask = (np.asarray(rgba(f'{n}-{s}'), dtype=float) / 255 for s in ('cold', 'hot', 'mask'))
    seen = mask[..., 0] * mask[..., 3]
    glow = np.clip((hot[..., :3] * hot[..., 3:] - cold[..., :3] * cold[..., 3:]).mean(2), 0, 1)
    # Under the metal the light goes on as it is beside it, so that its edge shows no seam.
    from PIL import ImageFilter
    w = 1 - np.clip(seen * 3, 0, 1); blur = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(7)), dtype=float) / 255
    glow = glow * w + (1 - w) * blur(glow * w) / np.maximum(blur(w), .02)
    Image.fromarray((np.clip(np.vstack([seen, glow * 2.2]), 0, 1) * 255).astype('uint8')).save(f'{to}/{n}-map.webp', quality=88, method=6)
# The tile goes on without a seam: its edges run into each other.
t = np.asarray(rgba('tile-cold').convert('RGB'), dtype=float); h, w, _ = t.shape; e = w // 6
for axis in (0, 1):
    t = np.moveaxis(t, axis, 0); n = t.shape[0]; k = (np.arange(e) / e)[:, None, None]; k = k * k * (3 - 2 * k)
    t = np.moveaxis(np.concatenate([t[:e] * k + t[n - e:] * (1 - k), t[e:n - e]]), 0, axis)
flat = np.asarray(Image.fromarray(t.astype('uint8')).resize((3, 3), Image.BOX).resize(t.shape[1::-1], Image.BICUBIC), dtype=float)
t = t - .6 * (flat - flat.mean((0, 1)))
Image.fromarray(np.clip(t, 0, 255).astype('uint8')).save(f'{to}/tile.webp', quality=84, method=6)
# The same iron, ground bright. There are words on it, so its hollows are shallow.
Image.fromarray(np.clip(np.array([166, 173, 177]) + (t - t.mean((0, 1))).mean(2, keepdims=True) * 1.15, 0, 255).astype('uint8')).save(f'{to}/bright.webp', quality=84, method=6)
