"""Asas de Ouro: gera a malha, os morfos e o esqueleto dos atletas.

Entrada: malha base, alvos de morfo, cabelos e botas do MakeHuman (CC0).
Saída:   work/out/atletas_raw/*.bin + manifest.json (depois tools/lod.mjs compacta).
Uso:     python3 tools/build_atletas.py
"""
import sys, json, os
sys.path.insert(0, os.environ.get('MH_LIB', '/home/claude/work'))
from mh import *
import numpy as np
from collections import defaultdict

OUT = os.environ.get('OUT', '/home/claude/work/out/atletas_raw'); os.makedirs(OUT, exist_ok=True)
rng = np.random.RandomState(7)

# ---------------------------------------------------------------- referências
REF = {'m': macro('male', {'young': 1}, {'caucasian': .5, 'african': .5}, muscle=.35, prop=0),
       'f': macro('female', {'young': 1}, {'caucasian': .5, 'african': .5}, muscle=.35, weight=-.15, prop=0) + target('breast/female-young-averagemuscle-averageweight-mincup-averagefirmness')}

# ---------------------------------------------------------------- ilhas de UV
bfi = [i for i, g in enumerate(BG) if g == 'body']
par = list(range(len(BT)))
def fd(a):
    while par[a] != a: par[a] = par[par[a]]; a = par[a]
    return a
for i in bfi:
    r = fd(BFT[i][0])
    for t in BFT[i][1:]: par[fd(t)] = r
isl = defaultdict(list)
for i in bfi: isl[fd(BFT[i][0])].append(i)
isl = sorted(isl.values(), key=lambda x: -len(x))
TORSO, HEAD = isl[0], isl[1]
HANDS = [f for f in isl if len(f) == 1598]; HANDS = HANDS[0] + HANDS[1]
FEET = [f for f in isl if len(f) == 1072]; FEET = FEET[0] + FEET[1]

# ---------------------------------------------------------------- esqueleto
BONES = [  # nome, pai, junta
 ('quadril', None, 'pelvis'), ('lombar', 'quadril', 'spine-4'), ('torax', 'lombar', 'spine-3'), ('peito', 'torax', 'spine-2'),
 ('pescoco', 'peito', 'neck'), ('cabeca', 'pescoco', 'head'),
 ('cabelo1', 'cabeca', '@cab1'), ('cabelo2', 'cabelo1', '@cab2')]
for s, S in (('l', 'E'), ('r', 'D')):   # l do MakeHuman = esquerda do atleta (+x)
    BONES += [('clav' + S, 'peito', s + '-clavicle'), ('braco' + S, 'clav' + S, s + '-shoulder'), ('antebraco' + S, 'braco' + S, s + '-elbow'),
      ('mao' + S, 'antebraco' + S, s + '-hand'), ('dedosA' + S, 'mao' + S, '@fa' + s), ('dedosB' + S, 'dedosA' + S, '@fb' + s), ('polegar' + S, 'mao' + S, s + '-finger-1-2'),
      ('coxa' + S, 'quadril', s + '-upper-leg'), ('canela' + S, 'coxa' + S, s + '-knee'), ('pe' + S, 'canela' + S, s + '-ankle')]
BI = {b[0]: i for i, b in enumerate(BONES)}
def jverts(n):
    """conjunto de vértices cuja média dá a junta (linear nos morfos)"""
    if n == '@cab1': return None
    if n.startswith('@fa'): s = n[3]; return JG[f'{s}-finger-2-1'] + JG[f'{s}-finger-3-1'] + JG[f'{s}-finger-4-1'] + JG[f'{s}-finger-5-1']
    if n.startswith('@fb'): s = n[3]; return JG[f'{s}-finger-2-2'] + JG[f'{s}-finger-3-2'] + JG[f'{s}-finger-4-2'] + JG[f'{s}-finger-5-2']
    return JG[n]
NECKBACK = [i for i in {v for f in HEAD for v in BF[f]} if abs(REF['m'][i, 0]) < .12 and REF['m'][i, 2] < .1 and 7.3 < REF['m'][i, 1] < 8.0]
def jointmat(P):
    o = []
    for b in BONES:
        if b[2] == '@cab1': o.append(P[NECKBACK].mean(0))
        elif b[2] == '@cab2': o.append(P[NECKBACK].mean(0) + np.array([0, -1.1, -.25]))
        else: o.append(P[jverts(b[2])].mean(0))
    return np.array(o)

MAP = {'root': 'quadril', 'pelvis.L': 'quadril', 'pelvis.R': 'quadril', 'spine05': 'lombar', 'spine04': 'lombar', 'spine03': 'torax', 'spine02': 'peito', 'spine01': 'peito',
       'breast.L': 'peito', 'breast.R': 'peito', 'neck01': 'pescoco', 'neck02': 'pescoco', 'neck03': 'pescoco'}
for s, S in (('L', 'E'), ('R', 'D')):
    MAP.update({f'clavicle.{s}': 'clav' + S, f'shoulder01.{s}': 'clav' + S, f'upperarm01.{s}': 'braco' + S, f'upperarm02.{s}': 'braco' + S, f'lowerarm01.{s}': 'antebraco' + S,
      f'lowerarm02.{s}': 'antebraco' + S, f'wrist.{s}': 'mao' + S, f'upperleg01.{s}': 'coxa' + S, f'upperleg02.{s}': 'coxa' + S, f'lowerleg01.{s}': 'canela' + S, f'lowerleg02.{s}': 'canela' + S, f'foot.{s}': 'pe' + S})
    for k in '1234': MAP[f'metacarpal{k}.{s}'] = 'mao' + S
    MAP[f'finger1-1.{s}'] = 'mao' + S; MAP[f'finger1-2.{s}'] = 'polegar' + S; MAP[f'finger1-3.{s}'] = 'polegar' + S
    for k in '2345':
        MAP[f'finger{k}-1.{s}'] = 'dedosA' + S; MAP[f'finger{k}-2.{s}'] = 'dedosB' + S; MAP[f'finger{k}-3.{s}'] = 'dedosB' + S
    for t in '12345':
        for k in '123': MAP[f'toe{t}-{k}.{s}'] = 'pe' + S
W = np.zeros((NV, len(BONES)))
RW = json.load(open(R + 'rigs/default_weights.mhw'))['weights']
for b, l in RW.items():
    t = BI[MAP.get(b, 'cabeca')]
    for v, w in l: W[int(v), t] += w
# antebraço: metade distal acompanha um pouco a mão (torção)
nz = W.sum(1); W[nz > 0] /= nz[nz > 0, None]
def hinge(P):  # helpers sem peso: copia do corpo mais próximo
    from scipy.spatial import cKDTree
    t = cKDTree(P[:13380]); z = np.where(W.sum(1) == 0)[0]
    _, k = t.query(P[z]); W[z] = W[k]
