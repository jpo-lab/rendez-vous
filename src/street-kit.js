// Shapes of the ordinary street lamps and traffic lights, each in a fine version for near the camera and a light one for afar.
// [Unverified] sizes, drawn from memory of Paris: the cast-iron lantern post of the Haussmann avenues, the tall steel mast with
// a bracket, and the traffic light with its main lamps high up and small repeaters at the height of a waiting driver.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const V2 = (pts) => pts.map(([r, y]) => new THREE.Vector2(r, y));
const lathe = (pts, n) => new THREE.LatheGeometry(V2(pts), n);
const cyl = (r0, r1, h, x, y, z, n = 6, open = false) => { const g = new THREE.CylinderGeometry(r0, r1, h, n, 1, open); g.translate(x, y + h / 2, z); return g; };
const box = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
const join = (gs) => mergeGeometries(gs.map((g) => { const q = g.index ? g.toNonIndexed() : g; q.deleteAttribute("uv"); return q; }));

// a column whose lower part is fluted: the radius goes in and out round the shaft
function fluted(pts, n, from, to) {
  const g = lathe(pts, n), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < from || y > to) continue; const k = Math.round((Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI * 2)) * n); if (k & 1) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.84); } }
  g.computeVertexNormals(); return g;
}
// the lit glass: bright round the flame, darker towards the frame
function glow(pts, n, shade) {
  const g = lathe(pts, n), rows = pts.length, c = []; for (let i = 0; i < g.attributes.position.count; i++) { const s = shade[i % rows]; c.push(s, s, s); }
  g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g;
}
// All lamps are drawn one metre high and stretched to the height in the city's data.
export function lanternPost() {
  const column = [[0.041, 0], [0.041, 0.01], [0.035, 0.014], [0.035, 0.05], [0.039, 0.055], [0.029, 0.068], [0.0255, 0.082], [0.027, 0.15], [0.032, 0.157], [0.032, 0.163], [0.021, 0.174], [0.0165, 0.19], [0.0145, 0.3], [0.019, 0.306], [0.019, 0.312], [0.0125, 0.32], [0.0095, 0.765], [0.015, 0.772], [0.015, 0.78], [0.009, 0.79], [0.0095, 0.81], [0.017, 0.823], [0.025, 0.836]];
  const cap = [[0.044, 0.916], [0.047, 0.922], [0.045, 0.93], [0.036, 0.94], [0.031, 0.955], [0.018, 0.966], [0.0165, 0.976], [0.009, 0.981], [0.005, 0.99], [0.0065, 0.994], [0, 1]];
  const bars = [0, 1, 2, 3, 4, 5].map((k) => { const g = new THREE.CylinderGeometry(0.0016, 0.0016, 0.084, 3); g.rotateZ(-0.225); g.translate(0.0345, 0.877, 0); g.rotateY((k * Math.PI) / 3); return g; });
  const rung = new THREE.CylinderGeometry(0.003, 0.003, 0.13, 5); rung.rotateZ(Math.PI / 2); rung.translate(0, 0.8, 0); // the ladder bar
  const ends = [-1, 1].map((s) => { const g = new THREE.SphereGeometry(0.005, 5, 3); g.translate(s * 0.066, 0.8, 0); return g; });
  return {
    near: join([fluted(column, 16, 0.18, 0.75), lathe(cap, 12), ...bars, rung, ...ends]), nearGlow: glow([[0.0245, 0.838], [0.031, 0.87], [0.037, 0.897], [0.0425, 0.917]], 12, [0.34, 1, 0.8, 0.3]),
    far: join([lathe([[0.041, 0], [0.034, 0.06], [0.027, 0.16], [0.0145, 0.19], [0.0095, 0.8], [0.024, 0.836]], 5), lathe([[0.047, 0.918], [0.03, 0.95], [0, 1]], 5)]), farGlow: glow([[0.0245, 0.838], [0.034, 0.88], [0.0425, 0.917]], 5, [0.4, 1, 0.4]),
  };
}
// The two-lantern candelabra of Avenue de l'Opéra, brown cast iron, its arms along the street. Proportions read from two street
// photos (Panoramax 9628ea90, 8e10b500): column to 0.74 of the height, lanterns from 0.82 up, 0.09 wide, 0.13 apart.
export function twinLantern() {
  const column = [[0.033, 0], [0.033, 0.012], [0.028, 0.018], [0.028, 0.05], [0.031, 0.055], [0.022, 0.07], [0.02, 0.15], [0.026, 0.16], [0.026, 0.168], [0.017, 0.18], [0.015, 0.25], [0.021, 0.258], [0.021, 0.27], [0.012, 0.285], [0.0085, 0.69], [0.014, 0.7], [0.014, 0.712], [0.008, 0.722], [0.011, 0.735], [0.004, 0.76], [0, 0.765]];
  const A = 0.065, cap = [[0.045, 0.918], [0.047, 0.924], [0.04, 0.938], [0.028, 0.95], [0.024, 0.962], [0.012, 0.972], [0.011, 0.98], [0.004, 0.988], [0, 1]], cup = [[0, 0.805], [0.009, 0.81], [0.006, 0.82], [0.019, 0.834], [0.024, 0.84]];
  const arm = (s, n, m) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.725], [s * 0.034, 0.728], [s * 0.062, 0.752], [s * A, 0.81]].map(([x, y]) => new THREE.Vector3(x, y, 0))), n, 0.0055, m);
  const scroll = (s) => { const g = new THREE.TorusGeometry(0.014, 0.0028, 4, 9, Math.PI * 1.5); g.translate(s * 0.03, 0.752, 0); return g; };
  const at = (g, s) => g.translate(s * A, 0, 0), two = (f) => [-1, 1].flatMap(f);
  const bars = (s) => [0, 1, 2, 3, 4, 5].map((i) => { const g = new THREE.CylinderGeometry(0.0015, 0.0015, 0.082, 3); g.rotateZ(-0.235); g.translate(0.034, 0.879, 0); g.rotateY((i * Math.PI) / 3); return at(g, s); });
  const light = (n, pts, sh) => mergeGeometries([-1, 1].map((s) => at(glow(pts, n, sh), s)));
  return {
    near: join([fluted(column, 14, 0.28, 0.68), ...two((s) => [arm(s, 7, 5), scroll(s), at(lathe(cup, 8), s), at(lathe(cap, 10), s), ...bars(s)])]), nearGlow: light(10, [[0.0235, 0.84], [0.031, 0.872], [0.037, 0.898], [0.0425, 0.919]], [0.34, 1, 0.8, 0.3]),
    far: join([lathe([[0.032, 0], [0.021, 0.07], [0.021, 0.17], [0.012, 0.28], [0.0085, 0.74]], 5), ...two((s) => [arm(s, 2, 3), at(lathe([[0.047, 0.92], [0.024, 0.955], [0, 1]], 5), s)])]), farGlow: light(5, [[0.0235, 0.84], [0.034, 0.88], [0.0425, 0.919]], [0.4, 1, 0.4]),
  };
}
// The candelabra of the Champs-Élysées: a wide moulded foot, a fluted column, a crowned lantern. Shape read from street photos of 2025 (Panoramax 3385ad32,
// cc78afe8, 21443c2f); about 5 m high beside the people standing next to it, where the city's list gives 4 m, [Inference] the height of the light.
export function avenueLamp() {
  const column = [[0.072, 0], [0.072, 0.012], [0.062, 0.02], [0.066, 0.03], [0.052, 0.045], [0.05, 0.06], [0.038, 0.085], [0.033, 0.12], [0.037, 0.128], [0.037, 0.138], [0.026, 0.15], [0.0245, 0.2], [0.03, 0.208], [0.03, 0.218], [0.022, 0.228], [0.0175, 0.68], [0.027, 0.695], [0.027, 0.708], [0.016, 0.72], [0.013, 0.745], [0.022, 0.76], [0.022, 0.768], [0.024, 0.778]];
  const cap = [[0.042, 0.892], [0.045, 0.898], [0.041, 0.906], [0.032, 0.92], [0.028, 0.936], [0.031, 0.94], [0.02, 0.95], [0.017, 0.965], [0.009, 0.972], [0.006, 0.985], [0.007, 0.99], [0, 1]], glass = [[0.0235, 0.779], [0.031, 0.82], [0.0365, 0.858], [0.041, 0.893]];
  const bars = [0, 1, 2, 3, 4, 5].map((k) => { const g = new THREE.CylinderGeometry(0.0016, 0.0016, 0.116, 3); g.rotateZ(-0.152); g.translate(0.0325, 0.835, 0); g.rotateY((k * Math.PI) / 3); return g; });
  const crown = [0, 1, 2, 3, 4, 5].map((k) => { const g = new THREE.SphereGeometry(0.0045, 5, 4); g.scale(1, 1.7, 1); g.translate(0.041, 0.907, 0); g.rotateY((k * Math.PI) / 3); return g; });
  return {
    near: join([fluted(column, 18, 0.235, 0.66), lathe(cap, 12), ...bars, ...crown]), nearGlow: glow(glass, 12, [0.34, 1, 0.8, 0.3]),
    far: join([lathe([[0.07, 0], [0.05, 0.05], [0.026, 0.15], [0.02, 0.23], [0.017, 0.7], [0.024, 0.778]], 6), lathe([[0.045, 0.896], [0.028, 0.936], [0, 1]], 6)]), farGlow: glow([[0.0235, 0.779], [0.034, 0.84], [0.041, 0.893]], 6, [0.4, 1, 0.4]),
  };
}
export function steelMast() { // the arm reaches out along +x
  const arm = (n, m) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.93], [0.012, 0.972], [0.05, 0.99], [0.125, 0.996]].map(([x, y]) => new THREE.Vector3(x, y, 0))), n, 0.0042, m);
  const head = (n) => { const g = new THREE.SphereGeometry(1, n, 4, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(0.045, 0.011, 0.017); g.translate(0.158, 0.9925, 0); return g; };
  const light = (n) => { const g = new THREE.CircleGeometry(1, n); g.rotateX(Math.PI / 2); g.scale(0.036, 1, 0.0125); g.translate(0.16, 0.9915, 0); const c = []; for (let i = 0; i < g.attributes.position.count; i++) c.push(1, 1, 1); g.setAttribute("color", new THREE.Float32BufferAttribute(c, 3)); return g; };
  return {
    near: join([lathe([[0.0165, 0], [0.0165, 0.004], [0.0125, 0.005], [0.0125, 0.13], [0.0095, 0.137], [0.0065, 0.94], [0, 0.945]], 10), arm(8, 6), head(10), box(0.0035, 0.045, 0.011, 0.0125, 0.075, 0)]), nearGlow: light(10),
    far: join([lathe([[0.0125, 0], [0.0115, 0.13], [0.0065, 0.94]], 4), arm(2, 3), head(5)]), farGlow: light(5),
  };
}

