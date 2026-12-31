"""Asas de Ouro: assa normal, ORM e sombra do uniforme no atlas (100% procedural)."""
import json, os, sys
import numpy as np, cv2
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__)); TRAB = os.environ.get('TRAB', os.path.join(AQUI, '..', 'trabalho')) + '/'; OUT = os.environ.get('TEX', os.path.join(AQUI, '..', 'assets', 'tex')); S = 1024
R = json.load(open(TRAB + 'out/atletas_raw/manifest.json'))['rect']
rng = np.random.RandomState(3)
H = np.zeros((S, S), np.float32); AO = np.ones((S, S), np.float32); RO = np.full((S, S), .86, np.float32); ME = np.zeros((S, S), np.float32)
def vn(shape, fx, fy, seed):
    r = np.random.RandomState(seed); g = r.rand(int(fy) + 3, int(fx) + 3).astype(np.float32); return cv2.resize(g, (shape[1], shape[0]), interpolation=cv2.INTER_CUBIC) * 2 - 1
def fbm(shape, fx, fy, seed, o=4): return sum(vn(shape, fx * 2 ** k, fy * 2 ** k, seed + k) / 2 ** k for k in range(o))
sm = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
bp = lambda c, w, x: np.exp(-((x - c) / w) ** 2)
def cell(n):
    a = R[n]; x0, y0, x1, y1 = [int(round(v * S)) for v in a]; h, w = y1 - y0, x1 - x0; V, U = np.mgrid[0:h, 0:w].astype(np.float32); return slice(y0, y1), slice(x0, x1), (U + .5) / w, (V + .5) / h, (h, w)
def seam(d, w=.004, depth=1.): return -depth * np.exp(-(d / w) ** 2)
def stitch(d, along, w=.0022, n=60): return .5 * np.exp(-(d / w) ** 2) * (np.sin(along * n * 2 * np.pi) > -.2)
def warp(U, V, sh, k, seed): return U + vn(sh, 4, 4, seed) * k, V + vn(sh, 4, 4, seed + 9) * k
def strokes(U, V, sh, seed, n, cx, cy, sx, sy, ang, da, L, w, amp=1.):
    """vincos de tecido: traços curvos com perfil suave, um lado íngreme e outro macio"""
    r = np.random.RandomState(seed); o = np.zeros(sh, np.float32); asp = sh[0] / sh[1]
    for _ in range(n):
        x, y = cx + r.randn() * sx, cy + r.randn() * sy; a = ang + r.randn() * da; l = L * r.uniform(.5, 1.3); ww = w * r.uniform(.6, 1.5); c, s = np.cos(a), np.sin(a); k = r.uniform(-1.6, 1.6)
        X, Y = U - x, (V - y) * asp; t = X * c + Y * s; d = -X * s + Y * c + k * t * t; e = np.exp(-(np.abs(t) / l) ** 2.4)
        o += amp * r.uniform(.45, 1) * e * (np.exp(-np.where(d > 0, d / ww, d / (ww * 2.6)) ** 2) - .45 * np.exp(-((d - ww * 1.9) / (ww * 1.5)) ** 2))
    return o
# ---- tronco
for n in ('frente', 'costas'):
    sy, sx, U, V, sh = cell(n); c = np.abs(U - .5); wy = .71
    sd = 11 + (n == 'costas') * 40
    h = strokes(U, V, sh, sd, 13, .5, wy - .075, .30, .030, 0, .22, .16, .018, .9)
    for sg in (-1, 1): h += strokes(U, V, sh, sd + 3 + sg, 7, .5 + sg * .36, .34, .05, .07, sg * .8, .25, .16, .018, .9) + strokes(U, V, sh, sd + 7 + sg, 6, .5 + sg * .30, .56, .07, .07, -sg * .5, .3, .15, .02, .6) + strokes(U, V, sh, sd + 9 + sg, 7, .5 + sg * .2, wy + .13, .10, .05, sg * .55, .25, .16, .016, .8)
    h += strokes(U, V, sh, sd + 15, 7, .5, .42, .2, .12, .1, .7, .14, .025, .4)
    h += fbm(sh, 9, 14, 5) * .25
    s = seam(V - (.155 + .05 * c)) + seam(c - (.335 + .03 * np.sin(V * 7))) * (V < wy) + seam(V - wy, .006, 1.2)
    s += stitch(V - (.155 + .05 * c) - .008, U) + stitch(c - (.335 + .03 * np.sin(V * 7)) - .008, V)
    if n == 'frente':
        z = (V < wy - .02) * (V > .02); s += (seam(c - .012, .0035, 1.4) + .9 * (c < .008) * (np.sin(V * S * .41 * 1.1) > 0)) * z
        for sg in (-1, 1): d = np.abs((U - .5) * sg - .17) < .085; s += (seam(V - .40 - .02 * np.sin((U - .5) * sg * 12), .004, 1.2)) * d
    s += seam(c - .30, .004) * (V > wy + .03) * 0 + stitch(np.abs(c - .012) - .012, V) * (V > wy) * (n == 'frente')
    H[sy, sx] = h * 2.6 + s * 2.2; AO[sy, sx] = 1 - .30 * bp(wy, .03, V) - .14 * np.clip(-h, 0, 1) - .25 * np.clip(-s, 0, 1) - .10 * sm(.38, .5, c) * (V < wy) + .06 * np.clip(h, 0, 1)
    RO[sy, sx] = .84 + .05 * fbm(sh, 30, 30, 8)
