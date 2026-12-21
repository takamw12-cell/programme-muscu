# Corps réaliste MakeHuman (CC0) : peau texturée, yeux, cheveux, tenue, baskets + muscles Z-Anatomy (CC BY-SA 4.0) posés dedans.
# blender -b --python make_mh.py -- sortie.glb h|f muscles.npz dossier_des_paquets
import bpy, sys, os, bmesh
import numpy as np
from mathutils import Vector
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
ARGS = sys.argv[sys.argv.index('--') + 1:]
out, SEX, NPZ, PK = ARGS[0], ARGS[1], ARGS[2], ARGS[3]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.preferences.addon_enable(module='bl_ext.user_default.mpfb')
def find(name):
    for root, _, files in os.walk(PK):
        if name in files: return os.path.join(root, name)
    raise SystemExit('introuvable : ' + name)

d = TargetService.get_default_macro_info_dict()
if SEX == 'h': d.update(gender=1.0, age=0.5, muscle=1.0, weight=0.5, height=0.55, proportions=1.0)
else: d.update(gender=0.0, age=0.5, muscle=0.68, weight=0.42, height=0.5, proportions=1.0, cupsize=0.5, firmness=0.85)
d['race'] = {'asian': 0.0, 'caucasian': 0.0, 'african': 1.0}
bm = HumanService.create_human(mask_helpers=False, detailed_helpers=True, extra_vertex_groups=True, feet_on_ground=True, scale=0.1, macro_detail_dict=d)
TD = os.path.expanduser('~/.config/blender/4.2/extensions/user_default/mpfb/data/targets')
EXTRA = ({'torso/torso-muscle-pectoral-incr': 0.98, 'torso/torso-muscle-dorsi-incr': 0.91, 'torso/torso-vshape-incr': 0.70, 'torso/measure-shoulder-dist-incr': 0.42, 'torso/measure-waist-circ-decr': 0.24, 'torso/measure-bust-circ-incr': 0.17,
          'arms/measure-upperarm-circ-incr': 0.35, 'legs/measure-thigh-circ-incr': 0.28, 'legs/measure-calf-circ-incr': 0.28, 'stomach/stomach-tone-incr': 0.70,
          'arms/l-upperarm-muscle-incr': 0.91, 'arms/r-upperarm-muscle-incr': 0.91, 'arms/l-upperarm-shoulder-muscle-incr': 0.98, 'arms/r-upperarm-shoulder-muscle-incr': 0.98, 'arms/l-lowerarm-muscle-incr': 0.70, 'arms/r-lowerarm-muscle-incr': 0.70,
          'legs/l-upperleg-muscle-incr': 0.77, 'legs/r-upperleg-muscle-incr': 0.77, 'legs/l-lowerleg-muscle-incr': 0.70, 'legs/r-lowerleg-muscle-incr': 0.70}
         if SEX == 'h' else {'stomach/stomach-tone-incr': 0.8, 'torso/measure-waist-circ-decr': 0.35, 'buttocks/buttocks-volume-incr': 0.7, 'legs/measure-thigh-circ-incr': 0.2})
for k, w in EXTRA.items():
    f = os.path.join(TD, k + '.target.gz')
    if os.path.exists(f): TargetService.load_target(bm, f, weight=w, name=k.split('/')[1])
    else: print('NO TARGET', k)
# visage avenant : léger sourire, joues un peu remontées
for k, w in (('mouth-corner-puller', 0.38), ('eye-left-closure', 0.22), ('eye-right-closure', 0.22), ('eye-left-slit', 0.15), ('eye-right-slit', 0.15)):   # regard détendu
    f = os.path.join(TD, 'expression', 'units', 'african', k + '.target.gz')
    if w > 0 and os.path.exists(f): TargetService.load_target(bm, f, weight=w, name=k); print('EXPR', k)
TargetService.bake_targets(bm)
HumanService.set_character_skin(find('young_african_male.mhmat' if SEX == 'h' else 'young_african_female.mhmat'), bm, skin_type='GAMEENGINE', material_instances=False)
rig = HumanService.add_builtin_rig(bm, 'game_engine', import_weights=True)
ASSETS = [('low-poly.mhclo', 'Eyes'), ('eyebrow001.mhclo', 'Eyebrows'), ('eyelashes01.mhclo', 'Eyelashes'), ('shoes05.mhclo', 'Clothes'),
          ('short04.mhclo' if SEX == 'h' else 'braid01.mhclo', 'Hair')] + ([('female_sportsuit01.mhclo', 'Clothes')] if SEX == 'f' else [])
objs = []
for name, kind in ASSETS:
    try:
        o = HumanService.add_mhclo_asset(find(name), bm, asset_type=kind, subdiv_levels=0, material_type='GAMEENGINE', set_up_rigging=True, interpolate_weights=True, import_subrig=False, import_weights=True)
        o.name = name.split('.')[0]; objs.append(o); print('ASSET', name, len(o.data.vertices))
    except Exception as e: print('ASSET FAILED', name, e)

