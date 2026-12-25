// The player's car for the outside view: a Mercedes-Benz 450 SEL 6.9 (W116), champagne metallic, plate CLOCLO, as in
// The author's reference photos (2026-12-01). The skin, glass and cabin come from car-body.js, like the cars of the street, on a
// sharper sheet of its own; bumpers, mouldings, lamps, grille and wheels are solid parts made here.
// Dimensions from the specification table the author supplied (2026-12-01): length 5.06 m, width 1.87 m, height 1.41 m, wheelbase
// 2.96 m, tracks 1.521 / 1.505 m. Front and overhangs measured on six photographs of the W116 at once and on one from the side
// (2026-12-25), to about 2 cm. [Unverified] tyres 215/70 R14 and the finer shapes.
// Local axes as in cars.js: forward is -Z, up is +Y, origin on the ground under the middle of the car.
import * as THREE from "three";
import { mergeGeometries, toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import { shape, soloAtlas, buildBody, bodyMaterials, groundShadow, poly, rect, disc, range, FINISH } from "./car-body.js";
import { SIDES, bare, placed, block, round, rod, wire, canvasTex, sheet, outline, sweep, lens, star, star3, bow } from "./mercedes-kit.js";
import { LAMP, lampMats, face } from "./mercedes-lamps.js";
import { cabinMats, cabin } from "./mercedes-cabin.js";

const LEN = 5.06, OUT = 0.1, L = LEN - 2 * OUT, RW = 0.328, TR = [0.7605, 0.7525]; // OUT: how far each bumper stands proud of the body
const REST = 0.12, PAINT = "#b9a581", { GLOSS, GLASS, VOID, CHROME } = FINISH, GAP = "rgba(18,13,8,0.78)", BRIGHT = "#cfd2d4";
// distances run from the front of the body, 10 cm behind the bumper; the long body has 10 cm more in the rear door than the one in the photographs
const LINE = 0.567; // height of the one line round the car: upper bumpers and the mouldings between them
// The openings of the wheels: an ellipse over the wheel that runs out behind it in a slanting line down to the sill. d: metres behind the axle
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const WELL = [[0.363, 0.352], [0.363, 0.342]].map(([R, H]) => { const top = (d) => RW + H * Math.sqrt(Math.max(0, 1 - (d / R) ** 2)), END = 0.44, FOOT = 0.29; let m = 0, dt = 0; for (let d = 0; d < R; d += 0.002) { const q = (top(d) - FOOT) / (END - d); if (q > m) { m = q; dt = d; } } return { R, END, y: (d) => (d <= -R || d >= END ? 0 : d < dt ? top(d) : FOOT + (END - d) * m) }; });
const CAR = {
  solo: true, W: 1.846, L, wheel: [0.72, 3.68], r: RW, body: {
    top: [[0, 0.785], [0.012, 0.801], [0.04, 0.819], [0.1, 0.839], [0.25, 0.863], [0.465, 0.883], [0.72, 0.9], [1.0, 0.916], [1.18, 0.925], [1.26, 0.94], [1.53, 1.137], [1.74, 1.297], [1.84, 1.355], [1.99, 1.388], [2.34, 1.408], [2.8, 1.41], [3.25, 1.397], [3.45, 1.368], [3.57, 1.318], [3.75, 1.195], [3.9, 1.078], [4.02, 0.985], [4.09, 0.961], [4.3, 0.95], [4.6, 0.934], [4.76, 0.919], [4.82, 0.904], [4.848, 0.881], [4.86, 0.85]],
    belt: [[0, 0.77], [0.2, 0.805], [0.7, 0.862], [1.4, 0.905], [2.3, 0.914], [3.3, 0.919], [4.0, 0.913], [4.6, 0.892], [4.86, 0.845]],
    nose: [0.85, 1.3], tail: [0.885, 0.2], sill: 0.215, under: 0.15, rise: 1.1, chin: [0.62, 0.3], lip: 0.075, gap: 0.035, tum: 0.4, bon: 0.05, sf: 0.3, bows: [0.2, 0.06, 0.07, 0.24], cowl: 1.25, head: 1.84, rend: 3.46, rearTop: [3.57, 4.03], dlo: [1.58, 3.475, 3.215], pillars: [], doors: [1.42, 2.455, 3.52], far: [4.1], back: {}, face: {},
    // the bonnet: a raised middle that starts at the shoulders of the grille, a shallow valley, and the crest of each wing
    relief: (s, t) => smooth(0.0, 0.16, s) * (1 - smooth(1.02, 1.2, s)) * (0.012 * (1 - smooth(0.52, 0.6, t)) + 0.02 * Math.exp(-(((t - 0.83) / 0.1) ** 2))),
    columns: [0.95, 0.9, 0.85, 0.79, 0.72, 0.66, 0.62, 0.585, 0.55, 0.51, 0.44, 0.3, 0.15, 0],
    wells: (d, k) => WELL[k].y(d),
    fine: [...[0.72, 3.68].flatMap((a) => [0.29, 0.325, 0.38, 0.41, 0.438, 0.445].map((d) => a + d)), 0.05, 0.1, 0.16, 0.26, 0.42, 0.5, 0.6, 0.8, 0.9, 1.06, 1.12, 1.2, 1.29, 1.32, 1.39, 1.47, 1.54, 1.62, 1.7, 1.78, 1.9, 2.0, 2.1, 3.38, 3.52, 3.62, 3.68, 3.75, 3.81, 3.87, 3.93, 3.98, 4.06, 4.12, 4.2],
  },
};
const BOW = [[0.16, 0.38], [0.05, 0.3]]; // how far nose and tail curve back towards the corners, seen from above
const soft = (pts, open = true) => { // a smooth line through the points
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), !open, "centripetal"); return poly(c.getPoints(pts.length * 8).map((v) => [v.x, v.y]), open); };
const lidX = (s) => 0.692 + 0.115 * Math.min(1, s / 1.26) ** 0.8; // the edge of the bonnet, from the lamps to the corners of the windscreen

