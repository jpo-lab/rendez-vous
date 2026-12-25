#!/usr/bin/env python3
"""Open street photos (Panoramax) of the fronts in references/fronts/list.json, laid square to each wall.
  python3 tools/front_photos.py meta              asks Panoramax which photos exist along the route (no pictures)
  python3 tools/front_photos.py pick              chooses the best two for every wall, writes references/fronts/photos.json, prints the coverage (--new: only for walls without a choice)
  python3 tools/front_photos.py fetch             downloads the small version of the chosen photos, about 0.3 MB each
  python3 tools/front_photos.py sheet KEY [...]   downloads the small versions and lays each wall out with a grid in metres
  python3 tools/front_photos.py page STRETCH N    four walls of a stretch on one page, with their facts
  python3 tools/front_photos.py save STRETCH <<'E' adds the records given on standard input as JSON, then checks
  python3 tools/front_photos.py check STRETCH     looks for mistakes in src/fronts/STRETCH.json
Photos are for looking only: none of their pixels go into the game. Working copies: data/raw/references/fronts/ (not in Git)."""
import http.client, json, math, os, re, ssl, sys, threading, time, urllib.error, urllib.parse, urllib.request, concurrent.futures as cf
import numpy as np
from PIL import Image, ImageDraw
TLS = ssl.create_default_context(cafile='/etc/ssl/cert.pem') # the Mac's own list of certificates
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); RAW = ROOT + '/data/raw/references/fronts/'; OUT = ROOT + '/references/fronts/'
LAT0, LON0 = 48.876, 2.31; R = math.radians(LAT0)
KZ = 111132.92 - 559.82 * math.cos(2 * R) + 1.175 * math.cos(4 * R); KX = 111412.84 * math.cos(R) - 93.5 * math.cos(3 * R) + 0.118 * math.cos(5 * R)
project = lambda lat, lon: ((lon - LON0) * KX, -(lat - LAT0) * KZ); unproject = lambda x, z: (LAT0 - z / KZ, LON0 + x / KX)
walls = lambda: json.load(open(OUT + 'list.json')) + (json.load(open(OUT + 'list-more.json')) if os.path.exists(OUT + 'list-more.json') else [])
def get(url, timeout=60):
    for k in range(8):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'facade-measure/1.0'}), timeout=timeout, context=TLS).read()
        except urllib.error.HTTPError as e: # 429: asked too fast; wait as long as the service says
            if e.code not in (429, 502, 503, 504) or k == 7: raise
            time.sleep(max(int(e.headers.get('Retry-After') or 0), 5 * (k + 1)))
        except (urllib.error.URLError, TimeoutError):
            if k == 7: raise
            time.sleep(3)
def meta():
    T = 110; tiles = set(); os.makedirs(RAW + 'tiles', exist_ok=True)
    for w in walls():
        n = math.radians(w['facing']); mx, mz = (w['A'][0] + w['B'][0]) / 2, (w['A'][1] + w['B'][1]) / 2
        for d in (6, 18, 30): x, z = mx + math.sin(n) * d, mz - math.cos(n) * d; tiles.add((math.floor(x / T), math.floor(z / T)))
    found = {}; full = []
    def one(t):
        file = RAW + f'tiles/{T}_{t[0]}_{t[1]}.json'
        if os.path.exists(file): return t, json.load(open(file))
        x0, z0 = t[0] * T, t[1] * T; n, we = unproject(x0, z0); s, e = unproject(x0 + T, z0 + T)
        fs = json.loads(get(f'https://api.panoramax.xyz/api/search?bbox={we:.6f},{s:.6f},{e:.6f},{n:.6f}&limit=1000'))['features']; json.dump(fs, open(file, 'w')); time.sleep(0.4); return t, fs
    print(len(tiles), 'areas to ask for', flush=True)
    with cf.ThreadPoolExecutor(2) as ex:
        for t, fs in ex.map(one, sorted(tiles)):
            if len(fs) >= 1000: full.append(t)
            for f in fs:
                p = f['properties']; io = p.get('pers:interior_orientation') or {}; dims = io.get('sensor_array_dimensions') or [0, 0]; az = p.get('view:azimuth')
                if az is None or not io.get('field_of_view'): continue
                lon, lat = f['geometry']['coordinates'][:2]; x, z = project(lat, lon)
                found[f['id']] = dict(id=f['id'], x=round(x, 2), z=round(z, 2), az=az, fov=io['field_of_view'], dims=dims, date=p['datetime'][:10], by=p.get('geovisio:producer'), lic=p.get('license'), survey='imajbox' in (io.get('camera_model') or '').lower(), cam=io.get('camera_model'), sd=f['assets']['sd']['href'], hd=f['assets']['hd']['href'])
    os.makedirs(RAW, exist_ok=True); json.dump(list(found.values()), open(RAW + 'meta.json', 'w')); print(len(tiles), 'tiles,', len(found), 'photos,', len(full), 'tiles cut off at 1000')
    kinds = {}
    for p in found.values(): k = (p['by'], p['fov'] == 360, p['cam'], p['date'][:7]); kinds[k] = kinds.get(k, 0) + 1
    for k, n in sorted(kinds.items(), key=lambda q: -q[1])[:25]: print(n, k)
