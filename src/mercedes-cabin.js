// The inside of the player's Mercedes, on photographs of a W116 cabin: padded dashboard with three round dials under a hood, zebrano
// wood, air vents, radio and heater controls, four-spoked steering wheel that turns, seats with headrests, doors, roof lining.
// [Unverified] exact sizes; they are fitted to the bodywork by eye.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { range } from "./car-body.js";
import { SIDES, bare, placed, block, round, rod, wire, canvasTex, sheet, loft, across, star3 } from "./mercedes-kit.js";

const merge = (l) => mergeGeometries(l.map(bare)), only = (g) => { const o = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(o.attributes)) if (!["position", "normal", "uv"].includes(k)) o.deleteAttribute(k); o.clearGroups(); return o; };
const DX = -0.37; // the driver sits on the left
const DIALS = { s: 1.905, y: 0.872, rx: 0.235, ry: 0.088 };

// oil, petrol and temperature on the left; speed to 260 km/h in the middle; clock and engine speed on the right
const dials = () => canvasTex(1410, 528, (g, w, h) => {
  g.fillStyle = "#0b0c0d"; g.fillRect(0, 0, w, h); const WHITE = "#e8e6dc", ORANGE = "#ff7a1c", at = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
  const well = (cx, cy, r) => { const q = g.createRadialGradient(cx, cy, r * 0.5, cx, cy, r); q.addColorStop(0, "#17191a"); q.addColorStop(1, "#060707"); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill(); g.strokeStyle = "#5a5e60"; g.lineWidth = 5; g.stroke(); };
  const scale = (cx, cy, r, a0, a1, n, sub, text, size) => { g.strokeStyle = g.fillStyle = WHITE; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `500 ${size}px Helvetica, Arial, sans-serif`; for (let i = 0; i <= n * sub; i++) { const a = a0 + ((a1 - a0) * i) / (n * sub), big = i % sub === 0; g.lineWidth = big ? 6 : 3; g.beginPath(); g.moveTo(...at(cx, cy, r, a)); g.lineTo(...at(cx, cy, r * (big ? 0.88 : 0.93), a)); g.stroke(); if (big && text[i / sub] !== undefined) g.fillText(text[i / sub], ...at(cx, cy, r * 0.72, a)); } };
  const hand = (cx, cy, r, a) => { g.strokeStyle = ORANGE; g.lineWidth = 9; g.lineCap = "round"; g.beginPath(); g.moveTo(...at(cx, cy, -r * 0.15, a)); g.lineTo(...at(cx, cy, r * 0.86, a)); g.stroke(); g.fillStyle = "#26282a"; g.beginPath(); g.arc(cx, cy, r * 0.13, 0, 7); g.fill(); };
  well(705, 250, 212); scale(705, 250, 200, 2.36, 7.07, 13, 2, range(0, 13, 13).map((k) => (k % 2 ? undefined : k * 20)), 31); g.fillText("km/h", 705, 355); g.fillStyle = "#1d1f20"; g.fillRect(645, 380, 120, 32); g.fillStyle = WHITE; g.font = "500 26px Helvetica, Arial"; g.fillText("069 045", 705, 397); hand(705, 250, 196, 2.36);
  well(262, 262, 178); for (const [a0, a1, t] of [[2.5, 3.75, ["0", "1", "2", "3"]], [4.1, 5.35, ["40", "80", "120"]], [5.7, 6.95, ["R", "½", "1"]]]) { scale(262, 262, 166, a0, a1, t.length - 1, 2, t, 26); } for (const a of [3.45, 4.75, 6.6]) { const [x, y] = at(262, 262, 60, a); g.strokeStyle = ORANGE; g.lineWidth = 8; g.beginPath(); g.moveTo(x, y); g.lineTo(...at(262, 262, 140, a)); g.stroke(); }
  well(1148, 262, 178); scale(1148, 262, 166, 2.36, 7.07, 7, 2, ["0", "10", "20", "30", "40", "50", "60", "70"], 25); hand(1148, 262, 160, 2.8); g.strokeStyle = WHITE; g.lineWidth = 6; g.beginPath(); g.arc(1148, 262, 62, 0, 7); g.stroke(); g.beginPath(); g.moveTo(1148, 262); g.lineTo(1175, 290); g.moveTo(1148, 262); g.lineTo(1131, 212); g.stroke(); // the clock: half past five, dawn
  for (const [x, c] of [[470, "#19b04a"], [560, "#2a62d8"], [650, "#7a1c14"], [740, "#7a1c14"], [830, "#8a6a10"], [920, "#19b04a"]]) { g.fillStyle = c; g.globalAlpha = 0.75; g.fillRect(x - 16, 482, 34, 18); g.globalAlpha = 1; }
});
const wood = () => canvasTex(1024, 128, (g, w, h) => { g.fillStyle = "#6d3c1c"; g.fillRect(0, 0, w, h); let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647); for (let k = 0; k < 90; k++) { const y = rnd() * h, d = rnd() * 7; g.strokeStyle = rnd() < 0.5 ? `rgba(38,16,6,${0.2 + rnd() * 0.4})` : `rgba(170,102,52,${0.15 + rnd() * 0.3})`; g.lineWidth = 0.8 + rnd() * 2.6; g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + d, w * 0.6, y - d, w, y + d * 0.4); g.stroke(); } });
const radio = () => canvasTex(512, 512, (g, w, h) => { g.fillStyle = "#101112"; g.fillRect(0, 0, w, h);
  g.strokeStyle = "#8d9194"; g.lineWidth = 4; g.strokeRect(24, 24, 464, 150); g.fillStyle = "#cfd2cf"; g.font = "500 22px Helvetica, Arial"; g.textAlign = "center"; for (const [y, t] of [[62, "WARM"], [112, "KALT"]]) { g.fillRect(70, y + 12, 300, 4); g.fillText(t, 430, y + 18); g.fillStyle = "#e0572a"; g.fillRect(160 + y, y + 2, 14, 24); g.fillStyle = "#cfd2cf"; }
  g.strokeRect(24, 206, 464, 150); g.fillStyle = "#c9ccce"; for (const x of [70, 442]) { g.beginPath(); g.arc(x, 281, 30, 0, 7); g.fill(); } g.fillStyle = "#20332a"; g.fillRect(120, 226, 272, 56); g.fillStyle = "#d9e6c8"; g.font = "500 18px Helvetica, Arial"; g.fillText("88   92   96   100   104", 256, 260); g.fillStyle = "#b7babc"; for (let k = 0; k < 5; k++) g.fillRect(126 + k * 54, 300, 44, 34);
  g.fillStyle = "#1b1d1e"; for (let k = 0; k < 4; k++) g.fillRect(40 + k * 112, 392, 96, 60); });
