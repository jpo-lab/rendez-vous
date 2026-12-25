// The face of the player's Mercedes, on photographs of the W116: the lamps set into the wings behind fluted glass, the indicators
// round the corners, the grille with its polished cap and five bands of mesh, the star.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { range } from "./car-body.js";
import { SIDES, bare, placed, block, round, rod, wire, canvasTex, sheet, loft, lens, star3 } from "./mercedes-kit.js";

export const LAMP = { u0: 0.394, u1: 0.752, y0: 0.608, y1: 0.772 }; // the hole in the wing: from the middle of the car outwards, and its height
const { u0, u1, y0, y1 } = LAMP, W = u1 - u0, H = y1 - y0, CX = (u0 + u1) / 2, CY = (y0 + y1) / 2, MAIN = 0.523, FOG = 0.698, PART = 0.642; // the large round lamp next to the grille, the fog lamp outside it

// what shines when the lamps are on, over the whole glass; yellow bulbs, as on French cars of the time (2026-12-23)
const glow = () => canvasTex(512, 276, (g, w, h) => { g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  const X = (x) => ((x - u0) / W) * w, q = g.createRadialGradient(X(MAIN), h * 0.52, 4, X(MAIN), h * 0.5, w * 0.36); for (const [t, c] of [[0, "#fff"], [0.16, "#d6d6d6"], [0.42, "#777"], [0.72, "#262626"], [1, "#000"]]) q.addColorStop(t, c); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = "rgba(0,0,0,0.28)"; for (let x = 2; x < w; x += 9) g.fillRect(x, 0, 3, h); // the flutes break the light up
});
// the glass itself: fine upright flutes, coarser over the fog lamp, and a plain rim
const flutes = () => canvasTex(1024, 552, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = "rgba(196,208,214,0.10)"; g.fillRect(0, 0, w, h); const X = (x) => ((x - u0) / W) * w;
  for (let x = 14; x < w - 14; ) { const fog = x > X(PART), d = fog ? 19 : 11, a = 0.16 + 0.1 * Math.sin(x * 0.7); g.fillStyle = `rgba(236,242,245,${a})`; g.fillRect(x, 16, d * 0.36, h - 32); g.fillStyle = "rgba(20,24,28,0.2)"; g.fillRect(x + d * 0.5, 16, d * 0.3, h - 32); x += d; }
  g.strokeStyle = "rgba(230,238,242,0.4)"; g.lineWidth = 3; for (const k of [0.33, 0.66]) { g.beginPath(); g.moveTo(X(MAIN) - w * 0.25, h * k); g.quadraticCurveTo(X(MAIN), h * (k + 0.05), X(MAIN) + w * 0.25, h * k); g.stroke(); }
  g.fillStyle = "rgba(20,24,27,0.55)"; g.fillRect(X(PART) - 4, 0, 8, h); g.strokeStyle = "rgba(14,17,19,0.85)"; g.lineWidth = 9; g.strokeRect(0, 0, w, h); });

export function lampMats(std, rest) {
  return {
    head: std({ color: 0x000000, emissive: 0xffc42e, emissiveMap: glow(), emissiveIntensity: 3.2, roughness: 1, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, envMapIntensity: 0 }),
    lens: std({ map: flutes(), transparent: true, roughness: 0.06, metalness: 0, envMapIntensity: 1.2, depthWrite: false }), bowl: std({ color: 0xe9ebe6, metalness: 1, roughness: 0.16, envMapIntensity: 1.5, side: THREE.DoubleSide }),
    bulb: std({ color: 0xb98a1c, emissive: 0xffc42e, emissiveIntensity: 0.4, roughness: 0.2 }), mesh: std({ color: 0x5c6062, metalness: 0.5, roughness: 0.42 }),
  };
}

