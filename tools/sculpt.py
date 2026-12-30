#!/usr/bin/env python3
"""Sculpts statues and people as signed-distance fields, meshes them and packs web/data/meshes.{json,bin}."""
import numpy as np, json, os, sys, warnings
warnings.filterwarnings('ignore', category=RuntimeWarning)  # Accelerate raises spurious matmul flags
from multiprocessing import Pool
from skimage.measure import marching_cubes
import fast_simplification as fs
from PIL import Image
OUT = os.path.dirname(os.path.abspath(__file__)) + '/../web/data/'
PREV = os.environ.get('PREVIEW', '')
F = np.float32
def L(v): return np.sqrt((v * v).sum(-1))
def sph(p, c, r): return L(p - F(c)) - r
def ell(p, c, r):
    q = p - F(c); r = F(r); a = L(q / r); b = L(q / (r * r)); return a * (a - 1) / np.maximum(b, 1e-6)
def cap(p, a, b, r1, r2=None, sq=None):
    r2 = r1 if r2 is None else r2; a, b = F(a), F(b); pa, ba = p - a, b - a; h = np.clip((pa @ ba) / (ba @ ba), 0, 1)
    v = pa - h[..., None] * ba
    if sq is not None: v = v / F(sq)
    return L(v) - (r1 + (r2 - r1) * h)
def smin(a, b, k): h = np.maximum(k - np.abs(a - b), 0) / k; return np.minimum(a, b) - h * h * k * .25
def smax(a, b, k): return -smin(-a, -b, k)
def many(k, *d):
    o = d[0]
    for x in d[1:]: o = smin(o, x, k)
    return o
def box(p, c, b, r=0): q = np.abs(p - F(c)) - (F(b) - r); return L(np.maximum(q, 0)) + np.minimum(q.max(-1), 0) - r
def chain(p, pts, rs, k):
    o = None
    for i in range(len(pts) - 1):
        d = cap(p, pts[i], pts[i + 1], rs[i], rs[i + 1]); o = d if o is None else smin(o, d, k)
    return o
def mesh(f, lo, hi, step, tris, name):
    lo, hi = np.array(lo, F), np.array(hi, F); n = np.ceil((hi - lo) / step).astype(int) + 1; ax = [lo[i] + np.arange(n[i], dtype=F) * step for i in range(3)]
    V = np.empty(n, F)
    for i in range(0, n[0], 24):
        g = np.stack(np.meshgrid(ax[0][i:i + 24], ax[1], ax[2], indexing='ij'), -1); V[i:i + 24] = f(g)[0]
    if PREV:
        neg = V[:, :, ::-1] < 0; hit = neg.any(2); k = neg.argmax(2); z = np.where(hit, k, k.max() if hit.any() else 0).astype(float)
        gx = np.gradient(z, axis=0); gy = np.gradient(z, axis=1); nn = np.stack([gx, gy, np.ones_like(gx)], -1); nn /= L(nn)[..., None]
        s = np.clip(nn @ np.array([-.45, .5, .74]), 0, 1); im = np.where(hit, 40 + 210 * s, 25); im = im.T[::-1].astype(np.uint8); I = Image.fromarray(im); q = 640 / I.height; I.resize((max(1, int(I.width * q)), 640)).save(f'{PREV}/{name}.png')
    v, t, _, _ = marching_cubes(V, 0, spacing=(step,) * 3); v = v + lo; t = t[:, ::-1]
    if len(t) > tris: v, t = fs.simplify(v.astype(F), t.astype(np.int32), target_count=tris)
    e = step * .7; v = v.astype(F); nr = np.stack([f(v + F([e if i == j else 0 for j in range(3)]))[0] - f(v - F([e if i == j else 0 for j in range(3)]))[0] for i in range(3)], -1); nr /= np.maximum(L(nr), 1e-9)[:, None]
    # make winding agree with the outward normals
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]]); 
    if ((fn * nr[t[:, 0]]).sum(-1) > 0).mean() < .5: t = t[:, ::-1]
    m = f(v)[1]; return v, t.astype(np.uint32), nr, m