const pleats = (base, dark, light) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let k = 1; k < 8; k++) { const x = (k * w) / 8, q = g.createLinearGradient(x - 9, 0, x + 9, 0); q.addColorStop(0, "rgba(0,0,0,0)"); q.addColorStop(0.45, dark); q.addColorStop(0.55, dark); q.addColorStop(0.8, light); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x - 9, 14, 18, h - 28); } });

export function cabinMats(std) {
  const dull = { envMapIntensity: 0.75 };
  return {
    pad: std({ color: 0x17191c, roughness: 0.72, ...dull }), trim: std({ color: 0x5a3f28, roughness: 0.7, ...dull }), cloth: std({ map: pleats("#6b4d33", "rgba(30,18,8,0.6)", "rgba(190,150,110,0.35)"), roughness: 0.8, ...dull }), carpet: std({ color: 0x2a1c12, roughness: 0.98, ...dull }),
    lining: std({ color: 0x9a8f7c, roughness: 0.95, side: THREE.DoubleSide, envMapIntensity: 0.4 }), wood: std({ map: wood(), roughness: 0.25 }), dials: (() => { const t = dials(); return std({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.22, roughness: 0.35 }); })(), radio: (() => { const t = radio(); return std({ map: t, roughness: 0.4 }); })(),
  };
}