EYE = {'imajbox': 2.5, 'walk': 1.8} # metres above the street: the survey car's camera, a phone or a stick
def load():
    ps = json.load(open(RAW + 'meta.json')); segs = np.array(json.load(open(RAW + 'walls.json'))); return ps, segs
def clear(px, pz, qx, qz, segs): # nothing built between the camera and the wall
    c = lambda ax, az, bx, bz, x, z: (bx - ax) * (z - az) - (bz - az) * (x - ax)
    a = c(px, pz, qx, qz, segs[:, 0], segs[:, 1]) * c(px, pz, qx, qz, segs[:, 2], segs[:, 3]) < 0
    b = c(segs[:, 0], segs[:, 1], segs[:, 2], segs[:, 3], px, pz) * c(segs[:, 0], segs[:, 1], segs[:, 2], segs[:, 3], qx, qz) < 0
    return not (a & b).any()
reach = lambda w: 45 if w['away'] < 60 else 120 # houses behind the gardens of Avenue Foch are only seen from afar
def rank(w, ps, segs, near):
    """Photos by how much of the wall they show, how squarely and how closely; winter ones first, when the trees are bare."""
    n = math.radians(w['facing']); nx, nz = math.sin(n), -math.cos(n); A, B = w['A'], w['B']; out = []
    for i in near:
        p = ps[i]; d = (p['x'] - A[0]) * nx + (p['z'] - A[1]) * nz
        if d < 3 or d > reach(w): continue
        seen = 0; dens = 0; N = 9
        for k in range(N): # nine upright strips of the wall
            t = (k + 0.5) / N; x, z = A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t; vx, vz = x - p['x'], z - p['z']; L = math.hypot(vx, vz); sq = d / L
            if sq < 0.3: continue
            rel = (math.degrees(math.atan2(vx, -vz)) - p['az'] + 540) % 360 - 180
            if p['fov'] < 360:
                if abs(rel) > p['fov'] / 2 - 2: continue
                f = p['dims'][0] / 2 / math.tan(math.radians(p['fov'] / 2)); top = p['dims'][1] / 2 / f * L * math.cos(math.radians(rel)); tall = min(1, (top + 2.5) / w['height'])
                ppm = f / (L * math.cos(math.radians(rel))) * sq
            else: tall = 1; ppm = p['dims'][0] / (2 * math.pi) / L * sq
            if not clear(p['x'], p['z'], x + nx * 0.4, z + nz * 0.4, segs): continue
            seen += tall / N; dens += min(1, ppm / 45) * tall / N
        if seen > 0.12: out.append((seen + 0.6 * dens + (0.12 if p['survey'] else 0) - (0.35 if d > 28 else 0) + (0.25 if p['date'][5:7] in ('11', '12', '01', '02', '03') else 0), round(seen, 2), round(d, 1), i))
    return sorted(out, reverse=True)