REN = {'pelvis': 'Hips', 'spine_01': 'Spine', 'spine_02': 'Spine1', 'spine_03': 'Spine2', 'neck_01': 'Neck', 'head': 'Head'}
for sd, S in (('l', 'Left'), ('r', 'Right')):
    REN.update({f'clavicle_{sd}': S + 'Shoulder', f'upperarm_{sd}': S + 'Arm', f'lowerarm_{sd}': S + 'ForeArm', f'hand_{sd}': S + 'Hand',
                f'thigh_{sd}': S + 'UpLeg', f'calf_{sd}': S + 'Leg', f'foot_{sd}': S + 'Foot', f'ball_{sd}': S + 'ToeBase'})
    for fg in ('index', 'middle', 'ring', 'pinky', 'thumb'):
        for k in (1, 2, 3): REN[f'{fg}_0{k}_{sd}'] = f'{S}Hand{fg.capitalize()}{k}'
old2new = {}
for b in rig.data.bones:
    if b.name in REN: old2new[b.name] = 'mixamorig:' + REN[b.name]; b.name = old2new[b.name]
for o in [bm] + objs:   # les groupes de sommets suivent le nouveau nom des os
    for g in o.vertex_groups:
        if g.name in old2new: g.name = old2new[g.name]
bpy.context.view_layer.update()

