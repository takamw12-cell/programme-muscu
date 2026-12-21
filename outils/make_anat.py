# Personnage anatomique animé : modèle Z-Anatomy (CC BY-SA 4.0, dérivé de BodyParts3D) + squelette aux noms Mixamo.
# blender -b --python make_anat.py -- sortie.glb [dossier des .raw.glb]
import bpy, sys, re, math, bmesh
import numpy as np
from mathutils import Vector
ARGS = sys.argv[sys.argv.index('--') + 1:]
out = ARGS[0]; SRC = ARGS[1] if len(ARGS) > 1 else '.'
bpy.ops.wm.read_factory_settings(use_empty=True)

def load(f):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=SRC + '/' + f)
    new = [o for o in bpy.data.objects if o not in before]
    meshes = [o for o in new if o.type == 'MESH']
    # figer les transformations : tout en coordonnées du monde
    for o in meshes:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
    bpy.ops.object.select_all(action='DESELECT')
    for o in meshes: o.select_set(True)
    bpy.context.view_layer.objects.active = meshes[0]
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    for o in new:
        if o.type != 'MESH': bpy.data.objects.remove(o)
    return meshes
muscles = load('muscles.raw.glb'); skin = load('skin.raw.glb')[0]; bones = load('skeleton.raw.glb')
BN = {o.name: o for o in bones}
def P(name):
    o = BN[name]; a = np.empty(len(o.data.vertices) * 3); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def top(name, d=0.02): p = P(name); return Vector(p[p[:, 2] > p[:, 2].max() - d].mean(0))
def bot(name, d=0.02): p = P(name); return Vector(p[p[:, 2] < p[:, 2].min() + d].mean(0))
def cen(name): return Vector(P(name).mean(0))
def ends(name, near):
    """Les deux bouts d'un os long (axe principal), le plus proche de `near` en premier."""
    p = P(name); c = p.mean(0); u = np.linalg.svd(p - c, full_matrices=False)[2][0]; t = (p - c) @ u
    a, b = Vector(c + u * t.min()), Vector(c + u * t.max())
    return (a, b) if (a - near).length < (b - near).length else (b, a)