def pick():
    ps, segs = load(); P = np.array([[p['x'], p['z']] for p in ps]); mid = (segs[:, :2] + segs[:, 2:]) / 2; res = json.load(open(OUT + 'photos.json')) if '--new' in sys.argv else {}; tally = [0, 0, 0]; low = {}
    for w in walls():
        if res.get(w['key']): continue # pick --new: only the walls that have no choice yet
        mx, mz = (w['A'][0] + w['B'][0]) / 2, (w['A'][1] + w['B'][1]) / 2; r = reach(w) + w['width'] / 2
        near = np.nonzero(np.hypot(P[:, 0] - mx, P[:, 1] - mz) < r)[0]; sg = segs[np.hypot(mid[:, 0] - mx, mid[:, 1] - mz) < r + 30]
        c = rank(w, ps, sg, near); best = []
        for q in c: # one from each side of the front, or a close one and a far one: what hides behind a tree in one shows in the other
            if all(math.hypot(ps[q[3]]['x'] - ps[o[3]]['x'], ps[q[3]]['z'] - ps[o[3]]['z']) > 5 for o in best): best.append(q)
            if len(best) == 2: break
        res[w['key']] = [dict(id=ps[q[3]]['id'], seen=q[1], away=q[2]) for q in best]; s = best[0][1] if best else 0
        k = 0 if s >= 0.75 else 1 if s >= 0.35 else 2; tally[k] += 1; e = low.setdefault(w['street'] or '(no name)', [0, 0, 0]); e[k] += 1
    json.dump(res, open(OUT + 'photos.json', 'w'), indent=0); print('walls with most of the front in one photo', tally[0], '| part of it', tally[1], '| none', tally[2])
    for k, e in sorted(low.items(), key=lambda q: -sum(q[1])): print(k[:36].ljust(36), *(str(v).rjust(4) for v in e))
LINE = threading.local() # one open connection per worker and host: a new one for every photo costs two seconds
def line(url):
    u = urllib.parse.urlparse(url); lines = LINE.__dict__.setdefault('lines', {})
    for k in range(4):
        c = lines.get(u.netloc) or http.client.HTTPSConnection(u.netloc, timeout=40, context=TLS); lines[u.netloc] = c
        try:
            c.request('GET', u.path, headers={'User-Agent': 'facade-measure/1.0'}); a = c.getresponse(); b = a.read()
            if a.status == 200: return b
            if a.status not in (429, 500, 502, 503, 504): raise OSError(f'{a.status} for {url}')
            time.sleep(4 * (k + 1))
        except (http.client.HTTPException, TimeoutError, ConnectionError, ssl.SSLError): c.close(); lines.pop(u.netloc, None); time.sleep(1)
    raise OSError('no answer for ' + url)
def ready(ids, ps, size='sd'): # six at a time, like a web page
    def one(i):
        try: picture(ps[i], size, False)
        except OSError as e: print(e, file=sys.stderr)
    with cf.ThreadPoolExecutor(6) as ex: list(ex.map(one, ids))
def picture(p, size, read=True):
    d = RAW + size + '/'; os.makedirs(d, exist_ok=True); f = d + p['id'] + '.jpg'
    if not os.path.exists(f): b = line(p[size]); open(f + '.part', 'wb').write(b); os.replace(f + '.part', f)
    return np.asarray(Image.open(f).convert('RGB')) if read else None