def weights(groups, soft): # smooth material masks from group distances
    D = np.stack(groups, -1); o = np.empty_like(D)
    for i in range(D.shape[-1]): o[..., i] = np.clip(.5 + (np.delete(D, i, -1).min(-1) - D[..., i]) / soft * .5, 0, 1)
    return o

# ---------------------------------------------------------------- Buddha, seated; figure height 1, faces +z, own right hand at -x
def buddha_body(style):
    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]
        torso = many(.10, ell(p, (0, .555, -.005), (.178, .125, .108)), ell(p, (0, .40, .0), (.138, .15, .10)), ell(p, (0, .16, -.02), (.215, .13, .155)), cap(p, (-.165, .635, -.012), (.165, .635, -.012), .062))
        torso = smin(torso, cap(p, (0, .64, -.015), (0, .665, -.012), .10, .062), .05)
        neck = cap(p, (0, .66, -.012), (0, .80, .004), .056, .05)
        legs = many(.055, cap(p, (-.15, .10, .0), (-.415, .082, .125), .098, .082), cap(p, (.15, .10, .0), (.415, .082, .125), .098, .082),
                    cap(p, (.415, .078, .125), (-.02, .075, .275), .08, .058), cap(p, (-.415, .085, .125), (.10, .125, .262), .083, .055), ell(p, (0, .06, .12), (.30, .075, .17)))
        foot = many(.02, cap(p, (.10, .145, .262), (.235, .165, .215), .04, .036, (1, .7, 1)), ell(p, (.275, .17, .195), (.05, .022, .034)))
        if style == 'earth':
            rarm = many(.05, cap(p, (-.205, .625, -.01), (-.262, .40, .035), .066, .05), cap(p, (-.262, .40, .035), (-.285, .225, .215), .049, .031))
            rh = many(.018, ell(p, (-.287, .185, .258), (.036, .05, .021)), *[cap(p, (-.312 + i * .0165, .16, .272), (-.316 + i * .0185, .072 + abs(i - 1.3) * .008, .272), .0095, .0075) for i in range(4)], cap(p, (-.258, .19, .262), (-.238, .14, .285), .011, .008))
            larm = many(.05, cap(p, (.205, .625, -.01), (.278, .395, .02), .068, .056), cap(p, (.278, .395, .02), (.135, .235, .225), .056, .036))
            lh = many(.018, ell(p, (.075, .212, .262), (.062, .019, .04)), *[cap(p, (.03, .212, .24 + i * .017), (-.055 + abs(i - 1.2) * .008, .215, .236 + i * .0165), .0095, .008) for i in range(4)], cap(p, (.075, .225, .228), (.01, .24, .232), .012, .009))
        elif style == 'dhyana':
            rarm = many(.05, cap(p, (-.205, .625, -.01), (-.275, .395, .02), .064, .05), cap(p, (-.275, .395, .02), (-.12, .225, .225), .049, .033))
            larm = many(.05, cap(p, (.205, .625, -.01), (.278, .395, .02), .068, .056), cap(p, (.278, .395, .02), (.12, .225, .225), .056, .036))
            rh = many(.018, ell(p, (-.03, .226, .262), (.072, .019, .038)), cap(p, (.0, .24, .23), (.0, .262, .232), .011)); lh = ell(p, (.05, .205, .262), (.075, .018, .042))
        else: # river statue: both forearms reach forward, palms up
            rarm = many(.05, cap(p, (-.205, .625, -.01), (-.25, .40, .03), .068, .056), cap(p, (-.25, .40, .03), (-.175, .355, .30), .054, .036))
            larm = many(.05, cap(p, (.205, .625, -.01), (.25, .39, .03), .068, .056), cap(p, (.25, .39, .03), (.16, .30, .26), .054, .036))
            rh = many(.018, ell(p, (-.165, .358, .365), (.04, .018, .06)), *[cap(p, (-.195 + i * .019, .358, .41), (-.197 + i * .02, .372 - (i == 1) * .004, .485 + (i in (1, 2)) * .012), .0098, .008) for i in range(4)], cap(p, (-.13, .365, .36), (-.105, .385, .40), .012, .009))
            lh = many(.018, ell(p, (.115, .298, .315), (.055, .018, .05)), *[cap(p, (.075, .298, .285 + i * .018), (-.01, .306, .30 + i * .018), .0098, .008) for i in range(4)])
        body = smin(torso, legs, .06)
        reg = .633 * (x + .165) - .774 * (y - .525) if style == 'earth' or style == 'dhyana' else .62 - y + .0 * x + .55 * np.abs(x)
        r1 = np.sqrt((x - .235) ** 2 + (y - .735) ** 2 + (z * .7) ** 2); lap = np.clip((.262 - y) / .05, 0, 1)
        fold = (1 - lap) * .0033 * (np.abs(np.sin(np.pi * r1 / .0335)) ** .6 - .55) + lap * .0017 * np.cos(2 * np.pi * (np.hypot(x * .62, z - .30) + y * .25) / .058)   # broad soft folds over the legs; near = np.clip(1 - np.abs(y - .235) / .02, 0, 1); fold = fold * (1 - near)
        robe = smax(body - .0065 - fold, -reg, .006); robe = np.minimum(robe, np.maximum(larm - .006 - fold, .0))if False else smin(robe, larm - .005 - fold, .03)
        if style == 'river': robe = smin(robe, rarm - .005 - fold, .03)
        # edge of the robe falling over the left forearm and a hem over the ankles
        hem = cap(p, (-.17, .53, .098), (.075, .735, .055), .007) if style != 'river' else cap(p, (-.09, .69, .06), (.09, .69, .06), .006)
        robe = smin(robe, hem, .01)
        skin = many(.02, smin(torso, neck, .045), np.minimum(np.minimum(rh, lh), foot))
        if style != 'river': skin = smin(skin, rarm, .045)
        skin = smin(skin, rh, .02)
        rings = .0022 * np.maximum(0, np.sin((y - .70) / .0105 * np.pi)) * (np.abs(y - .725) < .03); skin = skin - rings * (neck < .02)
        d = smin(robe, skin, .004); d = np.maximum(d, -(y + .0))
        return d, weights([skin, robe], .02)
    return f