hinge(REF['m'])

# ---------------------------------------------------------------- morfos
AGES = ('child', 'young', 'old'); G2 = {'m': 'male', 'f': 'female'}
morphs = []   # (nome, delta NVx3)
def dif(n, a, b): morphs.append((n, a - b))
for g in 'mf':
    for a in AGES:
        base = macro(G2[g], {a: 1}, {}, prop=0)
        if g == 'f' and a != 'child': base = base + target(f'breast/female-{a}-averagemuscle-averageweight-mincup-averagefirmness')
        morphs.append((f'{g}.{a}', base - BV))
        for r in ('african', 'asian', 'caucasian'): morphs.append((f'{g}.{a}.{r}', target(f'macrodetails/{r}-{G2[g]}-{a}')))
        if a == 'old': continue
        for nm, kw in (('gordo', dict(weight=1)), ('magro', dict(weight=-1)), ('alto', dict(height=1)), ('baixo', dict(height=-1))) + ((('forte', dict(muscle=1)), ('fraco', dict(muscle=-1))) if a == 'young' else ()):
            dif(f'{g}.{a}.{nm}', macro(G2[g], {a: 1}, {}, prop=0, **kw), macro(G2[g], {a: 1}, {}, prop=0))
def bi(n, dec, inc, sides=False):
    def t(x):
        if sides: return target(x.replace('/', '/l-', 1)) + target(x.replace('/', '/r-', 1))
        return target(x)
    if dec: morphs.append((n + '-', t(dec)))
    if inc: morphs.append((n + '+', t(inc)))
for n, p, a, b, s in [
  ('cab.larg', 'head/head-scale-horiz', '-decr', '-incr', 0), ('cab.alt', 'head/head-scale-vert', '-decr', '-incr', 0), ('cab.gordura', 'head/head-fat', '-decr', '-incr', 0),
  ('nariz.larg', 'nose/nose-scale-horiz', '-decr', '-incr', 0), ('nariz.comp', 'nose/nose-scale-vert', '-decr', '-incr', 0), ('nariz.prof', 'nose/nose-scale-depth', '-decr', '-incr', 0),
  ('nariz.curva', 'nose/nose-curve', '-concave', '-convex', 0), ('nariz.ponta', 'nose/nose-point', '-down', '-up', 0), ('nariz.narina', 'nose/nose-nostrils-width', '-decr', '-incr', 0), ('nariz.pontalarg', 'nose/nose-point-width', '-decr', '-incr', 0),
  ('boca.larg', 'mouth/mouth-scale-horiz', '-decr', '-incr', 0), ('boca.sup', 'mouth/mouth-upperlip-volume', '-decr', '-incr', 0), ('boca.inf', 'mouth/mouth-lowerlip-volume', '-decr', '-incr', 0), ('boca.alt', 'mouth/mouth-trans', '-down', '-up', 0), ('boca.canto', 'mouth/mouth-angles', '-down', '-up', 0),
  ('queixo.larg', 'chin/chin-width', '-decr', '-incr', 0), ('queixo.alt', 'chin/chin-height', '-decr', '-incr', 0), ('queixo.prom', 'chin/chin-prominent', '-decr', '-incr', 0), ('queixo.osso', 'chin/chin-bones', '-decr', '-incr', 0), ('queixo.mand', 'chin/chin-jaw-drop', '-decr', '-incr', 0),
  ('macas', 'cheek/cheek-bones', '-decr', '-incr', 1), ('bochecha', 'cheek/cheek-volume', '-decr', '-incr', 1),
  ('olho.tam', 'eyes/eye-scale', '-decr', '-incr', 1), ('olho.dist', 'eyes/eye-trans', '-in', '-out', 1), ('olho.canto', 'eyes/eye-corner2', '-down', '-up', 1), ('olho.abre', 'eyes/eye-height2', '-decr', '-incr', 1), ('olho.bolsa', 'eyes/eye-bag', '-decr', '-incr', 1),
  ('testa.alt', 'forehead/forehead-scale-vert', '-decr', '-incr', 0), ('testa.prof', 'forehead/forehead-trans', '-backward', '-forward', 0), ('sobr.alt', 'eyebrows/eyebrows-trans', '-down', '-up', 0), ('sobr.ang', 'eyebrows/eyebrows-angle', '-down', '-up', 0),
  ('orelha', 'ears/ear-scale', '-decr', '-incr', 1), ('orelha.aba', 'ears/ear-wing', '-decr', '-incr', 1), ('pescoco', 'neck/neck-scale-horiz', '-decr', '-incr', 0), ('ombros', 'torso/torso-scale-horiz', '-decr', '-incr', 0)]:
    bi(n, p + a, p + b, s)
for n in ('oval', 'round', 'square', 'rectangular', 'triangular', 'invertedtriangular', 'diamond'): morphs.append(('forma.' + n, target('head/head-' + n)))
# expressões (média das três etnias)
def ex(*ns):
    d = 0
    for n in ns: d = d + sum(target(f'expression/units/{r}/{n}') for r in ('african', 'asian', 'caucasian')) / 3
    return d
EXPR = {'piscar': ex('eye-left-closure', 'eye-right-closure'), 'sorriso': ex('mouth-corner-puller') + .35 * ex('eye-left-slit', 'eye-right-slit'),
        'esforco': ex('eyebrows-left-down', 'eyebrows-right-down') + .6 * ex('mouth-compression') + .4 * ex('eye-left-slit', 'eye-right-slit'),
        'espanto': ex('eyebrows-left-up', 'eyebrows-right-up') + .5 * ex('eye-left-opened-up', 'eye-right-opened-up')}
for k, v in EXPR.items(): morphs.append(('ex.' + k, v))
print('morfos', len(morphs))

# ---------------------------------------------------------------- utilidades de malha
def adj_of(faces):
    A = defaultdict(set)
    for f in faces:
        n = len(f)
        for k in range(n): A[f[k]].add(f[(k + 1) % n]); A[f[(k + 1) % n]].add(f[k])
    return A
def noise3(p, seed=0, f=1.):
    """ruído de valor suave"""
    p = np.asarray(p) * f + seed * 17.13
    i = np.floor(p).astype(int); t = p - i; t = t * t * (3 - 2 * t)
    def h(a):
        n = (a[..., 0] * 374761393 + a[..., 1] * 668265263 + a[..., 2] * 2147483647 + seed * 1274126177) & 0xffffffff
        n = ((n ^ (n >> 13)) * 1274126177) & 0xffffffff
        return ((n ^ (n >> 16)) & 0xffff) / 65535.
    r = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                w = (t[..., 0] if dx else 1 - t[..., 0]) * (t[..., 1] if dy else 1 - t[..., 1]) * (t[..., 2] if dz else 1 - t[..., 2])
                r = r + w * h(i + np.array([dx, dy, dz]))
    return r * 2 - 1
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bump = lambda c, w, x: np.exp(-((x - c) / w) ** 2)

