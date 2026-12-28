# Moki-Stadt bei Nacht: gerendert mit Blender (Cycles). Aufruf: python stadt.py <breite> <samples>
import bpy, math, random, sys
B, SA = int(sys.argv[1]), int(sys.argv[2])
R = random.Random(2027)
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; c = S.cycles
c.samples = SA; c.use_denoising = True; c.max_bounces = 4; c.diffuse_bounces = 2; c.glossy_bounces = 2; c.sample_clamp_indirect = 3; c.use_adaptive_sampling = True
S.render.resolution_x, S.render.resolution_y = B, B // 4; S.render.film_transparent = True
S.view_settings.view_transform = 'Standard'
L = bpy.context.view_layer
for p in ('z', 'normal', 'emit', 'diffuse_color', 'mist'): setattr(L, 'use_pass_' + p, True)

def neu(n):
    m = bpy.data.materials.new(n); m.use_nodes = True; return m, m.node_tree.nodes, m.node_tree.links
def fassade(n, wand, rau, metall, fw, fh, breit, hoch, an, warm, staerke, glas):
    """Fassade mit Fenstern aus Objektkoordinaten in Metern: fw/fh = Raster, breit/hoch = Glasanteil, an = Anteil erleuchtet"""
    m, N, V = neu(n); b = N['Principled BSDF']
    def mk(t, **k):
        x = N.new(t)
        for a, v in k.items(): setattr(x, a, v)
        return x
    def ma(op, a, bb=None):
        x = mk('ShaderNodeMath', operation=op)
        for i, v in enumerate((a, bb)):
            if v is None: continue
            if isinstance(v, (int, float)): x.inputs[i].default_value = v
            else: V.new(v, x.inputs[i])
        return x.outputs[0]
    g = mk('ShaderNodeNewGeometry'); s = mk('ShaderNodeSeparateXYZ'); V.new(g.outputs['Position'], s.inputs[0]); sn = mk('ShaderNodeSeparateXYZ'); V.new(g.outputs['Normal'], sn.inputs[0])
    oi = mk('ShaderNodeObjectInfo'); zu = oi.outputs['Random']
    seite = ma('GREATER_THAN', ma('ABSOLUTE', sn.outputs[0]), .5)      # Seitenwand: y statt x nehmen
    mx = mk('ShaderNodeMix'); V.new(seite, mx.inputs[0]); V.new(s.outputs[0], mx.inputs[2]); V.new(s.outputs[1], mx.inputs[3]); u = mx.outputs[0]
    u = ma('DIVIDE', u, fw); v = ma('DIVIDE', s.outputs[2], fh); fu, fv = ma('FLOOR', u), ma('FLOOR', v); ru, rv = ma('FRACT', u), ma('FRACT', v)
    def innen(r, a): return ma('LESS_THAN', ma('ABSOLUTE', ma('SUBTRACT', r, .5)), a / 2)
    wandf = ma('LESS_THAN', ma('ABSOLUTE', sn.outputs[2]), .5); fen = ma('MULTIPLY', ma('MULTIPLY', innen(ru, breit), innen(rv, hoch)), wandf)
    k = mk('ShaderNodeCombineXYZ'); V.new(fu, k.inputs[0]); V.new(fv, k.inputs[1]); V.new(ma('MULTIPLY', zu, 97), k.inputs[2])
    w = mk('ShaderNodeTexWhiteNoise'); V.new(k.outputs[0], w.inputs[0]); z1 = w.outputs['Value']; sc = mk('ShaderNodeSeparateColor'); V.new(w.outputs['Color'], sc.inputs[0])
    # ganze Etagen sind manchmal hell (Buero), sonst einzelne Fenster
    ke = mk('ShaderNodeCombineXYZ'); V.new(fv, ke.inputs[0]); V.new(ma('MULTIPLY', zu, 31), ke.inputs[1]); we = mk('ShaderNodeTexWhiteNoise'); V.new(ke.outputs[0], we.inputs[0])
    hell = ma('MAXIMUM', ma('LESS_THAN', z1, an), ma('MULTIPLY', ma('LESS_THAN', we.outputs['Value'], an * .13), ma('LESS_THAN', z1, .82)))
    # im Zimmer: unten dunkler (Moebel), leichte Flecken, damit Fenster nicht wie Aufkleber wirken
    no = mk('ShaderNodeTexNoise'); no.inputs['Scale'].default_value = .9; V.new(g.outputs['Position'], no.inputs[0]); raum = ma('MULTIPLY', ma('ADD', .35, ma('MULTIPLY', rv, .8)), ma('ADD', .45, no.outputs[0]))
    st = ma('MULTIPLY', ma('MULTIPLY', ma('MULTIPLY', fen, hell), ma('POWER', ma('ADD', sc.outputs[0], .16), 2.8)), ma('MULTIPLY', raum, staerke))
    bb = mk('ShaderNodeBlackbody'); V.new(ma('ADD', warm, ma('MULTIPLY', sc.outputs[1], 2300)), bb.inputs[0])
    V.new(bb.outputs[0], b.inputs['Emission Color']); V.new(st, b.inputs['Emission Strength'])
    # Wand mit Schmutz und Bruestungen, Glas dunkel und glatt
    n2 = mk('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = .12; n2.inputs['Detail'].default_value = 8; V.new(g.outputs['Position'], n2.inputs[0])
    hw = mk('ShaderNodeHueSaturation'); hw.inputs['Color'].default_value = (*wand, 1); V.new(ma('ADD', ma('MULTIPLY', n2.outputs[0], .7), ma('ADD', .3, ma('MULTIPLY', zu, .6))), hw.inputs['Value'])
    mc = mk('ShaderNodeMix', data_type='RGBA'); V.new(fen, mc.inputs[0]); V.new(hw.outputs[0], mc.inputs[6]); mc.inputs[7].default_value = (*glas, 1); V.new(mc.outputs[2], b.inputs['Base Color'])
    mr = mk('ShaderNodeMix'); V.new(fen, mr.inputs[0]); mr.inputs[2].default_value = rau; mr.inputs[3].default_value = .06; V.new(mr.outputs[0], b.inputs['Roughness']); b.inputs['Metallic'].default_value = metall
    bu = mk('ShaderNodeBump'); bu.inputs['Strength'].default_value = .5; bu.inputs['Distance'].default_value = .3; V.new(ma('SUBTRACT', 1, fen), bu.inputs['Height']); V.new(bu.outputs[0], b.inputs['Normal'])
    return m
F = [
    fassade('glas', (.05, .07, .10), .25, .6, 1.5, 3.7, .90, .74, .30, 3300, 5.2, (.012, .018, .03)),
    fassade('buero', (.16, .16, .18), .6, 0, 1.9, 3.5, .74, .52, .32, 3500, 6, (.01, .013, .02)),
    fassade('stein', (.24, .18, .14), .85, 0, 2.5, 3.2, .46, .50, .26, 2500, 7, (.012, .012, .016)),
    fassade('wohnen', (.30, .28, .26), .8, 0, 2.9, 2.9, .56, .50, .29, 2400, 7, (.012, .012, .018)),
    fassade('dunkel', (.035, .04, .06), .3, .3, 1.7, 3.8, .85, .58, .21, 3800, 5.4, (.008, .012, .022)),
]
def licht(n, f, s):
    m, N, V = neu(n); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Emission Color'].default_value = (*f, 1); b.inputs['Emission Strength'].default_value = s; return m
def matt(n, f, r=.8, me=0):
    m, N, V = neu(n); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (*f, 1); b.inputs['Roughness'].default_value = r; b.inputs['Metallic'].default_value = me; return m
DACH, STAHL, ROT, WARM, BAUM = matt('dach', (.06, .06, .07)), matt('stahl', (.2, .2, .22), .4, .8), licht('rot', (1, .05, .02), 11), licht('laterne', (1, .55, .22), 17), matt('baum', (.02, .035, .015), .9)
KANTE = [licht('k1', (.1, .9, .65), 5), licht('k2', (1, .72, .2), 5), licht('k3', (.35, .5, 1), 5), licht('k4', (1, .3, .6), 5)]
def kiste(x, y, z, bx, by, h, m, dreh=0):
    me = kiste.me.get(m.name)
    if not me:
        bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; me = o.data; me.materials.append(m); kiste.me[m.name] = me; bpy.data.objects.remove(o)
    o = bpy.data.objects.new('k', me); o.location = (x, y, z + h / 2); o.scale = (bx, by, h); o.rotation_euler[2] = dreh; S.collection.objects.link(o); return o
kiste.me = {}
def form(art, x, y, z, r, h, m, r2=None, n=20):
    if art == 'z': bpy.ops.mesh.primitive_cylinder_add(vertices=n, radius=r, depth=h, location=(x, y, z + h / 2))
    if art == 'k': bpy.ops.mesh.primitive_cone_add(vertices=n, radius1=r, radius2=r2 or 0, depth=h, location=(x, y, z + h / 2))
    if art == 's': bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=r, location=(x, y, z))
    o = bpy.context.object; o.data.materials.append(m); return o
