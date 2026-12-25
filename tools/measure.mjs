// Measures real building fronts from open street photos (Panoramax) and lays the game's version over them.
// The method and its limits are described in ARCHITECTURE_BENCHMARK.md.
//
//   node tools/measure.mjs find <name> <lat> <lon> [--facing 304] [--from lat,lon --to lat,lon] [--set 2]
//        picks the mapped street wall nearest the point, downloads its photos (up to 35 MB), then solves. --set 2 uses the second-best set of photos
//   node tools/measure.mjs solve <name> [--foot along,height] [--shift 0.2] [--refit]
//        measures the features listed in references/<name>.json and redraws the straight-on picture. --foot marks where the
//        wall meets the pavement, read off that picture. --shift moves the wall plane back (or forward, if negative) when it
//        settled on the window glass. --refit finds the plane again
//   node tools/measure.mjs look <name> <left> <right> <bottom> <top>
//        a sharp close-up of part of the front, with the game's version beside it once `compare` has run
//   node tools/measure.mjs compare <name> [--daylight]
//        photographs the built game from the same spot and overlays the two
//
// Settings and features: references/<name>.json. Photos and pictures: data/raw/references/<name>/ (not in Git).
// Wall coordinates, in metres: s from the left end as seen from the street, e behind the real wall (negative = towards
// the street), y above the pavement once --foot is set, above the reference camera before that.
// Uses macOS `sips` to decode images, as tools/textures.mjs does.
import { readFileSync, writeFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, statSync, readdirSync } from "fs";
import { execFileSync } from "child_process";
import { gunzipSync, deflateSync, crc32 } from "zlib";
import { tmpdir } from "os";
import { join } from "path";
import { fileURLToPath } from "url";
import puppeteer from "puppeteer-core";
import { project, LAT0, LON0, KX, KZ } from "./area.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const argv = process.argv.slice(2), opt = {}, pos = [];
for (let i = 0; i < argv.length; i++) {
  if (!argv[i].startsWith("--")) pos.push(argv[i]);
  else if (["--daylight", "--refit"].includes(argv[i])) opt[argv[i].slice(2)] = true;
  else opt[argv[i].slice(2)] = argv[++i];
}
const [cmd, name] = pos;
const stop = (m) => { console.error(m); process.exit(1); };
if (!["find", "solve", "look", "compare"].includes(cmd) || !/^[a-z0-9-]+$/.test(name || "")) stop(readFileSync(fileURLToPath(import.meta.url), "utf8").split("\nimport")[0].replace(/^\/\/ ?/gm, "") + "\n<name>: small letters, digits and hyphens.");
const DIR = `${root}data/raw/references/${name}/`, CONF = `${root}references/${name}.json`;
const pair = (v, what) => { const p = String(v).split(",").map(Number); if (p.length !== 2 || p.some(Number.isNaN)) stop(`--${what} needs two numbers separated by a comma`); return p; };
const rad = Math.PI / 180, r2 = (v) => Math.round(v * 100) / 100;
const median = (a) => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : NaN; };

// ---------- images ----------
function decode(file) { // any image -> { w, h, d: RGB bytes }
  const tmp = mkdtempSync(join(tmpdir(), "measure-")), bmp = join(tmp, "i.bmp");
  try {
    execFileSync("sips", ["-s", "format", "bmp", file, "--out", bmp], { stdio: "ignore" });
    const b = readFileSync(bmp), off = b.readUInt32LE(10), w = b.readInt32LE(18), hh = b.readInt32LE(22), n = b.readUInt16LE(28) / 8, h = Math.abs(hh);
    if (n !== 3 && n !== 4) throw Error("unexpected image format: " + file);
    const stride = Math.ceil((w * n) / 4) * 4, d = Buffer.allocUnsafe(w * h * 3);
    for (let y = 0, o = 0; y < h; y++) for (let x = 0, i = off + (hh < 0 ? y : h - 1 - y) * stride; x < w; x++, i += n, o += 3) { d[o] = b[i + 2]; d[o + 1] = b[i + 1]; d[o + 2] = b[i]; }
    return { w, h, d };
  } finally { rmSync(tmp, { recursive: true, force: true }); }
}
function writePng(file, { w, h, d }) {
  const raw = Buffer.allocUnsafe(h * (w * 3 + 1));
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; d.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const chunk = (t, b) => { const o = Buffer.alloc(b.length + 12); o.writeUInt32BE(b.length, 0); o.write(t, 4, "latin1"); b.copy(o, 8); o.writeUInt32BE(crc32(o.subarray(4, b.length + 8)), b.length + 8); return o; };
  const head = Buffer.alloc(13); head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4); head[8] = 8; head[9] = 2;
  writeFileSync(file, Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(raw, { level: 3 })), chunk("IEND", Buffer.alloc(0))]));
}
function greys({ w, h, d }) { // grey copies at full, 1/2, 1/4 and 1/8 size
  let g = new Uint8Array(w * h); for (let i = 0; i < g.length; i++) g[i] = d[i * 3] * 0.3 + d[i * 3 + 1] * 0.59 + d[i * 3 + 2] * 0.11;
  const out = [{ w, h, g }];
  for (let k = 1; k < 4; k++) {
    const p = out[k - 1], W = p.w >> 1, H = p.h >> 1, q = new Uint8Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = 2 * y * p.w + 2 * x; q[y * W + x] = (p.g[i] + p.g[i + 1] + p.g[i + p.w] + p.g[i + p.w + 1] + 2) >> 2; }
    out.push({ w: W, h: H, g: q });
  }
  return out;
}

// ---------- the mapped wall ----------
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const unflat = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };
const unproject = (x, z) => [LAT0 - z / KZ, LON0 + x / KX];
function frame(w) { // axes of the real wall: the mapped line, moved back by w.depth = [metres at the left end, at the right end]
  const A = project(...w.left), B = project(...w.right), l = Math.hypot(B[0] - A[0], B[1] - A[1]), n = [(B[1] - A[1]) / l, -(B[0] - A[0]) / l], [p, q] = w.depth || [0, 0];
  const L = [A[0] + n[0] * p, A[1] + n[1] * p], R = [B[0] + n[0] * q, B[1] + n[1] * q], W = Math.hypot(R[0] - L[0], R[1] - L[1]), ex = [(R[0] - L[0]) / W, (R[1] - L[1]) / W], inn = [ex[1], -ex[0]];
  return { L, R, W, ex, inn, az: Math.atan2(inn[0], -inn[1]), to: (x, z) => [(x - L[0]) * ex[0] + (z - L[1]) * ex[1], (x - L[0]) * inn[0] + (z - L[1]) * inn[1]] };
}
function streetWalls(X, Z, radius) {
  const D = JSON.parse(gunzipSync(readFileSync(root + "data/paris.json.gz")).toString("utf8")), out = [];
  for (const b of D.bld) b.r.map(unflat).forEach((r, ri) => {
    const n = r.length, seg = (i) => { const a = r[(i + n) % n], q = r[(i + 1 + n) % n]; return { a, q, f: b.f[ri][(i + n) % n], th: Math.atan2(q[1] - a[1], q[0] - a[0]) }; };
    const same = (i, j) => { const u = seg(i), v = seg(j), d = Math.abs(((v.th - u.th + 3 * Math.PI) % (2 * Math.PI)) - Math.PI); return v.f === "s" && d < 4 * rad; };
    for (let i = 0; i < n; i++) {
      const s = seg(i); if (s.f !== "s" || Math.hypot(s.a[0] - X, s.a[1] - Z) > radius + 80) continue;
      if (n > 2 && same(i, i - 1)) continue; // the map splits a straight front wherever a neighbour starts: join the pieces
      let j = i; while (j - i < n - 1 && same(j, j + 1)) j++;
      const A = s.a, Q = seg(j).q, dx = Q[0] - A[0], dz = Q[1] - A[1], l = Math.hypot(dx, dz); if (l < 1) continue;
      const t = Math.max(0, Math.min(1, ((X - A[0]) * dx + (Z - A[1]) * dz) / (l * l))), d = Math.hypot(X - A[0] - t * dx, Z - A[1] - t * dz);
      if (d < radius) out.push({ d, l, h: b.h / 10, facing: (Math.atan2(dz / l, dx / l) / rad + 360) % 360, left: Q, right: A }); // seen from the street the ring runs right to left
    }
  });
  return out.sort((a, b) => a.d - b.d);
}

