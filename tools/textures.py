#!/usr/bin/env python3
"""Paints every surface texture used by the game (tileable) into web/data/tex."""
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.dirname(os.path.abspath(__file__)) + '/../web/data/tex/'; os.makedirs(OUT, exist_ok=True)
def noise(h, w, beta, seed, lo=0, aspect=1.0):
    r = np.random.default_rng(seed); f = np.fft.rfft2(r.standard_normal((h, w))); fy = np.fft.fftfreq(h)[:, None] * h; fx = np.fft.rfftfreq(w)[None] * w * aspect
    k = np.hypot(fy, fx); k[0, 0] = 1; a = k ** -beta; a[k < lo] = 0; a[0, 0] = 0; n = np.fft.irfft2(f * a, (h, w)); n -= n.mean(); return n / n.std()
def nrm(h, s): dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * s; dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * s; l = np.sqrt(dx * dx + dy * dy + 1); return -dx / l, dy / l
def pack(col, h, rough, s): nx, ny = nrm(h, s); return np.clip(col, 0, 255).astype(np.uint8), np.stack([nx * 127 + 128, ny * 127 + 128, np.clip(rough, 0, 1) * 255], -1).clip(0, 255).astype(np.uint8)
def mix(a, b, t): return np.array(a, float) * (1 - t[..., None]) + np.array(b, float) * t[..., None]
sat = lambda x: np.clip(x, 0, 1)
N = 512; y, x = np.mgrid[0:N, 0:N] / N
S = []
def clay():      # half-round clay tiles, 2 m square: 10 columns x 7 courses
    c, r = 10, 7; row = np.floor(y * r); u = (x * c) % 1; v = (y * r) % 1; idc = np.floor(x * c); rnd = np.random.default_rng(3).random((r, c)); t = rnd[row.astype(int), idc.astype(int)]
    prof = np.abs(np.sin(u * np.pi)) ** .7; h = prof * 1.0 + v * .55; ao = .45 + .55 * sat(prof * 1.4) ; ao *= .62 + .38 * sat((v) * 5); n = noise(N, N, 1.2, 4)
    col = mix((132, 72, 54), (172, 104, 78), t) * ao[..., None] + n[..., None] * 7; moss = sat(noise(N, N, 1.6, 9) * .55 - .1); col = mix(col, (74, 66, 50), moss * .75) if False else col * (1 - moss[..., None] * .6) + np.array((70, 62, 46)) * moss[..., None] * .6; return pack(col, h * 9 + n * .3, .88 + 0 * h, .35)
def sheet(tone, rust, seed):
    h = np.sin(x * 2 * np.pi * 14); n = noise(N, N, 1.4, seed, aspect=.4); st = noise(N, N, 1.6, seed + 1, aspect=3); col = np.array(tone) * (.84 + .16 * (h[..., None] * .5 + .5)) + n[..., None] * 6; r = sat(st * .5 - .35) * rust; col = col * (1 - r[..., None]) + np.array((120, 82, 58)) * r[..., None]
    lap = ((y * 2) % 1 < .012); col[lap] *= .6; return pack(col, h * 4 + lap * 2, .62 + n * .05, .35)
def slab(): n = noise(N, N, 1.5, 21); f = noise(N, N, .6, 22); st = sat(noise(N, N, 1.9, 23) * .5); return pack(np.array((158, 154, 146)) + n[..., None] * 9 + f[..., None] * 4 - st[..., None] * 34, f, .9 + 0 * n, .25)
def grass():
    n = noise(N, N, 1.3, 31); f = noise(N, N, .35, 32); g = noise(N, N, .8, 33, 20); col = mix((74, 98, 38), (122, 138, 62), sat(.5 + n * .3)) + f[..., None] * np.array((11, 13, 7)) ; d = sat(noise(N, N, 1.5, 34) * .6 - .62); col = col * (1 - d[..., None] * .6) + np.array((128, 104, 70)) * d[..., None] * .6; return pack(col, f * .8 + g, .95 + 0 * n, .5)
