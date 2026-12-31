#!/usr/bin/env python3
"""Turns raw OSM / Overture / elevation downloads (tools/raw) into the game's map files (web/data).
World frame: metres, x = east, z = south, y = up. Origin = 6.434 N, 80.0 E."""
import json, math, os, re, struct, hashlib
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
from pack import save
import names as shopnames
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = HERE + '/raw/'; OUT = HERE + '/../web/data/'
LAT0, LON0 = 6.434, 80.0
KX, KZ = math.cos(math.radians(LAT0)) * 111320, 110574
X0, Z0, W, H = -3400, -3820, 6912, 8192          # world rectangle in metres
CELL, MC = 8, 4                                   # height grid / mask cell
def P(g): return [((p['lon'] - LON0) * KX, (LAT0 - p['lat']) * KZ) for p in g if p]
def rnd(s): return int(hashlib.md5(str(s).encode()).hexdigest()[:8], 16) / 2 ** 32
base = json.load(open(RAW + 'base.json'))['elements']; blds = json.load(open(RAW + 'full.json'))['elements']
rel = json.load(open(RAW + 'rel.json'))['elements']; places = json.load(open(RAW + 'places.json'))
ways = [e for e in base if e['type'] == 'way' and e.get('geometry')]

# ---------- rasters at 2 m ----------
R = 2; RW, RH = W // R, H // R
def canvas(): return Image.new('L', (RW, RH), 0)
def T(pts): return [((x - X0) / R, (z - Z0) / R) for x, z in pts]
coast = canvas(); d = ImageDraw.Draw(coast)
for e in ways:
    if e['tags'].get('natural') == 'coastline': d.line(T(P(e['geometry'])), fill=255, width=2)
c = np.asarray(coast) > 0
lab, n = ndi.label(~c); sea = lab == lab[int((0 - Z0) / R), 3]
sea = ndi.binary_dilation(sea, iterations=1)
riv = canvas(); d = ImageDraw.Draw(riv)
for e in rel:
    if e['tags'].get('natural') == 'water':
        # join outer member ways into rings
        for role, col in (('outer', 255), ('inner', 0)):
            segs = [P(m['geometry']) for m in e['members'] if m.get('role') == role and m.get('geometry')]
            while segs:
                ring = segs.pop(0); go = True
                while go and math.dist(ring[0], ring[-1]) > .5:
                    go = False
                    for i, s in enumerate(segs):
                        if math.dist(s[0], ring[-1]) < .5: ring += s[1:]; segs.pop(i); go = True; break
                        if math.dist(s[-1], ring[-1]) < .5: ring += s[::-1][1:]; segs.pop(i); go = True; break
                if len(ring) > 2: d.polygon(T(ring), fill=col)
pools = []
for e in ways:
    t = e['tags']; g = P(e['geometry'])
    if t.get('natural') == 'water' and len(g) > 3:
        if e['id'] == 231385190: continue                      # pond of Al Abrar mosque: drawn with the mosque
        if t.get('water') == 'pool': pools.append(g)
        else: d.polygon(T(g), fill=255)
    if t.get('leisure') == 'swimming_pool' and len(g) > 3: pools.append(g)
    w = {'river': 14, 'canal': 5, 'stream': 4}.get(t.get('waterway'))
    if w: d.line(T(g), fill=255, width=max(2, round(w / R)))
river = (np.asarray(riv) > 0) & ~sea
water = sea | river
print('sea %.1f km2, river %.2f km2' % (sea.sum() * R * R / 1e6, river.sum() * R * R / 1e6))
sdf = (ndi.distance_transform_edt(~water) - ndi.distance_transform_edt(water)) * R      # + on land
dsea = ndi.distance_transform_edt(~sea) * R