def head_sdf(q, flame=False):
    x, y, z = q[..., 0], q[..., 1], q[..., 2]; m = np.stack([np.abs(x), y, z], -1)
    sk = smin(ell(q, (0, .16, -.08), (.78, .92, .92)), ell(q, (0, -.40, .08), (.60, .64, .72)), .34)
    sk = smin(sk, sph(m, (.34, -.26, .46), .30), .30); sk = smin(sk, ell(q, (0, -.80, .50), (.24, .17, .22)), .2)
    sk = smax(sk, -ell(m, (.32, .16, 1.02), (.27, .13, .22)), .16)                      # eye sockets
    sk = smin(sk, chain(m, [(.09, .315, .90), (.20, .355, .885), (.38, .345, .80), (.60, .225, .56)], [.022, .026, .026, .016], .04), .09)
    sk = smin(sk, chain(q, [(0, .28, .87), (0, .05, .965), (0, -.17, 1.075)], [.05, .062, .095], .05), .09)
    sk = smin(sk, sph(m, (.095, -.20, .955), .075), .05)
    lid = ell(m, (.325, .115, .70), (.205, .105, .165)); slit = np.abs(y - .055 + .25 * (m[..., 0] - .325) ** 2) ; lid = lid + .018 * np.clip(1 - slit / .018, 0, 1); sk = smin(sk, lid, .03)
    ax = np.abs(x); up = chain(m, [(0, -.455, .925), (.085, -.44, .915), (.235, -.485, .78)], [.036, .042, .012], .03); lo = chain(m, [(0, -.545, .90), (.10, -.535, .875), (.21, -.495, .78)], [.052, .045, .01], .03)
    sk = smin(sk, up, .035); sk = smin(sk, lo, .035); sk = sk + .012 * np.clip(1 - np.abs(y + .492 - .25 * ax * ax) / .014, 0, 1) * (ax < .22) * (z > .6)
    ear = many(.06, ell(m, (.80, .02, -.06), (.075, .32, .19)), cap(m, (.80, -.12, -.03), (.775, -.66, .0), .075, .062, (.8, 1, 1.25))); ear = smax(ear, -ell(m, (.89, .04, -.02), (.05, .2, .10)), .05); ear = smax(ear, -cap(m, (.86, -.36, .0), (.85, -.56, .0), .03), .03)
    sk = smin(sk, ear, .05)
    neck = cap(q, (0, -.6, -.12), (0, -1.45, -.16), .50, .53); sk = smin(sk, neck, .1)
    hl = y - (.60 + np.minimum(0, z - .72) * .60 - .16 * np.clip(ax - .25, 0, 1)); curls = .036 * np.sin(17 * x) * np.sin(17 * y + 1) * np.sin(17 * z)
    hc = smin(ell(q, (0, .17, -.09), (.84, .985, .985)), sph(q, (0, 1.03, -.14), .40), .22); hair = smax(hc - curls * 1.6 - .01, -hl, .05)
    hair = smax(hair, -(ell(m, (.86, -.05, .0), (.18, .42, .28))), .04)
    if flame: hair = smin(hair, many(.05, ell(q, (0, 1.55, -.14), (.13, .22, .10)), cap(q, (0, 1.6, -.14), (0, 1.95, -.14), .07, .015)), .05)
    d = np.minimum(sk, hair)
    brow = chain(m, [(.11, .345, .90), (.21, .385, .885), (.38, .375, .80), (.60, .255, .56)], [.0, .0, .0, .0], .01) - .026
    eye = np.abs(y - .055 + .25 * (m[..., 0] - .325) ** 2) - .022 + np.maximum(0, np.abs(m[..., 0] - .325) - .17) + (z < .4) * 1.; lips = np.minimum(up, lo) - .012
    ink = np.minimum(brow, eye)
    return d, [np.maximum(sk, -.0) + 0, hair, ink + .012, lips]
