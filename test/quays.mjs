// The quay walls (src/quay-walls.js): a car cannot leave the street anywhere along them, both ends of the Pont Royal are level and open,
// and nothing on the street side sinks. node test/quays.mjs
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, world, terrain } = window.__rdv; for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const O = [1896.66, 1666.79], EX = [0.9322, 0.362], EZ = [-0.362, 0.9322], at = (u, v) => [O[0] + EX[0] * u + EZ[0] * v, O[1] + EX[1] * u + EZ[1] * v];
    const cross = (a, b, s) => { const dx = b[0] - a[0], dz = b[1] - a[1], ex = s.bx - s.ax, ez = s.bz - s.az, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-9) return false; const t = ((s.ax - a[0]) * ez - (s.az - a[1]) * ex) / den, w = ((s.ax - a[0]) * dz - (s.az - a[1]) * dx) / den; return t >= 0 && t <= 1 && w >= 0 && w <= 1; };
    const blocked = (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (const s of world.colliders.query(m[0], m[1], Math.hypot(b[0] - a[0], b[1] - a[1]) / 2 + 30)) if (cross(a, b, s)) return true; return false; };
    // look for the drop from the street to the low quay, then ask whether something stands in the way
    const open = [], decks = [[-1230, -1172], [-808, -777], [-384, -343], [-167, -104], [205, 232]]; let drops = 0;
    for (const [v0, v1] of [[100, 205], [345, 262]]) for (let u = -1165; u < 345; u += 3) { if (decks.some(([a, b]) => u > a && u < b) || (v0 > 300 && u > -400 && u < -355)) continue; const st = Math.sign(v1 - v0) * 0.5; let y = null, edge = null;
      for (let v = v0; st > 0 ? v < v1 : v > v1; v += st) { const h = terrain(...at(u, v)); if (y !== null && y - h > 2) { edge = v; break; } y = h; } if (edge === null) continue; drops++; if (!blocked(at(u, edge - Math.sign(st) * 3), at(u, edge + Math.sign(st) * 1.5))) open.push([u, +edge.toFixed(1)]); }
    // height along the way over each bridge and round each corner of the bridgeheads: no step above 12 cm in half a metre
    const steps = {}; for (const [k, pts] of Object.entries({ royal: [[-363, 168], [-365, 192], [-370, 248], [-376, 304], [-380, 330]], northWest: [[-420, 160], [-385, 170], [-370, 180], [-366, 196]], northEast: [[-300, 172], [-345, 172], [-359, 180], [-364, 196]], southWest: [[-420, 325], [-392, 322], [-380, 312], [-376, 300]], southEast: [[-330, 328], [-360, 326], [-371, 312], [-374, 300]], carrousel: [[-135, 160], [-135, 180], [-135, 188], [-134, 250], [-133, 314], [-133, 335]] })) { let y = null, m = 0, w = null; for (let i = 0; i + 1 < pts.length; i++) { const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]), n = Math.ceil(l * 2); for (let j = 0; j <= n; j++) { const u = pts[i][0] + ((pts[i + 1][0] - pts[i][0]) * j) / n, v = pts[i][1] + ((pts[i + 1][1] - pts[i][1]) * j) / n, h = terrain(...at(u, v)); if (y !== null && Math.abs(h - y) > m) { m = Math.abs(h - y); w = [Math.round(u), Math.round(v)]; } y = h; } } steps[k] = [+m.toFixed(3), w]; }
    // and really drive: over the bridge both ways, and against the parapets
    const push = async (a, b, kmh = 32) => { const [x, z] = at(...a), [p, q] = at(...b), th = Math.atan2(p - x, -(q - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 }); const t0 = performance.now(); while (performance.now() - t0 < 6000 && !car.crashes && Math.hypot(car.x - p, car.z - q) > 2) { car.v = kmh / 3.6; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 25)); } return { hit: car.crashes, touch: car.touch, left: +Math.hypot(car.x - p, car.z - q).toFixed(1), y: +terrain(car.x, car.z).toFixed(1) }; };
    const over = {}, stop = {};
    for (const [k, a, b] of [["royal 1", [-360, 172], [-364, 192]], ["royal 2", [-367, 192], [-370, 225]], ["royal 3", [-372, 285], [-378, 312]], ["royal 4", [-376, 312], [-368, 285]]]) over[k] = await push(a, b);
    for (const [k, a, b] of [["west of the Pont Royal", [-420, 168], [-424, 190]], ["west splay", [-374, 180], [-388, 194]], ["east splay", [-356, 180], [-342, 196]], ["quay below the Louvre", [-250, 174], [-250, 192]], ["Carrousel, north-west", [-160, 180], [-160, 196]], ["south, Voltaire", [-300, 326], [-300, 306]], ["south, Orsay", [-560, 303], [-558, 284]], ["Tuileries quay", [-700, 144], [-700, 160]]]) stop[k] = await push(a, b);
    return { drops, open, steps, over, stop };
  });
  console.log(JSON.stringify(out, null, 0));
  assert.ok(out.drops > 500, "too few stretches found: " + out.drops); assert.deepEqual(out.open, [], "the car can leave the street");
  for (const [k, [m, w]] of Object.entries(out.steps)) assert.ok(m <= 0.12, `${k}: a step of ${m} m at ${w}`);
  for (const [k, r] of Object.entries(out.over)) assert.equal(r.hit, 0, k + " is blocked by " + r.touch);
  for (const [k, r] of Object.entries(out.stop)) { assert.ok(r.hit > 0, k + ": the car was not stopped"); assert.ok(r.y > 33, k + ": the car is at the water, height " + r.y); }
});
