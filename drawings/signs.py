"""The signs of the taskbar, modeled: python drawings/signs.py <anvil|chest|lens|swords|brazier> <cold|hot> <out.png> [width] [samples]
   cold: steel. hot: the same with its fire lit. Large, two of them stand where a page has nothing to show yet."""
import bpy, math, sys
from mathutils import Vector
what, state, out = sys.argv[1:4]; W = int(sys.argv[4]) if len(sys.argv) > 4 else 144; SPP = int(sys.argv[5]) if len(sys.argv) > 5 else 64
HOT = state == 'hot'
bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; C = bpy.context.collection

def mat(name, color, rough, metal=1.0, glow=None, power=0, dents=0, size=9):
    m = bpy.data.materials.new(name); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; b = n['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = (*glow, 1); b.inputs['Emission Strength'].default_value = power
    if dents:
        t = n.new('ShaderNodeTexCoord'); v = n.new('ShaderNodeTexVoronoi'); v.feature = 'SMOOTH_F1'; v.inputs['Scale'].default_value = size; v.inputs['Smoothness'].default_value = .2; l.new(t.outputs['Object'], v.inputs['Vector'])
        u = n.new('ShaderNodeBump'); u.inputs['Strength'].default_value = dents; u.inputs['Distance'].default_value = .03; l.new(v.outputs['Distance'], u.inputs['Height']); l.new(u.outputs['Normal'], b.inputs['Normal'])
    return m
big = W > 400
STEEL = mat('steel', (.10, .105, .11) if big else (.5, .52, .54), .3, dents=.5 if big else .12); BRIGHT = mat('bright', (.52, .54, .56) if big else (.74, .76, .78), .26, dents=.12); DARK = mat('dark', (.035, .036, .038), .5)
CY = (.02, .62, .92); FIRE = mat('fire', (.0, .1, .14), .4, 0, CY, 1.5) if HOT else mat('ember', (.30, .31, .32) if not big else (.05, .052, .055), .5)
CORE = mat('core', (.4, .9, 1), .4, 0, (.16, .8, 1), 2.1) if HOT else FIRE

def add(o, m):
    C.objects.link(o); o.data.materials.append(m); return o
def cut(pts, deep, m, at=(0, 0, 0), bevel=.022, turn=0, curved=False):
    """A flat outline (x, up), as thick as `deep`, with beaten edges."""
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(.001, deep / 2 - bevel); c.bevel_depth = bevel; c.bevel_resolution = 3; c.offset = -bevel
    s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
    for p, (x, y) in zip(s.points, pts): p.co = (x, y, 0, 1)
    o = add(bpy.data.objects.new('c', c), m); o.rotation_euler = (math.pi / 2, turn, 0); o.location = at; return o
def bez(p, *q):
    a, b, c, d = p, *q; r = []
    for i in range(1, 13):
        s = i / 12; k = ((1 - s) ** 3, 3 * (1 - s) ** 2 * s, 3 * (1 - s) * s * s, s ** 3); r.append(tuple(sum(w * z[j] for w, z in zip(k, (a, b, c, d))) for j in (0, 1)))
    return r
def lathe(profile, m, at=(0, 0, 0), k=64):
    v = [(r * math.cos(a / k * math.tau), r * math.sin(a / k * math.tau), z) for r, z in profile for a in range(k)]
    f = [(i * k + a, i * k + (a + 1) % k, (i + 1) * k + (a + 1) % k, (i + 1) * k + a) for i in range(len(profile) - 1) for a in range(k)]
    me = bpy.data.meshes.new('l'); me.from_pydata(v, [], f); me.update(); o = add(bpy.data.objects.new('l', me), m); o.location = at
    for p in me.polygons: p.use_smooth = True
    e = o.modifiers.new('e', 'EDGE_SPLIT'); e.split_angle = math.radians(38); return o
def ball(r, at, m, flat=1): 
    o = lathe([(r * math.sin(i * math.pi / 14) + 1e-4, -r * flat * math.cos(i * math.pi / 14)) for i in range(15)], m, at, 24); return o
def block(size, at, m, bevel=.02, turn=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at); o = bpy.context.object; o.scale = size; bpy.ops.object.transform_apply(location=False, rotation=False, scale=True); o.rotation_euler = turn; o.data.materials.append(m)
    b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = 3; return o
def group(turn, at=(0, 0, 0), since=0):
    e = bpy.data.objects.new('g', None); C.objects.link(e)
    for o in list(C.objects)[since:-1]:
        if o.type in ('MESH', 'CURVE') and not o.parent: o.parent = e
    e.rotation_euler = turn; e.location = at; return e

if what == 'anvil':
    P = [(22, 45), (38, 45), (38, 42), (78, 42), (78, 48), *bez((78, 48), (69, 49), (63, 54), (60, 60)), (61, 66), (70, 71), (70, 76), (31, 76), (31, 71), (40, 66), (41, 60), *bez((41, 60), (32, 59), (25, 54), (22, 45))]
    cut([((x - 50) / 62, (76 - y) / 62 - .52) for x, y in P], .3, STEEL)
    block((.36, .13, .055), (.08, 0, .055), CORE, .02)
    n = len(C.objects)
    block((.2, .2, .36), (0, 0, 0), BRIGHT, .03, (0, math.pi / 2, 0)); o = lathe([(.001, -.02), (.034, -.02), (.03, .3), (.034, .5), (.001, .52)], DARK if big else STEEL, (0, 0, .1), 20)
    e = group((0, math.radians(68), 0), (-.14, 0, .27), n)
elif what == 'chest':
    n = len(C.objects)
    block((.9, .5, .34), (0, 0, -.27), STEEL, .03); block((.94, .54, .05), (0, 0, -.43), BRIGHT, .015); block((.94, .54, .05), (0, 0, -.115), BRIGHT, .015)
    for x in (-.3, .3): block((.08, .53, .36), (x, 0, -.27), BRIGHT, .012)
    block((.15, .06, .15), (0, -.27, -.18), BRIGHT, .02)
    # The lid, thrown back.
    arc = [(-.27, 0)] + [(-.27 * math.cos(i * math.pi / 12), .22 * math.sin(i * math.pi / 12)) for i in range(1, 12)] + [(.27, 0)]
    m = len(C.objects)
    for x, w, q in ((0, .9, STEEL), (-.43, .07, BRIGHT), (.43, .07, BRIGHT), (0, .07, BRIGHT)):
        k = 1 if q is STEEL else 1.06; o = cut([(a * k, b * k) for a, b in arc], w, q, (x, 0, 0), .012); o.rotation_euler = (math.pi / 2, 0, math.pi / 2)
    lid = group((math.radians(-74), 0, 0), (0, .3, .12), m)
    import random; random.seed(4)
    for i in range(46):
        x, y = random.uniform(-.36, .36), random.uniform(-.2, .16); h = .13 * (1 - (x / .44) ** 2) * (1 - (y / .3) ** 2)
        o = lathe([(.001, -.012), (.058, -.012), (.062, 0), (.058, .012), (.001, .012)], (CORE if i % 3 else FIRE) if HOT else BRIGHT, (x, y, -.08 + h * random.uniform(.6, 1.1)), 18); o.rotation_euler = (random.uniform(-.7, .7), random.uniform(-.7, .7), 0)
    ball(.085, (.05, -.06, .1), CORE if HOT else BRIGHT)
    e = group((0, 0, math.radians(-24))); e.location = (0, 0, .02)
elif what == 'lens':
    n = len(C.objects)
    r, t = .31, .058
    lathe([(r + t * math.cos(i / 16 * math.tau), t * math.sin(i / 16 * math.tau)) for i in range(17)], BRIGHT, k=96)
    g = lathe([(.001, .05), (.12, .046), (.22, .03), (.3, .0)], FIRE if HOT else mat('glass', (.12, .13, .14), .08, .7)); lathe([(.001, 0), (.3, 0)], DARK, (0, 0, -.02))
    o = lathe([(.001, 0), (.05, 0), (.05, .1), (.066, .11), (.074, .16), (.07, .4), (.055, .44), (.001, .45)], STEEL, (.25, -.25, 0), 32); o.rotation_euler = (math.pi / 2, 0, math.radians(45)); o.location = (.245, -.245, 0)
    e = group((math.pi / 2, 0, 0)); e.location = (-.12, 0, .12)
elif what == 'swords':
    def sword(turn, y):
        n = len(C.objects)
        # The blade: a ridge down its middle, an edge on both sides.
        w, d, L = .062, .03, .82; v = [(-w, 0, 0), (0, -d, 0), (w, 0, 0), (0, d, 0), (-w * .8, 0, L), (0, -d, L), (w * .8, 0, L), (0, d, L), (0, 0, L + .15)]
        me = bpy.data.meshes.new('s'); me.from_pydata(v, [], [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 8), (5, 6, 8), (6, 7, 8), (7, 4, 8)]); me.update(); add(bpy.data.objects.new('s', me), CORE if HOT else BRIGHT)
        block((.36, .075, .06), (0, 0, -.02), STEEL, .02); ball(.045, (-.18, 0, -.02), STEEL); ball(.045, (.18, 0, -.02), STEEL)
        lathe([(.001, 0), (.034, 0), (.04, .08), (.034, .17), (.001, .17)], DARK if big else STEEL, (0, 0, -.22), 20); ball(.055, (0, 0, -.25), BRIGHT)
        e = bpy.data.objects.new('g', None); C.objects.link(e)
        for o in list(C.objects)[n:-1]: o.parent = e
        e.rotation_euler = (0, turn, 0); e.location = (-math.sin(turn) * .36, y, -math.cos(turn) * .36 + .0)
    sword(math.radians(45), -.05); sword(math.radians(-45), .05)