# ---------- terrain ----------
D = np.load(RAW + 'dem.npz'); M = D['M']; Zm = int(D['Z']); n2 = 2 ** Zm
gx = X0 + np.arange(W // CELL + 1) * CELL; gz = Z0 + np.arange(H // CELL + 1) * CELL
lon = LON0 + gx / KX; lat = LAT0 - gz / KZ
px = ((lon + 180) / 360 * n2 - int(D['x0'])) * 256; py = ((1 - np.arcsinh(np.tan(np.radians(lat))) / np.pi) / 2 * n2 - int(D['y0'])) * 256
smooth = ndi.gaussian_filter(np.clip(M, 0, 60), 5)
YY, XX = np.meshgrid(py, px, indexing='ij'); dem = ndi.map_coordinates(smooth, [YY, XX], order=1, mode='nearest')
land = 1.7 + np.clip(dem - 7.5, 0, 60) * 1.05
sg = ndi.map_coordinates(sdf, [np.clip((gz - Z0) / R, 0, RH - 1)[:, None].repeat(len(gx), 1), np.clip((gx - X0) / R, 0, RW - 1)[None].repeat(len(gz), 0)], order=1)
ds = ndi.map_coordinates(dsea, [np.clip((gz - Z0) / R, 0, RH - 1)[:, None].repeat(len(gx), 1), np.clip((gx - X0) / R, 0, RW - 1)[None].repeat(len(gz), 0)], order=1)
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
nearsea = 1 - ss(20, 140, ds)
rise = nearsea * ss(-2, 55, sg) + (1 - nearsea) * ss(-3, 13, sg)
h = np.where(sg > 0, 0.02 + land * rise, 0)
under = nearsea * np.maximum(-4, sg * .06) + (1 - nearsea) * np.maximum(-3, sg * .22)
h = np.where(sg > 0, h, under)

# hero sites: OSM building ids that are replaced by hand-made models
def obb(pts):
    p = np.array(pts); best = None
    for i in range(len(p) - 1):
        ex = p[i + 1] - p[i]; L = np.hypot(*ex)
        if L < .3: continue
        u = ex / L; v = np.array([-u[1], u[0]]); a = p @ u; b = p @ v
        A = np.ptp(a) * np.ptp(b)
        if best is None or A < best[0]:
            c0 = u * (a.max() + a.min()) / 2 + v * (b.max() + b.min()) / 2
            best = (A, c0[0], c0[1], math.atan2(u[1], u[0]), np.ptp(a), np.ptp(b))
    return best[1:]
bid = {}
for e in blds:
    if e['type'] == 'way' and e.get('geometry'): bid[e['id']] = P(e['geometry'])
def find(suffix, near):
    c = [(math.dist(np.mean(bid[i], 0), near), i) for i in bid if str(i).endswith(suffix)]
    c = min(c); assert c[0] < 160, (suffix, c); return c[1]
def ll(la, lo): return ((lo - LON0) * KX, (LAT0 - la) * KZ)
KAN, BHE, GAL, GMO, CHU, SEE = ll(6.4491, 80.0004), ll(6.42435, 80.0003), ll(6.4181, 80.0249), ll(6.4387, 80.0044), ll(6.4332, 80.0035), ll(6.43323, 79.99911)
HERO = {'kande_statue': ('09271', KAN), 'kande_stupa': ('91623', KAN), 'kande_bo': ('91622', KAN), 'kande_image': ('91609', KAN), 'kande_hall': ('91621', KAN), 'kande_hall2': ('91614', KAN), 'kande_dev': ('91617', KAN), 'kande_small': ('91624', KAN), 'kande_shrine': ('18397', KAN),
        'bhe_stupa': ('56219', BHE), 'bhe_image': ('56232', BHE), 'gal_stupa': ('90446', GAL), 'gal_image': ('42725', GAL), 'gal_image2': ('42724', GAL), 'gal_avasa': ('42726', GAL), 'gal_hall': ('42723', GAL),
        'grand_mosque': ('09283', GMO), 'church': ('22624', CHU), 'seen_mosque': ('52774', SEE), 'meera_mosque': ('17333', ll(6.44143, 80.00749)), 'dharga_mosque': (None, None)}
hero = {}; drop = set()
box = lambda i: (lambda o: dict(x=round(o[0], 2), z=round(o[1], 2), a=round(o[2], 4), w=round(o[3], 2), l=round(o[4], 2)))(obb(bid[i]))
# town landmarks, by OpenStreetMap building id
LAND = dict(cinema=158781595, complex=147409281, fishmarket=158778206, singharaja=1193386215, zahira=1189318276, abrar=231385046, aalim=1189429569, aalim_dome=1189429571, aalim_tower=1193341314, busstand=1183922575, ioc=148710809, ioc_dharga=1189282514,
            yaseer=1194237604, mosque2=1189328413, furkhan=1204130636, musthafa=1205474855, hajiar=1185363028)
for k, i in LAND.items(): hero[k] = box(i); drop.add(i)
# smaller temples: every mapped building of the site
TEMPLES = dict(gangarama=[1185080628, 1204153963], buddhasiri=[505142755, 505142759, 1204054112], welepansala=[1183876114, 1189543581], sumanarama=[263210943, 263210942], galleroad=[232801557, 232801554, 232801552, 232801551], bentotasouth=[328577023, 149136216, 149136201], kalawila=[1204228579], padagoda=[1212994513, 1212994514], jeelani=[1193417759, 1193417760, 1193417758], matugama=[1193315338], welfare=[327963972])
temples = {k: [box(i) for i in v if i in bid] for k, v in TEMPLES.items()}; [drop.add(i) for v in TEMPLES.values() for i in v]; hero['jeelani_stupa'] = box(1176817771); drop.add(1176817771)
for k, (s, near) in HERO.items():
    if not s: continue
    i = find(s, near); o = obb(bid[i]); hero[k] = dict(x=round(o[0], 2), z=round(o[1], 2), a=round(o[2], 4), w=round(o[3], 2), l=round(o[4], 2)); drop.add(i)
for name, tag in (('bentota_station', 128541717), ('aluthgama_station', 147409123)):
    for i in bid:
        if i == tag: drop.add(i); o = obb(bid[i]); hero[name] = dict(x=round(o[0], 2), z=round(o[1], 2), a=round(o[2], 4), w=round(o[3], 2), l=round(o[4], 2))
for sfx, near in (('09302', ll(6.43216, 80.00034)), ('09294', ll(6.43216, 80.00034)), ('42582', ll(6.43216, 80.00034)), ('09278', ll(6.43216, 80.00034))):
    i = find(sfx, near); o = obb(bid[i]); hero['stn_' + sfx] = dict(x=round(o[0], 2), z=round(o[1], 2), a=round(o[2], 4), w=round(o[3], 2), l=round(o[4], 2)); drop.add(i)
pins = {'shrine1': (6.434 - 476 / KZ, 80 - 33 / KX), 'shrine2': (6.434 - 2868 / KZ, 80 + 3096 / KX), 'shrine3': (6.434 + 794 / KZ, 80 - 1372 / KX), 'shrine4': (6.434 + 853 / KZ, 80 - 1332 / KX), 'ceypetco': (6.434 - 373 / KZ, 80 - 98 / KX), 'kali': (6.43140, 80.00944), 'bhe_river': (6.42522, 80.00025), 'walukarama': (6.43240, 79.99722), 'wanawasa': (6.43366, 80.0099), 'benvehera': (6.41914, 80.00689), 'kande_gate': (6.44838, 80.00083)}
for k, (la, lo) in pins.items(): x, z = ll(la, lo); hero[k] = dict(x=round(x, 2), z=round(z, 2), a=0, w=10, l=10)

# flat pads under the big sites, a real hill under Kande Viharaya and Galapatha
GZ, GX = np.meshgrid(gz, gx, indexing='ij')
def pad(x, z, r, f, y=None):
    global h
    dd = np.hypot(GX - x, GZ - z); y = h[np.unravel_index(dd.argmin(), dd.shape)] if y is None else y
    k = 1 - ss(r, r + f, dd); h = np.where(sg > 1, h * (1 - k) + y * k, h)
pad(KAN[0] + 14, KAN[1] - 14, 46, 60, 13.5); pad(hero['kande_statue']['x'], hero['kande_statue']['z'], 24, 26, 13.5)
pad(hero['gal_stupa']['x'] - 10, hero['gal_stupa']['z'] + 16, 34, 40); pad(hero['grand_mosque']['x'], hero['grand_mosque']['z'], 24, 24)
pad(hero['church']['x'], hero['church']['z'], 18, 18); pad(hero['meera_mosque']['x'], hero['meera_mosque']['z'], 26, 20)
for k_, r_ in (('abrar', 26), ('zahira', 34), ('aalim', 26), ('cinema', 16), ('fishmarket', 20), ('singharaja', 18), ('busstand', 18), ('ioc', 16), ('ioc_dharga', 16), ('yaseer', 14), ('musthafa', 18), ('hajiar', 16), ('mosque2', 11), ('complex', 16)): pad(hero[k_]['x'], hero[k_]['z'], r_, 16)
pad(-2672, -3236, 34, 22)
for v in temples.values(): pad(v[0]['x'], v[0]['z'], max(v[0]['w'], v[0]['l']) * .7 + 4, 14)
pad(hero['kali']['x'], hero['kali']['z'], 14, 20); pad(hero['bhe_stupa']['x'], hero['bhe_stupa']['z'], 20, 20); pad(hero['wanawasa']['x'], hero['wanawasa']['z'], 22, 26)

# ---------- roads ----------
WID = dict(trunk=10.5, trunk_link=6, primary=7.2, secondary=6.6, tertiary=6, unclassified=5, residential=4.3, living_street=4, service=3.7, track=3, path=1.7, footway=1.8, steps=1.8, pedestrian=3)
key = lambda p: (round(p[0], 1), round(p[1], 1))
use = {}
hw = [e for e in ways if e['tags'].get('highway') in WID]
for e in hw:
    g = P(e['geometry'])
    for i, p in enumerate(g): use[key(p)] = use.get(key(p), 0) + (2 if i in (0, len(g) - 1) else 1)
def wat(x, z):
    i, j = int((z - Z0) / R), int((x - X0) / R)
    return 0 <= i < RH and 0 <= j < RW and water[i, j]
def inside(p, m=30): return X0 + m < p[0] < X0 + W - m and Z0 + m < p[1] < Z0 + H - m
def catmull(g, step):
    if len(g) == 2:
        L = math.dist(*g); k = max(1, math.ceil(L / 12)); return [(g[0][0] + (g[1][0] - g[0][0]) * i / k, g[0][1] + (g[1][1] - g[0][1]) * i / k) for i in range(k + 1)]
    out = []
    for i in range(len(g) - 1):
        p1, p2 = g[i], g[i + 1]; p0 = g[i - 1] if i else (2 * p1[0] - p2[0], 2 * p1[1] - p2[1]); p3 = g[i + 2] if i + 2 < len(g) else (2 * p2[0] - p1[0], 2 * p2[1] - p1[1])
        L = math.dist(p1, p2); k = max(1, math.ceil(L / step))
        t0, t1, t2 = math.dist(p0, p1) ** .5 or .1, L ** .5 or .1, math.dist(p2, p3) ** .5 or .1      # centripetal: no overshoot
        m1 = [(p1[c] - p0[c]) / t0 - (p2[c] - p0[c]) / (t0 + t1) + (p2[c] - p1[c]) / t1 for c in (0, 1)]
        m2 = [(p2[c] - p1[c]) / t1 - (p3[c] - p1[c]) / (t1 + t2) + (p3[c] - p2[c]) / t2 for c in (0, 1)]
        for j in range(k):
            t = j / k; a = 2 * t ** 3 - 3 * t * t + 1; b = t ** 3 - 2 * t * t + t; cc = -2 * t ** 3 + 3 * t * t; dd = t ** 3 - t * t
            out.append(tuple(a * p1[c] + b * m1[c] * t1 + cc * p2[c] + dd * m2[c] * t1 for c in (0, 1)))
    return out + [g[-1]]
names, nidx = [], {}
def nm(s):
    if not s: return -1
    if s not in nidx: nidx[s] = len(names); names.append(s)
    return nidx[s]
edges = []; nodes = {}
def node(p):
    k = key(p)
    if k not in nodes: nodes[k] = len(nodes)
    return nodes[k]
for e in hw:
    t = e['tags']; g = P(e['geometry']); cur = [g[0]]
    for i in range(1, len(g)):
        cur.append(g[i])
        if use[key(g[i])] > 1 or i == len(g) - 1:
            if all(inside(p) for p in cur) and len(cur) > 1 and math.dist(cur[0], cur[-1]) + len(cur) > 2.5:
                br = 1 if t.get('bridge') else 0
                edges.append(dict(c=t['highway'], w=WID[t['highway']], n=nm(t.get('name')), nsi=t.get('name:si'), b=br, o=1 if t.get('oneway') == 'yes' or t.get('junction') == 'roundabout' else 0, s=0 if t.get('surface', '') not in ('dirt', 'ground', 'gravel', 'unpaved', 'sand', 'earth') else 1, a=node(cur[0]), z=node(cur[-1]), p=catmull(cur, 7)))
            cur = [g[i]]
# bridges high enough for boats: raise land around the ends
big = []
for e in edges:
    wet = sum(wat(*p) for p in catmull(e['p'], 3)); L = sum(math.dist(e['p'][i], e['p'][i + 1]) for i in range(len(e['p']) - 1))
    e['L'] = L
    if e['b'] and L > 40 and e['c'] in ('trunk', 'primary', 'tertiary', 'residential', 'secondary') and wet > 6: e['b'] = 2; big.append(e)
rails = []
for e in ways:
    t = e['tags']
    if t.get('railway') == 'rail':
        g = [p for p in P(e['geometry']) if inside(p, 10)]
        if len(g) > 1:
            L = sum(math.dist(g[i], g[i + 1]) for i in range(len(g) - 1)); r = dict(p=catmull(g, 10), b=1 if t.get('bridge') else 0, m=0 if t.get('service') else 1, L=L)
            if r['b'] and L > 40: r['b'] = 2; big.append(r)
            rails.append(r)
for e in big:
    for q, inn in ((e['p'][0], e['p'][1]), (e['p'][-1], e['p'][-2])):
        dd = np.hypot(GX - q[0], GZ - q[1]); h = np.where(sg > .5, np.maximum(h, 3.6 - np.maximum(0, dd - 10) * .05), h)
        ux, uz = q[0] - inn[0], q[1] - inn[1]; ul = math.hypot(ux, uz) or 1; ux /= ul; uz /= ul; u = (GX - q[0]) * ux + (GZ - q[1]) * uz; v = np.abs((GZ - q[1]) * ux - (GX - q[0]) * uz)
        h = np.where((u > -8) & (u < 60), np.maximum(h, 3.55 - np.maximum(0, v - e.get('w', 5) / 2 - 8) * .5 - np.maximum(0, u - 16) * .09), h)  # approach bank, also where the map says shore
print('big bridges', [(names[e['n']] if e.get('n', -1) >= 0 else 'rail', round(e['L'])) for e in big])
h16 = np.round(h * 100).astype('<i2'); save(OUT + 'height.b64.json', h16.tobytes())

# ---------- buildings ----------
rd = canvas(); d = ImageDraw.Draw(rd); mainr = canvas(); dm = ImageDraw.Draw(mainr)
for e in edges:
    d.line(T(e['p']), fill=255, width=max(1, round(e['w'] / R)))
    if e['c'] in ('trunk', 'primary', 'tertiary', 'secondary'): dm.line(T(e['p']), fill=255, width=max(1, round(e['w'] / R)))
rl = canvas(); d2 = ImageDraw.Draw(rl)
for r in rails: d2.line(T(r['p']), fill=255, width=3)
road = np.asarray(rd) > 0; rail = np.asarray(rl) > 0; dmain = ndi.distance_transform_edt(np.asarray(mainr) == 0) * R
bm = canvas(); d = ImageDraw.Draw(bm); 
for g in bid.values(): d.polygon(T(g), fill=255)
bmask = np.asarray(bm) > 0; dens = ndi.gaussian_filter(bmask.astype(np.float32), 22)
def smp(a, x, z): return a[min(max(int((z - Z0) / R), 0), RH - 1), min(max(int((x - X0) / R), 0), RW - 1)]
B = []
for e in blds:
    t = e['tags']
    if e['type'] != 'way' or not e.get('geometry') or e['id'] in drop: continue
    g = P(e['geometry'])
    if math.dist(g[0], g[-1]) < .05: g = g[:-1]
    g = [p for i, p in enumerate(g) if math.dist(p, g[i - 1]) > .15]
    if len(g) < 3 or not all(inside(p, 20) for p in g): continue
    A = sum(g[i][0] * g[(i + 1) % len(g)][1] - g[(i + 1) % len(g)][0] * g[i][1] for i in range(len(g))) / 2
    if abs(A) < 7: continue
    if A < 0: g = g[::-1]
    A = abs(A); o = obb(g + [g[0]]); cx, cz = o[0], o[1]
    if smp(sea, cx, cz) : continue
    if any(math.hypot(cx - hero[k]['x'], cz - hero[k]['z']) < r for k, r in (('kali', 13), ('bhe_river', 14), ('walukarama', 11), ('kande_gate', 9), ('wanawasa', 14), ('shrine1', 3), ('shrine2', 3), ('shrine3', 3), ('shrine4', 3))): continue
    B.append(dict(g=g, A=A, o=o, t=t, id=e['id'], c=(cx, cz)))
# real names, each on the building it belongs to (tools/names.py, hand check in tools/review.py)
PUB = {'police', 'school', 'hospital', 'bank', 'cinema', 'place_of_worship', 'post_office', 'college', 'university', 'townhall', 'fuel'}
public = {e['id'] for e in shopnames.load('named.json')['elements'] if e['type'] == 'way' and (e['tags'].get('amenity') in PUB or e['tags'].get('building') in ('school', 'hospital', 'church', 'mosque', 'temple'))}
found = {}
for r in shopnames.assign([(b['id'], b['g'] + [b['g'][0]]) for b in B], public): found.setdefault(r['b'], []).append(r)
signs, sidx, boards = [], {}, []
# without a known name a road-side building counts as a shop only where named shops stand close by; elsewhere most are homes
shopat = [b['c'] for b in B if any(q['kind'] not in (7, 8) and 'own' not in q for q in found.get(b['id'], []))]; SA = np.array(shopat)
def busy(x, z): return np.hypot(SA[:, 0] - x, SA[:, 1] - z).min() < 65
# type: 0 house 1 shop 2 commercial/apartment 3 hotel 4 shed 5 long hall (school, factory) 6 plain temple/monastery house
buf = bytearray(); cnt = {}
for i, b in enumerate(B):
    r1, r2 = rnd(b['id']), rnd(str(b['id']) + 'q'); cx, cz = b['c']; A = b['A']; t = b['t']; ty = t.get('building'); dn = float(smp(dens, cx, cz)); dmn = float(smp(dmain, cx, cz)); nam = found.get(b['id'], []); kinds = [q['kind'] for q in nam]; sg_ = bool(nam)
    fill = A / max(1, b['o'][3] * b['o'][4])
    if ty == 'hotel' or t.get('tourism') in ('hotel', 'guest_house'): k = 3
    elif kinds and all(q == 7 for q in kinds): k = 0 if A < 190 and all(re.search(r'villa|bungalow|guest|cottage|house|lodge|place|walauwa', q['n'], re.I) for q in nam) else 3
    elif sg_ and A > 150 and all(q in (3, 8, 9) for q in kinds): k = 5
    elif A < 26 and not sg_: k = 4
    elif sg_ or (dmn < 17 and dn > .2 and (r1 < .3 or busy(cx, cz))): k = 1 if A < 420 else 2
    elif ty in ('commercial', 'retail', 'apartments') : k = 2
    elif ty == 'industrial' or A > 520 or (max(b['o'][3], b['o'][4]) > 30 and A > 220): k = 5
    else: k = 0
    lv = t.get('building:levels'); lv = int(lv) if lv and lv.isdigit() and lv != '0' else None
    if not lv: lv = {0: 1 if (A < 90 or r1 < .55) else 2, 1: 1 if r1 < .22 else (2 if r1 < .8 else 3), 2: 2 + (r1 > .45) + (r1 > .85), 3: 2 + (A > 300) + (r1 > .6), 4: 1, 5: 1 + (r1 > .72)}[k]
    if any('own' in q for q in nam): lv = 1   # its real height is not known yet
    # roof: 0 flat+parapet 1 hip tiles 2 gable tiles 3 gable sheet 4 lean-to sheet
    if fill < .7: rf = 0 if k in (1, 2, 3) or lv > 2 else (1 if fill > .6 else 0)
    elif k == 0: rf = 1 if r2 < .5 else 2 if r2 < .76 else 3 if r2 < .93 else 0
    elif k == 1: rf = 0 if (r2 < .55 or lv > 2) else 3 if r2 < .82 else 2
    elif k == 2: rf = 0
    elif k == 3: rf = 1 if r2 < .6 else 0
    elif k == 4: rf = 4
    else: rf = 3 if r2 < .6 else 2
    # front = edge whose outside is closest to a road
    best, fr = 1e9, 0
    droad = None; g = b['g']
    for j in range(len(g)):
        p, q = g[j], g[(j + 1) % len(g)]; L = math.dist(p, q)
        if L < 2.5: continue
        mx, mz = (p[0] + q[0]) / 2, (p[1] + q[1]) / 2; nx, nz = (q[1] - p[1]) / L, -(q[0] - p[0]) / L
        v = min(((s if (smp(dmain, mx + nx * s, mz + nz * s) < 3 if dmn < 25 else smp(road, mx + nx * s, mz + nz * s)) else 99) for s in (3, 6, 9, 13, 18)), default=99) - min(L, 12) * .12
        if any('own' in m for m in nam): v = smp(dmain, mx + nx * 8, mz + nz * 8) - min(L, 12)   # no road close by: the long side towards the main road
        if v < best: best, fr = v, j
    nv = min(len(g), 40); g = g[:nv]; cnt[(k, rf)] = cnt.get((k, rf), 0) + 1
    buf += struct.pack('<BBBBBBhhhhhH', k, lv, rf, int(r1 * 255), fr if fr < nv else 0, nv, -1, round(cx * 5), round(cz * 5), round(b['o'][2] * 10000), 0, 0)
    fr = fr if fr < nv else 0; p, q = g[(fr + 1) % len(g)], g[fr]; L = math.dist(p, q)
    for m in nam:
        s_ = (m['n'], m['si'], m['kind'])
        if s_ not in sidx: sidx[s_] = len(signs); signs.append(list(s_))
        t_ = .5 if m['area'] else min(1, max(0, ((m['x'] - p[0]) * (q[0] - p[0]) + (m['z'] - p[1]) * (q[1] - p[1])) / (L * L))); boards.append([i, sidx[s_], round(t_, 2)])
    buf += struct.pack('<HH', round(b['o'][3] * 100), round(b['o'][4] * 100))
    for x, z in g: buf += struct.pack('<hh', max(-32767, min(32767, round((x - round(cx * 5) / 5) * 100))), max(-32767, min(32767, round((z - round(cz * 5) / 5) * 100))))
save(OUT + 'buildings.b64.json', struct.pack('<I', len(B)) + buf)
print('buildings', len(B), 'bytes', len(buf), 'signs', len(signs), 'boards', len(boards), cnt)

# ---------- ground cover ----------
def cover(f, width=0):
    im = canvas(); dr = ImageDraw.Draw(im)
    for e in ways:
        if f(e['tags']):
            g = T(P(e['geometry']))
            if len(g) > 2: dr.polygon(g, fill=255)
    return np.asarray(im) > 0
wood = cover(lambda t: t.get('natural') in ('wood', 'scrub') or t.get('landuse') in ('forest', 'orchard')); beach = cover(lambda t: t.get('natural') == 'beach')
paddy = cover(lambda t: t.get('landuse') == 'farmland'); wet = cover(lambda t: t.get('natural') == 'wetland'); pitch = cover(lambda t: t.get('leisure') in ('pitch', 'park', 'garden', 'playground') or t.get('landuse') in ('grass', 'recreation_ground') or t.get('natural') == 'grassland')
rock = cover(lambda t: t.get('natural') == 'bare_rock')
sand = np.clip(np.maximum(beach * 1.0, np.clip(1.15 - dsea / 42, 0, 1)), 0, 1) * ~water
sand = ndi.gaussian_filter(sand.astype(np.float32), 2)
dirt = np.clip(dens * 1.5 + ndi.gaussian_filter((road | bmask).astype(np.float32), 3) * .55 + ndi.gaussian_filter(rail.astype(np.float32), 3), 0, 1) * ~pitch
hero['pond'] = dict(x=-2685, z=-3236.5, a=0, w=24, l=20)
EXTRA = [('pond', 19), ('abrar', 30), ('aalim', 24), ('aalim_dome', 16), ('aalim_tower', 14), ('zahira', 16), ('cinema', 18), ('complex', 18), ('fishmarket', 22), ('singharaja', 22), ('busstand', 24), ('ioc', 20), ('ioc_dharga', 20), ('ceypetco', 14), ('yaseer', 18), ('mosque2', 15), ('furkhan', 16), ('musthafa', 22), ('hajiar', 20), ('jeelani_stupa', 9), ('shrine1', 6), ('shrine2', 6), ('shrine3', 6), ('shrine4', 6)]
for k_, v in temples.items():
    for j_, o in enumerate(v): hero[f't_{k_}_{j_}'] = o; EXTRA.append((f't_{k_}_{j_}', max(o['w'], o['l']) * .62 + 5))
# swept sand courtyards around the temples, mosques, church and kovil
for k_, r_ in (('kande_statue', 34), ('kande_stupa', 30), ('kande_bo', 30), ('kande_image', 30), ('kande_gate', 16), ('kande_hall', 26), ('grand_mosque', 30), ('church', 22), ('meera_mosque', 34), ('kali', 18), ('gal_stupa', 24), ('gal_image', 22), ('walukarama', 20), ('wanawasa', 20), ('benvehera', 20), ('seen_mosque', 18), *EXTRA):
    o = hero[k_]; yy, xx = np.ogrid[:RH, :RW]; dirt = np.maximum(dirt, np.clip((r_ - np.hypot(yy * R + Z0 - o['z'], xx * R + X0 - o['x'])) / 7, 0, .93))
g = lambda a, s=2: np.clip(ndi.gaussian_filter(a.astype(np.float32), s), 0, 1)
k = MC // R; ds_ = lambda a: a.reshape(RH // k, k, RW // k, k).mean((1, 3))
m1 = np.stack([np.clip(128 + ds_(sdf) * 2, 0, 255), ds_(dirt) * 255, ds_(g(wood)) * 255], -1).round().astype(np.uint8)
m2 = np.stack([ds_(sand) * 255, ds_(g(paddy | wet)) * 255, ds_(g(river, 6)) * 255], -1).round().astype(np.uint8)
Image.fromarray(m1).save(OUT + 'mask1.png', optimize=True); Image.fromarray(m2).save(OUT + 'mask2.png', optimize=True)

# ---------- trees ----------
rng = np.random.default_rng(7)
block = ndi.binary_dilation(bmask, iterations=1) | ndi.binary_dilation(road, iterations=1) | ndi.binary_dilation(rail, iterations=2) | water | rock
for k_, r_ in (('kande_statue', 30), ('kande_stupa', 14), ('kande_bo', 14), ('kande_image', 18), ('grand_mosque', 30), ('church', 24), ('meera_mosque', 34), ('kali', 16), ('gal_stupa', 14), ('gal_image', 16), ('gal_image2', 12), ('bhe_stupa', 12), ('kande_gate', 12), ('walukarama', 12), ('wanawasa', 16), ('benvehera', 14), ('seen_mosque', 16), ('bhe_river', 14), ('kande_hall', 16), *EXTRA):
    o = hero[k_]; i0, j0 = int((o['z'] - Z0) / R), int((o['x'] - X0) / R); q = int(r_ // R); yy, xx = np.ogrid[-q:q + 1, -q:q + 1]; block[i0 - q:i0 + q + 1, j0 - q:j0 + q + 1] |= yy * yy + xx * xx <= q * q
prob = np.full((RH, RW), .0205, np.float32); prob[wood] = .062; prob[paddy | wet] = .0012; prob[pitch] = .0015; prob = prob * np.clip(1.25 - dens * 2.2, .22, 1)
prob = np.where((sand > .4), .0006, prob); prob = np.where((dsea > 34) & (dsea < 62) & ~sea, .016, prob)
bank = (sdf > 1) & (sdf < 9) & (dsea > 160); prob = np.where(bank, .05, prob); prob[block] = 0
hit = np.argwhere(rng.random((RH, RW)) < prob); rng.shuffle(hit)
tb = bytearray(); tc = {}; grid = {}
for i, j in hit:
    x = X0 + (j + rng.random()) * R; z = Z0 + (i + rng.random()) * R
    ck = (int(x // 3.4), int(z // 3.4)); 
    if ck in grid: continue
    grid[ck] = 1; r = rng.random()
    if bank[i, j] and r < .72: ty = 4
    elif dsea[i, j] < 90: ty = 0
    elif wood[i, j]: ty = 1 if r < .62 else 0 if r < .85 else 3
    else: ty = 0 if r < .5 else 1 if r < .74 else 2 if r < .89 else 3
    tb += struct.pack('<hhBB', round(x * 5), round(z * 5), ty, int(rng.random() * 255)); tc[ty] = tc.get(ty, 0) + 1
save(OUT + 'trees.b64.json', tb); print('trees', len(tb) // 6, tc)

# ---------- json ----------
q = lambda pts: [round(c, 1) for p in pts for c in p]
poi = []
for e in base:
    t = e.get('tags', {}); 
    if e['type'] == 'node' and t.get('name') and t.get('place'): x, z = ll(e['lat'], e['lon']); poi.append([t['name'], t['place'], round(x), round(z)])
areas = [dict(c='pitch', p=q(P(e['geometry']))) for e in ways if e['tags'].get('leisure') == 'pitch']
J = dict(world=[X0, Z0, W, H, CELL, MC], names=names, signs=signs, boards=boards, temples=list(temples), hero=hero, poi=poi, pools=[q(g_) for g_ in pools if all(inside(p) for p in g_)], areas=areas,
         rocks=[q(P(e['geometry'])) for e in ways if e['tags'].get('natural') == 'bare_rock'],
         piers=[q(P(e['geometry'])) for e in ways if e['tags'].get('man_made') == 'pier'], platforms=[q(P(e['geometry'])) for e in ways if e['tags'].get('railway') == 'platform'],
         roads=[dict(c=e['c'], w=e['w'], n=e['n'], b=e['b'], o=e['o'], s=e['s'], a=e['a'], z=e['z'], p=q(e['p'])) for e in edges], rails=[dict(p=q(r['p']), b=r['b'], m=r['m']) for r in rails])
json.dump(J, open(OUT + 'map.json', 'w', encoding='utf8'), ensure_ascii=False, separators=(',', ':'))
print('roads', len(edges), 'nodes', len(nodes), 'rails', len(rails), 'height', h.min(), h.max()); print(json.dumps(hero))