// ---------- cameras: wall coordinates -> picture position ----------
// A camera has its place (s, e), its height `up` above the reference camera, `turn`, a small heading correction, and `tilt`:
// the survey car leans with the street, so each photo is tilted a little (lean towards the wall, slant along it; radians).
const load = () => { if (!existsSync(CONF)) stop(`No references/${name}.json yet. Run: node tools/measure.mjs find ${name} <lat> <lon>`); return JSON.parse(readFileSync(CONF, "utf8")); };
const save = (c) => { mkdirSync(root + "references", { recursive: true }); writeFileSync(CONF, JSON.stringify(c, null, 1).replace(/\[\s+([^[\]{}]*?)\s+\]/g, (m, t) => "[" + t.replace(/\s+/g, " ") + "]") + "\n"); };
function camera(F, p) { const [s, e] = F.to(...project(p.lat, p.lon)); return { ...p, s, e, up: p.up || 0, turn: p.turn || 0, tilt: p.tilt || [0, 0], rel: F.az - p.heading * rad }; }
function see(c, w, h, s, e, y, out) {
  const a = c.tilt[0], b = c.tilt[1], s1 = s - c.s, e1 = e - c.e, y1 = y - c.up, ds = s1 + b * y1, de = e1 - a * y1, dy = y1 + a * e1 - b * s1, th = Math.atan2(ds, de) + c.rel + c.turn, dist = Math.hypot(ds, de);
  if (c.type === "360") { let u = th / (2 * Math.PI) + 0.5; u -= Math.floor(u); out[0] = u * w - 0.5; out[1] = (0.5 - Math.atan2(dy, dist) / Math.PI) * h - 0.5; return true; }
  const f = w / 2 / Math.tan((c.fov * rad) / 2), z = dist * Math.cos(th); if (z < 0.3) return false;
  out[0] = w / 2 + (f * dist * Math.sin(th)) / z - 0.5; out[1] = h / 2 - (f * dy) / z - 0.5;
  return out[0] >= 0 && out[1] >= 0 && out[0] < w - 1 && out[1] < h - 1;
}
// Which photo shows this part of the wall. A 360-degree photo shows all of it, so the first one serves throughout. Ordinary
// photos look along the street: each part comes from the nearest photo that has it in frame, so the picture is a patchwork.
function pick(cams, s, y) {
  if (cams[0].c.type === "360") return cams[0];
  let best = null, d = Infinity; const q = [0, 0];
  for (const o of cams) { const k = Math.abs(s - o.c.s); if (k < d && k < -4 * o.c.e && see(o.c, 1000, 1000 * o.c.ratio, s, 0, y, q) && q[0] > 25 && q[0] < 975 && q[1] > 12 && q[1] < 1000 * o.c.ratio - 12) { d = k; best = o; } }
  return best;
}
function flatten(cams, [s0, s1, y0, y1], ppm, colour = null) { // a straight-on picture of the wall; colour(o, s, y, out) replaces the photo by the game
  const w = Math.round((s1 - s0) * ppm), h = Math.round((y1 - y0) * ppm), d = Buffer.alloc(w * h * 3), q = [0, 0, 0], cell = Math.max(1, Math.round(ppm / 8));
  for (let cj = 0; cj < h; cj += cell) for (let ci = 0; ci < w; ci += cell) {
    const o = pick(cams, s0 + (ci + cell / 2) / ppm, y1 - (cj + cell / 2) / ppm); if (!o) continue; const im = o.im;
    for (let j = cj; j < Math.min(h, cj + cell); j++) for (let i = ci; i < Math.min(w, ci + cell); i++) {
      const k = (j * w + i) * 3, s = s0 + (i + 0.5) / ppm, yy = y1 - (j + 0.5) / ppm;
      if (colour) { if (colour(o, s, yy, q)) { d[k] = q[0]; d[k + 1] = q[1]; d[k + 2] = q[2]; } continue; }
      if (!see(o.c, im.w, im.h, s, 0, yy, q)) continue;
      const x = Math.floor(q[0]), y = Math.max(0, Math.min(im.h - 2, Math.floor(q[1]))), u = q[0] - x, v = Math.max(0, Math.min(1, q[1] - y));
      const a = (y * im.w + ((x + im.w) % im.w)) * 3, b = (y * im.w + ((x + 1) % im.w)) * 3, r = im.w * 3;
      for (let n = 0; n < 3; n++) d[k + n] = (im.d[a + n] * (1 - u) + im.d[b + n] * u) * (1 - v) + (im.d[a + r + n] * (1 - u) + im.d[b + r + n] * u) * v;
    }
  }
  return { w, h, d };
}