# ---- mangas e pernas
for n in ('bracoE', 'bracoD', 'pernaE', 'pernaD'):
    sy, sx, U, V, sh = cell(n); arm = n[0] == 'b'; j = .535 if arm else .52; sd = 50 + ord(n[-1]) + arm * 7
    h = strokes(U, V, sh, sd, 16, .5, j, .32, .035, 0, .30, .30, .030, 1.) + strokes(U, V, sh, sd + 1, 10, .5, j - .12, .3, .05, .35, .35, .3, .035, .7) + strokes(U, V, sh, sd + 2, 10, .5, j + .12, .3, .05, -.35, .35, .3, .035, .7)
    h += strokes(U, V, sh, sd + 3, 9, .5, .10, .3, .05, .2, .4, .35, .04, .7) + strokes(U, V, sh, sd + 4, 9, .5, .8 if arm else .3, .3, .09, .1, .8, .3, .045, .45) + fbm(sh, 5, 12, sd + 1) * .2
    s = np.zeros(sh, np.float32); 
    for a in (.25, .75): s += seam(U - a, .010) + stitch(np.abs(U - a) - .022, V, .006, 70)
    if not arm: s += seam(V - .30 - .06 * np.cos((U - .5) * 9), .003, .9) * (np.abs(U - .5) < .26)
    s += seam(V - (.90 if arm else .58), .003)
    H[sy, sx] = h * 2.4 + s * 1.9; AO[sy, sx] = 1 - .15 * np.clip(-h, 0, 1) - .22 * np.clip(-s, 0, 1) - .10 * bp(j, .07, V) ; RO[sy, sx] = .85
def leather(sh, seed, k=1.):
    g = np.random.RandomState(seed).rand(*sh).astype(np.float32); g = cv2.GaussianBlur(g, (0, 0), 1.1); g = (g - g.mean()) / g.std(); return g * .16 * k + fbm(sh, 7, 7, seed) * .5
# ---- couro
for n, r in (('bota', .5), ('luva', .62), ('cinto', .52), ('gola', .8), ('couro', .5), ('touca', .56), ('sola', .75)):
    sy, sx, U, V, sh = cell(n); h = leather(sh, len(n) * 7); s = np.zeros(sh, np.float32); rr = np.full(sh, r, np.float32); me = np.zeros(sh, np.float32)
    if n == 'bota':
        h += strokes(U, V, sh, 90, 12, .5, .66, .3, .05, 0, .3, .3, .03, .7) + strokes(U, V, sh, 91, 8, .5, .45, .3, .1, .1, .6, .3, .04, .4); s += seam(V - .07, .008) + stitch(V - .095, U, .004, 40) + seam(U - .5, .006) * (V < .55)
        for k in (.18, .34, .72):
            b = np.abs(V - k) < .022; h += 1.4 * b; s += seam(np.abs(V - k) - .024, .004, 1.3); bk = b * (np.abs(U - .5) < .045); me[bk] = 1; rr[bk] = .3; h[bk] += 1.2
    if n == 'luva':
        s += sum(seam(np.abs((U * 2) % 1 - a), .012) * (V > .3) for a in (.3, .5, .7)); pad = (np.abs((U * 2) % 1 - .5) < .3) * (np.abs(V - .52) < .13) * (U < .5); h += pad * 1.5; s += stitch(V - .17, U, .01, 30); rr += .1 * (U > .5)
    if n == 'cinto':
        s += stitch(np.abs(V - .5) - .36, U, .03, 90); bk = (np.abs(U - .5) < .035) * (np.abs(V - .5) < .42); hole = (np.abs(U - .5) < .022) * (np.abs(V - .5) < .22); me[bk & ~hole] = 1; rr[bk] = .28; h[bk & ~hole] += 3
        for k in range(12):
            d = np.hypot((U - (k + .5) / 12) * sh[1], (V - .5) * sh[0]) < 3; me[d & ~bk] = 1; rr[d] = .3; h[d] += 2
    if n == 'gola': s += seam(V - .30, .02) + stitch(V - .36, U, .02, 80); h = h * .4 + strokes(U, V, sh, 77, 14, .5, .6, .4, .2, 0, .5, .2, .05, .4)
    if n == 'touca': s += sum(seam(U - a, .008, 1.3) + stitch(np.abs(U - a) - .016, V, .004, 30) for a in (.2, .5, .8)) + seam(V - .86, .02) + stitch(V - .80, U, .02, 90)
    if n == 'sola': h += (np.sin(U * 60) > 0) * 2
    H[sy, sx] = h * 1.5 + s * 2.4; AO[sy, sx] = np.clip(1 + .10 * h - .35 * np.clip(-s, 0, 1), .45, 1.1); RO[sy, sx] = np.clip(rr - .06 * h, .1, 1); ME[sy, sx] = me