def limb(P, J, a, b, c, V):
    """coordenadas (t, ângulo, raio) ao longo de a->b->c. ângulo 0 = para fora/frente"""
    A, B, C = J[BI[a]], J[BI[b]], J[BI[c]]
    p = P[V]
    def seg(p, A, B):
        d = B - A; L = np.linalg.norm(d); d = d / L; return ((p - A) @ d) / L, d
    t1, d1 = seg(p, A, B); t2, d2 = seg(p, B, C)
    n = (d2 - d1); mid = (p - B) @ n   # bissetriz separa as metades
    use2 = (p - B) @ (d1 + d2) > 0
    t = np.where(use2, 1 + np.clip(t2, 0, 2), np.clip(t1, -.5, 1))
    o = np.where(use2[:, None], B + np.clip(t2, 0, 2)[:, None] * (C - B), A + np.clip(t1, -.5, 1)[:, None] * (B - A))
    r = p - o; d = np.where(use2[:, None], d2, d1)
    side = 1 if A[0] > 0 else -1
    e1 = np.cross(d, [0, 0, 1.]) ; e1 /= np.linalg.norm(e1, axis=1, keepdims=True); e1 *= np.sign((e1 * [side, 0, 0]).sum(1))[:, None] + 1e-9
    e2 = np.array([0, 0, 1.]) - d * d[:, 2:3]; e2 /= np.linalg.norm(e2, axis=1, keepdims=True)
    return t, np.arctan2((r * e2).sum(1), (r * e1).sum(1)), np.linalg.norm(r, axis=1)

torsoV = np.array(sorted({v for f in TORSO for v in BF[f]}))
armW = {S: sum(W[:, BI[b + S]] for b in ('braco', 'antebraco', 'mao')) for S in 'ED'}
legW = {S: sum(W[:, BI[b + S]] for b in ('coxa', 'canela', 'pe')) for S in 'ED'}

parts = {}   # nome -> dict(mat, nv, bind (idx,w,off[m],off[f]), faces, uv corners, lodkeep)
def region_of(fv):
    a = max(armW['E'][fv].mean(), armW['D'][fv].mean()); l = max(legW['E'][fv].mean(), legW['D'][fv].mean())
    x = 'E' if BV[fv, 0].mean() > 0 else 'D'
    if a > .5: return 'braco' + x
    if l > .5: return 'perna' + x
    return 'tronco'

# retângulos do atlas do uniforme (u0,v0,u1,v1; v para baixo)
RECT = {'frente': (.005, .005, .355, .415), 'costas': (.365, .005, .715, .415), 'bracoE': (.725, .005, .855, .415), 'bracoD': (.865, .005, .995, .415),
        'pernaE': (.005, .425, .245, .895), 'pernaD': (.255, .425, .495, .895), 'bota': (.505, .425, .745, .805), 'luva': (.755, .425, .995, .615),
        'ombreira': (.755, .625, .87, .755), 'joelheira': (.88, .625, .995, .755), 'placa': (.755, .765, .87, .895), 'bracal': (.88, .765, .995, .895),
        'cinto': (.005, .905, .495, .945), 'gola': (.505, .905, .995, .945), 'metal': (.005, .955, .12, .995), 'vidro': (.13, .955, .245, .995), 'couro': (.255, .955, .37, .995), 'touca': (.505, .815, .745, .895), 'sola': (.38, .955, .495, .995)}
def rect(n, u, v):
    a = RECT[n]; return np.stack([a[0] + np.asarray(u) * (a[2] - a[0]), a[1] + np.asarray(v) * (a[3] - a[1])], -1)

J0 = jointmat(REF['m'])
YN, YC = J0[BI['pescoco']][1] - .1, J0[BI['coxaE']][1] - .75   # topo/baixo do tronco no atlas
def uv_face(P, J, fv, reg):
    """uv por canto de face para o traje base"""
    p = P[fv]
    if reg == 'tronco':
        front = (p[:, 2].mean() - np.interp(p[:, 1].mean(), [1, 3, 5, 6.5], [.15, .15, .2, .15])) > 0
        X = np.interp(p[:, 1], [.4, 1.5, 2.6, 4, 5.2, 6, 6.6], [1.75, 1.75, 1.45, 1.75, 2.0, 1.75, .8])
        s = np.clip(np.abs(p[:, 0]) / X, 0, 1.15); L = s * .75 + .25 * (2 / np.pi) * np.arcsin(np.clip(s, 0, 1))
        u = .5 + .5 * np.sign(p[:, 0]) * L * .97 * (1 if front else -1)
        v = (YN - p[:, 1]) / (YN - YC)
        return rect('frente' if front else 'costas', np.clip(u, .0, 1.), np.clip(v, 0, 1))
    S = reg[-1]
    if reg.startswith('braco'): t, an, r = limb(P, J, 'braco' + S, 'antebraco' + S, 'mao' + S, fv); v = (t + .15) / 2.15
    else: t, an, r = limb(P, J, 'coxa' + S, 'canela' + S, 'pe' + S, fv); v = (t + .1) / 2.1
    # emenda no lado de dentro (ângulo = ±pi)
    m = np.angle(np.exp(1j * an).mean()); a2 = m + np.angle(np.exp(1j * (an - m)))
    u = .5 + a2 / (2 * np.pi) * .94
    if S == 'D': u = 1 - u
    return rect(reg, np.clip(u, 0, 1), np.clip(v, 0, 1))

# ---------------------------------------------------------------- escultura
def boundary_loops(faces):
    cnt = defaultdict(int); dirE = {}
    for f in faces:
        for k in range(len(f)):
            a, b = f[k], f[(k + 1) % len(f)]; cnt[(min(a, b), max(a, b))] += 1; dirE[(min(a, b), max(a, b))] = (a, b)
    nx = {}
    for e, c in cnt.items():
        if c == 1: a, b = dirE[e]; nx.setdefault(a, []).append(b)
    loops = []; seen = set()
    for s in list(nx):
        if s in seen: continue
        l = [s]; seen.add(s); c = nx[s][0]
        while c != s and c in nx and c not in seen: l.append(c); seen.add(c); c = nx[c][0]
        loops.append((l, c == s))
    return loops