// add(geometry or list, material, casts a shadow)
export function face(F, fore, mats, add, chrome, black, rubber) {
  const zf = -F.L / 2, bowls = [], bulbs = [], glass = [], shine = [], dark = [];
  for (const sd of SIDES) {
    dark.push(block(W, H, 0.01, sd * CX, CY, zf + 0.125)); for (const k of SIDES) dark.push(block(W, 0.006, 0.12, sd * CX, CY + k * (H / 2 - 0.002), zf + 0.064), block(0.006, H, 0.12, sd * (CX + k * (W / 2 - 0.002)), CY, zf + 0.064)); // the case
    const dish = (x, rx, ry, deep, y = CY) => { // a hollow mirror, cut square at the top and bottom by the case
      const g = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2); g.rotateX(Math.PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * rx, Math.max(-H / 2 + 0.004, Math.min(H / 2 - 0.004, P.getY(i) * ry)), P.getZ(i) * deep); g.computeVertexNormals(); return placed(g, sd * x, y, zf + 0.022); };
    bowls.push(dish(MAIN, 0.115, 0.112, 0.085), dish(FOG, 0.05, 0.14, 0.06)); for (const [x, r] of [[MAIN, 0.112], [FOG, 0.048]]) { const g = new THREE.TorusGeometry(r, 0.0035, 6, 36); const P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, Math.max(-H / 2 + 0.005, Math.min(H / 2 - 0.005, P.getY(i) * (r < 0.08 ? 2.6 : 0.95)))); bowls.push(placed(g, sd * x, CY, zf + 0.021)); }
    bulbs.push(rod(0.011, 0.04, sd * MAIN, CY, zf + 0.066, "z", 10, 0.009), rod(0.008, 0.03, sd * FOG, CY, zf + 0.055, "z", 10)); dark.push(rod(0.017, 0.006, sd * MAIN, CY, zf + 0.04, "z", 14));
    const pane = (z, bow) => sheet((a, b) => [sd * (u0 + W * a), y0 + H * b, zf + z - bow * (1 - (2 * a - 1) ** 4) * (1 - (2 * b - 1) ** 4)], 14, 8, [0, 0, -1]); glass.push(pane(-0.006, 0.012)); shine.push(pane(-0.003, 0.012));
    for (const [y, h] of [[y0 - 0.004, 0.008], [y1 + 0.003, 0.007]]) rubber.push(round(W + 0.014, h, 0.02, 0.003, sd * CX, y, zf - 0.004)); for (const x of [u0 - 0.004, u1 + 0.003]) rubber.push(round(0.008, H + 0.014, 0.02, 0.003, sd * x, CY, zf - 0.004));
  }
  add(dark, mats.dull, false); add(bowls, mats.bowl, false); add(bulbs, mats.bulb, false); { const o = add(shine, mats.head, false); o.renderOrder = 4; o.receiveShadow = false; } add(glass, mats.lens, false).renderOrder = 5;
  // indicators: one ribbed amber glass round each corner, longer at the top than at the bottom, its upper corner rounded
  const a1 = (t) => 0.888 + 0.062 * t - 0.03 * Math.max(0, (t - 0.8) / 0.2) ** 2.4 - 0.012 * Math.max(0, (0.14 - t) / 0.14) ** 2; add(lens(fore, () => u1 + 0.006, a1, y0 - 0.002, y1 + 0.001, 5, 0.012, 16, 0.12), mats.amber, false);
  // one bright line over lamp and indicator, turning down round the back of the amber glass; a dark seal follows it inside
  const round1 = (off) => [...range(u0 - 0.008, u1 + 0.09, 14).map((u) => [u, y1 + 0.006 + off]), ...range(0.985, 0.52, 9).map((t) => [a1(t) + 0.0055 + off, y0 + (y1 - y0) * t + (t > 0.8 ? 0.006 + off : 0.006 * Math.max(0, (t - 0.5) / 0.3))])];
  for (const sd of SIDES) { chrome.push(wire(round1(0.002).map(([u, y]) => fore.lift(u, 0.007, y, sd)), 0.0052, 70, 8)); rubber.push(wire(range(0, 1, 16).map((t) => fore.lift(a1(t) + 0.002, 0.003, y0 + (y1 - y0) * t, sd)), 0.0035, 30, 6), wire(range(u1, a1(0), 8).map((u) => fore.lift(u, 0.003, y0 - 0.004, sd)), 0.0035, 16, 6)); }

  // ---------- grille ----------
  const ring = (hb, ht, yb, ys, yc, r, z) => { // the outline, a closed ring: half widths at the foot and the shoulder, heights of foot, shoulder and middle, radius of the shoulder
    const half = [[0, yb], [hb * 0.5, yb], [hb - 0.012, yb], [hb, yb + 0.012]]; for (const t of range(0.12, 1, 5)) half.push([hb + (ht - hb) * t, yb + 0.012 + (ys - r - yb - 0.012) * t]); for (const a of range(0.2, 1.25, 6)) half.push([ht - r + Math.cos(a) * r, ys - r + Math.sin(a) * r]);
    const x1 = ht - r + Math.cos(1.25) * r, y1 = ys - r + Math.sin(1.25) * r; for (const t of range(0.14, 1, 6)) half.push([x1 * (1 - t), y1 + (yc - y1) * Math.sin((t * Math.PI) / 2)]);
    const all = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; return all.map(([x, y]) => [x, y, typeof z === "function" ? z(y) : z]);
  };
  const lean = (z0, z1) => (y) => zf + z0 + (z1 - z0) * ((t) => t * t * (3 - 2 * t))(Math.max(0, Math.min(1, (y - 0.69) / 0.155))); // the cap falls back to the bonnet, the sides stand upright
  chrome.push(loft([ring(0.335, 0.352, 0.525, 0.776, 0.792, 0.03, zf - 0.03), ring(0.335, 0.352, 0.525, 0.776, 0.792, 0.03, zf - 0.07), ring(0.338, 0.355, 0.522, 0.78, 0.796, 0.032, zf - 0.076), ring(0.345, 0.362, 0.515, 0.796, 0.815, 0.036, zf - 0.078), ring(0.355, 0.372, 0.507, 0.811, 0.833, 0.04, lean(-0.07, -0.052)), ring(0.362, 0.379, 0.503, 0.82, 0.844, 0.043, lean(-0.055, -0.02)), ring(0.364, 0.382, 0.501, 0.824, 0.849, 0.045, lean(-0.02, 0.05))], 0.5));
  dark.length = 0; add(block(0.7, 0.28, 0.01, 0, 0.66, zf - 0.008), mats.black, false);
  // four bands of five rows of small cells, between bright bars; one upright in the middle
  const mesh = [], top = 0.788, foot = 0.527, band = (top - foot) / 4, half = (y) => 0.336 + ((y - foot) / (top - foot)) * 0.017;
  for (let b = 0; b < 4; b++) for (let r = 0; r < 5; r++) { const y = foot + band * b + (band * r) / 5; if (r) mesh.push(block(half(y) * 2, 0.0046, 0.026, 0, y, zf - 0.043)); else if (b) chrome.push(round(half(y) * 2, 0.0085, 0.02, 0.003, 0, y, zf - 0.062, 1)); }
  for (let k = 1; k <= 16; k++) for (const sd of SIDES) mesh.push(block(0.0026, top - foot, 0.02, sd * k * 0.0205, (top + foot) / 2, zf - 0.039));
  add(mesh, mats.mesh, false); chrome.push(round(0.011, top - foot + 0.006, 0.02, 0.004, 0, (top + foot) / 2, zf - 0.066));
  // small round badge on the cap, and the star on its foot
  { const g = new THREE.CircleGeometry(0.0185, 28); g.rotateY(Math.PI); g.rotateX(0.3); const o = add(g, mats.star, false); o.position.set(0, 0.8205, zf - 0.0795); chrome.push(placed(new THREE.TorusGeometry(0.0195, 0.003, 6, 28).rotateX(0.3), 0, 0.8205, zf - 0.077)); }
  chrome.push(rod(0.03, 0.006, 0, 0.849, zf + 0.008, "y", 24, 0.022), rod(0.021, 0.008, 0, 0.856, zf + 0.008, "y", 20, 0.009), rod(0.0075, 0.014, 0, 0.865, zf + 0.008, "y", 10, 0.005)); { const g = star3(0.038); g.translate(0, 0.908, zf + 0.008); const o = add(g, mats.chrome); o.name = "star"; }
}