def flat(w, p, size, ppm, x0, x1, y0, y1, pitch=0.0, roll=0.0, yaw=0.0):
    """The wall seen square on: x metres from its left end as seen from the street, y metres above its foot."""
    im = picture(p, size); H, W = im.shape[:2]; n = math.radians(w['facing']); nx, nz = math.sin(n), -math.cos(n); rx, rz = nz, -nx # to the right along the wall, seen from the street
    A, B = w['A'], w['B']; left = A if (B[0] - A[0]) * rx + (B[1] - A[1]) * rz > 0 else B
    X, Y = np.meshgrid(np.arange(x0, x1, 1 / ppm), np.arange(y1, y0, -1 / ppm)); gx, gz = left[0] + rx * X - p['x'], left[1] + rz * X - p['z']; up = Y - EYE['imajbox' if p['survey'] else 'walk']
    if p['date'] == '2017-11-05' and p['cam'] == 'LG-R105': yaw += 180 # this series is stored facing backwards: compared with 2024 and 2025 photos of the same houses
    a = math.radians(p['az'] + yaw); fwd = gx * math.sin(a) - gz * math.cos(a); right = gx * math.cos(a) + gz * math.sin(a)
    c, s = math.cos(math.radians(pitch)), math.sin(math.radians(pitch)); fwd, up = fwd * c + up * s, up * c - fwd * s
    c, s = math.cos(math.radians(roll)), math.sin(math.radians(roll)); right, up = right * c - up * s, up * c + right * s
    if p['fov'] >= 360: u = (np.arctan2(right, fwd) / (2 * np.pi) + 0.5) * W; v = (0.5 - np.arctan2(up, np.hypot(right, fwd)) / np.pi) * H; ok = np.ones_like(u, bool); u = u % W
    else: f = W / 2 / math.tan(math.radians(p['fov'] / 2)); fz = np.maximum(fwd, 0.05); u = W / 2 + right / fz * f; v = H / 2 - up / fz * f; ok = (fwd > 0.05) & (u >= 0) & (u < W - 1) & (v >= 0) & (v < H - 1)
    u0 = np.clip(u.astype(int), 0, W - 2); v0 = np.clip(v.astype(int), 0, H - 2); fu = np.clip(u - u0, 0, 1)[..., None]; fv = np.clip(v - v0, 0, 1)[..., None]
    o = im[v0, u0] * (1 - fu) * (1 - fv) + im[v0, u0 + 1] * fu * (1 - fv) + im[v0 + 1, u0] * (1 - fu) * fv + im[v0 + 1, u0 + 1] * fu * fv; o[~ok] = 40
    return Image.fromarray(o.astype(np.uint8))
def sheet(keys, size='sd', height=620, game=False, one=None):
    """One picture for each wall: up to two photos laid square to it, side by side, with a grid every metre along and up."""
    ps = {p['id']: p for p in json.load(open(RAW + 'meta.json'))}; res = json.load(open(OUT + 'photos.json')); W = {w['key']: w for w in walls()}; made = []; ready({q['id'] for k in keys for q in res[k][:2]}, ps, size)
    for k in keys:
        w = W[k]; m = 2.5; y1 = w['height'] + 5; ppm = min(height / (y1 + 1), 760 / (w['width'] + 2 * m)); parts = []
        for q in res[k][:2]:
            try: im = flat(w, ps[q['id']], size, ppm, -m, w['width'] + m, -1, y1)
            except OSError: continue # this photo cannot be had
            g = ImageDraw.Draw(im); py = lambda y: (y1 - y) * ppm; px = lambda x: (x + m) * ppm
            for x in (0, w['width']): g.line([(px(x), 0), (px(x), im.height)], fill=(255, 40, 40), width=1)
            for y in range(0, int(y1) + 1): g.line([(0, py(y)), (9 if y % 5 else 22, py(y))], fill=(255, 230, 0), width=1 if y % 5 else 2); (y % 5 == 0) and g.text((24, py(y) - 6), str(y), fill=(255, 230, 0))
            for x in range(0, int(w['width']) + 1): g.line([(px(x), im.height), (px(x), im.height - (8 if x % 5 else 18))], fill=(255, 230, 0), width=1 if x % 5 else 2)
            g.line([(0, py(w['height'])), (im.width, py(w['height']))], fill=(255, 40, 40), width=1); g.text((26, 4), f"{q['id'][:8]} seen {q['seen']} from {q['away']} m", fill=(255, 255, 255)); parts.append(im)
        if not parts: parts.append(Image.new('RGB', (200, int(height)), (40, 40, 40))); ImageDraw.Draw(parts[0]).text((20, 40), 'no photo', fill=(255, 255, 255))
        gf = RAW + 'game/' + k.replace(',', '_') + '.png'
        if game and os.path.exists(gf): i = Image.open(gf).convert('RGB'); i = i.resize((round(i.width * parts[0].height / i.height), parts[0].height)); ImageDraw.Draw(i).text((26, 4), 'THE GAME', fill=(255, 230, 0)); parts.append(i)
        c = Image.new('RGB', (sum(i.width for i in parts) + 6 * (len(parts) - 1), parts[0].height + 18)); x = 0
        for i in parts: c.paste(i, (x, 18)); x += i.width + 6
        ImageDraw.Draw(c).text((4, 3), f"{k}  {w['street']}  km {w['km']} {w['side']}  {w['width']} m wide, {w['height']} m to the eaves, {w['floors']} floors in the game", fill=(255, 255, 255))
        os.makedirs(RAW + 'sheets', exist_ok=True); f = RAW + 'sheets/' + k.replace(',', '_') + '.jpg'; c.save(f, quality=88); made.append(f)
    if one: # all of them on one page, one under the other
        ims = [Image.open(f) for f in made]; c = Image.new('RGB', (max(i.width for i in ims), sum(i.height + 8 for i in ims))); y = 0
        for i in ims: c.paste(i, (0, y)); y += i.height + 8
        c.save(one, quality=88); return [one]
    return made