// ---------- depth from several photos ----------
// A patch of the reference picture is moved back and forth in depth; at the true depth all photos agree on it.
const N = 22;
function patch({ c, pyr }, ref, box, depth, ds = 0, dy = 0) {
  const k = (depth - ref.e) / -ref.e, v = new Float32Array(N * N), q = [0, 0]; // the reference rays, followed to this depth
  const step = (Math.max(box[1] - box[0], box[3] - box[2]) * k) / N, metre = pyr[0].w / (c.type === "360" ? 2 * Math.PI : 2 * Math.tan((c.fov * rad) / 2)) / Math.max(2, Math.hypot(depth - c.e, c.type === "360" ? 0 : (box[0] + box[1]) / 2 - c.s));
  const m = pyr[Math.max(0, Math.min(3, Math.round(Math.log2(step * metre))))]; let mean = 0;
  for (let j = 0, o = 0; j < N; j++) for (let i = 0; i < N; i++, o++) {
    const s = ref.s + (box[0] + ((i + 0.5) / N) * (box[1] - box[0]) - ref.s) * k + ds, y = ref.up + (box[2] + ((j + 0.5) / N) * (box[3] - box[2]) - ref.up) * k + dy;
    if (!see(c, m.w, m.h, s, depth, y, q)) return null;
    const x = Math.floor(q[0]), yy = Math.max(0, Math.min(m.h - 2, Math.floor(q[1]))), u = q[0] - x, t = Math.max(0, Math.min(1, q[1] - yy)), x0 = (x + m.w) % m.w, x1 = (x + 1) % m.w;
    v[o] = (m.g[yy * m.w + x0] * (1 - u) + m.g[yy * m.w + x1] * u) * (1 - t) + (m.g[(yy + 1) * m.w + x0] * (1 - u) + m.g[(yy + 1) * m.w + x1] * u) * t; mean += v[o];
  }
  mean /= v.length; let n = 0; for (let i = 0; i < v.length; i++) { v[i] -= mean; n += v[i] * v[i]; } n = Math.sqrt(n);
  if (n < N * 5) return null; // blank wall: nothing to match
  for (let i = 0; i < v.length; i++) v[i] /= n; return v;
}
const alike = (a, b) => { let t = 0; for (let i = 0; i < a.length; i++) t += a[i] * b[i]; return t; };
function depthOf(cams, box, lo, hi) {
  const mid = (box[0] + box[1]) / 2, ref = pick(cams, mid, (box[2] + box[3]) / 2); if (!ref) return null;
  const R = patch(ref, ref.c, box, 0); if (!R) return null;
  // up to four other photos, a few metres to either side of that one
  const from = (o) => Math.hypot(o.c.s - ref.c.s, o.c.e - ref.c.e), others = cams.filter((o) => o !== ref && (o.c.type === "360" || (from(o) > 1.5 && from(o) < 12 && patch(o, ref.c, box, 0)))).sort((a, b) => Math.abs(from(a) - 5) - Math.abs(from(b) - 5)).slice(0, 4);
  const es = [], sc = [];
  for (let e = lo; e <= hi + 1e-9; e += 0.05) {
    const v = others.map((o) => patch(o, ref.c, box, e)).filter(Boolean).map((p) => alike(R, p)).sort((a, b) => b - a);
    if (v.length) { const n = Math.max(1, v.length > 2 ? v.length - 1 : v.length); es.push(e); sc.push(v.slice(0, n).reduce((a, b) => a + b, 0) / n); } // one photo may be blocked by a van or a tree
  }
  if (sc.length < 5) return null;
  let b = 0; for (let i = 1; i < sc.length; i++) if (sc[i] > sc[b]) b = i;
  let rival = -1; for (let i = 0; i < sc.length; i++) if (Math.abs(es[i] - es[b]) > 0.35 && sc[i] > rival) rival = sc[i];
  let i0 = b, i1 = b; while (i0 > 0 && sc[i0 - 1] > sc[b] - 0.04) i0--; while (i1 < sc.length - 1 && sc[i1 + 1] > sc[b] - 0.04) i1++; // how far the depth can move before the photos visibly disagree
  const edge = b === 0 || b === sc.length - 1, l = sc[b - 1], r = sc[b + 1], e = edge ? es[b] : es[b] + (0.05 * (l - r)) / (2 * (l - 2 * sc[b] + r) || 1);
  // where each other photo would rather have the patch, sideways and up: the spread is the error
  const off = others.map((o) => {
    let best = [-1, 0, 0];
    for (const [st, rg] of [[0.04, 5], [0.01, 4]]) { const [, s0, y0] = best; for (let i = -rg; i <= rg; i++) for (let j = -rg; j <= rg; j++) { const p = patch(o, ref.c, box, e, s0 + i * st, y0 + j * st); if (p) { const v = alike(R, p); if (v > best[0]) best = [v, s0 + i * st, y0 + j * st]; } } }
    return Object.assign(best, { o });
  });
  return { e, ref: ref.c, match: sc[b], clear: sc[b] - rival, loose: Math.max(0.025, ((i1 - i0) * 0.05) / 2), edge, off };
}
function solvePhotos(conf, colours = false) {
  const F = frame(conf.wall), all = conf.photos[0].type !== "360", cams = conf.photos.map((p, i) => { const im = decode(DIR + p.id + ".jpg"); return { c: camera(F, { ...p, ratio: im.h / im.w }), im: all || !i ? im : null, pyr: colours ? null : greys(im) }; });
  return { F, cams };
}
function autoPatches(cams, F, height) {
  const out = [], D = -cams[0].c.e, sz = 1.5, wide = cams[0].c.type === "360", s0 = wide ? Math.max(0.5, cams[0].c.s - 1.5 * D) : 0.3, s1 = wide ? Math.min(F.W - 0.5, cams[0].c.s + 1.5 * D) : F.W - 0.3, step = Math.max(1.3, (s1 - s0) / 22);
  for (let y = 1; y < Math.min(height, 1.5 * D); y += 1.3) for (let s = s0; s + sz <= s1; s += step) out.push([s, s + sz, y, y + sz]);
  return out;
}

// The tilt of the survey car and the direction of the wall, from the building itself: floors are level and walls are plumb.
// Looks at thousands of short edges in all the flattened pictures and finds the one small turn that sets them straight.
// The photos share it: they were taken seconds apart on the same slope, and their recorded headings are good to about 0.1 degree.
function edgesOf(o, F, height) {
  const c = o.c, D = -c.e, ppm = 50, way = c.type === "360" ? 0 : Math.sign(Math.sin(-c.rel)), s0 = Math.max(0, way > 0 ? c.s + 0.8 * D : c.s - (way ? 3 : 1.3) * D), s1 = Math.min(F.W, way < 0 ? c.s - 0.8 * D : c.s + (way ? 3 : 1.3) * D), y0 = -1, y1 = Math.min(height, 1.3 * D), w = Math.round((s1 - s0) * ppm), h = Math.round((y1 - y0) * ppm), g = new Float32Array(Math.max(0, w * h)), q = [0, 0], el = []; if (w < 60) return el; // this photo hardly shows the front
  const metre = o.pyr[0].w / (c.type === "360" ? 2 * Math.PI : 2 * Math.tan((c.fov * rad) / 2)) / D, m = o.pyr[Math.max(0, Math.min(3, Math.round(Math.log2(metre / ppm))))];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    if (!see(c, m.w, m.h, s0 + (i + 0.5) / ppm, 0, y1 - (j + 0.5) / ppm, q)) { g[j * w + i] = NaN; continue; }
    const x = Math.floor(q[0]), y = Math.max(0, Math.min(m.h - 2, Math.floor(q[1]))), u = q[0] - x, t = Math.max(0, Math.min(1, q[1] - y)), a = (x + m.w) % m.w, b = (x + 1) % m.w;
    g[j * w + i] = (m.g[y * m.w + a] * (1 - u) + m.g[y * m.w + b] * u) * (1 - t) + (m.g[(y + 1) * m.w + a] * (1 - u) + m.g[(y + 1) * m.w + b] * u) * t;
  }
  for (let j = 6; j < h - 6; j += 4) for (let i = 6; i < w - 6; i += 4) {
    let xx = 0, yy = 0, xy = 0;
    for (let b = -4; b <= 4; b++) for (let a = -4; a <= 4; a++) { const k = (j + b) * w + i + a, gx = g[k + 1] - g[k - 1], gy = g[k - w] - g[k + w]; xx += gx * gx; yy += gy * gy; xy += gx * gy; }
    const tr = xx + yy; if (!(tr > 81 * 300) || Math.hypot(xx - yy, 2 * xy) < 0.9 * tr) continue; // a clean single edge only
    const lev = yy > xx, sl = lev ? -xy / yy : -xy / xx, x = s0 + i / ppm - c.s, y = y1 - j / ppm - c.up;
    if (Math.abs(sl) > 0.07 || (lev ? Math.abs(y) < 0.12 * Math.abs(x) : Math.abs(x) < 0.12 * Math.abs(y))) continue; // there, edges that run towards the wall look level or plumb too
    el.push([x, y, lev, sl, D]);
  }
  return el;
}
// Where a point of the wall (x along and y above the camera, D in front of it) lands after a small turn [lean, slant, heading].
const move = ([a, b, t], x, y, D) => { const ds = x - b * y - t * D, de = D + a * y + t * x, dy = y - a * D + b * x; return [(ds * D) / de, (dy * D) / de]; };
const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
const solve3 = (H, v) => { const d = det(H); return Math.abs(d) > 1e-12 ? [0, 1, 2].map((k) => det(H.map((row, i) => row.map((z, j) => (j === k ? v[i] : z)))) / d) : null; };
// The car also rocks a little between photos: the small turn of one camera that best lines its sightings up with the others.
// Held close to zero (about 0.5 degree for the tilt, 0.1 for the heading) so that a few bad matches cannot bend it.
function rock(c, seen, share = 1) { // seen: [s, y, depth, s as seen, y as seen]
  let p = [0, 0, 0];
  for (let it = 0; it < 8; it++) {
    const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0]; [0.5, 0.5, 0.1].forEach((g, k) => { const w = (0.05 / (g * rad)) ** 2; H[k][k] = w; v[k] = -w * p[k]; });
    for (const [s, y, e, s2, y2] of seen) {
      const D = e - c.e, at = (q) => { const m = move(q, s2 - c.s, y2 - c.up, D); return [m[0] - (s - c.s), m[1] - (y - c.up)]; }, r = at(p), n = Math.hypot(...r); if (n > 0.25) continue;
      const w = (1 - (n / 0.25) ** 2) ** 2, J = [0, 1, 2].map((k) => { const z = [...p]; z[k] += 1e-3; const q = at(z); return [(q[0] - r[0]) / 1e-3, (q[1] - r[1]) / 1e-3]; });
      for (let a = 0; a < 3; a++) { v[a] -= w * (J[a][0] * r[0] + J[a][1] * r[1]); for (let b = 0; b < 3; b++) H[a][b] += w * (J[a][0] * J[b][0] + J[a][1] * J[b][1]); }
    }
    const st = solve3(H, v); if (!st) return; p = p.map((x, k) => x + st[k]);
  }
  c.tilt = [c.tilt[0] + share * p[0], c.tilt[1] + share * p[1]]; c.turn += share * p[2];
}
function straighten(el) { // -> [lean, slant, skew] in radians
  const n = [el.filter((e) => e[2]).length, el.filter((e) => !e[2]).length]; if (Math.min(...n) < 100) return null;
  const slope = (p, [x, y, lev, sl, D]) => { const d = 0.1, u = lev ? [d, d * sl] : [d * sl, d], A = move(p, x - u[0], y - u[1], D), B = move(p, x + u[0], y + u[1], D); return lev ? (B[1] - A[1]) / (B[0] - A[0]) : (B[0] - A[0]) / (B[1] - A[1]); };
  let p = [0, 0, 0];
  for (let it = 0; it < 12; it++) {
    const H = [[0, 0, 0], [0, 0, 0], [0, 0, 0]], v = [0, 0, 0], tol = Math.max(0.018, 0.09 * 0.75 ** it);
    for (const e of el) {
      const r = slope(p, e); if (Math.abs(r) >= tol) continue;
      const wt = (1 - (r / tol) ** 2) ** 2 / n[e[2] ? 0 : 1], J = [0, 1, 2].map((k) => { const z = [...p]; z[k] += 1e-3; return (slope(z, e) - r) / 1e-3; });
      for (let a = 0; a < 3; a++) { v[a] -= wt * J[a] * r; for (let b = 0; b < 3; b++) H[a][b] += wt * J[a] * J[b]; }
    }
    const st = solve3(H, v); if (!st) return null; p = p.map((x, k) => x + st[k]);
  }
  return p.every((v) => Math.abs(v) < 0.09) ? p : null;
}