// ---------- what is drawn on the skin ----------
function side(P, F) {
  const { b } = F; P.view("side");
  const gr = P.g.createLinearGradient(0, F.sill, 0, F.sill + 0.42); gr.addColorStop(0, "rgba(52,44,34,0.5)"); gr.addColorStop(1, "rgba(70,60,46,0)"); P.g.fillStyle = gr; for (let s = 0; s < L; s += 0.02) { P.g.globalAlpha = smooth(0.32, 0.9, s) * (1 - smooth(L - 1.1, L - 0.38, s)); P.g.fillRect(s, 0, 0.0205, F.sill + 0.42); } P.g.globalAlpha = 1; // dust and less light towards the sill
  const T = (s) => F.section(s, true)[9][1], [s0, s1b, s1t] = b.dlo, low = range(s0, s1b, 20).map((s) => [s, F.belt(s) + 0.02]), up = range(s1t, s0, 26).map((s) => [s, Math.max(F.belt(s) + 0.03, T(s) - 0.012)]), dlo = poly([...low, ...up]);
  P.line(dlo, 0.042, BRIGHT, CHROME); P.line(dlo, 0.016, "#0a0a0b", GLOSS); P.fill(dlo, "#07090b", GLASS); P.line(dlo, 0.012, "#0a0a0b", GLOSS); // a chrome frame round black rubber
  P.within(dlo, () => { const post = (s, w, lean, col, data) => P.fill(poly([[s - w, 0.8], [s + w, 0.8], [s + w + lean, 1.45], [s - w + lean, 1.45]]), col, data);
    post(2.455, 0.05, -0.03, "#0c0c0d", GLOSS); for (const d of [-0.044, 0.044]) post(2.455 + d, 0.007, -0.03, BRIGHT, CHROME); // middle post between two bright frames
    post(3.2, 0.013, -0.07, "#0c0c0d", GLOSS); post(3.2, 0.005, -0.07, BRIGHT, CHROME); }); // the small fixed pane at the back of the rear door
  P.line(soft([...range(1.52, 3.12, 24).map((s) => [s, Math.max(F.belt(s) + 0.05, T(s) + 0.028)]), [3.23, 1.293], [3.325, 1.212], [3.43, 1.072], [3.54, 0.935]]), 0.014, BRIGHT, CHROME); // drip rail, down behind the rear window to the shoulder
  const y0 = 0.345, gap = (pts) => { P.line(soft(pts), 0.007, GAP); P.line(soft(pts.map(([x, y]) => [x + 0.0065, y])), 0.0035, "rgba(255,250,235,0.35)"); }, [d0, d1, d2] = b.doors, a = CAR.wheel[1];
  gap([[d0 + 0.06, F.belt(d0) + 0.012], [d0 + 0.025, F.belt(d0) - 0.03], [d0 + 0.004, 0.75], [d0, 0.62], [d0 + 0.004, 0.5], [d0 + 0.03, y0]]); gap([[d1, F.belt(d1) + 0.01], [d1, 0.6], [d1, y0]]);
  gap([[d2 + 0.004, F.belt(d2) + 0.012], [d2 + 0.004, 0.84], [d2 - 0.012, 0.75], [a - 0.235, 0.665], [a - 0.35, 0.565], [a - 0.42, 0.45], [a - 0.45, y0]]);
  P.fill(rect(CAR.wheel[0], 0, CAR.wheel[1] - CAR.wheel[0], 0.322), "#15130f", GLOSS); // dark below the bright strip
  P.line(rect(3.98, 0.735, 0.17, 0.12, 0.025), 0.006, GAP); // fuel flap
  for (const s of [d1 - 0.12, d2 - 0.17]) P.fill(rect(s - 0.11, F.belt(s) - 0.135, 0.22, 0.05, 0.024), "rgba(12,8,4,0.5)"); // hollows behind the handles
  P.line(poly(range(0.1, L - 0.1, 30).map((s) => [s, F.belt(s) - 0.012]), true), 0.012, "rgba(255,248,230,0.28)"); // the light catches the crease of the shoulder
  void disc; // the arches are real openings, with lips of their own
}
function above(P, F) {
  const { b } = F; P.view("top"); const edge = (s) => F.section(s, true)[11][0], across = (s, dir, inset) => range(-0.1, 1, 12).map((t) => { const x = t * Math.max(0.05, edge(s) - inset); return [s + dir * (x / F.xa(s)) ** 2, x]; });
  const screen = (a, z, da, dz, inset = 0.02) => { const A = across(a, da, inset), B = across(z, dz, inset); return poly([...A, ...range(A[12][0], B[12][0], 8).map((s) => [s, Math.max(0.05, edge(s) - inset)]), ...B.reverse()]); };
  for (const w of [screen(b.cowl + 0.03, b.head - 0.02, b.bows[0], b.bows[1]), screen(b.rearTop[0] + 0.02, b.rearTop[1], -b.bows[2], -b.bows[3], 0.085)]) { P.line(w, 0.07, BRIGHT, CHROME); P.line(w, 0.034, "#09090a", GLOSS); P.fill(w, "#07090b", GLASS); P.line(w, 0.022, "#09090a", GLOSS); }
  P.fill(rect(b.cowl - 0.115, -0.1, 0.055, 0.58, 0.012), "#1a1917", GLOSS); for (let x = 0; x < 0.47; x += 0.016) P.line(poly([[b.cowl - 0.11, x], [b.cowl - 0.065, x]], true), 0.006, "#8d8064"); // slots of the air intake
}
function front(P, F) {
  P.view("front"); P.fill(rect(-0.05, 0.515, 0.385, 0.265), "#050505", VOID);
  P.fill(rect(LAMP.u0, LAMP.y0, LAMP.u1 - LAMP.u0, LAMP.y1 - LAMP.y0), "#050505", GLASS); // a hole in the skin: the lamp lies behind it
  P.line(poly([[LAMP.u1 + 0.003, 0.52], [LAMP.u1 + 0.003, LAMP.y0]], true), 0.006, GAP);
}
function rear(P, F) {
  P.view("rear"); P.g.fillStyle = "rgba(20,14,6,0.14)"; P.g.fillRect(0, 0.6, 0.31, 0.17); // the hollow for the plate
}

