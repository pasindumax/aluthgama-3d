#!/usr/bin/env python3
"""Works out which real building carries which real name. Sources: OpenStreetMap (named building outlines, then named points) and Overture places.
Result: a list of boards (building id, name, category, x, z, source). A name is used only when its pin lies in or right beside a building."""
import json, math, re, os, collections
from review import dropped, OWN, ADD, NEW, MOVE, SKIPCAT, SI, kind
RAW = os.path.dirname(os.path.abspath(__file__)) + '/raw/'
KX, KZ = math.cos(math.radians(6.434)) * 111320, 110574
ll = lambda la, lo: ((lo - 80) * KX, (6.434 - la) * KZ)
load = lambda f: json.load(open(RAW + f, encoding='utf8'))
def centre(e):
    if 'lat' in e: return ll(e['lat'], e['lon'])
    g = [ll(p['lat'], p['lon']) for p in (e.get('geometry') or [p for m in e.get('members', []) for p in m.get('geometry', []) or []]) if p]
    return (sum(p[0] for p in g) / len(g), sum(p[1] for p in g) / len(g)) if g else None
def dist_poly(x, z, g):
    """0 inside, else metres to the outline"""
    ins, best = False, 1e9
    for i in range(len(g)):
        (ax, az), (bx, bz) = g[i - 1], g[i]
        if (az > z) != (bz > z) and x < (bx - ax) * (z - az) / (bz - az) + ax: ins = not ins
        dx, dz = bx - ax, bz - az; q = dx * dx + dz * dz; t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / q)) if q else 0
        best = min(best, math.hypot(x - ax - t * dx, z - az - t * dz))
    return 0 if ins else best