// ---------- pictures with a grid ----------
async function chrome(fn, extra = []) {
  if (!existsSync(CHROME)) stop("Google Chrome was not found at " + CHROME);
  const b = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 240000, args: extra });
  try { return await fn(b); } finally { await b.close(); }
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function gridSvg([s0, s1, y0, y1], px, zero, boxes = []) {
  const W = (s1 - s0) * px, H = (y1 - y0) * px, fine = px > 110 ? 0.1 : px > 45 ? 0.5 : 1, X = (s) => (s - s0) * px, Y = (y) => (y1 - y) * px, o = [];
  const line = (v, a) => { const k = Math.round(v / fine) * fine, whole = Math.abs(k - Math.round(k)) < 0.01, five = whole && Math.round(k) % 5 === 0; return `stroke="${a ? "#f40" : "#08f"}" stroke-opacity="${five ? 0.9 : whole ? 0.55 : 0.2}" stroke-width="${five ? 2 : 1}"`; };
  for (let v = Math.ceil(s0 / fine); v * fine <= s1; v++) o.push(`<line x1="${X(v * fine)}" x2="${X(v * fine)}" y1="0" y2="${H}" ${line(v * fine, 1)}/>`);
  for (let v = Math.ceil((y0 - zero) / fine); v * fine + zero <= y1; v++) o.push(`<line y1="${Y(v * fine + zero)}" y2="${Y(v * fine + zero)}" x1="0" x2="${W}" ${line(v * fine, 0)}/>`);
  const every = px < 28 ? 2 : 1, lab = (x, y, t) => `<text x="${x}" y="${y}" font="" style="font:bold 12px sans-serif;paint-order:stroke;stroke:#000;stroke-width:3px;fill:#fff">${t}</text>`;
  for (let v = Math.ceil(s0); v <= s1; v++) if (v % every === 0) o.push(lab(X(v) + 2, 12, v));
  for (let v = Math.ceil(y0 - zero); v + zero <= y1; v++) if (v % every === 0) o.push(lab(2, Y(v + zero) - 3, v));
  for (const b of boxes) o.push(`<rect x="${X(b.box[0])}" y="${Y(b.box[3] + zero)}" width="${(b.box[1] - b.box[0]) * px}" height="${(b.box[3] - b.box[2]) * px}" fill="none" stroke="#0f0" stroke-width="2"/>` + lab(X(b.box[0]) + 3, Y(b.box[3] + zero) + 14, esc(b.id)));
  return `<svg width="${W}" height="${H}" style="position:absolute;left:0;top:0">${o.join("")}</svg>`;
}
async function sheet(browser, out, views, win, px, zero, boxes) { // views: [file, caption], stacked when wide, side by side when tall
  const w = Math.round((win[1] - win[0]) * px), h = Math.round((win[3] - win[2]) * px), row = w < h * 1.3;
  const html = `<body style="margin:0;background:#222;display:flex;flex-direction:${row ? "row" : "column"};gap:8px;color:#fff;font:14px sans-serif">` + views.map(([f, t]) => `<div><div style="padding:4px 6px;height:18px;white-space:nowrap;overflow:hidden;width:${w - 12}px">${esc(t)}</div><div style="position:relative;width:${w}px;height:${h}px"><img src="file://${encodeURI(f)}" style="width:100%;height:100%">${gridSvg(win, px, zero, boxes)}</div></div>`).join("");
  const tmp = DIR + "_sheet.html", page = await browser.newPage(); writeFileSync(tmp, html);
  const k = views.length; await page.setViewport({ width: row ? w * k + 8 * (k - 1) : w, height: row ? h + 26 : (h + 26) * k + 8 * (k - 1) });
  await page.goto("file://" + encodeURI(tmp), { waitUntil: "load" }); await page.screenshot({ path: out }); await page.close(); rmSync(tmp);
  console.log("  " + out.replace(root, ""));
}
// How much of the front the picture shows, with the pavement below and the roof above.
const windowOf = (conf, F) => [-1.5, r2(F.W + 1.5), r2((conf.foot ? conf.foot[1] : -2.5) - 1), r2((conf.foot ? conf.foot[1] : -2.5) + conf.wall.mapHeight + 5)];