def head(flame):
    def f(p):
        d, g = head_sdf(p, flame); sk = np.maximum(g[0], 0); return d, weights([sk + .02, g[1] + .02, g[2] + .02 , g[3] + .025], .05)
    return f

# ---------------------------------------------------------------- half-kneeling elephant for the Bo-tree wall, faces +z, ~1 m wide
def elephant(p):
    m = np.stack([np.abs(p[..., 0]), p[..., 1], p[..., 2]], -1)
    d = many(.12, ell(p, (0, .72, 0), (.36, .34, .34)), sph(m, (.13, .92, .02), .17), ell(p, (0, .55, -.25), (.46, .5, .3)))
    d = smin(d, chain(p, [(0, .62, .28), (0, .38, .44), (0, .14, .42), (.04, .05, .52)], [.15, .105, .075, .05], .05), .08)
    d = smin(d, ell(m, (.44, .68, -.02), (.19, .30, .05)), .07); d = smin(d, cap(m, (.27, .5, .02), (.29, .07, .30), .15, .115), .06); d = smin(d, ell(m, (.29, .05, .34), (.12, .06, .13)), .04)
    tusk = cap(m, (.12, .5, .3), (.15, .36, .52), .03, .012); eye = sph(m, (.215, .74, .24), .03); o = np.minimum(d, tusk); return np.maximum(o, -p[..., 1]), weights([d, np.minimum(tusk, eye - .004)], .02)

