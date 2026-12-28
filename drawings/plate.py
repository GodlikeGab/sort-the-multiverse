"""The iron everything that is pressed is made of: a sheet beaten flat, blow beside blow. It goes on without a seam, because the
   blows, the pits and the light do. Modeled and lit with Blender (pip install bpy, in a Python environment of its own).
   python drawings/plate.py <iron|bright|beam> <out.png> [pixels] [samples]
     iron    as it comes off the anvil, black, with its scale
     bright  the same blows, most of them ground away again, and the lines the grinding left
     beam    a bar of the iron, two pieces long and half a piece high, its upper edge beaten round"""
import bpy, math, sys
import numpy as np

what, out = sys.argv[1:3]
W = int(sys.argv[3]) if len(sys.argv) > 3 else 780
SPP = int(sys.argv[4]) if len(sys.argv) > 4 else 160
BRIGHT, BEAM = what == 'bright', what == 'beam'
SIDE, BLOWS, EDGE = 2.0, 230, 48        # one piece, how many blows are in it, pixels rendered beside it for the denoiser
R = np.random.default_rng(11)
N = W                                  # a vertex for every pixel

# ---------- the blows ----------
def far_apart(n, tries=60):
    """Places over the piece that keep their distance, across its edges too."""
    p = [R.random(2)]
    while len(p) < n:
        c = R.random((tries, 2)); d = np.abs(c[:, None] - np.array(p)[None]); d = np.minimum(d, 1 - d); p.append(c[np.argmax((d ** 2).sum(2).min(1) * R.uniform(.55, 1, tries))])
    return np.array(p)
def waves(lo, hi, stretch=1.0):
    """Noise with waves between lo and hi long, in 780ths of the piece; stretched: longer from left to right."""
    f = np.fft.fftfreq(N)[:, None], np.fft.fftfreq(N)[None] * stretch; k = np.hypot(*f); k[0, 0] = 1e-9; l = 780 / N / k
    band = np.exp(-(np.log(l / math.sqrt(lo * hi)) / (math.log(hi / lo) / 2 + .2)) ** 2 * 1.2); a = np.fft.ifft2(np.fft.fft2(R.standard_normal((N, N))) * band).real; return a / a.std()
at = far_apart(BLOWS); mid = SIDE / math.sqrt(BLOWS)
g = np.arange(N) / N; X, Y = np.meshgrid(g, g); X = X + waves(120, 480) * .0024; Y = Y + waves(120, 480) * .0024      # no blow is a perfect circle
k = math.sqrt(BLOWS / 60); soft = .0011 / k                # smaller blows are as steep as large ones
curve = .8 * k * (.52 if BRIGHT else 1)
acc = np.zeros((N, N)); best, next_ = np.full((N, N), np.inf), np.full((N, N), np.inf)
hs = []
for i, (cx, cy) in enumerate(at):
    dx, dy = (X - cx + .5) % 1 - .5, (Y - cy + .5) % 1 - .5; dx, dy = dx * SIDE, dy * SIDE
    a = R.uniform(0, math.pi); q = R.uniform(.82, 1.2); u, v = (dx * math.cos(a) + dy * math.sin(a)) * q, (dy * math.cos(a) - dx * math.sin(a)) / q
    tilt = R.normal(0, .05, 2) * (.5 if BRIGHT else 1)
    hs.append((u * u + v * v) * curve / 2 + dx * tilt[0] + dy * tilt[1] - R.uniform(0, .42) * mid * mid * curve / 4)
    next_ = np.minimum(next_, np.maximum(best, hs[-1])); best = np.minimum(best, hs[-1])
for h in hs: acc += np.exp(-np.clip((h - best) / soft, 0, 60))
H = best - soft * np.log(acc)
wide, fine, pits = waves(240, 800), waves(4, 14), waves(12, 52)
if BRIGHT: H = H + wide * .0008 + waves(2.6, 6, .012) * .00006        # the grinding goes from left to right
else: H = H + wide * .0022 + np.minimum(pits + .8, 0) * .0002 + fine * .00002
scale = np.clip(waves(80, 520) * .24 + pits * .07 + .5, 0, 1)                          # where the scale stayed on
worn = np.exp(-((next_ - best) / (curve * mid) / (2.6 * SIDE / 780)) ** 2) * np.clip(.6 + .45 * waves(50, 260), 0, 1) * .35 if BRIGHT else np.zeros_like(H)      # where two blows meet, the grinding caught it most