// ---------- find ----------
async function find() {
  const [lat, lon] = pos.slice(2).map(Number); if (!lat || !lon) stop("find needs a latitude and a longitude");
  if (existsSync(CONF)) stop(`references/${name}.json already exists. Choose another name, or delete that file to start again.`);
  const [X, Z] = project(lat, lon), all = streetWalls(X, Z, 60);
  let w;
  if (opt.from && opt.to) {
    const p = [pair(opt.from, "from"), pair(opt.to, "to")], a = project(...p[0]), b = project(...p[1]); // put the left end first, seen from the given point
    const side = (b[0] - a[0]) * (Z - a[1]) - (b[1] - a[1]) * (X - a[0]); if (side < 0) p.reverse();
    w = { left: p[0], right: p[1], mapHeight: all[0]?.h || 20 };
  } else {
    const f = opt.facing === undefined ? null : { N: 0, NE: 45, E: 90, SE: 135, S: 180, SW: 225, W: 270, NW: 315 }[opt.facing.toUpperCase()] ?? Number(opt.facing);
    if (Number.isNaN(f)) stop("--facing needs a compass letter or degrees");
    const hit = all.filter((s) => s.d < 40 && s.l > 2 && (f === null || Math.abs(((s.facing - f + 540) % 360) - 180) < 40));
    if (!hit.length) stop("No mapped street wall near that point" + (f === null ? "." : " faces that way."));
    console.log("Street walls near the point:"); for (const s of hit.slice(0, 6)) console.log(`  ${s === hit[0] ? ">" : " "} ${s.l.toFixed(1)} m long, faces ${Math.round(s.facing)}°, ${s.d.toFixed(1)} m away, map height ${s.h} m`);
    w = { left: unproject(...hit[0].left), right: unproject(...hit[0].right), mapHeight: hit[0].h };
  }
  w.left = w.left.map((v) => +v.toFixed(7)); w.right = w.right.map((v) => +v.toFixed(7));
  const F = frame(w), m = F.to(X, Z); if (opt.from && m[1] > 0) stop("The point must be on the street side of the wall.");
  const mid = [F.L[0] + (F.ex[0] * F.W) / 2 - F.inn[0] * 12, F.L[1] + (F.ex[1] * F.W) / 2 - F.inn[1] * 12], half = F.W / 2 + 42, found = new Map();
  await Promise.all([0, 1, 2, 3].map(async (k) => { // in four parts: one answer holds at most 1,000 photos
    const x0 = mid[0] + (k & 1 ? 0 : -half), z0 = mid[1] + (k & 2 ? 0 : -half), [n, we] = unproject(x0, z0), [so, ea] = unproject(x0 + half, z0 + half);
    const res = await fetch(`https://api.panoramax.xyz/api/search?bbox=${[we, so, ea, n].map((v) => v.toFixed(6))}&limit=1000`, { headers: { "User-Agent": "facade-measure/1.0" } });
    if (!res.ok) stop("Panoramax answered with error " + res.status + ". Try again later.");
    for (const f of (await res.json()).features) found.set(f.id, f);
  }));
  const near = streetWalls(...mid, half + 10).map((s) => [s.left, s.right]);
  const blocked = (c, s) => { // is another mapped wall between the camera and this point of the front?
    const P = [F.L[0] + F.ex[0] * s - F.inn[0] * 0.5, F.L[1] + F.ex[1] * s - F.inn[1] * 0.5], C = project(c.lat, c.lon), cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    return near.some(([a, b]) => cr(C, P, a) * cr(C, P, b) < 0 && cr(a, b, C) * cr(a, b, P) < 0);
  };
  const photos = [...found.values()].map((f) => {
    const p = f.properties, io = p["pers:interior_orientation"] || {}, x = p.exif || {}, [a, b] = String(x["Exif.GPSInfo.GPSImgDirection"] || "").split("/").map(Number);
    return { id: f.id, type: x["Xmp.GPano.ProjectionType"] === "equirectangular" || io.field_of_view === 360 ? "360" : "flat", fov: io.field_of_view, date: p.datetime.slice(0, 10), by: p["geovisio:producer"], licence: p.license,
      lat: f.geometry.coordinates[1], lon: f.geometry.coordinates[0], heading: b ? a / b : p["view:azimuth"], ratio: io.sensor_array_dimensions ? io.sensor_array_dimensions[1] / io.sensor_array_dimensions[0] : 0.56, survey: /imajbox/i.test(io.camera_model || ""), alt: ((v) => (v[1] && v[0] ? +(v[0] / v[1]).toFixed(3) : undefined))(String(x["Exif.GPSInfo.GPSAltitude"] || "").split("/").map(Number)), url: f.assets.hd.href };
  }).filter((p) => p.fov && p.heading !== undefined).map((p) => ({ ...p, c: camera(F, p) })).filter(({ c }) => {
    if (c.e > -3 || c.e < -32) return false;
    if (c.type === "360") { if (c.s < -6 || c.s > F.W + 6) return false; const aim = Math.min(F.W, Math.max(0, c.s)); return !blocked(c, aim) || !blocked(c, F.W / 2); }
    return [0.1, 0.5, 0.9].some((k) => Math.abs(F.W * k - c.s) < -4 * c.e && see(c, 1000, 1000 * c.ratio, F.W * k, 0, 1, [0, 0]) && !blocked(c, F.W * k));
  });
  const groups = {}; for (const p of photos) (groups[`${p.date} ${p.by} ${p.type}${p.type === "flat" ? (Math.sin(-p.c.rel) > 0 ? ", looking right along the wall" : ", looking left along the wall") : ""}${p.survey ? "" : " (hand-held or dashboard: for looking only)"}`] ||= []).push(p);
  console.log(`\n${photos.length} photos see this front:`); for (const [k, v] of Object.entries(groups).sort().reverse()) console.log(`  ${k}: ${v.length}  e.g. https://panoramax.fr/#focus=pic&pic=${v[0].id}`);
  // Measuring needs a surveying camera: its position is good to centimetres, a phone's only to metres.
  const sets = Object.values(groups).filter((g) => g[0].survey && g.length > (g[0].type === "360" ? 1 : 3)).sort((a, b) => (b[0].type === "360") - (a[0].type === "360") || share(b) - share(a) || b[0].date.localeCompare(a[0].date));
  function share(g) { if (g[0].type === "360") return 1; let n = 0; for (let k = 0.5; k < 10; k++) for (const y of [1, 5, 9]) if (g.filter(({ c }) => Math.abs((F.W * k) / 10 - c.s) < -4 * c.e && see(c, 1000, 1000 * c.ratio, (F.W * k) / 10, 0, y, [0, 0])).length > 1) n++; return Math.round(n / 3); } // how much of the front two or more photos show, in tenths
  if (!sets.length || !share(sets[0])) stop("\nNot enough surveying photos of this front from one day. Measure from published dimensions or from the author's photos instead.");
  const set = sets[Math.max(0, Math.min(sets.length - 1, Number(opt.set || 1) - 1))]; let use;
  if (sets.length > 1) { console.log("\nSets good enough to measure from (choose another with --set 2, and so on):"); sets.forEach((g, i) => console.log(`  ${g === set ? ">" : " "} ${i + 1}. ${Object.keys(groups).find((k) => groups[k] === g)}`)); }
  if (set[0].type === "360") {
    const off = (p) => Math.abs(p.c.s - F.W / 2), ref = set.reduce((a, b) => (off(b) < off(a) ? b : a)); use = [ref];
    for (const want of [4, -4, 8, -8]) { // the others stand a few metres to either side
      const o = set.filter((p) => !use.includes(p) && Math.hypot(p.c.s - ref.c.s, p.c.e - ref.c.e) > 1.5).map((p) => [Math.abs(p.c.s - ref.c.s - want), p]).sort((a, b) => a[0] - b[0])[0];
      if (o && o[0] < 4) use.push(o[1]);
    }
  } else { // a run of photos along the street, at least 2 m apart
    use = []; for (const p of set.sort((a, b) => a.c.s - b.c.s)) if (!use.length || p.c.s - use.at(-1).c.s >= 2) use.push(p);
    while (use.length > 16) use = use.filter((_, i) => i % 4 !== 2); // enough: thin them out
  }
  if (use.length < 2) stop("\nThe surveying photos of this front stand too far apart to measure from.");
  const ref = use[0];
  mkdirSync(DIR, { recursive: true });
  console.log(`\nMeasuring with ${use.length} photos of ${ref.date} by ${ref.by} (${ref.licence}), downloading…`);
  await Promise.all(use.map(async (p) => { const f = DIR + p.id + ".jpg"; if (existsSync(f)) return; const r = await fetch(p.url, { headers: { "User-Agent": "facade-measure/1.0" } }); if (!r.ok) throw Error("download failed: " + p.url); writeFileSync(f, Buffer.from(await r.arrayBuffer())); }));
  save({ name, wall: { ...w, width: r2(F.W), depth: [0, 0] }, foot: null, photos: use.map(({ c, survey, url, ratio, ...p }) => p), features: [] });
  if (ref.type === "360" && -ref.c.e * 3 < F.W) console.log("Note: this front is long for its street. Its ends are seen at a slant; measure them from a second run with --from and --to.");
  await solve();
}