J = {}   # nom -> (tête, queue, parent)
def add(n, head, tail, parent): J[n] = (Vector(head), Vector(tail), parent)
hipL, hipR = top('Femur.l', 0.035), top('Femur.r', 0.035)
# la tête du fémur est du côté du bassin
for s, h in (('l', hipL), ('r', hipR)):
    p = P('Femur.' + s); t = p[p[:, 2] > p[:, 2].max() - 0.05]; med = t[np.argsort(np.abs(t[:, 0]))[: max(8, len(t) // 4)]].mean(0); h.x, h.y, h.z = med
disc = lambda n: cen('Intervertebral disc ' + n)
hips = (hipL + hipR) / 2 + Vector((0, 0, 0.05)); hips.y = (hips.y + disc('L5-S1').y) / 2
sp, sp1, sp2, neck, head = disc('L3-L4'), disc('T11-T12'), disc('T6-T7'), disc('C7-T1'), cen('Atlas (C1)')
skull_top = Vector((0, head.y, max(P('Parietal bone.l')[:, 2].max(), P('Parietal bone.r')[:, 2].max())))
for v in (hips, sp, sp1, sp2, neck, head): v.x = 0
add('Hips', hips, sp, None); add('Spine', sp, sp1, 'Hips'); add('Spine1', sp1, sp2, 'Spine'); add('Spine2', sp2, neck, 'Spine1')
add('Neck', neck, head, 'Spine2'); add('Head', head, skull_top, 'Neck')
ORD = {'Index': 'second', 'Middle': 'third', 'Ring': 'fourth', 'Pinky': 'fifth'}
for s, S in (('l', 'Left'), ('r', 'Right')):
    knee, ankle = bot('Femur.' + s, 0.025), bot('Tibia.' + s, 0.02)
    hip = hipL if s == 'l' else hipR
    pm = P('Second metatarsal bone.' + s); ball = Vector(pm[pm[:, 1] < pm[:, 1].min() + 0.012].mean(0))
    pt = P('Distal phalanx of second finger of foot.' + s); toe = Vector(pt[pt[:, 1] < pt[:, 1].min() + 0.006].mean(0))
    add(S + 'UpLeg', hip, knee, 'Hips'); add(S + 'Leg', knee, ankle, S + 'UpLeg'); add(S + 'Foot', ankle, ball, S + 'Leg'); add(S + 'ToeBase', ball, toe, S + 'Foot')
    pc = P('Clavicle.' + s); clav = Vector(pc[np.argsort(np.abs(pc[:, 0]))[:40]].mean(0))
    sh = top('Humerus.' + s, 0.03); elbow = bot('Humerus.' + s, 0.02); wrist = bot('Radius.' + s, 0.012)
    # centre de la tête de l'humérus : un peu plus bas que son sommet
    sh.z -= 0.012
    add(S + 'Shoulder', clav, sh, 'Spine2'); add(S + 'Arm', sh, elbow, S + 'Shoulder'); add(S + 'ForeArm', elbow, wrist, S + 'Arm')
    m3 = ends('Third metacarpal bone.' + s, wrist)
    add(S + 'Hand', wrist, m3[1], S + 'ForeArm')
    for fg, o in ORD.items():
        prev = S + 'Hand'; near = wrist
        for k, part in ((1, 'Proximal'), (2, 'Middle'), (3, 'Distal')):
            a, b = ends('%s phalanx of %s finger of hand.%s' % (part, o, s), near)
            add('%sHand%s%d' % (S, fg, k), a, b, prev); prev = '%sHand%s%d' % (S, fg, k); near = b
    a, b = ends('First metacarpal bone.' + s, wrist); add(S + 'HandThumb1', a, b, S + 'Hand')
    a2, b2 = ends('Proximal phalanx of first finger of hand.' + s, b); add(S + 'HandThumb2', a2, b2, S + 'HandThumb1')
    a3, b3 = ends('Distal phalanx of first finger of hand.' + s, b2); add(S + 'HandThumb3', a3, b3, S + 'HandThumb2')
print('JOINTS', {k: tuple(round(c, 3) for c in v[0]) for k, v in J.items() if 'Hand' not in k or k.endswith('Hand')})

arm = bpy.data.armatures.new('rig'); rig = bpy.data.objects.new('rig', arm); bpy.context.scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig; bpy.ops.object.mode_set(mode='EDIT')
for n, (h, t, par) in J.items():
    b = arm.edit_bones.new('mixamorig:' + n); b.head = h; b.tail = t if (t - h).length > 1e-4 else h + Vector((0, 0, 0.02))
    if par: b.parent = arm.edit_bones['mixamorig:' + par]
bpy.ops.object.mode_set(mode='OBJECT')

# ---------- poids de peau : calculés à la main, par segment d'os, avec les os permis selon la zone ----------
SEG = {n: (np.array(h), np.array(t)) for n, (h, t, p) in J.items()}
NAMES = list(J.keys()); IDX = {n: i for i, n in enumerate(NAMES)}
def dist_seg(p, a, b):
    ab = b - a; t = np.clip(((p - a) @ ab) / max(ab @ ab, 1e-12), 0, 1); return np.linalg.norm(p - (a + t[:, None] * ab), axis=1), t
def weights(p, allowed, power=4.0):
    """Poids lisses entre les os permis : 1 / distance^power, normalisés. p : (n,3)."""
    w = np.zeros((len(p), len(NAMES)))
    for n in allowed:
        d, _ = dist_seg(p, *SEG[n]); w[:, IDX[n]] = 1.0 / np.maximum(d, 0.004) ** power
    return w / w.sum(1, keepdims=True)
TORSO = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck']
def side_of(name): return 'Left' if name.endswith('.l') else 'Right' if name.endswith('.r') else None
RULES = [  # (motif sur le nom, os permis ; {S} = côté)
    (r'deltoid', ['{S}Shoulder', '{S}Arm']),
    (r'pectoralis major|Latissimus|Teres major|Coracobrachialis', ['Spine1', 'Spine2', '{S}Arm']),
    (r'trapezius|Rhomboid|Levator scapulae|Serratus anterior|Pectoralis minor|Subclavius|Supraspinatus|Infraspinatus|Teres minor|Subscapularis', ['Spine1', 'Spine2', 'Neck', '{S}Shoulder']),
    (r'biceps brachii|Brachialis|triceps brachii|Anconeus', ['{S}Arm', '{S}ForeArm']),
    (r'Brachioradialis|carpi|digitorum(?!.*(foot|longus muscle|brevis muscle))|pollicis longus|Palmaris|[Pp]ronator|Supinator|Extensor indicis|Extensor digiti minimi|Extensor digitorum\.|Extensor pollicis|Abductor pollicis longus|retinaculum of wrist|flexor digitorum superficialis|Flexor digitorum profundus', ['{S}Arm', '{S}ForeArm', '{S}Hand']),
    (r'Gluteus|Piriformis|gemellus|Obturator|Quadratus femoris|Iliacus|Psoas|Tensor fasciae|Iliotibial', ['Hips', 'Spine', '{S}UpLeg']),
    (r'femoris|Vastus|Sartorius|Gracilis|Adductor (brevis|longus|magnus)|Adductor minimus|Pectineus|Semitendinosus|Semimembranosus|patellar', ['Hips', '{S}UpLeg', '{S}Leg']),
    (r'gastrocnemius|Soleus|Plantaris|Popliteus|Tibialis|Fibularis|hallucis longus|Extensor digitorum longus|Flexor digitorum longus|Calcaneal|retinaculum of ankle|fibular retinaculum|Tendon of extensor', ['{S}UpLeg', '{S}Leg', '{S}Foot']),
]
DROP = re.compile(r'aryten|crico|thyro|pharyn|epiglot|palat|tongue|gloss|hyoid|digastric|pterygoid|(Lateral|Medial|Inferior|Superior) rectus muscle|Inferior oblique|Superior oblique|Trochlea|tarsus|levator ani|anal|coccyg|Iliococcygeus|Pubo|Diaphragm|Innermost|Internal intercostal|Transversus|tympani|Stapedius|auricular|Common tendinous|palpebrae|of foot|of hand|hallucis brevis|digitorum brevis|Abductor hallucis|pollicis brevis|Opponens|Lumbrical|interossei|Plantar|Quadratus plantae|adductor (hallucis|pollicis)|fibrous sheath|metacarpal|metatarsal|Iliopectineal|Inguinal|costarum|Interspinales|intertransversarii|Rotatores|Multifidus|capitis|Longus|Scalenus|Semispinalis|Spinalis|Splenius|Platysma|oris|oculi|Bucinator|Corrugator|Depressor|Frontalis|Levator (anguli|labii|naso)|Mentalis|Nasalis|Occipitalis|Procerus|Risorius|Temporalis|Temporoparietalis|Zygomaticus|masseter|Epicranial|Mylohyoid|Quadratus lumborum|Psoas|Iliacus|Obturator|gemellus|Piriformis|Quadratus femoris|Serratus posterior|Levatores', re.I)
MUSCLE_OF = [  # masque de surbrillance : identifiant de l'application -> motif
    ('quadriceps', r'Rectus femoris|Vastus'), ('fessiers', r'Gluteus'), ('ischios', r'biceps femoris|Semitendinosus|Semimembranosus'),
    ('mollets', r'gastrocnemius|Soleus'), ('pectoraux', r'pectoralis major'), ('dos', r'Latissimus|trapezius|Rhomboid|Teres major|Infraspinatus|Teres minor'),
    ('epaules', r'deltoid'), ('biceps', r'biceps brachii|Brachialis'), ('triceps', r'triceps brachii'), ('abdos', r'Rectus abdominis|External abdominal oblique'),
    ('lombaires', r'Iliocostalis lumborum|Longissimus thoracis|Iliocostalis thoracis'), ('genou', r'patellar retinaculum'),
]
ORDER = [m for m, _ in MUSCLE_OF]

parts = []   # (positions, normales, triangles, poids, teinte, masque)
def grab(o):
    me = o.data; me.calc_loop_triangles()
    co = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('co', co); co = co.reshape(-1, 3)
    no = np.empty(len(me.vertices) * 3); me.vertices.foreach_get('normal', no); no = no.reshape(-1, 3)
    tri = np.empty(len(me.loop_triangles) * 3, dtype=np.int32); me.loop_triangles.foreach_get('vertices', tri)
    return co, no, tri.reshape(-1, 3)
kept = 0
for o in muscles:
    if DROP.search(o.name): continue
    S = side_of(o.name); co, no, tri = grab(o)
    allowed = None
    for pat, bl in RULES:
        if re.search(pat, o.name):
            if S is None: allowed = [b.replace('{S}', s) for b in bl for s in (['Left', 'Right'] if '{S}' in b else [''])]
            else: allowed = [b.replace('{S}', S) for b in bl]
            break
    if allowed is None: allowed = TORSO
    if S and (S + 'Hand') in allowed:
        # les tendons de l'avant-bras s'arrêtent au poignet : la main de peau prend la suite et peut fermer les doigts
        el_, wr_ = np.array(J[S + 'ForeArm'][0]), np.array(J[S + 'Hand'][0]); u_ = (wr_ - el_) / np.linalg.norm(wr_ - el_)
        kp = ((co - wr_) @ u_) < 0.004
        if kp.sum() < 3: continue
        vm = -np.ones(len(co), dtype=np.int64); vm[kp] = np.arange(kp.sum()); tri = vm[tri[kp[tri].all(1)]]; co = co[kp]; no = no[kp]
    w = weights(co, allowed)
    if re.search(r'Latissimus|pectoralis major|Teres major', o.name) and S:
        # ces muscles s'attachent au bras par un bout seulement : le reste suit le tronc (sinon ils font des « ailes » bras levés)
        w[:, IDX[S + 'Arm']] *= (0.0 if re.search(r'Latissimus|Teres major', o.name) else 0.3); w /= w.sum(1, keepdims=True)
    if 'deltoid' in o.name and S:
        w[:, IDX[S + 'Shoulder']] *= 0.25; w /= w.sum(1, keepdims=True)
    mat = o.material_slots[0].material.name if o.material_slots and o.material_slots[0].material else ''
    tone = 0.62 if 'tendon' in mat else 0.5 if 'cartilage' in mat else 1.0
    mask = np.zeros(12)
    for i, (m, pat) in enumerate(MUSCLE_OF):
        if re.search(pat, o.name): mask[i] = 1
    parts.append((co, no, tri, w, tone, mask, 0.0)); kept += 1
print('MUSCLES kept', kept, 'of', len(muscles))

# os visibles dans les creux (genou, sternum, tibia, côtes) : rigides, un os chacun
KEEPB = re.compile(r'^(Patella|Tibia|Fibula|Body of sternum|Manubrium|Clavicle|.* rib|Costal cartilage|Hip bone|Sacrum|Femur|Humerus|Radius|Ulna|Scapula)', re.I)
def bone_rule(n, S):
    if re.match(r'Patella|Tibia|Fibula', n): return [S + 'Leg']
    if re.match(r'Femur', n): return [S + 'UpLeg']
    if re.match(r'Humerus', n): return [S + 'Arm']
    if re.match(r'Radius|Ulna', n): return [S + 'ForeArm']
    if re.match(r'Clavicle|Scapula', n): return [S + 'Shoulder']
    if re.match(r'Hip bone|Sacrum', n): return ['Hips']
    return ['Spine1', 'Spine2']
N_MUSCLE = len(parts)
# les muscles seuls, pour les poser dans d'autres corps (make_mh.py)
_o = 0; _T = []
for _p in parts: _T.append(_p[2] + _o); _o += len(_p[0])
np.savez(SRC + '/muscles.npz', V=np.vstack([p[0] for p in parts]), T=np.vstack(_T), W=np.vstack([p[3] for p in parts]), M=np.vstack([np.tile(p[5], (len(p[0]), 1)) for p in parts]),
         names=np.array(NAMES), heads=np.array([list(J[n][0]) for n in NAMES]), tails=np.array([list(J[n][1]) for n in NAMES]))
print('NPZ muscles', _o)
for o in bones:
    continue  # la peau couvre les os
    if not KEEPB.search(o.name): continue
    S = side_of(o.name) or ''; co, no, tri = grab(o)
    parts.append((co, no, tri, weights(co, bone_rule(o.name, S), 2.0), 0.38, np.zeros(12), 0.0))

# peau : tête, mains, pieds seulement (le reste montre les muscles)
co, no, tri = grab(skin)
# souder les sommets en double (coutures du fichier d'origine) : sinon la peau s'ouvre le long des coutures quand le corps plie
_, first, invmap = np.unique(np.round(co, 5), axis=0, return_index=True, return_inverse=True)
invmap = invmap.reshape(-1); print('WELD skin', len(co), '->', len(first))
co = co[first]; no = no[first]; tri = invmap[tri]; tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
wrL, wrR = np.array(J['LeftHand'][0]), np.array(J['RightHand'][0]); anL, anR = np.array(J['LeftFoot'][0]), np.array(J['RightFoot'][0])
chin = float(P('Mandible')[:, 2].min()) - 0.012
def beyond(p, a, b, back=0.0):
    """Sommets au-delà du point b dans le sens a -> b."""
    u = (b - a) / np.linalg.norm(b - a); return (p - b) @ u > -back
elL, elR = np.array(J['LeftForeArm'][0]), np.array(J['RightForeArm'][0])
def chains(S):
    c = {fg: [S + 'Hand' + fg + str(k) for k in (1, 2, 3)] for fg in ('Index', 'Middle', 'Ring', 'Pinky', 'Thumb')}
    return c
def hand_d(p, S):
    """Distance de chaque point à la main : paume (poignet -> première phalange de chaque doigt) et doigts."""
    wr = np.array(J[S + 'Hand'][0]); best = np.full(len(p), 9.0)
    for fg, ch in chains(S).items():
        d, _ = dist_seg(p, wr, SEG[ch[0]][0]); best = np.minimum(best, d)
        for n in ch: d, _ = dist_seg(p, *SEG[n]); best = np.minimum(best, d)
    return best
handL = beyond(co, elL, wrL, 0.012) & (hand_d(co, 'Left') < 0.03)
handR = beyond(co, elR, wrR, 0.012) & (hand_d(co, 'Right') < 0.03)
footz = max(anL[2], anR[2]) + 0.035
keep = (co[:, 2] > chin) | handL | handR | (co[:, 2] < footz)
w = np.zeros((len(co), len(NAMES)))
hd = co[:, 2] > chin; w[hd] = weights(co[hd], ['Head'])
for msk, S in ((handL, 'Left'), (handR, 'Right')):
    # chaque sommet suit le doigt le plus proche, puis se partage entre deux phalanges voisines de ce doigt
    p = co[msk]; wr = np.array(J[S + 'Hand'][0]); ww = np.zeros((len(p), len(NAMES))); bestd = np.full(len(p), 9.0)
    for fg, ch in chains(S).items():
        segs = [(S + 'Hand', (wr, SEG[ch[0]][0]))] + [(n, SEG[n]) for n in ch]
        dd = np.stack([dist_seg(p, *sg)[0] for _, sg in segs], 1)
        dmin = dd.min(1); take = dmin < bestd; bestd[take] = dmin[take]
        inv = 1.0 / np.maximum(dd, 0.002) ** 8; inv /= inv.sum(1, keepdims=True)
        loc = np.zeros((len(p), len(NAMES)))
        for k, (n, _) in enumerate(segs): loc[:, IDX[n]] += inv[:, k]
        ww[take] = loc[take]
    w[msk] = ww
ft = co[:, 2] < footz
for S, sgn in (('Left', 1), ('Right', -1)):
    m = ft & (co[:, 0] * sgn > 0); w[m] = weights(co[m], [S + 'Foot', S + 'ToeBase'], 4.0)
# le reste de la peau prend les poids des muscles les plus proches (6 voisins, pondérés par la distance)
from mathutils import kdtree
mco = np.vstack([p[0] for p in parts[:N_MUSCLE]]); mw_ = np.vstack([p[3] for p in parts[:N_MUSCLE]])
kd = kdtree.KDTree(len(mco))
for i, c in enumerate(mco): kd.insert(c, i)
kd.balance()
rest = ~(hd | handL | handR | ft)
for i in np.where(rest)[0]:
    acc = np.zeros(len(NAMES)); tot = 0.0
    for _, j, d in kd.find_n(co[i], 6):
        k = 1.0 / max(d, 0.003) ** 2; acc += k * mw_[j]; tot += k
    w[i] = acc / tot
# cou : fondu entre la tête et le tronc sur 5 cm sous le menton
nk = rest & (co[:, 2] > chin - 0.05)
f = ((co[nk, 2] - (chin - 0.05)) / 0.05)[:, None]; hw = np.zeros(len(NAMES)); hw[IDX['Head']] = 1
w[nk] = w[nk] * (1 - f) + hw * f
# lissage des poids de la peau : sans lui, la peau se déchire aux aisselles et aux hanches quand le corps bouge
ea = np.concatenate([tri[:, 0], tri[:, 1], tri[:, 2], tri[:, 1], tri[:, 2], tri[:, 0]]); eb = np.concatenate([tri[:, 1], tri[:, 2], tri[:, 0], tri[:, 0], tri[:, 1], tri[:, 2]])
deg = np.bincount(ea, minlength=len(co)).astype(float)[:, None]
soft = rest | nk
for _ in range(14):
    acc = np.zeros_like(w); np.add.at(acc, ea, w[eb])
    w[soft] = 0.45 * w[soft] + 0.55 * (acc[soft] / np.maximum(deg[soft], 1))
w /= np.maximum(w.sum(1, keepdims=True), 1e-9)
# short : du bas du ventre au haut des cuisses ; l'entrejambe est lissé sous le tissu
hipz = float(J['LeftUpLeg'][0][2]); kneez = float(J['LeftLeg'][0][2])
top_s, bot_s = hipz + 0.085, hipz - 0.36 * (hipz - kneez)
arms = w[:, [IDX[n] for n in NAMES if 'Arm' in n or 'Hand' in n]].sum(1)
short = (co[:, 2] < top_s) & (co[:, 2] > bot_s) & (arms < 0.3)
band = (np.abs(co[:, 0]) < 0.07) & (co[:, 2] < hipz + 0.02) & (co[:, 2] > hipz - 0.2)
ref = co[(np.abs(co[:, 0]) < 0.05) & (np.abs(co[:, 2] - (hipz + 0.05)) < 0.015)]
if len(ref):
    y0 = float(ref[:, 1].min()) + 0.004            # avant du bas-ventre (l'avant du corps est vers -Y)
    pass
crotch = float(np.percentile(co[(np.abs(co[:, 0]) > 0.03) & (np.abs(co[:, 0]) < 0.05) & (np.abs(co[:, 2] - (hipz - 0.08)) < 0.03), 2], 5)) if True else hipz - 0.08
low = (np.abs(co[:, 0]) < 0.04) & (co[:, 2] < hipz - 0.07) & (co[:, 2] > hipz - 0.3) & (co[:, 1] < y0 + 0.09)
CUT = (hipz, y0)
# cheveux : dessus et arrière du crâne
top_h = float(co[:, 2].max()); hy = float(J['Head'][0][1])
hair = hd & (co[:, 2] > chin + 0.105) & ~((co[:, 1] < hy - 0.04) & (co[:, 2] < top_h - 0.05)) & ~((np.abs(co[:, 0]) > 0.068) & (co[:, 2] < chin + 0.14))
tone_s = np.where(hair, 0.0, 1.0)
g_s = np.clip(0.5 + 9.0 * np.minimum.reduce([top_s - co[:, 2], co[:, 2] - bot_s, (0.4 - arms) * 0.2]), 0, 1)
shz = float(J['LeftArm'][0][2]); shx = abs(float(J['LeftArm'][0][0])); TT = shz - hipz
bra_lo, bra_hi = hipz + 0.60 * TT, shz - 0.02
a_s = np.clip(0.5 + 9.0 * np.minimum.reduce([bra_hi + 0.045 - co[:, 2], co[:, 2] - bra_lo, (0.42 - arms) * 0.5]), 0, 1)
parts.append((co, no, tri, w, tone_s, np.zeros(12), 1.0, g_s, a_s))
keep = np.ones(len(co), dtype=bool)
print('SKIN kept', int(keep.sum()), 'of', len(co), 'chin', round(chin, 3), 'footz', round(footz, 3))

# ---------- un seul maillage ----------
off = 0; V = []; N = []; T = []; W = []; TONE = []; MASK = []; SK = []; GCH = []; ACH = []
for part in parts:
    co, no, tri, w, tone, mask, sk = part[:7]
    GCH.append(part[7] if len(part) > 7 else np.zeros(len(co))); ACH.append(part[8] if len(part) > 8 else np.zeros(len(co)))
    V.append(co); N.append(no); T.append(tri + off); W.append(w); TONE.append(tone if isinstance(tone, np.ndarray) else np.full(len(co), tone)); MASK.append(np.tile(mask, (len(co), 1))); SK.append(np.full(len(co), sk)); off += len(co)
V = np.vstack(V); T = np.vstack(T); W = np.vstack(W); TONE = np.concatenate(TONE); MASK = np.vstack(MASK); SK = np.concatenate(SK); GCH = np.concatenate(GCH); ACH = np.concatenate(ACH)
me = bpy.data.meshes.new('body'); me.from_pydata(V.tolist(), [], T.tolist()); me.update()
ob = bpy.data.objects.new('body', me); bpy.context.scene.collection.objects.link(ob)
for p in me.polygons: p.use_smooth = True
# au plus 4 os par sommet
for i, n in enumerate(NAMES):
    g = ob.vertex_groups.new(name='mixamorig:' + n)
top4 = np.argsort(-W, axis=1)[:, :4]
for k in range(4):
    col = top4[:, k]; val = W[np.arange(len(W)), col]
    for b in np.unique(col):
        sel = np.where((col == b) & (val > 0.02))[0]
        if len(sel) == 0: continue
        vg = ob.vertex_groups['mixamorig:' + NAMES[b]]
        for wv in np.unique(np.round(val[sel], 2)):
            ids = sel[np.round(val[sel], 2) == wv]; vg.add(ids.tolist(), float(wv), 'REPLACE')
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob
bpy.ops.object.vertex_group_normalize_all(lock_active=False)
RATIO = float(ARGS[2]) if len(ARGS) > 2 else 0.45
md = ob.modifiers.new('arm', 'ARMATURE'); md.object = rig; ob.parent = rig
# couleur par sommet : R = teinte (muscle 1, tendon 0,62, os 0,38), G = 0, B = peau (tête, mains, pieds)
colr = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
flat = np.column_stack([TONE, GCH, SK, ACH]).ravel(); colr.data.foreach_set('color', flat)
me.color_attributes.active_color = colr; me.color_attributes.render_color_index = 0
for k in range(4):
    at = me.attributes.new('_m%d' % k, 'FLOAT_VECTOR', 'POINT'); at.data.foreach_set('vector', MASK[:, 3 * k:3 * k + 3].ravel())
me.materials.append(bpy.data.materials.new('body'))
# entrejambe : la partie qui dépasse sous le short est retirée, puis la surface est refermée
bmc = bmesh.new(); bmc.from_mesh(me); bmc.verts.ensure_lookup_table()
hz_, y0_ = CUT; nb0 = len(V) - len(parts[-1][0])
gone = [v for v in bmc.verts if v.index >= nb0 and abs(v.co.x) < 0.042 and hz_ - 0.3 < v.co.z < hz_ - 0.005 and v.co.y < y0_ + 0.045]
print('CROTCH removed', len(gone))
bmesh.ops.delete(bmc, geom=gone, context='VERTS')
bmesh.ops.holes_fill(bmc, edges=[e for e in bmc.edges if e.is_boundary and abs((e.verts[0].co.x + e.verts[1].co.x) / 2) < 0.06 and hz_ - 0.35 < e.verts[0].co.z < hz_ + 0.03], sides=0)
bmc.to_mesh(me); bmc.free(); me.update()
for p in me.polygons: p.use_smooth = True
if RATIO < 1:
    dm = ob.modifiers.new('dec', 'DECIMATE'); dm.ratio = RATIO
    bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
    me = ob.data; print('DECIMATED', len(me.vertices), [a.name for a in me.attributes if not a.name.startswith('.')])
print('MESH', len(me.vertices), 'verts', len(me.polygons), 'tris', 'masks', {ORDER[i]: int(MASK[:, i].sum()) for i in range(12)})
for o in muscles + bones + [skin]: bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath=out, export_format='GLB', export_apply=False, export_yup=True, export_skins=True, export_animations=False, export_materials='EXPORT', export_vertex_color='ACTIVE', export_attributes=True, export_morph=False, export_all_influences=False)
print('OK', out)