// Returns the steering wheel, so that it can be turned: helm.rotation.z.
export function cabin(shape, mats, add, chrome) {
  const AHEAD = 0.1, at = (f) => (s, ...a) => f(s - AHEAD, ...a), b0 = shape.b; // laid out 10 cm further back than it stands
  const F = { ...shape, topY: at(shape.topY), xa: at(shape.xa), belt: at(shape.belt), section: at(shape.section), b: { ...b0, head: b0.head + AHEAD, rearTop: b0.rearTop.map((s) => s + AHEAD) } };
  const L = F.L + 2 * AHEAD, Z = (s) => s - L / 2, pad = [], trim = [], cloth = [], carpet = [], woods = [], inner = (s) => F.xa(s) - 0.075;
  const uvBlock = (g, x, y, z, rx = 0) => { const o = g.toNonIndexed ? (g.index ? g.toNonIndexed() : g) : g; if (rx) o.rotateX(rx); o.translate(x, y, z); return o; }, wide = inner(1.75);
  // ---------- dashboard ----------
  const cy = F.topY(1.36, 0); // the pad starts under the windscreen, falls a little towards the front, and rolls over at the edge
  pad.push(across([[1.47, cy - 0.06], [1.57, cy - 0.022], [1.7, cy + 0.004], [1.82, cy + 0.004], [1.862, cy - 0.006], [1.876, cy - 0.026], [1.866, cy - 0.044], [1.862, 0.838], [1.47, 0.838]], -wide + 0.12, wide - 0.12, L, 0.9), across([[1.375, cy - 0.028], [1.47, cy - 0.016], [1.62, cy - 0.002], [1.62, 0.838], [1.375, 0.838]], -0.42, 0.42, L, 0.9));
  for (const sd of SIDES) pad.push(across([[1.6, cy - 0.03], [1.7, cy - 0.005], [1.82, cy - 0.004], [1.862, cy - 0.012], [1.872, cy - 0.03], [1.862, 0.838], [1.6, 0.838]], sd > 0 ? wide - 0.125 : -wide, sd > 0 ? wide : -wide + 0.125, L, 0.9));
  woods.push(uvBlock(new THREE.BoxGeometry(wide * 2 - 0.004, 0.062, 0.02), 0, 0.806, Z(1.857))); for (const y of [0.8385, 0.7735]) chrome.push(block(wide * 2 - 0.01, 0.0035, 0.004, 0, y, Z(1.868)));
  pad.push(across([[1.6, 0.772], [1.87, 0.772], [1.902, 0.762], [1.906, 0.744], [1.89, 0.728], [1.82, 0.7], [1.6, 0.68]], -wide, wide, L, 0.9)); trim.push(across([[1.55, 0.7], [1.8, 0.7], [1.72, 0.52], [1.5, 0.5]], -wide, wide, L));
  // demister slots on top, glove box with its catch
  for (const [x, w] of [[-0.42, 0.3], [0.42, 0.3], [0, 0.3]]) pad.push(block(w, 0.004, 0.012, x, cy + 0.0035, Z(1.6)));
  chrome.push(round(0.05, 0.022, 0.012, 0.004, 0.44, 0.822, Z(1.873))); for (const x of [0.2, 0.68]) pad.push(block(0.003, 0.06, 0.004, x, 0.806, Z(1.8685)));
  // air vents: pairs in the middle, one at each end
  const vent = (x, w, h, y, z) => { pad.push(block(w, h, 0.004, x, y, z)); chrome.push(...[-1, 1].map((k) => block(w, 0.003, 0.01, x, y + (k * h) / 2, z + 0.004)), ...range(0, 6, 6).map((k) => block(0.0022, h, 0.007, x - w / 2 + (w * k) / 6, y, z + 0.004)), ...range(1, 3, 2).map((k) => block(w, 0.0022, 0.007, x, y - h / 2 + (h * k) / 4, z + 0.0045))); };
  for (const x of [-0.052, 0.052]) vent(x, 0.092, 0.046, 0.868, Z(1.87)); for (const sd of SIDES) vent(sd * (wide - 0.085), 0.12, 0.044, 0.866, Z(1.87));
  // the hood over the dials: an oval tunnel, flat at the foot
  const oval = (k, s, dy = 0) => range(0, 2 * Math.PI, 40).slice(0, -1).map((a) => { const c = Math.cos(a), q = Math.sin(a), f = (v, e) => Math.sign(v) * Math.abs(v) ** e; return [DX + f(c, 0.8) * (DIALS.rx + k), DIALS.y + dy + f(q, 0.85) * (DIALS.ry + k) * (q < 0 ? 0.92 : 1), Z(s + q * -0.012)]; });
  pad.push(loft([oval(-0.03, 1.7, -0.012), oval(0.012, 1.8, -0.004), oval(0.021, 1.9), oval(0.021, 1.955), oval(0.014, 1.965), oval(0.004, 1.958), oval(0, 1.94), oval(-0.002, DIALS.s - 0.004)], 0.8));
  { const pts = oval(-0.001, DIALS.s), P = [], U = []; for (let i = 0; i < pts.length; i++) for (const p of [[DX, DIALS.y, Z(DIALS.s)], pts[i], pts[(i + 1) % pts.length]]) { P.push(...p); U.push(0.5 + (p[0] - DX) / (2 * DIALS.rx), 0.5 + (p[1] - DIALS.y) / (2 * DIALS.ry)); } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.computeVertexNormals(); add(g, mats.dials, false); }
  // light switch and handbrake release left of the column
  chrome.push(rod(0.013, 0.014, DX - 0.31, 0.742, Z(1.91), "z", 16)); pad.push(rod(0.024, 0.02, DX - 0.31, 0.742, Z(1.902), "z", 18));
  // ---------- centre console ----------
  { const g = new THREE.PlaneGeometry(0.21, 0.19); g.rotateX(-0.5); g.translate(0, 0.665, Z(1.965)); add(g, mats.radio, false); } pad.push(across([[1.7, 0.76], [1.9, 0.762], [2.012, 0.575], [2.012, 0.42], [1.7, 0.42]], -0.118, 0.118, L));
  carpet.push(across([[1.7, 0.42], [2.0, 0.44], [2.8, 0.42], [3.2, 0.36], [3.2, 0.2], [1.7, 0.2]], -0.15, 0.15, L)); woods.push(uvBlock(new THREE.BoxGeometry(0.17, 0.012, 0.3), 0, 0.452, Z(2.17)));
  chrome.push(rod(0.006, 0.12, 0, 0.515, Z(2.14), "y", 10, 0.004)); woods.push(uvBlock(new THREE.SphereGeometry(0.024, 16, 12).scale(1, 1.25, 1), 0, 0.59, Z(2.14))); trim.push(round(0.17, 0.12, 0.34, 0.035, 0, 0.56, Z(2.62))); // selector and armrest
  // ---------- seats ----------
  const seat = (x, s, w, y0, top, lean, headrest, cushion = 0.5) => { const h = top - y0, z = Z(s);
    const tilt = (g) => { g.rotateX(lean); g.translate(x, y0 + (h / 2) * Math.cos(lean), z + (h / 2) * Math.sin(lean)); return g; };
    trim.push(tilt(round(w, h, 0.13, 0.05))); cloth.push(tilt(new THREE.BoxGeometry(w * 0.66, h * 0.84, 0.012).toNonIndexed().translate(0, 0, -0.064))); for (const sd of SIDES) trim.push(tilt(round(w * 0.17, h * 0.88, 0.1, 0.04, sd * w * 0.41, -0.01, -0.055)));
    trim.push(round(w, 0.17, cushion, 0.055, x, y0 - 0.02, z - cushion / 2 + 0.02)); cloth.push(new THREE.BoxGeometry(w * 0.66, 0.012, cushion * 0.86).toNonIndexed().translate(x, y0 + 0.066, z - cushion / 2));
    for (const hx of headrest) { const hz = z + h * Math.sin(lean) + 0.01, hy = top + 0.13; trim.push(round(0.27, 0.17, 0.085, 0.035, x + hx, hy, hz)); for (const sd of SIDES) chrome.push(rod(0.006, 0.14, x + hx + sd * 0.06, top + 0.03, hz, "y", 8)); } };
  for (const sd of SIDES) seat(sd * 0.375, 2.5, 0.52, 0.5, 0.93, 0.22, [0]); seat(0, 3.5, 1.34, 0.5, 0.9, 0.3, [-0.36, 0.36], 0.5); trim.push(round(0.2, 0.3, 0.05, 0.02, 0, 0.74, Z(3.47)));
  trim.push(across([[3.56, 0.9], [3.58, 0.925], [4.09, 0.935], [4.09, 0.9]], -0.66, 0.66, L)); // parcel shelf
  // floor, bulkheads and the doors
  carpet.push(block(F.m.W - 0.16, 0.06, 2.1, 0, 0.27, Z(2.35)), block(F.m.W - 0.62, 0.42, 1.0, 0, 0.56, Z(1.02)), block(F.m.W - 0.62, 0.44, 0.96, 0, 0.55, Z(4.06)));
  for (const sd of SIDES) { const x = (s) => sd * (F.xa(s) - 0.052), run = (s0, s1, y0, y1, o, list) => list.push(bare(sheet((a, b) => { const s = s0 + (s1 - s0) * a; return [x(s) - sd * o * Math.sin(Math.PI * Math.min(1, Math.max(0, b))) ** 0.4, y0 + (y1(s) - y0) * b, Z(s)]; }, 12, 6, [-sd, 0, 0]))), be = (s) => F.belt(s) + 0.012;
    run(1.6, 2.54, 0.3, be, 0.02, trim); run(2.58, 3.6, 0.3, be, 0.02, trim); for (const [s0, s1] of [[1.66, 2.5], [2.62, 3.5]]) { const g = sheet((a, b) => { const s = s0 + (s1 - s0) * a; return [x(s) - sd * (0.004 + 0.014 * Math.sin(Math.PI * b)), be(s) - 0.004 + 0.02 * b, Z(s)]; }, 10, 4, [-sd, 0.4, 0]); woods.push(g.toNonIndexed()); trim.push(round(0.06, 0.06, (s1 - s0) * 0.5, 0.025, x((s0 + s1) / 2) - sd * 0.045, 0.66, Z((s0 + s1) / 2 + 0.08))); chrome.push(round(0.012, 0.022, 0.1, 0.005, x(s0 + 0.2) - sd * 0.03, 0.79, Z(s0 + 0.2))); } }
  // roof lining, following the roof, sun visors, inside mirror
  { const [a0, a1] = [F.b.head + 0.05, F.b.rearTop[0] - 0.02]; add(sheet((a, b) => { const s = a0 + (a1 - a0) * a, w = F.section(s, true)[10][0] - 0.03, x = w * (2 * b - 1); return [x, F.topY(s, x) - 0.028 - 0.05 * Math.abs(2 * b - 1) ** 8, Z(s)]; }, 12, 12, [0, -1, 0]), mats.lining, false); for (const sd of SIDES) { const g = new THREE.BoxGeometry(0.4, 0.012, 0.13); g.rotateX(0.1); lin(g, sd * 0.36, F.topY(F.b.head + 0.13, 0.4) - 0.045, Z(F.b.head + 0.13)); }
    function lin(g, x, y, z) { add(placed(g, x, y, z), mats.lining, false); } }
  { const s = F.b.head - 0.04, y = F.topY(s, 0) - 0.085; pad.push(round(0.23, 0.062, 0.03, 0.014, 0, y, Z(s + 0.05)), rod(0.006, 0.07, 0, y + 0.045, Z(s + 0.03), "y", 8)); const g = new THREE.PlaneGeometry(0.21, 0.046); g.translate(0, y, Z(s + 0.0665)); add(g, mats.mirror, false); }

  // ---------- steering wheel ----------
  const helm = new THREE.Group(), tilt = new THREE.Group(), R = 0.2, rim = [bare(new THREE.TorusGeometry(R, 0.0135, 12, 56))]; // seen by the driver: a wide padded boss on four short spokes
  { const boss = new THREE.CylinderGeometry(0.078, 0.092, 0.05, 32); boss.rotateX(Math.PI / 2); boss.scale(1.35, 0.72, 1); rim.push(placed(boss, 0, -0.012, 0.0), round(0.205, 0.105, 0.034, 0.016, 0, -0.012, 0.016)); }
  for (const [a, w] of [[0.16, 0.034], [Math.PI - 0.16, 0.034], [-0.78, 0.04], [Math.PI + 0.78, 0.04]]) { const g = new THREE.BoxGeometry(R - 0.05, w, 0.017); g.translate((R + 0.05) / 2 - 0.006, 0, 0); g.rotateZ(a); rim.push(placed(g, 0, -0.006, -0.003)); }
  const put = (g, m) => { const o = new THREE.Mesh(g, m); o.receiveShadow = true; helm.add(o); }; { const list = rim.map(bare); put(merge(list), mats.pad); } { const g = star3(0.024); g.rotateY(Math.PI); g.translate(0, -0.01, 0.036); put(g, mats.chrome); }
  tilt.position.set(DX, 0.868, Z(2.13)); tilt.rotation.x = -0.36; tilt.add(helm); { const g = rod(0.036, 0.2, 0, -0.012, -0.12, "z", 18), o = new THREE.Mesh(merge([g, wire([[-0.03, 0, -0.06], [-0.12, -0.01, -0.055], [-0.17, -0.02, -0.05]], 0.006), wire([[-0.03, -0.03, -0.09], [-0.12, -0.06, -0.08], [-0.16, -0.075, -0.075]], 0.005)]), mats.pad); tilt.add(o); }

  add(pad, mats.pad, false); add(trim, mats.trim, false); add(cloth.map(only), mats.cloth, false); add(carpet, mats.carpet, false); add(woods.map(only), mats.wood, false);
  return { helm, tilt };
}