// ---------- solve ----------
async function solve() {
  const conf = load(), n = conf.features.length, fit = !conf.wall.agreement || opt.refit;
  if (n && (opt.refit || opt.shift)) stop("The features were read off the present picture, so moving the wall would spoil them. Empty the features list first.");
  let { F, cams } = solvePhotos(conf); if (!fit) cams.forEach((o, i) => Object.assign(o.c, { up: conf.photos[i].up, turn: conf.photos[i].turn, tilt: conf.photos[i].tilt }));
  const shiftWall = (left, right) => { // keep the cameras' corrections, move the wall
    const d0 = -cams[0].c.e; conf.wall.depth = [conf.wall.depth[0] + left, conf.wall.depth[1] + right].map((v) => +v.toFixed(3)); F = frame(conf.wall);
    cams.forEach((o, i) => { o.c = camera(F, { ...conf.photos[i], ratio: o.c.ratio, up: o.c.up, turn: o.c.turn, tilt: o.c.tilt }); }); if (conf.foot) conf.foot[1] = r2((conf.foot[1] * -cams[0].c.e) / d0);
  };
  if (fit) {
    let pts = [], miss = [], drift = 0; const wide = cams[0].c.type === "360";
    cams.forEach((o, i) => { o.c.turn = 0; o.c.tilt = [0, 0]; o.c.up = (conf.photos[i].alt ?? 0) - (conf.photos[0].alt ?? conf.photos[i].alt ?? 0); });
    const setLevel = (times) => {
      for (let i = 0; i < times; i++) {
        const p = straighten(cams.flatMap((o) => edgesOf(o, F, conf.wall.mapHeight))); if (process.env.DEBUG) console.log("  level:", p?.map((v) => (v / rad).toFixed(2)).join(" "));
        if (!p) return false;
        cams.forEach((o) => { o.c.tilt = [o.c.tilt[0] + p[0], o.c.tilt[1] + p[1]]; }); const d = (Math.tan(p[2]) * F.W) / 2; shiftWall(d, -d);
      }
      return true;
    };
    const rounds = wide ? 4 : 6;
    for (let round = 0; round < rounds; round++) {
      if (round < rounds - 1 && !setLevel(round ? 1 : 2)) { console.log("\nToo few straight edges to level the photos."); pts = []; break; }
      const reach = round ? 1.2 : 2;
      pts = autoPatches(cams, F, conf.wall.mapHeight).map((box) => ({ s: (box[0] + box[1]) / 2, y: (box[2] + box[3]) / 2, r: depthOf(cams, box, -reach, reach) })).filter((p) => p.r && p.r.off.length && !p.r.edge && p.r.match > 0.6 && p.r.clear > 0.04);
      if (pts.length < 8) break;
      miss = pts.flatMap((p) => p.r.off.filter((v) => v[0] > 0.7).map((v) => Math.hypot(v[1], v[2])));
      let best = [0, 0, 0]; const slopes = wide ? [0] : Array.from({ length: 41 }, (_, i) => (i - 20) * 0.003), m = F.W / 2; // the depth most points share, allowing for a drift along the wall
      for (const sl of slopes) for (let a = -reach; a <= reach; a += 0.02) { const t = pts.reduce((x, p) => x + Math.exp(-(((p.r.e - a - sl * (p.s - m)) / 0.1) ** 2)), 0); if (t > best[0] + 1e-9) best = [t, a, sl]; }
      const near = pts.filter((p) => Math.abs(p.r.e - best[1] - best[2] * (p.s - m)) < 0.4), ms = near.reduce((a, p) => a + p.s, 0) / near.length, me = near.reduce((a, p) => a + p.r.e, 0) / near.length;
      drift = near.reduce((a, p) => a + (p.s - ms) * (p.r.e - me), 0) / near.reduce((a, p) => a + (p.s - ms) ** 2, 0);
      if (process.env.DEBUG) console.log(`  round ${round}: ${pts.length} points, agree ${(100 * median(miss)).toFixed(1)} cm, depth ${best[1].toFixed(2)}, drift ${(drift * 1000).toFixed(0)} cm/10 m`);
      if (round === rounds - 1) break;
      const seen = new Map(cams.map((o) => [o, []])), lift = new Map(cams.map((o) => [o, []]));
      for (const p of pts) { const k = (p.r.e - p.r.ref.e) / -p.r.ref.e, s = p.r.ref.s + (p.s - p.r.ref.s) * k, y = p.r.ref.up + (p.y - p.r.ref.up) * k; for (const v of p.r.off) if (v[0] > 0.7) { seen.get(v.o).push([s, y, p.r.e, s + v[1], y + v[2]]); lift.get(v.o).push(v[2]); } }
      cams.forEach((o, i) => {
        if (seen.get(o).length < 6) return;
        if (i && (conf.photos[i].alt === undefined || conf.photos[0].alt === undefined)) o.c.up -= median(lift.get(o)); // no altitude recorded: a patch found higher up means the camera stood lower
        rock(o.c, seen.get(o), wide ? 1 : 0.5); // ordinary photos correct each other in turn, so each goes half way
      });
      // Ordinary survey cameras are not mounted dead straight. If they were misread, the depth would drift along the wall.
      if (!wide && F.W > 6) cams.forEach((o) => { o.c.turn += Math.max(-0.03, Math.min(0.03, drift * 0.8)); });
      shiftWall(best[1], best[1]);
    }
    conf.wall.drift = r2(drift * 10);
    if (pts.length >= 8) {
      console.log(`\n${pts.length} points matched. Their depth from the wall plane (negative = towards the street):`);
      const bins = {}; for (const p of pts) { const k = (Math.round(p.r.e / 0.1) * 0.1).toFixed(1).replace("-0.0", "0.0"); bins[k] = (bins[k] || 0) + 1; }
      for (const k of Object.keys(bins).sort((a, b) => a - b)) console.log(`  ${k.padStart(5)} m  ${"#".repeat(bins[k])}`);
      conf.wall.agreement = r2(median(miss)); console.log(`Photos agree to ${(100 * median(miss)).toFixed(0)} cm (median)${median(miss) > 0.1 ? ". That is poor: do not rely on these measurements" : ""}. Depth drifts by ${Math.abs(conf.wall.drift * 100).toFixed(0)} cm per 10 m of wall.`);
    } else { conf.wall.agreement = 9; conf.wall.depth = [0, 0]; shiftWall(0, 0); console.log("\nToo few points matched to find the wall, so the mapped line is used. Do not rely on these measurements; try another part of the front."); }
  }
  if (opt.shift) { const v = Number(opt.shift); if (Number.isNaN(v)) stop("--shift needs a number"); shiftWall(v, v); }
  console.log(`The wall stands ${conf.wall.depth[0].toFixed(2)} m behind the map line at its left end and ${conf.wall.depth[1].toFixed(2)} m at its right end.`);
  conf.photos.forEach((p, i) => { p.up = +cams[i].c.up.toFixed(3); p.turn = +cams[i].c.turn.toFixed(5); p.tilt = cams[i].c.tilt.map((v) => +v.toFixed(5)); });
  if (opt.foot) { if (n && conf.foot) stop("The features' heights start from the present foot. Empty the features list before moving it."); const f = pair(opt.foot, "foot"); conf.foot = [f[0], r2(f[1] + (conf.foot ? conf.foot[1] : 0))]; }
  const zero = conf.foot ? conf.foot[1] : 0; conf.wall.width = r2(F.W);
  save(conf);
  // Features: box = [left, right, bottom, top] read off the straight-on picture
  if (conf.features.length) {
    const rows = [], warn = [];
    let given = 0; // depths written in the file also count from the wall
    conf.features.sort((a, b) => !!b.wall - !!a.wall);
    for (const f of conf.features) {
      const b = [f.box[0], f.box[1], f.box[2] + zero, f.box[3] + zero], grow = (a, c, min) => { const m = (a + c) / 2, h = Math.max(min, c - a) / 2; return [m - h, m + h]; }, pad = f.grow ?? 0.1;
      const q = [...grow(b[0] - pad, b[1] + pad, 0.5), ...grow(b[2] - pad, b[3] + pad, 0.5)];
      const r = f.depth === undefined ? depthOf(cams, q, -2, 1.5) : null, ref = r ? r.ref : pick(cams, (b[0] + b[1]) / 2, (b[2] + b[3]) / 2)?.c;
      if (!ref) { f.measured = null; f.note = "**not in any photo**"; warn.push(f.id); continue; }
      const good = r && !r.edge && r.match > 0.6 && r.clear > 0.02 && r.loose <= 0.25, e = typeof f.depth === "number" ? f.depth + given : good ? r.e : 0, m = (e - ref.e) / -ref.e;
      if (f.wall && good) given = r.e;
      const errs = good ? r.off.filter((v) => v[0] > 0.6).map((v) => Math.hypot(v[1], v[2])) : [], err = errs.length ? Math.max(...errs) : null;
      const S = (v) => ref.s + (v - ref.s) * m, Yt = (v) => ref.up + (v - ref.up) * m - zero;
      f.measured = { left: r2(S(b[0])), above: r2(Yt(b[2])), width: r2((b[1] - b[0]) * m), height: r2((b[3] - b[2]) * m), depth: r2(typeof f.depth === "number" ? f.depth : e), depthError: good ? r2(r.loose) : null, error: err === null ? null : r2(err) };
      f.note = f.depth !== undefined ? "depth given" : good ? `${Math.round(err * 100)} cm` : "**depth not found**";
      if (f.depth === undefined && !good) warn.push(f.id);
    }
    const wall = conf.features.find((f) => f.wall && f.depth === undefined), zeroDepth = wall?.measured && !warn.includes(wall.id) ? wall.measured.depth : 0; // the feature marked "wall": true is plain wall: depths count from it
    for (const f of conf.features) { const M = f.measured; if (!M) { rows.push(`| ${f.id} | ${f.name || ""} | | | | | ${f.note} |`); delete f.note; continue; } if (f.depth === undefined) M.depth = r2(M.depth - zeroDepth); rows.push(`| ${f.id} | ${f.name || ""} | ${M.left.toFixed(2)} | ${M.above.toFixed(2)} | ${M.width.toFixed(2)} × ${M.height.toFixed(2)} | ${M.depth > 0 ? "+" : ""}${M.depth.toFixed(2)}${M.depthError ? " ± " + M.depthError.toFixed(2) : ""} | ${f.note} |`); delete f.note; }
    const table = ["| ID | Element | From left (m) | Above pavement (m) | W × H (m) | Depth from wall (m) | Photos differ by |", "|---|---|---|---|---|---|---|", ...rows].join("\n");
    console.log("\n" + table + "\nDepth: + is recessed, - stands proud, counted from " + (zeroDepth ? `the plain wall (${wall.id}).` : "the plane of the picture, often the window glass. Mark a stretch of plain wall with \"wall\": true to count from that.") + (warn.length ? `\nCheck by eye: ${warn.join(", ")}. Railings, glass and plain walls are hard to match; give "depth" in the file if you know it.` : ""));
    writeFileSync(DIR + "measurements.md", table + "\n"); save(conf);
  }
  if (!conf.foot) console.log("\nHeights are above the camera for now. Read the foot of the wall off the picture and run: solve " + name + " --foot along,height");
  const win = windowOf(conf, F), px = Math.min(50, 1900 / (win[1] - win[0]));
  writePng(DIR + "real.png", flatten(cams, win, Math.min(100, 6000 / (win[1] - win[0]))));
  console.log("\nPictures:"); await chrome((b) => sheet(b, DIR + "elevation.png", [[DIR + "real.png", `${name}: photo ${conf.photos[0].date}, ${conf.photos[0].by}, ${conf.photos[0].licence}. Grid 1 m`]], win, px, zero, conf.features));
}