# masques (le corps caché sous les vêtements est retiré), puis la géométrie d'aide
def apply_masks(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    for m in list(o.modifiers):
        if m.type == 'MASK':
            try: bpy.ops.object.modifier_apply(modifier=m.name)
            except Exception as e: print('MASK', o.name, e); o.modifiers.remove(m)
        elif m.type != 'ARMATURE': o.modifiers.remove(m)
# garder d'abord le groupe « body », puis appliquer les masques des vêtements
body = bm.vertex_groups.get('body'); keep = set()
for v in bm.data.vertices:
    for g in v.groups:
        if g.group == body.index and g.weight > 0.5: keep.add(v.index)
# un masque par groupe « Delete.* » : on retire aussi ces sommets
dele = {g.index for g in bm.vertex_groups if g.name.lower().startswith('delete')}
hide = {v.index for v in bm.data.vertices if any(g.group in dele and g.weight > 0.5 for g in v.groups)}
for m in list(bm.modifiers):
    if m.type != 'ARMATURE': bm.modifiers.remove(m)
b = bmesh.new(); b.from_mesh(bm.data); b.verts.ensure_lookup_table()
bmesh.ops.delete(b, geom=[v for v in b.verts if v.index not in keep or v.index in hide], context='VERTS')
b.to_mesh(bm.data); b.free()
for o in objs: apply_masks(o)
bn = {b.name for b in rig.data.bones}
for o in [bm] + objs:
    for g in list(o.vertex_groups):
        if g.name not in bn: o.vertex_groups.remove(g)
    for p in o.data.polygons: p.use_smooth = True
bm.name = 'corps'
print('BODY', len(bm.data.vertices), 'hidden', len(hide), [m.name for m in bm.data.materials])

rw = rig.matrix_world
def H(n): return np.array(rw @ rig.data.bones['mixamorig:' + n].head_local)
# short peint sur le corps de l'homme : couleur par sommet, bord net (0,5 = le bord)
bpy.ops.object.select_all(action='DESELECT'); bm.select_set(True); bpy.context.view_layer.objects.active = bm
sd = bm.modifiers.new('sub', 'SUBSURF'); sd.levels = 1; sd.subdivision_type = 'CATMULL_CLARK'
bpy.ops.object.modifier_move_to_index(modifier='sub', index=0); bpy.ops.object.modifier_apply(modifier='sub')
me = bm.data; mw = bm.matrix_world
import mathutils
bc = bmesh.new(); bc.from_mesh(me); bc.verts.ensure_lookup_table(); bc.normal_update(); cav = []
for v in bc.verts:
    if not v.link_edges: cav.append(0.0); continue
    mvec = mathutils.Vector(); L = 0.0
    for e in v.link_edges: o_ = e.other_vert(v); mvec += o_.co - v.co; L += e.calc_length()
    n_ = len(v.link_edges); cav.append((mvec / n_).dot(v.normal) / max(L / n_, 1e-9))
for _ in range(2): cav = [0.5 * cav[v.index] + 0.5 * sum(cav[e.other_vert(v).index] for e in v.link_edges) / max(1, len(v.link_edges)) for v in bc.verts]
bc.free(); print('CAV', round(min(cav), 3), round(max(cav), 3), 'verts', len(me.vertices))
col = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
hipz, kneez = H('LeftUpLeg')[2], H('LeftLeg')[2]; top_s, bot_s = hipz + 0.1, hipz - 0.6 * (hipz - kneez)   # short jusqu'à mi-cuisse
gi = {g.name.replace('mixamorig:', ''): g.index for g in bm.vertex_groups}
for v in me.vertices:
    z = (mw @ v.co).z; arms = sum(g.weight for g in v.groups if ('Arm' in bm.vertex_groups[g.group].name or 'Hand' in bm.vertex_groups[g.group].name))   # bras, mains et doigts : jamais peints en short
    g = max(0.0, min(1.0, 0.5 + 9.0 * min(top_s - z, z - bot_s, (0.4 - arms) * 0.2))) if SEX == 'h' else 0.0
    # pas de trait d'encre sur le visage, le cou, les mains et les pieds : seulement sur le tronc et les membres
    soft = sum(gr.weight for gr in v.groups if any(gi.get(n) == gr.group for n in ('Head', 'Neck', 'LeftHand', 'RightHand', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase'))) + sum(gr.weight for gr in v.groups if 'Hand' in bm.vertex_groups[gr.group].name)
    k = max(0.0, 1.0 - 2.5 * soft)
    col.data[v.index].color = (max(0.0, min(1.0, 0.5 - cav[v.index] * 6.0 * k)), g, 1.0, 1.0)
me.color_attributes.active_color = col; me.color_attributes.render_color_index = 0

# ---------- muscles : chaque sommet passe du squelette Z-Anatomy au squelette de ce corps, os par os ----------
Z = np.load(NPZ, allow_pickle=True); names = [str(n) for n in Z['names']]; V, T, W, M = Z['V'], Z['T'], Z['W'], Z['M']
zh, zt = Z['heads'], Z['tails']
NEXT = {'Hips': 'Spine', 'Spine': 'Spine1', 'Spine1': 'Spine2', 'Spine2': 'Neck', 'Neck': 'Head'}
for S in ('Left', 'Right'): NEXT.update({S + 'Shoulder': S + 'Arm', S + 'Arm': S + 'ForeArm', S + 'ForeArm': S + 'Hand', S + 'UpLeg': S + 'Leg', S + 'Leg': S + 'Foot', S + 'Foot': S + 'ToeBase'})
kx = abs(H('LeftArm')[0]) / abs(zh[names.index('LeftArm')][0])
P = np.zeros_like(V); tot = np.zeros(len(V))
for i, n in enumerate(names):
    w = W[:, i]
    if w.max() <= 0 or n not in NEXT: continue
    hm = H(n); tm = H(NEXT[n]); dz = zt[i] - zh[i]; dm = tm - hm; lz, lm = np.linalg.norm(dz), np.linalg.norm(dm); dz /= lz; dm /= lm
    R = np.array(Vector(dz).rotation_difference(Vector(dm)).to_matrix())
    torso = n in ('Hips', 'Spine', 'Spine1', 'Spine2', 'Neck') or n.endswith('Shoulder')
    s_len = lm / lz; s_rad = ((s_len + min(kx, 1.22)) / 2 if torso else s_len * 1.06) * (0.86 if SEX == 'f' else 1.0)
    loc = V - zh[i]; al = (loc @ dz)[:, None] * dz; pe = loc - al
    q = hm + (al * s_len + pe * s_rad) @ R.T
    P += q * w[:, None]; tot += w
ok = tot > 1e-6; P[ok] /= tot[ok][:, None]
vm = -np.ones(len(V), dtype=np.int64); vm[ok] = np.arange(ok.sum()); T2 = vm[T[ok[T].all(1)]]
P = P[ok]; W = W[ok]; M = M[ok]
mm = bpy.data.meshes.new('muscles'); mm.from_pydata(P.tolist(), [], T2.tolist()); mm.update()
mo = bpy.data.objects.new('muscles', mm); bpy.context.scene.collection.objects.link(mo)
for p in mm.polygons: p.use_smooth = True
for n in names: mo.vertex_groups.new(name='mixamorig:' + n)
top4 = np.argsort(-W, axis=1)[:, :4]
for k in range(4):
    c = top4[:, k]; val = W[np.arange(len(W)), c]
    for bidx in np.unique(c):
        sel = np.where((c == bidx) & (val > 0.02))[0]
        if not len(sel) or ('mixamorig:' + names[bidx]) not in bn: continue
        vg = mo.vertex_groups['mixamorig:' + names[bidx]]
        for wv in np.unique(np.round(val[sel], 2)): vg.add(sel[np.round(val[sel], 2) == wv].tolist(), float(wv), 'REPLACE')
for g in list(mo.vertex_groups):
    if g.name not in bn: mo.vertex_groups.remove(g)
bpy.ops.object.select_all(action='DESELECT'); mo.select_set(True); bpy.context.view_layer.objects.active = mo
bpy.ops.object.vertex_group_normalize_all(lock_active=False)
md = mo.modifiers.new('arm', 'ARMATURE'); md.object = rig; mo.parent = rig
for k in range(4):
    at = mm.attributes.new('_m%d' % k, 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', M[:, 3 * k:3 * k + 3].ravel())
mm.materials.append(bpy.data.materials.new('muscles'))
dm_ = mo.modifiers.new('dec', 'DECIMATE'); dm_.ratio = 0.3
bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
print('MUSCLES', len(mo.data.vertices), 'kx', round(float(kx), 3))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=False, export_yup=True, export_skins=True, export_animations=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_attributes=True, export_morph=False, export_image_format='AUTO')
print('OK', out)