def section(name): # the walls of one stretch, in the order of the drive, right side then left side
    a = json.load(open(OUT + 'sections.json'))[name]; W = {w['key']: w for w in walls()}; return [W[k] for k in a]
PER = 4
def batch(name, n):
    L = section(name); part = L[(n - 1) * PER:n * PER]; ids = {}; os.makedirs(RAW + 'pages', exist_ok=True); age = {1: 'before 1800', 2: '1800-1850', 3: '1851-1914', 4: '1914', 5: '1915-1939', 6: '1940-1967', 7: '1968-1975', 8: '1975-1981', 9: '1982-1989', 10: '1990-1999', 11: '2000-2007', 12: 'after 2008'}
    print(f'{name}: page {n} of {math.ceil(len(L) / PER)}'); f = RAW + f'pages/{name}_{n}.jpg'; sheet([w['key'] for w in part], height=480, one=f)
    for w in part: same = [q['key'] for q in L if q['id'] == w['id'] and q['key'] != w['key']]; print(f"{w['key']}  {w['street']}  km {w['km']} {w['side']}  width {w['width']}  height {w['height']}  built {age.get(w['year'], 'unknown')}" + (f"  same building as {' '.join(same)}" if same else ''))
    print(f)
KINDS = {'shop', 'cafe', 'roller', 'door', 'gate', 'garage', 'window', 'wall', 'open', 'hole'}
FIELDS = {'wall', 'color', 'trim', 'tone', 'warm', 'ground', 'shopTop', 'mezz', 'up', 'bays', 'x', 'win', 'last', 'depth', 'frame', 'panes', 'shutters', 'balcony', 'rail', 'iron', 'guards', 'heads', 'surround', 'ledges', 'quoins', 'channel', 'plinth', 'cornice', 'over', 'blind', 'shops', 'tall', 'sure', 'note', 'fins', 'fans', 'arcade', 'roof', 'hollow'}
def check(name):
    try: R = json.load(open(ROOT + f'/src/fronts/{name}.json'))
    except ValueError as e: print('not valid JSON:', e); return
    L = {w['key']: w for w in section(name)}; bad = 0
    def no(k, m): nonlocal bad; bad += 1; print(k, m)
    todo = []
    for k, q in R.items():
        if k not in L: no(k, 'is not a wall of this stretch'); continue
        P = sorted(q.get('parts') or [], key=lambda p: p.get('from', 0))
        if not P: todo.append((k, q, L[k])); continue
        if set(q) - {'parts', 'tall', 'sure', 'note', 'fins', 'fans'}: no(k, f"beside parts only tall, sure and note may stand, not {set(q) - {'parts', 'tall', 'sure', 'note'}}")
        if P[0].get('from') != 0: no(k, 'the first part must have "from": 0')
        for i, p in enumerate(P): b = P[i + 1]['from'] if i + 1 < len(P) else L[k]['width']; todo.append((f'{k} part {i + 1}', {x: v for x, v in {'tall': q.get('tall'), **p}.items() if x != 'from' and v is not None}, {**L[k], 'width': b - p.get('from', 0)}))
    for k, q, w in todo:
        hexes = [q.get('color'), q.get('trim'), q.get('iron')] + [s.get(c) for s in q.get('shops', []) for c in ('c', 'awn', 'ink')]
        for f in set(q) - FIELDS: no(k, f'unknown field {f}')
        if q.get('wall') not in ('stone', 'render', 'brick'): no(k, 'wall must be stone, render or brick')
        if q.get('wall') in ('render', 'brick') and not q.get('color'): no(k, 'render and brick need a color')
        for h in hexes:
            if h is not None and not re.fullmatch('#[0-9a-fA-F]{6}', str(h)): no(k, f'{h} is not a #rrggbb colour')
        if not 1 <= q.get('up', 0) <= 14: no(k, 'up (storeys above the ground floor) is missing or odd')
        if not (q.get('x') or q.get('bays') is not None): no(k, 'needs bays or x')
        if q.get('ground', 4) > w['height']: no(k, 'ground floor taller than the wall')
        room = ((q.get('tall') or w['height']) - q.get('ground', 4)) / max(1, q.get('up', 1))
        if not 2.2 <= room <= 4.6: no(k, f'storeys come out {room:.1f} m high: check up, ground and tall')
        for i, t in (q.get('balcony') or {}).items():
            if not (t in ('run', 'each', 'stone', 'none') or isinstance(t, list)) or not i.isdigit(): no(k, f'balcony {i}: {t}')
        if q.get('shutters') not in (None, 'none', 'white', 'grey', 'beige', 'green', 'brown'): no(k, f"shutters {q.get('shutters')}")
        if q.get('plinth') not in (None, 'stone', 'channel'): no(k, f"plinth {q.get('plinth')}")
        last = 0
        for t in sorted(q.get('shops', []), key=lambda t: t['x'][0]):
            if t.get('k') not in KINDS: no(k, f"shop kind {t.get('k')}")
            if t['x'][0] < last - 0.05 or t['x'][1] > w['width'] + 0.3 or t['x'][1] - t['x'][0] < 0.3: no(k, f"ground floor piece {t['x']} overlaps or leaves the wall (width {w['width']})")
            last = t['x'][1]
    print(len(R), 'of', len(L), 'walls recorded,', bad, 'problems'); miss = [k for k in L if k not in R]
    if miss: print('still to do:', *miss[:12], '...' if len(miss) > 12 else '')
