"""The iron of the app, modeled and lit with Blender (pip install bpy, in a Python environment of its own).
   python drawings/iron.py <what> <cold|hot|mask> <out.png> [width] [samples]
     mold    the round one a deck stands on: four channels to pour into, one for each temper
     card    the one a commander lies in: the same four round a card, seen from above
     basin   one wide channel seen from above, round a figure
     beam    the one along the foot of the page, that the taskbar stands on
     tile    a piece of the plain iron, for everything that is pressed
     rim     the beaten edge of a plate, laid over the tile (its middle is cut out in parts.py); hot: the same, glowing
     well    the edge of what is sunk into the iron, and the shade it throws
     stud    the edge of a round plate
     frame   a channel round a panel
     boss    the collar the round button in the middle of a table sits in, with a channel round it
     back    the back of a card: a plate with an anvil standing out of it
     far, near   the two beds of a table that lies back, wider towards the eye
   cold: empty. hot: metal in every channel, and its light on the iron. mask: where that metal is seen, white.
   The mold is seen by the eye the page has: a plane turned by 70 degrees, a perspective of 2.24 and its origin at
   -0.574, all in widths of the mold (look.css). drawings/iron.sh makes everything, maps.py what the living metal needs."""
import bpy, math, sys
from mathutils import Vector

what, state, out = sys.argv[1:4]
W = int(sys.argv[4]) if len(sys.argv) > 4 else 700
SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 32
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from shapes import U, RINGS, WIDE, FLOOR, FULL, DEEP, CARD, CORNER, BASIN, STEPS, FRAME, TILT
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; C = bpy.context.collection
HOT, MASK = state == 'hot', state == 'mask'

# ---------- matter ----------
def mat(name, color, rough, metal=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    return m, n, m.node_tree.links, b
def noise(n, l, scale, detail=8, distort=0.0):
    t = n.new('ShaderNodeTexCoord'); no = n.new('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = scale; no.inputs['Detail'].default_value = detail; no.inputs['Distortion'].default_value = distort
    l.new(t.outputs['Object'], no.inputs['Vector']); return no.outputs['Fac']
def ramp(n, l, fac, stops):
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(0.5)
    for x, (p, c) in zip(e, stops): x.position = p; x.color = (*c, 1) if isinstance(c, tuple) else (c, c, c, 1)
    l.new(fac, r.inputs['Fac']); return r.outputs['Color']
def forged(dent=.3, size=16, dark=1.0, rough=(.36, .56)):
    """Blackened under the hammer: flat blows side by side, scale and fine pits on them."""
    m, n, l, b = mat('iron', (.05, .05, .05), .4)
    g = lambda *c: tuple(x * dark for x in c)
    l.new(ramp(n, l, noise(n, l, 5, 12, .6), [(.3, g(.030, .031, .033)), (.52, g(.058, .060, .063)), (.75, g(.115, .118, .122))]), b.inputs['Base Color'])
    l.new(ramp(n, l, noise(n, l, 26, 10), [(.3, rough[0]), (.72, rough[1])]), b.inputs['Roughness'])
    t = n.new('ShaderNodeTexCoord'); wob = n.new('ShaderNodeTexNoise'); wob.inputs['Scale'].default_value = 7; l.new(t.outputs['Object'], wob.inputs['Vector'])
    mx = n.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'LINEAR_LIGHT'; mx.inputs['Factor'].default_value = .035; l.new(t.outputs['Object'], mx.inputs['A']); l.new(wob.outputs['Color'], mx.inputs['B'])
    v = n.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = size; v.inputs['Smoothness'].default_value = .16; l.new(mx.outputs['Result'], v.inputs['Vector'])
    one = n.new('ShaderNodeBump'); one.inputs['Strength'].default_value = dent; one.inputs['Distance'].default_value = .16 / size; l.new(v.outputs['Distance'], one.inputs['Height'])
    two = n.new('ShaderNodeBump'); two.inputs['Strength'].default_value = .2; two.inputs['Distance'].default_value = .0024; l.new(noise(n, l, 130, 6), two.inputs['Height']); l.new(one.outputs['Normal'], two.inputs['Normal'])
    l.new(two.outputs['Normal'], b.inputs['Normal']); return m
def molten():
    m, n, l, b = mat('molten', (.01, .02, .02), .4, 0)
    b.inputs['Emission Color'].default_value = (1, 1, 1, 1) if MASK else (0, .56, .82, 1)
    lp = n.new('ShaderNodeLightPath'); mx = n.new('ShaderNodeMix'); mx.data_type = 'FLOAT'; l.new(lp.outputs['Is Camera Ray'], mx.inputs['Factor']); mx.inputs['A'].default_value = 0 if MASK else 9; mx.inputs['B'].default_value = 1; l.new(mx.outputs['Result'], b.inputs['Emission Strength']); return m
FACE = forged(.34, 15); EDGE = forged(*((.2, 24, 1.5, (.3, .48)) if what not in ('card', 'basin') else (.26, 11, 1.5, (.28, .4)))); PIT = mat('pit', (.03, .031, .033), .62)[0]; LIQUID = molten()

# ---------- shapes ----------
def mesh(v, f, m, deg=32):
    me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); me.update(); o = bpy.data.objects.new('m', me); C.objects.link(o)
    bpy.context.view_layer.objects.active = o; o.select_set(True); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-6); bpy.ops.mesh.normals_make_consistent(inside=False); bpy.ops.object.mode_set(mode='OBJECT'); o.select_set(False)
    o.data.materials.append(m)
    for p in o.data.polygons: p.use_smooth = True
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(deg); return o
def loops(profile, at, k, m, deg=32):
    """A profile (distance, height) carried round: `at` gives the k points of the line at a distance."""
    v = [(x * U, y * U, z * U) for d, z in profile for x, y in at(d)]
    return mesh(v, [(i * k + a, i * k + (a + 1) % k, (i + 1) * k + (a + 1) % k, (i + 1) * k + a) for i in range(len(profile) - 1) for a in range(k)], m, deg)