# ---- peças rígidas com chanfro, frisos e rebites
for n in ('ombreira', 'joelheira', 'placa', 'bracal'):
    sy, sx, U, V, sh = cell(n); c = np.abs(U - .5); h = fbm(sh, 5, 5, 4) * .12; s = np.zeros(sh, np.float32); me = np.zeros(sh, np.float32); rr = np.full(sh, .38, np.float32)
    if n == 'ombreira':
        q = (V * 3) % 1; s += seam(np.abs(q - .5) - .40, .02, 1.0); h += .5 * (np.abs(q - .5) < .4); rim = (q > .90) | (q < .08); me[rim] = 1; rr[rim] = .3
        for a in (.12, .88): d = np.hypot((U - a) * sh[1], (q - .5) * sh[0] / 3) < 2.6; me[d] = 1; rr[d] = .3; h[d] += 2
    if n == 'joelheira': h += 1.8 * (np.hypot((U - .5) * 1.0, (V - .5)) < .23) + 1.0 * (np.hypot((U - .5), (V - .5)) < .36); s += seam(np.hypot(U - .5, V - .5) - .23, .012, 1.4) + seam(np.hypot(U - .5, V - .5) - .36, .012, 1.4)
    if n == 'placa':
        p = V * 6; s += seam((p % 1) - .02, .06, 1.6); h += .9 * (p % 1); mid = c < .10; h += 1.3 * mid; s += seam(c - .10, .012, 1.2); me[(c < .035)] = 1; rr[c < .035] = .3
    if n == 'bracal':
        for k in (.10, .90): b = np.abs(V - k) < .05; me[b] = 1; rr[b] = .3; h += b * 1.4
        for a in (.30, .70): s += seam(U - a, .012, 1.3)
        for k in (.32, .66): b = np.abs(V - k) < .035; h += 1.1 * b; s += seam(np.abs(V - k) - .04, .008, 1); rr[b] = .55
    H[sy, sx] = h * 3 + s * 3; AO[sy, sx] = np.clip(1 - .4 * np.clip(-s, 0, 1), .4, 1); RO[sy, sx] = rr + .05 * fbm(sh, 20, 20, 6); ME[sy, sx] = me
sy, sx, U, V, sh = cell('metal'); ME[sy, sx] = 1; RO[sy, sx] = .28 + .06 * fbm(sh, 9, 9, 1)
sy, sx, U, V, sh = cell('vidro'); ME[sy, sx] = .0; RO[sy, sx] = .04
g = np.random.RandomState(1).rand(S, S).astype(np.float32); H += (cv2.GaussianBlur(g, (0, 0), .7) - .5) * .5 * (ME < .5)
Hs = cv2.GaussianBlur(H, (0, 0), 1.0); dx = cv2.Sobel(Hs, cv2.CV_32F, 1, 0, ksize=3) / 8; dy = cv2.Sobel(Hs, cv2.CV_32F, 0, 1, ksize=3) / 8
N = np.dstack([-dx * 2.3, dy * 2.3, np.ones_like(dx)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
def sv(a, n, q): Image.fromarray(a).save(f'{OUT}/{n}.webp', quality=q, method=6); print(n, os.path.getsize(f'{OUT}/{n}.webp') // 1024)
sv(((N * .5 + .5) * 255).round().astype(np.uint8), 'kit_normal', 88)
AO = np.clip(AO, 0, 1.05) / 1.05
sv((np.dstack([AO, np.clip(RO, .04, 1), ME]) * 255).astype(np.uint8), 'kit_orm', 84)
# sombra usada ao pintar o uniforme (cavidade + desgaste)
cav = np.clip(.5 + (Hs - cv2.GaussianBlur(Hs, (0, 0), 9)) * .055, 0, 1); shade = np.clip(AO * (.80 + .4 * (cav - .5)) + .12, 0, 1)
sv((np.dstack([shade] * 3) * 255).astype(np.uint8), 'kit_sombra', 82)
# normal de poros para a pele, tileável
r = np.random.RandomState(9); t = 256; g = r.rand(t, t).astype(np.float32); g = np.tile(g, (3, 3)); p = cv2.GaussianBlur(g, (0, 0), 1.2) - cv2.GaussianBlur(g, (0, 0), 2.6); p = p[t:2 * t, t:2 * t]; p /= p.std(); w = np.tile(p, (3, 3))
dx = cv2.Sobel(w, cv2.CV_32F, 1, 0, ksize=3)[t:2 * t, t:2 * t]; dy = cv2.Sobel(w, cv2.CV_32F, 0, 1, ksize=3)[t:2 * t, t:2 * t]; N = np.dstack([-dx * .10, dy * .10, np.ones_like(dx)]); N /= np.linalg.norm(N, axis=2, keepdims=True)
sv(((N * .5 + .5) * 255).round().astype(np.uint8), 'pele_poros', 86)
