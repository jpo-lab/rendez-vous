// Palais Garnier. Sizes and their sources are in references/palais-garnier.md: front from a 2018 photo and the city
// survey, roofs from the IGN LiDAR heights, sides from Garnier's own 1861 drawing.
// Building axes: x towards Rue Halevy, z towards the square, y up from the forecourt.
import * as THREE from "three";
import { terrain } from "./data.js";
import { cloth } from "./flags.js";
import { buildBack, operaForecourt, RING } from "./garnier-back.js";

const O = [1613.65, 515.5], EX = [0.9621, -0.2728], EZ = [0.2728, 0.9621];
const SET = -6.1; // the recessed front stands this far behind the mapped outline: city survey, photos and laser agree
const PI = Math.PI, SIDES = [-1, 1];
const BAY = 7.63, PAV = 23.35, HALF = 5.35, WIDE = 18; // bay spacing; middle and half width of a pavilion; half width of the centre
const FLOOR = 1.6, ORDER = 10.4, CAP = 20.8, TOP = 23.5; // floor above the steps; columns stand on, end at; cornice top

export const ashlar = [1, 0.975, 0.92], stone = [0.44, 0.39, 0.31], pale = [0.52, 0.47, 0.38], shade = [0.26, 0.225, 0.175], carved = [0.47, 0.435, 0.365], dim = [0.2, 0.17, 0.13];
const pink = [0.34, 0.235, 0.19], blue = [0.27, 0.3, 0.31], grey = [0.5, 0.48, 0.49], inner = [0.085, 0.062, 0.048], red = [0.36, 0.13, 0.09];
export const gold = [1.05, 0.68, 0.2], copper = [0.23, 0.38, 0.32], bronze = [0.2, 0.3, 0.25], lead = [0.3, 0.33, 0.33];
export const iron = [0.03, 0.032, 0.03], wood = [0.13, 0.08, 0.05], glass = [0.035, 0.035, 0.04], dark = [0.1, 0.08, 0.065];

// ---------- lettering ----------
const NAMES = ["ROSSINI", "AUBER", "BEETHOVEN", "MOZART", "SPONTINI", "MEYERBEER", "HALEVY"];
function signSheet() {
  const c = typeof document === "undefined" ? null : document.createElement("canvas"), uv = {}; // test/ruc.mjs builds the city without a browser
  if (c) { c.width = 2048; c.height = 1024; }
  const g = c ? c.getContext("2d") : new Proxy({}, { get: () => () => {}, set: () => true });
  const plate = (id, x, y, w, h, bg, text, size, colour, spacing = 0) => {
    g.fillStyle = bg; g.fillRect(x, y, w, h);
    if (h < 150) { // veins of the marble
      g.strokeStyle = "rgba(255,225,205,.13)"; g.lineWidth = 2;
      for (let i = 0; i < w / 28; i++) { const a = x + ((i * 97) % w); g.beginPath(); g.moveTo(a, y); g.lineTo(a + 18 - ((i * 13) % 40), y + h); g.stroke(); }
    }
    g.font = `600 ${size}px Optima, "Gill Sans", "Trebuchet MS", sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
    if ("letterSpacing" in g) g.letterSpacing = spacing + "px";
    g.fillStyle = "rgba(20,8,4,.7)"; g.fillText(text, x + w / 2 + 2, y + h / 2 + 4); g.fillStyle = colour; g.fillText(text, x + w / 2, y + h / 2 + 1, w - 20);
    uv[id] = [(x + 1) / 2048, (x + w - 1) / 2048, 1 - (y + h - 1) / 1024, 1 - (y + 1) / 1024];
  };
  const rouge = "#96503c", or = "#f0c465";
  plate("main", 0, 0, 2048, 90, rouge, "·  ACADEMIE  ·  NATIONALE  ·  DE  ·  MUSIQUE  ·", 66, or, 9);
  plate("west", 0, 110, 640, 80, rouge, "· CHOREGRAPHIE ·", 58, or, 5);
  plate("east", 660, 110, 640, 80, rouge, "· POESIE LYRIQUE ·", 58, or, 5);
  NAMES.forEach((n, i) => plate(n, (i % 4) * 500, 210 + (i >> 2) * 76, 480, 64, "#8d7565", n, 42, "#ead9b4", 7));
  plate("N", 0, 400, 256, 256, "#94a5a8", "N", 200, "#e6c98a"); plate("E", 270, 400, 256, 256, "#6d2a22", "E", 200, or);
  // two hanging posters of the back, painted freely: x, colours of the field, words
  [["banA", 560, ["#1b1430", "#5a2a55", "#c9783f"], "VISITEZ L'OPÉRA"], ["banB", 660, ["#d8452b", "#e0582f", "#d8452b"], "SAISON"]].forEach(([id, x, f, words]) => { const y = 400, w = 92, h = 440, b = g.createLinearGradient?.(0, y + 60, 0, y + h - 70); g.fillStyle = "#e9e8e4"; g.fillRect(x, y, w, h); f.forEach((t, i) => b?.addColorStop(i / 2, t)); g.fillStyle = b ?? "#000"; g.fillRect(x, y + 58, w, h - 124);
    if ("letterSpacing" in g) g.letterSpacing = "0px"; g.textAlign = "center"; g.fillStyle = "#1c1b20"; g.font = "600 15px Optima, 'Gill Sans', sans-serif"; g.fillText("OPÉRA", x + w / 2, y + 22); g.font = "600 9px Optima, 'Gill Sans', sans-serif"; g.fillText("NATIONAL DE PARIS", x + w / 2, y + 39); g.fillStyle = "#f2efe8"; g.font = "600 12px Optima, 'Gill Sans', sans-serif"; g.fillText(words, x + w / 2, y + 78, w - 10); if (id === "banB") for (let i = 0; i < 20; i++) { g.fillStyle = "rgba(255,250,240,.75)"; g.fillRect(x + 12, y + 98 + i * 13, 30 + ((i * 37) % 38), i % 4 ? 2 : 5); } else { for (let i = 0; i < 9; i++) { g.fillStyle = `rgba(255,205,130,${0.1 + i * 0.03})`; g.beginPath(); g.ellipse(x + w / 2, y + 250, 42 - i * 4, 70 - i * 7, 0, 0, 7); g.fill(); } }
    uv[id] = [(x + 1) / 2048, (x + w - 1) / 2048, 1 - (y + h - 1) / 1024, 1 - (y + 1) / 1024]; });
  if (!c) return { map: null, uv }; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return { map: t, uv };
}

// ---------- materials: the ordinary ones plus soft light from the forecourt lamps ----------
function materials(M, base, map) {
  const K = new THREE.Color(1.25, 1.25, 1.25), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, color: K, metalness: 0, ...o });
  M.opStone = M.stone.clone(); M.opStone.color.setRGB(2.95, 3.2, 3.35); // the block photo averages 0.22, 0.18, 0.13: bring it to the same limestone as the carved parts
  M.opPlain = std({ roughness: 0.82, side: THREE.DoubleSide });
  M.opGilt = std({ roughness: 0.34, metalness: 0.5, envMapIntensity: 1.1, side: THREE.DoubleSide });
  M.opGlass = std({ roughness: 0.08, metalness: 0.1, envMapIntensity: 1.3 });
  M.opSign = std({ map, roughness: 0.6 });
  const hook = (weather) => (sh) => {
    sh.uniforms.opO = { value: new THREE.Vector3(O[0], base, O[1]) }; sh.uniforms.opX = { value: new THREE.Vector2(...EX) };
    sh.vertexShader = "uniform vec3 opO; uniform vec2 opX; varying vec3 vOp;\n" + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
      { vec3 d = position - opO; vOp = vec3(dot(d.xz, opX), d.y, dot(d.xz, vec2(-opX.y, opX.x))); }`);
    // The four surveyed lamps in front stand at x 17 and 36. Inside, the arcade and the loggia keep a low warm light.
    sh.fragmentShader = `varying vec3 vOp;
      float opH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float opN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
        return mix(mix(mix(opH(i), opH(i + e.yxx), f.x), mix(opH(i + e.xyx), opH(i + e.yyx), f.x), f.y), mix(mix(opH(i + e.xxy), opH(i + e.yxy), f.x), mix(opH(i + e.xyy), opH(i + 1.0), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      ${weather ? "\n#ifndef CLEAN\n{ float n = 0.45 * opN(vOp * 0.4) + 0.35 * opN(vOp * vec3(2.4, 0.3, 2.4)) + 0.2 * opN(vOp * 5.0); diffuseColor.rgb *= (0.62 + 0.68 * n) * mix(vec3(0.92, 0.96, 1.0), vec3(1.06, 1.0, 0.9), n) * mix(0.82, 1.0, smoothstep(0.0, 2.2, vOp.y)); } \n#endif" : ""} // soot, rain streaks, damp foot
      { vec3 p = vec3(abs(vOp.x), vOp.y, vOp.z);
        vec3 a = p - vec3(17.0, 5.0, 11.0), b = p - vec3(36.5, 5.0, 17.6);
        float lamps = 1.0 / (1.0 + dot(a, a) / 90.0) + 1.0 / (1.0 + dot(b, b) / 90.0);
        float inside = step(p.z, -6.25) * step(-14.8, p.z) * step(p.x, 28.4);
        float hall = inside * step(p.y, 8.95), loggia = inside * step(10.3, p.y) * step(p.y, 20.7);
        totalEmissiveRadiance += diffuseColor.rgb * ((0.07 + 0.34 * lamps) * vec3(1.0, 0.86, 0.66) + (0.38 * hall + 0.22 * loggia) * vec3(1.0, 0.66, 0.34)); }`);
  };
  for (const k of ["opStone", "opPlain", "opGilt", "opGlass", "opSign"]) {
    const m = M[k], w = k === "opStone" || k === "opPlain", id = w ? "garnierStone" : "garnier"; m.userData = { hook: hook(w), hookKey: id }; m.onBeforeCompile = m.userData.hook; m.customProgramCacheKey = () => id;
  }
}