def round_at(r): return [(r * math.cos(a / 360 * math.tau), r * math.sin(a / 360 * math.tau)) for a in range(360)]
def round_at_offset(r0): return lambda d: round_at(r0 + d)
def card_at(d):
    """The outline of a card, `d` outside it."""
    w, h, r = CARD[0] / 2 + d, CARD[1] / 2 + d, max(.01, CORNER + d); p = []
    for cx, cy, a0 in ((w - r, h - r, 0), (r - w, h - r, 90), (r - w, r - h, 180), (w - r, r - h, 270)):
        p += [(cx + r * math.cos(math.radians(a0 + i * 90 / 24)), cy + r * math.sin(math.radians(a0 + i * 90 / 24))) for i in range(25)]
    return p
def channel(at, k, inner, outer):
    """From the land inside it down, along the floor and up again: rounded lips, a round floor."""
    mid, half = (inner + outer) / 2, (outer - inner) / 2
    lip = [(inner - .9, 0), (inner - .35, -.12), (inner, -.5)]
    floor = [(mid + half * math.cos(a), -.5 - DEEP * math.sin(a) ** .6) for a in (math.pi - i * math.pi / 14 for i in range(1, 14))]
    loops(lip + floor[:1], at, k, EDGE); loops(floor, at, k, PIT); loops(floor[-1:] + [(outer, -.5), (outer + .35, -.12), (outer + .9, 0)], at, k, EDGE)
    if state != 'cold': loops([(inner - .1, FULL - .5), (inner + .7, FULL), (outer - .7, FULL), (outer + .1, FULL - .5)], at, k, LIQUID)
def block(at, k, bands, last, side, centre):
    """The lands between the channels, and the side of the block."""
    edges = [centre] + [x for a, b in bands for x in (a - .9, b + .9)] + [last]
    for i in range(0, len(edges), 2):
        a, b = edges[i], edges[i + 1]; loops([(a + (b - a) * j / 6, 0) for j in range(7)], at, k, FACE if what == 'mold' else EDGE)
    loops([(last, 0), (last + 1.6, -.5), (last + 2.6, -2)] + side, at, k, EDGE)
