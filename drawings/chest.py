"""The chest of the collection, sculpted with Blender (pip install bpy; its own Python environment).
   python drawings/chest.py <out.png> [width] [samples] [look]
   Blackened oak and brass, open and overflowing: gold, the five stones and a few cards. One light from the upper left."""
import bpy, math, random, sys, time
from mathutils import Vector, Matrix, Euler

out = sys.argv[1]; W = int(sys.argv[2]) if len(sys.argv) > 2 else 420; SPP = int(sys.argv[3]) if len(sys.argv) > 3 else 48
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = bpy.context.collection

# ---------- matter ----------
def mat(name, color, rough, metal=0.0, **k):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']; l = m.node_tree.links
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    for key, v in k.items(): b.inputs[key].default_value = v
    return m, n, l, b
def grain(m, n, l, b, dark, light, scale=(1.2, 14, 14), bump=0.25):
    t = n.new('ShaderNodeTexCoord'); mp = n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = scale
    no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = 3; no.inputs['Detail'].default_value = 8; no.inputs['Distortion'].default_value = 1.2
    r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = 0.32; r.color_ramp.elements[1].position = 0.72
    r.color_ramp.elements[0].color = (*dark, 1); r.color_ramp.elements[1].color = (*light, 1)
    bu = n.new('ShaderNodeBump'); bu.inputs['Strength'].default_value = bump; bu.inputs['Distance'].default_value = 0.02
    l.new(t.outputs['Object'], mp.inputs['Vector']); l.new(mp.outputs['Vector'], no.inputs['Vector']); l.new(no.outputs['Fac'], r.inputs['Fac'])
    l.new(r.outputs['Color'], b.inputs['Base Color']); l.new(no.outputs['Fac'], bu.inputs['Height']); l.new(bu.outputs['Normal'], b.inputs['Normal'])
w = mat('oak', (.03, .035, .04), .52); grain(*w, (.018, .023, .027), (.085, .102, .112)); OAK = w[0]
w = mat('oak in', (.02, .02, .02), .7); grain(*w, (.02, .021, .022), (.07, .072, .07)); INNER = w[0]
w = mat('brass', (.62, .40, .13), .24, 1); grain(*w, (.44, .25, .07), (.70, .43, .14), (1.6, 1.6, 1.6), .05); BRASS = w[0]
GOLD = mat('gold', (1.0, .62, .16), .2, 1)[0]; GOLD2 = mat('gold 2', (.95, .5, .1), .3, 1)[0]
HOLE = mat('hole', (0, 0, 0), .9)[0]
GEMS = {k: mat(k, c, .06, .55, **{'IOR': 2.2, 'Coat Weight': 1.0, 'Coat Roughness': .02, 'Emission Color': (*c, 1), 'Emission Strength': .1})[0] for k, c in {'W': (1, .86, .5), 'U': (.0, .13, .95), 'B': (.24, .04, .6), 'R': (.95, .015, .01), 'G': (.0, .5, .1)}.items()}
EDGE = mat('card edge', (.008, .010, .012), .4)[0]

# ---------- shapes ----------
def finish(o, m, bevel=0.012, seg=3, smooth=True):
    o.data.materials.append(m)
    if bevel:
        b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE'; b.angle_limit = math.radians(38); b.harden_normals = True
    if smooth:
        for p in o.data.polygons: p.use_smooth = True
    return o
def mesh(name, vs, fs):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update(); o = bpy.data.objects.new(name, me); C.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    return o
def box(x0, x1, y0, y1, z0, z1, m, bevel=0.012):
    v = [(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    return finish(mesh('box', v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]), m, bevel)
def ball(p, r, m, flat=1.0):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=12, radius=r, location=p); o = bpy.context.object; o.scale = flat if isinstance(flat, tuple) else (1, 1, flat); return finish(o, m, 0)