if BEAM:
    # Its upper edge runs a little up and down, as a hammer leaves it, and goes over in a quarter round.
    m_ = lambda a: np.concatenate([a, a], 1)[:N // 2 + EDGE]; line = np.convolve(np.tile(waves(200, 700)[0], 3), np.ones(9) / 9, 'same')[N:2 * N]
    H, scale = m_(H), m_(scale); d = (np.arange(H.shape[0])[:, None] - m_(np.tile(line, (N, 1)))[:1] * 1.6 - 5) / N * SIDE; r_ = .036
    H = H * np.clip(d / r_ / 2, 0, 1) - np.where(d < r_, r_ - np.sqrt(np.clip(r_ * r_ - (r_ - np.clip(d, 0, r_)) ** 2, 0, None)), 0); GONE = d < 0
    worn = np.clip(1 - np.abs(d / r_ - .42) / .42, 0, 1) * np.clip(.8 + .3 * m_(waves(60, 300)), .3, 1)            # the edge is rubbed bright by what passes over it

# ---------- the piece, three by three ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = bpy.context.collection
A, B = (H.shape[0] - 1, 2 * N) if BEAM else (N, N)      # rows and columns of faces
j, i = np.arange(A + 1) % H.shape[0], np.arange(B + 1) % B; x, y = np.arange(B + 1) / N * SIDE - B / N * SIDE / 2, SIDE / (4 if BEAM else 2) - np.arange(A + 1) / N * SIDE
V = np.stack([np.tile(x, A + 1), np.repeat(y, B + 1), H[np.ix_(j, i)].ravel()], 1)
a = (np.arange(A)[:, None] * (B + 1) + np.arange(B)[None]).ravel(); F = np.stack([a, a + B + 1, a + B + 2, a + 1], 1)
if BEAM: F = F[~GONE[:A].ravel()]
me = bpy.data.meshes.new('m'); me.vertices.add(len(V)); me.vertices.foreach_set('co', V.astype('f').ravel()); me.loops.add(F.size); me.loops.foreach_set('vertex_index', F.astype('i').ravel())
me.polygons.add(len(F)); me.polygons.foreach_set('loop_start', np.arange(len(F), dtype='i') * 4); me.polygons.foreach_set('use_smooth', np.ones(len(F), dtype=bool)); me.update()
# The slope over the seam is the slope of the piece that goes on there, so the light is the same on both sides.
gx, gy = (np.roll(H, -1, 1) - np.roll(H, 1, 1)) * N / SIDE / 2, (np.roll(H, -1, 0) - np.roll(H, 1, 0)) * N / SIDE / 2
n = np.stack([-gx, gy, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True); me.normals_split_custom_set_from_vertices(n[np.ix_(j, i)].reshape(-1, 3).tolist())
c = me.color_attributes.new('scale', 'FLOAT_COLOR', 'POINT'); s, q = scale[np.ix_(j, i)].ravel(), worn[np.ix_(j, i)].ravel(); c.data.foreach_set('color', np.stack([s, q, q, np.ones_like(s)], 1).astype('f').ravel())
for i in (-1, 0, 1):
    for k in (0,) if BEAM else (-1, 0, 1): o = bpy.data.objects.new('o', me); o.location = (i * SIDE * B / N, k * SIDE, 0); C.objects.link(o)

m = bpy.data.materials.new('iron'); m.use_nodes = True; T = m.node_tree; b = T.nodes['Principled BSDF']; b.inputs['Metallic'].default_value = 1
at_ = T.nodes.new('ShaderNodeVertexColor'); at_.layer_name = 'scale'; two = T.nodes.new('ShaderNodeSeparateColor'); T.links.new(at_.outputs['Color'], two.inputs['Color'])
def ramp(stops, to):
    r = T.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    for q, (p, v) in zip(e, stops): q.position = p; q.color = (*(v if isinstance(v, tuple) else (v,) * 3), 1)
    x = T.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs['B'].default_value = ((.93, .94, .95, 1) if BRIGHT else (.50, .52, .54, 1)) if to == 'Base Color' else (.14 if BRIGHT else .2,) * 3 + (1,)
    T.links.new(two.outputs['Red'], r.inputs['Fac']); T.links.new(r.outputs['Color'], x.inputs['A']); T.links.new(two.outputs['Green'], x.inputs['Factor']); T.links.new(x.outputs['Result'], b.inputs[to])
if BRIGHT: ramp([(.2, (.60, .62, .635)), (.8, (.70, .715, .725))], 'Base Color'); ramp([(.2, .22), (.8, .17)], 'Roughness'); b.inputs['Anisotropic'].default_value = .5
else: ramp([(.25, (.064, .067, .072)), (.8, (.086, .090, .096))], 'Base Color'); ramp([(.25, .34), (.8, .28)], 'Roughness')
me.materials.append(m)

# ---------- the light: only from directions, never from a place ----------
w, h = 512, 256; el = (np.arange(h) + .5) / h * math.pi - math.pi / 2; az = (.5 - (np.arange(w) + .5) / w) * math.tau
z = np.sin(el)[:, None] * np.ones(w); px = np.cos(el)[:, None] * np.cos(az)[None]; py = np.cos(el)[:, None] * np.sin(az)[None]        # as Blender lays a sky round
up, side = np.degrees(np.arctan2(py, z)), np.degrees(np.arctan2(px, z)); go = lambda v, a, b_: np.clip((v - a) / (b_ - a), 0, 1) ** 2 * (3 - 2 * np.clip((v - a) / (b_ - a), 0, 1))
def window(u, du, s, ds, e): return go(-np.abs(up - u), -du - e, -du) * go(-np.abs(side - s), -ds - 25, -ds)
L = .010 + 1.5 * window(22, 7, -8, 34, 16) + .55 * window(8, 3, 6, 40, 4) + .11 * window(-26, 12, 10, 40, 14) + .5 * window(70, 9, -20, 30, 8)
sky = np.stack([L * .94, L * .975, L, np.ones_like(L)], 2).astype('f'); im = bpy.data.images.new('sky', w, h, float_buffer=True, alpha=False); im.colorspace_settings.name = 'Non-Color'; im.pixels.foreach_set(sky.ravel()); im.update()
wo = bpy.data.worlds.new('w'); S.world = wo; wo.use_nodes = True; e = wo.node_tree.nodes.new('ShaderNodeTexEnvironment'); e.image = im; bg = wo.node_tree.nodes['Background']; bg.inputs[1].default_value = 1.0 if BRIGHT else 1.7; wo.node_tree.links.new(e.outputs['Color'], bg.inputs[0])

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera = cam; cam.location = (0, 0, 3); cam.data.type = 'ORTHO'; PX, PY = (2 * W, W // 2) if BEAM else (W, W); cam.data.ortho_scale = SIDE * (PX + 2 * EDGE) / W
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 3; S.render.threads_mode = 'FIXED'; S.render.threads = 2
S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .3
S.render.film_transparent = BEAM; S.render.resolution_x, S.render.resolution_y = PX + 2 * EDGE, PY + 2 * EDGE; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '8'
S.render.filepath = out; bpy.ops.render.render(write_still=True)
i = bpy.data.images.load(out); q = np.empty(len(i.pixels), 'f'); i.pixels.foreach_get(q); q = q.reshape(PY + 2 * EDGE, PX + 2 * EDGE, 4)[EDGE:-EDGE, EDGE:-EDGE]
o = bpy.data.images.new('piece', PX, PY, alpha=True); o.pixels.foreach_set(np.ascontiguousarray(q).ravel()); o.filepath_raw = out; o.file_format = 'PNG'; o.save()