// ---------- look ----------
async function look() {
  const conf = load(), v = pos.slice(2).map(Number), zero = conf.foot ? conf.foot[1] : 0;
  if (v.length !== 4 || v.some(Number.isNaN) || v[1] <= v[0] || v[3] <= v[2]) stop("look needs <left> <right> <bottom> <top> in metres, as read off the picture.");
  const win = [v[0], v[1], v[2] + zero, v[3] + zero], px = Math.min(300, 1500 / Math.max(v[1] - v[0], v[3] - v[2])), views = [], { cams } = solvePhotos(conf, true);
  writePng(DIR + "look-real.png", flatten(cams, win, px)); views.push([DIR + "look-real.png", `real, ${conf.photos[0].date}`]);
  if (existsSync(DIR + "game.json")) { const g = JSON.parse(readFileSync(DIR + "game.json", "utf8")), im = decode(DIR + "game.png"); views.push([DIR + "look-game.png", "game"]); writePng(DIR + "look-game.png", crop(im, g, win, px)); }
  console.log("Pictures:"); await chrome((b) => sheet(b, DIR + "look.png", views, win, px, zero, []));
}
function crop(im, g, [s0, s1, y0, y1], px) {
  const w = Math.round((s1 - s0) * px), h = Math.round((y1 - y0) * px), d = Buffer.alloc(w * h * 3);
  for (let j = 0, o = 0; j < h; j++) for (let i = 0; i < w; i++, o += 3) { const x = Math.floor((s0 + (i + 0.5) / px - g.win[0]) * g.ppm), y = Math.floor((g.win[3] - y1 + (j + 0.5) / px) * g.ppm); if (x >= 0 && y >= 0 && x < im.w && y < im.h) im.d.copy(d, o, (y * im.w + x) * 3, (y * im.w + x) * 3 + 3); }
  return { w, h, d };
}