def tip():
    turn = bpy.data.objects.new('turn', None); C.objects.link(turn)
    for o in list(C.objects):
        if o.type == 'MESH': o.parent = turn
    turn.rotation_euler = (math.radians(-TILT), 0, 0)

if what == 'mold':
    bands = [(r - WIDE / 2, r + WIDE / 2) for r in sorted(RINGS)]
    for a, b in bands: channel(round_at, 360, a, b)
    block(round_at, 360, bands, 103.4, [(106.2, -17), (105.4, -18.6), (103.6, -19.4), (102.6, -20.2), (102.6, -23), (103.4, -24), (103.4, -80)], 0.001)
    tip()
elif what == 'basin':
    a, b = BASIN; channel(round_at, 360, a, b)
    block(round_at, 360, [BASIN], 105, [(107.8, -5), (108, -9)], .001)
elif what == 'card':
    bands = [(d - WIDE_C / 2, d + WIDE_C / 2) for WIDE_C in (4.6,) for d in sorted(STEPS)]
    for a, b in bands: channel(card_at, 100, a, b)
    block(card_at, 100, bands, STEPS[0] + 7.4, [(STEPS[0] + 10.4, -5), (STEPS[0] + 10.6, -9)], 1.2)
    loops([(1.2, 0), (.5, -.3), (.2, -1), (.2, -2.2)], card_at, 100, EDGE)       # the bed the card lies in
    loops([(.2, -2.2), (-8, -2.2), (-24, -2.2), (-CARD[0] / 2 + .2, -2.2)], card_at, 100, PIT)
elif what == 'beam':
    # A bar with its edges beaten round; the beam runs off both sides and stands on the edge of the phone.
    (w, y0_, y1_), m = FRAME[what], forged(.42, 9, .8, (.28, .4))
    hw, h0, h1 = w, -.3, y1_ - .004
    r = .03; k = 24
    def around(d):
        p = []
        for cx, cy, a0 in ((hw - r, h1 - r, 0), (r - hw, h1 - r, 90), (r - hw, h0 + r, 180), (hw - r, h0 + r, 270)):
            p += [((cx + (r - d) * math.cos(math.radians(a0 + i * 90 / k))) / U, (cy + (r - d) * math.sin(math.radians(a0 + i * 90 / k))) / U) for i in range(k + 1)]
        return p
    e = .017
    loops([(0, -9), (0, -3.8)] + [(e * (1 - math.cos(a)), -3.8 * (1 - math.sin(a))) for a in (i * math.pi / 16 for i in range(1, 9))], around, 4 * (k + 1), m)
    p = around(e); mesh([(x * U, y * U, 0) for x, y in p], [tuple(range(len(p)))], m)