def haus(x, y, b, t, h, m=None):
    m = m or R.choice(F); art = R.random(); kiste(x, y, 0, b, t, h, m); top = h
    if h > 48 and art < .55:   # nach oben schmaler
        for _ in range(R.randint(1, 3)):
            b *= R.uniform(.62, .84); t *= R.uniform(.62, .84); d = h * R.uniform(.08, .26); kiste(x, y, top, b, t, d, m); top += d
    kiste(x, y, top, b * 1.02, t * 1.02, .9, DACH)
    for _ in range(R.randint(1, 4)): kiste(x + R.uniform(-.3, .3) * b, y - t * R.uniform(0, .35), top + .9, R.uniform(1.5, 5), R.uniform(1.5, 4), R.uniform(1.2, 4), DACH)
    if top > 75 and R.random() < .6:
        a = R.uniform(9, 26); form('z', x, y, top, .28, a, STAHL, n=6); form('s', x, y, top + a, .55, 0, ROT)
    elif top > 70 and R.random() < .45: form('s', x - b * .4, y - t * .4, top + 1.6, .42, 0, ROT)
    if top > 55 and R.random() < .22: kiste(x, y - t / 2 - .15, top - 1.4, b * 1.01, .25, .7, R.choice(KANTE))
    return top
W = 640
# vier Reihen: hinten hoch und dunstig, vorn niedrig. Zur Mitte hin waechst die Stadt
for y, hmin, hmax, dichte in ((470, 50, 150, 24), (330, 46, 132, 20), (235, 38, 112, 18), (150, 24, 82, 16), (78, 12, 42, 14)):
    x = -W / 2 - 20
    while x < W / 2 + 20:
        b = R.uniform(.7, 1.35) * dichte; glocke = .72 + .34 * math.exp(-((x + 40) / 170) ** 2) + .18 * math.exp(-((x - 190) / 70) ** 2)
        if abs(x + b / 2 - 128) > 27 or y > 160: haus(x + b / 2, y + R.uniform(-9, 9), b * .94, R.uniform(14, 26), hmin + (hmax - hmin) * R.random() ** 1.5 * glocke)
        x += b + R.choice((.5, 1.5, 4, 8))