# ---------------------------------------------------------------- Our Lady with the child, 1 unit tall
def mary(p):
    x, y, z = p[..., 0], p[..., 1], p[..., 2]; fold = .006 * np.sin(np.arctan2(z, x) * 13 + 2 * y) * np.clip((.62 - y) * 2.5, 0, 1)
    dress = many(.09, cap(p, (0, .05, 0), (0, .45, 0), .155, .10, (1, 1, .82)), ell(p, (0, .66, 0), (.115, .12, .08))) - fold
    mantle = many(.05, cap(p, (-.02, .12, -.045), (0, .62, -.03), .165, .118, (1.05, 1, .85)), cap(p, (-.115, .72, -.01), (.115, .72, -.01), .055), ell(p, (0, .89, -.022), (.078, .10, .083)), cap(p, (0, .86, -.05), (0, .55, -.09), .075, .11)) - fold
    mantle = smax(mantle, -(ell(p, (0, .885, .07), (.058, .078, .08))), .02); mantle = smax(mantle, -(cap(p, (.0, .0, .22), (0, .70, .15), .15, .06)), .03)
    face = many(.02, ell(p, (0, .885, .008), (.055, .072, .06)), sph(p, (0, .878, .07), .011), cap(p, (0, .82, 0), (0, .74, 0), .035))
    arms = many(.03, cap(p, (-.13, .70, .0), (-.155, .55, .05), .05, .045), cap(p, (-.155, .55, .05), (-.05, .52, .155), .042, .024), cap(p, (.13, .70, .0), (.16, .55, .05), .05, .045), cap(p, (.16, .55, .05), (.09, .55, .16), .042, .026))
    child = many(.03, ell(p, (.10, .63, .125), (.052, .075, .05)), cap(p, (.10, .58, .14), (.04, .55, .19), .036, .02)); ch = many(.02, sph(p, (.10, .745, .13), .042), cap(p, (.06, .67, .15), (.0, .69, .2), .014))
    hands = many(.01, sph(p, (-.035, .52, .17), .025), sph(p, (.07, .55, .175), .025)); base = ell(p, (0, .01, 0), (.2, .05, .18))
    skin = np.minimum(np.minimum(face, hands), ch); white = np.minimum(np.minimum(dress, child), base); blue = np.minimum(mantle, arms); return np.maximum(np.minimum(np.minimum(skin, white), blue), -y), weights([skin, white, blue], .015)

