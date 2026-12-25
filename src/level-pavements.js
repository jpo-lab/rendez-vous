// The survey's ground heights stand 4 m apart. Along the river front of the Louvre they run across the foot of the wall: the quay lies up to 4 m
// above the courts behind the gallery, so the pavement sank towards the building. Photos of May 2025 (Panoramax 38dedfa9, 46d72d45) show it level.
// Here every point between the kerb and 6 m inside the wall takes the height of the roadway beside it. The archways (u -164 to -108) keep their slope.
// u, v: the palace's own axes, metres along and towards the river, as in src/louvre.js.
import { fillWells } from "./opera-metro.js";
const O = [1896.66, 1666.79], EX = [0.9322, 0.362], EZ = [-0.362, 0.9322];
const xz = (u, v) => [O[0] + EX[0] * u + EZ[0] * v, O[1] + EX[1] * u + EZ[1] * v];
const uv = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * EX[0] + b * EX[1], a * EZ[0] + b * EZ[1]]; };
const line = (P, u) => { let i = 1; while (i < P.length - 1 && P[i][0] < u) i++; const [a, b] = [P[i - 1], P[i]], t = Math.max(0, Math.min(1, (u - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * t; };
const PARTS = [ // from, to, the wall [u, v], where the roadway is level
  { u0: -381, u1: -349.5, wall: [[-381, 157], [-349, 157.3]], road: 162 },
  { u0: -349.5, u1: -166, wall: [[-349, 149.2], [-264, 146.8], [-194, 144.6], [-166, 145.6]], road: 162 },
  { u0: -108, u1: 60, wall: [[-108, 144], [-2, 139.4], [60, 138]], road: 151 },
];
export function levelPavements(edit, ground) { // edit(x0, x1, z0, z1, fn): fn(x, z, h) returns the new height of a survey point
  for (const p of PARTS) {
    const road = []; for (let u = p.u0 - 4; u <= p.u1 + 4; u += 2) { let h = 0; for (const d of [-4, -2, 0, 2, 4]) h += ground(...xz(u + d, p.road)) / 5; road.push([u, h]); }
    const C = [[p.u0, 125], [p.u1, 125], [p.u0, p.road], [p.u1, p.road]].map((q) => xz(...q)), xs = C.map((q) => q[0]), zs = C.map((q) => q[1]);
    edit(Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs), (x, z, h) => { const [u, v] = uv(x, z); return u < p.u0 || u > p.u1 || v > p.road || v < line(p.wall, u) - 6 ? h : Math.max(h, line(road, u)); });
  }
  fillWells(edit, ground); // the metro stairs of Place de l'Opéra
}
// The surveyed pavement ends up to 2 m short of the wall; the bare ground showed there as a sunken strip. One outline per part, along the foot of the wall.
// The third outline fills the paving round the two lions of the Porte des Lions.
export const frontStrips = () => [...PARTS.map(({ u0, u1, wall }) => { const U = [u0, ...wall.map((p) => p[0]).filter((u) => u > u0 && u < u1), u1]; return [...U.map((u) => xz(u, line(wall, u) - 0.3)), ...U.reverse().map((u) => xz(u, line(wall, u) + 2.6))]; }), [[-285, 146.9], [-257, 146.3], [-257, 153], [-285, 153.6]].map((q) => xz(...q))];
// The survey's private edges round the fence and the lions became garden walls there. Real: only the fence and the pedestals, drawn by src/louvre-quay.js.
export const frontEdge = (x, z) => { if (Math.abs(x - O[0]) > 420 || Math.abs(z - O[1]) > 260) return false; const [u, v] = uv(x, z); return PARTS.some((p) => { const d = v - line(p.wall, u); return u > p.u0 && u < p.u1 && d > -1 && d < 5; }); };
