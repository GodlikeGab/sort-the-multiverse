"""
The fire behind the decks, burned once in a small wind tunnel and kept as pictures: gas that rises because it is hot, turns over
itself, and glows for as long as it has something to burn. Seen from the front, 112 moments of it lie beside each other in one file:

    python drawings/fire.py apps/magic/iron/flames.webp [threads]        (numpy, scipy, numba, pillow; about six minutes)

Sideways the tunnel closes on itself, so the picture can be laid side by side. molten.ts plays it and gives it its colours.
"""
import os, sys, time
import numpy as np, scipy.fft as fft
from numba import njit, prange, set_num_threads
from PIL import Image
OUT, WARM, KEEP = sys.argv[1], 107, 112; set_num_threads(int(sys.argv[2]) if len(sys.argv) > 2 else 3)
X, Y, Z = 256, 48, 232  # wide, deep, high; the uppermost part only takes the gas away
SUB = 2; DT = 1 / SUB
rng = np.random.default_rng(11)

@njit(parallel=True, fastmath=True, cache=True)
def carry(f, u, v, w, dt, out):
    nx, ny, nz = f.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz):
                # Half a step back, look at the wind there, then the whole step.
                x = i - .5 * dt * u[i, j, k]; y = j - .5 * dt * v[i, j, k]; z = k - .5 * dt * w[i, j, k]
                a = int(np.floor(x + .5)) % nx; b = int(np.floor(y + .5)) % ny; c = min(max(int(np.floor(z + .5)), 0), nz - 1)
                x = i - dt * u[a, b, c]; y = j - dt * v[a, b, c]; z = min(max(k - dt * w[a, b, c], 0.), nz - 1.001)
                x0 = int(np.floor(x)); y0 = int(np.floor(y)); z0 = int(z); fx = x - x0; fy = y - y0; fz = z - z0
                x0 %= nx; y0 %= ny; x1 = (x0 + 1) % nx; y1 = (y0 + 1) % ny; z1 = z0 + 1
                p = f[x0, y0, z0] * (1 - fz) + f[x0, y0, z1] * fz; q = f[x1, y0, z0] * (1 - fz) + f[x1, y0, z1] * fz
                r = f[x0, y1, z0] * (1 - fz) + f[x0, y1, z1] * fz; s = f[x1, y1, z0] * (1 - fz) + f[x1, y1, z1] * fz
                out[i, j, k] = (p * (1 - fx) + q * fx) * (1 - fy) + (r * (1 - fx) + s * fx) * fy

@njit(parallel=True, fastmath=True, cache=True)
def sharpen(f, there, back, low, high, out):
    # What the way there and back again has lost is given back by half (MacCormack).
    nx, ny, nz = f.shape
    for i in prange(nx):
        for j in range(ny):
            for k in range(nz): out[i, j, k] = min(max(there[i, j, k] + .5 * (f[i, j, k] - back[i, j, k]), low), high)

def move(f, u, v, w, sharp=False, low=0., high=1.):
    a = np.empty_like(f); carry(f, u, v, w, DT, a)
    if not sharp: return a
    b = np.empty_like(f); carry(a, u, v, w, -DT, b); c = np.empty_like(f); sharpen(f, a, b, low, high, c); return c

kx = np.fft.fftfreq(X) * 2 * np.pi; ky = np.fft.fftfreq(Y) * 2 * np.pi; kz = np.fft.rfftfreq(Z) * 2 * np.pi
KX, KY, KZ = [a.astype(np.float32) for a in np.meshgrid(kx, ky, kz, indexing='ij')]
SX, SY, SZ = np.sin(KX), np.sin(KY), np.sin(KZ); K2 = SX**2 + SY**2 + SZ**2; K2[K2 < 1e-6] = 1e9
def still(u, v, w, swell):
    # Gas does not pile up: what would is turned aside. `swell` is where the fire makes more of it.
    a, b, c = (fft.rfftn(f, workers=3) for f in (u, v, w)); s = fft.rfftn(swell, workers=3)
    d = (1j * (SX * a + SY * b + SZ * c) - s) / K2
    return tuple(fft.irfftn(f + 1j * S * d, s=u.shape, workers=3).astype(np.float32) for f, S in ((a, SX), (b, SY), (c, SZ)))
@njit(parallel=True, fastmath=True, cache=True)
def curl(u, v, w, e, dt):
    nx, ny, nz = u.shape; ox = np.zeros_like(u); oy = np.zeros_like(u); oz = np.zeros_like(u); m = np.zeros_like(u)
    for i in prange(nx):
        a, b = (i + 1) % nx, i - 1
        for j in range(ny):
            c, d = (j + 1) % ny, j - 1
            for k in range(1, nz - 1):
                ox[i, j, k] = .5 * (w[i, c, k] - w[i, d, k] - v[i, j, k + 1] + v[i, j, k - 1])
                oy[i, j, k] = .5 * (u[i, j, k + 1] - u[i, j, k - 1] - w[a, j, k] + w[b, j, k])
                oz[i, j, k] = .5 * (v[a, j, k] - v[b, j, k] - u[i, c, k] + u[i, d, k])
                m[i, j, k] = np.sqrt(ox[i, j, k] ** 2 + oy[i, j, k] ** 2 + oz[i, j, k] ** 2)
    for i in prange(nx):
        a, b = (i + 1) % nx, i - 1
        for j in range(ny):
            c, d = (j + 1) % ny, j - 1
            for k in range(1, nz - 1):
                gx = m[a, j, k] - m[b, j, k]; gy = m[i, c, k] - m[i, d, k]; gz = m[i, j, k + 1] - m[i, j, k - 1]; q = e * dt / (np.sqrt(gx * gx + gy * gy + gz * gz) + 1e-4)
                u[i, j, k] += q * (gy * oz[i, j, k] - gz * oy[i, j, k]); v[i, j, k] += q * (gz * ox[i, j, k] - gx * oz[i, j, k]); w[i, j, k] += q * (gx * oy[i, j, k] - gy * ox[i, j, k])