# x: along the front, y: depth (the front at -D), z: up
L, D, H, T = 1.5, 0.95, 1.12, 0.1
# the body: planks that stand a hair apart
n = 4; gap = 0.012; ph = H / n
for i in range(n):
    z0, z1 = i * ph + gap / 2, (i + 1) * ph - gap / 2
    box(-L, L, -D, -D + T, z0, z1, OAK); box(-L, L, D - T, D, z0, z1, OAK)
    box(L - T, L, -D + T, D - T, z0, z1, OAK); box(-L, -L + T, -D + T, D - T, z0, z1, OAK)
box(-L + T / 2, L - T / 2, -D + T / 2, D - T / 2, 0.02, 0.1, INNER, 0)
e = 0.028  # how far the brass stands out
def straps(xs, wide):
    for x in xs:
        box(x - wide / 2, x + wide / 2, -D - e - .006, -D + .02, -.026, H - .06, BRASS, .008)
        for k in range(4): ball((x, -D - e, .16 + k * (H - .3) / 3), .032, BRASS, (1, .6, 1))
straps((-.82, .82), .17)
for sx in (-1, 1):   # corner irons, front and back, and the rims
    for sy in (-1, 1):
        box(sx * L - (0 if sx < 0 else .15) - (e + .006 if sx < 0 else 0), sx * L + (.15 if sx < 0 else 0) + (e + .006 if sx > 0 else 0), sy * D - (e + .006 if sy < 0 else .02), sy * D + (.02 if sy < 0 else e + .006), -.026, H - .06, BRASS, .01)
        box(sx * L - (e + .005 if sx < 0 else .02), sx * L + (.02 if sx < 0 else e + .005), sy * D - (e + .005 if sy < 0 else .15), sy * D + (.15 if sy < 0 else e + .005), -.026, H - .06, BRASS, .01)
    for y in (-.78, .78):
        for k in range(4): ball((sx * (L + e), y * 1.08, .16 + k * (H - .3) / 3), .03, BRASS, (.6, 1, 1))
    x = sx * L
    box(min(x, x + sx * e), max(x, x + sx * e), -D, D, H - .11, H + .012, BRASS, .008); box(min(x, x + sx * e), max(x, x + sx * e), -D, D, -.02, .1, BRASS, .008)
    box(*sorted((x - sx * T, x)), -D, D, H - .02, H + .013, BRASS, .006)
    # the handle: a plate and a ring that hangs
    box(min(x, x + sx * .03), max(x, x + sx * .03), -.3, .3, .55, .8, BRASS, .01)
    for y in (-.21, .21): ball((x + sx * .05, y, .68), .055, BRASS)
    bpy.ops.mesh.primitive_torus_add(major_radius=.21, minor_radius=.03, major_segments=48, minor_segments=14, location=(x + sx * .075, 0, .62), rotation=(0, math.radians(90 - sx * 9), 0)); o = bpy.context.object; o.scale = (.8, 1, 1); finish(o, BRASS, 0)
for y in (-1, 1):
    y0, y1 = sorted((y * D, y * (D + e))); box(-L - e - .008, L + e + .008, y0 - (.008 if y < 0 else 0), y1 + (.008 if y > 0 else 0), H - .11, H + .014, BRASS, .008); box(-L, L, *sorted((y * D, y * (D - T))), H - .02, H + .0135, BRASS, .006); box(-L, L, y0, y1, -.02, .1, BRASS, .008)
# the lock
def shield(cx, y, cz, s, m, th=.05):
    pts = [(-.2, .2), (.2, .2), (.2, -.06), (.12, -.2), (0, -.28), (-.12, -.2), (-.2, -.06)]
    v = [(cx + a * s, yy, cz + b * s) for yy in (y - th, y) for a, b in pts]; k = len(pts)
    return finish(mesh('shield', v, [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]), m, .014)
