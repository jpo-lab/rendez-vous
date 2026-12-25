// Place du Carrousel and the Louvre courtyard. Sizes and their sources are in references/louvre-carrousel.md.
// Axes: origin at the centre of the pyramid, u along the wings towards Sully, v towards Denon, y up from the paving.
import * as THREE from "three";
import { terrain } from "./data.js";
import { poolMaterial, jet } from "./water.js";
import { frame, capital, balustrade, dentils, ornament, figure } from "./garnier.js";

const O = [1896.66, 1666.79], EX = [0.9322, 0.362], EZ = [-0.362, 0.9322], PI = Math.PI, SIDES = [-1, 1];
const uv = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * EX[0] + b * EX[1], a * EZ[0] + b * EZ[1]]; };
const xz = (u, v) => [O[0] + EX[0] * u + EZ[0] * v, O[1] + EX[1] * u + EZ[1] * v];
const FOOT = 1, BASE = 2, CAP = 9.5, TER = 11.9, ATTIC = 19, CORN = 22.9, TOP = 23.9; // gallery floor, column foot and head, terrace, attic, main cornice
const wall = [1, 0.965, 0.88], trim = [0.47, 0.405, 0.3], carved = [0.37, 0.315, 0.23], shade = [0.27, 0.23, 0.17], deep = [0.12, 0.1, 0.08];
const slate = [0.15, 0.17, 0.2], lead = [0.27, 0.3, 0.33], steel = [0.12, 0.13, 0.14], pinkM = [0.5, 0.27, 0.23], granite = [0.13, 0.135, 0.14], statue = [0.55, 0.52, 0.45], hedge = [0.055, 0.1, 0.03], lawn = [0.12, 0.2, 0.05];
const ISLAND = [1768.9, 1618.5]; // the roundabout, from the map
const near = (p, q, d) => Math.hypot(p[0] - q[0], p[1] - q[1]) < d;

// ---------- which mapped walls and blocks these fronts replace ----------
const ROHAN = [[1741.2, 1457.8], [1831.2, 1503.2]].map((p) => uv(...p)); // two points on the face of the Rohan wing, west and east
function courtWall([x, z]) {
  const [u, v] = uv(x, z); if (u < -240 || u > 134 || v < -230 || v > 130) return false;
  if (u > -88.9 && u < 122 && v < -58 && v > -69) return true; // Richelieu side
  if (u > -89 && u < 129.5 && v > 58 && v < 71) return true; // Denon side
  if (u > -89 && u < -86.4 && Math.abs(v) > 58 && Math.abs(v) < 129.5) return true; // the two west fronts
  if (u > 121 && u < 134 && Math.abs(v) < 66) return true; // Sully
  if (u > -110.6 && u < -86 && v > -129 && v < -124.8) return true; // two bays and half of the Pavillon de Rohan
  if (u > -107.4 && u < -86 && v > 127 && v < 130) return true; // three bays between Mollien and the guichets
  const [a, b] = ROHAN, L = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], s = (u - a[0]) * e[0] + (v - a[1]) * e[1], t = -(u - a[0]) * e[1] + (v - a[1]) * e[0];
  return s > -1 && s < 112 && t > -1.2 && t < 9;
}
export const louvreWall = (a, b) => courtWall(a) && courtWall(b);
// Mapped blocks inside the palace: "own" is redrawn here, a number is the height its outer walls keep under the new roofs.
export function louvreBlock(outer, H) {
  let u = 0, v = 0; for (const p of outer) { const q = uv(...p); u += q[0]; v += q[1]; } u /= outer.length; v /= outer.length;
  if (Math.hypot(u, v) > 300 || outer.length < 4) return null;
  const has = (a, b, d) => outer.some((p) => near(uv(...p), [a, b], d));
  if (near([u, v], [-0.8, -129.3], 6) && outer.length < 7) return "own"; // the pavilion behind Richelieu, on Rue de Rivoli
  if (Math.hypot(u, v) < 60) return H < 30 && outer.length < 8 ? "own" : null; // the four pyramids
  if (has(115.2, -80.5, 1.5) && has(-87.8, -64, 1.5)) return 24; // Richelieu block
  if (has(-87.4, 65.3, 1.5) && has(129.1, 74.9, 1.5)) return 24; // Denon block
  if (has(130.2, 15.7, 1.5) && has(124.7, -62.1, 1.5)) return 24; // Sully and the Cour Carrée
  if (outer.length > 60 && has(...ROHAN[1], 2.5)) return 20.4; // Rohan wing
  let w = 0; for (const p of outer) w = Math.max(w, Math.abs(uv(...p)[0] - u)); // towers, arcade terraces and glass courts
  return v > -128 && v < -60 && u > -90 && u < 101 && w < 30 || v > 62 && v < 82 && u > -85 && u < 86 && w < 30 ? "own" : null;
}


