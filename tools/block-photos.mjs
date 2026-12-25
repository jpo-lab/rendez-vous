// Collect and project 360° reference photos for one street block.
// Left-to-right walls put the street on the positive-d side of frame().
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash, randomUUID } from 'node:crypto';
import { LAT0, LON0, KX, KZ } from './area.mjs';
import { camera, frame, flatten } from './elevation.mjs';

const headers = { 'User-Agent': 'rendez-vous-survey/1.0' };
const uuid = /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const exists = async file => !!(await fs.stat(file).catch(() => null))?.size;

function bounds(walls) {
  const points = walls.flatMap(({ wall }) =>
    [-50, wall.width + 50].flatMap(s => [0, 55].map(d => wall.at(s, d))));
  const x = points.map(point => point[0]);
  const z = points.map(point => point[1]);
  return [
    LON0 + Math.min(...x) / KX, LAT0 - Math.max(...z) / KZ,
    LON0 + Math.max(...x) / KX, LAT0 - Math.min(...z) / KZ,
  ].map(value => value.toFixed(6)).join(',');
}

function describe(feature) {
  const { id, geometry, properties: p, assets } = feature;
  const src = assets?.hd?.href;
  if (!uuid.test(id) || geometry?.type !== 'Point' || !src?.startsWith('https://') ||
      p?.['pers:interior_orientation']?.field_of_view !== 360) return null;
  const cam = camera(feature);
  if (![...cam.pos, cam.heading].every(Number.isFinite)) return null;
  const date = p.datetime?.slice(0, 10);
  const by = p['geovisio:producer'] ?? feature.providers?.find(provider =>
    provider.roles?.includes('producer'))?.name;
  const license = p.license ?? feature.links?.find(link => link.rel === 'license')?.href;
  if (!date || !by || !license) return null;
  return {
    id, date, by, license, url: `https://panoramax.fr/#focus=pic&pic=${id}`,
    src, cam: { ...cam, heading: ((cam.heading % 360) + 360) % 360 },
  };
}

function select(candidates) {
  const byQuality = (a, b) => a.score - b.score || b.date.localeCompare(a.date) ||
    a.id.localeCompare(b.id);
  const normal = candidates.filter(photo => Math.abs(photo.angle) <= 0.65).sort(byQuality);
  const selected = [];
  const distance = (a, b) => Math.hypot(a.s - b.s, a.d - b.d);
  const take = pool => {
    const best = pool.find(photo => selected.every(other => other.id !== photo.id));
    if (best) selected.push(best);
  };
  const pairs = normal.flatMap((first, index) => normal.slice(index + 1)
    .filter(second => distance(first, second) >= 5 && distance(first, second) <= 10)
    .map(second => ({
      first, second,
      score: first.score + second.score + (first.date === second.date && first.by === second.by ? 0 : 14),
    }))).sort((a, b) => a.score - b.score);
  if (pairs.length) selected.push(pairs[0].first, pairs[0].second);
  else take(normal.length ? normal : [...candidates].sort(byQuality));

  for (const side of [-1, 1]) {
    const oblique = candidates.filter(photo => photo.angle * side >= 0.45)
      .sort((a, b) => byQuality(
        { ...a, score: a.score + 11 * Math.abs(Math.abs(a.angle) - 0.95) },
        { ...b, score: b.score + 11 * Math.abs(Math.abs(b.angle) - 0.95) },
      ));
    if (!selected.some(photo => photo.angle * side >= 0.65)) take(oblique);
  }
  if (selected.length && selected.every(photo => photo.date === selected[0].date)) {
    take(candidates.filter(photo => photo.date !== selected[0].date).sort(byQuality));
  }
  while (selected.length < 5) {
    const pool = [...normal, ...candidates].filter(photo =>
      selected.every(other => distance(photo, other) >= 2)).sort(byQuality);
    const size = selected.length;
    take(pool);
    if (selected.length === size) break;
  }
  return selected;
}

// Stream into a temporary file and count bytes even on an interrupted transfer.
async function download(url, file, budget) {
  if (budget.left <= 0) return false;
  const temp = `${file}.${randomUUID()}.part`;
  let handle;
  try {
    const response = await fetch(url, { headers, signal: AbortSignal.timeout(30000) });
    if (!response.ok || !response.body || Number(response.headers.get('content-length')) > budget.left) {
      await response.body?.cancel();
      return false;
    }
    handle = await fs.open(temp, 'wx');
    for await (const chunk of response.body) {
      budget.left -= chunk.byteLength;
      if (budget.left < 0) return false;
      await handle.writeFile(chunk);
    }
    await handle.close();
    handle = null;
    if (!(await exists(temp))) return false;
    await fs.rename(temp, file);
    return true;
  } catch (error) {
    console.warn(`Panorama download failed: ${error.message}`);
    return false;
  } finally {
    await handle?.close();
    await fs.rm(temp, { force: true });
  }
}