shield(0, -D - .01, .76, 1.15, BRASS, .07)
bpy.ops.mesh.primitive_cylinder_add(radius=.045, depth=.02, location=(0, -D - .083, .78), rotation=(math.pi / 2, 0, 0)); finish(bpy.context.object, HOLE, 0)
box(-.02, .02, -D - .093, -D - .075, .64, .78, HOLE, 0)

# the lid: a barrel, hollow, hinged at the back and thrown open. Modelled shut, then turned.
R = 1.12; zc = H - math.sqrt(R * R - D * D); a0 = math.asin((H - zc) / R)
lid = []
def arc(r, a): return (-math.cos(a) * r, zc + math.sin(a) * r)
def shell(x0, x1, r0, r1, m, a_from=a0, a_to=math.pi - a0, seg=8, bevel=.01):
    v = []; f = []
    for i in range(seg + 1):
        a = a_from + (a_to - a_from) * i / seg
        for x in (x0, x1):
            for r in (r0, r1): y, z = arc(r, a); v.append((x, y, z))
    for i in range(seg):
        k = i * 4; f += [(k, k + 4, k + 5, k + 1), (k + 2, k + 3, k + 7, k + 6), (k, k + 2, k + 6, k + 4), (k + 1, k + 5, k + 7, k + 3)]
    f += [(0, 1, 3, 2), (seg * 4, seg * 4 + 2, seg * 4 + 3, seg * 4 + 1)]
    o = finish(mesh('shell', v, f), m, bevel); lid.append(o); return o