// ---------- solid parts ----------
function wheel(mats) { // tyre with grooves and ribbed walls, painted steel wheel with slots, chrome ring and domed hubcap; the axle is x, outside is +x
  const turn = (pts, seg = 48) => { const g = new THREE.LatheGeometry(pts.map(([r, x]) => new THREE.Vector2(r * RW, x)), seg); g.rotateZ(-Math.PI / 2); return toCreasedNormals(g, 0.7); };
  const tread = [[0.985, -0.088]]; for (const x of [-0.06, -0.022, 0.022, 0.06]) tread.push([1, x - 0.005], [0.972, x - 0.004], [0.972, x + 0.004], [1, x + 0.005]); tread.push([0.985, 0.088]);
  const tyre = turn([[0.6, -0.1], [0.93, -0.103], ...tread, [0.965, 0.099], [0.95, 0.1025], [0.945, 0.1], [0.9, 0.1065], [0.82, 0.109], [0.815, 0.1105], [0.795, 0.1105], [0.79, 0.108], [0.7, 0.103], [0.66, 0.1], [0.655, 0.0975], [0.612, 0.092], [0.6, 0.08]]);
  const steel = turn([[0.565, 0.06], [0.545, 0.03], [0.52, 0.028], [0.5, 0.05], [0.44, 0.064], [0.3, 0.066]]), ring = turn([[0.612, 0.086], [0.61, 0.1], [0.598, 0.104], [0.585, 0.1], [0.572, 0.088], [0.555, 0.082], [0.545, 0.066], [0.54, 0.05]]);
  const cap = turn([[0.425, 0.062], [0.424, 0.078], [0.41, 0.085], [0.39, 0.086], [0.38, 0.0825], [0.37, 0.086], [0.3, 0.1], [0.22, 0.108], [0.2, 0.1125], [0.188, 0.113], [0.18, 0.111], [0, 0.1125]]), slots = [], spokes = [];
  for (let k = 0; k < 15; k++) { const g = new THREE.BoxGeometry(0.012, 0.02, 0.03); g.translate(0.056, RW * 0.485, 0); g.rotateX((k / 15) * Math.PI * 2); slots.push(g); }
  { const g = star3(0.056, 0.0022); g.scale(1, 1, 0.6); g.rotateY(-Math.PI / 2); g.translate(0.1135, 0, 0); spokes.push(g); } // the star on the hubcap also shows the wheel turning
  const spin = new THREE.Group(); for (const [g, m] of [[tyre, mats.tyre], [steel, mats.steel], [mergeGeometries([bare(ring), bare(cap)]), mats.chrome], [mergeGeometries(slots.map(bare)), mats.black], [spokes[0], mats.dull]]) { const o = new THREE.Mesh(g, m); o.castShadow = g === tyre; o.receiveShadow = true; spin.add(o); }
  return spin;
}

