// Draws the underpass of Avenue du Général Lemonnier: its two ramps, the mouths, the inside with its lamps, and the sand of the
// terrace above. Shapes and heights come from src/lemonnier.js. Evidence, photo by photo: references/lemonnier.md.
import * as THREE from "three";
import { takesHeadlights } from "./headlights.js";
import { terrain } from "./data.js";
import { scan } from "./wear.js";
import { hedge, worldSt } from "./tuileries.js";
import * as T from "./textures.js";
import { LEMONNIER, LEN, WEST, EAST, GATE, ISLAND, PILLARS, CEILING, WALL, RAMPS, RAILINGS, at, so, west, east, road, rampAt } from "./lemonnier.js";

const UP = [0, 1, 0], DOWN = [0, -1, 0], SIDES = [-1, 1], WHITE = [1, 1, 1], GREY = 14; // metres of grey stone behind each mouth, before the brown panels begin
const LINTEL = 35.95, IRON = [0.03, 0.042, 0.036], pale = [0.8, 0.78, 0.72], grey = [0.74, 0.74, 0.72];

// ---------- materials ----------
function sheet(w, h, paint) { if (typeof document === "undefined") return null; const c = document.createElement("canvas"); c.width = w; c.height = h; paint(c.getContext("2d"), T.rng(11)); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; }
const speckle = (g, r, x, y, w, h, n, a) => { for (let i = 0; i < n; i++) { const v = r() < 0.5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${a * r()})`; g.fillRect(x + r() * w, y + r() * h, 1 + r() * 2, 1 + r() * 2); } };
// Brown stone panels in bays of 1.5 m between open joints, a band of concrete above them; the sheet is 6 x 6 m, its top edge the ceiling.
const panels = () => sheet(1024, 1024, (g, r) => {
  const M = 1024 / 6, band = 0.95 * M; g.fillStyle = "#a59f95"; g.fillRect(0, 0, 1024, band); for (let x = 0; x < 1024; x += M * 0.18) { g.fillStyle = `rgba(60,55,50,${0.08 + 0.12 * r()})`; g.fillRect(x, 0, 2, band); } speckle(g, r, 0, 0, 1024, band, 2500, 0.1);
  for (let b = 0; b < 4; b++) for (let k = 0; k < 8; k++) { const v = 0.95 + 0.09 * r(), x = b * 1.5 * M, y = band + k * 0.7 * M; g.fillStyle = `rgb(${182 * v | 0},${152 * v | 0},${118 * v | 0})`; g.fillRect(x, y, 1.5 * M + 1, 0.7 * M + 1); speckle(g, r, x, y, 1.5 * M, 0.7 * M, 520, 0.07); g.fillStyle = "rgba(50,38,28,0.5)"; g.fillRect(x, y, 1.5 * M, 1.6); }
  for (let b = 0; b < 4; b++) { g.fillStyle = "rgba(28,24,20,0.9)"; g.fillRect(b * 1.5 * M - 3, 0, 6, 1024); }
  const s = g.createLinearGradient(0, band, 0, band + 0.9 * M); s.addColorStop(0, "rgba(40,30,22,0.42)"); s.addColorStop(1, "rgba(40,30,22,0)"); g.fillStyle = s; g.fillRect(0, band, 1024, 0.9 * M); // soot below the band
});
// Smooth grey slabs, 2 x 1 m, thin joints; the sheet is 8 x 4 m.
const slabs = () => sheet(1024, 512, (g, r) => {
  for (let k = 0; k < 4; k++) for (let i = -1; i < 4; i++) { const v = 0.95 + 0.09 * r(), x = i * 256 + (k % 2) * 128, y = k * 128; g.fillStyle = `rgb(${176 * v | 0},${173 * v | 0},${165 * v | 0})`; g.fillRect(x, y, 257, 129); speckle(g, r, Math.max(0, x), y, 256, 128, 700, 0.06); g.fillStyle = "rgba(50,48,44,0.75)"; g.fillRect(x, y, 256, 1.5); g.fillRect(x, y, 1.5, 128); }
  for (let i = 0; i < 26; i++) { const x = r() * 1024, h = 60 + r() * 240; g.fillStyle = "rgba(60,58,52,0.035)"; g.fillRect(x, 0, 6 + r() * 22, h); }
});
// The bare concrete of the ceiling, stained by exhaust; the sheet is 9 x 9 m.
const concrete = () => sheet(512, 512, (g, r) => {
  g.fillStyle = "#8d877e"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, R = 14 + r() * 70, d = r() < 0.6 ? "35,30,26" : "190,184,172"; for (const a of [-512, 0, 512]) for (const b of [-512, 0, 512]) { const q = g.createRadialGradient(x + a, y + b, 0, x + a, y + b, R); q.addColorStop(0, `rgba(${d},0.2)`); q.addColorStop(1, `rgba(${d},0)`); g.fillStyle = q; g.fillRect(x + a - R, y + b - R, 2 * R, 2 * R); } }
  for (let y = 0; y < 512; y += 28.4) { g.fillStyle = `rgba(30,27,24,${0.12 + 0.18 * r()})`; g.fillRect(0, y, 512, 1.4); } speckle(g, r, 0, 0, 512, 512, 5000, 0.09);
});
const NONE = [0, 0, 1, 1];
function board() { // the plates over the two mouths, as in the photographs
  return sheet(1024, 256, (g) => {
    const plate = (x, w, bg, f) => { g.fillStyle = bg; g.fillRect(x + 4, 4, w - 8, 248); g.strokeStyle = "#14171b"; g.lineWidth = 6; g.strokeRect(x + 10, 10, w - 20, 236); g.fillStyle = "#14171b"; g.textAlign = "center"; g.textBaseline = "middle"; f(x + w / 2); };
    const arrow = (x, y, a) => { g.save(); g.translate(x, y); g.rotate(a); g.lineWidth = 15; g.strokeStyle = "#14171b"; g.beginPath(); g.moveTo(0, -38); g.lineTo(0, 34); g.moveTo(-26, 8); g.lineTo(0, 36); g.lineTo(26, 8); g.stroke(); g.restore(); }, F = (n) => (g.font = `700 ${n}px Helvetica,Arial,sans-serif`);
    plate(0, 320, "#e6e7e2", (x) => { F(50); g.fillText("CONCORDE", x, 74); arrow(x, 172, 0.8); }); plate(320, 320, "#e6e7e2", (x) => { F(58); g.fillText("OPÉRA", x, 74); arrow(x, 172, 0); });
    g.fillStyle = "#e6e7e2"; g.fillRect(640, 0, 192, 256); g.fillStyle = "#1c4c9c"; g.fillRect(652, 34, 168, 188); g.fillStyle = "#f2f3ee"; F(160); g.fillText("P", 736, 134);
    g.fillStyle = "#e6e7e2"; g.fillRect(832, 0, 192, 256); g.fillStyle = "#b8232a"; g.beginPath(); g.arc(928, 128, 86, 0, 7); g.fill(); g.fillStyle = "#f2f3ee"; g.fillRect(868, 110, 120, 36);
  });
}
// A surface whose light is painted into its colours, with a picture on it, that still answers the headlights.
function painted(map, back, gain) {
  const m = takesHeadlights(new THREE.MeshBasicMaterial({ map, vertexColors: true, color: new THREE.Color(gain, gain, gain) })), hook = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => { hook(sh, r); sh.vertexShader = sh.vertexShader.replace("vHa = uv.x;", `vHa = ${back.toFixed(2)};`); sh.fragmentShader = sh.fragmentShader.replace("hlC * e * vHa", "hlC * e * vHa * texture2D( map, vMapUv ).rgb"); };
  m.customProgramCacheKey = () => "hlmap" + back; return m;
}
export function lemonnierMaterials() {
  if (!LEMONNIER) return {}; const stone = slabs();
  return { lemPanel: painted(panels(), 1.5, 1), lemSlabIn: painted(stone, 1.3, 1), lemCeil: painted(concrete(), 0.5, 1), lemFloor: painted(scan("asphalt", T.asphalt, 2.4).map, 2.2, 2.3), lemStone: new THREE.MeshStandardMaterial({ map: stone, vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), roughness: 0.92, metalness: 0 }),
    lemSign: new THREE.MeshStandardMaterial({ map: board(), vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), roughness: 0.6, metalness: 0 }) };
}

// ---------- light inside: two rows of lamps under the ceiling, daylight at the mouths ----------
const LAMPS = []; for (let s = 4; s < LEN - 2; s += 4.6) LAMPS.push([s, -2.7], [s, 2.8]); for (const p of [[56, 15], [56, 23], [64, 19], [64, 26], [71, 15], [71, 23]]) LAMPS.push(p);
const WARM = [1, 0.79, 0.42], DAY = [0.8, 0.9, 1.05];
function glow(s, o, y, n) { // n: the way the surface faces, in the tunnel's own axes (along, up, across)
  let e = 0; for (const [ls, lo] of LAMPS) { const a = ls - s, c = lo - o; if (Math.abs(a) > 12 || Math.abs(c) > 14) continue; const b = CEILING - 0.3 - y, d2 = a * a + b * b + c * c + 0.35, d = Math.sqrt(d2); e += (Math.max(0, (a * n[0] + b * n[1] + c * n[2]) / d) * Math.max(0.12, b / d)) / d2; }
  const m = Math.min(s, LEN - s), day = 0.5 / (1 + (Math.max(0, m) / 5) ** 2), k = 2.4 * e + (n[1] < 0 ? 0.2 : 0.07); // the ceiling only gets what the road and the walls send back
  return WARM.map((w, i) => k * w + day * DAY[i] * (n[1] < 0 ? 0.55 : 1));
}
const mul = (a, b) => a.map((v, i) => Math.min(1.27, v * b[i]));

function patch(g, P, n, uvs, col) { // four corners, each with its own light
  const id = P.map((p, i) => g.v(p[0], p[1], p[2], n[0], n[1], n[2], uvs[i][0], uvs[i][1], ...col[i])), [a, b, , d] = P, u = b.map((v, i) => v - a[i]), w = d.map((v, i) => v - a[i]);
  if ((u[1] * w[2] - u[2] * w[1]) * n[0] + (u[2] * w[0] - u[0] * w[2]) * n[1] + (u[0] * w[1] - u[1] * w[0]) * n[2] >= 0) { g.tri(id[0], id[1], id[2]); g.tri(id[0], id[2], id[3]); } else { g.tri(id[0], id[2], id[1]); g.tri(id[0], id[3], id[2]); }
}
const A0 = at(0, 0), AS = at(1, 0), AO = at(0, 1), dirS = [AS[0] - A0[0], AS[1] - A0[1]], dirO = [AO[0] - A0[0], AO[1] - A0[1]], turn = (n) => [dirS[0] * n[0] + dirO[0] * n[2], n[1], dirS[1] * n[0] + dirO[1] * n[2]];
const pt = (s, o, y) => { const [x, z] = at(s, o); return [x, y, z]; };

function inside(geo, W) {
  const cuts = [...new Set([...WEST, ...EAST].map((p) => p[0]))].filter((s) => s > 0.3 && s < LEN - 0.3); for (let s = 0; s < LEN; s += 2.3) if (!cuts.some((c) => Math.abs(c - s) < 0.5)) cuts.push(s); cuts.push(0, LEN); cuts.sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i++) { const s0 = cuts[i], s1 = cuts[i + 1], w0 = west(s0), w1 = west(s1), e0 = east(s0), e1 = east(s1), n = Math.max(1, Math.round((Math.max(e0, e1) - Math.min(w0, w1)) / 1.7)), m = at((s0 + s1) / 2, 0);
    for (let k = 0; k < n; k++) { const q = [[s0, w0 + ((e0 - w0) * k) / n], [s1, w1 + ((e1 - w1) * k) / n], [s1, w1 + ((e1 - w1) * (k + 1)) / n], [s0, w0 + ((e0 - w0) * (k + 1)) / n]];
      patch(geo(...m, "lemFloor"), q.map(([s, o]) => pt(s, o, road(s))), UP, q.map(([s, o]) => [s, o]), q.map(([s, o]) => mul(WHITE, glow(s, o, road(s), UP))));
      patch(geo(...m, "lemCeil"), q.map(([s, o]) => pt(s, o, CEILING)), DOWN, q.map(([s, o]) => [s / 9, o / 9]), q.map(([s, o]) => mul(WHITE, glow(s, o, CEILING - 0.6, DOWN)))); }
    for (const [y, f] of [[CEILING + 0.12, UP], [CEILING + 0.06, DOWN]]) geo(...m, "plaster").quad(pt(s0, w0 - 0.3, y), pt(s1, w1 - 0.3, y), pt(s1, e1 + 0.3, y), pt(s0, e0 + 0.3, y), f, NONE, [0.3, 0.3, 0.3]); // the slab, so that no sun gets in
  }
  for (const [line, side] of [[WEST, 1], [EAST, -1]]) { let run = 0;
    const into = (i) => { const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(-(b[1] - a[1]) * side) / l, 0, ((b[0] - a[0]) * side) / l]; };
    const miter = (i) => { if (i === 0 || i === line.length - 1) return into(i ? i - 1 : 0); const a = into(i - 1), b = into(i), k = Math.max(0.5, 1 + a[0] * b[0] + a[2] * b[2]); return [(a[0] + b[0]) / k, 0, (a[2] + b[2]) / k]; }; // so that the ledge meets round the corners
    for (let i = 0; i + 1 < line.length; i++) { const a = line[i], b = line[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2.3)), shut = side < 0 && i === GATE, d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], nn = [-d[1] * side, 0, d[0] * side], N = turn(nn), wa = at(...a), wb = at(...b);
      W.colliders.addSeg(...wa, ...wb, "tun", 0.3);
      for (let k = 0; k < n; k++) { const p = [a[0] + (d[0] * L * k) / n, a[1] + (d[1] * L * k) / n], q = [a[0] + (d[0] * L * (k + 1)) / n, a[1] + (d[1] * L * (k + 1)) / n], u0 = run + (L * k) / n, u1 = run + (L * (k + 1)) / n, y0 = road(p[0]), y1 = road(q[0]), mid = at((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), key = shut ? "tunnel" : Math.min(p[0], LEN - q[0]) < GREY - 1 ? "lemSlabIn" : "lemPanel";
        const H = [0, 0.18, 1.2, 2.4, 3.6, 9]; for (let h = 0; h + 1 < H.length; h++) { const lo = [Math.min(CEILING, y0 + H[h]), Math.min(CEILING, y1 + H[h])], hi = [Math.min(CEILING, y0 + H[h + 1]), Math.min(CEILING, y1 + H[h + 1])], C = [[p, lo[0], u0], [q, lo[1], u1], [q, hi[1], u1], [p, hi[0], u0]], uvOf = (u, y) => (key === "lemPanel" ? [u / 6, 1 - (CEILING - y) / 6] : key === "tunnel" ? [0.4, 0] : [u / 8, y / 4]);
          patch(geo(...mid, key), C.map(([v, y]) => pt(...v, y)), N, C.map(([, y, u]) => uvOf(u, y)), C.map(([v, y]) => mul(shut ? [0.6, 0.62, 0.64] : WHITE, glow(v[0] + nn[0] * 0.05, v[1] + nn[2] * 0.05, y, nn)))); }
        // the narrow ledge along the foot of the wall
        const at0 = k ? nn : miter(i), at1 = k < n - 1 ? nn : miter(i + 1), off = (v, e, y) => { const m = v === p ? at0 : at1; return pt(v[0] + m[0] * e, v[1] + m[2] * e, y); }, g = geo(...mid, "tunnel"), lt = [p, q].map((v) => mul([1.2, 1.2, 1.15], glow(v[0], v[1] + nn[2] * 0.4, road(v[0]) + 0.2, UP)));
        if (!shut) { patch(g, [off(p, 0, y0 + 0.18), off(q, 0, y1 + 0.18), off(q, 0.42, y1 + 0.18), off(p, 0.42, y0 + 0.18)], UP, [[0.4, 0], [0.4, 0], [0.4, 0], [0.4, 0]], [lt[0], lt[1], lt[1], lt[0]]); patch(g, [off(p, 0.42, y0), off(q, 0.42, y1), off(q, 0.42, y1 + 0.18), off(p, 0.42, y0 + 0.18)], N, [[0.4, 0], [0.4, 0], [0.4, 0], [0.4, 0]], [lt[0], lt[1], lt[1], lt[0]].map((c) => c.map((v) => v * 0.6))); }
      }
      if (shut) for (let y = 0.3; y < 4.2; y += 0.22) { const c = mul([0.2, 0.2, 0.2], glow((a[0] + b[0]) / 2, a[1] - 1, road(60) + 1.5, nn)), e = (v, w, h) => pt(v[0] + nn[0] * w, v[1] + nn[2] * w, road(v[0]) + h); geo(...at((a[0] + b[0]) / 2, a[1]), "tunnel").quad(e(a, 0.02, y), e(b, 0.02, y), e(b, 0.02, y + 0.03), e(a, 0.02, y + 0.03), N, [0.1, 0.1, 0, 1], c); } // the shutter of the car park. [Inference] closed at five in the morning
      run += L; }
    for (const s of [...[2, 5.8, 9.6, 13.4, 17.2], ...[2, 5.8, 9.6, 13.4, 17.2].map((v) => LEN - v)]) { const o = side > 0 ? west(s) : east(s), e = side * 0.02, tl = (v, y) => pt(v, (side > 0 ? west(v) : east(v)) + e, y); geo(...at(s, o), "tunnel").quad(tl(s - 0.16, 32.95), tl(s + 0.16, 32.95), tl(s + 0.16, 33.95), tl(s - 0.16, 33.95), turn([0, 0, side]), [0.05, 0.05, 0, 1], [0.012, 0.012, 0.012]); }
  }
  for (const [x, z, X, Z] of [[...at(-1.8, west(0)), ...at(0, west(0))], [...at(-1.8, east(0)), ...at(0, east(0))], [...at(LEN, west(LEN)), ...at(LEN + 1.8, west(LEN))], [...at(LEN, east(LEN)), ...at(LEN + 1.8, east(LEN))]]) W.colliders.addSeg(x, z, X, Z, "tun", 0.3); // the car counts as below ground a little before the mouth
  for (const [s, o] of LAMPS) { const [x, z] = at(s, o), y = CEILING, c = [1.27, 1.02, 0.55], q = (a, b, h) => pt(s + a * 0.26, o + b * 0.13, y - h), g = geo(x, z, "tunnelLamp"), b = geo(x, z, "tunnel"), t = [0.05, 0.05, 0.05];
    g.quad(q(-1, -1, 0.34), q(1, -1, 0.34), q(1, 1, 0.34), q(-1, 1, 0.34), DOWN, NONE, c); for (const k of SIDES) { g.quad(q(k, -1, 0.34), q(k, 1, 0.34), q(k, 1, 0.24), q(k, -1, 0.24), turn([k, 0, 0]), NONE, c); b.quad(q(k, -1, 0.24), q(k, 1, 0.24), q(k, 1, 0), q(k, -1, 0), turn([k, 0, 0]), NONE, t); b.quad(q(-1, k, 0.34), q(1, k, 0.34), q(1, k, 0), q(-1, k, 0), turn([0, 0, k]), NONE, t); } }
  const lane = (s, o, l, w, o1 = o) => { const p = (a, b) => pt(s + a, (a ? o1 : o) + b, road(s + a) + 0.012), c = mul([1.27, 1.27, 1.2], glow(s + l / 2, o, road(s), UP)).map((v) => Math.min(1.27, v * 2.4)); geo(...at(s, o), "tunnel").quad(p(0, -w / 2), p(l, -w / 2), p(l, w / 2), p(0, w / 2), UP, [1.4, 1.4, 0, 1], c); };
  for (let s = 1.5; s < LEN - 3; s += 4.33) for (const f of [1, 2]) lane(s, west(s) + 0.5 + 2.95 * f, 3, 0.13, west(s + 3) + 0.5 + 2.95 * f); // three lanes north
  for (let s = 1; s < LEN - 2; s += 2) if (s < 12 || s > 116) lane(s, east(s) - 4.1, 2.02, 0.32, east(s + 2.02) - 4.1); // the pale strip between the lanes north and the lane south
  for (let s = 14; s < 36; s += 4.33) lane(s, west(s) + 9.35, 3, 0.22); for (let s = 84; s < 114; s += 4.33) lane(s, west(s) + 9.35, 3, 0.22);
  for (const [s, o] of [[21, -5.1], [23, -2], [21, 1.1]]) { // the arrows on the three lanes (photo of 23 May 2025)
    const p = (a, b) => pt(s + a, o + b, road(s + a) + 0.012), c = mul([1.27, 1.27, 1.2], glow(s + 1.5, o, road(s), UP)).map((v) => Math.min(1.27, v * 2.4)), k = [[1.4, 0], [1.4, 0], [1.4, 0], [1.4, 0]], g = geo(...at(s, o), "tunnel"); patch(g, [p(0, -0.09), p(2.6, -0.09), p(2.6, 0.09), p(0, 0.09)], UP, k, [c, c, c, c]); patch(g, [p(2.6, -0.36), p(4, 0), p(4, 0), p(2.6, 0.36)], UP, k, [c, c, c, c]); }
  // traffic island and pillars
  const I = ISLAND.map((p) => so(...p)), y = road(60), c0 = I.reduce((m, p) => [m[0] + p[0] / I.length, m[1] + p[1] / I.length], [0, 0]), gi = geo(...at(...c0), "tunnel");
  I.forEach((p, i) => { const q = I[(i + 1) % I.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let n = [(q[1] - p[1]) / l, 0, -(q[0] - p[0]) / l]; if (n[0] * (p[0] - c0[0]) + n[2] * (p[1] - c0[1]) < 0) n = n.map((v) => -v); const lp = mul([1.1, 1.1, 1.05], glow(...p, y, UP)), lq = mul([1.1, 1.1, 1.05], glow(...q, y, UP)), lc = mul([1.1, 1.1, 1.05], glow(...c0, y, UP));
    patch(gi, [pt(...c0, y + 0.15), pt(...p, y + 0.15), pt(...q, y + 0.15), pt(...c0, y + 0.15)], UP, [[0.4, 0], [0.4, 0], [0.4, 0], [0.4, 0]], [lc, lp, lq, lc]); patch(gi, [pt(...p, y), pt(...q, y), pt(...q, y + 0.15), pt(...p, y + 0.15)], turn(n), [[0.4, 0], [0.4, 0], [0.4, 0], [0.4, 0]], [lp, lq, lq, lp].map((c) => c.map((v) => v * 0.7)));
    W.colliders.addSeg(...ISLAND[i], ...ISLAND[(i + 1) % I.length], "tun"); });
  for (const p of PILLARS) { const [s, o] = so(...p), R = 0.6, n = 16; W.colliders.addSeg(...p, ...p, "tun", R); for (let k = 0; k < n; k++) for (const [h0, h1] of [[y, y + 1.6], [y + 1.6, CEILING]]) { const a = (k / n) * 2 * Math.PI, b = ((k + 1) / n) * 2 * Math.PI, P = (q, h) => pt(s + Math.cos(q) * R, o + Math.sin(q) * R, h), L = (q, h) => mul(h0 === y ? [0.75, 0.75, 0.7] : [0.6, 0.58, 0.54], glow(s + Math.cos(q) * (R + 0.05), o + Math.sin(q) * (R + 0.05), h, [Math.cos(q), 0, Math.sin(q)])); patch(gi, [P(a, h0), P(b, h0), P(b, h1), P(a, h1)], turn([Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]), [[0.3, 0], [0.3, 0], [0.3, 0], [0.3, 0]], [L(a, h0), L(b, h0), L(b, h1), L(a, h1)]); } }
  for (const o of [-0.6, 1.9, 4.4]) for (let k = 0; k < 14; k++) { // three jet fans under the ceiling (photo of 6 April 2024)
    const s0 = 30, s1 = 32.4, R = 0.42, yy = CEILING - 0.6, a = (k / 14) * 2 * Math.PI, b = ((k + 1) / 14) * 2 * Math.PI, P = (s, q, r = R) => pt(s, o + Math.cos(q) * r, yy + Math.sin(q) * r), g = geo(...at(31, o), "tunnel"), m = (a + b) / 2;
    g.quad(P(s0, a), P(s1, a), P(s1, b), P(s0, b), turn([0, Math.sin(m), Math.cos(m)]), NONE, [0.09, 0.085, 0.075].map((v) => v * (1.3 - Math.sin(m)))); for (const [s, f] of [[s0, -1], [s1, 1]]) { g.quad(P(s, a), P(s, b), P(s, b, 0.34), P(s, a, 0.34), turn([f, 0, 0]), NONE, [0.2, 0.19, 0.16]); g.quad(P(s - f * 0.06, a, 0.36), P(s - f * 0.06, b, 0.36), P(s - f * 0.06, b, 0), P(s - f * 0.06, a, 0), turn([f, 0, 0]), NONE, k % 2 ? [0.05, 0.048, 0.04] : [0.015, 0.015, 0.012]); } }
}

// ---------- the open ramps ----------
function ramps(geo, W) {
  const top = { colliders: { addSeg: (a, b, c, d, k, r) => W.colliders.addSeg(a, b, c, d, "top", r) } }; // these only stop whoever is up in the garden
  for (const r of RAMPS) {
    const P = (u, v, y) => { const [x, z] = rampAt(r, u, v); return [x, y, z]; }, o = rampAt(r, 0, 0), dir = (du, dv) => { const q = rampAt(r, du, dv); return [q[0] - o[0], 0, q[1] - o[1]]; }, floor = (u) => terrain(...rampAt(r, u, 0)), step = 2, n = Math.round(r.len / step);
    for (const k of SIDES) { const face = dir(0, -k), back = dir(0, k), high = (u) => terrain(...rampAt(r, u, k * (WALL + 0.6))) + 0.3, foot = (u) => terrain(...rampAt(r, u, k * (WALL - 0.3)));
      const a = rampAt(r, -0.1, k * WALL), b = rampAt(r, r.len, k * WALL); W.colliders.addSeg(...a, ...b, "wall", 0.25);
      for (let i = 0; i < n; i++) { const u0 = (r.len * i) / n - (i ? 0 : 0.15), u1 = (r.len * (i + 1)) / n, [x, z] = rampAt(r, u0, k * WALL), y0 = [foot(Math.max(0.1, u0)) - 0.25, foot(u1) - 0.25], y1 = [high(u0), high(u1)], c = k * WALL, U = [u0 / 8, u1 / 8], g = geo(x, z, "lemStone");
        const C = [[u0, y0[0]], [u1, y0[1]], [u1, y1[1] - 0.24], [u0, y1[0] - 0.24]]; patch(g, C.map(([u, y]) => P(u, c, y)), face, C.map(([u, y]) => [u / 8, y / 4]), C.map(() => grey));
        const box = (key, d0, d1, h0, h1, t) => { const s = geo(x, z, key), q = (u, d, h) => P(u, k * (WALL + d), h); s.quad(q(u0, d0, h1[0]), q(u1, d0, h1[1]), q(u1, d1, h1[1]), q(u0, d1, h1[0]), UP, [...U.map((v) => v * 2), 0, 0.12], t); s.quad(q(u0, d0, h0[0]), q(u1, d0, h0[1]), q(u1, d0, h1[1]), q(u0, d0, h1[0]), face, [...U.map((v) => v * 2), 0, 0.12], t); s.quad(q(u0, d1, h0[0]), q(u1, d1, h0[1]), q(u1, d1, h1[1]), q(u0, d1, h1[0]), back, [...U.map((v) => v * 2), 0, 0.12], t); };
        box("stone", -0.07, 0.42, y1.map((y) => y - 0.24), y1, pale); // coping
        box("granite", -0.42, 0, [foot(Math.max(0.1, u0)) - 0.1, foot(u1) - 0.1], [foot(Math.max(0.1, u0)) + 0.16, foot(u1) + 0.16], [0.72, 0.72, 0.7]); // the narrow ledge
        geo(x, z, "fence").quad(P(u0, k * (WALL + 0.17), y1[0]), P(u1, k * (WALL + 0.17), y1[1]), P(u1, k * (WALL + 0.17), y1[1] + 1.95), P(u0, k * (WALL + 0.17), y1[0] + 1.95), back, [u0 / 1.9, u1 / 1.9, 0, 1]);
        const m = (u0 + u1) / 2, w = 0.045, H = high(m), q = (a, d, h) => P(m + a * w, k * (WALL + 0.17 + d * w), h); for (const [nn, A, B] of [[dir(1, 0), [1, -1], [1, 1]], [dir(-1, 0), [-1, -1], [-1, 1]], [face, [-1, -1], [1, -1]], [back, [-1, 1], [1, 1]]]) geo(x, z, "lvPlain").quad(q(...A, H), q(...B, H), q(...B, H + 2), q(...A, H + 2), nn, NONE, IRON);
      }
      for (let u = 2; u < 21; u += 3.8) if (foot(u) < 32.6) { const q = (a, d, h) => P(u + a, k * (WALL - d), h); geo(...rampAt(r, u, k * WALL), "lvPlain").quad(q(-0.16, 0.015, 32.95), q(0.16, 0.015, 32.95), q(0.16, 0.015, 33.95), q(-0.16, 0.015, 33.95), face, NONE, [0.012, 0.012, 0.014]); } // the upright slots in the stone
      { const u = r.len + 0.3, y = floor(r.len) - 0.2, h = high(r.len - 0.5) + 0.35, w = 0.42, q = (a, d, e) => P(u + a * w, k * (WALL + 0.12 + d * w), e), s = geo(...rampAt(r, u, k * WALL), "stone"), N = [[dir(1, 0), [1, -1], [1, 1]], [dir(-1, 0), [-1, -1], [-1, 1]], [dir(0, -k), [-1, -1], [1, -1]], [dir(0, k), [-1, 1], [1, 1]]]; for (const [nn, A, B] of N) s.quad(q(...A, y), q(...B, y), q(...B, h), q(...A, h), nn, [0, 0.21, 0, 0.35], pale); s.quad(q(-1, -1, h), q(1, -1, h), q(1, 1, h), q(-1, 1, h), UP, [0, 0.2, 0, 0.2], pale); const e = rampAt(r, u, k * (WALL + 0.12)); W.colliders.addSeg(...e, ...e, "wall", 0.42); } // the stone block the railing starts from
      hedge(geo, W, worldSt(...rampAt(r, 3.4, k * (WALL + 1))), worldSt(...rampAt(r, r.len - 1.5, k * (WALL + 1))), 0.95, 0.75, 70 + r.sign + k); hedge(geo, top, worldSt(...rampAt(r, -0.4, k * (WALL + 1))), worldSt(...rampAt(r, 3.4, k * (WALL + 1))), 0.95, 0.75, 77 + k);
    }
    // the beam over the mouth, its coping, the hedge on top, the plates
    const E = WALL + 0.12, u0 = 0.02, u1 = -0.7, face = dir(1, 0), g = geo(...o, "lemStone"), beam = [0.62, 0.62, 0.6];
    for (let i = 0; i < 6; i++) { const v0 = -E + (2 * E * i) / 6, v1 = -E + (2 * E * (i + 1)) / 6; g.quad(P(u0, v0, CEILING), P(u0, v1, CEILING), P(u0, v1, LINTEL), P(u0, v0, LINTEL), face, [v0 / 8, v1 / 8, 0.02, 0.24], beam); g.quad(P(u1, v0, 34.7), P(u1, v1, 34.7), P(u1, v1, LINTEL), P(u1, v0, LINTEL), dir(-1, 0), [v0 / 8, v1 / 8, 0.02, 0.22], beam);
      geo(...o, "stone").quad(P(u0 + 0.06, v0, LINTEL + 0.14), P(u0 + 0.06, v1, LINTEL + 0.14), P(u1 - 0.06, v1, LINTEL + 0.14), P(u1 - 0.06, v0, LINTEL + 0.14), UP, [v0 / 4, v1 / 4, 0, 0.2], pale); for (const [u, nn] of [[u0 + 0.06, face], [u1 - 0.06, dir(-1, 0)]]) geo(...o, "stone").quad(P(u, v0, LINTEL), P(u, v1, LINTEL), P(u, v1, LINTEL + 0.14), P(u, v0, LINTEL + 0.14), nn, [v0 / 4, v1 / 4, 0, 0.04], pale); }
    for (const k of SIDES) g.quad(P(-0.03, k * 6.62, 29.6), P(-0.03, k * 6.98, 29.6), P(-0.03, k * 6.98, 34.7), P(-0.03, k * 6.62, 34.7), face, [0, 0.05, 0, 1.2], grey); // the corner where the ramp wall meets the wall inside
    g.quad(P(u0, -E, CEILING), P(u0, E, CEILING), P(-1.2, E, CEILING), P(-1.2, -E, CEILING), DOWN, [0, 1, 0, 0.1], [0.2, 0.2, 0.19]);
    W.colliders.addSeg(...rampAt(r, -0.35, -E), ...rampAt(r, -0.35, E), "top", 0.35);
    hedge(geo, top, worldSt(...rampAt(r, -1.4, -E)), worldSt(...rampAt(r, -1.4, E)), 2.05, 1.15, 90 + r.sign);
    const plate = (v, w, h, a, b) => { const y = 35.24, s = -r.sign, t = [P(u0 + 0.05, v - (s * w) / 2, y - h / 2), P(u0 + 0.05, v + (s * w) / 2, y - h / 2), P(u0 + 0.05, v + (s * w) / 2, y + h / 2), P(u0 + 0.05, v - (s * w) / 2, y + h / 2)]; geo(...o, "lemSign").quad(...t, face, [a, b, 0, 1], [0.9, 0.9, 0.9]); };
    if (r.sign < 0) { plate(-4.9, 1.45, 0.9, 0, 0.3125); plate(-1.6, 1.45, 0.9, 0.3125, 0.625); plate(1.2, 0.68, 0.9, 0.625, 0.8125); plate(4.7, 0.75, 0.8, 0.8125, 1); } else { plate(4.6, 0.68, 0.8, 0.625, 0.8125); for (const v of [1.1, -1.6, -4.6]) plate(v, 0.75, 0.8, 0.8125, 1); }
    // road markings, and the strip between the three lanes north and the lane south
    const mark = (key, u, l, v, w, t, lift, uvs) => { const h = (a) => terrain(...rampAt(r, a, v)) + lift; geo(...rampAt(r, u, v), key).quad(P(u, v - w / 2, h(u)), P(u + l, v - w / 2, h(u + l)), P(u + l, v + w / 2, h(u + l)), P(u, v + w / 2, h(u)), UP, uvs, t); };
    for (let u = 0.1; u < r.len - 1; u += 2) mark("granite", u, 2, 2.6, 0.34, [0.95, 0.94, 0.9], 0.016, [u, u + 2, 0.2, 0.5]);
    for (let u = 3; u < r.len - 4; u += r.sign < 0 ? 13 : 4.33) for (const v of [-3.45, -0.5]) { mark("paint", u, 1.5, v, 0.13, WHITE, 0.02, [0, 1.5, 0, 0.1]); mark("paint", u + 1.5, 1.5, v, 0.13, WHITE, 0.02, [1.5, 3, 0, 0.1]); }
  }
}

// Tall green railings with gilded points on a low stone base, across the top of the ramps (photos of 23 May 2025).
function railings(geo, W) {
  const GREEN = [0.03, 0.052, 0.042], GILT = [0.5, 0.33, 0.1], PITCH = (1.9 * 24) / 256;
  for (const [i, u, v0, v1] of RAILINGS) { const r = RAMPS[i], A = rampAt(r, u, v0), B = rampAt(r, u, v1), L = v1 - v0, dx = (B[0] - A[0]) / L, dz = (B[1] - A[1]) / L, P = (d, e, y) => [A[0] + dx * d - dz * e, y, A[1] + dz * d + dx * e], y = (d) => terrain(...[A[0] + dx * d, A[1] + dz * d]) + 0.14, n = Math.round(L / 2.4), faces = [[1, [-dz, 0, dx]], [-1, [dz, 0, -dx]]];
    W.colliders.addSeg(...A, ...B, "wall", 0.2);
    for (let k = 0; k < n; k++) { const a = (L * k) / n, b = (L * (k + 1)) / n, ya = y(a), yb = y(b), [x, , z] = P(a, 0, 0);
      for (const [f, N] of faces) { geo(x, z, "stone").quad(P(a, f * 0.2, ya - 0.3), P(b, f * 0.2, yb - 0.3), P(b, f * 0.2, yb + 0.5), P(a, f * 0.2, ya + 0.5), N, [a / 4, b / 4, 0, 0.2], pale); geo(x, z, "fence").quad(P(a, f * 0.02, ya + 0.5), P(b, f * 0.02, yb + 0.5), P(b, f * 0.02, yb + 2.7), P(a, f * 0.02, ya + 2.7), N, [a / 1.9, b / 1.9, 0, 0.94]); }
      geo(x, z, "stone").quad(P(a, -0.2, ya + 0.5), P(b, -0.2, yb + 0.5), P(b, 0.2, yb + 0.5), P(a, 0.2, ya + 0.5), UP, [a / 4, b / 4, 0, 0.1], pale); }
    for (let k = 0; k <= n; k++) { const d = (L * k) / n, h = y(d), [x, , z] = P(d, 0, 0), w = 0.06, g = geo(x, z, "opPlain"); for (const [f, N] of faces) g.quad(P(d - w, f * w, h + 0.4), P(d + w, f * w, h + 0.4), P(d + w, f * w, h + 2.85), P(d - w, f * w, h + 2.85), N, NONE, GREEN); for (const f of SIDES) g.quad(P(d + f * w, -w, h + 0.4), P(d + f * w, w, h + 0.4), P(d + f * w, w, h + 2.85), P(d + f * w, -w, h + 2.85), [dx * f, 0, dz * f], NONE, GREEN); }
    for (let d = (1.9 * 12) / 256; d < L; d += PITCH) { const h = y(d) + 2.62, [x, , z] = P(d, 0, 0), g = geo(x, z, "opGilt"); for (const [f, N] of faces) g.quad(P(d - 0.03, f * 0.025, h), P(d + 0.03, f * 0.025, h), P(d + 0.008, f * 0.025, h + 0.26), P(d - 0.008, f * 0.025, h + 0.26), N, NONE, GILT); }
  }
}

// ---------- the terrace: pale sand from one low wall to the other (photos of 3 July 2024) ----------
function terrace(geo) {
  const lay = (P, u0, u1, v0, v1, lift) => { const nu = Math.max(1, Math.round((u1 - u0) / 1.8)), nv = Math.max(1, Math.round((v1 - v0) / 1.8)), y = (q) => terrain(...q) + lift;
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => P(u0 + ((u1 - u0) * a) / nu, v0 + ((v1 - v0) * b) / nv)), g = geo(...q[0], "sand"), id = q.map((p) => g.v(p[0], y(p), p[1], 0, 1, 0, p[0] / 3, p[1] / 3, 1, 1.03, 1.08)), f = (q[1][1] - q[0][1]) * (q[3][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[3][1] - q[0][1]) > 0; if (f) { g.tri(id[0], id[1], id[2]); g.tri(id[0], id[2], id[3]); } else { g.tri(id[0], id[2], id[1]); g.tri(id[0], id[3], id[2]); } } };
  lay(at, 14, LEN - 14, -15.5, 15, 0.02);
  for (const r of RAMPS) { const P = (u, v) => rampAt(r, u, v); lay(P, -14, -0.3, -20, 20, 0.02); for (const k of SIDES) lay((u, v) => P(u, v * k), -0.3, r.len, WALL + 0.1, 20, 0.02); for (const k of SIDES) lay((u, v) => P(u, v * k), r.len, r.len + 9, WALL + 0.6, 20, -0.04); }
}
export function buildLemonnier(geo, W) { if (!LEMONNIER) return; inside(geo, W); ramps(geo, W); railings(geo, W); terrace(geo); }