def suit(P, sex):
    """traje base: preenche concavidades, dá folga e dobras. devolve posições (NVx3)"""
    J = jointmat(P); F = [BF[i] for i in TORSO]; A = adj_of(F); Q = P.copy()
    bv = set(v for l, _ in boundary_loops(F) for v in l)
    ids = [v for v in torsoV if v not in bv]
    nb = [np.array(list(A[v])) for v in ids]
    FF = np.array([BF[i] for i in TORSO])
    pelv = bump(1.2, 1.3, P[:, 1]) * (np.abs(P[:, 0]) < 2.2); chest = bump(4.6, 1.0, P[:, 1]) * (np.abs(P[:, 0]) < 1.9) * (P[:, 2] > 0)
    for it in range(60):
        N = normals(Q, FF); M = np.array([Q[n].mean(0) for n in nb]); d = M - Q[ids]; o = (d * N[ids]).sum(1)
        k = np.where(o > 0, .75, .16 + .5 * pelv[ids] + (.55 * chest[ids] if sex == 'f' else .1 * chest[ids]))
        if it > 25: k = k * .5
        Q[ids] += d * k[:, None]
    N = normals(Q, FF)
    th = np.full(NV, .12); y = P[:, 1]
    waist = 2.25
    th += .20 * bump(waist + .62, .5, y) * (np.abs(P[:, 0]) < 1.9)       # blusão sobre o cinto
    th -= .05 * bump(waist, .16, y) * (np.abs(P[:, 0]) < 1.9)
    fold = np.zeros(NV)
    for S in 'ED':
        w = armW[S]; t, an, r = limb(P, J, 'braco' + S, 'antebraco' + S, 'mao' + S, np.arange(NV))
        th += w * (.05 + .10 * bump(.45, .5, t) + .06 * bump(1.25, .3, t) - .13 * sm(1.65, 2.0, t))
        ph = noise3(np.stack([np.cos(an) * 1.2, np.sin(an) * 1.2, t * 9 + an * .9], -1), 3) + .5 * noise3(np.stack([np.cos(an) * 2.1, np.sin(an) * 2.1, t * 16 - an], -1), 5)
        fold += w * ph * (.03 + .06 * bump(1.0, .22, t) + .035 * bump(.1, .3, t))
        w = legW[S]; t, an, r = limb(P, J, 'coxa' + S, 'canela' + S, 'pe' + S, np.arange(NV))
        th += w * (.06 + .17 * bump(.42, .38, t) * (.6 + .4 * np.cos(an)) + .03 * bump(1.0, .2, t) - .12 * sm(1.15, 1.45, t))
        ph = noise3(np.stack([np.cos(an) * 1.1, np.sin(an) * 1.1, t * 8 + an * .7], -1), 11) + .5 * noise3(np.stack([np.cos(an) * 2, np.sin(an) * 2, t * 15 - an], -1), 13)
        fold += w * ph * (.035 + .06 * bump(.95, .22, t) + .05 * bump(.05, .3, t)) * (1 - sm(1.2, 1.4, t))
    tw = np.clip(1 - armW['E'] - armW['D'] - legW['E'] - legW['D'], 0, 1)
    ph = noise3(np.stack([P[:, 0] * .9, y * 2.6 + np.abs(P[:, 0]) * 1.1, P[:, 2] * .9], -1), 21) + .5 * noise3(np.stack([P[:, 0] * 1.7, y * 4.7 - P[:, 0], P[:, 2] * 1.7], -1), 23)
    fold += tw * ph * (.03 + .07 * bump(waist + .5, .6, y) + .03 * bump(1.2, .6, y))
    Q[torsoV] += N[torsoV] * np.maximum(th + fold, .02)[torsoV, None]
    return Q

def shell(name, mat, faces, off, uvf, rim=.09, smooth=0, bsm=8, src='suit', lod=1):
    """peça extraída da malha: faces (lista de quads em índices da base), deslocamento por vértice, borda chanfrada"""
    vs = sorted({v for f in faces for v in f}); ix = {v: i for i, v in enumerate(vs)}
    F = [[ix[v] for v in f] for f in faces]; loops = [l for l, c in boundary_loops(F) if len(l) > 3]
    A = adj_of(F); pos = {}
    allf = np.array(F)
    n0 = len(vs); extra = [v for l in loops for v in l]; rimix = {v: n0 + i for i, v in enumerate(extra)}
    for sex in 'mf':
        S0 = SUIT[sex] if src == 'suit' else REF[sex]; Q = S0[vs].copy(); full = normals(S0, np.array([BF[i] for i in (TORSO if src == 'suit' else src)]))[vs]
        for _ in range(smooth): Q = Q * .5 + .5 * np.array([Q[list(A[i])].mean(0) for i in range(n0)])
        for _ in range(bsm):
            for l in loops:
                q = Q[l]; Q[l] = q * .5 + .25 * (np.roll(q, 1, 0) + np.roll(q, -1, 0))
        N = normals(Q, allf) if smooth else full
        N = N * .5 + full * .5; N /= np.linalg.norm(N, axis=1, keepdims=True)
        o = off(REF[sex][vs], jointmat(REF[sex]), np.array(vs)) if callable(off) else np.full(n0, off)
        T = Q + N * o[:, None]
        Rm = Q[extra] - N[extra] * .01 if extra else np.zeros((0, 3))
        # chanfro: a borda recua um pouco para dentro
        pos[sex] = np.vstack([T, Rm]) - REF[sex][vs + [vs[e] for e in extra]]
    uv = [uvf(np.array(f)) for f in faces]; FF = list(F); UV = list(uv)
    cuv = {}
    for f, u in zip(F, uv):
        for v, c in zip(f, u): cuv.setdefault(v, c)
    for l in loops:
        for k in range(len(l)):
            a, b = l[k], l[(k + 1) % len(l)]
            if b not in A[a]: continue
            FF.append([b, a, rimix[a], rimix[b]]); UV.append(np.array([cuv[b], cuv[a], cuv[a], cuv[b]]))
    src_ids = np.array(vs + [vs[e] for e in extra])
    parts[name] = dict(mat=mat, idx=np.stack([src_ids] * 3, 1), w=np.tile([1., 0, 0], (len(src_ids), 1)), off=pos, faces=FF, uv=UV, lod=lod)

SUIT = {s: suit(REF[s], s) for s in 'mf'}
JM = jointmat(REF['m']); RM = REF['m']
FT_ = [BF[i] for i in TORSO]
regs = [region_of(np.array(f)) for f in FT_]
hidden = lambda f: False
# traje base sem o que fica dentro da bota/luva
def limbt(f, reg):
    S = reg[-1]; f = np.array(f)
    if reg.startswith('braco'): return limb(RM, JM, 'braco' + S, 'antebraco' + S, 'mao' + S, f)
    return limb(RM, JM, 'coxa' + S, 'canela' + S, 'pe' + S, f)
