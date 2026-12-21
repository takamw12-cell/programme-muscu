import bpy, sys, bmesh
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
ARGS = sys.argv[sys.argv.index('--') + 1:]
out = ARGS[0]; SEX = ARGS[1] if len(ARGS) > 1 else 'h'; HAIR = ARGS[2] if len(ARGS) > 2 else ''
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
d = TargetService.get_default_macro_info_dict()
d.update(gender=1.0, age=0.5, muscle=1.0, weight=0.5, height=0.55, proportions=1.0)
if SEX == 'f': d.update(gender=0.0, muscle=0.78, weight=0.42, height=0.5, proportions=1.0, cupsize=0.5, firmness=0.8)
d['race'] = {'asian': 0.0, 'caucasian': 0.0, 'african': 1.0}
print('MACRO', d)
bm = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=d)
print('VG', [g.name for g in bm.vertex_groups][:40])
import os, mathutils
TD = os.path.expanduser('~/.config/blender/4.2/extensions/user_default/mpfb/data/targets')
EXTRA = {'torso/torso-muscle-pectoral-incr': 1.4, 'torso/torso-muscle-dorsi-incr': 1.3, 'torso/torso-vshape-incr': 1.0, 'torso/measure-shoulder-dist-incr': 0.6,
         'torso/measure-waist-circ-decr': 0.35, 'torso/measure-bust-circ-incr': 0.25, 'arms/measure-upperarm-circ-incr': 0.5, 'legs/measure-thigh-circ-incr': 0.4, 'legs/measure-calf-circ-incr': 0.4, 'stomach/stomach-tone-incr': 1.0, 'neck/measure-neck-circ-incr': 0.35, 'pelvis/pelvis-tone-incr': 0.6}
if SEX == 'f': EXTRA = {'stomach/stomach-tone-incr': 0.8, 'legs/measure-thigh-circ-incr': 0.25, 'torso/measure-waist-circ-decr': 0.3, 'buttocks/buttocks-volume-incr': 0.7}
for sd in ('lr' if SEX == 'h' else ''):
    EXTRA.update({f'arms/{sd}-upperarm-muscle-incr': 1.3, f'arms/{sd}-upperarm-shoulder-muscle-incr': 1.4, f'arms/{sd}-lowerarm-muscle-incr': 1.0,
                  f'legs/{sd}-upperleg-muscle-incr': 1.1, f'legs/{sd}-lowerleg-muscle-incr': 1.0})
for k, w in EXTRA.items():
    if os.path.exists(os.path.join(TD, k + '.target.gz')): TargetService.load_target(bm, os.path.join(TD, k + '.target.gz'), weight=w, name=k.split('/')[1])
    else: print('NO TARGET', k)
TargetService.bake_targets(bm)
hairobj = None
if HAIR:
    hairobj = HumanService.add_mhclo_asset(HAIR, bm, asset_type='Hair', subdiv_levels=0, material_type='NONE', set_up_rigging=False, interpolate_weights=False, import_subrig=False, import_weights=False)
    print('HAIROBJ', hairobj, len(hairobj.data.vertices))