# ---------------------------------------------------------------- people: real metres, face +z. materials: skin hair top bottom shoe accent
J = dict(hip=(.095, .90, 0), knee=(.105, .49, .012), ank=(.108, .085, -.01), sho=(.178, 1.385, -.01), elb=(.232, 1.105, -.012), wri=(.262, .865, .03))
def human(kind):
    fem = kind in ('saree', 'dress', 'abaya', 'girl')
    def f(p):
        x, y, z = p[..., 0], p[..., 1], p[..., 2]; m = np.stack([np.abs(x), y, z], -1); s = .90 if fem else 1.0; big = 9. * np.ones_like(x)
        sh = (J['sho'][0] * s, J['sho'][1], J['sho'][2]); el = (J['elb'][0] * (.96 if fem else 1), J['elb'][1], J['elb'][2]); wr = J['wri']
        chest = many(.07, ell(p, (0, 1.27, -.005), (.152 * s, .17, .100)), ell(p, (0, 1.05, 0), (.128 * s, .16, .092)), ell(p, (0, .92, -.005), (.158, .115, .108)), cap(p, (-.13 * s, 1.40, -.01), (.13 * s, 1.40, -.01), .058, .058))
        if fem: chest = smin(chest, sph(m, (.066, 1.245, .06), .062), .04)
        neck = cap(p, (0, 1.40, -.012), (0, 1.53, .0), .052, .047); head = many(.05, ell(p, (0, 1.635, -.004), (.074, .098, .092)), ell(p, (0, 1.565, .022), (.052, .058, .062)))
        head = smin(head, chain(p, [(0, 1.632, .088), (0, 1.60, .108)], [.009, .013], .01), .015); head = smin(head, ell(m, (.077, 1.612, -.005), (.011, .03, .018)), .01)
        armu = cap(m, sh, el, .050 * s, .040 * s); arml = cap(m, el, wr, .038 * s, .026); hand = many(.02, ell(m, (.268, .80, .042), (.017, .052, .034)), cap(m, (.262, .82, .06), (.255, .775, .078), .010))
        thigh = cap(m, J['hip'], J['knee'], .080, .055); shin = cap(m, J['knee'], J['ank'], .050, .036); foot = many(.03, ell(m, (.112, .035, .045), (.042, .034, .115)), cap(m, J['ank'], (.108, .05, 0), .036))
        hair = ell(p, (0, 1.655, -.018), (.083, .098, .096)); hair = smax(hair, -(y - (1.655 + np.minimum(0, z - .06) * .95)), .012)
        g = dict(skin=np.minimum(np.minimum(head, neck), hand), hair=hair, top=big, bottom=big, shoe=big, accent=big)
        sleeve = smax(armu - .012, -(y - 1.17), .008); bare = np.minimum(armu, arml)
        if kind in ('shirt', 'boy', 'longsleeve'):
            g['top'] = np.minimum(smax(chest - .016, -(y - .86), .01), sleeve); g['top'] = np.minimum(g['top'], smax(cap(p, (0, 1.43, -.012), (0, 1.462, -.008), .066, .060), .0 * x - 1, .01)); g['skin'] = np.minimum(g['skin'], bare)
            leg = many(.035, smin(thigh, cap(m, (.04, .92, 0), (.09, .86, 0), .085), .06) - .014, shin - .018); g['bottom'] = smax(leg, y - .93, .01); g['bottom'] = smax(g['bottom'], -(y - (.075 if kind != 'boy' else .075)), .008); g['shoe'] = foot - .004
        elif kind == 'sarong':
            g['top'] = np.minimum(smax(chest - .016, -(y - .86), .01), sleeve); g['skin'] = np.minimum(g['skin'], np.minimum(bare, foot))
            w = .010 * np.sin(np.arctan2(z, x) * 9); g['bottom'] = many(.05, cap(p, (0, .92, 0), (0, .50, .005), .165, .17, (1, 1, .74)), cap(p, (0, .50, .005), (0, .19, .01), .17, .185, (1, 1, .74))) - w; g['bottom'] = smax(smax(g['bottom'], y - .97, .012), -(y - .13), .008); g['shoe'] = smax(foot - .001, y - .022, .003)
        elif kind in ('saree', 'dress', 'girl'):
            g['top'] = np.minimum(smax(chest - .012, -(y - (1.12 if kind == 'saree' else .90)), .01), smax(armu - .010, -(y - 1.25), .008)); g['skin'] = np.minimum(g['skin'], np.minimum(np.minimum(bare, chest), np.minimum(foot, shin)))
            hem = .10 if kind == 'saree' else .46; w = .009 * np.sin(np.arctan2(z, x) * 11) * np.clip((1.0 - y) * 2, 0, 1)
            sk = many(.06, cap(p, (0, .95, 0), (0, .55, 0), .150, .172, (1, 1, .78)), cap(p, (0, .55, 0), (0, hem + .12, .01), .172, .205 if kind == 'saree' else .20, (1, 1, .8))) - w; g['bottom'] = smax(smax(sk, y - 1.02, .012), -(y - hem), .008)
            bun = sph(p, (0, 1.63, -.115), .046); g['hair'] = smin(hair, bun, .02) if kind == 'saree' else smin(hair, cap(p, (0, 1.62, -.10), (0, 1.36, -.115), .042, .022), .03)
            if kind == 'saree': # the fall over the left shoulder
                q = .62 * (x + .14) - .78 * (y - 1.08) ; pal = smax(chest - .021, np.abs(.70 * x - .71 * (y - 1.22) + .015) - .085, .012); pal = np.minimum(pal, smax(cap(p, (.115, 1.42, -.075), (.13, .80, -.125), .075, .085, (1, 1, .22)), y - 1.45, .01)); g['accent'] = pal
            g['shoe'] = smax(foot - .001, y - .022, .003)
        elif kind == 'monk':
            w = .006 * np.sin((x * .7 + y * 1.2) * 60); g['hair'] = big; g['skin'] = np.minimum(g['skin'], np.minimum(np.where(x < 0, bare, arml), np.minimum(foot, np.where(.6 * (x + .13) - .8 * (y - 1.30) < 0, chest, 9))))
            rob = smax(chest - .018 - w, -(.6 * (x + .13) - .8 * (y - 1.30)), .01); rob = many(.03, rob, np.where(x > 0, np.minimum(armu - .022, smax(arml - .024, -(y - .98), .01)), 9))
            sk = many(.05, cap(p, (0, .95, 0), (0, .5, 0), .168, .175, (1, 1, .78)), cap(p, (0, .5, 0), (0, .24, .01), .175, .19, (1, 1, .78))) - w; g['top'] = smin(rob, smax(sk, -(y - .16), .01), .05); g['accent'] = smax(cap(p, (.12, 1.42, .02), (.10, .84, .09), .055, .06, (1, 1, .4)) - w, y - 1.46, .01); g['shoe'] = smax(foot - .001, y - .022, .003)
        elif kind in ('thobe', 'abaya'):
            w = .007 * np.sin(np.arctan2(z, x) * 8) * np.clip((1 - y) * 2, 0, 1); sk = many(.06, chest - .02, cap(p, (0, .95, 0), (0, .5, 0), .160, .172, (1, 1, .78)), cap(p, (0, .5, 0), (0, .20, .01), .172, .195, (1, 1, .8))) - w
            g['top'] = np.minimum(smax(sk, -(y - .10), .01), np.minimum(armu - .018, arml - .020)); g['skin'] = np.minimum(g['skin'], foot); g['shoe'] = smax(foot + .0, y - .03, .004)
            if kind == 'thobe': g['accent'] = smax(ell(p, (0, 1.665, -.012), (.084, .094, .098)), -(y - 1.685), .006)
            else: g['hair'] = big; sc = many(.04, ell(p, (0, 1.635, -.012), (.096, .118, .108)), cap(p, (0, 1.52, -.01), (0, 1.40, -.005), .085, .125, (1.15, 1, .85))); g['accent'] = smax(sc, -ell(p, (0, 1.615, .10), (.058, .082, .08)), .012)
        G = [g[k] for k in ('skin', 'hair', 'top', 'bottom', 'shoe', 'accent')]; d = G[0]
        for q in G[1:]: d = np.minimum(d, q)
        return d, weights(G, .012)
    return f