else:
    lathe([(.001, -.14), (.16, -.13), (.3, -.06), (.38, .05), (.41, .06), (.415, .1), (.37, .1), (.33, .04), (.001, .02)], STEEL); lathe([(.4, .06), (.43, .065), (.43, .1), (.4, .105)], BRIGHT)
    lathe([(.001, -.42), (.24, -.42), (.24, -.37), (.07, -.34), (.05, -.26), (.08, -.2), (.05, -.13), (.001, -.13)], STEEL)
    for x in (-.41, .41):
        o = lathe([(.055 + .018 * math.cos(i / 10 * math.tau), .018 * math.sin(i / 10 * math.tau)) for i in range(11)], BRIGHT, (x * 1.09, 0, .0), 28); o.rotation_euler = (math.pi / 2, 0, 0)
    def flame(x, y, h, w, m, lean=0):
        p = [(0, 0), *bez((0, 0), (-w, .02), (-w * 1.15, h * .4), (-w * .25 + lean, h * .62)), *bez((-w * .25 + lean, h * .62), (0 + lean, h * .74), (.02 + lean, h * .86), (.03 + lean * 1.4, h)), *bez((.03 + lean * 1.4, h), (w * .5 + lean, h * .8), (w * 1.35, h * .42), (0, 0))]
        cut(p[:-1], .1, m, (x, y, .05), .014)
    flame(-.15, .03, .34, .13, FIRE, -.03); flame(.16, .03, .38, .13, FIRE, .04); flame(0, 0, .56, .17, FIRE); flame(0, -.09, .3, .09, CORE)