planks = 7; da = (math.pi - 2 * a0) / planks
for i in range(planks): shell(-L + .02, L - .02, R - T, R, OAK, a0 + i * da + .006, a0 + (i + 1) * da - .006, 5)
def cap(x0, x1, r, m, inner=None):
    seg = 28; pts = [arc(r, a0 + (math.pi - 2 * a0) * i / seg) for i in range(seg + 1)]
    if inner: pts += [arc(inner, a0 + (math.pi - 2 * a0) * i / seg) for i in range(seg, -1, -1)]
    k = len(pts); v = [(x, y, z) for x in (x0, x1) for y, z in pts]
    if inner:
        h = seg + 1; f = []
        for i in range(seg): j = 2 * h - 1 - i; f += [(i, i + 1, j - 1, j), (k + i, k + j, k + j - 1, k + i + 1)]
    else: f = [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))]
    f += [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    o = finish(mesh('cap', v, f), m, .01); lid.append(o)
for s in (-1, 1):
    x = s * L; cap(*sorted((x - s * T, x)), R - .02, OAK); cap(*sorted((x - s * .02, x + s * e)), R + e, BRASS, R - .12)
for x in (-.82, .82): shell(x - .085, x + .085, R - .01, R + e, BRASS, seg=28)
for x in (-.82, .82): shell(x - .07, x + .07, R - T - .022, R - T + .01, BRASS, seg=28)   # they go round inside too
def on_lid(o): lid.append(o); return o
on_lid(box(-L - e, L + e, -D - e, -D + .1, H + .0, H + .11, BRASS, .01))     # the rim that meets the lock
on_lid(box(-L - e, L + e, D - .1, D + e, H + .0, H + .11, BRASS, .01))
for s in (-1, 1): on_lid(box(*sorted((s * (L - .1), s * (L + e + .006))), -D - e - .006, -D + .11, H - .004, H + .2, BRASS, .012))
for x in (-1.41, -.82, -.3, .3, .82, 1.41): on_lid(ball((x, -D + .05, H - .002), .027, BRASS, .7))
on_lid(box(-.13, .13, -D - e - .035, -D - e + .01, H - .16, H + .1, BRASS, .012))
turn = Matrix.Translation((0, D, H + .015)) @ Matrix.Rotation(math.radians(-104), 4, 'X') @ Matrix.Translation((0, -D, -H))
bpy.context.view_layer.update()
for o in lid: o.matrix_world = turn @ o.matrix_world
for x in (-.82, .82):
    bpy.ops.mesh.primitive_cylinder_add(radius=.05, depth=.34, location=(x, D + .03, H + .02), rotation=(0, math.pi / 2, 0)); finish(bpy.context.object, BRASS, .01)

# ---------- what is in it ----------
def coin_mesh():
    r, t = .125, .03; prof = [(0, t * .28), (r * .74, t * .28), (r * .8, t * .5), (r * .97, t * .5), (r, t * .3), (r, -t * .3), (r * .97, -t * .5), (r * .8, -t * .5), (r * .74, -t * .28), (0, -t * .28)]
    seg = 36; v = [(0, 0, prof[0][1])]; f = []; inner = prof[1:-1]
    for a in range(seg):
        for (q, z) in inner: v.append((math.cos(a / seg * 2 * math.pi) * q, math.sin(a / seg * 2 * math.pi) * q, z))
    v.append((0, 0, prof[-1][1])); k = len(inner)
    for a in range(seg):
        b = (a + 1) % seg; p, q = 1 + a * k, 1 + b * k; f.append((0, p, q)); f.append((len(v) - 1, q + k - 1, p + k - 1))
        for i in range(k - 1): f.append((p + i, p + i + 1, q + i + 1, q + i))
    me = bpy.data.meshes.new('coin'); me.from_pydata(v, [], f); me.update()
    for p in me.polygons: p.use_smooth = True
    return me
CM = coin_mesh(); CM.materials.append(GOLD); CM2 = CM.copy(); CM2.materials[0] = GOLD2
bpy.ops.rigidbody.world_add(); rw = S.rigidbody_world; rw.substeps_per_frame = 8; rw.solver_iterations = 20; rw.point_cache.frame_end = 90
def body(o, kind, shape, **k):
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.rigidbody.object_add(); o.select_set(False)
    o.rigid_body.type = kind; o.rigid_body.collision_shape = shape; o.rigid_body.friction = k.get('friction', .6); o.rigid_body.restitution = 0
    o.rigid_body.use_margin = True; o.rigid_body.collision_margin = .002
    if kind == 'ACTIVE': o.rigid_body.mass = k.get('mass', .1); o.rigid_body.linear_damping = .12; o.rigid_body.angular_damping = .25
# what holds the coins, unseen: four walls, the lid's hollow, the ground, and a mound that fills most of the chest
hid = []
for a in ((-L, L, -D, -D + T, 0, H), (-L, L, D - T, D, 0, H), (-L, -L + T, -D, D, 0, H), (L - T, L, -D, D, 0, H), (-6, 6, -6, 6, -.4, -.02), (-L, L, D + .02, D + .1, H, H + 1.6), (-L - .02, -L + .1, D - .05, D + 1, H, H + 1.8), (L - .1, L + .02, D - .05, D + 1, H, H + 1.8)):
    o = box(*a, HOLE, 0); o.hide_render = True; body(o, 'PASSIVE', 'BOX'); hid.append(o)
g = 28; v = []; f = []
def heap(x, y): return .93 + .47 * math.exp(-((x / 1.0) ** 2 + ((y - .16) / .7) ** 2))
for i in range(g + 1):
    for j in range(g + 1): x, y = -L + T + (2 * L - 2 * T) * i / g, -D + T + (2 * D - 2 * T) * j / g; v.append((x, y, heap(x, y)))
for i in range(g):
    for j in range(g): a = i * (g + 1) + j; f.append((a, a + g + 1, a + g + 2, a + 1))
mound = finish(mesh('mound', v, f), GOLD2, 0); body(mound, 'PASSIVE', 'MESH', friction=.9)
coins = []
spots = []
for layer in range(6):
    for i in range(-7, 8):
        for j in range(-4, 5):
            x, y = (i + (j % 2) / 2 + random.uniform(-.2, .2)) * .235, (j + random.uniform(-.2, .2)) * .205 + .02
            lim = 1 - layer * .11
            if abs(x) < 1.32 * lim and -.8 * lim < y < .78 * lim: spots.append((x, y, heap(x, y) + .09 + layer * .1))
for k in range(34): spots.append((random.uniform(-1.25, 1.25), random.uniform(-.98, -.86), H + .12 + random.random() * .35))     # those that slip over the edge
for k in range(12): spots.append((random.uniform(1.5, 1.72), random.uniform(-.8, .5), H + .1 + random.random() * .3))
for i, spot in enumerate(spots):
    o = bpy.data.objects.new('coin', CM if i % 3 else CM2); C.objects.link(o)
    o.location = spot; o.rotation_euler = (random.uniform(-.38, .38), random.uniform(-.38, .38), 0)
    body(o, 'ACTIVE', 'CONVEX_HULL', friction=.95); coins.append(o)
S.frame_end = 90
for fr in range(1, 91): S.frame_set(fr)
dg = bpy.context.evaluated_depsgraph_get(); held = [(o, o.evaluated_get(dg).matrix_world.copy()) for o in coins]
for o, m in held:
    o.rigid_body.type = 'PASSIVE'
bpy.ops.rigidbody.world_remove()
rest = []
for o, m in held:
    o.matrix_world = m; p = m.translation
    inside = abs(p.x) < L - T - .02 and abs(p.y) < D - T - .02
    stuck = .2 < p.z < H - .02 and not inside    # hanging in the wood
    if stuck or p.z < -.5 or abs(p.x) > 2.3 or p.y > D + .2 or p.y < -2: bpy.data.objects.remove(o)
    else: rest.append(o)
# some lie on the ground before it, a few on top of another
lain = []
while len(lain) < 30:
    x, y = (random.gauss(.2, .8), random.uniform(-1.95, -1.16)) if len(lain) < 23 else (random.uniform(1.72, 2.05), random.uniform(-1.0, .35))
    if abs(x) > 2.1 or any((x - a) ** 2 + (y - b) ** 2 < .066 for a, b in lain) or (x - .98) ** 2 + (y + 1.5) ** 2 < .08: continue
    lain.append((x, y))
for i, (x, y) in enumerate(lain):
    for up in range(2 if i % 5 == 0 else 1):
        o = bpy.data.objects.new('coin', CM if (i + up) % 3 else CM2); C.objects.link(o); o.location = (x + up * .055, y + up * .03, -.003 + up * .032); o.rotation_euler = (up * .09, up * -.12, random.random() * 6)
print('t', round(time.process_time())); print('coins', len(rest), 'outside', sum(1 for o in rest if o.matrix_world.translation.z < .3))
top = lambda x, y: max([o.matrix_world.translation.z for o in rest if (o.matrix_world.translation.x - x) ** 2 + (o.matrix_world.translation.y - y) ** 2 < .05] or [heap(x, y)])
def gem(k, x, y, r, rot, dz=.08, z=None):
    n = 8; v = []
    for q, h, off in ((.56, .34, 0), (1, .06, .5), (0, -.8, 0)):
        if q == 0: v.append((0, 0, h * r)); continue
        for i in range(n): a = (i + off) / n * 2 * math.pi; v.append((math.cos(a) * q * r, math.sin(a) * q * r, h * r))
    f = [tuple(range(n))]
    for i in range(n): j = (i + 1) % n; f += [(i, n + i, j), (j, n + i, n + j), (n + i, 2 * n, n + j)]
    o = mesh('gem', v, f); o.data.materials.append(GEMS[k]); o.location = (x, y, (top(x, y) if z is None else z) + dz); o.rotation_euler = rot
gem('U', -.66, -.36, .2, (.5, .25, .2), .13); gem('R', .55, -.4, .19, (.45, -.3, .5), .12); gem('G', -.05, -.3, .18, (.55, .1, .9), .12); gem('W', 1.02, -.12, .16, (.4, .4, .2), .11); gem('B', -1.12, -.02, .16, (.35, -.35, .4), .11)
gem('U', .98, -1.5, .15, (.45, .3, .4), .1, -.02)
# cards: the app's own back, a plain field with an anvil, never a real one
def card(x, y, z, rot, s=1.0):
    w, h, t, rad = .5 * s, .7 * s, .012, .035 * s
    def rr(w, h, r, k=8): return [(sx * (w - r) + math.cos(a) * r, sy * (h - r) + math.sin(a) * r) for sx, sy, b in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)) for a in [math.radians(b + 90 * i / k) for i in range(k + 1)]]
    p = rr(w / 1, h / 1, rad); k = len(p); v = [(a, zz, b) for zz in (-t / 2, t / 2) for a, b in p]
    o = mesh('card', v, [tuple(range(k)), tuple(range(2 * k - 1, k - 1, -1))] + [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]); o.data.materials.append(EDGE)
    parts = [o]
    q = rr(w * .9, h * .925, rad * .6); o = mesh('field', [(a, -t / 2 - .001, b) for a, b in q], [tuple(range(len(q)))]); o.data.materials.append(BACK); parts.append(o)
    # the anvil of the app, hot
    a = [(-28, 13), (-12, 13), (-12, 16), (28, 16), (28, 10), (19, 8), (13, 4), (10, -2), (11, -8), (20, -13), (20, -18), (-19, -18), (-19, -13), (-10, -8), (-9, -2), (-12, 2), (-20, 7)]
    o = mesh('anvil', [(x_ * w / 50, -t / 2 - .003, y_ * w / 50) for x_, y_ in a], [tuple(range(len(a)))]); o.data.materials.append(LINE); parts.append(o)
    bpy.context.view_layer.update(); M = Matrix.Translation((x, y, z)) @ Euler(rot).to_matrix().to_4x4()
    for o in parts: o.matrix_world = M @ o.matrix_world