# drei Wahrzeichen
kiste(-52, 205, 0, 32, 28, 96, F[0]); kiste(-52, 205, 96, 25, 22, 26, F[0]); kiste(-52, 205, 122, 17, 15, 14, F[0]); kiste(-52, 197.4, 134.6, 17.2, .3, .8, KANTE[0]); form('z', -52, 205, 136, .5, 24, STAHL, n=8); form('s', -52, 205, 160, .7, 0, ROT)
o = form('z', -118, 190, 0, 17, 106, F[4], n=48); form('z', -118, 190, 106, 17.4, 1.2, KANTE[2], n=48)
kiste(40, 215, 0, 26, 26, 112, F[1]); kiste(40, 215, 112, 20, 20, 8, F[1]); form('k', 40, 215, 120, 13, 34, STAHL, r2=.4, n=4); form('s', 40, 215, 154, .7, 0, ROT)
# Uhrturm mit dem O
tx, ty = 128, 92; T = matt('turm', (.34, .25, .18), .8); kiste(tx, ty, 0, 19, 19, 74, F[2]); kiste(tx, ty, 74, 22, 22, 2, T); kiste(tx, ty, 76, 20, 20, 23, T); kiste(tx, ty, 99, 23, 23, 2, T); form('k', tx, ty, 101, 14.6, 30, matt('kupfer', (.07, .17, .14), .5, .4), n=4).rotation_euler[2] = math.pi / 4
for sx in (-1, 1):
    for sy in (-1, 1): form('k', tx + sx * 10, ty + sy * 10, 101, 1.8, 11, T, n=8)