// ---------- compare ----------
async function compare() {
  const conf = load(); if (!conf.foot) stop("Set the foot of the wall first: solve " + name + " --foot along,height (read both off elevation.png)");
  const html = root + "dist/rendez-vous.html"; if (!existsSync(html)) stop("Build the game first: npm run build");
  const newest = Math.max(statSync(root + "template.html").mtimeMs, ...readdirSync(root + "src").map((f) => statSync(root + "src/" + f).mtimeMs)); if (newest > statSync(html).mtimeMs + 1000) stop("The game's source is newer than the built game. Run: npm run build");
  const { F, cams } = solvePhotos(conf, true), shot = conf.photos[0], win = windowOf(conf, F), zero = conf.foot[1], ppm = Math.min(100, 6000 / (win[1] - win[0])), VW = 1800, VH = 1200;
  const at = (s, e) => unproject(F.L[0] + F.ex[0] * s + F.inn[0] * e, F.L[1] + F.ex[1] * s + F.inn[1] * e), foot = at(conf.foot[0], -0.4);
  const used = new Set(); for (let s = win[0]; s <= win[1]; s += 0.25) for (let y = win[2]; y <= win[3]; y += 0.25) { const o = pick(cams, s, y); if (o) used.add(o); }
  const tmp = mkdtempSync(join(tmpdir(), "measure-"));
  await chrome(async (browser) => {
    const page = await browser.newPage(); page.on("pageerror", (e) => console.log("game error: " + e.message));
    await page.setViewport({ width: VW, height: VH, deviceScaleFactor: 1 }); await page.setOfflineMode(true);
    await page.goto("file://" + encodeURI(html) + "?q=high"); await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
    await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
    // Only the buildings and the street: no moving traffic, people, trees or parked cars in front. Steady exposure, no grain.
    const cam = await page.evaluate(async ({ foot, at, day }) => {
      const r = window.__rdv, R = r.R, u = R.film.uniforms, frame = () => new Promise((f) => requestAnimationFrame(f));
      R.lockResolution = true; for (const c of r.traffic.cars.splice(0)) c.mesh.visible = false; r.life.hide(true); r.props.hide(true);
      const ex = day ? 0.8 : 1; Object.defineProperty(u.exposure, "value", { get: () => ex, set() {} }); Object.defineProperty(u.grain, "value", { get: () => 0, set() {} });
      if (day) { R.scene.environmentIntensity = 4; if (R.csm) for (const l of R.csm.lights) l.color.set(0xffffff); }
      document.body.insertAdjacentHTML("beforeend", "<style>body > *:not(:has(canvas)):not(canvas) { visibility: hidden !important } #hud, #flyhelp, #compass, #credits, button { visibility: hidden !important }</style>");
      const ground = async (a, b) => { r.lookFrom(a, b, 5, 0, 0); await frame(); await frame(); return R.camera.position.y - 5; };
      const here = []; for (const p of at) here.push(await ground(...p)); return { foot: await ground(...foot), here };
    }, { foot, at: [...used].map((o) => [o.c.lat, o.c.lon]), day: !!opt.daylight });
    const vf = 74, hf = (2 * Math.atan((Math.tan((vf * rad) / 2) * VW) / VH)) / rad, foc = VH / 2 / Math.tan((vf * rad) / 2), span = (a, b, f) => { const n = Math.max(1, Math.ceil((b - a) / (f * 0.6))); return Array.from({ length: n }, (_, i) => a + ((i + 0.5) * (b - a)) / n); };
    let k = 0; for (const o of used) {
      const c = o.c, height = cam.foot - zero + c.up - cam.here[k++]; // the same height above the pavement as the real camera
      if (height < 0.6) stop("The camera would stand below the street in the game. Check --foot.");
      const wide = c.type === "360", deg = (s, y) => [Math.atan2(s - c.s, -c.e) / rad, Math.atan2(y - c.up, -c.e) / rad];
      const yaws = wide ? span(deg(win[0], 0)[0], deg(win[1], 0)[0], hf) : [-(c.rel + c.turn) / rad], pitches = wide ? span(deg(0, win[2])[1], deg(0, win[3])[1], vf) : [0]; o.tiles = [];
      for (const yaw of yaws) for (const pitch of pitches) {
        const f = join(tmp, "t.png");
        await page.evaluate(async (a, vf) => { const r = window.__rdv, R = r.R, frame = () => new Promise((f) => requestAnimationFrame(f)); r.lookFrom(...a); R.lockResolution = true; R.camera.fov = vf; R.camera.updateProjectionMatrix(); for (let i = 0; i < 14; i++) await frame(); }, [c.lat, c.lon, height, yaw + F.az / rad, pitch], vf); // 14 frames: every shadow cascade redrawn twice
        await page.screenshot({ path: f }); o.tiles.push({ im: decode(f), yaw: yaw * rad, pitch: pitch * rad });
      }
    }
    // flatten the game's pictures exactly like the photos
    const game = flatten(cams, win, ppm, (o, s, yy, out) => {
      const ds = s - o.c.s, de = -o.c.e, y = yy - o.c.up; let score = 0.499, hit = null;
      for (const t of o.tiles) {
        const fw = ds * Math.sin(t.yaw) + de * Math.cos(t.yaw), rt = ds * Math.cos(t.yaw) - de * Math.sin(t.yaw), z = fw * Math.cos(t.pitch) + y * Math.sin(t.pitch), up = y * Math.cos(t.pitch) - fw * Math.sin(t.pitch); if (z <= 0) continue;
        const px = VW / 2 + (foc * rt) / z, py = VH / 2 - (foc * up) / z, c = Math.max(Math.abs(px / VW - 0.5), Math.abs(py / VH - 0.5)); if (c < score) { score = c; hit = [t.im.d, ((py | 0) * VW + (px | 0)) * 3]; }
      }
      if (!hit) return false; out[0] = hit[0][hit[1]]; out[1] = hit[0][hit[1] + 1]; out[2] = hit[0][hit[1] + 2]; return true;
    });
    writePng(DIR + "game.png", game); writeFileSync(DIR + "game.json", JSON.stringify({ win, ppm, daylight: !!opt.daylight }));
    const real = flatten(cams, win, ppm); writePng(DIR + "real.png", real); writePng(DIR + "edges.png", edges(real, game));
    const px = Math.min(50, 1900 / (win[1] - win[0]));
    console.log("Pictures:");
    await sheet(browser, DIR + "compare.png", [[DIR + "real.png", `real, ${shot.date}`], [DIR + "game.png", "game" + (opt.daylight ? ", neutral light" : ", dawn")]], win, px, zero, []);
    await sheet(browser, DIR + "overlay.png", [[DIR + "edges.png", "outlines: red = real, blue = game, dark = both"]], win, px, zero, []);
  }, process.platform === "darwin" ? ["--use-angle=metal", "--enable-gpu"] : []).finally(() => rmSync(tmp, { recursive: true, force: true }));
  writeFileSync(DIR + "compare.html", `<!doctype html><meta charset=utf-8><title>${name}: real and game</title><body style="margin:0;background:#181818;color:#ddd;font:15px sans-serif"><div style="padding:10px 14px">${name} · left: photo ${shot.date}, ${esc(shot.by)}, ${esc(shot.licence)} · right: game &nbsp; <input id=r type=range min=0 max=100 value=50 style="width:40vw;vertical-align:middle" aria-label="Move between photo and game"> <label><input type=checkbox id=o> outlines</label></div><div style="position:relative;max-width:${Math.round((1.4 * 900 * (win[1] - win[0])) / (win[3] - win[2]))}px"><img src=game.png style="width:100%;display:block"><img id=a src=real.png style="position:absolute;left:0;top:0;width:100%"><img id=e src=edges.png style="position:absolute;left:0;top:0;width:100%;display:none"></div><script>const s=()=>{a.style.clipPath="inset(0 "+(100-r.value)+"% 0 0)";e.style.display=o.checked?"":"none"};r.oninput=o.onchange=s;s()</script>`);
  console.log("  " + DIR.replace(root, "") + "compare.html  (double-click: slider between photo and game)");
}
function edges(a, b) { // outlines of both pictures in one
  const { w, h } = a, one = (im) => {
    const g = new Float32Array(w * h), t = new Float32Array(w * h), o = new Float32Array(w * h), R = 2; for (let i = 0; i < g.length; i++) g[i] = im.d[i * 3] * 0.3 + im.d[i * 3 + 1] * 0.59 + im.d[i * 3 + 2] * 0.11;
    for (let y = R; y < h - R; y++) for (let x = R; x < w - R; x++) { let s = 0; for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) s += g[(y + j) * w + x + i]; t[y * w + x] = s / 25; }
    for (let y = R + 2; y < h - R - 2; y++) for (let x = R + 2; x < w - R - 2; x++) { const i = y * w + x; o[i] = Math.hypot(t[i + 2] - t[i - 2], t[i + 2 * w] - t[i - 2 * w]); }
    const top = Float32Array.from(o.filter((_, i) => i % 7 === 0)).sort(), k = top[Math.floor(top.length * 0.93)] || 1; return o.map((v) => Math.min(1, v / k));
  };
  const p = one(a), q = one(b), d = Buffer.alloc(w * h * 3); for (let i = 0; i < p.length; i++) { const r = p[i] ** 1.5, s = q[i] ** 1.5; d[i * 3] = 255 * (1 - s); d[i * 3 + 1] = 255 * (1 - Math.max(r, s) * 0.85); d[i * 3 + 2] = 255 * (1 - r); } return { w, h, d };
}

await { find, solve, look, compare }[cmd]();