def save(name, new): # adds records to a stretch; those of another stretch are refused, whoever sends them
    f = ROOT + f'/src/fronts/{name}.json'; own = {w['key'] for w in section(name)}; R = json.load(open(f)); other = [k for k in {**R, **new} if k not in own]
    R = {k: v for k, v in {**R, **new}.items() if k in own}; json.dump(R, open(f + '.new', 'w'), ensure_ascii=False, indent=0); os.replace(f + '.new', f)
    if other: print('not of this stretch, left out:', *other)
    check(name)
if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else ''
    if cmd == 'meta': meta()
    elif cmd == 'pick': pick()
    elif cmd == 'page': batch(sys.argv[2], int(sys.argv[3]))
    elif cmd == 'check': check(sys.argv[2])
    elif cmd == 'save': save(sys.argv[2], json.load(sys.stdin))
    elif cmd == 'fetch': res = json.load(open(OUT + 'photos.json')); ps = {p['id']: p for p in json.load(open(RAW + 'meta.json'))}; ids = list(dict.fromkeys(q['id'] for w in walls() if w['width'] >= 4 and not w.get('low') for q in res[w['key']])); ready(ids, ps); print(len(ids), 'photos ready')
    elif cmd == 'sheet': print('\n'.join(sheet([a for a in sys.argv[2:] if not a.startswith('--')], 'hd' if '--hd' in sys.argv else 'sd', game='--game' in sys.argv, one=next((a[6:] for a in sys.argv if a.startswith('--one=')), None))))
    else: print(__doc__)