// ---------- materials ----------
function signs() {
  const c = typeof document === "undefined" ? null : document.createElement("canvas"), names = ["TURGOT", "RICHELIEU", "COLBERT", "SULLY", "DARU", "DENON", "MOLLIEN"], uvs = {};
  if (c) { c.width = 1024; c.height = 512; } const g = c && c.getContext("2d");
  names.forEach((n, i) => { const x = (i % 2) * 512, y = Math.floor(i / 2) * 128; uvs[n] = [x / 1024, (x + 512) / 1024, 1 - (y + 96) / 512, 1 - y / 512];
    if (!g) return; g.fillStyle = "#1d1a17"; g.fillRect(x, y, 512, 96); g.fillStyle = "#b99a5e"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = "600 46px Georgia, serif"; g.fillText("PAVILLON " + n, x + 256, y + 50, 480); });
  if (!c) return { map: null, uvs }; const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return { map, uvs };
}
function materials(M, base, map) {
  const K = new THREE.Color(1.25, 1.25, 1.25), std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, color: K, metalness: 0, ...o });
  M.lvStone = M.stone.clone(); M.lvStone.color.setRGB(2.85, 2.72, 2.4); // same limestone photo as the Opera, a little warmer
  M.lvPlain = std({ roughness: 0.84, side: THREE.DoubleSide });
  M.lvGlass = std({ roughness: 0.08, metalness: 0.1, envMapIntensity: 1.3 });
  M.lvSign = std({ map, roughness: 0.6 });
  M.lvMetal = std({ roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide });
  M.lvWater = poolMaterial({ o: O, u: EX, y: base });
  M.lvPane = std({ roughness: 0.03, metalness: 0.25, envMapIntensity: 1.5, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide });
  const hook = (weather) => (sh) => {
    sh.uniforms.lvY = { value: base };
    sh.vertexShader = "varying vec3 vLv;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvLv = position;");
    sh.fragmentShader = `uniform float lvY; varying vec3 vLv;
      float lvH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
      float lvN(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(0.0, 1.0);
        return mix(mix(mix(lvH(i), lvH(i + e.yxx), f.x), mix(lvH(i + e.xyx), lvH(i + e.yyx), f.x), f.y), mix(mix(lvH(i + e.xxy), lvH(i + e.yxy), f.x), mix(lvH(i + e.xyy), lvH(i + 1.0), f.x), f.y), f.z); }
      ` + sh.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
      { vec3 q = vLv - vec3(1700.0, lvY, 1600.0);
        ${weather ? "float n = 0.45 * lvN(q * 0.4) + 0.35 * lvN(q * vec3(2.4, 0.3, 2.4)) + 0.2 * lvN(q * 5.0); diffuseColor.rgb *= (0.5 + 0.86 * n) * mix(vec3(0.92, 0.96, 1.0), vec3(1.06, 1.0, 0.9), n) * mix(0.82, 1.0, smoothstep(0.0, 2.2, q.y));" : ""}
        // the lamp posts along the fronts light the arcade; the light fades with height
        totalEmissiveRadiance += diffuseColor.rgb * (0.05 + 0.2 * exp(-max(q.y, 0.0) * 0.16)) * vec3(1.0, 0.84, 0.62); }`);
  };
  for (const k of ["lvStone", "lvPlain", "lvGlass", "lvSign"]) { const w = k === "lvStone" || k === "lvPlain", id = w ? "louvreStone" : "louvre", m = M[k]; m.userData = { hook: hook(w), hookKey: id }; m.onBeforeCompile = m.userData.hook; m.customProgramCacheKey = () => id; }
}

// ---------- the order shared by every front ----------
export function column(F, x, z, y0, y1, r, t = trim) { // fluted, on a moulded foot, with a leafy capital
  const h = r * 1.75; F.box("opPlain", x - r * 1.4, x + r * 1.4, y0, y0 + r * 0.45, z - r * 1.4, z + r * 1.4, t); F.lathe("opPlain", x, z, [[r * 1.35, y0 + r * 0.45], [r * 1.35, y0 + r * 0.75], [r * 1.1, y0 + r]], t, 14, { hard: true });
  if (t === pinkM) F.lathe("opPlain", x, z, [[r, y0 + r], [r, y0 + 3], [r * 0.86, y1 - h]], t, 18); else F.shaft("opPlain", x, z, y0 + r, y1 - h, r, r * 0.87, t, 14);
  capital(F, "opPlain", x, z, y1 - h, y1, r * 0.87, carved);
}
function entablature(F, x0, x1, z, y0, y1, back, frieze = true) { // plain band, carved frieze, cornice
  const h = y1 - y0; F.box("opPlain", x0, x1, y0, y0 + h * 0.27, z - back, z, trim); F.box("opPlain", x0, x1, y0 + h * 0.27, y0 + h * 0.66, z - back, z - 0.04, trim);
  if (frieze) ornament(F, x0 + 0.1, x1 - 0.1, y0 + h * 0.47, z - 0.02, carved);
  F.box("opPlain", x0 - 0.08, x1 + 0.08, y0 + h * 0.66, y0 + h * 0.79, z - back, z + 0.18, trim); F.box("opPlain", x0 - 0.3, x1 + 0.3, y0 + h * 0.79, y1, z - back, z + 0.5, trim);
}
function mainCornice(F, x0, x1, z, back = 1) {
  F.box("opPlain", x0, x1, CORN - 0.35, CORN + 0.42, z - back, z + 0.12, trim); dentils(F, x0, x1, CORN, CORN + 0.4, z, z + 0.55, 0.72, 0.3, carved);
  F.box("opPlain", x0 - 0.3, x1 + 0.3, CORN + 0.4, TOP, z - back, z + 0.8, trim);
}
function gable(F, c, z, hw, y0, y1, d = 0.5) { // small triangular pediment on two consoles
  F.box("opPlain", c - hw, c + hw, y0, y0 + 0.22, z, z + d, trim);
  for (const s of SIDES) { F.beam("opPlain", c + s * hw, y0 + 0.22, c, y1 - 0.16, 0.2, z, z + d, trim); F.tube("opPlain", [[c + s * (hw - 0.22), y0 - 0.05, z + 0.24, 0.2], [c + s * (hw - 0.22), y0 - 0.55, z + 0.14, 0.12], [c + s * (hw - 0.22), y0 - 1.15, z + 0.1, 0.13]], carved, 6); }
  F.quad("opPlain", [c - hw + 0.2, y0 + 0.2, z + 0.12], [c + hw - 0.2, y0 + 0.2, z + 0.12], [c, y1 - 0.2, z + 0.12], [c, y1 - 0.2, z + 0.12], [0, 0, 1], shade);
}
function surround(F, c, z, hw, y0, y1, w = 0.24, d = 0.1) { for (const s of SIDES) F.box("opPlain", c + s * (hw + w / 2) - w / 2, c + s * (hw + w / 2) + w / 2, y0, y1 + w, z, z + d, trim); F.box("opPlain", c - hw, c + hw, y1, y1 + w, z, z + d, trim); }
function archWindow(F, c, z, hw, y0, spring, depth = 0.4, frame = 0.3) { // round-headed window standing on its wall
  F.quad("opGlass", [c - hw, y0, z], [c + hw, y0, z], [c + hw, spring, z], [c - hw, spring, z], [0, 0, 1], [0.05, 0.06, 0.07]); F.disc("opGlass", c, spring, z, hw, [0.05, 0.06, 0.07], 20);
  for (const x of [-0.33, 0.33]) F.box("opPlain", c + x * hw * 2 / 2 - 0.05, c + x * hw + 0.05, y0, spring + hw * 0.9, z, z + 0.06, shade);
  const rows = Math.max(2, Math.round((spring - y0) / 1.3)); for (let i = 0; i <= rows; i++) { const y = y0 + ((spring - y0) * i) / rows; F.box("opPlain", c - hw, c + hw, y - 0.05, y + 0.05, z, z + 0.06, shade); }
  for (const s of SIDES) F.box("opPlain", c + s * (hw + frame / 2) - frame / 2, c + s * (hw + frame / 2) + frame / 2, y0, spring, z, z + depth, trim); F.band("opPlain", c, spring, hw, hw + frame, z, z + depth, trim, 0, PI, 16);
}
let count = 0;
function great(F, x, y, z, h = 2.9, t = statue) { // one of the great men: robed, each with another gesture
  const k = count++ % 5, f = figure(F, "opPlain", x, y, z, h / 1.8, (k - 2) * 0.16, t);
  f.robed([[[-0.26, 1.02, 0.2], [0.1, 1.18, 0.24]], [[-0.34, 0.8, 0.1], [0.2, 1.24, 0.22]], [[-0.1, 1.2, 0.26], [0.3, 0.86, 0.14]], [[-0.16, 1.08, 0.24], [0.36, 1.3, 0.2]], [[-0.3, 0.82, 0.12], [0.14, 1.0, 0.26]]][k]);
}
function trophy(F, x, y, z, s = 1) { // seated children and shields along the balustrade
  F.box("opPlain", x - 0.62 * s, x + 0.62 * s, y - 1.25, y, z - 0.35, z + 0.35, trim); F.ball("opPlain", x, y + 0.75 * s, z, 0.42 * s, 0.62 * s, 0.24 * s, carved, 8, 5);
  for (const d of SIDES) { F.tube("opPlain", [[x + d * 0.35 * s, y, z, 0.24 * s], [x + d * 0.5 * s, y + 0.62 * s, z + 0.05, 0.19 * s], [x + d * 0.42 * s, y + 0.95 * s, z + 0.05, 0.1 * s]], statue, 6); F.ball("opPlain", x + d * 0.42 * s, y + 1.2 * s, z + 0.06, 0.15 * s, 0.17 * s, 0.15 * s, statue, 6, 5); }
}
export function chimney(F, x, z, y0, y1, w = 1.5, d = 2.2) {
  F.box("opStone", x - w / 2, x + w / 2, y0, y1 - 1, z - d / 2, z + d / 2, wall, true); F.box("opPlain", x - w / 2 - 0.18, x + w / 2 + 0.18, y1 - 1.25, y1 - 0.95, z - d / 2 - 0.18, z + d / 2 + 0.18, trim, true);
  F.box("opPlain", x - w / 2, x + w / 2, y1 - 0.95, y1 - 0.35, z - d / 2, z + d / 2, trim, true); F.sheet("opPlain", [-1, 1].map((s) => Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * PI; return { p: [x + (w / 2 + 0.15) * Math.cos(a), y1 - 0.35 + 0.4 * Math.sin(a), z + (s * d) / 2], n: [Math.cos(a), Math.sin(a), 0] }; })), trim);
}
// A roof drawn as a cross-section [[z, y], ...] pulled from x0 to x1, with closed ends.
export function roof(F, x0, x1, prof, t = slate, key = "opPlain") {
  for (let i = 0; i + 1 < prof.length; i++) { const [a, ya] = prof[i], [b, yb] = prof[i + 1], l = Math.hypot(b - a, yb - ya) || 1; F.quad(key, [x0, ya, a], [x1, ya, a], [x1, yb, b], [x0, yb, b], [0, (a - b) / l, (yb - ya) / l], t, [0, (x1 - x0) / 4, 0, l / 4]); }
  const zm = (prof[0][0] + prof[prof.length - 1][0]) / 2, ym = prof[0][1]; for (const [x, s] of [[x0, -1], [x1, 1]]) for (let i = 0; i + 1 < prof.length; i++) F.quad(key, [x, ym, zm], [x, prof[i][1], prof[i][0]], [x, prof[i + 1][1], prof[i + 1][0]], [x, ym, zm], [s, 0, 0], t);
}
// A four-sided roof through levels [half width, half depth, y] about (x, z).
function hip(F, x, z, levels, t, rib = null) {
  const at = ([a, b, y], [i, j]) => [x + i * a, y, z + j * b], C = [[-1, 1], [1, 1], [1, -1], [-1, -1]];
  for (let k = 0; k + 1 < levels.length; k++) { const p = levels[k], q = levels[k + 1];
    C.forEach((c, i) => { const d = C[(i + 1) % 4], nx = (c[0] + d[0]) / 2, nz = (c[1] + d[1]) / 2, run = nx ? p[0] - q[0] : p[1] - q[1], up = q[2] - p[2], l = Math.hypot(run, up) || 1;
      F.quad("opPlain", at(p, c), at(p, d), at(q, d), at(q, c), [(nx * up) / l, run / l, (nz * up) / l], t, [0, 1, 0, 1]);
      if (rib) F.tube("opPlain", [[...at(p, c), 0.3], [...at(q, c), 0.3]], rib, 5, 0, false); }); }
  const e = levels[levels.length - 1]; F.quad("opPlain", at(e, C[0]), at(e, C[1]), at(e, C[2]), at(e, C[3]), [0, 1, 0], t);
}

// ---------- the wings ----------
// First floor, attic, cornice and balustrade above the terrace, in the plane z. xs: window centres, piers: columns below.
function upperFloors(F, x0, x1, xs, piers, z) {
  F.quad("opPlain", [x0, TER, z - 0.5], [x1, TER, z - 0.5], [x1, CORN + 0.4, z - 0.5], [x0, CORN + 0.4, z - 0.5], [0, 0, 1], deep); // keeps daylight out of the joints
  F.wall("opStone", x0, x1, TER - 0.1, CORN, z, xs.flatMap((c) => [[c - 0.95, c + 0.95, 12.2, 16.4], [c - 0.7, c + 0.7, 19.9, 22]]), wall, 0.42);
  for (const c of xs) { surround(F, c, z, 0.95, 12.2, 16.4); gable(F, c, z, 1.95, 17.15, 18.2); surround(F, c, z, 0.7, 19.9, 22, 0.2); F.band("opPlain", c, 21.6, 0.95, 1.18, z, z + 0.16, trim, PI * 0.25, PI * 0.75, 6); F.ball("opPlain", c, 22.62, z + 0.1, 0.2, 0.2, 0.16, carved, 6, 4); }
  F.box("opPlain", x0, x1, 17.0, 17.15, z, z + 0.08, trim); F.box("opPlain", x0, x1, ATTIC, 19.25, z, z + 0.12, trim); F.box("opPlain", x0, x1, 19.45, 19.7, z, z + 0.22, trim);
  mainCornice(F, x0, x1, z); F.box("opStone", x0, x1, TOP, 24.3, z - 0.5, z + 0.25, wall);
  const posts = [x0, ...piers.filter((p) => p > x0 + 1 && p < x1 - 1).sort((a, b) => a - b), x1]; for (let i = 0; i + 1 < posts.length; i++) balustrade(F, posts[i] + 0.5, posts[i + 1] - 0.5, 24.3, z, trim, 0.95, false);
  for (const p of posts.slice(1, -1)) trophy(F, p, 25.45, z);
}
function wingRoof(F, x0, x1, z, depth = 16.4, ridge = 29.2) {
  roof(F, x0, x1, [[z - 0.6, 24], [z - 2.2, 26.6], [z - 7.5, ridge], [z - depth + 6, ridge], [z - depth + 0.4, 26], [z - depth, 24]], slate);
  for (let i = 0; i < Math.round((x1 - x0) / 11.5); i++) chimney(F, x0 + 6 + i * 11.5, z - 4.6, 25.5, 31.2);
}
// Open gallery with a terrace above. arches and piers are centres along x.
function arcadeWing(F, x0, x1, arches, piers, back = -4.8) {
  arches = [...arches].sort((a, b) => a - b); // the wall is built from left to right
  F.arcade("opStone", x0, x1, CAP, 0, arches.map((c) => ({ c, w: 3.55, s: 6.7 })), wall, 0.9, FOOT, 14);
  F.quad("opPlain", [x0, FOOT, 0], [x1, FOOT, 0], [x1, FOOT, back], [x0, FOOT, back], [0, 1, 0], shade); F.quad("opPlain", [x0, 9.1, 0], [x1, 9.1, 0], [x1, 9.1, back], [x0, 9.1, back], [0, -1, 0], shade);
  F.wall("opStone", x0, x1, FOOT, 9.1, back, arches.map((c) => [c - 1.05, c + 1.05, 2.2, 7.6]), [0.3, 0.27, 0.22], 0.35); // the gallery is in deep shade
  for (const c of arches) balustrade(F, c - 1.77, c + 1.77, FOOT, -0.4, trim, 1, false);
  F.box("opPlain", x0, x1, 0, 0.5, 0, 0.28, trim);
  for (const p of piers) { F.box("opStone", p - 0.8, p + 0.8, -0.5, BASE - 0.15, 0, 1.0, wall); F.box("opPlain", p - 0.88, p + 0.88, BASE - 0.15, BASE, 0, 1.08, trim); column(F, p, 0.42, BASE, CAP, 0.48); }
  entablature(F, x0, x1, 0.12, CAP, TER, 0.9); for (const p of piers) { entablature(F, p - 0.62, p + 0.62, 0.95, CAP, TER, 0.8, false); F.ball("opPlain", p, 10.6, 0.98, 0.34, 0.3, 0.12, carved, 6, 4); F.box("opPlain", p - 0.5, p + 0.5, TER, 12.2, -0.1, 0.95, trim); great(F, p, 12.2, 0.42); }
  F.quad("opPlain", [x0, TER, 0.5], [x1, TER, 0.5], [x1, TER, back], [x0, TER, back], [0, 1, 0], lead);
  upperFloors(F, x0, x1, arches, piers, back); wingRoof(F, x0, x1, back);
}
// Same order without the gallery: windows stand inside the arches, the upper floors rise straight above.
function closedWing(F, x0, x1, arches, piers, { statues = true, open = [], depth = 16, roofed = true } = {}) {
  const ops = [...arches.map((c) => ({ c, w: 3, s: 6.7 })), ...open.map((c) => ({ c, w: 4.5, s: 6.4 }))].sort((a, b) => a.c - b.c); F.arcade("opStone", x0, x1, CAP, 0, ops, wall, 0.7, FOOT - (open.length ? 1.2 : 0), 14);
  for (const c of arches) { F.box("opStone", c - 1.5, c + 1.5, FOOT, 2.6, -0.9, -0.55, wall); F.quad("opStone", [c - 1.5, 2.6, -0.65], [c + 1.5, 2.6, -0.65], [c + 1.5, 8.4, -0.65], [c - 1.5, 8.4, -0.65], [0, 0, 1], wall); archWindow(F, c, -0.63, 1.0, 2.7, 6.4, 0.12, 0.22); }
  F.box("opPlain", x0, x1, 0, 0.5, 0, 0.25, trim);
  for (const p of piers) { F.box("opStone", p - 0.75, p + 0.75, -0.5, BASE - 0.15, 0, 0.85, wall); F.box("opPlain", p - 0.82, p + 0.82, BASE - 0.15, BASE, 0, 0.92, trim); column(F, p, 0.35, BASE, CAP, 0.46); }
  entablature(F, x0, x1, 0.12, CAP, TER, 0.9); for (const p of piers) { entablature(F, p - 0.6, p + 0.6, 0.85, CAP, TER, 0.7, false); if (statues) { F.box("opPlain", p - 0.45, p + 0.45, TER, 12.2, 0, 0.95, trim); great(F, p, 12.2, 0.48); } }
  const all = [...arches, ...open]; upperFloors(F, x0, x1, all, piers, -0.25); if (roofed) wingRoof(F, x0, x1, -0.25, depth);
}

// ---------- the pavilions ----------
const quoins = (F, x0, x1, y0, y1, z) => { for (let y = y0; y < y1 - 0.2; y += 0.56) F.box("opPlain", x0, x1, y, Math.min(y1, y + 0.47), z, z + 0.14, carved); };
function twoStoreys(F, c, half, pairs, sides, name, central = 1.95) { // the lower floors shared by all pavilions; pairs: { x, z, one, pink }
  for (const s of SIDES) F.quad("opStone", [c + s * half, -1, 0], [c + s * half, -1, -7], [c + s * half, TOP, -7], [c + s * half, TOP, 0], [s, 0, 0], wall, [0, 1.6, -0.2, 5.5]); // flanks
  const ops = [{ c, w: central * 2, s: 6.7 }], inner = Math.min(...pairs.map((p) => Math.abs(p.x)));
  F.arcade("opStone", c - inner, c + inner, CAP, 0, ops, wall, 1.1, 0.9, 18); F.quad("opPlain", [c - central, 0.9, -1.1], [c + central, 0.9, -1.1], [c + central, 6.7, -1.1], [c - central, 6.7, -1.1], [0, 0, 1], deep); archWindow(F, c, -1.05, central - 0.1, 5.2, 6.7, 0.1, 0.1);
  for (const s of SIDES) { const a = c + s * inner, b = c + s * half, xs = sides.map((d) => c + s * d); F.wall("opStone", Math.min(a, b), Math.max(a, b), -1, CAP, 0, xs.map((x) => [x - 0.95, x + 0.95, 1.4, 5.1]), wall, 0.5);
    for (const x of xs) { surround(F, x, 0, 0.95, 1.4, 5.1); F.box("opPlain", x - 1.4, x + 1.4, 5.95, 6.2, 0, 0.25, trim); F.band("opPlain", x, 8, 0.72, 1.05, 0, 0.2, trim, 0, 2 * PI, 24); F.disc("opPlain", x, 8, 0.03, 0.74, deep); for (let i = 0; i < 3; i++) F.box("opPlain", x - 1.5, x + 1.5, i * 0.45, i * 0.45 + 0.47, 0, 1.9 - i * 0.5, trim); } }
  for (let i = 0; i < 3; i++) F.box("opPlain", c - 2.7, c + 2.7, i * 0.3, i * 0.3 + 0.32, 0, 2.6 - i * 0.6, trim);
  entablature(F, c - half, c + half, 0.15, CAP, TER, 0.9); if (name) F.sign(name, c - 1.7, c + 1.7, 10.15, 10.95, 0.62), F.box("opPlain", c - 1.8, c + 1.8, 10.05, 11.05, 0.1, 0.58, trim);
  // first floor
  const w2 = central * 0.86; F.wall("opStone", c - inner, c + inner, TER - 0.1, 18.5, 0, [], wall); // plain field, then the great window on it
  archWindow(F, c, 0.04, w2, 12.1, 16.1, 0.3, 0.42);
  for (const s of SIDES) { const a = c + s * inner, b = c + s * half, xs = sides.map((d) => c + s * d); F.wall("opStone", Math.min(a, b), Math.max(a, b), TER, CORN, 0, xs.flatMap((x) => [[x - 0.88, x + 0.88, 12.1, 16.7], [x - 0.68, x + 0.68, 20.2, 22.2]]), wall, 0.42); for (const x of xs) { surround(F, x, 0, 0.88, 12.1, 16.7); gable(F, x, 0, 1.75, 17.3, 18.4); surround(F, x, 0, 0.68, 20.2, 22.2, 0.18); } }
  F.wall("opStone", c - inner, c + inner, 18.4, CORN, 0.02, [[c - 0.68, c + 0.68, 20.2, 22.2]], wall, 0.42); surround(F, c, 0.02, 0.68, 20.2, 22.2, 0.18);
  F.box("opPlain", c - half, c + half, 18.5, 18.95, 0, 0.12, trim); F.box("opPlain", c - half, c + half, 19.6, 19.95, 0, 0.25, trim);
  for (const s of SIDES) { const a = c + s * half, b = c + s * (half - 1.7); quoins(F, Math.min(a, b), Math.max(a, b), 0.6, 9.3, 0); quoins(F, Math.min(a, b), Math.max(a, b), 12.1, 18.4, 0); quoins(F, Math.min(a, b), Math.max(a, b), 20, 22.5, 0); }
  for (const p of pairs) { const x = c + p.x, z = p.z, hw = p.one ? 0.62 : 1.24, cols = p.one ? [0] : [-0.62, 0.62];
    F.box("opStone", x - hw - 0.1, x + hw + 0.1, -0.5, BASE - 0.15, 0, z + 0.72, wall); F.box("opPlain", x - hw - 0.18, x + hw + 0.18, BASE - 0.15, BASE, 0, z + 0.8, trim);
    for (const d of cols) { column(F, x + d, z, BASE, CAP, 0.47, p.pink ? pinkM : trim); column(F, x + d, z - 0.05, 12.8, 18.5, 0.42); F.box("opPlain", x + d - 0.4, x + d + 0.4, BASE, 18.5, 0, 0.16, trim); }
    entablature(F, x - hw, x + hw, z + 0.5, CAP, TER, z + 0.5, !p.one); F.box("opPlain", x - hw - 0.05, x + hw + 0.05, TER, 12.8, 0, z + 0.55, trim); entablature(F, x - hw, x + hw, z + 0.42, 18.5, 20.2, z + 0.4, !p.one);
    for (const d of cols) F.tube("opPlain", [[x + d, 20.3, z * 0.75, 0.4], [x + d, 21.3, z * 0.4, 0.3], [x + d, 22.4, 0.25, 0.36]], carved, 7); }
  mainCornice(F, c - half, c + half, 0.1, 1.2);
}
function dormer(F, c, z = -0.5) { // the great stone dormer of a corner pavilion
  F.box("opStone", c - 4.1, c + 4.1, 24, 25.4, z - 4, z + 0.3, wall); balustrade(F, c - 3.3, c - 0.2, 24.4, z + 0.5, trim, 0.95, false); balustrade(F, c + 0.2, c + 3.3, 24.4, z + 0.5, trim, 0.95, false);
  F.box("opStone", c - 3.9, c + 3.9, 25.4, 31, z - 5.5, z, wall); archWindow(F, c, z + 0.03, 1.15, 25.5, 29.2, 0.3, 0.4);
  for (const s of SIDES) { F.box("opPlain", c + s * 2.95 - 0.7, c + s * 2.95 + 0.7, 24, 26.1, z, z + 1, trim); figure(F, "opPlain", c + s * 2.95, 26.1, z + 0.5, 2.45, 0, statue).robed([[-0.24, 1.0, 0.2], [0.2, 1.25, 0.2]]); F.box("opPlain", c + s * 2.95 - 0.75, c + s * 2.95 + 0.75, 30.5, 31, z, z + 1, trim);
    F.tube("opPlain", [[c + s * 4.1, 30, z - 0.3, 0.25], [c + s * 4.5, 27.4, z - 0.2, 0.4], [c + s * 5.6, 25.6, z - 0.1, 0.55], [c + s * 6.9, 25.0, z, 0.35]], carved, 7); for (const [x, y, r] of [[5.6, 25.1, 0.8], [6.7, 24.9, 0.5]]) F.ball("opPlain", c + s * x, y, z + 0.1, r, r, 0.35, carved, 8, 5); }
  F.box("opPlain", c - 4.2, c + 4.2, 31, 31.45, z - 5, z + 0.7, trim); F.box("opPlain", c - 4.45, c + 4.45, 31.45, 31.9, z - 5, z + 1.1, trim);
  F.sheet("opPlain", [z - 4.5, z + 0.4].map((q) => Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * PI; return { p: [c + 4.1 * Math.cos(a), 31.9 + 2.3 * Math.sin(a), q], n: [Math.cos(a), Math.sin(a), 0] }; })), lead); F.band("opPlain", c, 31.9, 0.01, 2.2, z, z + 0.4, trim, 0, PI, 14);
  F.ball("opPlain", c, 34.1, z + 0.6, 1.0, 1.5, 0.5, carved, 10, 7); F.ball("opPlain", c, 35.7, z + 0.6, 0.65, 0.6, 0.45, statue, 8, 6); // coat of arms between seated figures
  for (const s of SIDES) { figure(F, "opPlain", c + s * 1.9, 32.3, z + 0.7, 2.1, 0, statue).seated(s, [[-0.3, 0.9, 0.2], [0.3, 0.9, 0.2]], -0.2); trophy(F, c + s * 3.7, 32.5, z + 0.5, 0.75); }
}
function cornerPavilion(F, c, name, big = true) { twoStoreys(F, c, 10.3, SIDES.map((s) => ({ x: s * 3.65, z: 1.0 })), [6.45], name);
  if (big) dormer(F, c); for (const s of SIDES) { F.box("opStone", c + s * 9.1 - 1.0, c + s * 9.1 + 1.0, 24, 25.7, -1.9, 0.2, wall); figure(F, "opPlain", c + s * 9.1, 25.8, -0.8, 1.9, 0, statue).seated(s, [[-0.3, 0.6, 0.3], [0.35, 0.7, 0.25]]); } }
function steepRoof(at, u, v, top) { // of a corner pavilion, with its crest
  const F = at(u, v, 0, 1); F.box("opStone", -9.4, 9.4, 23.9, 25.2, -9.4, 9.4, wall, true); hip(F, 0, 0, [[8.5, 8.5, 25.2], [5.3, 5.3, top - 1.7]], slate, lead); hip(F, 0, 0, [[5.6, 5.6, top - 1.7], [5.3, 5.3, top - 1.2], [5.5, 5.5, top - 0.2], [5.1, 5.1, top]], lead);
  for (const [a, b] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) for (const [d, y] of [[-3.4, 28], [3.2, 28.5], [0, 34.6]]) { const k = 8.5 - ((y - 25.2) / (top - 26.9)) * 3.2 + 0.1; F.ball("opPlain", a ? a * k : d, y, a ? d : b * k, 0.45, 0.5, 0.45, lead, 8, 5); }
}
// Richelieu, Denon and Sully: a third storey of caryatids under a pediment, and a square dome.
function greatPavilion(F, c, half, pairs, sides, name, { tall = half, top = 47.2, deepW = 21.5, central = 2.1 } = {}) {
  twoStoreys(F, c, half, pairs, sides, name, central);
  const z = -0.4, cary = pairs.filter((p) => Math.abs(p.x) < tall && !p.pink).map((p) => ({ x: Math.sign(p.x) * Math.min(Math.abs(p.x), tall - 1.35), one: p.one })); if (cary.length === 2) cary.push({ x: -3.1 }, { x: 3.1 });
  const xs = [...new Set(cary.map((q) => q.x))].sort((a, b) => a - b), gaps = xs.slice(1).map((x, i) => (x + xs[i]) / 2);
  F.box("opStone", c - tall, c + tall, TOP, 24.4, z - 1, z + 0.6, wall); F.wall("opStone", c - tall, c + tall, 24.4, 32, z, [], wall);
  for (const g of gaps) { archWindow(F, c + g, z + 0.03, 1.05, 25.9, 30.0, 0.25, 0.35); balustrade(F, c + g - 1.5, c + g + 1.5, 24.4, z + 0.45, trim, 0.95, false); }
  for (const x of xs) { F.box("opPlain", c + x - 1.3, c + x + 1.3, 24.4, 26, z, z + 1.3, trim); for (const d of [-0.58, 0.58]) figure(F, "opPlain", c + x + d, 26, z + 0.75, 2.6, d * 0.4, statue).robed([[-0.22, 1.05, 0.2], [0.2, 1.2, 0.22]]); entablature(F, c + x - 1.25, c + x + 1.25, z + 1.2, 30.8, 32.6, 1.2); }
  entablature(F, c - tall, c + tall, z + 0.3, 30.8, 32.6, 1); // pediment
  const apex = 32.6 + tall * 0.42; for (const s of SIDES) F.beam("opPlain", c + s * (tall + 0.4), 32.6, c, apex, 0.6, z - 1.5, z + 1.5, trim); F.quad("opPlain", [c - tall, 32.6, z + 0.3], [c + tall, 32.6, z + 0.3], [c, apex, z + 0.3], [c, apex, z + 0.3], [0, 0, 1], shade);
  figure(F, "opPlain", c, 32.8, z + 0.7, 2.0, 0, statue).robed([[-0.42, 1.3, 0.1], [0.42, 1.3, 0.1]]); for (const s of SIDES) { figure(F, "opPlain", c + s * 1.9, 32.8, z + 0.7, 1.55, s * -0.3, statue).robed([[-0.3, 1.1, 0.2], [0.3, 1.0, 0.2]]); figure(F, "opPlain", c + s * 3.6, 32.8, z + 0.7, 1.75, 0, statue).seated(s, [[-0.2, 0.7, 0.3], [0.3, 0.5, 0.3]]); F.tube("opPlain", [[c + s * 5, 33.1, z + 0.6, 0.35], [c + s * tall * 0.78, 32.9, z + 0.6, 0.15]], carved, 6); }
  for (let k = -9; k <= 9; k++) { const x = (k / 10) * tall, h = (1 - Math.abs(k) / 10) * tall * 0.42; if (h > 0.5) F.ball("opPlain", c + x, 32.7 + h * (0.35 + 0.3 * (k & 1)), z + 0.4, 0.55, h * 0.3, 0.22, carved, 7, 5); } // relief behind the figures
  for (const s of SIDES) roof(F, Math.min(c, c + s * tall), Math.max(c, c + s * tall), [[z, 32.6], [z, 32.7]], lead);
  const zc = z - deepW / 2; F.box("opStone", c - tall, c + tall, 23.9, 33.8, z - deepW, z - 0.05, wall, true); F.box("opPlain", c - tall - 0.35, c + tall + 0.35, 32.4, 32.9, z - deepW - 0.35, z, trim, true);
  for (const s of SIDES) { const S = F.turn(c + s * tall, zc, s); for (const x of [-6.2, 0, 6.2]) { archWindow(S, x, 0.04, 1.05, 25.9, 30.0, 0.22, 0.34); for (const d of [-2.4, 2.4]) S.box("opPlain", x + d - 0.3, x + d + 0.3, 24.6, 31.6, 0, 0.18, trim); } chimney(F, c + s * (tall - 0.6), zc, 33.5, top + 1.2, 2.1, 3.2); }
  const w0 = tall - 0.9, d0 = deepW / 2 - 0.9, w1 = tall * 0.45, d1 = deepW * 0.21, lv = Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * PI * 0.5; return [w1 + (w0 - w1) * Math.cos(a), d1 + (d0 - d1) * Math.cos(a), 33.8 + (top - 35.6) * Math.sin(a)]; }); hip(F, c, zc, lv, slate, lead);
  hip(F, c, zc, [[w1 + 0.3, d1 + 0.3, top - 1.9], [w1, d1, top - 1.4], [w1 + 0.2, d1 + 0.2, top - 0.3], [w1 - 0.2, d1 - 0.2, top]], lead); const q = [[-1, 1], [1, 1], [1, -1], [-1, -1]]; // pierced crest: scrolls and shells all round, taller at the corners
  q.forEach(([a, b], i) => { const [a2, b2] = q[(i + 1) % 4]; for (let k = 0; k < 6; k++) { const t = k / 6, big = k === 0 ? 1.6 : k === 3 ? 1.35 : 0.95, x = c + (a + (a2 - a) * t) * w1, zz = zc + (b + (b2 - b) * t) * d1; F.ball("opPlain", x, top + 0.45 * big, zz, 0.95, 0.72 * big, 0.8, lead, 8, 5); F.ball("opPlain", x, top + 1.2 * big, zz, 0.5, 0.42 * big, 0.45, lead, 6, 4); } F.tube("opPlain", [[c + a * w1, top + 1.0, zc + b * d1, 0.13], [c + a2 * w1, top + 1.0, zc + b2 * d1, 0.13]], lead, 5, 0, false); });
}

// ---------- the Rohan wing, by Percier and Fontaine ----------
function rohanWing(F, X) { // X turns metres along the mapped wall into this frame
  const win = [120.6, 128.2, 135.9, 143.6, 151.2, 158.75, 169.45, 180.15, 188.2, 196.3, 204.45, 212.6, 220.6, 228.6].map(X), x0 = X(118.6), x1 = X(232.9), drive = win.slice(-3), wide = [5, 6].map((i) => (win[i] + win[i + 1]) / 2), H = 20.8;
  F.arcade("opStone", x0, x1, 11, 0, win.map((c) => drive.includes(c) ? { c, w: 4.6, s: 7.3 } : { c, w: 2.7, s: 8.1 }), wall, 0.8, -0.3, 14);
  for (const c of win) if (!drive.includes(c)) { F.box("opStone", c - 1.35, c + 1.35, -0.3, 2.6, -0.8, -0.3, wall); archWindow(F, c, -0.5, 1.3, 2.6, 8.1, 0.1, 0.08); }
  F.box("opStone", x0, x1, 0, 2.5, 0, 0.25, wall); for (const c of drive) F.box("opStone", c - 2.3, c + 2.3, 0, 0.01, 0, 0.26, wall);
  F.wall("opStone", x0, x1, 11, H - 1.8, 0, win.map((c) => [c - 0.95, c + 0.95, 13.7, H - 1.8]), wall, 0.45); for (const c of win) surround(F, c, 0, 0.95, 13.7, H - 1.9, 0.26, 0.12);
  F.box("opPlain", x0, x1, 11, 11.7, 0, 0.35, trim); F.box("opPlain", x0, x1, 12.5, 13.1, 0, 0.3, trim);
  const pil = []; for (let i = 0; i + 1 < win.length; i++) { const m = (win[i] + win[i + 1]) / 2, g = wide.find((w) => Math.abs(w - m) < 0.1); pil.push(...(g ? [m - 2.35, m + 2.35] : [m])); if (g) for (const [y, h] of [[3.2, 5.2], [13.7, 3.6]]) { F.band("opPlain", m, y + h - 0.6, 0.6, 0.85, 0, 0.2, trim); F.box("opPlain", m - 0.6, m + 0.6, y, y + h - 0.6, 0, 0.04, deep); F.disc("opPlain", m, y + h - 0.6, 0.04, 0.6, deep); F.box("opPlain", m - 1, m + 1, y - 0.3, y, 0, 0.35, trim); gable(F, m, 0, 1.2, y + h + 0.35, y + h + 1.1, 0.35); } }
  for (const m of pil) for (const d of [-0.78, 0.78]) { const x = m + d; F.box("opPlain", x - 0.52, x + 0.52, 2.5, 3.1, 0.2, 0.6, trim); F.box("opStone", x - 0.44, x + 0.44, 3.1, 16.4, 0, 0.45, wall); F.box("opPlain", x - 0.5, x + 0.5, 16.4, 17.9, 0, 0.5, trim); for (const [q, y] of [[-0.3, 16.8], [0, 16.8], [0.3, 16.8], [-0.4, 17.5], [0.4, 17.5]]) F.ball("opPlain", x + q, y, 0.55, 0.17, 0.3, 0.18, carved, 6, 4); }
  F.box("opPlain", x0, x1, 18, 18.6, -0.4, 0.55, trim); F.box("opPlain", x0, x1, 18.6, 19.9, -0.4, 0.45, trim); F.box("opPlain", x0, x1, 19.9, 20.2, -0.4, 0.8, trim); F.box("opPlain", x0, x1, 20.2, H, -0.4, 1.15, trim); dentils(F, x0, x1, 19.95, 20.2, 0.6, 1.0, 0.62, 0.28, carved);
  [2, 4, 6, 8, 10, 12].forEach((k, i) => { const c = win[k], hw = k === 6 ? 7.4 : 6.3, y = H, h = 3.1; // triangle, curve, triangle...
    if (i % 2 === 0) { for (const s of SIDES) F.beam("opPlain", c + s * hw, y, c, y + h - 0.45, 0.45, -1.4, 1.15, trim); F.quad("opPlain", [c - hw, y, 0.5], [c + hw, y, 0.5], [c, y + h - 0.4, 0.5], [c, y + h - 0.4, 0.5], [0, 0, 1], shade); }
    else { const R = (hw * hw + h * h) / (2 * h), cy = y + h - R, a = Math.asin(hw / R); F.band("opPlain", c, cy, R - 0.5, R, -1.4, 1.15, trim, PI / 2 - a, PI / 2 + a, 18); const n = 14, at = (j) => { const q = PI / 2 + a - (2 * a * j) / n; return [c + (R - 0.4) * Math.cos(q), Math.max(y, cy + (R - 0.4) * Math.sin(q)), 0.5]; }; for (let j = 0; j < n; j++) F.quad("opPlain", [at(j)[0], y, 0.5], [at(j + 1)[0], y, 0.5], at(j + 1), at(j), [0, 0, 1], shade); }
    F.ball("opPlain", c, y + 1.25, 0.65, 0.75, 0.95, 0.3, carved, 8, 6); for (const s of SIDES) F.tube("opPlain", [[c + s * 0.8, y + 0.9, 0.65, 0.35], [c + s * 2, y + 0.75, 0.65, 0.3], [c + s * 3.6, y + 0.35, 0.6, 0.15]], carved, 6); });
  roof(F, x0, x1, [[-0.6, 20.6], [-2.6, 24.4], [-8.2, 28.8], [-12, 28.8]], slate); // the slope towards the street is in src/rivoli-louvre.js
  roof(F, X(12), x0 + 0.5, [[8.6, 20.2], [8.6, 23.4], [6, 27.6], [-3.6, 31.3], [-5.2, 31.2]], slate); // the wider range beside it, profile from the laser survey
  for (const m of pil) chimney(F, m, -4.6, 24, 30.4, 1.6, 2.4);
  for (const c of drive) tunnel(F, c, 4.6, 7.3, -0.8, -19.9);
  { const c = drive[0]; for (let i = -9; i <= 9; i++) F.box("lvMetal", c + i * 0.25 - 0.025, c + i * 0.25 + 0.025, -0.3, 7.3 + Math.sqrt(5.3 - (i * 0.25) ** 2), -0.5, -0.45, steel); for (const y of [0.3, 3.2, 7.3]) F.box("lvMetal", c - 2.3, c + 2.3, y, y + 0.1, -0.52, -0.42, steel); } // no lane here on the map: a closed gate
}
function tunnel(F, c, w, spring, z0, z1) { // a vault over the driving lane; it ends against the archways on Rue de Rivoli (src/rivoli-louvre.js)
  const r = w / 2, n = 12; for (const s of SIDES) F.quad("opStone", [c + s * r, -0.3, z0], [c + s * r, -0.3, z1], [c + s * r, spring, z1], [c + s * r, spring, z0], [-s, 0, 0], [0.24, 0.238, 0.23], [0, 5, 0, 1.8]);
  for (let i = 0; i < n; i++) { const a = (i / n) * PI, b = ((i + 1) / n) * PI, p = (q, z) => [c + r * Math.cos(q), spring + r * Math.sin(q), z]; F.quad("opStone", p(a, z0), p(b, z0), p(b, z1), p(a, z1), [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0], [0.32, 0.29, 0.24], [i / 6, (i + 1) / 6, 0, 5]); }
}
function rohanPavilion(F) { // clock storey, square roof and open lantern above the middle passage
  const h = 4.95; F.arcade("opStone", -h, h, CAP, 0, [{ c: 0, w: 4.6, s: 6.4 }], wall, 1, -0.3, 16); tunnel(F, 0, 4.6, 6.4, -1, -22.8);
  quoins(F, -h, -h + 1.5, 0.6, 9.3, 0); quoins(F, h - 1.5, h, 0.6, 9.3, 0); entablature(F, -h, h, 0.15, CAP, TER, 0.9);
  F.wall("opStone", -h, h, TER, 21.6, 0, [[-1.15, 1.15, 12.4, 17.8]], wall, 0.4); surround(F, 0, 0, 1.15, 12.4, 17.8, 0.3); for (const s of SIDES) for (const d of [2.4, 4.1]) { F.box("opPlain", s * d - 0.42, s * d + 0.42, 12.2, 18.3, 0, 0.35, trim); F.box("opPlain", s * d - 0.5, s * d + 0.5, 17.6, 18.3, 0, 0.5, carved); }
  F.box("opPlain", -h, h, 18.3, 19.2, 0, 0.4, trim); gable(F, 0, 0.3, 3.4, 19.2, 20.8, 0.6); F.box("opPlain", -h - 0.2, h + 0.2, 21.2, 21.7, -1, 0.7, trim);
  F.box("opStone", -h + 0.3, h - 0.3, 21.7, 26.6, -9.4, -0.1, wall, true); F.band("opPlain", 0, 23.6, 0.8, 1.2, -0.1, 0.25, trim, 0, 2 * PI, 24); F.disc("opPlain", 0, 23.6, -0.06, 0.82, deep); for (const s of SIDES) { F.box("opPlain", s * 3.9 - 0.45, s * 3.9 + 0.45, 21.7, 26.4, -0.1, 0.3, trim); F.box("opPlain", s * 2.7 - 0.35, s * 2.7 + 0.35, 21.7, 26.4, -0.1, 0.3, trim); trophy(F, s * 1.7, 24.6, 0.25, 0.7); }
  F.band("opPlain", 0, 23.9, 4.6, 5.2, -1.5, 0.75, trim, PI * 0.19, PI * 0.81, 16); F.ball("opPlain", 0, 26.9, 0.2, 1.4, 0.9, 0.35, carved, 10, 6); F.box("opPlain", -h, h, 26.2, 26.7, -9.8, 0.3, trim, true);
  hip(F, 0, -4.8, [[4.6, 4.6, 26.7], [3, 3, 32]], slate, lead); hip(F, 0, -4.8, [[3.3, 3.3, 32], [3.1, 3.1, 32.7]], lead); for (const s of SIDES) chimney(F, s * 5, -4.8, 25, 33.2, 1.2, 2.2);
  F.lathe("opPlain", 0, -4.8, [[1.5, 32.7], [1.2, 33.4], [1.7, 34.2], [1.7, 34.5]], lead, 8, { hard: true }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * 2 * PI; F.tube("opPlain", [[1.1 * Math.cos(a), 34.5, -4.8 + 1.1 * Math.sin(a), 0.14], [1.1 * Math.cos(a), 38, -4.8 + 1.1 * Math.sin(a), 0.14]], lead, 5); }
  F.lathe("opPlain", 0, -4.8, [[1.6, 38], [1.6, 38.4], [1.25, 38.6], [1.1, 39.4], [0.5, 40.2], [0.12, 40.6], [0.05, 42.4]], lead, 10);
}

// ---------- glass pyramids ----------
function glassPyramid(at, u, v, half, H, n, turn, door, W) {
  const c = Math.cos(turn), s = Math.sin(turn), F = at(u, v, s, c, terrain(...xz(u, v)) + 0.1), dark = steel; // F faces along the turned side
  const rot = (k, [x, y, z]) => [[x, y, z], [z, y, -x], [-x, y, -z], [-z, y, x]][k], l = Math.hypot(half, H), nrm = [0, half / l, H / l], y0 = 0.45;
  for (let k = 0; k < 4; k++) { const west = door && k === 3, R = (p) => rot(k, p), P = (a, t, off = 0) => R([a * half * 2 * (1 - t) + 0, y0 + t * (H - y0) + nrm[1] * off, half * (1 - t) + nrm[2] * off]); // a -0.5..0.5 along the base, t 0..1 up
    const pt = (i, j) => { const t = j / n; return [1 - t < 1e-6 ? 0 : (i / n - 0.5) / (1 - t), t]; }; // lattice: i steps along the base, j up; both slants run parallel to the edges
    const open = (i, j) => west && j < 2.6 && Math.abs(i - n / 2) < 2.7;
    const bar = (i0, j0, i1, j1, w, d, off, col) => { if (open((i0 + i1) / 2, (j0 + j1) / 2)) return; const p = P(...pt(i0, j0), off), q = P(...pt(i1, j1), off), e = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], m = Math.hypot(...e), N = R(nrm), S = [(e[1] * N[2] - e[2] * N[1]) / m * w / 2, (e[2] * N[0] - e[0] * N[2]) / m * w / 2, (e[0] * N[1] - e[1] * N[0]) / m * w / 2], add = (a, g, h) => [a[0] + S[0] * g + N[0] * h, a[1] + S[1] * g + N[1] * h, a[2] + S[2] * g + N[2] * h];
      F.quad("lvMetal", add(p, -1, 0), add(p, 1, 0), add(q, 1, 0), add(q, -1, 0), N, col); if (d) F.quad("lvMetal", add(p, 0, 0), add(q, 0, 0), add(q, 0, -d), add(p, 0, -d), [S[0], S[1], S[2]].map((x) => (x / w) * 2), col); };
    // panes, one large sheet per face (the doorway is left out)
    if (west) { const a = 2.7 / n, t = 2.6 / n, B = (x, q) => P(1 - q < 1e-6 ? 0 : x / (1 - q), q); F.quad("lvPane", B(-0.5, 0), B(-a, 0), B(-a, t), B(-0.5 + t / 2, t), R(nrm), [0.5, 0.58, 0.62]); F.quad("lvPane", B(a, 0), B(0.5, 0), B(0.5 - t / 2, t), B(a, t), R(nrm), [0.5, 0.58, 0.62]); F.quad("lvPane", B(-0.5 + t / 2, t), B(0.5 - t / 2, t), P(0, 1), P(0, 1), R(nrm), [0.5, 0.58, 0.62]); }
    else F.quad("lvPane", P(-0.5, 0), P(0.5, 0), P(0, 1), P(0, 1), R(nrm), [0.5, 0.58, 0.62]);
    // In lattice units a line parallel to the left edge gains half a step along the base for each step up.
    const fine = n > 8 ? 0.1 : 0.07; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { bar(i + j / 2, j, i + (j + 1) / 2, j + 1, fine, 0.14, 0.05, dark); bar(n - i - j / 2, j, n - i - (j + 1) / 2, j + 1, fine, 0.14, 0.05, dark); if (n > 8 && (i + j) % 2 === 0) { bar(i + j / 2 + 0.5, j + 0.4, i + (j + 1) / 2 + 0.5, j + 1.2 > n ? n : j + 1.2, 0.05, 0, -0.85, dark); bar(n - i - j / 2 - 0.5, j + 0.4, n - i - (j + 1) / 2 - 0.5, j + 1.2 > n ? n : j + 1.2, 0.05, 0, -0.85, dark); } }
    F.tube("lvMetal", [[...P(-0.5, 0), 0.12], [...P(0, 1), 0.12]], dark, 5, 0, false); F.quad("opPlain", R([-half - 0.3, -0.4, half + 0.3]), R([half + 0.3, -0.4, half + 0.3]), R([half + 0.3, y0, half + 0.3]), R([-half - 0.3, y0, half + 0.3]), R([0, 0, 1]), granite); F.quad("opPlain", R([-half - 0.3, y0, half + 0.3]), R([half + 0.3, y0, half + 0.3]), R([half - 0.3, y0, half - 0.3]), R([-half + 0.3, y0, half - 0.3]), [0, 1, 0], granite);
    const A = F.L(...R([-half - 0.3, 0, half + 0.3])), B = F.L(...R([half + 0.3, 0, half + 0.3])); W.colliders.addSeg(A[0], A[2], B[0], B[2], "b"); }
  F.quad("opPlain", [-half, 0.12, half], [half, 0.12, half], [half, 0.12, -half], [-half, 0.12, -half], [0, 1, 0], [0.2, 0.19, 0.17]); // floor of the hall, seen through the glass
  if (door) { const D = at(u - half + 2.5, v, -1, 0, terrain(...xz(u, v)) + 0.1), w = 5; D.quad("opGlass", [-w, 0.1, 0], [w, 0.1, 0], [w, 3.2, 0], [-w, 3.2, 0], [0, 0, 1], [0.09, 0.09, 0.08]); for (let i = 0; i <= 8; i++) D.box("lvMetal", -w + (i * w) / 4 - 0.05, -w + (i * w) / 4 + 0.05, 0.1, 3.2, 0, 0.12, steel); D.box("lvMetal", -w, w, 3.1, 3.35, -0.2, 0.3, steel); D.box("lvMetal", -w, w, 2.2, 2.28, 0, 0.1, steel); }
}

// ---------- the square ----------
function basin(F, pts, W) { // triangular pool: low polished rim, dark water
  const c = [0, 1].map((k) => pts.reduce((s, p) => s + p[k], 0) / 3), inset = pts.map((p, i) => { const e = [pts[(i + 2) % 3], pts[(i + 1) % 3]].map((q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; }), k = 0.75 / Math.abs(e[0][0] * e[1][1] - e[0][1] * e[1][0]); return [p[0] + (e[0][0] + e[1][0]) * k, p[1] + (e[0][1] + e[1][1]) * k]; });
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3, a = pts[i], b = pts[j], l = Math.hypot(b[0] - a[0], b[1] - a[1]); let n = [(b[1] - a[1]) / l, 0, -(b[0] - a[0]) / l]; if (n[0] * (a[0] - c[0]) + n[2] * (a[1] - c[1]) < 0) n = n.map((q) => -q);
    F.quad("opPlain", [a[0], -0.2, a[1]], [b[0], -0.2, b[1]], [b[0], 0.45, b[1]], [a[0], 0.45, a[1]], n, granite); F.quad("opPlain", ...[a, b, inset[j], inset[i]].map((p) => [p[0], 0.45, p[1]]), [0, 1, 0], granite); F.sheet("opPlain", [[0.45, inset[i], inset[j]], [0.3, inset[i], inset[j]]].map(([y, p, q]) => [p, q].map((o) => ({ p: [o[0], y, o[1]], n: n.map((k) => -k) }))), granite);
    const A = F.L(a[0], 0, a[1]), B = F.L(b[0], 0, b[1]); W.colliders.addSeg(A[0], A[2], B[0], B[2], "wall"); }
  F.quad("lvWater", ...[inset[0], inset[1], inset[2], inset[2]].map((p) => [p[0], 0.36, p[1]]), [0, 1, 0], [0.045, 0.06, 0.065]);
}
function louisXIV(F) { // Bernini's rider, lead cast, on its limestone pedestal. The horse rears along +x.
  F.box("opStone", -2.2, 2.2, -0.3, 0.6, -1.45, 1.45, wall, true); F.box("opStone", -1.85, 1.85, 0.6, 3.7, -1.1, 1.1, wall, true); F.box("opPlain", -2.1, 2.1, 3.7, 4.1, -1.35, 1.35, trim, true); F.box("opPlain", -1.9, 1.9, 4.1, 4.6, -1.0, 1.0, granite, true);
  const t = [0.17, 0.18, 0.19], T = (p, n = 8) => F.tube("opPlain", p, t, n), y = 4.6; F.ball("opPlain", -0.2, y + 0.1, 0, 1.9, 0.35, 0.9, t, 10, 5);
  T([[-1.75, y + 2.1, 0, 0.45], [-1.2, y + 2.25, 0, 0.72], [-0.2, y + 2.35, 0, 0.68], [0.75, y + 2.9, 0, 0.7], [1.2, y + 3.4, 0, 0.45], [1.45, y + 4.1, 0, 0.32], [1.7, y + 4.5, 0, 0.24]], 12); T([[1.6, y + 4.55, 0, 0.26], [2.05, y + 4.2, 0, 0.2], [2.35, y + 3.8, 0, 0.13]]);
  for (const s of SIDES) { T([[-1.3, y + 1.95, s * 0.35, 0.45], [-0.95, y + 1.15, s * 0.42, 0.25], [-1.5, y + 0.65, s * 0.42, 0.14], [-1.3, y + 0.1, s * 0.42, 0.14]]); T([[0.95, y + 2.6, s * 0.35, 0.32], [1.75, y + 2.75 + s * 0.2, s * 0.4, 0.17], [2.05, y + 2.1 + s * 0.2, s * 0.4, 0.1], [2.45, y + 1.85 + s * 0.2, s * 0.4, 0.12]]); F.ball("opPlain", 1.62, y + 4.85, s * 0.13, 0.06, 0.16, 0.05, t, 6, 4); }
  T([[-1.85, y + 2.3, 0, 0.2], [-2.35, y + 1.9, 0, 0.26], [-2.4, y + 1.1, 0, 0.3], [-2.05, y + 0.6, 0, 0.12]]); for (let i = 0; i < 6; i++) F.ball("opPlain", 0.85 + i * 0.13, y + 3.3 + i * 0.26, 0.1, 0.3, 0.28, 0.22, t, 6, 5); // tail, mane
  T([[0.0, y + 0.2, 0, 0.75], [0.15, y + 1.0, 0, 0.55], [-0.1, y + 1.8, 0, 0.5]]); for (let i = 0; i < 9; i++) { const a = i * 0.7; F.tube("opPlain", [[0.1 + 0.8 * Math.cos(a), y + 0.2, 0.5 * Math.sin(a), 0.28], [0.1 + 0.95 * Math.cos(a), y + 0.7, 0.55 * Math.sin(a), 0.2], [0.25 + 0.7 * Math.cos(a), y + 1.15 + 0.2 * (i % 3), 0.4 * Math.sin(a), 0.05]], t, 6); } // carved rocks and flames under the belly
  T([[-0.2, y + 2.9, 0, 0.42], [-0.28, y + 3.5, 0, 0.42], [-0.25, y + 4.1, 0, 0.52], [-0.22, y + 4.5, 0, 0.16], [-0.2, y + 4.7, 0, 0.14]], 10); F.ball("opPlain", -0.12, y + 5.0, 0, 0.25, 0.3, 0.22, t, 8, 6); for (const [a, b, c, q] of [[-0.3, 5.05, 0, 0.32], [-0.36, 4.75, 0.2, 0.24], [-0.36, 4.75, -0.2, 0.24], [-0.22, 5.32, 0, 0.27], [-0.3, 5.6, 0, 0.24], [-0.1, 5.68, 0, 0.18], [-0.48, 5.45, 0, 0.18]]) F.ball("opPlain", a, y + b, c, q, q, q, t, 7, 5); for (const [a, b, c, q] of [[-0.3, 3.2, 0.5, 0.42], [-0.3, 3.2, -0.5, 0.42], [-0.75, 3.05, 0.35, 0.36], [-0.75, 3.05, -0.35, 0.36], [0.1, 3.0, 0.6, 0.3], [0.1, 3.0, -0.6, 0.3]]) F.ball("opPlain", a, y + b, c, q * 1.2, q * 0.7, q, t, 8, 5); // hair, plumes and drapery
  for (const s of SIDES) { T([[-0.1, y + 2.85, s * 0.4, 0.28], [0.45, y + 2.4, s * 0.75, 0.21], [0.35, y + 1.5, s * 0.8, 0.13], [0.6, y + 1.3, s * 0.8, 0.09]]); } T([[-0.25, y + 4.25, -0.4, 0.16], [-0.75, y + 3.75, -0.7, 0.12], [-1.15, y + 3.5, -0.75, 0.08]]); T([[-0.25, y + 4.25, 0.4, 0.16], [0.2, y + 3.8, 0.62, 0.12], [0.75, y + 3.9, 0.45, 0.08]]); F.sheet("opPlain", [0, 1].map((k) => [-0.8, -0.3, 0.3, 0.8].map((z) => ({ p: [-0.4 - k * 0.9, y + 3.9 - k * 1.3, z * (1 + k * 0.2)], n: [-0.8, 0.6, 0] }))), t);
}
function roundabout(at, W) { // three low steps, ring hedge, lawns cut by hedges that prolong the sides of the square opening
  const [u, v] = uv(...ISLAND), F = at(u, v, 0, 1, terrain(...ISLAND) + 0.1), q = 8.6, r = 24.6; F.lathe("opPlain", 0, 0, [[27.2, -0.3], [27.2, 0.16], [26.7, 0.16], [26.7, 0.32], [26.2, 0.32], [26.2, 0.48], [25.2, 0.48]], [0.3, 0.29, 0.27], 72, { hard: true });
  F.lathe("opPlain", 0, 0, [[25.8, 0.45], [25.8, 1.25], [24.2, 1.25], [24.2, 0.45]], hedge, 72, { hard: true });
  const grass = (a, b, c, d) => F.quad("opPlain", ...[a, b, c, d].map((p) => [p[0], 0.6, p[1]]), [0, 1, 0], lawn); // four strips and arcs round the opening
  for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * PI, b = ((i + 1) / 72) * 2 * PI, sq = (g) => { const x = Math.cos(g), z = Math.sin(g), k = q / Math.max(Math.abs(x), Math.abs(z)); return [x * k, z * k]; }; grass([r * Math.cos(a), r * Math.sin(a)], [r * Math.cos(b), r * Math.sin(b)], sq(b), sq(a)); }
  const run = Math.sqrt(r * r - q * q); for (const s of SIDES) { F.box("opPlain", -run, run, 0.5, 1.25, s * q - 0.55, s * q + 0.55, hedge, true); F.box("opPlain", s * q - 0.55, s * q + 0.55, 0.5, 1.25, -run, run, hedge, true); }
  F.quad("opPlain", [-q, 0.25, q], [q, 0.25, q], [q, 0.25, -q], [-q, 0.25, -q], [0, 1, 0], [0.24, 0.235, 0.22]); const g = 6.7; F.quad("lvWater", [-g, 0.42, g], [g, 0.42, g], [g, 0.42, -g], [-g, 0.42, -g], [0, 1, 0], [0.09, 0.12, 0.13]); // flat glass over the inverted pyramid
  for (let i = 0; i <= 7; i++) { const d = -g + (i * 2 * g) / 7; F.box("lvMetal", d - 0.05, d + 0.05, 0.4, 0.47, -g, g, steel); F.box("lvMetal", -g, g, 0.4, 0.47, d - 0.05, d + 0.05, steel); }
  for (let i = 0; i < 36; i++) { const a = (i / 36) * 2 * PI, b = ((i + 1) / 36) * 2 * PI; W.colliders.addSeg(ISLAND[0] + 26.4 * Math.cos(a), ISLAND[1] + 26.4 * Math.sin(a), ISLAND[0] + 26.4 * Math.cos(b), ISLAND[1] + 26.4 * Math.sin(b), "wall"); }
}

export function buildLouvre(geo, W) {
  const base = terrain(...xz(-45, 0)), S = signs(), keys = { opStone: "lvStone", opPlain: "lvPlain", opGlass: "lvGlass", opSign: "lvSign" }, site = { O, EX, EZ, keys }; materials(W.mats, base, S.map); count = 0;
  const at = (u, v, nx, nz, y = base) => { const F = frame(geo, y, S.uvs, u, v, nx, nz, site), l = Math.hypot(nx, nz), a = nx / l, b = nz / l; F.turn = (x, z, s) => at(u + b * x + a * z, v - a * x + b * z, b * s, -a * s, y); return F; }; // turn: the flank on side s of a front, seen from outside
  const steps = (a, d, n) => Array.from({ length: n }, (_, i) => a + d * i), back = (l) => l.map((x) => -x);
  // Richelieu side, facing south
  const R = at(0, -63.4, 0, 1); arcadeWing(R, -67.4, -11.8, steps(-62.4, 5.77, 9), steps(-59.5, 5.77, 8)); arcadeWing(R, 11, 65.4, steps(15.2, 5.73, 9), steps(18.1, 5.73, 8));
  const wide = SIDES.flatMap((s) => [{ x: s * 3.95, z: 1.75 }, { x: s * 10.2, z: 0.95 }]);
  greatPavilion(at(0, -62.4, 0, 1), -0.4, 11.5, wide, [7.05], "RICHELIEU"); cornerPavilion(at(0, -62.9, 0, 1), -77.55, "TURGOT"); cornerPavilion(at(0, -62.9, 0, 1), 75.6, "COLBERT");
  // Denon side, facing north
  const D = at(0, 65.7, 0, -1); arcadeWing(D, 10.7, 66.9, back(steps(-62.1, 5.86, 9)), back(steps(-59.1, 5.86, 8))); arcadeWing(D, -69, -12.3, back(steps(17.15, 5.9, 9)), back(steps(20.1, 5.9, 8)));
  greatPavilion(at(0, 64.4, 0, -1), -0.8, 11.6, wide, [7.05], "DENON"); cornerPavilion(at(0, 65.6, 0, -1), 77, "MOLLIEN"); cornerPavilion(at(0, 63.8, 0, -1), -79.1, "DARU");
  // West fronts, facing the square
  const T = at(-87.1, 0, -1, 0), M = at(-86.65, 0, -1, 0); arcadeWing(T, -126.2, -85.3, steps(-122.7, 5.79, 7), steps(-125.6, 5.79, 7)); cornerPavilion(at(-87.6, 0, -1, 0), -74.9, "TURGOT"); arcadeWing(M, 86.6, 128.2, steps(90.6, 5.86, 7), steps(93.5, 5.86, 6)); cornerPavilion(at(-87.2, 0, -1, 0), 76.1, "MOLLIEN");
  steepRoof(at, -77.6, -73.1, 39.7); steepRoof(at, 75.4, -73.4, 38.9); steepRoof(at, -77.2, 75.9, 40.6); steepRoof(at, 79.3, 74, 41.1);
  closedWing(at(0, -126.9, 0, 1), -105.2, -81.5, [-95], [-98.1, -91.6], { open: [-100.9], depth: 18 }); tunnel(at(0, -126.9, 0, 1), -100.9, 4.5, 6.4, -0.7, -20.2); closedWing(at(0, 128.6, 0, -1), 81.5, 107.3, [90.9, 97.5, 102.8], [94.1, 100.4, 105.6], { depth: 14 });
  // Between the last pavilions and Sully, with the five-sided rotundas
  const poly = (pts, sign) => pts.slice(1).forEach((b, i) => { const a = pts[i], [p, q] = sign > 0 ? [a, b] : [b, a], l = Math.hypot(q[0] - p[0], q[1] - p[1]), F = at(p[0], p[1], -(q[1] - p[1]) / l, (q[0] - p[0]) / l); closedWing(F, 0, l, l > 2.6 ? [l / 2] : [], l > 7 ? [1.1, l - 1.1] : [], { roofed: false }); if (i) F.box("opStone", sign > 0 ? -0.32 : l - 0.32, sign > 0 ? 0.32 : l + 0.32, TER, CORN, -0.8, -0.16, wall, true); }); // a post closes each joint
  poly([[86, -63.2], [99.8, -63.2], [102.3, -60.1], [109.6, -60.4], [112.2, -64.2], [126.8, -64.6]], 1); poly([[89.4, 64], [104.7, 63.6], [107.4, 59.3], [115.6, 58.8], [118.8, 62.8], [134, 62.1]], -1);
  roof(at(0, -63.4, 0, 1), 86, 134, [[-1.4, 24], [-3.4, 27], [-7.5, 29.5], [-10, 29.5], [-15, 27], [-17, 24]]); roof(at(0, 63.5, 0, -1), -142, -89.4, [[-1.4, 24], [-3.4, 27], [-7, 28.5], [-9.5, 28.5], [-14, 27], [-16, 24]]);
  // Sully: about 3 degrees off the courtyard's axes, on a terrace one metre higher
  const Y = terrain(...xz(121, 0)), s = Math.hypot(1, 0.057), Q = at(126.55, -1.3, -1 / s, 0.057 / s, Y - 0.25); // x runs from north to south
  greatPavilion(Q, 0, 17.1, SIDES.flatMap((k) => [{ x: k * 3, z: 2.2, one: true, pink: true }, { x: k * 8.55, z: 0.9 }, { x: k * 15.2, z: 0.9, one: true }]), [5.9, 12], "SULLY", { tall: 9.9, top: 43.2, deepW: 24 });
  for (const k of SIDES) { const Fw = at(k < 0 ? 128.95 : 131.3, k < 0 ? -20 : 17.2, -1, k < 0 ? 0.069 : 0.042, base + (Y - base) * 0.4), xs = steps(3.2, 6.5, k < 0 ? 5 : 5).map((x) => k * x), ps = steps(6.45, 6.5, k < 0 ? 5 : 5).map((x) => k * x); closedWing(Fw, k < 0 ? -47.5 : -3, k < 0 ? 4 : 48.5, xs, ps, { depth: 17 }); }
  // glass roofs over the inner courts, and ranges behind
  const cov = at(0, 0, 0, 1); hip(cov, -39.6, -104, [[28.2, 19, 24], [28.2, 19, 26], [20, 9, 35.5], [16, 1, 36.5]], lead); hip(cov, 38.5, -100.5, [[27.8, 18, 24], [27.8, 18, 26], [20, 9, 35.5], [16, 1, 36.5]], lead); hip(cov, 90, -98, [[10, 14.8, 24], [6, 10, 28.5]], lead);
  hip(cov, 0, -103, [[10.4, 20, 24], [6, 20, 32], [2, 20, 35]], slate); 
  hip(cov, 0.4, 96, [[10.4, 12, 24], [6, 12, 31], [2, 12, 34]], slate);
  cov.box("opStone", -8.2, 6.5, 23, 33.5, -136.2, -122.6, wall, true); cov.box("opPlain", -8.6, 6.9, 32.9, 33.6, -136.6, -122.2, trim, true); hip(cov, -0.8, -129.4, [[7.1, 6.6, 33.6], [6.2, 5.7, 37.5], [3.2, 2.8, 41.6], [2.9, 2.5, 42]], slate, lead); // height from the map, roof shape from photo r2
  // Rohan wing and pavilion
  const [a, b] = ROHAN, l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], sAt = (p) => { const [x, z] = xz(...p); return (x - 1623.5) * 0.91657 + (z - 1412.1) * 0.39987; }, s0 = sAt(a); rohanWing(at(a[0] - e[1] * 0.2, a[1] + e[0] * 0.2, -e[1], e[0], terrain(...xz(...b))), (q) => q - s0); rohanPavilion(at(-109.8, -124.9, -0.03, 1, terrain(...xz(-109, -123))));
  // Glass and water
  glassPyramid(at, 0, 0, 17.71, 21.64, 18, 0, true, W); for (const [u, v] of [[0.1, -48.8], [48.9, 0.1], [0, 48.9]]) { const p = W.pyramids && W.pyramids.find((q) => Math.hypot(q[0] - u, q[1] - v) < 12); glassPyramid(at, p ? p[0] : u, p ? p[1] : v, 3.95, 4.9, 5, PI / 4, false, W); }
  const pool = (pts) => basin(at(0, 0, 0, 1, Math.max(...pts.map((p) => terrain(...xz(...p)))) + 0.08), pts, W); for (const k of SIDES) { pool([[-37.9, k * 37.9], [-1.8, k * 37.9], [-20.4, k * 20]]); pool([[-18.6, k * 18.3], [18.1, k * 18.3], [0, k * 36.1]]); pool([[1.7, k * 37.8], [37.4, k * 37.8], [37.5, k * 2.5]]); } pool([[18.2, -18.2], [18.2, 18], [36.3, -0.1]]);
  for (const k of SIDES) { const [cx, cz] = xz(26.9, k * 27.4), y = terrain(cx, cz) + 0.42, g = geo(cx, cz, "jet"); // rings of jets in the two eastern pools (aerial photo and photo d1)
    for (let i = 0; i < 44; i++) { const r = i < 26 ? 2.5 : i < 38 ? 1.6 : 0.7, n = i < 26 ? 26 : i < 38 ? 12 : 6, a = (i / n) * 2 * PI; jet(g, cx + r * Math.cos(a), cz + r * Math.sin(a), y, y + 4.3 - r * 0.25 + 0.5 * Math.sin(i * 7.3), 0.16, 0.42, (i * 0.618) % 1); } } // corners from the city survey
  const K = at(-62, 17.5, 0, -1); louisXIV(K); const c = [[-2.2, -1.45], [2.2, -1.45], [2.2, 1.45], [-2.2, 1.45]].map(([x, z]) => K.L(x, 0, z)); c.forEach((p, i) => { const q = c[(i + 1) % 4]; W.colliders.addSeg(p[0], p[2], q[0], q[2], "wall"); });
  roundabout(at, W);
}
export const louvreUV = uv;
export const louvreGround = () => terrain(...xz(-45, 0));
// The lanes under the Rohan wing have their own vaults here, so the plain passage lining is left out.
export const louvreLane = (x, z) => { const [u, v] = uv(x, z); return u > -135 && u < -92 && v < -110 && v > -160; };
export const louvreCourt = (x, z) => { const [u, v] = uv(x, z); return Math.hypot(u, v) < 58; }; // its pools are drawn here
