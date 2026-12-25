// Bodies of today's cars (the models are listed in cars.js). Each body is a smooth skin stretched over cross-sections from nose
// to tail. Lamps, grilles, windows, shut lines, wheels and plates are drawn once per model into one shared picture (the atlas),
// so a whole car is one mesh with one material. A second, transparent mesh holds the window glass of cars close to the camera.
// Local axes as in cars.js: forward is -Z, up is +Y, the origin is on the ground under the middle of the car.
import * as THREE from "three";

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
// a smooth curve through [s, y] points that never overshoots them (monotone cubic)
function curve(pts) {
  const n = pts.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d.push((pts[i + 1][1] - pts[i][1]) / (pts[i + 1][0] - pts[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  return (s) => {
    if (s <= pts[0][0]) return pts[0][1]; if (s >= pts[n - 1][0]) return pts[n - 1][1];
    let i = 0; while (s > pts[i + 1][0]) i++;
    const h = pts[i + 1][0] - pts[i][0], t = (s - pts[i][0]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * pts[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * pts[i + 1][1] + (t3 - t2) * h * m[i + 1];
  };
}

// ---------- the shape as functions of s, the distance from the nose ----------
const NP = 15; // points of half a cross-section: 0-6 flank from the sill to the shoulder, 7-9 side window, 10-11 roof edge, 12-14 across the top
const FAR = [0, 3, 5, 7, 9, 11, 14]; // the ones kept for distant cars
export function shape(m) {
  const b = m.body, L = m.L, W2 = m.W / 2, top = curve(b.top), bl = curve(b.belt), sill = b.sill || 0.2, arch = m.r + (b.gap || 0.06);
  const nose = b.nose || [0.6, 0.55], tail = b.tail || [0.76, 0.36], tum = b.tum ?? 0.47;
  const round = (d, [flat, len], p) => (d >= len ? 1 : flat + (1 - flat) * Math.pow(1 - Math.pow(1 - d / len, p), 1 / p)); // corners in plan
  const hw = (s) => W2 * round(s, nose, 2.1) * round(L - s, tail, 2.5) * (0.975 + 0.025 * smooth(0.4, 1.5, s)) * (1 - 0.02 * smooth(L - 1.2, L - 0.3, s));
  const mid = (b.head + b.rend) / 2, bow = (s) => (s < mid ? 0.17 * smooth(0.25, 0.95, s) : -(b.crear ?? 0.1) * smooth(mid, b.rend, s) * (1 - smooth(L - 0.14, L - 0.03, s))), c = b.bows ? (s) => { const [f0, f1, r0, r1] = b.bows, w = b.rearTop; return s < mid ? smooth(0.25, 0.95, s) * mix(f0, f1, smooth(b.cowl + 0.1, b.head, s)) : -smooth(mid, b.rend, s) * mix(r0, r1, smooth(w[0], w[1] - 0.1, s)) * (1 - smooth(w[1] + 0.1, w[1] + 0.5, s)); } : bow; // how far the screens bow forward in the middle
  const crown = b.bows ? (s) => 0.012 + (0.01 * smooth(0, 0.4, s) + 0.014 * smooth(b.cowl - 0.1, b.head, s)) * (1 - smooth(L - 0.3, L - 0.05, s)) : (s) => 0.012 + 0.024 * smooth(0, 0.4, s) * (1 - smooth(L - 0.3, L - 0.05, s));
  const xa = (s) => hw(s) * 0.95;
  const topY = (s, x) => { const t = (x / xa(s)) ** 2; return top(s - c(s) * t) - crown(s) * t + (b.relief ? b.relief(s, Math.abs(x) / xa(s)) : 0); };
  const belt = (s) => Math.min(bl(s), topY(s, xa(s) * 0.86) - 0.014);
  const bottom = (s, flat) => {
    let y = sill + (b.chin ? 0.11 * smooth(b.chin[0], b.chin[1], s) + 0.09 * smooth(0.34, 0.2, s) : 0.11 * smooth(0.3, 0, s)) + (b.under ?? 0.13) * smooth(L - (b.rise ?? 0.32), L, s) + (b.wells ? 0.08 * smooth(L - 0.09, L - 0.012, s) : 0);
    if (!flat && b.wells) { m.wheel.forEach((a, k) => { y = Math.max(y, b.wells(s - a, k)); }); return y; }
    if (!flat) for (const a of m.wheel) { const d = Math.abs(s - a); if (d < arch) y = Math.max(y, m.r + Math.sqrt(arch * arch - d * d)); }
    return y;
  };
  const Q = [0, 0.1, 0.34, 0.6, 0.745, 0.8, 0.965], WQ = [0.95, 0.982, 1, 1, 0.995, 0.982, 0.962]; // height on the flank, relative width there
  function section(s, flat) { // [x, y] from the sill to the middle of the roof
    const w = hw(s), be = belt(s), y0 = bottom(s, flat), out = [], X = xa(s), ye = topY(s, X * 0.86), gh = Math.max(0.012, ye - be), r = Math.min(0.075, gh * 0.45);
    for (let j = 0; j < 7; j++) { const y = Math.max(sill + Q[j] * (be - sill), y0 + j * 0.0015), q = (y - sill) / (be - sill); let k = 0; while (k < 5 && q > Q[k + 1]) k++; out.push([w * mix(WQ[k], WQ[k + 1], clamp((q - Q[k]) / (Q[k + 1] - Q[k]), 0, 1)), y]); }
    const x1 = X - tum * (gh - r), xe = Math.min(x1 - r * 0.85, X * 0.985);
    out.push([X, be], [X - tum * (gh - r) * 0.46, be + (gh - r) * 0.5], [x1, be + gh - r], [x1 - r * 0.28, be + gh - r * 0.38], [xe, topY(s, xe)]);
    for (const f of b.columns || [0.8, 0.42, 0]) out.push([xe * f, topY(s, xe * f)]);
    return out;
  }
  // distance along the outline seen from above, used to unroll the front and the rear round their corners
  const arc = (from, dir) => { const t = [[0, 0]]; let u = hw(from), px = u; for (let k = 1; k <= 60; k++) { const d = k * 0.012, x = hw(from + dir * d); u += Math.hypot(x - px, 0.012); px = x; t.push([d, u - x]); } return (d) => { const k = clamp(d / 0.012, 0, 59.99), i = Math.floor(k); return mix(t[i][1], t[i + 1][1], k - i); }; };
  const af = arc(0, 1), ar = arc(L, -1);
  const U = (s, x, rear) => x + (rear ? ar(L - s) : af(s)) * (x / hw(s)) ** 4;
  return { m, b, L, hw, top, topY, belt, bottom, section, U, sill, arch, xa, SF: b.sf ?? 0.42, SR: 0.36, bon: b.bon || 0.27 };
}

// ---------- the atlas: ten tiles, one per model, each with the views side, top, front, rear, the wheel and four plates ----------
const TW = 819, TH = 1024, K1 = 174, K2 = 260, SW = { black: 0, seat: 1, chrome: 2, mirror: 3, paint: 4, gloss: 5 }; // pixels per metre; plain colours
const VIEW = { side: (s, y) => [s * K1 + 1, 325 - y * K1], top: (s, x) => [s * K1 + 1, 332 + x * K1], front: (u, y) => [Math.min(u * K2, 297), 500 + (1.12 - y) * K2], rear: (u, y) => [302 + Math.min(u * K2, 295), 500 + (1.9 - y) * K2] };
const PLATES = 4, PH = 46;
const swatch = (k) => [20 + SW[k] * 40, 1000];
export const FINISH = { PAINT: [255, 46, 0], GLOSS: [0, 18, 0], GLASS: [0, 8, 255], VOID: [0, 255, 0], CHROME: [0, 40, 0], RUBBER: [0, 215, 0] };
const G = 255, PAINT = [G, 46, 0], PLAST = [0, 150, 0], GLOSS = [0, 18, 0], LENS = [0, 14, 0], GLASS = [0, 8, G], VOID = [0, G, 0], CHROME = [0, 40, 0], RUBBER = [0, 215, 0]; // [takes the car's colour, roughness, is glass]

export class Pen { // draws the same path into the colour picture and the data picture
  constructor(g, d, x, y, z = 1) { this.g = g; this.d = d; this.x = x; this.y = y; this.z = z; } // z: pixels of the picture for each unit of the sheet
  view(name) { // coordinates in metres, y up (in the top view y is the distance from the middle)
    const [ox, oy] = VIEW[name](0, 0), k = name === "side" || name === "top" ? K1 : K2, up = name === "top" ? 1 : -1, R = { side: [0, 0, TW, 329], top: [0, 330, TW, 168], front: [0, 499, 300, 270], rear: [301, 499, 299, 480] }[name];
    for (const c of [this.g, this.d]) { c.restore(); c.save(); c.setTransform(this.z, 0, 0, this.z, this.x * this.z, this.y * this.z); c.beginPath(); c.rect(...R); c.clip(); c.setTransform(k * this.z, 0, 0, up * k * this.z, (this.x + ox) * this.z, (this.y + oy) * this.z); c.lineJoin = c.lineCap = "round"; }
  }
  fill(p, col, data) { this.g.fillStyle = col; this.g.fill(p); if (data) { this.d.fillStyle = `rgb(${data})`; this.d.fill(p); } }
  line(p, w, col, data) { this.g.lineWidth = this.d.lineWidth = w; this.g.strokeStyle = col; this.g.stroke(p); if (data) { this.d.strokeStyle = `rgb(${data})`; this.d.stroke(p); } }
  within(p, f) { for (const c of [this.g, this.d]) { c.save(); c.clip(p); } f(); for (const c of [this.g, this.d]) c.restore(); }
}
export const poly = (pts, open) => { const p = new Path2D(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); if (!open) p.closePath(); return p; };
export const rect = (x, y, w, h, r = 0) => { const p = new Path2D(); r ? p.roundRect(x, y, w, h, r) : p.rect(x, y, w, h); return p; };
export const disc = (x, y, r) => { const p = new Path2D(); p.arc(x, y, r, 0, 7); return p; };
export const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
const GAP = "rgba(0,0,0,0.72)"; // shut lines keep the car's colour, much darkened

function paintSide(P, F) {
  const { m, b, L } = F; P.view("side");
  // road dirt and less light towards the sill
  const gr = P.g.createLinearGradient(0, F.sill, 0, F.sill + 0.5); gr.addColorStop(0, "rgba(70,62,52,0.5)"); gr.addColorStop(1, "rgba(120,110,100,0)"); P.g.fillStyle = gr; P.g.fillRect(0, 0, L, F.sill + 0.5);
  const T = (s) => F.section(s, true)[9][1]; // top of the side window
  // windows: a black surround, the panes, then pillars
  const [s0, s1b, s1t] = b.dlo, lowF = range(s0, s1b, 14).map((s) => [s, F.belt(s) + 0.022]), up = range(s1t, s0, 22).map((s) => [s, Math.max(F.belt(s) + 0.03, T(s) - 0.008)]);
  const dlo = poly([...lowF, ...up]);
  P.line(dlo, 0.045, "#060708", GLOSS); P.fill(dlo, "#07090b", GLASS); P.line(dlo, 0.022, "#060708", GLOSS);
  P.within(dlo, () => { for (const [s, w, lean = 0] of b.pillars) P.fill(poly([[s - w, 0.7], [s + w, 0.7], [s + w + lean, 1.9], [s - w + lean, 1.9]]), "#050607", GLOSS); });
  if (b.strip) P.line(poly(lowF, true), 0.012, b.strip === 1 ? "#a9adb0" : "#0b0c0d", CHROME);
  // black plastic along the sill, and round the wheels of the taller cars
  const sill = b.clad || 0.06; P.fill(rect(0, 0, L, F.sill + sill), "#17181a", PLAST); if (m.van) { P.fill(rect(0, 0, m.wheel[0], 0.46), "#17181a", PLAST); P.fill(rect(m.wheel[1], 0, L, F.sill + b.back.apron), "#17181a", PLAST); }
  if (b.clad) for (const a of m.wheel) P.fill(disc(a, m.r, F.arch + 0.055), "#17181a", PLAST);
  if (b.cell) { // the safety cell of the small two-seater, in its own colour
    const c = b.cell; P.fill(poly([[1.0, F.sill], [2.02, F.sill], [2.02, 0.62], [1.8, 0.62], [1.72, 0.42], [1.0, 0.4]]), c, [0, 70, 0]); P.fill(poly([[1.72, 0.42], [2.02, 0.42], [2.0, 0.9], [2.12, 1.02], [2.3, 1.6], [2.02, 1.6], [1.92, 1.0], [1.72, 0.92]]), c, [0, 70, 0]);
    P.line(dlo, 0.022, "#060708", GLOSS);
  }
  if (b.pads) { P.fill(rect(b.doors[0] + 0.1, 0.4, b.doors[2] - b.doors[0] - 0.32, 0.13, 0.05), "#15171a", PLAST); for (let k = 0; k < 3; k++) P.line(rect(b.doors[0] + 0.2 + k * 0.52, 0.425, 0.4, 0.08, 0.035), 0.008, "#2c2f33", PLAST); }
  // shut lines: front wing, doors, bumpers, filler flap
  const [d0, d1, d2] = b.doors, y0 = F.sill + 0.09, gap = (pts) => { P.line(poly(pts, true), 0.0095, GAP); P.line(poly(pts.map(([x, y]) => [x + 0.009, y]), true), 0.005, "rgba(255,255,255,0.35)"); };
  const back = (s) => { const a = m.wheel[1]; return [[s, F.belt(s) + 0.02], [s + 0.01, F.belt(s) - 0.14], [a - F.arch - 0.02, m.r + 0.22], [a - F.arch - 0.05, y0]]; };
  gap([[d0 + 0.05, F.belt(d0) + 0.02], [d0 + 0.01, F.belt(d0) - 0.16], [d0, 0.6], [d0 + 0.01, 0.42], [d0 + 0.05, y0 + 0.03], [d0 + 0.1, y0], [d1 - 0.02, y0], [d1, y0 + 0.06], [d1, F.belt(d1) + 0.02]]);
  if (d2 > d1 + 0.2) gap(m.van ? [[d2, F.belt(d2) + 0.4], [d2, y0], [d1, y0]] : [...back(d2), [d1, y0]]);
  if (m.van) { gap([[d1, T(d1) - 0.02], [d2, T(d2) - 0.02], [d2, y0]]); P.line(poly([[d2 - 0.1, F.belt(d2) - 0.06], [L - 0.4, F.belt(L - 0.5) - 0.06]], true), 0.03, "#141517", PLAST); P.line(rect(d1 + 0.12, F.belt(3) + 0.06, d2 - d1 - 0.22, 0.46, 0.06), 0.01, "rgba(0,0,0,0.25)"); P.line(rect(d2 + 0.1, F.belt(3) + 0.06, L - d2 - 0.42, 0.46, 0.06), 0.01, "rgba(0,0,0,0.25)"); }
  gap([[m.wheel[0] - F.arch + 0.05, F.belt(0.6) - 0.09], [m.wheel[0] - F.arch - 0.03, m.r + 0.15]]); gap([[m.wheel[1] + F.arch - 0.02, m.r + 0.2], [L - 0.2, m.r + 0.36]]);
  P.line(rect(b.flap || m.wheel[1] + 0.02, F.belt(m.wheel[1]) - 0.17, 0.15, 0.13, 0.03), 0.007, GAP);
  // handles: a shaded cup behind each one
  for (const [s] of handles(F)) { P.fill(rect(s - 0.095, F.belt(s) - 0.115, 0.19, 0.055, 0.025), "rgba(0,0,0,0.45)"); }
  for (const a of m.wheel) { P.fill(disc(a, m.r, F.arch), "#020202", VOID); if (!b.clad) P.line(disc(a, m.r, F.arch + 0.006), 0.012, "rgba(0,0,0,0.35)"); }
}
const handles = ({ b, m }) => { const [, d1, d2] = b.doors; return [[d1 - 0.17], ...(d2 > d1 + 0.2 && !b.hidden ? [[m.van ? d1 + 0.18 : d2 - 0.16]] : [])]; };

function paintTop(P, F) {
  const { b, L } = F; P.view("top");
  const edge = (s) => F.section(s, true)[11][0], bow = (s, x, dir) => s + dir * (x / F.xa(s)) ** 2;
  const across = (s, dir, inset) => range(-0.1, 1, 11).map((t) => { const x = t * Math.max(0.05, edge(s) - inset); return [bow(s, x, dir), x]; });
  const screen = (a, z, dir, inset = 0.012) => { const A = across(a, dir, inset), B = across(z, dir, inset); return poly([...A, ...range(A[11][0], B[11][0], 6).map((s) => [s, Math.max(0.05, edge(s) - inset)]), ...B.reverse()]); };
  P.fill(poly([...across(b.cowl - 0.1, 0.17, 0), ...across(b.cowl + 0.03, 0.17, 0).reverse()]), "#0c0d0e", PLAST); // black scuttle below the windscreen
  const wind = screen(b.cowl, b.head, 0.17); P.fill(wind, "#07090b", GLASS); P.line(wind, 0.07, "#050607", GLOSS); P.fill(rect(b.head - 0.12, 0, 0.16, 0.1), "#050607", GLOSS);
  P.line(poly([[b.cowl + 0.06, 0.02], [b.cowl + 0.12, 0.55]], true), 0.022, "#030303", RUBBER); // wiper
  if (b.rearTop) { const [a, z] = b.rearTop, w = screen(a, z, -(b.crear ?? 0.1)); P.fill(w, "#07090b", GLASS); P.line(w, 0.06, "#050607", GLOSS); }
  if (b.glassRoof) { const w = screen(b.head + 0.08, b.rearTop[0] - 0.05, 0.02, 0.05); P.fill(w, "#0a0c0e", GLOSS); }
  // bonnet: shut lines along the wings and two soft creases
  P.line(poly(range(F.bon, b.cowl + 0.1, 10).map((s) => [s, edge(s) - 0.035]), true), 0.011, GAP);
  P.line(poly([[F.bon + 0.05, 0.36], [b.cowl - 0.1, 0.5]], true), 0.02, "rgba(0,0,0,0.12)");
  if (!b.rearTop) P.line(poly(across(b.rend - 0.02, -0.02, 0.02), true), 0.012, GAP); else P.line(poly([[b.rearTop[1] + 0.03, edge(b.rearTop[1]) - 0.03], [L - 0.05, edge(L - 0.12) - 0.02]], true), 0.012, GAP);
  if (m2van(F)) for (const s of [2.3, 2.9, 3.5, 4.0]) P.line(poly([[s, 0], [s, 0.62]], true), 0.03, "rgba(0,0,0,0.12)");
}
const m2van = (F) => !!F.m.van;

function lampFront(P, l) { // one headlamp: smoked lens, bright housings, white daytime strip
  const lens = poly(l.lens); P.fill(lens, "#101317", LENS); P.within(lens, () => {
    for (const [x, y, r] of l.eyes) { const g = P.g.createRadialGradient(x, y + r * 0.25, r * 0.1, x, y, r); g.addColorStop(0, "#d6dde2"); g.addColorStop(0.35, "#59626a"); g.addColorStop(0.62, "#1b2025"); g.addColorStop(0.8, "#aeb6bc"); g.addColorStop(1, "#23282d"); P.fill(disc(x, y, r), g, LENS); }
    if (l.amber) P.fill(rect(...l.amber, 0.015), "#8a4a12", LENS);
  });
  P.line(lens, 0.009, "#050506", GLOSS); if (l.drl) P.line(poly(l.drl, true), l.drlW || 0.022, "#c9d2da", LENS);
}
function paintFront(P, F) {
  const { b } = F, f = b.face, sy = F.sill; P.view("front");
  P.fill(m2van(F) ? rect(0, 0, 1.2, 0.46) : poly([[0, 0], [1.2, 0], [1.14, sy + (b.clad || 0.06)], [0.78, sy + 0.2], [0, sy + 0.2]]), "#17181a", PLAST); // chin
  const mesh = (p, col = "#050506", line = "#24272a") => { P.fill(p, col, PLAST); P.within(p, () => { for (let y = 0.2; y < 1; y += 0.032) P.line(poly([[0, y], [1, y]], true), 0.009, line); }); };
  for (const g of f.black) mesh(poly(g)); for (const g of f.gloss || []) P.fill(poly(g), "#08090a", GLOSS);
  for (const [pts, w] of f.chrome || []) P.line(poly(pts, true), w, "#9ca1a5", CHROME);
  for (const g of f.side || []) { P.fill(poly(g), "#0a0b0c", PLAST); }
  lampFront(P, f.lamp); for (const q of f.fog || []) { P.fill(disc(...q), "#0b0d0f", LENS); P.fill(disc(q[0], q[1], q[2] * 0.7), "#8b9298", LENS); }
  const y = F.topY(0.12, 0) - 0.02; P.line(poly(f.shut || [[0, y], [0.35, y - 0.005], [f.lamp.lens[0][0] - 0.02, y - 0.015], [f.lamp.lens[1][0], f.lamp.lens[1][1] + 0.012]], true), 0.012, GAP); // bonnet edge
}
function paintRear(P, F) {
  const { b, m } = F, r = b.back, sy = F.sill; P.view("rear");
  P.fill(poly([[0, 0], [1.2, 0], [1.14, sy + (m.van ? r.apron : b.clad || 0.06)], [0.8, sy + (r.apron || 0.2)], [0, sy + (r.apron || 0.2)]]), "#17181a", PLAST); P.fill(rect(0.52, sy + 0.13, 0.17, 0.035, 0.01), "#6d0c0a", LENS); // apron, reflector
  if (r.win) { // tailgate glass
    const [a, z] = r.win, e = (s) => F.section(s, true)[11][0] - 0.03, at = (s, x) => [F.U(s, x, true), F.topY(s, x)], p = [];
    for (const x of range(0, 1, 8)) p.push(at(a, x * e(a))); for (const s of range(a, z, 8)) p.push(at(s, e(s))); for (const x of range(1, 0, 8)) p.push(at(z, x * e(z)));
    const w = poly(p); P.line(w, 0.05, "#060708", GLOSS); P.fill(w, "#07090b", GLASS); P.line(w, 0.03, "#060708", GLOSS);
    if (m.van) P.fill(rect(0, 1.2, 0.06, 0.7), "#fff", PAINT); else { const y = F.topY(z, 0); P.line(poly([[0, y + 0.02], [0.02, y + 0.06], [0.42, y + 0.08]], true), 0.02, "#030303", RUBBER); P.fill(disc(0, y + 0.02, 0.035), "#0a0a0b", PLAST); }
    P.fill(rect(0, F.topY(a, 0) + 0.02, 0.16, 0.018), "#5c0b0a", LENS); // high brake lamp
  }
  for (const g of r.gloss || []) P.fill(poly(g), "#08090a", GLOSS);
  for (const [pts, w] of r.chrome || []) P.line(poly(pts, true), w, "#9ca1a5", CHROME);
  const t = r.lamp, lens = poly(t.lens); P.fill(lens, t.base || "#4a0706", LENS);
  P.within(lens, () => { for (const q of t.dark || []) P.fill(poly(q), "#140304", LENS); for (const [pts, w] of t.glow) { P.line(poly(pts, true), w * 1.7, "#7d0d0b", LENS); P.line(poly(pts, true), w, "#d02a20", LENS); } if (t.white) P.fill(rect(...t.white, 0.01), "#b9bdc0", LENS); if (t.amber) P.fill(rect(...t.amber, 0.01), "#9c5312", LENS); });
  P.line(lens, 0.009, "#050506", GLOSS);
  // plate recess, tailgate and bumper lines
  const y = r.plate; P.fill(rect(0, y - 0.085, 0.33, 0.17, 0.02), "rgba(0,0,0,0.35)"); P.fill(rect(0, y + 0.075, 0.2, 0.022, 0.008), "#0a0b0c", PLAST);
  if (m.van) P.line(poly([[0, 0.45], [0, 1.8]], true), 0.016, GAP);
  P.line(poly([[0, r.shut], [0.6, r.shut], [0.68, r.shut + 0.06], [0.72, t.lens[0][1]]], true), 0.012, GAP); P.line(poly([[0.8, r.shut + 0.05], [1.1, r.shut + 0.08]], true), 0.01, GAP);
}

function paintWheel(P, m) { // the wheel seen from the side: tyre wall, bright rim, spokes over a dark gap with the brake disc behind
  const { g, d } = P, R = 106, st = m.body.rim || [5, 0.3, 0.16]; for (const c of [g, d]) { c.restore(); c.save(); c.setTransform(R, 0, 0, R, P.x + 710, P.y + 610); c.lineCap = "butt"; }
  const all = rect(-1.03, -1.03, 2.06, 2.06), rim = 0.7; P.fill(all, "#0b0b0c", RUBBER); P.line(disc(0, 0, 0.93), 0.012, "#1a1a1b"); P.line(disc(0, 0, 0.8), 0.015, "#1c1c1d"); P.line(disc(0, 0, 0.745), 0.05, "#060606");
  P.fill(disc(0, 0, rim), "#030303", [0, 240, 0]); P.fill(disc(0, 0, 0.47), "#26282a", [0, 120, 0]); P.fill(disc(0, 0, 0.24), "#0a0a0b", RUBBER);
  const [n, w0, w1, twin, tone = "#a4a8ac", cap] = st;
  if (cap) { P.fill(disc(0, 0, rim), "#7f8386", [0, 90, 0]); } // plain wheel trims: slots instead of spokes
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 - Math.PI / 2, one = (da, s) => { const c = Math.cos(a + da), e = Math.sin(a + da), at = (r, w) => [c * r - e * w, e * r + c * w]; return (r0, r1, wa, wb) => poly([at(r0, -wa * s), at(r1, -wb * s), at(r1, wb * s), at(r0, wa * s)]); };
    if (cap) { P.fill(one(0, 1)(0.42, 0.62, w0 / 2, w1 / 2), "#060606", RUBBER); continue; }
    for (const da of twin ? [-twin, twin] : [0]) { const q = one(da, 1); P.fill(q(0.1, rim, w0 / 2 + 0.02, w1 / 2 + 0.02), "#3c3f42", [0, 90, 0]); P.fill(q(0.1, rim, w0 / 2, w1 / 2), tone, [0, 70, 0]); if (!twin) P.fill(q(0.24, rim - 0.06, w0 / 8, w1 / 8), "rgba(30,32,35,0.25)"); }
  }
  P.line(disc(0, 0, rim - 0.02), 0.05, cap ? "#85898c" : tone, [0, 60, 0]); P.line(disc(0, 0, rim + 0.015), 0.02, "#1b1c1d", RUBBER);
  P.fill(disc(0, 0, 0.2), cap ? "#75797c" : tone, [0, 80, 0]); P.fill(disc(0, 0, 0.1), "#2a2c2e", [0, 80, 0]);
  for (let k = 0; k < 5; k++) { const a = (k / 5) * 6.283 + 0.3; P.fill(disc(Math.cos(a) * 0.15, Math.sin(a) * 0.15, 0.022), "#1a1b1c", PLAST); }
}

function paintPlates(P, seed) { // four invented French plates: AB-123-CD, blue bands with the ring of stars and a county number
  const { g, d } = P; for (const c of [g, d]) { c.restore(); c.save(); c.setTransform(1, 0, 0, 1, P.x + 601, P.y + 722); }
  let r = seed * 7919 + 13; const rnd = (n) => ((r = (r * 1103515245 + 12345) % 2147483648), Math.floor((r / 2147483648) * n)), AZ = "ABCDEFGHJKLMNPQRSTVWXYZ", DEP = ["75", "75", "92", "94", "93", "78", "75", "91"];
  for (let k = 0; k < PLATES; k++) {
    const y = k * PH, l = () => AZ[rnd(AZ.length)], text = `${"EFGH"[rnd(4)]}${l()}-${100 + rnd(900)}-${l()}${l()}`;
    g.fillStyle = "#e4e5e2"; g.fillRect(0, y, 216, PH); g.fillStyle = "#15398f"; g.fillRect(0, y, 23, PH); g.fillRect(193, y, 23, PH); d.fillStyle = "rgb(0,70,0)"; d.fillRect(0, y, 216, PH);
    g.fillStyle = "#e9c93a"; for (let i = 0; i < 12; i++) g.fillRect(11 + Math.cos(i * 0.5236) * 6.5, y + 13 + Math.sin(i * 0.5236) * 6.5, 1.6, 1.6);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "bold 15px Arial, sans-serif"; g.fillText("F", 11.5, y + 34); g.fillText(DEP[rnd(8)], 204.5, y + 33);
    g.fillStyle = "#111"; g.font = "bold 37px 'DIN Alternate', 'Arial Narrow', Arial, sans-serif"; g.fillText(text, 108, y + PH / 2 + 2, 162);
  }
}

// Draws every model and returns the two pictures as textures.
export function carAtlas(models) {
  const make = () => { const c = document.createElement("canvas"); c.width = TW * 5 + 1; c.height = TH * 2; return c; }, A = make(), B = make(), g = A.getContext("2d"), d = B.getContext("2d");
  g.fillStyle = "#fff"; g.fillRect(0, 0, A.width, A.height); d.fillStyle = `rgb(${PAINT})`; d.fillRect(0, 0, A.width, A.height);
  models.forEach((m, k) => {
    const x = (k % 5) * TW, y = Math.floor(k / 5) * TH, F = shape(m); g.save(); d.save(); const P = new Pen(g, d, x, y);
    paintSide(P, F); paintTop(P, F); paintFront(P, F); paintRear(P, F); paintWheel(P, m); paintPlates(P, k + 1); g.restore(); d.restore();
    for (const [name, col, data] of [["black", "#020202", VOID], ["seat", "#0d0e10", [0, 200, 0]], ["chrome", "#a9adb0", CHROME], ["mirror", "#101418", [0, 4, 0]], ["paint", "#fff", PAINT], ["gloss", "#08090a", GLOSS]]) { const [sx, sy] = swatch(name); g.fillStyle = col; g.fillRect(x + sx - 16, y + sy - 16, 32, 32); d.fillStyle = `rgb(${data})`; d.fillRect(x + sx - 16, y + sy - 16, 32, 32); }
  });
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 8; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  return { map: tex(A, true), roughnessMap: tex(B, false) };
}

// The sheet of one car on its own, z times as sharp and in its own colour (the player's car, mercedes.js).
export function soloAtlas(m, z, base, tones, painters) {
  const make = () => { const c = document.createElement("canvas"); c.width = Math.round(TW * z); c.height = Math.round(TH * z); return c; }, A = make(), B = make(), g = A.getContext("2d"), d = B.getContext("2d"), F = shape(m);
  g.fillStyle = base; g.fillRect(0, 0, A.width, A.height); d.fillStyle = `rgb(${PAINT})`; d.fillRect(0, 0, A.width, A.height);
  g.save(); d.save(); const P = new Pen(g, d, 0, 0, z); for (const f of painters) f(P, F); g.restore(); d.restore();
  for (const [name, col, data] of [["black", "#020202", VOID], ["seat", "#0d0e10", [0, 200, 0]], ["chrome", "#a9adb0", CHROME], ["mirror", "#101418", [0, 4, 0]], ["paint", base, PAINT], ["gloss", "#08090a", GLOSS]]) { const [x, y] = swatch(name); g.fillStyle = tones[name] || col; d.fillStyle = `rgb(${data})`; for (const c of [g, d]) c.fillRect((x - 20) * z, (y - 20) * z, 40 * z, 40 * z); }
  const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 16; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.repeat.set((TW * 5 + 1) / TW, 2); t.offset.set(0, -1); return t; }; // the sheet is the first of the ten tiles
  return { map: tex(A, true), roughnessMap: tex(B, false) };
}

// ---------- geometry ----------
class Skin {
  constructor(tile) { this.p = []; this.n = []; this.u = []; this.i = []; this.keys = new Map(); this.x = (tile % 5) * TW; this.y = Math.floor(tile / 5) * TH; }
  v(p, n, px, key, plate = 0) {
    if (key !== undefined) { const k = this.keys.get(key); if (k !== undefined) return k; }
    this.p.push(...p); this.n.push(...n); this.u.push((this.x + px[0]) / (TW * 5 + 1), 1 - (this.y + px[1]) / (TH * 2) + plate);
    const k = this.p.length / 3 - 1; if (key !== undefined) this.keys.set(key, k); return k;
  }
  tri(a, b, c) { const P = this.p, same = (i, j) => Math.abs(P[i * 3] - P[j * 3]) + Math.abs(P[i * 3 + 1] - P[j * 3 + 1]) + Math.abs(P[i * 3 + 2] - P[j * 3 + 2]) < 1e-5; if (!same(a, b) && !same(b, c) && !same(a, c)) this.i.push(a, b, c); }
  quad(a, b, c, d) { this.tri(a, b, c); this.tri(a, c, d); }
  // takes in a three.js geometry, coloured with one plain colour (or `px(p, n)` for more)
  add(g, at, px, flip) {
    const P = g.attributes.position, N = g.attributes.normal, base = this.p.length / 3, idx = g.index ? g.index.array : null;
    for (let i = 0; i < P.count; i++) { const p = [P.getX(i) + at[0], P.getY(i) + at[1], P.getZ(i) + at[2]], n = [N.getX(i), N.getY(i), N.getZ(i)]; this.v(p, n, typeof px === "function" ? px(p, n) : px); }
    for (let i = 0; i < (idx ? idx.length : P.count); i += 3) { const [a, b, c] = [0, 1, 2].map((k) => base + (idx ? idx[i + k] : i + k)); flip ? this.tri(a, c, b) : this.tri(a, b, c); }
  }
  geometry() {
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
// a rounded block: a ball pushed out towards a box
const pillow = (w, h, d, a = 8, b = 5, e = 0.45) => { const g = new THREE.SphereGeometry(1, a, b), P = g.attributes.position, f = (v) => Math.sign(v) * Math.pow(Math.abs(v), e); for (let i = 0; i < P.count; i++) P.setXYZ(i, (f(P.getX(i)) * w) / 2, (f(P.getY(i)) * h) / 2, (f(P.getZ(i)) * d) / 2); g.computeVertexNormals(); return g; };

function stations(F, near) {
  const { b, m, L } = F, S = [];
  if (!near) return [0, 0.05, 0.16, 0.45, b.cowl, (b.cowl + b.head) / 2, b.head, b.head + 0.3, b.rend - 0.05, ...(b.far || [(b.rend + L) / 2 - 0.05]), L - 0.24, L - 0.09, L - 0.03, L].sort((a, c) => a - c);
  S.push(0, 0.01, 0.03, 0.07, 0.13, 0.21, 0.32, L, L - 0.012, L - 0.035, L - 0.07, L - 0.12, L - 0.2, L - 0.31);
  for (const a of m.wheel) for (const deg of [0, 14, 30, 47, 64, 81, 99, 116, 133, 150, 166, 180]) S.push(a - Math.cos((deg * Math.PI) / 180) * (F.arch - 0.0005));
  const arches = [...S].slice(14), add = (s, d = 0.05) => { if (s > 0 && s < L && !S.some((q) => Math.abs(q - s) < d)) S.push(s); };
  for (const a of m.wheel) { S.push(a - F.arch - 0.004, a + F.arch + 0.004); }
  for (const s of [b.cowl - 0.05, b.cowl + 0.02, b.head, b.head + 0.1, b.rend, b.rend + 0.05, ...(b.rearTop || []), ...(b.back.win || [])]) add(s, 0.02);
  for (const s of b.fine || []) add(s, 0.02);
  for (const s of range(0.4, L - 0.3, Math.round((L - 0.7) / 0.2))) add(s, 0.09);
  return S.sort((a, c) => a - c).filter((s, i, l) => !i || s - l[i - 1] > 0.002);
}

export function buildBody(m, tile, near) {
  const F = shape(m), { b, L } = F, Z = (s) => -L / 2 + s, S = stations(F, near), J = near ? F.section(1, true).map((_, j) => j) : FAR, nj = J.length;
  const sec = S.map((s) => { const q = F.section(s, !near); return J.map((j) => q[j]); }), nor = sec.map((q) => q.map(() => [0, 0, 0]));
  const P = (i, j) => [sec[i][j][0], sec[i][j][1], Z(S[i])];
  // smooth normals of the right-hand half, from the faces around each point (the ends count too)
  const face = (ids) => { const [A, B, C, D] = ids.map(([i, j]) => P(i, j)), u = [C[0] - A[0], C[1] - A[1], C[2] - A[2]], w = [D[0] - B[0], D[1] - B[1], D[2] - B[2]], n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; for (const [i, j] of ids) for (let k = 0; k < 3; k++) nor[i][j][k] += n[k]; };
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < nj - 1; j++) face([[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]]);
  for (const [i, sg] of [[0, -1], [S.length - 1, 1]]) for (let j = 0; j < nj; j++) nor[i][j][2] += sg * 0.05;
  for (const q of nor) { q[nj - 1][0] = 0; for (const n of q) { const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; } }
  const body = new Skin(tile), glass = near ? new Skin(tile) : null;
  const uvOf = (view, i, j) => { const s = S[i], [x, y] = sec[i][j]; return view === "side" ? VIEW.side(s, y) : view === "top" ? VIEW.top(s, x) : VIEW[view](F.U(s, x, view === "rear"), y); };
  const tg = b.rearTop ? L - (b.lip ?? 0.36) : b.rend + 0.01;
  const viewOf = (s, j, gh) => { // which drawing covers this part of the skin
    if (j < 7 || (j < 11 && (gh < 0.12 || s < F.SF))) return s < F.SF ? "front" : s > L - F.SR ? "rear" : "side";
    if (j < 11) return "side";
    return s < F.bon ? "front" : s > tg ? "rear" : "top";
  };
  for (let i = 0; i < S.length - 1; i++) {
    const s = (S[i] + S[i + 1]) / 2, gh = F.topY(s, 0) - F.belt(s);
    for (let j = 0; j < nj - 1; j++) {
      const view = viewOf(s, J[j], gh), pane = near && ((J[j] >= 7 && J[j] < 9 && gh > 0.12) || (J[j] >= 11 && ((s > b.cowl - 0.05 && s < b.head + 0.25) || (b.rearTop ? s > b.rearTop[0] - 0.15 && s < b.rearTop[1] + 0.05 : s > b.rend - 0.05 && s < (b.back.win?.[1] ?? 0) + 0.1))));
      for (const sd of [1, -1]) for (const mesh of pane ? [body, glass] : [body]) {
        const q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]].map(([a, c]) => { const [x, y, z] = P(a, c), n = nor[a][c]; return mesh.v([sd * x, y, z], [sd * n[0], n[1], n[2]], uvOf(view, a, c), `${a},${c},${sd},${view}`); });
        sd > 0 ? mesh.quad(...q) : mesh.quad(q[3], q[2], q[1], q[0]);
      }
    }
  }
  for (const [i, view] of [[0, "front"], [S.length - 1, "rear"]]) for (let j = 0; j < nj - 1; j++) for (const sd of [1, -1]) { // the flat middle of each end
    const e = (jj, x) => { const y = sec[i][jj][1], n = nor[i][jj]; return body.v([sd * x, y, Z(S[i])], x ? [sd * n[0], n[1], n[2]] : [0, 0, view === "front" ? -1 : 1], VIEW[view](F.U(S[i], x, view === "rear"), y), `e${i},${jj},${sd},${x ? 1 : 0}`); };
    if (m.solo) { for (let k = 0; k < 10; k++) { const f = (jj, t) => { const x = sec[i][jj][0] * t, y = sec[i][jj][1], n = nor[i][jj], w = t > 0.95 ? 1 : 0; return body.v([sd * x, y, Z(S[i])], w ? [sd * n[0], n[1], n[2]] : [0, 0, view === "front" ? -1 : 1], VIEW[view](F.U(S[i], x, view === "rear"), y), `e${i},${jj},${sd},${t}`); }, q = [f(j, k / 10), f(j, (k + 1) / 10), f(j + 1, (k + 1) / 10), f(j + 1, k / 10)]; (view === "front") === (sd > 0) ? body.quad(q[3], q[2], q[1], q[0]) : body.quad(...q); } continue; } // in strips, because its nose is bowed afterwards
    const q = [e(j, 0), e(j, sec[i][j][0]), e(j + 1, sec[i][j + 1][0]), e(j + 1, 0)]; (view === "front") === (sd > 0) ? body.quad(q[3], q[2], q[1], q[0]) : body.quad(...q);
  }

  // ---------- wheels ----------
  const black = swatch("black"), seg = near ? 20 : 9, W2 = m.W / 2, wx = W2 - (b.inset ?? 0.035), prof = near ? [[1, -0.2], [1, -0.03], [0.965, -0.008], [0.84, 0.002], [0.72, -0.008], [0.68, -0.035], [0.2, -0.02], [0, -0.018]] : [[1, -0.2], [1, -0.01], [0, -0.01]];
  const wheelPx = (r, a) => [710 + Math.cos(a) * r * 104, 610 - Math.sin(a) * r * 104];
  m.wheel.forEach((a) => { for (const sd of [1, -1]) {
    const id = `w${a}${sd}`, pt = (k, e) => { const [r, dx] = prof[k], an = (e / seg) * Math.PI * 2, [r0, d0] = prof[Math.max(0, k - 1)], [r1, d1] = prof[Math.min(prof.length - 1, k + 1)], nx = near ? (r0 - r1) * m.r : k === prof.length - 1 ? 1 : 0, nr = near ? d1 - d0 : k < 2 ? 1 : 0, l = Math.hypot(nx, nr) || 1; return body.v([sd * (wx + dx), m.r + Math.sin(an) * r * m.r, Z(a) + Math.cos(an) * r * m.r], [(sd * nx) / l, (Math.sin(an) * nr) / l, (Math.cos(an) * nr) / l], wheelPx(k === 0 ? 0.99 : r, an), `${id},${k},${e % seg}`); };
    if (!m.solo) for (let k = 0; k < prof.length - 1; k++) for (let e = 0; e < seg; e++) { const q = [pt(k, e), pt(k + 1, e), pt(k + 1, e + 1), pt(k, e + 1)]; sd > 0 ? body.quad(...q) : body.quad(q[3], q[2], q[1], q[0]); }
    if (!near || m.solo) continue;
    // the rolled lip of the arch and the dark well behind it
    const n = 14, lip = b.clad ? swatch("gloss") : null;
    for (let e = 0; e < n; e++) { const ring = (t, dx, px, key) => { const an = -0.25 + ((Math.PI + 0.5) * t) / n, x = sec[S.findIndex((s) => s >= a - Math.cos(an) * F.arch)]?.[1]?.[0] ?? W2; return body.v([sd * (x - dx), m.r + Math.sin(an) * F.arch, Z(a) - Math.cos(an) * F.arch], [0, -Math.sin(an), Math.cos(an)], px, `${id}l${t},${key}`); };
      for (const [d0, d1, px, key] of [[0, 0.03, black, "a"], [0.03, 0.42, black, "b"]]) { const q = [ring(e, d0, px, key + 0), ring(e + 1, d0, px, key + 0), ring(e + 1, d1, px, key + 1), ring(e, d1, px, key + 1)]; sd > 0 ? body.quad(...q) : body.quad(q[3], q[2], q[1], q[0]); } }
  } });
  if (!near) { body.add(new THREE.BoxGeometry(m.W - 0.3, F.sill, L - 0.5), [0, F.sill / 2 + 0.13, 0], black); return { geometry: body.geometry(), F }; }

  // ---------- small parts of cars close to the camera ----------
  const paint = swatch("paint"), seat = swatch("seat"), gloss = swatch("gloss"), shell = (s) => F.xa(s);
  if (m.solo) return { geometry: body.geometry(), glass: glass.geometry(), F }; // the rest is made in mercedes.js
  body.add(new THREE.BoxGeometry(m.W - 0.62, 0.42, L - 0.5), [0, F.sill + 0.23, 0], black); // floor and engine bay
  for (const sd of [1, -1]) {
    const ms = b.mirror ?? b.cowl + 0.42, my = F.belt(ms) + 0.085, mx = shell(ms) + 0.1; // door mirror: shell in the car's colour, black foot, glass to the rear
    body.add(pillow(0.2, 0.135, 0.13), [sd * mx, my, Z(ms)], (p, n) => (n[2] > 0.75 ? swatch("mirror") : p[1] < my - 0.045 || b.blackMirror ? gloss : paint)); body.add(new THREE.BoxGeometry(0.1, 0.035, 0.05), [sd * (mx - 0.1), my - 0.055, Z(ms)], gloss);
    for (const [s] of handles(F)) { const y = F.belt(s) - 0.087, w = F.hw(s) * 0.978; body.add(pillow(0.03, 0.026, 0.2, 5, 4), [sd * (w + 0.018), y, Z(s)], b.blackHandle ? gloss : paint); }
  }
  // cabin: dashboard, steering wheel on the left, seats with headrests
  const fs = b.head + 0.42, by = F.belt(fs), sw2 = F.xa(fs) * 0.46, rs = m.van || b.cell ? null : Math.min(b.dlo[1] - 0.12, b.rend - 0.2);
  body.add(new THREE.BoxGeometry(m.W - 0.42, 0.2, 0.55), [0, by - 0.1, Z(b.cowl + 0.42)], seat);
  { const t = new THREE.TorusGeometry(0.18, 0.015, 4, 12); t.rotateX(-0.45); body.add(t, [-sw2, by + 0.03, Z(b.cowl + 0.82)], seat); }
  for (const sd of [1, -1]) { body.add(pillow(0.46, 0.62, 0.16, 7, 4), [sd * sw2, by - 0.22, Z(fs)], seat); body.add(pillow(0.25, 0.17, 0.09, 7, 4), [sd * sw2, by + 0.17, Z(fs + 0.05)], seat); if (rs) body.add(pillow(0.24, 0.13, 0.08, 6, 4), [sd * sw2, F.belt(rs) + 0.06, Z(rs)], seat); }
  if (rs) body.add(pillow(m.W - 0.5, 0.5, 0.16, 7, 4), [0, F.belt(rs) - 0.24, Z(rs - 0.03)], seat); if (m.van) body.add(new THREE.BoxGeometry(m.W - 0.34, 1.0, 0.04), [0, by + 0.05, Z(fs + 0.24)], black);
  body.add(pillow(0.2, 0.06, 0.03, 6, 4), [0, F.topY(b.head - 0.1, 0) - 0.1, Z(b.head - 0.02)], seat); // inside mirror
  // plates: the vertex program picks one of the four per car
  const at = (y, rear) => { let d = 0; while (d < 0.6 && F.topY(rear ? L - d : d, 0) < y) d += 0.004; return Z(rear ? L - d : d) + (rear ? 0.012 : -0.012); };
  const plate = (y, dir) => { const w = 0.26, h = 0.055, zs = [at(y - h, dir > 0), at(y + h, dir > 0)], q = [[-w, 0], [w, 0], [w, 1], [-w, 1]].map(([x, t]) => { const u = dir > 0 ? x : -x; return body.v([x, y - h + 2 * h * t, zs[t]], [0, 0, dir], [709 + (u / w) * 107, 722 + (1 - t) * (PH - 2) + 1], undefined, 1); }); dir > 0 ? body.quad(...q) : body.quad(q[1], q[0], q[3], q[2]); };
  plate(b.face.plate, -1); plate(b.back.plate, 1);
  { const g = new THREE.CylinderGeometry(0.003, 0.005, 0.15, 4); g.rotateX(1.0); body.add(g, [0, F.topY(b.rend - 0.2, 0) + 0.04, Z(b.rend - 0.12)], gloss); } // aerial
  return { geometry: body.geometry(), glass: glass.geometry(), F };
}

// ---------- materials ----------
// All share one shader addition: the atlas says what takes the car's colour, how rough it is and where the glass is, and the
// polish reflects a street instead of open sky: walls with windows to the left and right of the car, the road below, sky above.
const STREET = `
  varying vec3 vCP, vCE, vCN;
  float carHash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
  vec3 carStreet( vec3 d, vec3 p, vec3 sky, vec3 amb, float rough, float flank ) {
    float ax = max( abs( d.x ), 0.02 ), t = 9.0 / ax, u = p.z + d.z * t, h = p.y + d.y * t, side = sign( d.x );
    vec2 k = vec2( floor( u / 2.7 ), floor( h / 3.3 ) ), f = vec2( fract( u / 2.7 ), fract( h / 3.3 ) );
    float fine = ( 1.0 - smoothstep( 0.25, 0.9, max( fwidth( u ) / 2.7, fwidth( h ) / 3.3 ) ) ) * ( 1.0 - smoothstep( 0.1, 0.35, rough ) ) * flank; // no single windows on bonnets and roofs, where they read as a chequer
    float win = step( 0.27, f.x ) * step( f.x, 0.73 ) * step( 0.16, f.y ) * step( f.y, 0.82 ), lit = step( 0.95, carHash( k + side * 7.0 ) );
    vec3 wall = amb * mix( 0.34, mix( 0.4, 0.16, win ), fine );
    if ( h < 3.3 ) wall = mix( amb * 0.2, vec3( 0.5, 0.3, 0.15 ), 0.6 * step( 0.5, carHash( vec2( floor( u / 5.4 ), side ) ) ) * mix( 0.4, win, fine ) );
    else wall += vec3( 0.55, 0.33, 0.16 ) * win * lit * fine;
    float roof = 9.8 + 2.0 * carHash( vec2( floor( u / 14.0 ), side + 3.0 ) ), blur = 0.3 + rough * 14.0 + t * 0.05 + fwidth( h );
    vec3 c = mix( wall, sky, max( smoothstep( roof - blur, roof + blur, h ), smoothstep( 45.0, 160.0, t ) * smoothstep( -0.02, 0.1, d.y ) ) );
    return mix( c, amb * 0.17, smoothstep( 0.02 + rough * 0.4, -0.02 - rough * 0.4, h * 0.1 ) );
  }`;
function hook(kind) {
  return (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCP, vCE, vCN;")
      .replace("#include <uv_vertex>", `#include <uv_vertex>
        if ( uv.y > 1.0 ) { float n = 0.0;
          #ifdef USE_INSTANCING
            n = floor( fract( instanceMatrix[ 3 ].x * 0.377 + instanceMatrix[ 3 ].z * 0.631 ) * ${PLATES}.0 );
          #endif
          vMapUv.y -= 1.0 + n * ${(PH / (TH * 2)).toFixed(6)}; }`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        mat4 carM = modelMatrix;
        #ifdef USE_INSTANCING
          carM = modelMatrix * instanceMatrix;
        #endif
        vCP = position; vCN = normal; vCE = ( cameraPosition - carM[ 3 ].xyz ) * mat3( carM );`);
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + STREET)
      .replace("#include <map_fragment>", `vec4 carA = texture2D( map, vMapUv ), carB = texture2D( roughnessMap, vMapUv );
        float carGlass = clamp( ( carB.b - 0.5 ) / max( fwidth( carB.b ), 0.001 ) + 0.5, 0.0, 1.0 ), carDim = 1.0 - 0.88 * step( 0.97, carB.g );
        diffuseColor.rgb = carA.rgb;`)
      .replace("#include <color_fragment>", `#if defined( USE_COLOR ) || defined( USE_INSTANCING_COLOR )
          diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, carB.r );
        #endif
        ${kind === "near" ? "if ( ! gl_FrontFacing ) { diffuseColor.rgb = vec3( 0.014 ); carDim = 0.5; } diffuseColor.a = 1.0 - carGlass; if ( diffuseColor.a < 0.02 ) discard;" : ""}
        ${kind === "glass" ? "if ( carGlass < 0.02 ) discard; diffuseColor.rgb = vec3( 0.0 );" : ""}`)
      .replace("#include <roughnessmap_fragment>", `float roughnessFactor = max( carB.g, 0.03 );${kind === "near" ? " if ( ! gl_FrontFacing ) roughnessFactor = 0.95;" : ""}`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        #if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_PMREM )
          { vec3 amb = textureLod( envMap, envMapRotation * vec3( 0.0, 1.0, 0.0 ), ENVMAP_MAX_LOD ).rgb * envMapIntensity;
            vec3 n = normalize( vCN ) * ${kind === "near" ? "( gl_FrontFacing ? 1.0 : -1.0 )" : "1.0"};
            radiance = carStreet( reflect( normalize( vCP - vCE ), n ), vCP, radiance, amb, roughnessFactor, 1.0 - smoothstep( 0.45, 0.8, abs( n.y ) ) ) * carDim;
            iblIrradiance *= carDim * mix( 0.5, 1.0, smoothstep( 0.1, 0.8, vCP.y ) ); }
        #endif`);
    if (kind === "glass") sh.fragmentShader = sh.fragmentShader.replace("#include <premultiplied_alpha_fragment>", "gl_FragColor.a = 0.42; gl_FragColor *= carGlass;"); // reflections stay whole, what lies behind is dimmed
  };
}
export function bodyMaterials(atlas, metalness = 0) {
  const make = (kind, o) => { const m = new THREE.MeshStandardMaterial({ ...atlas, color: 0xffffff, metalness, ...o }); m.userData.hook = hook(kind); m.userData.hookKey = "car-" + kind; m.onBeforeCompile = m.userData.hook; m.customProgramCacheKey = () => m.userData.hookKey; return m; };
  return { near: make("near", { side: THREE.DoubleSide, alphaToCoverage: true }), far: make("far", {}), glass: make("glass", { transparent: true, premultipliedAlpha: true, depthWrite: false }) };
}
// a soft dark patch on the road under a car, one metre square before scaling
export function groundShadow() {
  const c = document.createElement("canvas"); c.width = 64; c.height = 128; const g = c.getContext("2d"), im = g.createImageData(64, 128);
  for (let y = 0; y < 128; y++) for (let x = 0; x < 64; x++) { const dx = Math.max(0, Math.abs(x - 31.5) / 32 - 0.62) / 0.38, dy = Math.max(0, Math.abs(y - 63.5) / 64 - 0.8) / 0.2, a = Math.max(0, 1 - Math.hypot(dx, dy)); im.data[(y * 64 + x) * 4 + 3] = 225 * a * a * (3 - 2 * a); }
  g.putImageData(im, 0, 0);
  const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
  return { geo, mat: new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }) };
}