elif what in ('rim', 'well', 'frame', 'stud', 'boss', 'far', 'near'):
    K = 24
    def plate_at(w, h, r):
        def at(d):
            q, p = max(.05, r + d), []
            for cx, cy, a0 in ((w + d - q, h + d - q, 0), (q - w - d, h + d - q, 90), (q - w - d, q - h - d, 180), (w + d - q, q - h - d, 270)):
                p += [(cx + q * math.cos(math.radians(a0 + i * 90 / K)), cy + q * math.sin(math.radians(a0 + i * 90 / K))) for i in range(K + 1)]
            return p
        return at
    def turn(a, b, r0, r1, up, n=10):
        """A quarter round from distance a to b: `up` starts steep and ends flat."""
        return [((a + (b - a) * (1 - math.cos(i * math.pi / 2 / n))) if up else (a + (b - a) * math.sin(i * math.pi / 2 / n)), (r0 + (r1 - r0) * math.sin(i * math.pi / 2 / n)) if up else (r0 + (r1 - r0) * (1 - math.cos(i * math.pi / 2 / n)))) for i in range(n + 1)]
    N4 = 4 * (K + 1); face = forged(.3, 20, 1.25, (.24, .4)); warm = forged(.3, 20, 1.25, (.24, .4))
    if what in ('rim', 'stud'):
        at = plate_at(30, 30, 14) if what == 'rim' else round_at_offset(31)
        k = N4 if what == 'rim' else 360
        # down at the edge, a beaten shoulder, then the face
        loops([(0, -9), (0, -2.6)] + turn(0, -3.4, -2.6, 0, True) + [(-6, .02), (-9, 0), (-14, 0)], at, k, face, 60)
    elif what == 'well':
        at = plate_at(30, 30, 14); loops([(6, 0), (.9, 0)] + turn(.9, -1.6, 0, -4.2, False), at, N4, face, 60); loops([(-1.6, -4.2), (-4, -4.6), (-10, -4.6), (-13.9, -4.6)], at, N4, PIT)
    elif what == 'frame':
        # The panel's own edge, then the channel: 10 from the edge to its middle, 9 wide.
        at = plate_at(48, 48, 28); loops([(0, -9), (0, -2.2)] + turn(0, -2.6, -2.2, 0, True) + [(-4, 0)] + turn(-4.6, -5.8, 0, -1.4, False), at, N4, face, 60)
        loops([(-5.8 - 4.2 * (1 - math.cos(a)), -1.4 - 3.6 * math.sin(a) ** .7) for a in (i * math.pi / 16 for i in range(17))], at, N4, PIT)
        loops([(-14.2, -1.4)] + [(-x, z) for x, z in ((14.4, -.9), (14.9, -.35), (15.7, 0), (17, 0), (18, -.3), (18.6, -1.2), (18.8, -4))], at, N4, face, 60)
    elif what == 'boss':
        at = round_at_offset(0)
        # From outside in: a shoulder that lies on the slab, the land, the channel for the turn, a lip, the seat of the button.
        loops([(60, -9), (60, -2.5)] + turn(60, 56.6, -2.5, 0, True) + [(54, .1), (52, 0)] + turn(51.4, 50, 0, -1.6, False), at, 360, face, 60)
        loops([(50 - 3.4 * (1 - math.cos(a)), -1.6 - 3.4 * math.sin(a) ** .7) for a in (i * math.pi / 16 for i in range(17))], at, 360, PIT)
        loops([(43.2, -1.6), (43, -.8), (42.4, -.2), (41.6, 0), (40.8, -.3), (40.4, -1.4), (40.2, -5)], at, 360, face, 60); loops([(40.2, -5), (30, -5.4), (.01, -5.4)], at, 360, PIT)
    else:
        # A bed with its sides running out towards the eye: 12 from the edge far away, -8 near (scene.ts, `inset`).
        lo, hi = ((8.6, 12) if what == 'far' else (-3, 1.3))      # the inset at its foot and at its top
        def at(d):
            p, r = [], max(.05, 20 + d); hh = 96 + d
            wt, wb = 195 - hi - 5 + d, 195 - lo - 5 + d
            side = lambda y: wb + (wt - wb) * (y + hh) / (2 * hh)
            for sx, sy, a0 in ((1, 1, 0), (-1, 1, 90), (-1, -1, 180), (1, -1, 270)):
                for i in range(K + 1):
                    a = math.radians(a0 + i * 90 / K); y = sy * (hh - r) + r * math.sin(a); p.append((sx * (side(sy * (hh - r)) - r) + r * math.cos(a), y))
            return p
        loops([(4, 0), (1.4, 0)] + turn(1.2, -2.6, 0, -7, False), at, N4, face, 60); loops([(-2.6, -7), (-6, -7.6), (-20, -7.6), (-60, -7.6), (-95, -7.6)], at, N4, forged(.2, 9, .42, (.5, .7)))