@njit(parallel=True, fastmath=True, cache=True)
def round_about(f):
    nx, ny, nz = f.shape; o = f.copy()
    for i in prange(nx):
        for j in range(ny):
            for k in range(1, nz - 1): o[i, j, k] = (f[i - 1, j, k] + f[(i + 1) % nx, j, k] + f[i, j - 1, k] + f[i, (j + 1) % ny, k] + f[i, j, k - 1] + f[i, j, k + 1]) / 6
    return o

x, y, z = np.meshgrid(np.arange(X), np.arange(Y), np.arange(Z), indexing='ij'); zz = z.astype(np.float32)
zz = np.asarray(zz); hold = np.clip((zz - 196) / 34, 0, 1) ** 1.5 * .35 + np.clip((4 - zz) / 4, 0, 1) * .8  # above and below nothing moves
N = 8; LOW = 42; xl, yl, zl = (a[:, :, :LOW].astype(np.float32) for a in (x, y, z))
WAVES = [(k, .21 * rng.uniform(.7, 1.3) / k ** .2, rng.uniform(0, 6.3), rng.choice([-1, 1]) * rng.uniform(.4, .85) * k ** .7) for k in (1, 2, 3, 4, 5, 6, 8, 11, 15)]
u, v, w, T, R = (np.zeros((X, Y, Z), np.float32) for _ in range(5)); kept = []; t0 = time.time()
for n in range((WARM + KEEP) * SUB):
    t = n * DT / 30
    feed = np.zeros((X, Y, LOW), np.float32)
    line = np.arange(X) / X * 2 * np.pi
    a = np.clip(.52 + sum(c * np.sin(k * line + p + o * t) for k, c, p, o in WAVES), 0, 1)[:, None, None].astype(np.float32)
    by = Y / 2 + 5 * np.sin(2 * line + 1. * t)[:, None, None] + 3.2 * np.sin(5 * line - 1.6 * t)[:, None, None]
    feed = a * np.exp(-(((yl - by) / (6 + 5 * a)) ** 2 + ((zl - 11) / 7.5) ** 2) ** 1.5)
    feed = np.concatenate([feed.astype(np.float32), np.zeros((X, Y, Z - LOW), np.float32)], 2); R = np.maximum(R, feed); T = np.maximum(T, np.minimum(1, feed * 1.3))
    curl(u, v, w, .34, DT); w += DT * (.46 * T + .1 * np.maximum(0, 1.2 - w)); u += DT * (.07 * np.sin(1.4 * t + zz * .026) + .05 * np.sin(3.2 * t + zz * .045 + 1)).astype(np.float32); keep = ((1 - DT * hold) * (1 - .012 * DT)).astype(np.float32); u *= keep; v *= keep; w *= keep
    u, v, w = still(u, v, w, (.2 * feed + .02 * (R > .02) * T).astype(np.float32))
    np.clip(w, -9, 9, out=w)
    T, R = move(T, u, v, w, True), .6 * move(R, u, v, w, True) + .4 * move(R, u, v, w); u, v, w = move(u, u, v, w), move(v, u, v, w), move(w, u, v, w)
    R = np.maximum(0, .92 * R + .08 * round_about(R) - DT * .0235 * (1.75 - 1.3 * R)); T = np.clip(T + DT * (.05 * (R > .03) * (1 - T) - .026 * T), 0, 1); R[:, :, -8:] = 0; T[:, :, -8:] = 0
    if n % SUB == SUB - 1 and n // SUB >= WARM: kept.append(np.stack([R.sum(1), (np.exp(-((R - .26) / .13) ** 2) * (R > .01)).sum(1), (np.minimum(R, .5) * T).sum(1)]).astype(np.float32))
    if n % 40 == 0: print(n // SUB, round(time.time() - t0, 1), 's', 'wind', round(float(np.abs(w).max()), 1), 'fire up to', int(np.max(np.where(R > .05)[2], initial=0)), flush=True)
f = np.stack(kept).transpose(0, 1, 3, 2)[:, :, ::-1][:, :, 8:224]

# What the eye sees: thin bright sheets where it burns, and at its foot the heat itself.
def ss(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
up = np.linspace(1, 0, f.shape[2])[:, None]; sheet, hot = 1 - np.exp(-.13 * f[:, 1]), 1 - np.exp(-.2 * f[:, 2])
x = np.clip(.8 * hot * ss(.95, .2, up) + .75 * sheet * (.45 + .75 * up ** .5), 0, 1.05) / 1.05
x = (x ** .5 * 255).astype(np.uint8)  # the dark parts get their share of the 256 steps; molten.ts takes it back
# 14 in a row, each with two columns of its neighbour on both sides.
N, Z, W = x.shape; out = Image.new('L', (14 * (W + 4), N // 14 * Z))
for i, p in enumerate(x): out.paste(Image.fromarray(np.concatenate([p[:, -2:], p, p[:, :2]], 1)), (i % 14 * (W + 4), i // 14 * Z))
out.save(OUT, quality=55, method=6); print(out.size, os.path.getsize(OUT) // 1024, 'KB')