export function buildMercedes() {
  const atlas = soloAtlas(CAR, 2.25, PAINT, { seat: "#3b2c1c" }, [side, above, front, rear]), skin = bodyMaterials(atlas, 0.12);
  const std = (o) => new THREE.MeshStandardMaterial(o);
  const hot = canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#6a6a6a"; g.fillRect(0, 0, w, h); const q = g.createRadialGradient(w / 2, h / 2, 6, w / 2, h / 2, w * 0.5); q.addColorStop(0, "#fff"); q.addColorStop(0.35, "#c4c4c4"); q.addColorStop(1, "rgba(90,90,90,0)"); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = "rgba(0,0,0,0.3)"; for (let k = 0; k < 5; k++) g.fillRect(0, ((k + 1) * h) / 5 - 4, w, 6); }); // brightest before the bulb, darker between the ribs
  const mats = {
    chrome: std({ color: 0xdfe2e4, metalness: 1, roughness: 0.1, envMapIntensity: 1.1, side: THREE.DoubleSide }), black: std({ color: 0x0d0d0e, roughness: 0.62, side: THREE.DoubleSide }), rubber: std({ color: 0x18191a, roughness: 0.5, side: THREE.DoubleSide }), paint: std({ color: PAINT, metalness: 0.12, roughness: 0.2, side: THREE.DoubleSide }),
    tyre: std({ color: 0x141415, roughness: 0.86 }), steel: std({ color: PAINT, metalness: 0.1, roughness: 0.35 }), dull: std({ color: 0x8d9092, metalness: 0.9, roughness: 0.35 }), mirror: std({ color: 0xb9c0c4, metalness: 1, roughness: 0.03 }), star: std({ metalness: 0.7, roughness: 0.25, map: canvasTex(256, 256, (g) => { g.fillStyle = "#26435f"; g.fillRect(0, 0, 256, 256); g.fillStyle = g.strokeStyle = "#eef0f2"; star(g, 128, 128, 112); }) }),
    red: std({ color: 0x6a0c0a, emissive: 0xff1608, emissiveMap: hot, emissiveIntensity: REST, roughness: 0.14, side: THREE.DoubleSide }), amber: std({ color: 0xf07a12, map: canvasTex(256, 128, (g, w, h) => { g.fillStyle = "#d9d9d9"; g.fillRect(0, 0, w, h); const q = g.createLinearGradient(0, 0, w, 0); q.addColorStop(0, "rgba(255,255,255,0.6)"); q.addColorStop(1, "rgba(120,120,120,0.35)"); g.fillStyle = q; g.fillRect(0, 0, w, h); for (let k = 0; k < 40; k++) { g.fillStyle = k % 2 ? "rgba(0,0,0,0.07)" : "rgba(255,255,255,0.1)"; g.fillRect((k * w) / 40, 0, w / 40, h); } for (let k = 1; k < 5; k++) { g.fillStyle = "rgba(60,20,0,0.35)"; g.fillRect(0, (k * h) / 5 - 2, w, 3); g.fillStyle = "rgba(255,235,200,0.5)"; g.fillRect(0, (k * h) / 5 + 2, w, 3); } }), emissive: 0xff6a10, emissiveMap: hot, emissiveIntensity: 0.12, roughness: 0.1, side: THREE.DoubleSide }),
    white: std({ color: 0xc9cac6, map: hot, emissive: 0xffffff, emissiveMap: hot, emissiveIntensity: 0, roughness: 0.14, side: THREE.DoubleSide }), exhaust: std({ color: 0x8a8b8c, metalness: 0.92, roughness: 0.34, side: THREE.DoubleSide }), soot: std({ color: 0x0b0a09, roughness: 0.96, side: THREE.DoubleSide }),
    plate: std({ roughness: 0.4, metalness: 0.1, map: canvasTex(1040, 220, (g, w, h) => { // black French plate with silver characters, as in the photos
      g.fillStyle = "#0b0c0d"; g.fillRect(0, 0, w, h); g.strokeStyle = "#8f9396"; g.lineWidth = 7; g.strokeRect(9, 9, w - 18, h - 18); g.fillStyle = "#d3d6d9"; g.font = "bold 170px 'DIN Alternate', 'Arial Narrow', Arial, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("CLOCLO", w / 2, h / 2 + 8, w - 90); }) }),
    badge: std({ color: 0xdfe2e4, transparent: true, alphaTest: 0.3, metalness: 0.35, roughness: 0.25, map: canvasTex(2048, 160, (g, w, h) => { g.fillStyle = "#f4f5f6"; g.font = "600 64px 'Helvetica Neue', Helvetica, Arial, sans-serif"; g.textBaseline = "alphabetic"; g.save(); g.scale(1.45, 1); g.textAlign = "left"; g.fillText("450 SEL", 20, 104); const a = g.measureText("450 SEL").width; g.textAlign = "right"; g.fillText("6.9", w / 1.45 - 20, 104); g.fillRect(20, 114, a, 7); g.restore(); }) }),
    ...lampMats(std), ...cabinMats(std),
  };
  const built = buildBody(CAR, 0, true), F = built.F, group = new THREE.Group(), body = new THREE.Group(); group.add(body);
  const add = (g, m, cast = true) => { const o = new THREE.Mesh(Array.isArray(g) ? mergeGeometries(g) : g, m); o.castShadow = cast; o.receiveShadow = true; body.add(o); return o; };
  const plane = (w, h, m, x, y, z, ry = 0) => { const o = add(new THREE.PlaneGeometry(w, h), m, false); o.position.set(x, y, z); o.rotation.y = ry; return o; };
  add(built.geometry, skin.near); { const o = add(built.glass, skin.glass, false); o.receiveShadow = false; o.renderOrder = 6; }

  const fore = outline(F, false), aft = outline(F, true), Z = (s) => -L / 2 + s, chrome = [], black = [], rubber = [], paint = [], [wa, wb] = CAR.wheel;
  const skinX = (s, y) => { const q = F.section(s, true); for (let j = 0; j < 6; j++) if (y <= q[j + 1][1]) return q[j][0] + ((q[j + 1][0] - q[j][0]) * Math.max(0, y - q[j][1])) / (q[j + 1][1] - q[j][1]); return q[6][0]; }; // half width of the car at that height
  // double bumpers: a bar across each end, and above it two short ones under the lamps that run on to the wheel arches; a rubber bead on each
  const bar = (y, h, o) => [[0.0, y - h], [o * 0.6, y - h], [o * 0.86, y - h * 0.8], [o * 0.97, y - h * 0.42], [o, y], [o * 0.97, y + h * 0.45], [o * 0.84, y + h * 0.82], [o * 0.58, y + h], [0.0, y + h]], bead = (y, h, o, d) => [[o - 0.012, y - h], [o + d * 0.6, y - h * 0.85], [o + d, y - h * 0.3], [o + d, y + h * 0.3], [o + d * 0.6, y + h * 0.85], [o - 0.012, y + h]];
  // where the edge of a wheel's opening lies at that height, in front of the axle or behind it, `off` metres outside the opening
  const edge = (k, y, dir, off = 0) => { let d = 0; while (Math.abs(d) < 0.5 && WELL[k].y(d) > y) d += dir * 0.001; return CAR.wheel[k] + d + dir * off; };
  const front1 = fore.far(edge(0, LINE, -1, 0.04)), front0 = fore.far(edge(0, 0.47, -1, 0.042)), tail0 = 4.4, rear1 = aft.far(L - tail0), rear0 = aft.far(L - 4.33), LOW = [0.48, 0.47];
  for (const [p, low, a, b, c, w] of [[fore, LOW[0], 0.392, front0, front1, 0.7], [aft, LOW[1], 0.335, rear0, rear1, 0.76]]) { // w: where the corner starts
    chrome.push(sweep(p, 0, b, bar(low, 0.04, OUT), 46, 0.05, [w, b, 0.3])); rubber.push(sweep(p, p === fore ? 0.285 : 0, b - 0.006, bead(low - 0.007, 0.02, OUT, 0.009), 44, 0.045, [w, b, 0.33]));
    const flat = p === fore ? 0.084 : 0.075; chrome.push(sweep(p, a, c, bar(LINE, 0.0205, flat), 44, p === fore ? 0.03 : 0, [w, c, p === fore ? 0.24 : 0.195, p === fore ? 1 : 0.76])); rubber.push(sweep(p, a + 0.012, c - (p === fore ? 0.01 : 0), bead(LINE - 0.0065, 0.0105, flat, 0.006), 42, p === fore ? 0.02 : 0, [w, c, p === fore ? 0.26 : 0.24, p === fore ? 1 : 0.82]));
    if (p === fore) black.push(sweep(p, a + 0.02, c - 0.05, [[0.001, low + 0.034], [0.03, low + 0.034], [0.03, LINE - 0.012], [0.001, LINE - 0.012]], 30, 0, [w, c, 0.1])); // shadow gap between the two bars
    chrome.push(sweep(p, w - 0.085, w - 0.04, bar(low, 0.0415, OUT + 0.002), 4)); for (const u of [w - 0.087, w - 0.04]) black.push(sweep(p, u, u + 0.002, bar(low, 0.0408, OUT + 0.0008), 1)); // the cover over the joint between the middle of the bumper and its end piece
  }
  // the apron under the front bumper: it falls back under the car, runs round into the wheel openings, and has long tapering cooling slots
  const chin = (u, b) => { const p = fore(u), s = p.z + L / 2, back = b ** 1.7, foot = 0.336 - 0.008 * smooth(0, 0.36, s); return [p.x - 0.035 * back * smooth(0.45, 0.78, p.x) * (1 - smooth(0.04, 0.34, s)), 0.455 + (foot - 0.455) * b, p.z + 0.08 * back * (1 - smooth(0, 0.3, s))]; }, half = (u) => 0.31 * Math.sqrt(Math.max(0, 1 - (u / 0.76) ** 5)), mid = 0.55, onChin = (u, b, o, sd) => { const q = chin(u, b), n = fore.lift(u, o + 0.006, 0), n0 = fore.lift(u, 0, 0); return [sd * (q[0] + n[0] - n0[0]), q[1] - o * 0.4, q[2] + n[2] - n0[2]]; };
  for (const sd of SIDES) { paint.push(bare(sheet((a, b) => onChin(front0 * a, b, 0, sd), 46, 10, [0, 0, -1])), wire(range(0, 1, 40).map((a) => onChin(front0 * a, 1, 0, sd)), 0.004, 90, 6));
    black.push(bare(sheet((a, b) => onChin(0.76 * a, mid + half(0.76 * a) * (2 * b - 1), 0.0035, sd), 46, 8, [0, 0, -1])));
    for (const k of [-2, -1, 0, 1, 2]) { const b = mid + k * 0.108; let u1 = 0; while (u1 < 0.76 && half(u1) > Math.abs(b - mid) + 0.02) u1 += 0.004; rubber.push(wire(range(0, u1, 24).map((u) => onChin(u, b, 0.007, sd)), 0.0042, 50, 6)); } }
  // the moulding along the flanks, from wheel to wheel and on to the rear bumper, and the bright strip above the sill
  const flank = (s0, s1, y, h, o, list) => { for (const sd of SIDES) { const p = [s0, s0 + 0.004, ...range(s0 + 0.012, s1 - 0.012, Math.max(2, Math.round((s1 - s0) / 0.05))), s1 - 0.004, s1], n = p.length - 1, prof = [[0, -h], [o * 0.8, -h * 0.75], [o, -h * 0.3], [o, h * 0.3], [o * 0.8, h * 0.75], [0, h]], P = [];
    const at = (i, k) => { const e = i === 0 || i === n ? 0.5 : 1; return [sd * (skinX(p[i], y) + prof[k][0] * e), y + prof[k][1] * (0.5 + 0.5 * e), Z(p[i])]; }; for (let i = 0; i < n; i++) for (let k = 0; k < 5; k++) { const q = [at(i, k), at(i, k + 1), at(i + 1, k + 1), at(i + 1, k)]; for (const j of sd > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) P.push(...q[j]); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); list.push(toCreasedNormals(g, 0.7)); } };
  const [d0, d1] = CAR.body.doors; for (const [s0, s1] of [[edge(0, LINE, 1, 0.032), d0 - 0.004], [d0 + 0.004, d1 - 0.004], [d1 + 0.004, edge(1, LINE, -1, 0.032)], [edge(1, LINE, 1, 0.032), tail0 + 0.02]]) { flank(s0, s1, LINE, 0.0155, 0.0145, chrome); flank(s0 + 0.008, s1 - 0.008, LINE - 0.005, 0.0085, 0.0195, rubber); }
  flank(edge(0, 0.333, 1, 0.012), edge(1, 0.333, -1, 0.012), 0.333, 0.011, 0.009, chrome);
  // the openings of the wheels: a rounded lip that stands a little proud of the flank, and a dark lining behind it
  CAR.wheel.forEach((a, k) => { const w = WELL[k], raw = [[-w.R, 0.325], ...range(0.33, 1, 26).map((t) => { const d = -w.R * Math.cos(((t - 0.33) / 0.67) * 2.2); return [d, Math.max(RW + 0.012, w.y(d))]; }), ...range(0, 1, 8).map((t) => { const d0 = -w.R * Math.cos(2.2), d = d0 + (w.END - 0.002 - d0) * t; return [d, w.y(d)]; }).slice(1)];
    const line = new THREE.CatmullRomCurve3(raw.map(([d, y]) => new THREE.Vector3(d, y, 0)), false, "centripetal"), at = (t) => { const p = line.getPointAt(t), q = line.getTangentAt(t); return [a + p.x, p.y, -q.y, q.x]; };
    for (const sd of SIDES) {
      paint.push(bare(sheet((t, v) => { const [s, y, ns, ny] = at(t), r = 0.036 * v - 0.001, e = Math.min(1, t * 7, (1 - t) * 7), S = s + ns * r, Y = y + ny * r; return [sd * (skinX(S, Math.max(Y, F.sill)) + (0.0005 + 0.012 * Math.cos((v * Math.PI) / 2) ** 0.7) * e + 0.0005), Y, Z(S)]; }, 56, 6, [sd, 0.2, 0])));
      black.push(bare(sheet((t, v) => { const [s, y] = at(t), x = skinX(s, Math.max(y, F.sill)); return [sd * (x + 0.008 * (1 - v) - 0.4 * v), y + 0.012 * v, Z(s)]; }, 44, 2, [0, -1, 0]))); } });
  // rear lamps: one ribbed glass each, white, red and amber from the plate outwards, longer at the foot than at the top
  const y0 = 0.603, y1 = 0.768, end = (t) => 1.03 - 0.055 * t; for (const [u0, u1, m] of [[() => 0.312, () => 0.392, mats.white], [() => 0.393, () => 0.715, mats.red], [() => 0.716, end, mats.amber]]) add(lens(aft, u0, u1, y0, y1, 5, 0.02), m, false);
  rubber.push(sweep(aft, 0.306, 1.03, [[0, y0 - 0.006], [0.01, y0 - 0.006], [0.01, y0 + 0.002], [0, y0 + 0.002]], 24)); chrome.push(sweep(aft, 0, 0.98, [[0, y1], [0.012, y1], [0.013, y1 + 0.006], [0, y1 + 0.007]], 22));
  // the bonnet's edge: one thin dark line from the bright line over each lamp, back along the wing and round under the windscreen
  { const pts = [[-0.002, lidX(0), LAMP.y1 + 0.008], ...[0, 0.006, 0.014, 0.025, 0.04, 0.06, 0.085, 0.12, ...range(0.16, 1.12, 19)].map((s) => [s, lidX(s)]), ...range(0, 1, 8).map((q) => { const A = [1.17, lidX(1.17)], B = [1.31, 0.822], C = [CAR.body.cowl - 0.05 + CAR.body.bows[0] * (0.68 / F.xa(1.3)) ** 2, 0.68], k = 1 - q; return [0, 1].map((i) => k * k * A[i] + 2 * k * q * B[i] + q * q * C[i]); }), ...range(0.63, 0.05, 11).map((x) => [CAR.body.cowl - 0.05 + CAR.body.bows[0] * (x / F.xa(1.3)) ** 2, x]), [CAR.body.cowl - 0.05, 0]];
    for (const sd of SIDES) black.push(wire(pts.map(([s, x, y]) => [sd * x, y ?? F.topY(s, x) + 0.0002, Z(s)]), 0.0026, 220, 6)); }
  // the edge of the boot lid: from the rear window along the wings and down to the bright line over the rear lamps
  { const s0 = CAR.body.rearTop[1] + 0.075, pts = [...range(0, 0.58, 10).map((x) => [s0 - 0.17 * (x / F.xa(s0)) ** 2, x]), ...range(0, 1, 8).slice(1).map((q) => { const A = [s0 - 0.17 * (0.58 / F.xa(s0)) ** 2, 0.58], B = [s0 - 0.115, 0.722], C = [s0 + 0.07, 0.7192], k = 1 - q; return [0, 1].map((i) => k * k * A[i] + 2 * k * q * B[i] + q * q * C[i]); }), ...range(s0 + 0.13, L - 0.09, 7).map((s) => [s, 0.72 - 0.012 * (s - s0)]), ...[0.06, 0.04, 0.025, 0.014, 0.006, 0].map((d) => [L - d, 0.7115]), [L + 0.001, 0.711, 0.81], [L + 0.001, 0.711, y1 + 0.004]];
    for (const sd of SIDES) black.push(wire(pts.map(([s, x, y]) => [sd * x, y ?? F.topY(s, x) + 0.0002, Z(s)]), 0.0026, 160, 6)); }
  // over the plate: moulding of the boot lid, its handle with the lock, two small lamps
  chrome.push(sweep(aft, 0, 0.31, [[0, 0.782], [0.017, 0.783], [0.021, 0.79], [0.015, 0.797], [0, 0.798]], 8), sweep(aft, 0, 0.292, [[0, 0.752], [0.026, 0.75], [0.03, 0.756], [0.012, 0.774], [0, 0.775]], 8), rod(0.011, 0.012, 0, 0.763, L / 2 + 0.028, "z", 16));
  plane(0.52, 0.11, mats.plate, 0, 0.678, L / 2 + 0.017); black.push(round(0.54, 0.128, 0.016, 0.006, 0, 0.678, L / 2 + 0.008));
  plane(1.36, 0.106, mats.badge, 0, 0.838, L / 2 + 0.008); { const g = star3(0.047); g.rotateY(Math.PI); g.translate(0, 0.856, L / 2 + 0.012); add(g, mats.chrome, false); }
  // the rear apron: body colour below the bumper, with a rounded notch for the exhaust and a rolled edge
  const EX = -0.37, foot = (x) => 0.338 + 0.018 * smooth(0.5, 0.95, Math.abs(x)) + 0.07 * smooth(0.118, 0.072, Math.abs(x - EX)), skirt = (x, b) => { const y = foot(x) + (0.45 - foot(x)) * b, p = aft.lift(Math.abs(x), 0.004 - 0.05 * (1 - smooth(0.55, 0.85, Math.abs(x))) * Math.max(0, (0.43 - y) / 0.09) ** 1.7, y, Math.sign(x) || 1); return p; };
  paint.push(bare(sheet((a, b) => skirt(-1.02 + 2.04 * a, b), 190, 8, [0, 0, 1])), wire(range(-1.02, 1.02, 140).map((x) => skirt(x, 0)), 0.0045, 300, 6));
  // twin exhaust: an oval silencer lying across the car, two pipes that rise out of it, run back through the notch and turn down, open at the end
  { const steel = [], soot = [], zb = L / 2, tube = (pts, r, n = 40, seg = 20) => bare(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.5), n, r, seg));
    for (const x of [EX - 0.034, EX + 0.034]) { const run = [[x, 0.322, zb - 0.4], [x, 0.334, zb - 0.3], [x, 0.345, zb - 0.18], [x, 0.342, zb - 0.09], [x, 0.322, zb - 0.02], [x, 0.292, zb + 0.032], [x, 0.268, zb + 0.066]], end = run.at(-1), dir = Math.atan2(end[1] - run.at(-2)[1], end[2] - run.at(-2)[2]);
      steel.push(tube(run, 0.0255)); soot.push(tube(run.slice(2), 0.0225, 24)); { const g = new THREE.TorusGeometry(0.024, 0.0026, 8, 24); g.rotateX(-dir); steel.push(placed(g, ...end)); } // rolled end
      { const g = new THREE.CircleGeometry(0.0225, 20); soot.push(placed(g, x, 0.342, zb - 0.1)); } { const g = new THREE.TorusGeometry(0.0265, 0.0035, 8, 24); steel.push(placed(g, x, 0.3435, zb - 0.14)); } } // sleeve where tailpipe and silencer pipe join
    const can = new THREE.CapsuleGeometry(0.085, 0.36, 6, 28); can.rotateZ(Math.PI / 2); can.scale(1, 0.68, 1); steel.push(placed(can, -0.2, 0.318, zb - 0.47)); for (const x of [-0.375, -0.2, -0.025]) { const g = new THREE.TorusGeometry(0.086, 0.004, 6, 32); g.rotateY(Math.PI / 2); g.scale(1, 0.68, 1); steel.push(placed(g, x, 0.318, zb - 0.47)); } // its pressed seams
    steel.push(round(0.13, 0.006, 0.02, 0.002, EX, 0.372, zb - 0.125)); for (const x of [EX - 0.055, EX + 0.055]) black.push(wire([[x, 0.37, zb - 0.125], [x * 1.0 - 0.012, 0.395, zb - 0.125], [x, 0.42, zb - 0.125], [x + 0.012, 0.395, zb - 0.125], [x, 0.37, zb - 0.125]], 0.005, 20, 6)); // hanger and its two rubber rings
    add(steel, mats.exhaust); add(soot, mats.soot, false); }
  face(F, fore, mats, add, chrome, black, rubber);
  plane(0.52, 0.11, mats.plate, 0, 0.455, -L / 2 - OUT - 0.024, Math.PI); black.push(round(0.54, 0.128, 0.02, 0.006, 0, 0.455, -L / 2 - OUT - 0.012));
  // door handles, mirrors on both sides (2026-12-23)
  for (const sd of SIDES) {
    for (const s of [CAR.body.doors[1] - 0.12, CAR.body.doors[2] - 0.17]) { const y = F.belt(s) - 0.108, x = skinX(s, y); chrome.push(round(0.02, 0.026, 0.185, 0.009, sd * (x + 0.026), y + 0.004, Z(s)), round(0.03, 0.034, 0.034, 0.012, sd * (x + 0.012), y, Z(s + 0.092)), round(0.03, 0.028, 0.022, 0.009, sd * (x + 0.012), y, Z(s - 0.088)), rod(0.009, 0.01, sd * (x + 0.026), y, Z(s + 0.095), "x", 12)); }
    const s = 1.72, y = F.belt(s) + 0.078, x = F.xa(s) + 0.075; chrome.push(round(0.172, 0.108, 0.07, 0.026, sd * x, y, Z(s), 4)); black.push(round(0.158, 0.094, 0.012, 0.005, sd * x, y, Z(s) + 0.034), round(0.075, 0.03, 0.05, 0.012, sd * (x - 0.09), y - 0.044, Z(s - 0.005))); { const o = add(round(0.146, 0.082, 0.006, 0.002, sd * x, y, Z(s) + 0.0405), mats.mirror, false); o.receiveShadow = false; }
  }
  // wipers at rest on the glass, washer jets, aerial
  const on = (s, x, h) => [x, F.topY(s, x) + h, Z(s)];
  for (const [x, w] of [[-0.56, 0.5], [0.02, 0.5]]) { const p = [0, 0.33, 0.66, 1], at = (t, h, d = 0) => on(1.36 + 0.2 * ((x + w * t) / 0.8) ** 2 - 0.02 * t + d, x + w * t, h); rubber.push(wire(p.map((t) => at(t, 0.008)), 0.005, 16, 6)); black.push(wire(p.map((t) => at(0.1 + t * 0.8, 0.017)), 0.0035, 12, 6), wire([on(1.27, x + w * 0.95, 0.012), on(1.31, x + w * 0.75, 0.022), at(0.5, 0.022)], 0.006, 12, 6), rod(0.013, 0.02, ...on(1.27, x + w * 0.95, 0.006), "y", 12)); }
  for (const x of [-0.3, 0.3]) black.push(round(0.022, 0.012, 0.018, 0.005, ...on(1.1, x, 0.004))); chrome.push(rod(0.012, 0.014, ...on(4.12, -0.74, 0.004), "y", 12), rod(0.005, 0.03, ...on(4.12, -0.74, 0.02), "y", 8));
  const { helm, tilt } = cabin(F, mats, add, chrome); body.add(tilt);
  add(chrome, mats.chrome); add(black, mats.black); add(rubber, mats.rubber); add(paint, mats.paint);
  for (const o of body.children) if (o.isMesh && o.position.lengthSq() === 0) bow(o.geometry, L, ...BOW);
  const shade = new THREE.Group(); group.add(shade); { const s = groundShadow(), o = new THREE.Mesh(s.geo, s.mat); s.mat.polygonOffsetFactor = -6; s.mat.polygonOffsetUnits = -60; // stays on top of a street that is not quite flat
    o.scale.set(CAR.W + 0.5, 1, LEN + 0.4); o.position.y = 0.012; o.renderOrder = 1; shade.add(o); }

  const wheels = []; CAR.wheel.forEach((a, k) => { for (const sd of SIDES) { const pivot = new THREE.Group(), flip = new THREE.Group(), spin = wheel(mats); pivot.position.set(sd * TR[k], RW, Z(a)); if (sd < 0) flip.rotation.y = Math.PI; flip.add(spin); pivot.add(flip); group.add(pivot); wheels.push({ pivot, spin, sd, front: k === 0 }); } });

  // pose: position and heading of the car, steering, distance travelled, lights; stand: how the car stands on the street and the body on its springs (stance in src/ride.js)
  function update({ x, z, th, stand: v, steer, lock, odo, odoRear = odo, lit = true, braking, reversing }) {
    group.position.set(x, v.y, z); group.rotation.set(v.slope, -th, v.bank, "YXZ");
    body.position.set(v.dx, v.z, v.dz); body.rotation.set(v.pitch, 0, v.roll, "YXZ");
    shade.position.y = v.shadeY; shade.rotation.set(v.shadeP, 0, v.shadeR, "YXZ"); wheels.forEach((w, k) => { w.pivot.position.y = RW + v.wheel[k]; });
    for (const w of wheels) { w.spin.rotation.x = (-(w.front ? odo : odoRear) / RW) * w.sd; if (w.front) w.pivot.rotation.y = -steer * lock; }
    helm.rotation.z = -steer * lock * 5;
    mats.red.emissiveIntensity = braking ? 2.2 : lit ? 0.55 : REST; mats.head.emissiveIntensity = lit ? 5 : 0.03; mats.white.emissiveIntensity = reversing ? 1.6 : 0;
  }
  return { group, mats: [skin.near, skin.glass, ...Object.values(mats)], update, length: LEN };
}