rig = HumanService.add_builtin_rig(bm, 'game_engine', import_weights=True)
REN = {'pelvis': 'Hips', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
for sd, S in (('l', 'Left'), ('r', 'Right')):
    REN.update({f'clavicle_{sd}': S + 'Shoulder', f'upperarm_{sd}': S + 'Arm', f'lowerarm_{sd}': S + 'ForeArm', f'hand_{sd}': S + 'Hand',
                f'thigh_{sd}': S + 'UpLeg', f'calf_{sd}': S + 'Leg', f'foot_{sd}': S + 'Foot', f'ball_{sd}': S + 'ToeBase'})
    for fg in ('index', 'middle', 'ring', 'pinky', 'thumb'):
        for k in (1, 2, 3): REN[f'{fg}_0{k}_{sd}'] = f'{S}Hand{fg.capitalize()}{k}'
for b in rig.data.bones:
    if b.name in REN: b.name = 'mixamorig:' + REN[b.name]
bpy.context.view_layer.update()
# enlever la géométrie d'aide : garder le groupe "body"
body = bm.vertex_groups.get('body')
if body:
    keep = set()
    for v in bm.data.vertices:
        for g in v.groups:
            if g.group == body.index and g.weight > 0.5: keep.add(v.index)
    b = bmesh.new(); b.from_mesh(bm.data); b.verts.ensure_lookup_table()
    bmesh.ops.delete(b, geom=[v for v in b.verts if v.index not in keep], context='VERTS')
    b.to_mesh(bm.data); b.free()
for m in list(bm.modifiers):
    if m.type != 'ARMATURE': bm.modifiers.remove(m)
print('RIG', rig, [b.name for b in rig.data.bones][:12], 'verts', len(bm.data.vertices))
# --- cheveux (calotte du crâne) et chaussures (pied lissé, gonflé, semelle plate), sans autre maillage
sg = bm.vertex_groups.get('scalp'); hair = set(); shoe = set()
if sg:
    for v in bm.data.vertices:
        if any(g.group == sg.index and g.weight > 0.3 for g in v.groups): hair.add(v.index)
ankle = (rig.matrix_world @ rig.data.bones['mixamorig:LeftFoot'].head_local).z
bb = bmesh.new(); bb.from_mesh(bm.data); bb.verts.ensure_lookup_table(); bb.normal_update()
minz = min(v.co.z for v in bb.verts)
foot = [v for v in bb.verts if v.co.z < ankle + 0.045]
shoe = {v.index for v in foot}
low = [v for v in foot if v.co.z < ankle - 0.005]
for _ in range(40): bmesh.ops.smooth_vert(bb, verts=low, factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
bb.normal_update()
for v in foot:
    k = min(1.0, max(0.0, (ankle + 0.045 - v.co.z) / 0.03))
    v.co += v.normal * 0.016 * k
    if v.co.z < minz + 0.012: v.co.z = minz
import math, random
random.seed(7)
top = max(v.co.z for v in bb.verts)
for v in bb.verts:
    if v.index in hair:
        # mèches en pointes : un sommet sur trois part loin, vers le haut et l'avant
        if HAIR: continue
        spike = random.random() < 0.34
        h = (0.055 + 0.03 * random.random()) if spike else 0.02
        up = max(0.0, 1.0 - (top - v.co.z) / 0.16)          # plus haut sur le dessus du crâne
        d = (v.normal * 0.75 + mathutils.Vector((0.0, -0.35, 0.55))).normalized()
        v.co += d * h * (0.45 + 0.55 * up)
bb.to_mesh(bm.data); bb.free()
print('HAIR', len(hair), 'SHOE', len(shoe), 'ankle', ankle, 'minz', minz)
bn = {b.name for b in rig.data.bones}
for g in list(bm.vertex_groups):
    if g.name not in bn: bm.vertex_groups.remove(g)
# couleur par sommet : R = ombre des creux (relief des muscles), G = short
me = bm.data
b = bmesh.new(); b.from_mesh(me); b.verts.ensure_lookup_table(); b.normal_update()
cav = []
for v in b.verts:
    if not v.link_edges: cav.append(0.0); continue
    m = mathutils.Vector(); L = 0.0
    for e in v.link_edges:
        o = e.other_vert(v); m += o.co - v.co; L += e.calc_length()
    n = len(v.link_edges); cav.append((m / n).dot(v.normal) / max(L / n, 1e-9))
for _ in range(3):
    cav = [0.5 * cav[v.index] + 0.5 * sum(cav[e.other_vert(v).index] for e in v.link_edges) / max(1, len(v.link_edges)) for v in b.verts]
b.free()
mw = bm.matrix_world; rw = rig.matrix_world
gi0 = {g.name.replace('mixamorig:', ''): g.index for g in bm.vertex_groups}
def w0(v, names): return sum(g.weight for g in v.groups if any(gi0.get(n) == g.group for n in names))
bz = lambda n: (rw @ rig.data.bones['mixamorig:' + n].head_local).z
hip, knee, upleg = bz('Hips'), bz('LeftLeg'), bz('LeftUpLeg')
top, bot = hip + 0.07 * (hip - knee) * 2, upleg - 0.42 * (upleg - knee)
print('SHORTS', hip, knee, upleg, top, bot, 'cav', min(cav), max(cav))
col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
for v in me.vertices:
    z = (mw @ v.co).z; x = abs((mw @ v.co).x)
    shade = max(0.0, min(1.0, 0.70 - cav[v.index] * 7.0))
    short = 1.0 if (bot < z < top and x < 0.30 * (hip - 0) ) else 0.0
    if SEX == 'f':
        legs = w0(v, ['Hips', 'Spine', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg']); arms = w0(v, ['LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm', 'LeftHand', 'RightHand'])
        zsh = bz('LeftArm'); TT = zsh - upleg
        legging = legs > 0.5 and (bz('LeftFoot') + 0.13) < z < top + 0.02
        bra = arms < 0.25 and upleg + 0.60 * TT < z < zsh - 0.015 and x < abs((rw @ rig.data.bones['mixamorig:LeftArm'].head_local).x) * 0.80
        short = 1.0 if (legging or bra) else 0.0
    extra = 1.0 if v.index in hair else (0.5 if v.index in shoe else 0.0)
    if v.index in shoe and z < minz + 0.013: extra = 0.25  # semelle
    col.data[v.index].color = (shade, short, extra, 1.0)
me.color_attributes.active_color = col; me.color_attributes.render_color_index = 0
# --- masques par muscle : chaque muscle a sa forme, calculée sur le corps au repos (face au -Y, Z vers le haut)
MUSCLES = ['quadriceps', 'fessiers', 'ischios', 'mollets', 'pectoraux', 'dos', 'epaules', 'biceps', 'triceps', 'abdos', 'lombaires', 'genou']
def bw(n): return rw @ rig.data.bones['mixamorig:' + n].head_local
gi = {g.name.replace('mixamorig:', ''): g.index for g in bm.vertex_groups}
def wsum(v, names):
    return sum(g.weight for g in v.groups if any(gi.get(n) == g.group for n in names))
zh, zs, sx = bw('LeftUpLeg').z, bw('LeftArm').z, abs(bw('LeftArm').x)
kz, az = bw('LeftLeg').z, bw('LeftFoot').z
T = zs - zh
raw = [[0.0] * len(me.vertices) for _ in MUSCLES]
for v in me.vertices:
    p = mw @ v.co; n = (mw.to_3x3() @ v.normal).normalized(); x, y, z = abs(p.x), p.y, p.z
    S = 'Left' if p.x > 0 else 'Right'
    torso = wsum(v, ['Hips', 'Spine', 'Spine1', 'Spine2', 'LeftShoulder', 'RightShoulder'])
    arm, fore, thigh, shin = wsum(v, [S + 'Arm']), wsum(v, [S + 'ForeArm']), wsum(v, [S + 'UpLeg']), wsum(v, [S + 'Leg'])
    sh, el = bw(S + 'Arm'), bw(S + 'ForeArm'); u = (el - sh); L = u.length; u.normalize(); t = (p - sh).dot(u) / L
    def put(name, val): raw[MUSCLES.index(name)][v.index] = max(raw[MUSCLES.index(name)][v.index], val)
    if torso > 0.5 and arm < 0.45:
        if n.y < -0.25 and zh + 0.60 * T < z < zs + 0.03 and x < sx * 0.97: put('pectoraux', 1)
        if n.y < -0.30 and zh + 0.07 * T < z < zh + 0.58 * T and x < sx * 0.60: put('abdos', 1)
        if n.y > 0.20 and zh + 0.30 * T < z < zs + 0.07: put('dos', 1)
        if n.y > 0.20 and zh + 0.03 * T < z < zh + 0.30 * T and x < sx * 0.80: put('lombaires', 1)
    if (arm > 0.5 and t < 0.40) or (wsum(v, [S + 'Shoulder']) > 0.35 and x > sx * 0.72 and z > zs - 0.03 and abs(n.y) < 0.85): put('epaules', 1)
    elif arm > 0.5 and 0.40 <= t <= 1.02: put('biceps' if n.y < 0.0 else 'triceps', 1)
    if n.y > 0.10 and zh - 0.17 < z < zh + 0.07 and (torso + thigh) > 0.6: put('fessiers', 1)
    if thigh > 0.5 and kz + 0.02 < z < zh - 0.02 and n.y < -0.05: put('quadriceps', 1)
    if thigh > 0.5 and kz + 0.03 < z < zh - 0.17 and n.y > 0.15: put('ischios', 1)
    if shin > 0.5 and az + 0.38 * (kz - az) < z < kz - 0.03 and n.y > 0.05: put('mollets', 1)
    if (thigh + shin) > 0.6 and abs(z - kz) < 0.065 and n.y < 0.25: put('genou', 1)
nb = [[] for _ in me.vertices]
for e in me.edges: a, c = e.vertices; nb[a].append(c); nb[c].append(a)
for m in range(len(MUSCLES)):
    r = raw[m]
    for _ in range(2): r = [0.5 * r[i] + 0.5 * (sum(r[j] for j in nb[i]) / max(1, len(nb[i]))) for i in range(len(r))]
    raw[m] = r
for k in range(4):
    at = me.attributes.new('_m%d' % k, 'FLOAT_VECTOR', 'POINT')
    for i in range(len(me.vertices)): at.data[i].vector = (raw[3 * k][i], raw[3 * k + 1][i], raw[3 * k + 2][i])
print('MASKS', [(MUSCLES[m], round(sum(raw[m]))) for m in range(len(MUSCLES))])
if hairobj:
    hm = hairobj.data
    for m in list(hairobj.modifiers): hairobj.modifiers.remove(m)
    hm.materials.clear()
    for g in list(hairobj.vertex_groups): hairobj.vertex_groups.remove(g)
    hg = hairobj.vertex_groups.new(name='mixamorig:Head'); hg.add(list(range(len(hm.vertices))), 1.0, 'REPLACE')
    for a in list(hm.color_attributes): hm.color_attributes.remove(a)
    hc = hm.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
    for i in range(len(hm.vertices)): hc.data[i].color = (0.7, 0.0, 1.0, 1.0)
    for k in range(4): hm.attributes.new('_m%d' % k, 'FLOAT_VECTOR', 'POINT')
    for uv in list(hm.uv_layers)[1:]: hm.uv_layers.remove(uv)
    bpy.ops.object.select_all(action='DESELECT')
    hairobj.hide_set(False); hairobj.select_set(True); bm.select_set(True); bpy.context.view_layer.objects.active = bm
    bpy.ops.object.join()
    me = bm.data; print('JOINED', len(me.vertices), [a.name for a in me.attributes])
    me.color_attributes.active_color = me.color_attributes['Col']; me.color_attributes.render_color_index = list(me.color_attributes).index(me.color_attributes['Col'])
mat = bpy.data.materials.new('body'); me.materials.append(mat)
for p in bm.data.polygons: p.use_smooth = True
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=False, export_yup=True, export_skins=True, export_animations=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_attributes=True, export_morph=False)
print('OK', out)