class Buildings:
    def __init__(s, items):                       # items: (id, polygon)
        s.g = dict(items); s.grid = collections.defaultdict(set)
        for i, g in s.g.items():
            for cx in range(int(min(p[0] for p in g) // 40), int(max(p[0] for p in g) // 40) + 1):
                for cz in range(int(min(p[1] for p in g) // 40), int(max(p[1] for p in g) // 40) + 1): s.grid[cx, cz].add(i)
    def near(s, x, z, r):
        c = {i for a in (-1, 0, 1) for b in (-1, 0, 1) for i in s.grid.get((int(x // 40) + a, int(z // 40) + b), ())}
        return sorted((d, i) for i in c for d in [dist_poly(x, z, s.g[i])] if d <= r)
# not a shop or office board: private people, streets, adverts, web pages, toilets, trips
BAD = re.compile(r'\d{5}|https?:|www\.|\.com|\.lk\b|@|\bfan\b|official|lover|club of|page$|\bhome\b(?! ?(stay|appl|need|cent|decor))|\bhouse$|\bsex|\bmassage|\btest\b|friends|\bboys\b|\bgirls\b|batch|\bdj\b|unknown|toilet|\btours?\b|\btaxi|cab service|\btransport|online|private residen|residence$|\broad$|junction$|\bmawatha$|\blane$|beach$|^sri lanka|^srilanka|bus stop|boat (ride|safari|trip)|river safari|safari|watersport tour|travel guide|excursion|photograph(er|y)$', re.I)
FOREIGN = re.compile(r'[^\u0000-\u024f\u0d80-\u0dff\u2010-\u2030]')
FIX = {'Cargrill': 'Cargills', 'Smpath': 'Sampath', "Peoples'": "People's", 'Peoples Bank': "People's Bank", 'Resturant': 'Restaurant', 'Restaurent': 'Restaurant', 'Pharmecy': 'Pharmacy', 'Jewelery': 'Jewellery', 'Bakary': 'Bakery', 'LANKA LOC': 'Lanka IOC', 'Buisness': 'Business', 'Electonic': 'Electronic', 'Saloon ': 'Salon '}
def clean(n):
    n = re.sub(r'\s+', ' ', n).strip(' -–|,.')
    n = re.sub(r'\s*[,|]\s*(aluthgama|bentota|beruwala|dharga ?town|sri lanka|kalutara).*$', '', n, flags=re.I)
    n = re.sub(r'\s*[-–(]\s*(aluthgama|aluthgam|bentota|beruwala|dharga ?town|sri lanka)\)?$', '', n, flags=re.I)
    for a, b in FIX.items(): n = n.replace(a, b)
    return n.strip()
norm = lambda n: re.sub(r'(pvt|private|ltd|limited|the|and|sri ?lanka|aluthgama|bentota|dharga ?town|beruwala|[^a-z0-9\u0d80-\u0dff])', '', n.lower())
KEYS = 'shop amenity tourism office craft leisure healthcare building'.split()
SKIP = {'place_of_worship', 'parking', 'toilets', 'bench', 'shelter', 'grave_yard', 'waste_basket', 'swimming_pool', 'pitch', 'bus_stop', 'monastery', 'attraction', 'viewpoint', 'beach_resort_area', 'ferry_terminal', 'park', 'artwork', 'taxi', 'drinking_water', 'vending_machine'}
def osm():
    for e in load('named.json')['elements']:
        t = e.get('tags', {}); n = t.get('name:en') if t.get('name') and FOREIGN.search(t['name']) else t.get('name') or t.get('name:en') or t.get('brand')
        if not n or t.get('highway') or t.get('railway') or t.get('waterway') or t.get('boundary') or t.get('type') == 'route' or t.get('place'): continue
        cat = next((t[k] for k in KEYS if t.get(k) and t[k] != 'yes'), 'shop' if t.get('shop') else 'office' if t.get('office') else '')
        if not cat or cat in SKIP or t.get('religion'): continue
        c = centre(e)
        if c: yield dict(n=clean(n), si=t.get('name:si'), cat=cat, x=c[0], z=c[1], way=e['id'] if e['type'] == 'way' and 'building' in t else None, src='osm', area=e['type'] != 'node', addr=(t.get('addr:housenumber') or '') + ' ' + (t.get('addr:street') or ''))
def own():
    for n, la, lo, cat in OWN: x, z = ll(la, lo); yield dict(n=n, si=None, cat=cat, x=x, z=z, way=None, src='osm', area=True, addr='', own=1)
def overture(minc=.5):
    P = load('places.json'); at = collections.Counter()
    for r in P: at[round(r['bbox']['xmin'], 5), round(r['bbox']['ymin'], 5)] += 1
    for r in P:
        n = (r.get('names') or {}).get('primary') or ''; cat = r.get('basic_category') or ''
        if (r['confidence'] < minc and clean(n) not in ADD) or at[round(r['bbox']['xmin'], 5), round(r['bbox']['ymin'], 5)] > 2: continue
        x, z = ll(r['bbox']['ymin'], r['bbox']['xmin']); yield dict(n=clean(n), si=None, cat=cat, x=x, z=z, way=None, src='ov', area=False, conf=round(r['confidence'], 2), addr=((r.get('addresses') or [{}])[0].get('freeform') or ''))
def assign(items, public=()):
    """items: (id, polygon) of ordinary buildings → boards. public: schools, banks, police …: a pin that is only beside one of these belongs to the next building"""
    B = Buildings(items); out, seen = [], collections.defaultdict(list)
    for r in sorted([*own(), *osm(), *overture()], key=lambda r: (r['src'] == 'ov', not r['way'], -r.get('conf', 1))):
        n = r['n']
        if r['cat'] in SKIPCAT or r['cat'].endswith('place_of_worship') or dropped(n, r['x'], r['z']): continue
        fixed = n in NEW or 'own' in r; n, _, si = NEW.get(n, n).partition(' | '); si = si or SI.get(n) or r['si'] or ''
        if not fixed and (not 3 <= len(n) <= 40 or BAD.search(n) or FOREIGN.search(n)): continue
        k = norm(n) or n
        if any(math.dist((r['x'], r['z']), q) < 450 for q in seen[k]): continue
        way = MOVE.get(n) or r['way']
        if way in B.g: hit = (0, way)
        else:
            c = [q for q in B.near(r['x'], r['z'], 14 if r['src'] == 'osm' else 16 if r['n'] in ADD else 9) if q[0] == 0 or r['src'] == 'osm' or q[1] not in public]; hit = c[0] if c else None
        if not hit: continue
        seen[k].append((r['x'], r['z'])); out.append(dict(r, n=n, si=si, kind=kind(n, r['cat']), b=hit[1], d=round(hit[0], 1)))
    return out
if __name__ == '__main__':
    B = [(e['id'], [ll(p['lat'], p['lon']) for p in e['geometry']]) for e in load('full.json')['elements'] if e['type'] == 'way' and e.get('geometry')]
    R = assign(B); print(len(R), collections.Counter(r['src'] for r in R), 'buildings', len({r['b'] for r in R}))
    for r in sorted(R, key=lambda r: (r['cat'], r['n'])): print(r['src'], r.get('conf', ''), r['b'] % 100000, r['d'], (round(r['x']), round(r['z'])), r['n'], '|', r['kind'], r['cat'], '|', r['addr'].strip(), '|', r['si'] or '')