// The traffic light faces -Z. LAMPS: red, amber, green up high, then the small repeaters: [height, distance in front, radius].
export const LAMPS = [[3.24, 0.215, 0.1], [2.96, 0.215, 0.1], [2.68, 0.215, 0.1], [1.655, 0.142, 0.036], [1.55, 0.142, 0.036], [1.445, 0.142, 0.036]];
export function trafficLight() {
  const block = (w, h, d, y, z, r) => { const s = new THREE.Shape(), x = w / 2, t = h / 2; s.moveTo(-x + r, -t); s.lineTo(x - r, -t); s.quadraticCurveTo(x, -t, x, -t + r); s.lineTo(x, t - r); s.quadraticCurveTo(x, t, x - r, t); s.lineTo(-x + r, t); s.quadraticCurveTo(-x, t, -x, t - r); s.lineTo(-x, -t + r); s.quadraticCurveTo(-x, -t, -x + r, -t); const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 2 }); g.translate(0, y, z); return g; };
  const hood = (r, l, y, z) => { const g = new THREE.CylinderGeometry(r, r * 1.04, l, 8, 1, true, Math.PI * 0.42, Math.PI * 1.16); g.rotateX(-Math.PI / 2); g.translate(0, y, z - l / 2); return g; };
  return join([
    lathe([[0.1, 0], [0.1, 0.02], [0.07, 0.03], [0.07, 0.75], [0.052, 0.79], [0.05, 3.46], [0.056, 3.47], [0.03, 3.52], [0, 3.53]], 10), // mast, with the wider foot that holds the wiring
    block(0.3, 0.9, 0.14, 2.96, -0.21, 0.05), ...LAMPS.slice(0, 3).map(([y, z, r]) => hood(r * 1.14, 0.15, y, -z + 0.005)), box(0.05, 0.05, 0.1, 0, 3.27, -0.06), box(0.05, 0.05, 0.1, 0, 2.65, -0.06),
    block(0.115, 0.36, 0.08, 1.55, -0.14, 0.03), box(0.13, 0.012, 0.13, 0, 1.735, -0.13),
    (() => { const g = block(0.24, 0.46, 0.13, 2.28, 0, 0.03); g.rotateY(-Math.PI / 2); g.translate(0.21, 0, 0); return g; })(), // the pedestrians' light, turned towards the crossing
  ]);
}
