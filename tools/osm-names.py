#!/usr/bin/env python3
"""Real shops, cafes and hotels from OpenStreetMap, each at the nearest street wall of the two lists: python3 tools/osm-names.py
Writes references/fronts/osm-names.json: wall key -> [[name, kind, metres from the left end of the wall, metres off the wall, house number, street]]. (c) OpenStreetMap contributors, ODbL."""
import json, math, os, sys, urllib.parse, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import front_photos as fp
W = fp.walls(); f = fp.RAW + 'osm-shops.json'
if not os.path.exists(f):
    pts = [w['at'] for w in W]; s, n, w, e = min(p[0] for p in pts), max(p[0] for p in pts), min(p[1] for p in pts), max(p[1] for p in pts); box = f'({s-.0005:.5f},{w-.0005:.5f},{n+.0005:.5f},{e+.0005:.5f})'
    q = f'[out:json][timeout:90];(nwr["shop"]["name"]{box};nwr["amenity"~"^(cafe|bar|restaurant|fast_food|pub|bank|pharmacy|theatre|cinema|nightclub|parking|post_office|clinic|ice_cream)$"]{box};nwr["tourism"~"^(hotel|hostel|museum)$"]["name"]{box};nwr["office"]["name"]{box};);out center tags;'
    for host in ('https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter'):
        try: b = urllib.request.urlopen(urllib.request.Request(host, urllib.parse.urlencode({'data': q}).encode(), {'User-Agent': 'facade-measure/1.0'}), timeout=100, context=fp.TLS).read(); json.loads(b); open(f, 'wb').write(b); break
        except Exception as x: print(host, x)
E = json.load(open(f))['elements']; out = {}; far = 0; cells = {}
for w in W:
    for i in range(int(min(w['A'][0], w['B'][0]) // 25) - 1, int(max(w['A'][0], w['B'][0]) // 25) + 2):
        for j in range(int(min(w['A'][1], w['B'][1]) // 25) - 1, int(max(w['A'][1], w['B'][1]) // 25) + 2): cells.setdefault((i, j), []).append(w)
for o in E:
    c = o.get('center') or o; t = o['tags']; x, z = fp.project(c['lat'], c['lon']); best = None
    for w in cells.get((x // 25, z // 25), []):
        n = math.radians(w['facing']); rx, rz = -math.cos(n), -math.sin(n); A, B = w['A'], w['B']; left = A if (B[0] - A[0]) * rx + (B[1] - A[1]) * rz > 0 else B
        s = (x - left[0]) * rx + (z - left[1]) * rz; d = -((x - left[0]) * math.sin(n) - (z - left[1]) * math.cos(n)); out_ = max(0, -s, s - w['width'])
        if d < -3 or d > 14: continue
        q = math.hypot(out_, d)
        if best is None or q < best[0]: best = (q, w['key'], s, d)
    if not best or best[0] > 12: far += 1; continue
    out.setdefault(best[1], []).append([t.get('name', ''), t.get('shop') or t.get('amenity') or t.get('tourism') or t.get('office'), round(best[2], 1), round(best[3], 1), t.get('addr:housenumber', ''), t.get('addr:street', '')])
for v in out.values(): v.sort(key=lambda r: r[2])
json.dump(out, open(fp.OUT + 'osm-names.json', 'w'), ensure_ascii=False, indent=0); print(len(E), 'places,', sum(map(len, out.values())), 'laid at', len(out), 'walls;', far, 'elsewhere')