keep = [k for k, f in enumerate(FT_) if not (regs[k] == 'tronco' and RM[f].mean(0)[1] > 6.85) and not (regs[k].startswith('perna') and limbt(f, regs[k])[0].min() > 1.36)]
vs = sorted({v for k in keep for v in FT_[k]}); ix = {v: i for i, v in enumerate(vs)}
# no tronco cada vértice segue três vizinhos afastados: o tecido não copia detalhes do corpo
AT = adj_of(FT_); tri3 = []
for v in vs:
    q = RM[v]
    if max(armW['E'][v], armW['D'][v]) > .3 or q[1] > 6.1: tri3.append([v] * 3); continue
    ring = {v}
    for _ in range(3): ring |= {b for a in ring for b in AT[a]}
    ring = np.array([r for r in ring if (abs(RM[r, 0]) < .02 or RM[r, 0] * (q[0] or 1) > 0) or abs(q[0]) < .5]); D = RM[ring] - q
    e = normals(RM, np.array(FT_))[v] if False else None
    far = ring[np.argsort(-np.linalg.norm(D, axis=1))][:max(6, len(ring) // 2)]
    a = far[0]; b = max(far, key=lambda r: np.linalg.norm(RM[r] - RM[a])); c = max(far, key=lambda r: min(np.linalg.norm(RM[r] - RM[a]), np.linalg.norm(RM[r] - RM[b]))); tri3.append([a, b, c])
tri3 = np.array(tri3); w3t = np.full((len(vs), 3), 1 / 3.)
parts['traje'] = dict(mat='kit', idx=tri3, w=w3t, off={s: SUIT[s][vs] - REF[s][tri3].mean(1) for s in 'mf'},
    faces=[[ix[v] for v in FT_[k]] for k in keep], uv=[uv_face(RM, JM, np.array(FT_[k]), regs[k]) for k in keep], lod=1, sw=W[vs])

def sel(fn):  # faces do tronco/membros por função (centro, t, ang, reg)
    o = []
    for f, r in zip(FT_, regs):
        f = np.array(f); c = RM[f].mean(0)
        if r == 'tronco': t = an = None
        else:
            t, an, _ = limbt(f, r); an = np.angle(np.exp(1j * an).mean()); t = t.mean()
        if fn(c, t, an, r): o.append(list(map(int, f)))
    return o
def boxuv(rn, axu, axv, lo, hi):
    def f(fv):
        p = RM[fv]; return rect(rn, np.clip((p[:, axu] * (np.sign(p[:, axu].mean()) if axu == 0 and rn not in ('placa',) else 1) - lo[0]) / (hi[0] - lo[0]), 0, 1), np.clip(1 - (p[:, axv] - lo[1]) / (hi[1] - lo[1]), 0, 1))
    return f
def limbuv(rn, t0, t1, a0=-np.pi, a1=np.pi, kind=None):
    def f(fv):
        r = region_of(fv) if kind is None else kind + ('E' if RM[fv, 0].mean() > 0 else 'D')
        t, an, _ = limbt(fv, r); m = np.angle(np.exp(1j * an).mean()); an = m + np.angle(np.exp(1j * (an - m)))
        return rect(rn, np.clip((an - a0) / (a1 - a0), 0, 1), np.clip((t - t0) / (t1 - t0), 0, 1))
    return f
# ombreiras: três placas curvas sobre o deltoide, medidas na superfície do traje
def ombreira(S):
    from scipy.ndimage import gaussian_filter
    nt, na = 7, 13; V = {}; F = []; UV = []; mg = {}
    for sex in 'mf':
        J = jointmat(REF[sex]); vv = torsoV[armW[S][torsoV] > .25]; Q = SUIT[sex]; A, B = J[BI['braco' + S]], J[BI['antebraco' + S]]; d = B - A; L = np.linalg.norm(d); d = d / L
        sg = 1 if S == 'E' else -1; e1 = np.cross(d, [0, 0, 1.]); e1 /= np.linalg.norm(e1); e1 *= np.sign(e1[1]) ; e2 = np.cross(e1, d); e2 *= np.sign(e2[2])
        r = Q[vv] - A; t = r @ d / L; an = np.arctan2(r @ e2, r @ e1); rad = np.linalg.norm(r - (r @ d)[:, None] * d, axis=1); out = []
        for k, (t0, t1, am, up) in enumerate([(-.17, .16, 1.0, .17), (.07, .31, 1.08, .11), (.22, .46, 1.02, .06)]):
            R0 = np.zeros((nt, na)); tt = np.linspace(t0, t1, nt); aa = np.linspace(-am, am, na)
            for i in range(nt):
                for j in range(na):
                    w = np.exp(-((t - tt[i]) / .07) ** 2 - ((an - aa[j]) / .28) ** 2); R0[i, j] = (w * rad).sum() / max(w.sum(), 1e-6)
            R0 = gaussian_filter(R0, .8) + up; P = np.zeros((nt, na, 3))
            for i in range(nt):
                u = i / (nt - 1); shr = 1 - .30 * (2 * u - 1) ** 4 - (.12 if i in (0, nt - 1) else 0)
                for j in range(na):
                    w = j / (na - 1) * 2 - 1; a_ = aa[j] * shr; tj = tt[i] + (t1 - t0) * .28 * w * w * (.5 - u) * .9; edge = max(abs(w) ** 6, (abs(2 * u - 1)) ** 6); rr = R0[i, j] - (up + .02) * edge * .9 + .05 * (1 - w * w) * u
                    P[i, j] = A + d * tj * L + (e1 * np.cos(a_) + e2 * np.sin(a_)) * rr
            out.append(P.reshape(-1, 3))
        V[sex] = np.vstack(out)
    for k in range(3):
        o = k * nt * na
        for i in range(nt - 1):
            for j in range(na - 1):
                q = [o + i * na + j, o + i * na + j + 1, o + (i + 1) * na + j + 1, o + (i + 1) * na + j]; c = [(i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j)]
                p0 = V['m'][q]; n = np.cross(p0[2] - p0[0], p0[3] - p0[1])
                if n @ (p0.mean(0) - JM[BI['braco' + S]] - np.array([0, -.2, 0])) < 0: q = q[::-1]; c = c[::-1]
                F.append(q); UV.append(rect('ombreira', np.array([b / (na - 1) for _, b in c]), np.array([(k + (a_ / (nt - 1)) * .96 + .02) / 3 for a_, _ in c])))
    from scipy.spatial import cKDTree
    cand = torsoV[(armW[S][torsoV] > .3)]; tr = cKDTree(REF['m'][cand]); _, kk = tr.query(V['m'], 3); idx = cand[kk]; sw = W[idx].mean(1); sw = sw * .35; sw[:, BI['braco' + S]] += .40; sw[:, BI['clav' + S]] += .25
    parts['ombreira' + S] = dict(mat='kit', idx=idx, w=np.full((len(idx), 3), 1 / 3.), off={s_: V[s_] - REF[s_][idx].mean(1) for s_ in 'mf'}, faces=F, uv=UV, lod=1, sw=sw)
ombreira('E'); ombreira('D')
# joelheiras, caneleira e cotoveleiras
fs = sel(lambda c, t, an, r: r.startswith('perna') and .80 < t < 1.2 and abs(an - np.pi / 2) < 1.15)
shell('joelheira', 'kit', fs, lambda P, J, v: np.full(len(v), .15), limbuv('joelheira', .8, 1.2, np.pi / 2 - 1.2, np.pi / 2 + 1.2), smooth=6, bsm=26)
fs = sel(lambda c, t, an, r: r.startswith('braco') and .82 < t < 1.2 and abs(np.angle(np.exp(1j * (an + np.pi / 2 - .5)))) < 1.25)
if fs: shell('cotoveleira', 'kit', fs, .13, limbuv('joelheira', .8, 1.2, -2.5, .2), smooth=6, bsm=26)
fs = sel(lambda c, t, an, r: r.startswith('braco') and 1.36 < t < 1.93)
shell('bracal', 'kit', fs, .085, limbuv('bracal', 1.36, 1.93), smooth=2, bsm=2)
# protetor de costas (placas) e peitoral
fs = sel(lambda c, t, an, r: r == 'tronco' and c[2] < 0 and abs(c[0]) < .62 + .10 * (c[1] - 3) and 2.75 < c[1] < 6.05)
shell('dorsal', 'kit', fs, lambda P, J, v: .13 + .05 * np.abs(np.sin((P[:, 1] - 2.75) * np.pi / .55)), boxuv('placa', 0, 1, (-1, 2.75), (1, 6.1)), smooth=7, bsm=34)
# cinto
fs = sel(lambda c, t, an, r: r == 'tronco' and 2.03 < c[1] < 2.44)
def beltuv(fv):
    p = RM[fv]; a = np.arctan2(p[:, 0], p[:, 2] - .1); m = np.angle(np.exp(1j * a).mean()); a = m + np.angle(np.exp(1j * (a - m)))
    return rect('cinto', np.clip(.5 + a / (2 * np.pi) * .96, 0, 1), np.clip((2.46 - p[:, 1]) / .45, 0, 1))
shell('cinto', 'kit', fs, .10, beltuv, smooth=8, bsm=8)
# gola alta: anel do pescoço (faces da ilha da cabeça, parte baixa)
NK = JM[BI['pescoco']]
HF = [BF[i] for i in HEAD]
fs = [f for f in HF if RM[f].mean(0)[1] < 7.36 + .32 * max(0, -RM[f].mean(0)[2] + .3) - .28 * max(0, RM[f].mean(0)[2] - .3) and RM[f].mean(0)[1] > 6.4]
fs += sel(lambda c, t, an, r: r == 'tronco' and c[1] > 6.33)
def golauv(fv):
    p = RM[fv]; a = np.arctan2(p[:, 0], p[:, 2] - .3); m = np.angle(np.exp(1j * a).mean()); a = m + np.angle(np.exp(1j * (a - m)))
    return rect('gola', np.clip(.5 + a / (2 * np.pi) * .96, 0, 1), np.clip((7.5 - p[:, 1]) / 1.1, 0, 1))
SAVE = TORSO; TORSO2 = TORSO + HEAD
for s in 'mf':   # superfície contínua tronco+pescoço para a gola
    hv = sorted({v for f in HF for v in f} - set(torsoV)); SUIT[s][hv] = REF[s][hv]
TORSO = TORSO2
shell('gola', 'kit', fs, .085, golauv, smooth=8, bsm=45)
TORSO = SAVE
# luvas sem dedos
HNF = [BF[i] for i in HANDS]; TH = {}
fing = sum(W[:, BI[b + S]] for b in ('dedosB', 'polegar') for S in 'ED')
fin1 = sum(W[:, BI['dedosA' + S]] for S in 'ED')
tipd = {}
def fingt(v):  # distância normalizada ao longo da 1ª falange
    S = 'E' if RM[v, 0] > 0 else 'D'; a = JM[BI['dedosA' + S]]; b = JM[BI['dedosB' + S]]; d = b - a
    return ((RM[v] - a) @ d) / (d @ d)
gl = [f for f in HNF if fing[f].mean() < .45 and (fin1[f].mean() < .5 or np.mean([fingt(v) for v in f]) < .5)]
def luvauv(fv):
    p = RM[fv]; S = 'E' if p[:, 0].mean() > 0 else 'D'; o = JM[BI['mao' + S]]; d = JM[BI['dedosA' + S]] - o; L = np.linalg.norm(d); d /= L
    n = normals_hand[fv].mean(0); side = np.cross(d, [0, 0, 1]); side /= np.linalg.norm(side)
    pal = np.cross(d, side)
    v = ((p - o) @ d) / L; u = ((p - o) @ pal) / 1.3 + .5
    dorso = (n @ side) * (1 if S == 'E' else -1) > 0
    return rect('luva', np.clip(u * .48 + (.0 if dorso else .5), 0, 1), np.clip((v + .25) / 1.8, 0, 1))
normals_hand = normals(RM, np.array(HNF))
shell('luva', 'kit', gl, .028, luvauv, src=HANDS, smooth=0, bsm=3, rim=.03)
# touca de aviador
top = [f for f in HF if (lambda c: c[1] > 8.52 + .55 * sm(.4, 1.5, c[2]) - 1.05 * sm(.75, -.1, c[2]) and not (abs(c[0]) > .7 and c[1] < 8.55 and c[2] > .75))(RM[f].mean(0))]
def toucauv(fv):
    p = RM[fv]; a = np.arctan2(p[:, 0], p[:, 2] - .4); m = np.angle(np.exp(1j * a).mean()); a = m + np.angle(np.exp(1j * (a - m)))
    return rect('touca', np.clip(.5 + a / (2 * np.pi), 0, 1), np.clip((9.5 - p[:, 1]) / 2.4, 0, 1))
shell('touca', 'gear', top, .11, toucauv, src=HEAD, smooth=9, bsm=16)

# botas: sapato CC0 + cano esculpido
clo = load_mhclo(A + 'clothes/shoes01/shoes01.mhclo'); sV, sT, sF, sFT, _ = load_obj(A + 'clothes/shoes01/shoes01.obj')
pos = {s: fit(REF[s], clo) for s in 'mf'}
cut = lambda c: c[1] < JM[BI['peE']][1] + .55
sk = [k for k, f in enumerate(sF) if cut(pos['m'][f].mean(0))]
o = clo[2]; i3 = o[:, :3].astype(int); w3 = o[:, 3:6]
def botauv(p, k):
    c = p.mean(0); sg = np.sign(c[0]); an = JM[BI['peE']]
    sole = c[1] < an[1] - .62
    if sole: return rect('sola', np.clip((p[:, 2] + .6) / 3, 0, 1), np.clip((p[:, 0] * sg - 1.4) / 1.2, 0, 1))
    return rect('bota', np.clip((p[:, 2] + .6) / 3.0, 0, 1), np.clip(1 - .38 * (p[:, 1] - (an[1] - .8)) / 1.4, 0, 1))
parts['sapato'] = dict(mat='kit', idx=i3, w=w3, off={s: pos[s] - (REF[s][i3] * w3[:, :, None]).sum(1) for s in 'mf'}, faces=[sF[k] for k in sk], uv=[botauv(pos['m'][sF[k]], k) for k in sk], lod=1)
fs = sel(lambda c, t, an, r: r.startswith('perna') and t > 1.27)
def bootoff(P, J, v):
    t = np.zeros(len(v))
    for S in 'ED':
        a, _, _ = limb(P, J, 'coxa' + S, 'canela' + S, 'pe' + S, np.arange(len(v))) if False else (None, None, None)
    y0, y1 = J[BI['peE']][1], J[BI['canelaE']][1]; k = (P[:, 1] - y0) / (y1 - y0)
    return .10 + .10 * sm(.5, .78, k) + .06 * bump(.70, .05, k) + .03 * bump(.12, .08, k) * np.sin(k * 60)
shell('cano', 'kit', fs, bootoff, limbuv('bota', 1.25, 2.6), smooth=5, bsm=3)

# ---------------------------------------------------------------- pele: cabeça e mãos
def raw(name, faces, tex, mat='pele', lod=0):
    vs = sorted({v for f in faces for v in BF[f]}); ix = {v: i for i, v in enumerate(vs)}
    parts[name] = dict(mat=mat, idx=np.stack([vs] * 3, 1), w=np.tile([1., 0, 0], (len(vs), 1)), off={s: np.zeros((len(vs), 3)) for s in 'mf'},
        faces=[[ix[v] for v in BF[f]] for f in faces], uv=[tex(BT[BFT[f]]) for f in faces], lod=lod)
# atlas da pele 1024: cabeça ocupa x 0..0.55, mãos no alto à direita, olhos embaixo à direita
HU, HVv = (.632, .998), (.145, .822)
headuv = lambda t: np.stack([(t[:, 0] - HU[0]) / (HU[1] - HU[0]) * .55, 1 - (t[:, 1] - HVv[0]) / (HVv[1] - HVv[0])], -1)
MU, MV = (.355, .77), (.005, .205)
handuv = lambda t: np.stack([.56 + (t[:, 0] - MU[0]) / (MU[1] - MU[0]) * .43, .22 * (1 - (t[:, 1] - MV[0]) / (MV[1] - MV[0]))], -1)
raw('cabeca', HEAD, headuv)
# a mão visível: tira a palma coberta (fica o contorno)
glset = {tuple(f) for f in gl}
hk = [i for i in HANDS if tuple(BF[i]) not in glset or fin1[BF[i]].mean() > .3]
raw('dedos', hk, handuv)
for nm, src in (('olhos', R + 'eyes/low-poly/low-poly'),):
    clo = load_mhclo(src + '.mhclo'); V, T, F, FT, _ = load_obj(src + '.obj'); o = clo[2]; i3 = o[:, :3].astype(int); w3 = o[:, 3:6]
    parts[nm] = dict(mat='pele', idx=i3, w=w3, off={s: fit(REF[s], clo) - (REF[s][i3] * w3[:, :, None]).sum(1) for s in 'mf'}, faces=F, uv=[np.stack([.56 + T[t][:, 0] * .43, 1 - T[t][:, 1] * .43], -1) for t in FT], lod=0)

# ---------------------------------------------------------------- cabelos, sobrancelhas, cílios
def clof(name, folder, f, mat, hair=False):
    clo = load_mhclo(f'{A}{folder}/{f}/{f}.mhclo'); V, T, F, FT, _ = load_obj(f'{A}{folder}/{f}/{clo[0]}'); o = clo[2]; i3 = o[:, :3].astype(int); w3 = o[:, 3:6]
    ps = {s: fit(REF[s], clo) for s in 'mf'}
    d = dict(mat=mat, idx=i3, w=w3, off={s: ps[s] - (REF[s][i3] * w3[:, :, None]).sum(1) for s in 'mf'}, faces=F, uv=[(lambda q: q.mean(0) + (q - q.mean(0)) * (.93 if f in ('afro01',) else 1))(np.stack([T[t][:, 0], 1 - T[t][:, 1]], -1)) for t in FT], lod=0)
    if hair:
        p = ps['m']; n = len(p); w = np.zeros((n, len(BONES))); w[:, BI['cabeca']] = 1
        y0 = JM[BI['cabelo1']][1]; b = sm(y0 + .45, y0 - .5, p[:, 1]) * sm(1.35, .55, p[:, 2]); c = sm(y0 - .6, y0 - 2.0, p[:, 1])
        w[:, BI['cabeca']] = 1 - b; w[:, BI['cabelo1']] = b * (1 - c); w[:, BI['cabelo2']] = b * c; d['sw'] = w
    parts[name] = d
for h in ('afro01', 'bob01', 'bob02', 'braid01', 'long01', 'ponytail01', 'short01', 'short02', 'short03', 'short04'): clof('cab_' + h, 'hair', h, 'cabelo', True)
for k in (1, 2, 4, 6, 8, 10): clof(f'sob_{k}', 'eyebrows', f'eyebrow{k:03d}', 'cabelo')
clof('cilios', 'eyelashes', 'eyelashes01', 'cabelo')

# ---------------------------------------------------------------- óculos de voo
def oculos():
    P = {s: REF[s] for s in 'mf'}; out = {}
    hv = np.array(sorted({v for f in HF for v in f}))
    from scipy.spatial import cKDTree
    for s in 'mf':
        p = P[s]; eL = p[14598:14670].mean(0); eR = p[14670:14742].mean(0); H = p[hv]
        V = []; F = []; UV = []; K = 18
        def ring(cx, tilt):
            base = len(V); c = np.array([cx, eL[1] + .02, 0]); near = H[(np.abs(H[:, 0] - cx) < .28) & (np.abs(H[:, 1] - c[1]) < .3)]; c[2] = near[:, 2].max() + .06
            nx = np.array([np.sin(tilt), 0, np.cos(tilt)]); ux = np.array([np.cos(tilt), 0, -np.sin(tilt)]); uy = np.array([0, 1., 0])
            prof = [(.335, -.40, 'couro'), (.325, .0, 'couro'), (.305, .09, 'metal'), (.25, .10, 'metal'), (.24, .045, 'metal'), (.0, .07, 'vidro')]
            for r, h, _ in prof:
                for k in range(K if r else 1):
                    a = 2 * np.pi * k / K; V.append(c + (ux * np.cos(a) * 1.02 + uy * np.sin(a) * .86) * r + nx * h)
            for q in range(len(prof) - 1):
                m = prof[q + 1][2]; R0 = RECT[m]; cu = lambda a, b: [R0[0] + a * (R0[2] - R0[0]), R0[1] + b * (R0[3] - R0[1])]
                for k in range(K):
                    a0, a1 = base + q * K + k, base + q * K + (k + 1) % K
                    if prof[q + 1][0]:
                        F.append([a0, a1, a1 + K, a0 + K]); UV.append([cu(k / K, q / 6 + .02), cu((k + 1) / K, q / 6 + .02), cu((k + 1) / K, q / 6 + .16), cu(k / K, q / 6 + .16)])
                    else:
                        z = base + (q + 1) * K; e = lambda kk: cu(.5 + .45 * np.cos(2 * np.pi * kk / K), .5 - .45 * np.sin(2 * np.pi * kk / K)); F.append([a0, a1, z, z]); UV.append([e(k), e(k + 1), cu(.5, .5), cu(.5, .5)])
        ring(eL[0] + .055, .24); ring(eR[0] - .055, -.24)
        # ponte e correia
        b = len(V); zc = V[0][2] + .3
        n = 40; y0 = eL[1] + .05; t = cKDTree(H)
        for k in range(n + 1):
            a = -np.pi * .5 + (k / n) * (2 * np.pi)   # volta completa
            d = np.array([np.sin(a), 0, np.cos(a)]); c0 = np.array([0, 0, .42])
            yy = y0 + .16 * (1 - np.cos(a)) / 2
            band = H[np.abs(H[:, 1] - yy) < .22]; rr = ((band - c0) @ d); perp = np.linalg.norm((band - c0) - rr[:, None] * d * 1, axis=1)
            r = rr[np.abs(np.cross(band - c0, d)[:, 1]) < .22].max() + .055
            for h, dr in ((.13, -.03), (.13, .035), (-.13, .035), (-.13, -.03)): V.append(c0 * [1, 0, 1] + d * (r + dr) + np.array([0, yy + h, 0]))
        R0 = RECT['couro']; cu = lambda a, bb: [R0[0] + a * (R0[2] - R0[0]), R0[1] + bb * (R0[3] - R0[1])]
        for k in range(n):
            for q in range(3): F.append([b + k * 4 + q, b + (k + 1) * 4 + q, b + (k + 1) * 4 + q + 1, b + k * 4 + q + 1]); UV.append([cu(.1, q / 3), cu(.2, q / 3), cu(.2, q / 3 + .3), cu(.1, q / 3 + .3)])
        out[s] = np.array(V)
    # amarra ao vértice da cabeça mais próximo (na referência masculina)
    t = cKDTree(REF['m'][hv]); _, k = t.query(out['m'], 3); idx = hv[k]; w = np.full((len(idx), 3), 1 / 3.)
    # rígido: usa um conjunto fixo pequeno (têmporas e testa) para não deformar
    parts['oculos'] = dict(mat='gear', idx=idx, w=w, off={s: out[s] - REF[s][idx].mean(1) for s in 'mf'}, faces=F, uv=[np.array(u) for u in UV], lod=1, rigid='cabeca')
oculos()

# ---------------------------------------------------------------- exportação
used = sorted({int(v) for p in parts.values() for v in p['idx'].ravel()} | {v for b in BONES if not b[2].startswith('@cab') for v in jverts(b[2])} | set(NECKBACK))
UX = {v: i for i, v in enumerate(used)}; used = np.array(used); print('vértices base', len(used))
man = dict(nBase=len(used), bones=[[b[0], BI[b[1]] if b[1] else -1] for b in BONES], morphs=[], parts={}, arrays={}, rect=RECT)
blob = bytearray()
def put(n, a, dtype):
    a = np.asarray(a).astype(dtype);
    while len(blob) % 4: blob.append(0)
    man['arrays'][n] = [len(blob), a.size, dtype]; blob.extend(a.tobytes())
Q = 1e-3 * 2   # 0,2 mm
put('base', np.round(BV[used] / Q), 'int16')
D = np.stack([m[1][used] for m in morphs]); print('faixa', np.abs(D).max())
put('morphs', np.round(D / Q), 'int16'); man['morphs'] = [m[0] for m in morphs]; man['q'] = Q * .1
# juntas: listas de vértices
jl = [[UX[v] for v in (NECKBACK if b[2].startswith('@cab') else jverts(b[2]))] for b in BONES]; man['joints'] = jl; man['jointOff'] = {str(BI['cabelo2']): [0, -.11, -.025]}
for n, p in parts.items():
    # vértices de render = (v, uv) únicos
    key = {}; rv = []; ruv = []; tri = []
    for f, u in zip(p['faces'], p['uv']):
        c = []
        for v, t in zip(f, u):
            k = (v, round(float(t[0]), 4), round(float(t[1]), 4))
            if k not in key: key[k] = len(rv); rv.append(v); ruv.append(k[1:])
            c.append(key[k])
        for a in ((c[0], c[1], c[2]), (c[0], c[2], c[3]) if len(c) > 3 else ()):
            if a and len({*a}) == 3: tri.append(a)
    rv = np.array(rv); wv, inv = np.unique(rv, return_inverse=True)
    sw = p.get('sw');
    if p.get('rigid'): sw = np.zeros((len(p['idx']), len(BONES))); sw[:, BI[p['rigid']]] = 1
    if sw is None: sw = (W[p['idx']] * p['w'][:, :, None]).sum(1)
    sw = np.maximum(sw, 0); top = np.argsort(-sw, 1)[:, :4]; ww = np.take_along_axis(sw, top, 1); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-9)
    q8 = np.round(ww * 255).astype(int); q8[:, 0] += 255 - q8.sum(1)
    put(n + '.idx', [[UX[int(v)] for v in r] for r in p['idx'][wv]], 'uint16'); put(n + '.w', np.round(p['w'][wv][:, :2] * 16384), 'int16')
    for s in 'mf': put(n + '.off' + s, np.round(p['off'][s][wv] / Q), 'int16')
    put(n + '.rv', inv, 'uint16'); put(n + '.uv', np.round(np.clip(np.array(ruv), -1, 2) * 16384), 'int16')
    put(n + '.si', top[wv], 'uint8'); put(n + '.sw', q8[wv], 'uint8'); put(n + '.tri', tri, 'uint16')
    man['parts'][n] = dict(mat=p['mat'], nw=len(wv), nr=len(rv), nt=len(tri))
open(OUT + '/raw.bin', 'wb').write(blob); json.dump(man, open(OUT + '/manifest.json', 'w'))
print('bytes', len(blob)); print({k: (v['nr'], v['nt']) for k, v in man['parts'].items()})
np.savez(OUT + '/refs.npz', m=REF['m'], f=REF['f'], Jm=JM)