BACK = mat('back', (.012, .035, .042), .35)[0]; LINE = mat('line', (.12, .75, .9), .3, 0, **{'Emission Color': (.05, .75, 1, 1), 'Emission Strength': 1.6})[0]
card(-.5, .34, 1.52, (math.radians(-16), math.radians(-15), math.radians(-6))); card(.02, .42, 1.62, (math.radians(-18), math.radians(3), math.radians(3))); card(.55, .33, 1.5, (math.radians(-15), math.radians(19), math.radians(9)))

# ---------- light, eye ----------
bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -.02)); fl = bpy.context.object; fl.is_shadow_catcher = True
def area(p, to, size, power, color):
    d = bpy.data.lights.new('l', 'AREA'); d.size = size; d.energy = power; d.color = color; o = bpy.data.objects.new('l', d); C.objects.link(o); o.location = p; o.rotation_euler = (Vector(to) - Vector(p)).to_track_quat('-Z', 'Y').to_euler(); return o
area((-4.5, -4.5, 6), (0, 0, .8), 2.6, 620, (1, .95, .88)); area((5.5, -2.5, 3), (.6, 0, .6), 3.5, 190, (.55, .85, 1)); area((1.5, 5, 5), (0, .4, 1.2), 2.5, 330, (.45, .9, 1)); area((0, -6, 1.2), (0, 0, .7), 4, 70, (.8, .92, 1))
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.03, .045, .05, 1); w.node_tree.nodes['Background'].inputs[1].default_value = 1.1
cam = bpy.data.cameras.new('c'); co = bpy.data.objects.new('c', cam); C.objects.link(co); S.camera = co
el, az, dist = math.radians(24), math.radians(-61), 14; aim = Vector((0.0, .16, 1.12))
co.location = aim + Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el))) * dist; co.rotation_euler = (aim - co.location).to_track_quat('-Z', 'Y').to_euler()
cam.lens = 100
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 7; S.render.threads_mode = 'FIXED'; S.render.threads = 4
S.render.film_transparent = True; S.render.resolution_x = W; S.render.resolution_y = int(W * .96); S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .35
S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.filepath = out
bpy.ops.render.render(write_still=True)