export async function collect(walls, { dir, online = false, budget = 90000000 } = {}) {
  if (!walls.length) return {};
  if (!dir) throw Error('A local photo cache directory is required');
  const framed = walls.map(({ id, a, b, extra }) => ({ id, a, b, extra, wall: frame(a, b) }));
  if (framed.some(({ wall }) => !Number.isFinite(wall.width) || wall.width <= 0)) {
    throw Error('Each street wall needs two distinct points in game metres');
  }
  await fs.mkdir(dir, { recursive: true });
  const bbox = bounds(framed);
  const searchFile = path.join(dir, 'panoramax.json');
  let search;
  try {
    search = JSON.parse(await fs.readFile(searchFile, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') console.warn(`Photo search cache: ${error.message}`);
  }
  if (online && (!search || (search.bbox && search.bbox !== bbox))) {
    try {
      const response = await fetch(`https://api.panoramax.xyz/api/search?bbox=${bbox}&limit=1000`, {
        headers, signal: AbortSignal.timeout(30000),
      });
      if (!response.ok) throw Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!Array.isArray(data.features)) throw Error('Invalid feature collection');
      search = { bbox, features: data.features };
      await fs.writeFile(searchFile, JSON.stringify(search));
    } catch (error) {
      console.warn(`Panoramax search unavailable: ${error.message}`);
    }
  }
  const photos = new Map();
  for (const feature of search?.features ?? []) {
    const photo = describe(feature);
    if (photo) photos.set(photo.id, photo);
  }
  const originals = path.join(dir, 'originals');
  const output = path.join(dir, 'elevations');
  await Promise.all([fs.mkdir(originals, { recursive: true }), fs.mkdir(output, { recursive: true })]);
  const remaining = { left: budget };
  const unavailable = new Set();
  const result = Object.fromEntries(framed.map(({ id }) => [id, []]));
  for (const { id, a, b, extra = [], wall } of framed) {
    const candidates = [...photos.values()].flatMap(photo => {
      const [s, d] = wall.local(photo.cam.pos);
      const offset = s - wall.width / 2;
      const angle = offset / d;
      if (d < 4 || d > 48 || Math.abs(angle) > 1.65) return [];
      const datePenalty = photo.date >= '2025' ? 0 : 8;
      const producerPenalty = photo.by === 'benoitdd' ? 0 : 6;
      const score = 4 * Math.abs(angle) + Math.abs(d - 13) / 3 + datePenalty + producerPenalty;
      return [{ ...photo, s, d, angle, offset, score }];
    });
    const key = createHash('sha256').update(JSON.stringify([id, a, b, 36, -5, -4, 32]))
      .digest('hex').slice(0, 16);
    // Re-select when preferred evidence cannot be downloaded or decoded.
    while (true) {
      const selected = select(candidates.filter(photo => !unavailable.has(photo.id)));
      for (const uuid of extra) {
        const item = candidates.find(p => p.id === uuid);
        if (item && !unavailable.has(uuid) && !selected.includes(item)) selected.push(item);
      }
      const views = [];
      for (const photo of selected) {
        const file = path.join('elevations', `${key}-${photo.id}.png`);
        const destination = path.join(dir, file);
        if (!(await exists(destination))) {
          const src = path.join(originals, `${photo.id}.jpg`);
          const ready = await exists(src) || (online && await download(photo.src, src, remaining));
          if (!ready) {
            unavailable.add(photo.id);
            break;
          }
          const temp = `${destination}.${randomUUID()}.png`;
          try {
            flatten(src, temp, photo.cam, wall, {
              left: -5, right: Math.ceil(wall.width) + 5, bottom: -4, top: 32, ppm: 36, grid: false,
            });
            await fs.rename(temp, destination);
          } catch (error) {
            console.warn(`Cannot flatten panorama ${photo.id}: ${error.message}`);
            unavailable.add(photo.id);
            break;
          } finally {
            await fs.rm(temp, { force: true });
          }
        }
        const { id, date, by, license, url, s, d } = photo;
        views.push({ id, file, date, by, license, url, pos: photo.cam.pos, s, d });
      }
      if (views.length === selected.length) {
        result[id] = views.sort((a, b) => Math.abs(a.s - wall.width / 2) - Math.abs(b.s - wall.width / 2));
        break;
      }
    }
  }
  await fs.writeFile(path.join(dir, 'photos.json'), JSON.stringify(result, null, 2) + '\n');
  return result;
}