def dirt():
    n = noise(N, N, 1.4, 41); f = noise(N, N, .5, 42); p = sat(noise(N, N, .9, 43, 14) - 1.2); col = mix((150, 112, 78), (184, 146, 106), sat(.5 + n * .3)) + f[..., None] * 7 + p[..., None] * 34; return pack(col, f * .7 + p * 5, .95 + 0 * n, .4)
def sand():
    n = noise(N, N, 1.6, 51); f = noise(N, N, .1, 52); rp = np.sin((y * 13 + n * .16) * 2 * np.pi) * .5; col = mix((222, 194, 148), (240, 218, 178), sat(.5 + n * .25)) + f[..., None] * 5 + rp[..., None] * 3; return pack(col, rp * .8 + f * .25, .97 + 0 * n, .5)
def litter():
    n = noise(N, N, 1.3, 61); f = noise(N, N, .55, 62); l = sat(noise(N, N, .8, 63, 18) - .7); col = mix((62, 62, 34), (98, 86, 52), sat(.5 + n * .3)) + f[..., None] * 9; col = mix(col, (134, 100, 58), l * .7) if False else col * (1 - l[..., None] * .6) + np.array((136, 102, 58)) * l[..., None] * .6; return pack(col, f + l * 3, .96 + 0 * n, .5)
def paddy():
    n = noise(N, N, 1.4, 71); f = noise(N, N, .4, 72); r = np.sin(y * 2 * np.pi * 24) * .5 + .5; col = mix((86, 126, 38), (142, 172, 66), sat(.4 + n * .25 + r * .2)) + f[..., None] * 11; return pack(col, r * 2 + f, .93 + 0 * n, .4)
def asphalt():
    n = noise(N, N, 1.7, 81); f = noise(N, N, .08, 82); c = noise(N, N, 1.5, 83); cr = sat(1 - np.abs(c) / .02) * sat(noise(N, N, 1.6, 84) - .5); p = sat(noise(N, N, 2.0, 85) * .8 - .8); col = np.array((92, 91, 90)) + n[..., None] * 5 + f[..., None] * 9 - cr[..., None] * 38 - p[..., None] * 16; return pack(col, f * .6 - cr * 3, .86 - p * .1, .3)
def paving():   # interlocking blocks, 1.6 m square
    c = 8; row = np.floor(y * c * 1).astype(int); u = (x * c / 2 + (row % 2) * .5) % 1; v = (y * c) % 1; e = np.minimum(np.minimum(u, 1 - u) * 2, np.minimum(v, 1 - v)); g = sat(e / .07); t = np.random.default_rng(5).random((c, c))[row, (np.floor(x * c / 2 + (row % 2) * .5) % (c / 2)).astype(int)]; n = noise(N, N, .7, 86); col = mix((156, 140, 124), (184, 162, 140), t) * (.55 + .45 * g[..., None]) + n[..., None] * 6; return pack(col, g * 3 + n * .3, .9 + 0 * n, .5)
def ballast():
    r = np.random.default_rng(6); pts = r.random((900, 2)) * N; d1 = np.full((N, N), 1e9); idd = np.zeros((N, N), int); Y, X = np.mgrid[0:N, 0:N]
    for i, (a, b) in enumerate(pts):
        i0, j0 = int(a), int(b); ii = np.arange(i0 - 24, i0 + 25); jj = np.arange(j0 - 24, j0 + 25); d = np.hypot((ii - a)[:, None], (jj - b)[None]); sl = np.ix_(ii % N, jj % N); m = d < d1[sl]; q = d1[sl]; q[m] = d[m]; d1[sl] = q; w = idd[sl]; w[m] = i; idd[sl] = w
    t = r.random(900)[idd]; h = sat(1 - d1 / 15); col = mix((104, 98, 92), (164, 152, 138), t) * (.35 + .75 * h[..., None]); return pack(col, h * 10, .95 + 0 * h, .4)