// ---------- drawing kit ----------
// A facade frame: origin (ox, oz) in building axes, facing (nx, nz). Then x runs to the viewer's right, z outwards.
// `site` lets another building reuse the kit: { O, EX, EZ, keys: material names in place of the op ones }.
export function frame(geo, base, uvs, ox, oz, nx = 0, nz = 1, site = { O, EX, EZ }) {
  const { O, EX, EZ, keys = {} } = site;
  const l = Math.hypot(nx, nz); nx /= l; nz /= l;
  const L = (x, y, z) => { const a = ox + nz * x + nx * z, b = oz - nx * x + nz * z; return [O[0] + EX[0] * a + EZ[0] * b, base + y, O[1] + EX[1] * a + EZ[1] * b]; };
  const N = (x, y, z) => { const l = Math.hypot(x, y, z); if (l > 1) { x /= l; y /= l; z /= l; } // longer than 1 would wrap round when packed
    const a = nz * x + nx * z, b = -nx * x + nz * z; return [EX[0] * a + EZ[0] * b, y, EX[1] * a + EZ[1] * b]; };
  const [gx, , gz] = site.keys ? L(0, 0, 0) : [O[0], 0, O[1]], G = (key) => geo(gx, gz, keys[key] || key), F = { L, N };
  const dim = (t, k) => [t[0] * k, t[1] * k, t[2] * k];
  const quad = F.quad = (key, a, b, c, d, n, t, uv = [0, 1, 0, 1], tb = t) => G(key).quad(L(...a), L(...b), L(...c), L(...d), N(...n), uv, tb, t);
  const box = F.box = (key, x0, x1, y0, y1, z0, z1, t, back = false) => {
    const u = [x0 / 4, x1 / 4, y0 / 4, y1 / 4], s = [z0 / 4, z1 / 4, y0 / 4, y1 / 4], h = [x0 / 4, x1 / 4, z0 / 4, z1 / 4];
    quad(key, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], t, u);
    quad(key, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], t, s);
    quad(key, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], t, s);
    quad(key, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], t, h);
    if (y0 > 0.5) quad(key, [x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, -1, 0], dim(t, 0.7), h);
    if (back) quad(key, [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, -1], t, u);
  };
  F.flag = (id, foot, top, o) => cloth(G("flag"), L(...foot), L(...top), id, o); // moves in the wind: src/flags.js
  F.sign = (id, x0, x1, y0, y1, z) => quad("opSign", [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], [0, 0, 1], [0.8, 0.8, 0.8], uvs[id]);
  // A smooth sheet through rows of { p, n }, wound to face along its normals.
  const sheet = F.sheet = (key, rows, t) => {
    const g = G(key), v = rows.map((r) => r.map(({ p, n }) => { const P = L(...p), Q = N(...n); return { i: g.v(P[0], P[1], P[2], Q[0], Q[1], Q[2], p[0] / 4, p[1] / 4, t[0], t[1], t[2]), P, Q }; }));
    const tri = (a, b, c) => {
      const u = [0, 1, 2].map((k) => b.P[k] - a.P[k]), w = [0, 1, 2].map((k) => c.P[k] - a.P[k]);
      const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; if (Math.hypot(...m) < 1e-7) return;
      const s = m[0] * (a.Q[0] + b.Q[0] + c.Q[0]) + m[1] * (a.Q[1] + b.Q[1] + c.Q[1]) + m[2] * (a.Q[2] + b.Q[2] + c.Q[2]);
      if (s >= 0) g.tri(a.i, b.i, c.i); else g.tri(a.i, c.i, b.i);
    };
    for (let i = 0; i + 1 < v.length; i++) for (let j = 0; j + 1 < v[i].length; j++) { tri(v[i][j], v[i][j + 1], v[i + 1][j + 1]); tri(v[i][j], v[i + 1][j + 1], v[i + 1][j]); }
  };
  // A turned shape about a vertical axis: profile [[radius, y], ...]. hard = crisp mouldings, flutes = shallow grooves.
  const lathe = F.lathe = (key, x, z, prof, t, n = 16, { hard = false, a0 = 0, a1 = 2 * PI } = {}) => {
    const seg = prof.slice(1).map((q, i) => { const p = prof[i], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[1] - p[1]) / d, (p[0] - q[0]) / d]; });
    const row = ([r, y], [nr, ny]) => Array.from({ length: n + 1 }, (_, j) => { const a = a0 + ((a1 - a0) * j) / n, c = Math.cos(a), s = Math.sin(a); return { p: [x + r * c, y, z + r * s], n: [nr * c, ny, nr * s] }; });
    if (hard) return seg.forEach((m, i) => sheet(key, [row(prof[i], m), row(prof[i + 1], m)], t));
    sheet(key, prof.map((p, i) => { const a = seg[Math.max(0, i - 1)], b = seg[Math.min(seg.length - 1, i)], m = [a[0] + b[0], a[1] + b[1]], d = Math.hypot(...m) || 1; return row(p, [m[0] / d, m[1] / d]); }), t);
  };
  F.shaft = (key, x, z, y0, y1, r0, r1, t, flutes = 20) => { // fluted: alternate flat facets catch the light
    const n = flutes * 2, at = (j, r) => { const a = (j / n) * 2 * PI, q = r * (j % 2 ? 0.92 : 1); return [x + q * Math.cos(a), z + q * Math.sin(a)]; };
    for (let j = 0; j < n; j++) { const a = at(j, r0), b = at(j + 1, r0), c = at(j + 1, r1), d = at(j, r1), dx = b[0] - a[0], dz = b[1] - a[1], m = Math.hypot(dx, dz);
      quad(key, [a[0], y0, a[1]], [b[0], y0, b[1]], [c[0], y1, c[1]], [d[0], y1, d[1]], [dz / m, 0, -dx / m], t); }
  };
  const ball = F.ball = (key, x, y, z, rx, ry, rz, t, n = 8, m = 5) => sheet(key, Array.from({ length: m + 1 }, (_, i) => { const b = -PI / 2 + (i / m) * PI, cb = Math.cos(b), sb = Math.sin(b);
    return Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * 2 * PI, q = [cb * Math.cos(a), sb, cb * Math.sin(a)], w = [q[0] / rx, q[1] / ry, q[2] / rz], d = Math.hypot(...w) || 1; return { p: [x + q[0] * rx, y + q[1] * ry, z + q[2] * rz], n: [w[0] / d, w[1] / d, w[2] / d] }; }); }), t);
  // A limb, garland or fold of cloth: a tube through [x, y, z, radius] with rounded ends.
  const tube = F.tube = (key, pts, t, n = 7, fold = 0, ends = true) => {
    const pl = Math.max(3, Math.round(n / 2)); if (fold) n = pl * 4; // four points to each pleat
    const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (v) => { const d = Math.hypot(...v) || 1; return [v[0] / d, v[1] / d, v[2] / d]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const all = unit(sub(pts[pts.length - 1], pts[0])), ref = Math.abs(all[1]) > 0.75 ? [0, 0, 1] : [0, 1, 0], rows = [];
    pts.forEach((p, i) => {
      const A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], T = unit(sub(B, A)), U = unit(cross(ref, T)), V = cross(T, U), sl = -(B[3] - A[3]) / (Math.hypot(...sub(B, A)) || 1);
      const ring = (c, r, k) => Array.from({ length: n + 1 }, (_, j) => { const a = (j / n) * 2 * PI, f = 1 - fold * (0.5 - 0.5 * Math.cos(a * pl)), tw = fold * 0.5 * pl * Math.sin(a * pl), ca = Math.cos(a), sa = Math.sin(a), d = [0, 1, 2].map((q) => U[q] * ca + V[q] * sa); return { p: [0, 1, 2].map((q) => c[q] + d[q] * r * f), n: unit([0, 1, 2].map((q) => (d[q] + tw * (V[q] * ca - U[q] * sa)) * (k ? 0.3 : 1) + T[q] * (k || sl))) }; });
      const tip = (k) => ring([p[0] + T[0] * k * p[3] * 0.6, p[1] + T[1] * k * p[3] * 0.6, p[2] + T[2] * k * p[3] * 0.6], p[3] * 0.25, k);
      if (!i && ends) rows.push(tip(-1)); rows.push(ring(p, p[3], 0)); if (i === pts.length - 1 && ends) rows.push(tip(1));
    });
    sheet(key, rows, t);
  };
  // Part of a ring in the facade plane: arch mouldings, round frames.
  F.band = (key, cx, cy, r0, r1, z0, z1, t, a0 = 0, a1 = PI, n = 24) => {
    const at = (r, a, z) => [cx + r * Math.cos(a), cy + r * Math.sin(a), z];
    for (let k = 0; k < n; k++) { const a = a0 + ((a1 - a0) * k) / n, b = a0 + ((a1 - a0) * (k + 1)) / n, m = (a + b) / 2, c = Math.cos(m), s = Math.sin(m);
      quad(key, at(r0, a, z1), at(r1, a, z1), at(r1, b, z1), at(r0, b, z1), [0, 0, 1], t, [r0 / 4, r1 / 4, a, b]);
      quad(key, at(r1, a, z0), at(r1, b, z0), at(r1, b, z1), at(r1, a, z1), [c, s, 0], t); quad(key, at(r0, a, z0), at(r0, b, z0), at(r0, b, z1), at(r0, a, z1), [-c, -s, 0], dim(t, 0.75)); }
  };
  F.disc = (key, cx, cy, z, r, t, n = 20, id = null) => { const u = id ? uvs[id] : [0, 1, 0, 1], um = (u[0] + u[1]) / 2, vm = (u[2] + u[3]) / 2, g = G(key), q = N(0, 0, 1);
    const v = (x, y) => { const p = L(cx + x * r, cy + y * r, z); return g.v(p[0], p[1], p[2], q[0], q[1], q[2], um + (x * (u[1] - u[0])) / 2, vm + (y * (u[3] - u[2])) / 2, t[0], t[1], t[2]); };
    const c = v(0, 0); let a = v(1, 0); for (let k = 1; k <= n; k++) { const b = v(Math.cos((k / n) * 2 * PI), Math.sin((k / n) * 2 * PI)); g.tri(c, a, b); a = b; } }; // counter-clockwise as the viewer sees it
  // A wall from y0 to y1 with rectangular openings [x0, x1, y0, y1], their sides, and glass behind.
  F.wall = (key, x0, x1, y0, y1, z, holes, t, depth = 0.5) => {
    const xs = [...new Set([x0, x1, ...holes.flatMap((h) => [h[0], h[1]])])].sort((a, b) => a - b), ys = [...new Set([y0, y1, ...holes.flatMap((h) => [h[2], h[3]])])].sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < ys.length; j++) { const mx = (xs[i] + xs[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2;
      if (!holes.some((h) => mx > h[0] && mx < h[1] && my > h[2] && my < h[3])) quad(key, [xs[i], ys[j], z], [xs[i + 1], ys[j], z], [xs[i + 1], ys[j + 1], z], [xs[i], ys[j + 1], z], [0, 0, 1], t, [xs[i] / 4, xs[i + 1] / 4, ys[j] / 4, ys[j + 1] / 4]); }
    for (const [a, b, c, d] of holes) { const r = z - depth;
      quad("opPlain", [a, c, r], [a, c, z], [a, d, z], [a, d, r], [1, 0, 0], shade); quad("opPlain", [b, c, z], [b, c, r], [b, d, r], [b, d, z], [-1, 0, 0], shade);
      quad("opPlain", [a, d, z], [b, d, z], [b, d, r], [a, d, r], [0, -1, 0], shade); quad("opPlain", [a, c, z], [b, c, z], [b, c, r], [a, c, r], [0, 1, 0], stone);
      F.window(a, b, c, d, r); }
  };
  F.window = (a, b, c, d, z, lit = glass) => { quad("opGlass", [a, c, z], [b, c, z], [b, d, z], [a, d, z], [0, 0, 1], lit);
    const m = (a + b) / 2, w = 0.06; for (const x of [a + w, m, b - w]) box("opPlain", x - w, x + w, c, d, z, z + 0.08, wood); const rows = Math.max(1, Math.round((d - c) / 1.5)); for (let i = 0; i <= rows; i++) { const y = c + ((d - c) * i) / rows; box("opPlain", a, b, Math.max(c, y - w), Math.min(d, y + w), z, z + 0.07, wood); } };
  // A storey pierced by round-headed openings { c, w, s: springing }, open from `foot` up, with their vaulted sides.
  F.arcade = (key, x0, x1, top, z, ops, t, depth, foot = FLOOR, n = 20) => {
    let at = x0; const wallTo = (x) => { if (x > at + 0.01) quad(key, [at, -2.5, z], [x, -2.5, z], [x, top, z], [at, top, z], [0, 0, 1], t, [at / 4, x / 4, -0.625, top / 4]); };
    for (const o of ops) { const r = o.w / 2; wallTo(o.c - r); at = o.c + r;
      quad(key, [o.c - r, -2.5, z], [o.c + r, -2.5, z], [o.c + r, foot, z], [o.c - r, foot, z], [0, 0, 1], t, [(o.c - r) / 4, (o.c + r) / 4, -0.625, foot / 4]);
      for (const s of SIDES) quad(key, [o.c + s * r, foot, z], [o.c + s * r, foot, z - depth], [o.c + s * r, o.s, z - depth], [o.c + s * r, o.s, z], [-s, 0, 0], dim(t, 0.8), [0, depth / 4, foot / 4, o.s / 4]);
      for (let k = 0; k < n; k++) { const a = PI - (k / n) * PI, b = PI - ((k + 1) / n) * PI, xa = o.c + Math.cos(a) * r, xb = o.c + Math.cos(b) * r, ya = o.s + Math.sin(a) * r, yb = o.s + Math.sin(b) * r, m = (a + b) / 2;
        quad(key, [xa, ya, z], [xb, yb, z], [xb, top, z], [xa, top, z], [0, 0, 1], t, [xa / 4, xb / 4, ya / 4, top / 4]);
        quad(key, [xa, ya, z], [xb, yb, z], [xb, yb, z - depth], [xa, ya, z - depth], [-Math.cos(m), -Math.sin(m), 0], dim(t, 0.7), [0, 0.3, 0, depth / 4]); }
      F.band("opPlain", o.c, o.s, r, r + 0.32, z, z + 0.1, stone); F.band("opPlain", o.c, o.s, r + 0.32, r + 0.72, z, z + 0.2, pale);
      box("opPlain", o.c - 0.36, o.c + 0.36, o.s + r - 0.1, 9.0, z, z + 0.5, pale); for (const d of [-0.2, 0, 0.2]) box("opPlain", o.c + d - 0.05, o.c + d + 0.05, o.s + r, 8.9, z + 0.5, z + 0.58, stone); // carved keystone
      for (const s of SIDES) box("opPlain", o.c + s * (r + 0.36) - 0.4, o.c + s * (r + 0.36) + 0.4, o.s - 0.4, o.s, z, z + 0.16, pale); }
    wallTo(x1);
  };
  F.room = (x0, x1, y0, y1, z0, z1, wall, ceil) => {
    quad("opPlain", [x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [0, 0, 1], wall);
    quad("opPlain", [x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [1, 0, 0], wall); quad("opPlain", [x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [-1, 0, 0], wall);
    quad("opPlain", [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], [0, -1, 0], ceil); quad("opPlain", [x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0], [0, 1, 0], stone);
  };
  F.beam = (key, x0, y0, x1, y1, h, z0, z1, t) => { // a sloping cornice
    const d = Math.hypot(x1 - x0, y1 - y0), n = [-(y1 - y0) / d, (x1 - x0) / d], s = n[1] < 0 ? -1 : 1, a = [n[0] * h * s, n[1] * h * s];
    quad(key, [x0, y0, z1], [x1, y1, z1], [x1 + a[0], y1 + a[1], z1], [x0 + a[0], y0 + a[1], z1], [0, 0, 1], t);
    quad(key, [x0 + a[0], y0 + a[1], z1], [x1 + a[0], y1 + a[1], z1], [x1 + a[0], y1 + a[1], z0], [x0 + a[0], y0 + a[1], z0], [n[0] * s, n[1] * s, 0], t);
    quad(key, [x0, y0, z1], [x1, y1, z1], [x1, y1, z0], [x0, y0, z0], [-n[0] * s, -n[1] * s, 0], dim(t, 0.7));
  };
  return F;
}

// ---------- the classical parts ----------
export function capital(F, key, x, z, y0, y1, r, t, square = true) {
  const h = y1 - y0; F.lathe(key, x, z, [[r, y0], [r * 1.05, y0 + h * 0.45], [r * 1.5, y0 + h * 0.8]], t, 12);
  for (const [n, a0, lo, hi, out] of [[8, 0, 0, 0.42, 1.5], [8, PI / 8, 0.3, 0.72, 1.75]]) for (let k = 0; k < n; k++) { const a = a0 + (k / n) * 2 * PI, c = Math.cos(a), s = Math.sin(a), p = (q, v, w) => [x + c * r * q, y0 + h * v, z + s * r * q, r * w];
    F.tube(key, [p(1.02, lo, 0.2), p(1.25, (lo + hi) / 2, 0.22), p(out, hi, 0.13)], t, 5); }
  for (const a of SIDES) for (const b of SIDES) F.ball(key, x + a * r * 1.35, y0 + h * 0.82, z + b * r * 1.35, r * 0.3, r * 0.3, r * 0.3, t, 6, 4);
  if (square) F.box(key, x - r * 1.6, x + r * 1.6, y0 + h * 0.88, y1, z - r * 1.6, z + r * 1.6, t, true);
}
function column(F, x, z) { // one of the sixteen
  F.lathe("opPlain", x, z, [[0.7, ORDER], [0.7, 10.62], [0.6, 10.66], [0.66, 10.8], [0.54, 10.95]], pale, 16, { hard: true });
  F.shaft("opPlain", x, z, 10.95, 15, 0.52, 0.51, pale); F.shaft("opPlain", x, z, 15, 19.55, 0.51, 0.45, pale);
  capital(F, "opPlain", x, z, 19.55, CAP, 0.45, stone);
}
export function balustrade(F, x0, x1, y0, z, t = pale, h = 1.1, posts = true) {
  F.box("opPlain", x0, x1, y0, y0 + h * 0.16, z - 0.18, z + 0.18, t, true); F.box("opPlain", x0, x1, y0 + h * 0.82, y0 + h, z - 0.2, z + 0.2, t, true);
  if (posts) for (const x of [x0 + 0.2, x1 - 0.2]) F.box("opPlain", x - 0.22, x + 0.22, y0, y0 + h, z - 0.22, z + 0.22, t, true);
  const n = Math.max(1, Math.round((x1 - x0 - 0.8) / 0.34)), a = y0 + h * 0.16, k = h * 0.66;
  for (let i = 0; i < n; i++) F.lathe("opPlain", x0 + 0.4 + ((x1 - x0 - 0.8) * (i + 0.5)) / n, z, [[0.06, a], [0.115, a + k * 0.3], [0.05, a + k * 0.72], [0.085, a + k]], t, 6);
}
export const dentils = (F, x0, x1, y0, y1, z0, z1, step, w, t = pale, pairs = 0) => { const n = Math.max(1, Math.round((x1 - x0) / step)); for (let i = 0; i < n; i++) { const c = x0 + ((x1 - x0) * (i + 0.5)) / n; for (const d of pairs ? [-pairs, pairs] : [0]) F.box("opPlain", c + d - w / 2, c + d + w / 2, y0, y1, z0, z1, t); } };
export function ornament(F, x0, x1, y, z, t = [0.36, 0.32, 0.25]) { // carved garlands between roundels
  const n = Math.max(1, Math.round((x1 - x0) / 1.25)), s = (x1 - x0) / n;
  for (let i = 0; i < n; i++) { const c = x0 + s * (i + 0.5); F.ball("opPlain", c, y, z, 0.24, 0.26, 0.1, t, 8, 4); F.ball("opPlain", c, y, z + 0.06, 0.1, 0.1, 0.1, pale, 6, 4);
    for (const d of SIDES) F.tube("opPlain", [[c + d * 0.2, y + 0.16, z, 0.05], [c + d * 0.36, y - 0.14, z + 0.03, 0.09], [c + d * s * 0.5, y + 0.1, z, 0.05]], t, 5); }
}
function entablature(F, x0, x1, z, t = pale, back = 1.6) {
  F.box("opPlain", x0, x1, CAP, 21.2, z - back, z, t); F.box("opPlain", x0, x1, 21.2, 21.55, z - back, z + 0.08, t);
  F.box("opPlain", x0, x1, 21.55, 22.45, z - back, z - 0.02, stone);
  dentils(F, x0, x1, 22.5, 22.78, z - 0.1, z + 0.34, 0.46, 0.25);
  F.box("opPlain", x0 - 0.05, x1 + 0.05, 22.45, 22.52, z - back, z + 0.12, t);
  F.box("opPlain", x0 - 0.3, x1 + 0.3, 22.78, 23.12, z - back, z + 0.75, t); F.box("opPlain", x0 - 0.42, x1 + 0.42, 23.12, TOP, z - back, z + 0.92, t);
}
function floorBand(F, x0, x1, z, back = 1.4) { // between the arcade and the columns
  F.box("opPlain", x0, x1, 9.0, 9.35, z - back, z + 0.08, stone); dentils(F, x0, x1, 9.12, 9.35, z, z + 0.22, 0.42, 0.22);
  F.box("opPlain", x0 - 0.2, x1 + 0.2, 9.35, 9.75, z - back, z + 0.5, pale); F.box("opPlain", x0, x1, 9.75, ORDER, z - back, z + 0.22, pale);
}
// One opening of the loggia: grey marble columns with gold capitals, a named lintel, and a gilded bust in a round window.
function loggiaBay(F, cx, z, name, hw = 2.3) {
  const w = z - 1.0; // plane of the marble screen, behind the great columns
  for (const s of SIDES) { const x = cx + s * 1.68;
    F.lathe("opPlain", x, w, [[0.4, ORDER], [0.4, 10.7], [0.31, 10.9]], pale, 12, { hard: true }); F.lathe("opPlain", x, w, [[0.3, 10.9], [0.3, 13], [0.26, 16.05]], grey, 14); capital(F, "opGilt", x, w, 16.05, 16.75, 0.26, gold); }
  F.box("opPlain", cx - hw, cx + hw, 16.75, 17.45, w - 0.4, w + 0.4, pale, true); F.box("opPlain", cx - hw, cx + hw, 17.35, 17.55, w - 0.4, w + 0.55, pale, true);
  if (name) F.sign(name, cx - 1.6, cx + 1.6, 16.86, 17.29, w + 0.41);
  // the upper panel with its round hole
  const y0 = 17.55, y1 = CAP, cy = 19.1, r = 1.05, z1 = w + 0.1, angles = Array.from({ length: 33 }, (_, k) => (k / 32) * 2 * PI);
  for (const [a, b] of [[hw, y1 - cy], [-hw, y1 - cy], [-hw, y0 - cy], [hw, y0 - cy]]) angles.push((Math.atan2(b, a) + 2 * PI) % (2 * PI)); angles.sort((a, b) => a - b);
  const rim = (a) => { const c = Math.cos(a), s = Math.sin(a), k = Math.min(Math.abs(c) < 1e-6 ? 1e9 : hw / Math.abs(c), Math.abs(s) < 1e-6 ? 1e9 : (s > 0 ? y1 - cy : cy - y0) / Math.abs(s)); return [cx + c * k, cy + s * k, z1]; };
  for (let k = 0; k + 1 < angles.length; k++) { const a = angles[k], b = angles[k + 1]; if (b - a < 1e-6) continue; F.quad("opPlain", [cx + r * Math.cos(a), cy + r * Math.sin(a), z1], rim(a), rim(b), [cx + r * Math.cos(b), cy + r * Math.sin(b), z1], [0, 0, 1], blue); }
  F.band("opPlain", cx, cy, r, r + 0.34, z1 - 0.5, z1 + 0.16, pale, 0, 2 * PI, 32); F.disc("opPlain", cx, cy, z1 - 0.48, r + 0.05, [0.02, 0.018, 0.015]);
  for (const s of SIDES) { F.box("opPlain", cx + s * 1.86 - 0.24, cx + s * 1.86 + 0.24, y0 + 0.1, y1 - 0.1, z1, z1 + 0.16, pink); F.tube("opPlain", [[cx + s * 1.86, 20.4, z1 + 0.2, 0.2], [cx + s * 1.86, 19.6, z1 + 0.2, 0.12], [cx + s * 1.86, 18.1, z1 + 0.2, 0.17]], stone, 6);
    F.tube("opPlain", [[cx + s * 1.5, 19.3, z1 + 0.1, 0.07], [cx + s * 1.3, 18.2, z1 + 0.12, 0.13], [cx + s * 0.4, 17.75, z1 + 0.12, 0.09]], stone, 5); }
  F.box("opPlain", cx - 0.3, cx + 0.3, 20.1, 20.7, z1, z1 + 0.34, pale);
  F.lathe("opPlain", cx, z1 + 0.1, [[0.12, 17.75], [0.34, 18.2], [0.3, 18.45], [0.16, 18.55]], stone, 10); // bracket, then the bust
  F.ball("opGilt", cx, 18.72, z1 + 0.08, 0.5, 0.3, 0.24, gold, 12, 6); F.tube("opGilt", [[cx, 18.85, z1 + 0.08, 0.17], [cx, 19.18, z1 + 0.1, 0.1]], gold); F.ball("opGilt", cx, 19.36, z1 + 0.14, 0.155, 0.22, 0.18, gold, 10, 7); F.ball("opGilt", cx, 19.42, z1 + 0.06, 0.2, 0.22, 0.17, gold); F.ball("opGilt", cx, 19.33, z1 + 0.31, 0.035, 0.06, 0.05, gold, 6, 4);
  // balcony on brackets
  F.box("opPlain", cx - 2.15, cx + 2.15, 9.75, 10.05, z, z + 1.35, pale); for (const s of SIDES) for (const d of [0, 0.42]) { const q = cx + s * (1.75 - d); F.box("opPlain", q - 0.14, q + 0.14, 9.35, 9.75, z + 0.3, z + 1.2, stone); F.box("opPlain", q - 0.14, q + 0.14, 9.0, 9.35, z + 0.3, z + 0.85, stone); F.box("opPlain", q - 0.14, q + 0.14, 8.7, 9.0, z + 0.3, z + 0.6, stone); }
  balustrade(F, cx - 2.1, cx + 2.1, 10.05, z + 1.08);
}
const pier = (F, x0, x1, z) => { // pink marble behind the paired columns
  F.box("opPlain", x0, x1, ORDER, CAP, z - 1.5, z - 0.8, pale, true); F.box("opPlain", x0 + 0.25, x1 - 0.25, 11.2, 20.2, z - 0.8, z - 0.72, pink); };

// ---------- sculpture ----------
// A figure in human units (feet at 0, crown at 1.75), scaled by s and turned by yaw.
export function figure(F, key, x, y, z, s, yaw, t) {
  const c = Math.cos(yaw), q = Math.sin(yaw), W = ([a, b, d]) => [x + s * (a * c + d * q), y + s * b, z + s * (-a * q + d * c)];
  const A = { limb: (pts, n = 7, fold = 0) => F.tube(key, pts.map((p) => [...W(p), p[3] * s]), t, n, fold), ball: (p, r, u = r, v = r) => F.ball(key, ...W(p), r * s, u * s, v * s, t, 8, 6) };
  A.head = (p, hair = 1) => { A.ball(p, 0.085, 0.12, 0.1); if (hair) A.ball([p[0], p[1] + 0.045, p[2] - 0.03], 0.11, 0.1, 0.115); };
  A.arms = (hands, y0 = 1.37, dx = 0, dz = 0) => hands.forEach((h, i) => { if (!h) return; const d = i ? 1 : -1, a = [dx + d * 0.18, y0, dz], m = h.e || [(a[0] + h[0]) / 2 + d * 0.09, (a[1] + h[1]) / 2 - 0.07, (a[2] + h[2]) / 2 + 0.03]; A.limb([[...a, 0.07], [...m, 0.052], [h[0], h[1], h[2], 0.036]]); A.ball(h, 0.05); });
  A.robed = (hands, sway = 0.05) => { // long gown: folds in the skirt, a sash across it
    A.limb([[0, 0, 0, 0.3], [sway * 0.6, 0.35, 0.02, 0.26], [sway, 0.78, 0.03, 0.225], [0, 1.02, 0, 0.155], [0, 1.24, 0.02, 0.185], [0, 1.39, 0, 0.14], [0, 1.46, 0, 0.055], [0, 1.54, 0.01, 0.052]], 14, 0.24);
    A.limb([[-0.2, 1.36, 0.08, 0.05], [0.02, 1.08, 0.18, 0.07], [0.2, 0.75, 0.16, 0.08], [0.24, 0.3, 0.12, 0.05]], 6); A.head([0, 1.64, 0.02]); A.arms(hands); };
  A.bare = (hands, legs, lean = 0) => { for (const l of legs) A.limb([[l[0][0] * 0.35 + lean * 0.3, 0.9, 0, 0.115], [l[0][0], l[0][1], l[0][2], 0.075], [l[1][0], l[1][1], l[1][2], 0.045], [l[1][0], l[1][1] - 0.04, l[1][2] + 0.14, 0.035]]);
    A.limb([[lean * 0.3, 0.88, 0, 0.16], [lean * 0.5, 1.06, 0.01, 0.13], [lean * 0.85, 1.28, 0.02, 0.17], [lean, 1.4, 0, 0.11], [lean * 1.1, 1.52, 0.01, 0.05]], 9); A.head([lean * 1.2, 1.64, 0.03]); A.arms(hands, 1.38, lean); };
  A.seated = (d, hands, turn = 0.25) => { // sitting low, knees towards d
    A.limb([[0, 0.12, 0, 0.17], [-d * 0.02, 0.36, 0, 0.14], [-d * 0.05 + turn * d, 0.62, 0.05, 0.165], [turn * d, 0.76, 0.05, 0.1], [turn * d * 1.1, 0.86, 0.06, 0.05]], 9); A.head([turn * d * 1.2, 0.98, 0.08]);
    A.limb([[d * 0.05, 0.12, 0.1, 0.12], [d * 0.48, 0.34, 0.16, 0.085], [d * 0.62, -0.08, 0.2, 0.05]]); A.limb([[d * 0.02, 0.1, 0.12, 0.12], [d * 0.36, 0.16, 0.34, 0.085], [d * 0.7, 0.02, 0.32, 0.045]]); A.arms(hands, 0.72, turn * d, 0.04); };
  A.wing = (d, tip, spread = 0.75, n = 9) => { // feathers fan out from the shoulder
    for (let i = 0; i < n; i++) { const k = i / (n - 1), a = tip + d * k * spread * -1, len = 1.22 - k * 0.72, r = [d * 0.12, 1.32 - k * 0.22, -0.14], e = [r[0] + Math.sin(a) * len, r[1] + Math.cos(a) * len, -0.22 - k * 0.05];
      const m = [(r[0] + e[0]) / 2, (r[1] + e[1]) / 2, -0.24]; A.limb([[...r, 0.06], [...m, 0.085], [...e, 0.03]], 5); } };
  return A;
}
const wreath = (F, key, cx, cy, z, r, k, t, n = 18) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; F.ball(key, cx + r * Math.cos(a), cy + r * Math.sin(a), z, k, k, k * 0.8, t, 6, 4); } };

function goldGroup(F, x, z, east) { // Gumery's Harmonie (west) and Poesie (east)
  F.box("opPlain", x - 3.5, x + 3.5, 29, 32.3, z - 3, z + 3, pale, true); F.box("opGilt", x - 2.75, x + 2.75, 32.3, 32.6, z - 2.3, z + 2.3, gold, true); F.box("opGilt", x - 2.45, x + 2.45, 32.6, 33.05, z - 2, z + 2, gold, true); F.box("opGilt", x - 2.75, x + 2.75, 33.05, 33.25, z - 2.3, z + 2.3, gold, true);
  F.lathe("opGilt", x, z, [[1.35, 33.25], [1.35, 33.45], [1.2, 33.55], [1.2, 33.85], [1.3, 33.95], [0, 34]], gold, 20, { hard: true });
  const A = figure(F, "opGilt", x, 34, z, 3.05, 0, gold), up = east ? 1 : -1;
  if (east) { A.robed([[-0.3, 0.95, 0.16], [0.42, 1.42, 0.12]]); A.limb([[0.46, 0.0, 0.14, 0.022], [0.43, 1.75, 0.12, 0.03]], 6); A.limb([[0.43, 1.75, 0.12, 0.04], [0.43, 1.95, 0.12, 0.085], [0.43, 2.12, 0.12, 0.03]], 6); }
  else { A.robed([Object.assign([-0.62, 1.95, 0.08], { e: [-0.48, 1.5, 0.05] }), [0.26, 1.36, 0.22]]); // lyre against the shoulder
    for (const s of SIDES) A.limb([[0.32, 1.1, 0.2, 0.03], [0.32 + s * 0.13, 1.25, 0.2, 0.032], [0.32 + s * 0.09, 1.48, 0.2, 0.025], [0.32 + s * 0.15, 1.62, 0.2, 0.02]], 5); A.limb([[0.2, 1.5, 0.2, 0.02], [0.44, 1.5, 0.2, 0.02]], 5); }
  A.wing(-up, -up * 0.42, 0.95); A.wing(up, up * 0.16, 0.55);
  for (let k = 0; k < 7; k++) { const a = -1.2 + k * 0.4; A.limb([[Math.sin(a) * 0.1, 1.74 + Math.cos(a) * 0.03, 0, 0.018], [Math.sin(a) * 0.2, 1.76 + Math.cos(a) * 0.13, 0, 0.006]], 4); } // crown of rays
  for (const s of SIDES) { const B = figure(F, "opGilt", x + s * 1.7, 33.35, z + 0.6, 2.7, 0, gold); B.seated(s, s * up > 0 ? [[s * 0.1, 0.35, 0.3], [s * 0.5, 0.42, 0.24]] : [[s * 0.35, 0.3, 0.36], [s * 0.45, 0.6, 0.26]]); B.limb([[-0.15, 0.1, 0.1, 0.12], [s * 0.2, 0.2, 0.3, 0.14], [s * 0.5, 0.0, 0.3, 0.09]], 8, 0.2); }
}
function streetGroup(F, x, z, kind) { // the four groups beside the pavilion doors, on their pedestals
  F.box("opPlain", x - 1.35, x + 1.35, -1, 3.3, z - 0.9, z + 0.85, pale); F.box("opPlain", x - 1.5, x + 1.5, 3.3, 3.55, z - 0.9, z + 1.0, pale); F.box("opPlain", x - 1.5, x + 1.5, -1, 0.7, z - 0.9, z + 1.0, stone);
  const t = carved; F.ball("opPlain", x, 4.7, z - 0.55, 1.15, 1.7, 0.42, stone, 12, 8); F.ball("opPlain", x - 0.35, 3.7, z + 0.1, 0.8, 0.45, 0.6, stone, 10, 5); F.ball("opPlain", x + 0.45, 3.75, z - 0.1, 0.75, 0.55, 0.6, stone, 10, 5);
  const at = (dx, dy, dz, s, yaw = 0) => figure(F, "opPlain", x + dx, 3.55 + dy, z + dz, s, yaw, t);
  if (kind === "danse") { // Carpeaux: a leaping genius with both arms up in a ring of dancers
    const G = at(0.05, 1.15, -0.25, 2.0); G.bare([Object.assign([-0.42, 1.95, 0.1], { e: [-0.4, 1.6, 0.05] }), Object.assign([0.46, 2.0, 0.1], { e: [0.38, 1.62, 0.05] })], [[[-0.12, 0.5, 0.12], [-0.1, 0.05, 0]], [[0.2, 0.55, 0.16], [0.3, 0.2, -0.05]]], 0.04); G.wing(-1, -0.95, 0.5, 6);
    G.limb([[-0.3, 1.5, -0.15, 0.09], [-0.55, 1.7, -0.2, 0.1], [-0.75, 1.55, -0.2, 0.05]], 6);
    at(-0.55, 0.05, 0.35, 1.95, -0.25).bare([[-0.45, 1.05, 0.1], [0.5, 1.0, 0.18]], [[[-0.02, 0.48, 0.14], [-0.22, 0.05, 0.0]], [[0.2, 0.5, 0.12], [0.36, 0.05, 0.02]]], -0.12);
    at(0.75, 0.05, 0.3, 1.85, 0.4).bare([[-0.42, 1.05, 0.16], [0.36, 1.25, 0.0]], [[[-0.14, 0.5, 0.16], [0.02, 0.05, -0.02]], [[0.16, 0.5, 0.1], [0.3, 0.05, -0.08]]], 0.13);
    at(-1.05, 0.1, -0.25, 1.95, -0.7).bare([[-0.2, 1.5, 0.2], [0.42, 1.1, 0.1]], [[[-0.1, 0.48, 0.1], [-0.12, 0.05, 0]], [[0.12, 0.48, 0.1], [0.2, 0.05, 0]]], 0.05); at(1.15, 0.1, -0.35, 1.8, 0.8).bare([[-0.4, 1.2, 0.1], [0.2, 0.9, 0.2]], [[[-0.1, 0.48, 0.1], [-0.12, 0.05, 0]], [[0.12, 0.48, 0.1], [0.2, 0.05, 0]]], 0.05);
    at(0.1, 0, 0.55, 1.35, 0).seated(1, [[-0.3, 0.3, 0.2], [0.4, 0.75, 0.2]]);
  } else { // Harmonie, Musique instrumentale, Drame lyrique: a winged figure above two companions
    const G = at(0, 0.75, -0.2, 2.05); G.robed(kind === "drame" ? [[-0.3, 0.9, 0.2], Object.assign([0.4, 2.0, 0.05], { e: [0.36, 1.62, 0.02] })] : kind === "harmonie" ? [[-0.25, 1.75, 0.15], [0.3, 1.72, 0.15]] : [[-0.42, 1.35, 0.2], [0.42, 1.4, 0.2]]);
    if (kind === "drame") G.wing(-1, -0.85, 0.7, 8); else { G.wing(-1, -0.5, 0.8, 8); G.wing(1, 0.5, 0.8, 8); }
    if (kind === "harmonie") G.limb([[0.1, 1.75, 0.16, 0.02], [0.6, 1.82, 0.2, 0.03]], 5);
    at(-0.85, 0, 0.3, 1.95, -0.3).robed([[-0.3, 1.0, 0.18], [0.3, 1.25, 0.25]], -0.06);
    if (kind === "drame") { const V = at(0.75, 0.15, 0.5, 1.6); V.limb([[-0.7, 0.05, 0, 0.1], [-0.1, 0.15, 0.05, 0.15], [0.35, 0.18, 0, 0.13], [0.6, 0.1, 0, 0.05]], 8); V.head([0.72, 0.1, 0.05]); V.arms([[0.2, 0.02, 0.3], [0.75, 0.0, 0.3]], 0.2, 0.3); at(0.95, 0, -0.1, 1.85, 0.4).bare([[-0.2, 1.1, 0.3], [0.3, 0.8, 0.1]], [[[-0.1, 0.48, 0.1], [-0.12, 0.05, 0]], [[0.12, 0.48, 0.1], [0.2, 0.05, 0]]]); }
    else { at(0.85, 0, 0.3, 1.95, 0.3).robed([[-0.28, 1.2, 0.25], [0.3, 0.95, 0.2]], 0.06); at(0.05, 0, 0.6, 1.2).seated(-1, [[-0.4, 0.4, 0.25], [0.2, 0.35, 0.3]]); }
  }
}
function pediment(F, cx, z, sign) { // curved gable over an end pavilion, with two reclining figures and a shield
  const half = 5.3, rise = 2.8, R = (half * half + rise * rise) / (2 * rise), cy = TOP + rise - R, a = Math.asin(half / R);
  F.band("opPlain", cx, cy, R - 0.75, R - 0.3, z - 3.4, z + 0.55, pale, PI / 2 - a, PI / 2 + a, 28); F.band("opPlain", cx, cy, R - 0.3, R + 0.05, z - 3.6, z + 0.85, stone, PI / 2 - a, PI / 2 + a, 28); F.band("opPlain", cx, cy, R + 0.05, R + 0.16, z - 3.6, z + 0.95, copper, PI / 2 - a, PI / 2 + a, 28);
  for (let k = 0; k < 24; k++) { const u = cx - half + (k * 2 * half) / 24, v = u + half / 12, top = (q) => cy + Math.sqrt(Math.max(0, (R - 0.7) ** 2 - (q - cx) ** 2)); F.quad("opPlain", [u, TOP, z - 0.5], [v, TOP, z - 0.5], [v, Math.max(TOP, top(v)), z - 0.5], [u, Math.max(TOP, top(u)), z - 0.5], [0, 0, 1], shade); }
  for (let k = -7; k <= 7; k++) { const b = PI / 2 + (k / 8.4) * a; F.ball("opPlain", cx + (R - 0.92) * Math.cos(b), cy + (R - 0.92) * Math.sin(b), z + 0.05, 0.13, 0.13, 0.4, pale, 6, 4); }
  const t = carved; F.ball("opPlain", cx, TOP + 1.15, z + 0.05, 0.72, 0.95, 0.3, t, 12, 8); F.ball("opPlain", cx, TOP + 1.2, z + 0.24, 0.5, 0.68, 0.2, pale, 12, 6); for (const s of SIDES) F.tube("opPlain", [[cx + s * 0.6, TOP + 1.95, z + 0.1, 0.13], [cx + s * 0.95, TOP + 1.7, z + 0.1, 0.16], [cx + s * 0.7, TOP + 1.2, z + 0.1, 0.1]], t, 6);
  for (const s of SIDES) { // half lying, knees towards the corner
    const A = figure(F, "opPlain", cx + s * 1.75, TOP + 0.02, z + 0.05, 1.75, 0, t);
    A.limb([[0, 0.14, 0, 0.17], [-s * 0.02, 0.36, 0, 0.13], [-s * 0.06, 0.62, 0.02, 0.17], [-s * 0.06, 0.78, 0, 0.09], [-s * 0.06, 0.88, 0.02, 0.05]], 9); A.head([-s * 0.05, 0.99, 0.05]); A.limb([[0, 0.14, 0.05, 0.13], [s * 0.5, 0.36, 0.1, 0.09], [s * 0.98, 0.08, 0.08, 0.05]]); A.limb([[0, 0.12, 0.1, 0.13], [s * 0.55, 0.16, 0.2, 0.09], [s * 1.12, 0.05, 0.16, 0.045]]);
    A.arms(s < 0 ? [[-0.42, 0.42, 0.2], [0.3, 1.02, 0.12]] : [[-0.25, 0.4, 0.3], [0.45, 0.35, 0.22]], 0.74, -s * 0.06); const P = figure(F, "opPlain", cx + s * 3.75, TOP + 0.02, z + 0.05, 1.15, 0, t); P.seated(s, [[-0.3, 0.3, 0.2], [0.3, 0.3, 0.2]], 0.1); }
  // the bronze lyre on its crown
  for (const s of SIDES) { F.tube("opPlain", [[cx, TOP + rise + 0.2, z + 0.6, 0.12], [cx + s * 0.42, TOP + rise + 0.75, z + 0.6, 0.1], [cx + s * 0.26, TOP + rise + 1.3, z + 0.6, 0.08], [cx + s * 0.55, TOP + rise + 1.6, z + 0.6, 0.05]], bronze, 6); F.tube("opPlain", [[cx + s * 0.3, TOP + rise + 0.25, z + 0.6, 0.16], [cx + s * 1.0, TOP + rise + 0.32, z + 0.6, 0.18], [cx + s * 1.7, TOP + rise + 0.02, z + 0.6, 0.08]], bronze, 6); }
  F.ball("opPlain", cx, TOP + rise + 1.5, z + 0.6, 0.22, 0.32, 0.15, bronze);
  F.sign(sign, cx - 2.55, cx + 2.55, 21.66, 22.32, z + 0.02); for (const s of SIDES) ornament(F, cx + (s < 0 ? -5.2 : 2.75), cx + (s < 0 ? -2.75 : 5.2), 22.0, z + 0.03);
}
function crest(F, x0, x1, y, z, n) { // cornice on paired brackets, then the gilded masks joined by garlands
  F.box("opPlain", x0, x1, y - 1.75, y - 1.55, z - 0.5, z + 0.16, pale); F.box("opPlain", x0, x1, y - 1.55, y - 0.75, z - 0.5, z + 0.03, [0.3, 0.26, 0.29]);
  dentils(F, x0, x1, y - 1.5, y - 0.75, z, z + 0.5, (x1 - x0) / n, 0.2, pale, 0.2);
  F.box("opPlain", x0 - 0.25, x1 + 0.25, y - 0.75, y - 0.4, z - 1, z + 0.78, pale); F.box("opPlain", x0 - 0.35, x1 + 0.35, y - 0.4, y, z - 1, z + 0.95, pale);
  F.box("opGilt", x0 - 0.2, x1 + 0.2, y, y + 0.62, z + 0.2, z + 0.5, gold, true); F.tube("opGilt", [[x0 - 0.2, y + 0.66, z + 0.4, 0.13], [x1 + 0.2, y + 0.66, z + 0.4, 0.13]], gold, 6);
  const s = (x1 - x0) / n; for (let i = 0; i < n; i++) { const c = x0 + s * (i + 0.5);
    F.ball("opGilt", c, y + 0.58, z + 0.5, 0.27, 0.38, 0.24, gold, 9, 6); F.ball("opGilt", c, y + 0.54, z + 0.73, 0.05, 0.1, 0.06, gold, 5, 3); F.ball("opGilt", c, y + 0.7, z + 0.68, 0.21, 0.045, 0.06, gold, 6, 3); // face, nose, brow
    for (let k = 0; k < 7; k++) { const a = -0.45 + (k * (PI + 0.9)) / 6; F.ball("opGilt", c + 0.37 * Math.cos(a), y + 0.62 + 0.4 * Math.sin(a), z + 0.42, 0.15, 0.15, 0.13, gold, 6, 3); }
    if (i + 1 < n) F.tube("opGilt", [[c + 0.36, y + 0.55, z + 0.62, 0.07], [c + s / 2, y + 0.18, z + 0.7, 0.13], [c + s - 0.36, y + 0.55, z + 0.62, 0.07]], gold, 6); }
}
// A side wall after the 1861 drawing: arches, pedimented windows, small attic windows, paired pilasters.
function sideWall(F, x0, x1, bays, pilasters, door = null) {
  if (door !== null) { const c = door; F.window(c - 1.3, c + 1.3, 0.9, 6.0, 0.06, dark); for (const s of SIDES) { F.box("opPlain", c + s * 1.55 - 0.25, c + s * 1.55 + 0.25, 0.9, 6.6, 0, 0.4, pale); F.beam("opPlain", c + s * 2.3, 7.0, c, 8.1, 0.3, 0, 0.75, pale); }
    F.box("opPlain", c - 1.8, c + 1.8, 6.0, 6.6, 0, 0.35, pale); F.box("opPlain", c - 2.2, c + 2.2, 6.6, 7.0, 0, 0.7, pale); for (let k = 0; k < 6; k++) F.box("opPlain", c - 3.3 + k * 0.1, c + 3.3 - k * 0.1, -0.5, (k + 1) * 0.15, 0, 3.0 - k * 0.32, k % 2 ? stone : pale);
    F.box("opPlain", c - 2.2, c + 2.2, 9.75, 10.4, 0.2, 1.5, pale); }
  const arches = bays.filter((c) => c !== door);
  F.arcade("opStone", x0, x1, 9.0, 0, arches.map((c) => ({ c, w: 3.4, s: 5.85 })), ashlar, 0.8);
  F.box("opPlain", x0, x1, -2.5, 1.3, -0.2, 0.2, stone); floorBand(F, x0, x1, 0, 0.6);
  for (const c of arches) { F.window(c - 1.75, c + 1.75, FLOOR, 7.6, -0.78); balustrade(F, c - 1.65, c + 1.65, FLOOR, -0.25, pale, 1.0, false); }
  F.wall("opStone", x0, x1, ORDER, CAP, 0, bays.flatMap((c) => [[c - 1.1, c + 1.1, 11.0, 15.7], [c - 0.75, c + 0.75, 18.3, 20.1]]), ashlar);
  bays.forEach((c, i) => { for (const s of SIDES) { F.box("opPlain", c + s * 1.32 - 0.2, c + s * 1.32 + 0.2, ORDER, 16.1, 0, 0.16, pale); F.box("opPlain", c + s * 0.85 - 0.1, c + s * 0.85 + 0.1, 18.15, 20.25, 0, 0.1, pale); }
    F.box("opPlain", c - 1.75, c + 1.75, 16.1, 16.5, 0, 0.5, pale); F.box("opPlain", c - 1.1, c + 1.1, 15.7, 16.1, 0, 0.16, pale); F.box("opPlain", c - 0.95, c + 0.95, 18.1, 18.3, 0, 0.22, pale);
    if (i % 2) F.band("opPlain", c, 14.6, 2.2, 2.5, 0, 0.5, pale, PI / 2 - 0.75, PI / 2 + 0.75, 10); else for (const s of SIDES) F.beam("opPlain", c + s * 1.8, 16.5, c, 17.3, 0.25, 0, 0.5, pale);
    balustrade(F, c - 1.2, c + 1.2, ORDER, 0.35, pale, 0.9, false); });
  for (const p of pilasters) { F.box("opPlain", p - 0.42, p + 0.42, ORDER, 19.55, 0, 0.24, pale); F.box("opPlain", p - 0.5, p + 0.5, ORDER, 10.8, 0, 0.32, pale); F.box("opPlain", p - 0.44, p + 0.44, 19.55, 20.5, 0, 0.3, stone); for (const d of [-0.3, 0, 0.3]) F.tube("opPlain", [[p + d, 19.6, 0.28, 0.09], [p + d, 20.05, 0.34, 0.12], [p + d, 20.35, 0.5, 0.07]], stone, 5); F.box("opPlain", p - 0.6, p + 0.6, 20.5, CAP, 0, 0.45, pale); }
  entablature(F, x0, x1, 0.2, pale, 0.8); F.box("opPlain", x0, x1, TOP, 23.7, -0.6, 0.35, pale);
  const n = Math.max(1, Math.round((x1 - x0) / 3.6)); for (let i = 0; i < n; i++) balustrade(F, x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n, 23.7, 0, pale, 0.95);
}

// ---------- the building ----------
export function buildGarnier(geo, W) {
  const base = terrain(...O), { map, uv } = signSheet(); materials(W.mats, base, map);
  const at = (ox, oz, nx, nz) => frame(geo, base, uv, ox, oz, nx, nz), F = at(0, 0), P = at(0, SET), centres = [-2, -1, 0, 1, 2].map((k) => k * BAY), piers = [-1.5, -0.5, 0.5, 1.5].map((k) => k * BAY);

  // steps, up to the arcade
  for (let k = 0; k < 10; k++) { const d = k * 0.4, y0 = k ? k * 0.16 : -0.5, y1 = (k + 1) * 0.16, t = k % 2 ? stone : pale, w = 20.9 - d, f = 6.3 - d, q = Math.min(6, f - 0.6), line = [];
    for (let i = 0; i <= 10; i++) { const a = PI - (i / 10) * (PI / 2); line.push([-w + q + q * Math.cos(a), f - q + q * Math.sin(a)]); } for (let i = 0; i <= 10; i++) { const a = PI / 2 - (i / 10) * (PI / 2); line.push([w - q + q * Math.cos(a), f - q + q * Math.sin(a)]); }
    for (let i = 0; i + 1 < line.length; i++) { const [x0, z0] = line[i], [x1, z1] = line[i + 1], l = Math.hypot(x1 - x0, z1 - z0) || 1; F.quad("opPlain", [x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], [-(z1 - z0) / l, 0, (x1 - x0) / l], t); F.quad("opPlain", [x0, y1, z0], [x1, y1, z1], [x1, y1, -5.8], [x0, y1, -5.8], [0, 1, 0], t); } }

  // ground floor: five arches in the centre, one in each pavilion
  const arch = (c) => ({ c, w: 3.7, s: 5.8 });
  P.arcade("opStone", -WIDE - 0.05, WIDE + 0.05, 9.0, 0.45, centres.map(arch), ashlar, 1.6); P.room(-17.9, 17.9, FLOOR, 8.9, -5.2, -1.1, shade, shade);
  for (const s of SIDES) { const c = s * PAV; P.arcade("opStone", c - HALF, c + HALF, 9.0, 1.55, [arch(c)], ashlar, 1.6); P.room(c - 4.9, c + 4.9, FLOOR, 8.9, -8.6, 0, shade, shade); for (let k = 0; k < 10; k++) P.box("opPlain", c - 2.15, c + 2.15, k ? k * 0.16 : -0.5, (k + 1) * 0.16, 1.4, 4.8 - k * 0.32, k % 2 ? stone : pale); P.quad("opStone", [c - s * HALF, -1, 0.45], [c - s * HALF, -1, 1.55], [c - s * HALF, 9, 1.55], [c - s * HALF, 9, 0.45], [-s, 0, 0], ashlar, [0, 0.28, 0, 2.5]); }
  for (const c of [-PAV, ...centres, PAV]) { const out = Math.abs(c) > 20, z = out ? -8.5 : -5.1, g = out ? 0.7 : -0.4, lo = FLOOR;
    P.band("opPlain", c, 5.2, 1.5, 1.85, z, z + 0.25, wood); P.disc("opGlass", c, 5.2, z + 0.1, 1.5, [0.15, 0.09, 0.045]); P.window(c - 1.5, c + 1.5, FLOOR, 5.2, z + 0.1, [0.12, 0.07, 0.035]); for (const d of [-0.75, 0, 0.75]) P.box("opPlain", c + d - 0.05, c + d + 0.05, 5.2, 6.6, z + 0.1, z + 0.18, wood);
    for (const d of SIDES) { P.box("opPlain", c + d * 2.2 - 0.08, c + d * 2.2 + 0.08, 3.6, 3.7, z, z + 0.4, iron); P.ball("lantern", c + d * 2.2, 3.95, z + 0.35, 0.13, 0.2, 0.13, [1, 1, 1], 8, 5); }
    // iron gate with gilded points
    for (let i = 0; i < 15; i++) { const x = c - 1.75 + i * 0.25, h = i % 7 ? 2.5 : 3.0; P.box("opPlain", x - 0.025, x + 0.025, lo, FLOOR + h, g, g + 0.05, iron, true); P.lathe("opGilt", x, g + 0.025, [[0.05, FLOOR + h], [0.07, FLOOR + h + 0.08], [0, FLOOR + h + 0.3]], gold, 5); }
    for (const y of [lo + 0.15, 3.6, 3.95]) P.box("opPlain", c - 1.85, c + 1.85, y, y + 0.07, g - 0.01, g + 0.06, iron, true); }
  piers.forEach((x, i) => { // a statue under a medallion on each pier
    P.box("opPlain", x - 0.62, x + 0.62, 1, 3.3, 0.45, 1.5, pale); P.box("opPlain", x - 0.72, x + 0.72, 3.3, 3.5, 0.45, 1.6, pale); P.box("opPlain", x - 0.72, x + 0.72, 1, 2.0, 0.45, 1.6, stone);
    figure(P, "opPlain", x, 3.5, 0.95, 1.5, (i - 1.5) * 0.15, carved).robed([[[-0.12, 1.25, 0.22], [0.3, 0.85, 0.12]], [[-0.3, 0.9, 0.14], [0.12, 1.3, 0.22]], [[-0.25, 1.75, 0.1], [0.25, 1.0, 0.2]], [[-0.3, 0.95, 0.15], [0.16, 1.15, 0.22]]][i]);
    P.box("opPlain", x - 0.55, x + 0.55, 6.35, 6.7, 0.45, 0.6, pale); P.disc("opPlain", x, 7.75, 0.6, 0.62, stone); P.band("opPlain", x, 7.75, 0.6, 0.74, 0.45, 0.72, pale, 0, 2 * PI, 20); P.ball("opPlain", x, 7.8, 0.62, 0.24, 0.34, 0.14, pale); wreath(P, "opPlain", x, 7.75, 0.6, 0.88, 0.14, stone); for (const s of SIDES) P.tube("opPlain", [[x + s * 0.8, 8.4, 0.6, 0.1], [x + s * 1.2, 8.05, 0.6, 0.13], [x + s * 1.22, 7.3, 0.6, 0.07]], stone, 6); });
  ["harmonie", "musique", "danse", "drame"].forEach((k, i) => streetGroup(P, [-PAV - 3.8, -PAV + 3.8, PAV - 3.8, PAV + 3.8][i], 2.6, k));

  // the loggia
  floorBand(P, -WIDE - 0.05, WIDE + 0.05, 0.45); P.room(-17.9, 17.9, ORDER, 20.75, -5.2, -1.1, inner, inner);
  centres.forEach((c, i) => { loggiaBay(P, c, 0.05, NAMES[i + 1]); P.window(c - 1.25, c + 1.25, ORDER + 0.1, 15.6, -5.1, [0.09, 0.06, 0.04]); for (const s of SIDES) { P.lathe("opPlain", c + s * 1.65, -4.8, [[0.24, ORDER], [0.2, 15.2]], [0.17, 0.07, 0.05], 10); P.beam("opPlain", c + s * 2.1, 15.9, c, 17, 0.25, -5.2, -4.6, dim); } P.box("opPlain", c - 2.1, c + 2.1, 15.3, 15.9, -5.2, -4.6, dim); });
  for (const x of piers) { pier(P, x - BAY / 2 + 2.3, x + BAY / 2 - 2.3, 0.05); for (const d of SIDES) column(P, x + d * 0.74, 0.02); }
  for (const s of SIDES) { P.box("opPlain", s < 0 ? -WIDE - 0.05 : 2 * BAY + 2.3, s < 0 ? -2 * BAY - 2.3 : WIDE + 0.05, ORDER, CAP, -1.4, 0.1, pale); }
  entablature(P, -WIDE - 0.05, WIDE + 0.05, 0.5, pale, 6); P.sign("main", -9.6, 9.6, 21.58, 22.43, 0.51); ornament(P, -17.7, -9.7, 22, 0.52); ornament(P, 9.7, 17.7, 22, 0.52);
  for (const s of SIDES) { const c = s * PAV; floorBand(P, c - HALF, c + HALF, 1.55); P.room(c - 4.9, c + 4.9, ORDER, 20.75, -8.6, 0.1, inner, inner); P.window(c - 1.25, c + 1.25, ORDER + 0.1, 15.6, -8.5, [0.09, 0.06, 0.04]); P.box("opPlain", c - 1.8, c + 1.8, 15.6, 16.1, -8.6, -8.1, dim); loggiaBay(P, c, 1.15, NAMES[s < 0 ? 0 : 6], 2.1);
    for (const d of SIDES) { pier(P, c + (d < 0 ? -5.2 : 2.1), c + (d < 0 ? -2.1 : 5.2), 1.15); for (const x of [2.68, 4.15]) column(P, c + d * x, 1.12); P.box("opPlain", c + d * 5.0 - 0.35, c + d * 5.0 + 0.35, ORDER, CAP, -0.2, 1.0, pale, true); }
    entablature(P, c - HALF, c + HALF, 1.6, pale, 5); pediment(P, c, 1.62, s < 0 ? "west" : "east"); }

  // attic, flush with the wall below (photo shadows run straight across; see the sheet)
  const zA = -0.2; P.box("opStone", -WIDE - 0.05, WIDE + 0.05, TOP, 28.55, zA - 1, zA, ashlar); P.box("opPlain", -WIDE - 0.05, WIDE + 0.05, TOP, 24.3, zA, zA + 0.4, pale); ornament(P, -17.9, 17.9, 23.95, zA + 0.42); P.box("opPlain", -WIDE - 0.05, WIDE + 0.05, 24.3, 24.5, zA, zA + 0.55, pale);
  centres.forEach((c) => { P.box("opPlain", c - 2.05, c + 2.05, 25.05, 27.0, zA, zA + 0.05, [0.4, 0.32, 0.18]); for (const [a, b, d, e] of [[-2.15, 2.15, 24.95, 25.07], [-2.15, 2.15, 26.98, 27.1], [-2.15, -2.03, 25, 27], [2.03, 2.15, 25, 27]]) P.box("opPlain", c + a, c + b, d, e, zA, zA + 0.14, pale);
    P.disc("opSign", c, 26.1, zA + 0.32, 0.62, [0.85, 0.85, 0.85], 24, "N"); P.band("opPlain", c, 26.1, 0.6, 0.76, zA, zA + 0.38, pale, 0, 2 * PI, 24); wreath(P, "opPlain", c, 26.05, zA + 0.25, 0.92, 0.17, stone); P.ball("opPlain", c, 27.1, zA + 0.3, 0.3, 0.26, 0.2, stone);
    for (const s of SIDES) figure(P, "opPlain", c + s * 1.45, 25.15, zA + 0.2, 1.45, 0, pale).seated(s, [[-0.35, 0.75, 0.12], [0.35, 0.75, 0.12]], -0.1); });
  for (const x of piers) { P.box("opPlain", x - 1.25, x + 1.25, 23.6, 24.5, zA, zA + 1.5, pale); P.ball("opPlain", x, 24.0, zA + 1.5, 0.45, 0.35, 0.2, stone);
    for (const s of SIDES) { const A = figure(P, "opPlain", x + s * 0.78, 24.5, zA + 0.75, 1.68, -s * 0.2, carved); A.robed([[-0.22, s > 0 ? 1.2 : 0.8, 0.2], [0.22, s > 0 ? 0.8 : 1.2, 0.2]], s * 0.05); A.wing(s, s * 0.12, 0.2, 4); }
    P.disc("opSign", x, 26.55, zA + 1.12, 0.46, [0.85, 0.85, 0.85], 20, "E"); P.band("opPlain", x, 26.55, 0.45, 0.6, zA + 0.5, zA + 1.2, pale, 0, 2 * PI, 20); P.lathe("opPlain", x, zA + 0.85, [[0.42, 27.2], [0.5, 27.5], [0.3, 27.8], [0, 28.05]], stone, 10);
    figure(P, "opPlain", x, 24.5, zA + 1.1, 0.95, 0, pale).bare([[-0.3, 1.15, 0.16], [0.3, 1.15, 0.16]], [[[-0.1, 0.48, 0.1], [-0.12, 0.05, 0]], [[0.12, 0.48, 0.1], [0.14, 0.05, 0]]]); }
  crest(P, -WIDE - 0.05, WIDE + 0.05, 29.3, zA, 23);
  for (const s of SIDES) { const c = s * PAV; P.box("opStone", c - HALF, c + HALF, TOP, 30.0, -13.2, 1.0, ashlar, true); crest(P, c - HALF, c + HALF, 30.0, 1.0, 8);
    crest(at(s * (PAV + HALF - 0.05), -12.2, s, 0), -7.1, 7.1, 30.0, 0, 9); crest(at(s * (PAV - HALF - 0.05), SET + 0.35, -s, 0), -0.6, 0.6, 30.0, 0, 1); goldGroup(P, s * PAV, -2.8, s > 0); }
  for (const [s, cloth_] of [[-1, 0], [1, 1]]) { const x = s * 3.6, z = -2.2; P.tube("opPlain", [[x, 28, z, 0.07], [x, 37.8, z, 0.04]], pale, 6); P.ball("opGilt", x, 37.9, z, 0.12, 0.12, 0.12, gold);
    P.flag(cloth_ ? "fr" : "eu", [x + 0.05, 35.75, z], [x + 0.05, 37.6, z], { lift: 0.95 }); }

  // sides of the front block: the same loggia bay turns the corner
  for (const s of SIDES) { const S = at(s * 28.35, -7.65, s, 0), n = 2.95; S.arcade("opStone", -n, n, 9.0, 0.4, [arch(0)], ashlar, 1.2); floorBand(S, -n, n, 0.4); loggiaBay(S, 0, 0, null, 2.1); S.window(-1.9, 1.9, FLOOR, 7.7, -0.9);
    for (const d of SIDES) { S.box("opPlain", d * 2.5 - 0.45, d * 2.5 + 0.45, ORDER, 19.55, -1.2, 0.3, pale); S.box("opPlain", d * 2.5 - 0.5, d * 2.5 + 0.5, 19.55, 20.5, -1.2, 0.4, stone); S.box("opPlain", d * 2.5 - 0.6, d * 2.5 + 0.6, 20.5, CAP, -1.2, 0.5, pale); } entablature(S, -n, n, 0.45, pale, 3); ornament(S, -n + 0.2, n - 0.2, 22, 0.48);
    P.quad("opPlain", [s * WIDE, TOP, 1.6], [s * 28.7, TOP, 1.6], [s * 28.7, TOP, -5], [s * WIDE, TOP, -5], [0, 1, 0], lead);
    // the curved lead roof over each wing end (photo c7)
    const hw = 2.6, up = 1.35, Q = (hw * hw + up * up) / (2 * up), t = Math.asin(hw / Q), mx = s * 31.4, my = 23.75 + up - Q; F.band("opPlain", mx, my, Q - 0.25, Q, -21.6, -10.3, lead, PI / 2 - t, PI / 2 + t, 14); F.band("opPlain", mx, my, Q - 0.3, Q + 0.08, -10.7, -10.1, pale, PI / 2 - t, PI / 2 + t, 14);
    F.box("opPlain", mx - 2.5, mx + 2.5, 23.7, 24.3, -11.2, -10.5, stone); for (let k = 0; k < 8; k++) { const u = -hw + (k * hw) / 4, v = u + hw / 4, y = (q) => my + Math.sqrt(Math.max(0, Q * Q - q * q)); F.quad("opPlain", [mx + u, 23.7, -10.6], [mx + v, 23.7, -10.6], [mx + v, y(v), -10.6], [mx + u, y(u), -10.6], [0, 0, 1], stone); } F.ball("opPlain", mx, 24.4, -10.3, 0.5, 0.6, 0.25, carved); }

  // the wings, the two rotundas between them
  const cx = 42.9, cz = -72.1, R = 8.5;
  for (const s of SIDES) {
    const wing = (z0, z1, bays, pil, door) => { const S = at(s * 33.5, (z0 + z1) / 2, s, 0), h = (z0 - z1) / 2, k = (z) => ((z0 + z1) / 2 - z) * s; sideWall(S, -h, h, bays.map(k), pil.map(k), door ? k(door) : null); };
    wing(-10.5, -56.2, [-17.95, -25.6, -32.4, -39.1, -45.9, -52.6], [-11.4, -14.4, -21.5, -22.9, -28.3, -29.7, -35.1, -36.5, -41.8, -43.2, -48.5, -49.9, -55.4], -17.95);
    wing(-88.2, -131.4, [-92.4, -99.2, -106, -112.8, -119.6, -127], [-88.9, -95.1, -96.5, -101.9, -103.3, -108.7, -110.1, -115.5, -116.9, -122.4, -123.8, -130.6]);
    sideWall(at(s * 31.1, -10.6), -2.45, 2.45, [], [-0.6 + s * 1.2, 0.6 + s * 1.2]); { const E = at(s * 31.1, -10.6); E.window(-1.7 * s - 0.6, -1.7 * s + 0.6, 11, 15.4, 0.05); }
    sideWall(at(s * 39.8, -56.2), -6.2, 6.2, [0], [-5.4, -3.2, 3.2, 5.4]); sideWall(at(s * 39.8, -88.2, 0, -1), -6.2, 6.2, [0], [-5.4, -3.2, 3.2, 5.4]);
    sideWall(at(s * 46, cz, s, 0), -16, 16, [], [-15.2, -10, 10, 15.2]);
    const roof = (x0, x1, z0, z1) => F.quad("opPlain", [s * x0, TOP + 0.1, z0], [s * x1, TOP + 0.1, z0], [s * x1, TOP + 0.1, z1], [s * x0, TOP + 0.1, z1], [0, 1, 0], lead);
    roof(29, 33.5, -10.6, -131.4); roof(33.5, 46, -56.2, -88.2);
    for (const a of [-2, -1, 0, 1, 2].map((k) => (k * PI) / 4)) { const nx = s * Math.cos(a), nz = Math.sin(a), S = at(s * cx + nx * R, cz + nz * R, nx, nz), h = R * Math.tan(PI / 8);
      S.arcade("opStone", -h, h, 9.0, 0, [{ c: 0, w: 3.5, s: 5.8 }], ashlar, 0.9); S.window(-1.8, 1.8, FLOOR, 7.6, -0.85); floorBand(S, -h, h, 0, 0.8); loggiaBay(S, 0, -0.1, null); S.window(-1.4, 1.4, ORDER, 16.7, -1.9);
      for (const d of SIDES) { S.box("opPlain", d < 0 ? -h : 2.3, d < 0 ? -2.3 : h, ORDER, CAP, -1.8, -0.75, pale); column(S, d * (h - 0.62), -0.2); } entablature(S, -h, h, 0.3, pale, 2.5); balustrade(S, -h, h, TOP, 0.2); }
    F.lathe("opPlain", s * cx, cz, [[8.9, TOP], [8, TOP + 0.05], [8, 28.9], [8.5, 29.1], [8.5, 29.6], [8.1, 29.7]], pale, 40, { hard: true }); F.lathe("opPlain", s * cx, cz, [[8.1, 29.7], [7.6, 31.6], [6.3, 33.6], [4.2, 35.3], [1.8, 36.2], [1.5, 36.3]], copper, 40);
    for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * PI, p = (r, y) => [s * cx + r * Math.cos(a), y, cz + r * Math.sin(a), 0.1]; F.tube("opPlain", [p(8.1, 29.75), p(7.62, 31.65), p(6.32, 33.65), p(4.2, 35.35), p(1.8, 36.25)], bronze, 5); }
    F.lathe("opPlain", s * cx, cz, [[1.5, 36.2], [1.5, 36.7], [0.8, 36.9], [0.5, 37.3], [0.7, 37.7], [0.1, 38.3]], copper, 14); }

  // main block behind the attic, with its long ridges
  const H = 29.3; for (const s of SIDES) { const S = at(s * 29.2, -75, s, 0), a = s < 0 ? -56.3 : -56.3; S.box("opStone", a, 56, TOP - 1, H - 0.6, -0.6, 0, ashlar); S.box("opPlain", a, 56, H - 0.6, H, -1, 0.55, pale); dentils(S, a, 56, H - 0.95, H - 0.6, 0, 0.35, 0.9, 0.3); for (let i = 0; i < 15; i++) { const c = a + 4 + i * 7.4; if (c < 54) { S.box("opPlain", c - 1.8, c + 1.8, 25.2, 27.6, 0, 0.08, stone); S.box("opPlain", c - 1.5, c + 1.5, 25.5, 27.3, 0, 0.12, pale); } }
    for (const [z0, z1] of [[-19, -82.5], [-125, -131.4]]) { F.quad("opPlain", [s * 29.2, H, z0], [s * 29.2, H, z1], [s * 23, 32.6, z1], [s * 23, 32.6, z0], [s * 0.45, 0.89, 0], lead); F.quad("opPlain", [s * 23, 32.6, z0], [s * 23, 32.6, z1], [s * 17, 30, z1], [s * 17, 30, z0], [-s * 0.4, 0.92, 0], lead); F.quad("opPlain", [s * 29.2, H, z0], [s * 23, 32.6, z0], [s * 17, 30, z0], [s * 17, H, z0], [0, 0, 1], lead); }
    for (let k = 0; k < 16; k++) F.box("opPlain", s * 23 - 0.15, s * 23 + 0.15, 32.5, 33.1, -21 - k * 3.9, -20.6 - k * 3.9, copper, true); }
  F.quad("opPlain", [-17, 30, -19], [17, 30, -19], [17, 30, -131.4], [-17, 30, -131.4], [0, 1, 0], lead); F.quad("opPlain", [-17.2, 28.3, -5.9], [17.2, 28.3, -5.9], [17, 30, -19], [-17, 30, -19], [0, 0.99, 0.1], lead);
  F.box("opStone", -33.5, 33.5, -3, 26, -136, -131.4, ashlar, true); F.box("opStone", -29.2, 29.2, 26, H, -131.6, -131, ashlar, true);

  // auditorium: drum with round windows, shallow copper dome, lantern
  const az = -67.1; F.lathe("opPlain", 0, az, [[18.6, 29], [18.6, 36.5], [18.3, 36.7], [18.3, 42.6], [18.9, 42.8], [18.9, 43.3], [19.3, 43.5], [19.3, 44], [17.7, 44.1]], pale, 72, { hard: true });
  F.lathe("opPlain", 0, az, [[17.7, 44.1], [16.4, 46.1], [13.4, 48.1], [9.2, 49.7], [5, 50.6]], copper, 72);
  for (let k = 0; k < 24; k++) { const a = (k / 24) * 2 * PI, D = at(18.35 * Math.cos(a), az + 18.35 * Math.sin(a), Math.cos(a), Math.sin(a)); D.disc("opGlass", 0, 39.7, 0.02, 1.0, glass); D.band("opPlain", 0, 39.7, 0.95, 1.4, 0, 0.3, stone, 0, 2 * PI, 18); D.box("opPlain", 1.9, 2.9, 37, 42.6, -0.1, 0.25, pale); D.ball("opPlain", 0, 44.4, 0.6, 0.45, 0.55, 0.2, bronze, 8, 5);
    const p = (r, y) => [r * Math.cos(a + 0.13), y, az + r * Math.sin(a + 0.13), 0.13]; F.tube("opPlain", [p(17.7, 44.15), p(16.4, 46.15), p(13.4, 48.15), p(9.2, 49.75), p(5, 50.65)], bronze, 5); }
  F.lathe("opPlain", 0, az, [[5.3, 50.4], [5.3, 51], [4.4, 51.1], [4.4, 53.2], [5.1, 53.4], [5.4, 53.9], [4.2, 54.2], [2.4, 55.3], [1.5, 56], [1.5, 56.6], [0.5, 57.4], [0.1, 58.2]], copper, 28, { hard: true });
  for (let k = 0; k < 16; k++) { const a = (k / 16) * 2 * PI; F.tube("opGilt", [[4.5 * Math.cos(a), 51.1, az + 4.5 * Math.sin(a), 0.16], [4.5 * Math.cos(a), 53.3, az + 4.5 * Math.sin(a), 0.14]], gold, 6); F.ball("opGilt", 5.3 * Math.cos(a), 54.2, az + 5.3 * Math.sin(a), 0.3, 0.42, 0.3, gold, 6, 4); }

  // stage tower with its gable, Apollo on top and a winged horse at each corner
  const zT = -82.5, zB = -125, eave = 46.3, ridge = 56.5, T = at(0, zT); // IGN aerial-photo heights, photos and the published 56 m agree; the laser read 6 m more on this tower alone
  F.box("opStone", -29.2, 29.2, 28, eave, zB, zT, ashlar, true);
  for (const [B, h] of [[T, 29.2], [at(29.2, (zT + zB) / 2, 1, 0), 21.2], [at(-29.2, (zT + zB) / 2, -1, 0), 21.2]]) { B.box("opPlain", -h - 0.4, h + 0.4, eave - 0.9, eave, 0, 1.0, pale); dentils(B, -h, h, eave - 1.5, eave - 0.9, 0, 0.7, 1.1, 0.4); B.box("opPlain", -h, h, 38.2, 38.6, 0, 0.35, pale); const n = h > 25 ? 11 : 9; for (let i = 0; i < n; i++) { const x = -h + (2 * h * (i + 0.5)) / n; B.disc("opGlass", x, 41.4, 0.05, 1.05, glass); B.band("opPlain", x, 41.4, 1, 1.5, 0, 0.3, stone, 0, 2 * PI, 18); if (i) B.box("opPlain", x - h / n - 0.4, x - h / n + 0.4, 30, 38.2, 0, 0.3, pale); }
    if (h > 25) { for (let k = 0; k < 24; k++) { const y = (x) => eave + (ridge - eave) * (1 - Math.abs(x) / h), a = -h + (k * h) / 12, b = a + h / 12; B.quad("opStone", [a, eave, 0], [b, eave, 0], [b, y(b), 0], [a, y(a), 0], [0, 0, 1], ashlar, [a / 4, b / 4, 0, 2]); } for (const s of SIDES) { B.beam("opPlain", s * (h + 0.6), eave, 0, ridge + 0.2, 1.0, -0.5, 1.1, pale); for (let k = 1; k < 18; k++) { const u = k / 18; B.box("opPlain", s * h * (1 - u) - 0.25, s * h * (1 - u) + 0.25, eave + (ridge - eave) * u - 0.75, eave + (ridge - eave) * u - 0.1, 0, 0.7, pale); } } } }
  for (const s of SIDES) { const l = Math.hypot(29.9, ridge - eave + 1); F.quad("opPlain", [s * 29.9, eave, zT + 0.6], [s * 29.9, eave, zB - 0.6], [0, ridge + 1, zB - 0.6], [0, ridge + 1, zT + 0.6], [(s * (ridge - eave + 1)) / l, 29.9 / l, 0], copper);
    const x = s * 27.6, z = zT + 0.3, y = eave + 1.4; F.box("opPlain", x - 1.7, x + 1.7, eave, y, z - 1.7, z + 1.3, pale, true); F.tube("opPlain", [[x + s * 1.2, y + 0.9, z, 0.5], [x, y + 1.5, z, 0.62], [x - s * 0.9, y + 2.4, z, 0.45], [x - s * 1.1, y + 3.3, z, 0.3], [x - s * 1.7, y + 3.4, z, 0.2]], bronze, 9); // Pegasus
    for (const d of SIDES) { F.tube("opPlain", [[x + s * 1.1, y + 0.8, z + d * 0.3, 0.26], [x + s * 1.2, y, z + d * 0.35, 0.13]], bronze); F.tube("opPlain", [[x - s * 0.7, y + 2, z + d * 0.3, 0.2], [x - s * 1.6, y + 1.9, z + d * 0.4, 0.12], [x - s * 1.7, y + 1.3, z + d * 0.4, 0.09]], bronze); for (let i = 0; i < 5; i++) F.tube("opPlain", [[x, y + 1.9, z + d * 0.4, 0.2], [x + s * (0.8 + i * 0.25), y + 3.2 - i * 0.3, z + d * 0.8, 0.2], [x + s * (1.7 + i * 0.2), y + 4.3 - i * 0.65, z + d, 0.07]], bronze, 5); }
    const A = figure(F, "opPlain", s * 1.6, ridge + 1.0, zT + 0.2, 1.9, 0, bronze); A.robed(s < 0 ? [[-0.4, 1.0, 0.1], [0.1, 1.2, 0.2]] : [[-0.1, 1.2, 0.2], [0.4, 1.0, 0.1]]); }
  F.box("opPlain", -2.8, 2.8, ridge - 0.6, ridge + 1.0, zT - 1.6, zT + 1.3, pale, true);
  const A = figure(F, "opPlain", 0, ridge + 1.0, zT + 0.2, 2.15, 0, bronze); A.bare([Object.assign([-0.14, 2.02, 0.05], { e: [-0.32, 1.65, 0.05] }), Object.assign([0.14, 2.02, 0.05], { e: [0.32, 1.65, 0.05] })], [[[-0.1, 0.48, 0.08], [-0.12, 0.05, 0]], [[0.12, 0.48, 0.1], [0.16, 0.05, 0]]]); A.limb([[-0.25, 1.0, -0.12, 0.14], [0, 0.5, -0.2, 0.24], [0.1, 0, -0.2, 0.3]], 10, 0.2);
  for (const s of SIDES) F.tube("opGilt", [[0, ridge + 5.3, zT + 0.3, 0.1], [s * 0.5, ridge + 5.6, zT + 0.3, 0.1], [s * 0.35, ridge + 6.2, zT + 0.3, 0.08], [s * 0.55, ridge + 6.5, zT + 0.3, 0.05]], gold, 6); F.tube("opGilt", [[-0.45, ridge + 6.2, zT + 0.3, 0.05], [0.45, ridge + 6.2, zT + 0.3, 0.05]], gold, 5);

  buildBack(at, base, { zB, eave, ridge });

  // what stops the car: the foot of the steps, the pavilions, wings and rotundas
  const oct = (s) => Array.from({ length: 5 }, (_, k) => { const a = ((k - 2) * PI) / 4, r = R / Math.cos(PI / 8); return [s * (cx + r * Math.cos(a + PI / 8 - PI / 8)), cz + r * Math.sin(a)]; });
  const ring = [[-15.5, 6.4], [15.5, 6.4], [18.8, 4.8], [20.9, 1.2], [21, -1.2], [25.6, -1.2], [28.8, -2.4], [29.5, -4.6], [29.5, -10.5], [33.7, -10.5], [33.7, -56], [46.2, -56], ...oct(1).reverse().filter((p) => p[0] > 46), [46.2, -88.4], [33.7, -88.4], ...RING, ...RING.map((p) => [-p[0], p[1]]).reverse(), [-33.7, -88.4], [-46.2, -88.4], ...oct(-1).filter((p) => p[0] < -46), [-46.2, -56], [-33.7, -56], [-33.7, -10.5], [-29.5, -10.5], [-29.5, -4.6], [-28.8, -2.4], [-25.6, -1.2], [-21, -1.2], [-20.9, 1.2], [-18.8, 4.8]];
  ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], a = F.L(p[0], 0, p[1]), b = F.L(q[0], 0, q[1]); W.colliders.addSeg(a[0], a[2], b[0], b[2], "b"); });

  // Stone balustrade round the flanks, on the line traced by the city survey, with marble lamp columns on its piers.
  const local = (p) => { const x = p[0] - O[0], z = p[1] - O[1]; return [x * EX[0] + z * EX[1], x * EZ[0] + z * EZ[1]]; };
  for (const [a, b] of W.opera.walls) { if (operaForecourt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)) continue; const [ax, az2] = local(a), [bx, bz] = local(b); if (az2 > -23.2 && bz > -23.2 && Math.abs(ax) < 38) continue; // doorsteps and the front
    const l = Math.hypot(bx - ax, bz - az2), mx = (ax + bx) / 2, mz = (az2 + bz) / 2, y = terrain((a[0] + b[0]) / 2, (a[1] + b[1]) / 2) + 0.15, B = frame(geo, y, uv, mx, mz, -(bz - az2) / l, (bx - ax) / l);
    B.box("opPlain", -l / 2 - 0.1, l / 2 + 0.1, -0.5, 0.25, -0.28, 0.28, stone, true); if (l > 1.5) balustrade(B, -l / 2, l / 2, 0.25, 0, pale, 0.85, false); else B.box("opPlain", -l / 2 - 0.15, l / 2 + 0.15, 0.25, 1.1, -0.2, 0.2, pale, true); }
  for (const [x, z] of W.opera.lamps) { if (operaForecourt(x, z)) continue; const [lx, lz] = local([x, z]), B = frame(geo, terrain(x, z) + 0.15, uv, lx, lz, Math.sign(lx) || 1, 0);
    B.box("opPlain", -0.55, 0.55, -0.5, 0.4, -0.55, 0.55, stone, true); B.box("opPlain", -0.45, 0.45, 0.4, 1.55, -0.45, 0.45, pale, true); B.box("opPlain", -0.55, 0.55, 1.55, 1.75, -0.55, 0.55, pale, true);
    B.lathe("opPlain", 0, 0, [[0.42, 1.75], [0.42, 1.95], [0.32, 2.05]], bronze, 12, { hard: true }); B.lathe("opPlain", 0, 0, [[0.29, 2.05], [0.25, 5.7]], grey, 12); capital(B, "opPlain", 0, 0, 5.7, 6.3, 0.24, bronze); B.lathe("opPlain", 0, 0, [[0.3, 6.3], [0.1, 6.6], [0.22, 6.85], [0, 7.2]], bronze, 8); B.lathe("opPlain", 0, 0, [[0.3, 3.5], [0.4, 3.7], [0.3, 3.9]], bronze, 10);
    for (let k = 0; k < 3; k++) { const a = PI / 2 + (k * 2 * PI) / 3, p = (r) => [r * Math.cos(a), r * Math.sin(a)], q = p(0.85), h = p(0.3); B.tube("opPlain", [[h[0], 3.7, h[1], 0.07], [p(0.65)[0], 3.62, p(0.65)[1], 0.05], [q[0], 3.95, q[1], 0.05]], bronze, 5);
      B.lathe("lantern", q[0], q[1], [[0.1, 4.05], [0.17, 4.5]], [1, 1, 1], 6); B.lathe("opPlain", q[0], q[1], [[0.21, 4.5], [0.12, 4.68], [0.04, 4.85]], bronze, 6); } }
}
// The strip of ground whose walls and lamps are drawn here instead of by the generic rules.
export function operaGround(x, z) { const a = x - O[0], b = z - O[1], lx = Math.abs(a * EX[0] + b * EX[1]), lz = a * EZ[0] + b * EZ[1]; return (lx < 63 && lz < 9 && lz > -161) || operaForecourt(x, z); }