elif what == 'back':
    # A plate the size of a card, a fine step all around, and the anvil forged out of its middle.
    face = forged(.34, 16, 1.0, (.26, .44)); k = 100
    loops([(0, -6), (0, -1.4), (-.4, -.5), (-1.1, 0), (-4.6, 0), (-5.1, -.9), (-5.8, -1.1), (-6.5, -1.1)], card_at, k, face, 60)
    mesh([(x * U, y * U, -1.1 * U) for x, y in ((-46, -66), (46, -66), (46, 66), (-46, 66))], [(0, 1, 2, 3)], face)
    def bez(a, b, c, d): return [tuple((1 - s) ** 3 * a[j] + 3 * (1 - s) ** 2 * s * b[j] + 3 * (1 - s) * s * s * c[j] + s ** 3 * d[j] for j in (0, 1)) for s in (i / 14 for i in range(1, 15))]
    P = [(22, 45), (38, 45), (38, 42), (78, 42), (78, 48), *bez((78, 48), (69, 49), (63, 54), (60, 60)), (61, 66), (70, 71), (70, 76), (31, 76), (31, 71), (40, 66), (41, 60), *bez((41, 60), (32, 59), (25, 54), (22, 45))]
    c = bpy.data.curves.new('a', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; b = .8 * U; c.extrude = 1.1 * U; c.bevel_depth = b; c.bevel_resolution = 3; c.offset = -b
    s = c.splines.new('POLY'); s.points.add(len(P) - 1); s.use_cyclic_u = True
    for q, (x, y) in zip(s.points, P): q.co = ((x - 50) * .8 * U, (59 - y) * .8 * U, 0, 1)
    o = bpy.data.objects.new('a', c); bpy.context.collection.objects.link(o); o.location.z = .2 * U; c.materials.append(forged(.25, 16, 1.7, (.2, .34)))
elif what == 'tile':
    mesh([(-1, -1, 0), (1, -1, 0), (1, 1, 0), (-1, 1, 0)], [(0, 1, 2, 3)], forged(.42, 8, .8, (.3, .42)))

# ---------- the light: a cold window behind and above, a slit of it from the side; the fire brings the rest ----------
def area(p, at, size, energy, color=(.93, .97, 1)):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = energy; d.color = color
    o = bpy.data.objects.new('a', d); C.objects.link(o); o.location = p; o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera = cam; cam.data.sensor_width = 36; cam.data.sensor_fit = 'HORIZONTAL'
wide, y0, y1 = FRAME[what]; ratio = (y1 - y0) / wide
if what not in ('mold',):
    cam.location = (0, 0, 3); cam.data.type = 'ORTHO'; cam.data.ortho_scale = wide
    # Long lights over it: each blow of the hammer throws one of them back, or none.
    k = {'card': 1.5, 'basin': 1.3}.get(what, 1)
    area((-.3, 2.6, .72), (0, 0, 0), (2.6, .5), 50 * k); area((0, .5, 2.4), (0, 0, 0), (4, .3), 15 * k); area((0, -.75, 2.4), (0, 0, 0), (4, .16), 3 * k)
else:
    cam.location = (0, .574, 2.24); cam.data.lens = 36 * 2.24 / wide; cam.data.shift_y = ((y0 + y1) / 2 - .574) / wide
    area((-.45, 1.15, -2.0), (0, 0, 0), (2.0, .8), 38); area((-1.9, .9, 1.0), (0, 0, 0), (.7, .7), 13); area((1.7, .3, 1.0), (.1, -.2, .3), (.3, .9), 7); area((-.5, -.9, 1.7), (0, -.35, .4), (1.2, .3), 9)
if MASK:
    for o in C.objects:
        if o.type == 'LIGHT': o.hide_render = True
        elif o.type == 'MESH' and o.data.materials[0] != LIQUID: o.is_holdout = True
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.010, .0105, .0115, 1)

S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = not MASK; S.cycles.max_bounces = 5; S.render.threads_mode = 'FIXED'; S.render.threads = 2
S.render.film_transparent = True; S.view_settings.view_transform = 'Standard' if MASK else 'AgX'
if not MASK: S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .3
S.render.resolution_x = W; S.render.resolution_y = round(W * ratio); S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'; S.render.image_settings.color_depth = '8'
S.render.filepath = out; bpy.ops.render.render(write_still=True)