def plaster(): n = noise(N, N, 1.5, 91); f = noise(N, N, .4, 92); st = sat(noise(N, N, 1.8, 93, aspect=4) * .5 - .2); return pack(np.array((238, 236, 230)) + n[..., None] * 3 + f[..., None] * 1.6 - st[..., None] * np.array((26, 27, 30)), f * .4, .85 + 0 * n, .2)
def rock(): n = noise(N, N, 1.35, 101); f = noise(N, N, .6, 102); c = noise(N, N, 1.4, 103); cr = sat(1 - np.abs(c) / .05); return pack(mix((92, 86, 80), (142, 134, 124), sat(.5 + n * .3)) + f[..., None] * 7 - cr[..., None] * 26, n * 4 + f - cr * 5, .9 + 0 * n, .4)
def wood(): g = noise(N, N, 1.2, 111, aspect=.06); pl = (x * 6) % 1; e = sat(np.minimum(pl, 1 - pl) / .03); return pack((mix((94, 60, 36), (138, 94, 58), sat(.5 + g * .3))) * (.45 + .55 * e[..., None]), e * 3 + g * .3, .7 + 0 * g, .4)
def bark(): n = noise(N, N, 1.2, 121, aspect=.25); r = np.abs(((y * 9 + n * .06) % 1) - .5) * 2; k = sat((r - .82) / .18); return pack(mix((118, 106, 92), (160, 148, 130), sat(.5 + n * .3)) * (1 - .4 * k[..., None]), n + (1 - k) * 3, .95 + 0 * n, .5)
LAY = [clay(), sheet((168, 166, 160), .55, 11), sheet((226, 226, 226), .25, 14), slab(), grass(), dirt(), sand(), litter(), paddy(), asphalt(), paving(), ballast(), plaster(), rock(), wood(), bark()]
Image.fromarray(np.concatenate([a for a, _ in LAY])).save(OUT + 'surf_a.jpg', quality=88); Image.fromarray(np.concatenate([b for _, b in LAY])).save(OUT + 'surf_n.jpg', quality=80, subsampling=0)