BONES = ['root', 'head', 'lthigh', 'lshin', 'rthigh', 'rshin', 'larm', 'lfore', 'rarm', 'rfore']  # l = +x side
def skin_w(v, kind):
    x, y, z = v.T; b0 = np.zeros(len(v), int); b1 = np.zeros(len(v), int); w = np.zeros(len(v)); st = lambda a, b, t: np.clip((t - a) / (b - a), 0, 1)
    side = (x < 0) * 1; hd = y > 1.46; b0[hd] = 1; w[hd] = 1 - st(1.46, 1.54, y[hd])
    # arms: outside the torso line and between shoulder and hand
    ax = np.abs(x); lim = np.where(y > 1.30, .165, np.where(y > 1.0, .172 + (1.30 - y) * .10, .215)); lim = np.where(kind in ('sarong', 'saree', 'monk', 'thobe', 'abaya', 'dress', 'girl') and True, np.where(y < 1.0, .222, lim), lim)
    arm = (ax > lim) & (y < 1.46) & (y > .72); up = arm & (y > 1.105); b0[up] = 6 + side[up] * 2; w[up] = 1 - st(0, .045, ax[up] - lim[up]); b1[up] = 0
    lo = arm & (y <= 1.105); b0[lo] = 7 + side[lo] * 2; b1[lo] = 6 + side[lo] * 2; w[lo] = (1 - st(0, .06, 1.105 - y[lo])) * .5
    leg = ~arm & (y < .98); th = leg & (y > .49); b0[th] = 2 + side[th] * 2; w[th] = st(.80, .98, y[th]); b1[th] = 0
    sn = leg & (y <= .49); b0[sn] = 3 + side[sn] * 2; b1[sn] = 2 + side[sn] * 2; w[sn] = st(.40, .49, y[sn]) * .5
    if kind in ('sarong', 'saree', 'monk', 'thobe', 'abaya', 'dress', 'girl'): # cloth: blend both legs across the middle
        c = leg & (ax < .07) & (y > .1); b1[c] = np.where(y[c] > .49, 4 - side[c] * 2, 5 - side[c] * 2); w[c] = .5 * (1 - ax[c] / .07)
    return b0, b1, w