def area(p, at, size, energy, color=(.93, .97, 1)):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = size; d.energy = energy; d.color = color
    o = bpy.data.objects.new('a', d); C.objects.link(o); o.location = p; o.rotation_euler = (Vector(at) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); C.objects.link(cam); S.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = {'brazier': 1.2, 'chest': 1.1, 'anvil': 1.16}.get(what, 1.04)
q = math.radians(16); cam.location = (0, -4 * math.cos(q), 4 * math.sin(q)); cam.rotation_euler = (math.pi / 2 - q, 0, 0); cam.location += Vector((0, 0, {'brazier': .1, 'anvil': .03}.get(what, 0)))
area((-.6, -.4, 2.2), (0, 0, 0), (1.8, .7), 46); area((-2, -1.4, .5), (0, 0, 0), (.4, 1.6), 22); area((2, -1.2, .3), (0, 0, 0), (.4, 1.4), 12); area((0, 1.8, .9), (0, 0, .1), (1.6, .3), 26)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.02, .021, .023, 1)
S.render.engine = 'CYCLES'; S.cycles.device = 'CPU'; S.cycles.samples = SPP; S.cycles.use_denoising = True; S.cycles.max_bounces = 5; S.render.threads_mode = 'FIXED'; S.render.threads = 2
S.render.film_transparent = True; S.view_settings.view_transform = 'AgX'; S.view_settings.look = 'AgX - Medium High Contrast'; S.view_settings.exposure = .3
S.render.resolution_x = S.render.resolution_y = W; S.render.image_settings.file_format = 'PNG'; S.render.image_settings.color_mode = 'RGBA'
S.render.filepath = out; bpy.ops.render.render(write_still=True)
