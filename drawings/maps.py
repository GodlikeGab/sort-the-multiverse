"""python drawings/maps.py <folder with the renders> <where to>: the pictures as the app takes them (pip install pillow numpy).
   For a mold also a map for the living metal (molten.ts), two gray pictures one above the other: where metal is seen, and how much of its light falls on the iron."""
import sys, numpy as np
from PIL import Image
src, to = sys.argv[1:3]
rgba = lambda n: Image.open(f'{src}/{n}.png').convert('RGBA')
for n in ('mold', 'card', 'basin'): rgba(f'{n}-cold').save(f'{to}/{n}.webp', quality=93, method=6)
for n in ('mold', 'card', 'basin'):
    cold, hot, mask = (np.asarray(rgba(f'{n}-{s}'), dtype=float) / 255 for s in ('cold', 'hot', 'mask'))
    seen = mask[..., 0] * mask[..., 3]
    glow = np.clip((hot[..., :3] * hot[..., 3:] - cold[..., :3] * cold[..., 3:]).mean(2), 0, 1)
    # Under the metal the light goes on as it is beside it, so that its edge shows no seam.
    from PIL import ImageFilter
    w = 1 - np.clip(seen * 3, 0, 1); blur = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(7)), dtype=float) / 255
    glow = glow * w + (1 - w) * blur(glow * w) / np.maximum(blur(w), .02)
    Image.fromarray((np.clip(np.vstack([seen, glow * 2.2]), 0, 1) * 255).astype('uint8')).save(f'{to}/{n}-map.webp', quality=88, method=6)
# The sheet of iron (plate.py), darker than it lies under the lamp so that words read on it, and its bright twin. All of one tint: in so dark a picture
# WebP turns the small differences of color into blotches, and below 94 it takes the pits out of the iron (look at it three times as bright).
def sheet(name, to_name, mean, much, q):
    t = np.asarray(rgba(name).convert('RGB'), dtype=float).mean(2, keepdims=True)
    Image.fromarray(np.clip((t - t.mean()) * much + np.array(mean), 0, 255).astype('uint8')).save(f'{to}/{to_name}.webp', quality=q, method=6)
sheet('plate-iron', 'tile', (31, 33, 35), .46, 95); sheet('plate-bright', 'bright', (163, 169, 173), .48, 91)
# The beam: as dark, but its worn edge keeps its light.
x = np.asarray(rgba('plate-beam'), dtype=float); k = np.clip((x[..., :3].mean(2, keepdims=True) - 120) / 90, 0, 1); k = k * k * (3 - 2 * k)
Image.fromarray(np.dstack([x[..., :3] * (.46 + .54 * k), x[..., 3]]).astype('uint8')).save(f'{to}/beam.webp', quality=92, method=6)