# ---------- facades: each layer is 4 bays (12.8 m) x 1 storey (3.2 m), painted at 160 px/m ----------
PX = 160; FW, FH = 2048, 512
class Fac:
    def __init__(s, seed, base=(236, 234, 228), grime=1.0):
        s.r = np.random.default_rng(seed); n = noise(FH // 2, FW // 2, 1.5, seed); n = np.asarray(Image.fromarray(n.astype(np.float32)).resize((FW, FH), 3)); st = noise(FH // 2, FW // 2, 1.7, seed + 50, aspect=.22); st = np.asarray(Image.fromarray(st.astype(np.float32)).resize((FW, FH), 3)); yy = np.linspace(0, 1, FH)[:, None]
        a = np.array(base, float) + n[..., None] * 3 - (sat(st * .5 - .15) * (.35 + .5 * (yy < .2) + .6 * yy ** 6))[..., None] * 60 * grime; s.c = Image.fromarray(a.clip(0, 255).astype(np.uint8)); s.h = Image.new('F', (FW, FH), 0); s.g = Image.new('F', (FW, FH), .86); s.D = [ImageDraw.Draw(i) for i in (s.c, s.h, s.g)]
    def box(s, x0, y0, x1, y1, c, h=None, g=None):   # metres; y up from floor
        b = [round(x0 * PX), round(FH - y1 * PX), round(x1 * PX) - 1, round(FH - y0 * PX) - 1]
        if b[2] < b[0] or b[3] < b[1]: return
        for d, v in zip(s.D, (c, h, g)):
            if v is not None: d.rectangle(b, fill=v if isinstance(v, tuple) else float(v))
    def out(s):
        c = s.c.resize((1024, 256), 3); h = np.asarray(s.h.filter(ImageFilter.GaussianBlur(0)).resize((1024, 256), 3)) if False else np.asarray(s.h.resize((1024, 256), 3)); g = np.asarray(s.g.resize((1024, 256), 3)); a = np.asarray(c, float)
        # contact shadow under anything that sits proud / inside a recess
        sh = np.zeros_like(h)
        for k in range(1, 7): sh = np.maximum(sh, sat((np.roll(h, k, 0) - h) * .16) * (1 - k / 8))
        a = a * (1 - .55 * sh[..., None]); return pack(a, h, g, .32)
def glass(f, x0, y0, x1, y1, tone=(58, 72, 80)): # window pane with a soft sky gradient
    n = 7
    for i in range(n): k = i / n; f.box(x0, y0 + (y1 - y0) * k, x1, y0 + (y1 - y0) * (k + 1 / n), tuple(int(t * (.62 + .75 * k)) for t in tone), -6, .06)
def window(f, cx, y0, w, h, frame, shutter=None, bars=False, cols=2):
    f.box(cx - w / 2 - .07, y0 - .07, cx + w / 2 + .07, y0 + h + .07, frame, 3, .6); glass(f, cx - w / 2, y0, cx + w / 2, y0 + h)
    for i in range(1, cols): f.box(cx - w / 2 + w * i / cols - .025, y0, cx - w / 2 + w * i / cols + .025, y0 + h, frame, 1, .6)
    f.box(cx - w / 2, y0 + h * .72, cx + w / 2, y0 + h * .72 + .04, frame, 1, .6)
    if bars:
        for i in range(1, 9): f.box(cx - w / 2 + w * i / 9 - .008, y0, cx - w / 2 + w * i / 9 + .008, y0 + h, (40, 40, 42), 0, .5)
    if shutter:
        for s in (-1, 1):
            a = cx + s * (w / 2 + .09); b = a + s * w * .48; p, q = min(a, b), max(a, b); f.box(p, y0 - .03, q, y0 + h + .03, shutter, 5, .7)
            for i in range(10): f.box(p + .05, y0 + .06 + i * h / 10.4, q - .05, y0 + .06 + i * h / 10.4 + .035, tuple(int(v * .72) for v in shutter), 3, .7)
    f.box(cx - w / 2 - .12, y0 - .15, cx + w / 2 + .12, y0 - .07, (206, 202, 194), 7, .8)
def door(f, cx, w, h, c, fr=(230, 226, 218)):
    f.box(cx - w / 2 - .09, 0, cx + w / 2 + .09, h + .09, fr, 4, .7); f.box(cx - w / 2, 0, cx + w / 2, h, c, -4, .5)
    for s in (-1, 1):
        for a, b in ((.12, h * .42), (h * .48, h - .12)): f.box(cx + s * w * .25 - w * .17, a, cx + s * w * .25 + w * .17, b, tuple(int(v * .82) for v in c), -6, .5)
    f.box(cx - .012, 0, cx + .012, h, tuple(int(v * .5) for v in c), -7, .6)
def shutterdoor(f, x0, x1, h, c):
    f.box(x0 - .1, 0, x1 + .1, h + .28, (196, 192, 186), 3, .8); f.box(x0, 0, x1, h, c, -6, .45); n = int(h / .09)
    for i in range(n): f.box(x0, i * .09, x1, i * .09 + .022, tuple(int(v * .62) for v in c), -9, .5)
    f.box(x0, h, x1, h + .16, tuple(int(v * .8) for v in c), 5, .5)
F = []
def plain(s): f = Fac(s, grime=1.2); f.box(0, 0, 12.8, .32, (172, 160, 148), 2, .9); return f
F.append(plain(200))
f = Fac(201); f.box(0, 0, 12.8, .4, (150, 92, 74), 3, .85); W_ = (112, 70, 44); window(f, 1.6, .95, 1.25, 1.25, W_, bars=True, cols=3); door(f, 4.8, 1.05, 2.15, (104, 62, 38), W_); window(f, 8, .95, 1.25, 1.25, W_, bars=True, cols=3); window(f, 11.2, 1.0, .9, 1.15, W_, bars=True); F.append(f)
f = Fac(202)
for i in range(4): window(f, 1.6 + 3.2 * i, .95, (1.3, 1.0, 1.3, 1.0)[i], 1.25, (238, 238, 236), (84, 62, 46) if i % 2 == 0 else None)
f.box(0, 0, 12.8, .14, (212, 208, 200), 6, .8); F.append(f)
f = Fac(203); [shutterdoor(f, .3 + 3.2 * i, 2.9 + 3.2 * i, 2.45, ((150, 154, 158), (92, 118, 146), (150, 154, 158), (128, 62, 52))[i]) for i in range(4)]; F.append(f)
f = Fac(204)                                         # open shops with goods
for i in range(4):
    x0 = .25 + 3.2 * i; f.box(x0 - .1, 0, x0 + 2.8, 2.75, (188, 184, 178), 3, .8); f.box(x0, 0, x0 + 2.7, 2.6, (46, 40, 36), -14, .9)
    for sh in range(5):
        yy = .55 + sh * .4; f.box(x0 + .1, yy - .03, x0 + 2.6, yy, (120, 92, 66), -8, .8); q = x0 + .12
        while q < x0 + 2.45: w = .07 + f.r.random() * .16; hh = .14 + f.r.random() * .19; c = [(204, 52, 44), (238, 190, 52), (52, 118, 176), (238, 236, 228), (70, 148, 84), (226, 118, 44), (136, 74, 142)][f.r.integers(7)]; f.box(q, yy, min(q + w, x0 + 2.6), yy + hh, tuple(int(v * .74) for v in c), -7, .5); q += w + .02
    f.box(x0 + .3, 0, x0 + 1.7, .92, (170, 138, 100), -2, .5); f.box(x0 + .25, .92, x0 + 1.75, .98, (222, 220, 214), 0, .3); f.box(x0 + .2, 2.42, x0 + 2.5, 2.48, (255, 246, 216), -10, .1)
F.append(f)
f = Fac(205)
for i in range(4):
    window(f, 1.6 + 3.2 * i, .9, 2.1, 1.35, (176, 180, 184), cols=3)
    if i % 2: f.box(2.75 + 3.2 * i, .45, 3.15 + 3.2 * i, .85, (222, 222, 218), 12, .5); f.box(2.79 + 3.2 * i, .5, 3.02 + 3.2 * i, .8, (120, 122, 124), 10, .6)
f.box(0, 2.98, 12.8, 3.2, (206, 202, 196), 9, .8); F.append(f)
f = Fac(206, (188, 192, 196), .5); glass(f, 0, .55, 12.8, 2.85, (64, 96, 116)); [f.box(i * 1.28 - .03, .55, i * 1.28 + .03, 2.85, (206, 210, 214), 4, .35) for i in range(11)]; f.box(0, 1.9, 12.8, 1.95, (206, 210, 214), 3, .35); F.append(f)
f = Fac(207)                                         # hotel balconies
for i in range(4):
    c = 1.6 + 3.2 * i; f.box(c - 1.45, 0, c + 1.45, 2.75, (176, 168, 156), -12, .9); glass(f, c - 1.0, .05, c + 1.0, 2.2, (70, 82, 86)); f.box(c - .03, 0, c + .03, 2.2, (92, 64, 42), -4, .5); f.box(c - 1.06, 2.2, c + 1.06, 2.28, (92, 64, 42), -3, .5)
    f.box(c - 1.45, .95, c + 1.45, 1.02, (104, 72, 46), 6, .5); [f.box(c - 1.4 + k * .14, .1, c - 1.36 + k * .14, .95, (104, 72, 46), 3, .5) for k in range(21)]
f.box(0, 0, 12.8, .1, (222, 218, 210), 8, .8); F.append(f)
f = Fac(208); f.box(0, 0, 12.8, .3, (142, 96, 80), 3, .9) # school hall: half wall and open bays with grille
for i in range(4):
    c = 1.6 + 3.2 * i; f.box(c - 1.3, 1.05, c + 1.3, 2.6, (54, 50, 48), -12, .9)
    for k in range(14): f.box(c - 1.3 + k * .2, 1.05, c - 1.275 + k * .2, 2.6, (212, 208, 198), -3, .7)
    for k in range(5): f.box(c - 1.3, 1.05 + k * .37, c + 1.3, 1.075 + k * .37, (212, 208, 198), -3, .7)
F.append(f)
f = Fac(209, (150, 122, 92)); [f.box(i * .2, 0, i * .2 + .185, 3.2, tuple(int(v * (.75 + .4 * f.r.random())) for v in (142, 112, 82)), 2, .9) for i in range(64)]; f.box(2.2, 0, 3.2, 2.0, (70, 52, 38), -4, .8); F.append(f)
f = Fac(210, (206, 204, 198)); [window(f, 1.6 + 3.2 * i, 1.9, 1.9, .7, (120, 126, 130), cols=4) for i in range(4)]; F.append(f)
f = Fac(211, (150, 146, 140), 1.3)                   # raw block / unfinished storey
for r_ in range(16):
    for c_ in range(34): v = .8 + .3 * f.r.random(); f.box(c_ * .4 - (r_ % 2) * .2 + .012, r_ * .2 + .012, c_ * .4 - (r_ % 2) * .2 + .388, r_ * .2 + .188, tuple(int(q * v) for q in (164, 156, 146)), 2, .95)
[f.box(1.0 + 3.2 * i, .9, 2.2 + 3.2 * i, 2.2, (40, 38, 36), -12, .95) for i in range(4)]; F.append(f)
f = Fac(212, (244, 242, 236), .7); f.box(0, 0, 12.8, .35, (126, 52, 42), 4, .85); f.box(0, 2.95, 12.8, 3.05, (228, 224, 214), 8, .8) # temple wall: pilasters
for i in range(5): f.box(3.2 * i - .16, .35, 3.2 * i + .16, 2.95, (248, 246, 240), 8, .8)
[window(f, 1.6 + 3.2 * i, 1.0, .9, 1.35, (124, 76, 44), bars=True) for i in range(4)]; F.append(f)
R_ = [q.out() for q in F]
Image.fromarray(np.concatenate([a for a, _ in R_])).save(OUT + 'fac_a.jpg', quality=90); Image.fromarray(np.concatenate([b for _, b in R_])).save(OUT + 'fac_n.jpg', quality=91, subsampling=0)

# ---------- foliage atlas 1024x1024 RGBA: [0,0] palm frond, [1,0] broad leaves, [0,1] banana leaf, [1,1] bo / mangrove leaves ----------
r = np.random.default_rng(77); A = Image.new('RGBA', (2048, 2048), (70, 96, 34, 0)); d = ImageDraw.Draw(A)
def blade(px, py, ang, L, w, c):
    dx, dy = np.cos(ang), np.sin(ang); nx, ny = -dy, dx; P = [(px, py), (px + dx * L * .3 + nx * w, py + dy * L * .3 + ny * w), (px + dx * L, py + dy * L), (px + dx * L * .3 - nx * w, py + dy * L * .3 - ny * w)]; d.polygon(P, fill=tuple(int(v) for v in c) + (255,)); d.line([(px, py), (px + dx * L * .9, py + dy * L * .9)], fill=tuple(int(v * 1.15) for v in c) + (255,), width=2)
for i in range(40):                                 # frond: rib runs bottom -> top
    t = i / 39; py = 1010 - t * 800; L = 440 * (np.sin(np.pi * (.12 + t * .8)) ** .7)
    for s in (-1, 1): c = np.array((92, 122, 42)) * (.72 + .5 * r.random()); blade(512, py, -np.pi / 2 + s * (1.18 - .62 * t) + r.normal(0, .05), L * (.86 + .2 * r.random()), 5.6, c)
d.line([(512, 1022), (512, 190)], fill=(150, 146, 76, 255), width=11)
def leaf(cx, cy, a, L, w, c, tip=0):
    q = []; n = 10
    for i in range(n + 1): t = i / n; ww = w * np.sin(np.pi * t ** (.62 if tip else .85)) * (1 if not tip or t < .8 else .55); q.append((t, ww))
    if tip: q.append((1.32, 0))
    f_ = lambda t, s: (cx + np.cos(a) * L * t - np.sin(a) * s, cy + np.sin(a) * L * t + np.cos(a) * s); d.polygon([f_(t, s) for t, s in q] + [f_(t, -s) for t, s in q[::-1]], fill=tuple(int(v) for v in c) + (255,)); d.line([f_(0, 0), f_(1, 0)], fill=tuple(int(min(255, v * 1.25)) for v in c) + (255,), width=2)
def cluster(ox, oy, L, w, base, sprays, tip=0):      # leafy twigs with gaps and an uneven outline, lit evenly so cards do not read as balls
    for k in range(sprays):
        a = k / sprays * 6.283 + r.normal(0, .35); R0 = r.uniform(0, 90); ln = r.uniform(250, 440); x, y = ox + 512 + np.cos(a) * R0, oy + 512 + np.sin(a) * R0; bend = r.normal(0, .0016); q = 0; sh = r.uniform(.62, 1.12); pts = [(x, y)]
        while q < ln:
            st = L * .30; q += st; a += bend * st; x += np.cos(a) * st; y += np.sin(a) * st; pts.append((x, y))
        d.line(pts, fill=(84, 74, 46, 255), width=6)
        for i, (x, y) in enumerate(pts):
            for s in (-1, 1):
                if r.random() < .10: continue
                c = np.array(base) * sh * (.80 + .36 * r.random()) * (1.12 if s > 0 else .92) + (r.random() < .05) * np.array((34, 16, -8)); leaf(x, y, a + s * r.uniform(.5, 1.15), L * (.75 + .4 * r.random()) * (1 - .35 * i / len(pts)), w * (1 - .25 * i / len(pts)), c.clip(0, 255), tip)
cluster(1024, 0, 96, 17, (88, 112, 50), 15); cluster(1024, 1024, 78, 30, (98, 128, 56), 14, 1)
d.polygon([(512 + s * 205 * np.sin(np.pi * min(1, t * .93 + .05)) ** .55, 2040 - t * 1000) for s, t in [(1, i / 30) for i in range(31)] + [(-1, 1 - i / 30) for i in range(31)]], fill=(116, 152, 56, 255))
for i in range(64):
    t = i / 64; yy = 2040 - t * 1000
    for s in (-1, 1): d.line([(512, yy), (512 + s * 215, yy - 70)], fill=(92, 130, 44, 255) if i % 2 else (132, 166, 70, 255), width=3)
    if r.random() < .16: s = r.choice([-1, 1]); d.polygon([(512 + s * 210, yy), (512 + s * 70, yy - 30), (512 + s * 210, yy - 26)], fill=(0, 0, 0, 0))
d.line([(512, 2046), (512, 1060)], fill=(176, 190, 104, 255), width=14)
a = np.asarray(A.resize((1024, 1024), 1 if False else Image.LANCZOS)).copy()
# bleed colour outwards so mipmaps have no dark fringes
rgb = a[..., :3].astype(float) * (a[..., 3:] / 255.); al = a[..., 3].astype(float) / 255
for s in (2, 6, 18, 60):
    pass
from scipy.ndimage import gaussian_filter as bl
fill = np.zeros_like(rgb); w = np.zeros_like(al)
for q in (2, 8, 30):
    ww = bl(al, q); cc = np.stack([bl(rgb[..., i], q) for i in range(3)], -1) / np.maximum(ww, 1e-4)[..., None]; m = (w < .5) & (ww > .004); fill[m] = cc[m]; w[m] = 1
o = np.where(al[..., None] > .6, a[..., :3], fill); o[(w < .5) & (al < .6)] = (90, 116, 46); Image.fromarray(np.dstack([o.clip(0, 255), a[..., 3]]).astype(np.uint8)).save(OUT + 'leaf.png', optimize=True)

# ---------- water ripples (two octaves of normals) and cloud noise ----------
h = noise(512, 512, 1.55, 301, 4) ; nx, ny = nrm(h, 1.1); h2 = noise(512, 512, 1.3, 302, 10); mx, my = nrm(h2, .7)
Image.fromarray(np.stack([nx * 127 + 128, ny * 127 + 128, sat(noise(512, 512, 1.4, 303) * .22 + .5) * 255], -1).clip(0, 255).astype(np.uint8)).save(OUT + 'water.png')
c = [sat(noise(512, 512, b, 310 + i) * .2 + .5) * 255 for i, b in enumerate((1.75, 1.35, .9))]; Image.fromarray(np.stack(c, -1).astype(np.uint8)).save(OUT + 'noise.png')
print({f: os.path.getsize(OUT + f) // 1024 for f in sorted(os.listdir(OUT))})