form('z', tx, ty, 130, .25, 9, STAHL, n=6); form('s', tx, ty, 139, .6, 0, ROT)
bpy.ops.mesh.primitive_torus_add(major_radius=8, minor_radius=1.5, major_segments=64, minor_segments=16, location=(tx, ty - 10.4, 87.5), rotation=(math.pi / 2, 0, 0)); o = bpy.context.object; bpy.ops.object.shade_smooth()
m, N, V = neu('uhr'); g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); V.new(g.outputs['Position'], s.inputs[0]); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 80; r.inputs[2].default_value = 95; V.new(s.outputs[2], r.inputs[0]); cr = N.new('ShaderNodeValToRGB'); cr.color_ramp.elements[0].color = (0, .78, .39, 1); cr.color_ramp.elements[1].color = (1, .64, .05, 1); V.new(r.outputs[0], cr.inputs[0]); b = N['Principled BSDF']; b.inputs['Base Color'].default_value = (0, 0, 0, 1); V.new(cr.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = 1.6; o.data.materials.append(m)
o = form('z', tx, ty - 9.9, 87.5 - .3, 7.4, .6, matt('blatt', (.004, .005, .02), .3), n=48); o.rotation_euler[0] = math.pi / 2; o.location = (tx, ty - 10, 87.5)
# Ufer: Kaimauer, Promenade mit Laternen, Baeume, Lokale mit hellen Fronten
kiste(0, 34, -4, W + 200, 40, 5.5, matt('kai', (.16, .15, .15), .8)); kiste(0, 13.6, 1.5, W + 200, .15, 1.1, STAHL)
BODEN = matt('boden', (.05, .05, .055), .55); kiste(0, 240, -1, W + 400, 380, 1.6, BODEN)
x = -W / 2 - 10
while x < W / 2 + 10:
    form('z', x, 17, 1.5, .1, 6, STAHL, n=6); form('s', x, 17, 7.7, .42, 0, WARM)
    if R.random() < .75:
        bx = x + R.uniform(4, 9); hh = R.uniform(4.5, 8); form('z', bx, 27, 1.5, .3, hh * .5, DACH, n=6)
        for _ in range(5): form('s', bx + R.uniform(-1.8, 1.8), 27 + R.uniform(-1.4, 1.4), 1.5 + hh * R.uniform(.55, 1.05), R.uniform(1.4, 2.5), 0, BAUM)
    x += 13.5
LOK = [licht('l%d' % i, f, .85) for i, f in enumerate(((1, .6, .28), (1, .74, .45), (.5, .75, 1), (1, .35, .3)))]
x = -W / 2
while x < W / 2:
    b = R.uniform(9, 22); h = R.uniform(6, 12)
    if abs(x + b / 2 - 128) > 16: kiste(x + b / 2, 48, 1.4, b, 12, h, R.choice(F[1:4])); kiste(x + b / 2, 41.8, 1.9, b * .8, .3, 2.6, R.choice(LOK))
    x += b + R.uniform(1, 7)
for i in range(46):   # Strassenlicht zwischen den Haeusern
    d = bpy.data.lights.new('s', 'POINT'); d.energy = R.uniform(9000, 26000); d.color = R.choice(((1, .55, .25), (1, .66, .38), (.75, .85, 1))); d.shadow_soft_size = 2; o = bpy.data.objects.new('s', d); o.location = (R.uniform(-W / 2, W / 2), R.choice((62, 112, 190, 280)), R.uniform(6, 13)); S.collection.objects.link(o)
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.035, .045, .10, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55
w.mist_settings.start = 250; w.mist_settings.depth = 620; w.mist_settings.falloff = 'LINEAR'
cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); S.collection.objects.link(cam); S.camera = cam
cam.location = (0, -330, 11); cam.rotation_euler = (math.pi / 2, 0, 0); cd.sensor_width = 36; cd.lens = 36 * 344 / 560; cd.clip_end = 3000   # 560 m breit an der Kaimauer
cd.shift_y = (1 / 4) / 2 - .0225; S.camera = cam
from bpy_extras.object_utils import world_to_camera_view as wcv
from mathutils import Vector
bpy.context.view_layer.update(); p = wcv(S, cam, Vector((tx, ty - 11, 87.5))); q = wcv(S, cam, Vector((tx + 8, ty - 11, 87.5))); u = wcv(S, cam, Vector((0, 13.5, 0)))
print('UHR', round(p.x, 5), round(1 - p.y, 5), 'R', round(q.x - p.x, 5), 'UFER', round(1 - u.y, 5))
S.render.image_settings.media_type = 'MULTI_LAYER_IMAGE'; S.render.image_settings.file_format = 'OPEN_EXR_MULTILAYER'; S.render.image_settings.color_depth = '16'
S.render.filepath = '/tmp/claude-0/s/594076943347/scratchpad/stadt/roh_%d.exr' % B
bpy.ops.render.render(write_still=True); print('fertig')