R2 = lambda k: (human(k), (-.36, -.01, -.24), (.36, 1.80, .24), .0085)
JOBS = {'buddha_earth': (buddha_body('earth'), (-.56, -.02, -.25), (.56, .84, .42), .0052, 34000), 'buddha_dhyana': (buddha_body('dhyana'), (-.56, -.02, -.25), (.56, .84, .42), .0062, 9000), 'buddha_river': (buddha_body('river'), (-.56, -.02, -.25), (.56, .84, .54), .0052, 26000),
        'head': (head(False), (-1.05, -1.4, -1.2), (1.05, 1.55, 1.25), .0165, 26000), 'head_low': (head(True), (-1.05, -1.4, -1.2), (1.05, 2.05, 1.25), .026, 5000), 'elephant': (elephant, (-.7, -.02, -.4), (.7, 1.2, .7), .014, 1500), 'mary': (mary, (-.26, -.02, -.26), (.26, 1.02, .28), .0055, 7000),
        **{k: (*R2(k), 2600) for k in ('shirt', 'sarong', 'saree', 'dress', 'monk', 'thobe', 'abaya')}}
def run(n):
    f, lo, hi, st, tr = JOBS[n]; v, t, nr, m = mesh(f, lo, hi, st, tr, n); w = None
    if n in ('shirt', 'sarong', 'saree', 'dress', 'monk', 'thobe', 'abaya'): w = skin_w(v, n)
    return n, v, t, nr, m, w
CACHE = os.path.dirname(os.path.abspath(__file__)) + '/raw/meshcache/'
def job(n):
    n, v, t, nr, m, w = run(n); np.savez(CACHE + n + '.npz', v=v, t=t, nr=nr, m=m, w=np.array(w) if w else np.zeros(0)); return n, len(v), len(t)
if __name__ == '__main__':
    os.makedirs(CACHE, exist_ok=True)   # python sculpt.py [names...] re-sculpts only those, then packs everything
    only = sys.argv[1:] or [n for n in JOBS if not os.path.exists(CACHE + n + '.npz')]
    if only:
        with Pool(min(6, len(only))) as p:
            for r in p.imap_unordered(job, only, chunksize=1): print(*r, flush=True)
    blob = bytearray(); idx = {}
    def put(a):
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(a.tobytes()); return o
    for n in JOBS:
        if not os.path.exists(CACHE + n + '.npz'): print('missing', n); continue
        D = np.load(CACHE + n + '.npz'); v, t, nr, m, w = D['v'], D['t'], D['nr'], D['m'], D['w']
        c, s = (v.max(0) + v.min(0)) / 2, float(np.ptp(v, 0).max() / 2) / 32767
        M = np.zeros((len(v), 8 if m.shape[1] > 4 else 4), np.uint8); M[:, :m.shape[1]] = np.round(m * 255)
        q = dict(n=len(v), t=len(t), c=[round(float(a), 5) for a in c], s=s, pos=put(np.concatenate([np.round((v - c) / s), np.zeros((len(v), 1))], 1).astype('<i2')), nor=put(np.concatenate([np.round(nr * 127), np.zeros((len(v), 1))], 1).astype(np.int8)), mat=put(M), ms=M.shape[1], idx=put(t.astype('<u2') if len(v) < 65536 else t.astype('<u4')), i32=len(v) >= 65536)
        if len(w): q['bone'] = put(np.stack([w[0], w[1], np.round(w[2] * 255), np.zeros(len(v))], 1).astype(np.uint8))
        idx[n] = q
    __import__('pack').save(OUT + 'meshes.b64.json', blob); json.dump(idx, open(OUT + 'meshes.json', 'w')); print('packed', len(idx), 'meshes', len(blob), 'bytes')
