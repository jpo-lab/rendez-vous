// The Moulin Rouge, the metro stairs and the fountain of Place Pigalle must stop a car, and leave the timed route clear. The sails must turn. Run alone.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  const out = await page.evaluate(async () => {
    const { car, traffic, route, R } = window.__rdv, C = 0.9461, S = 0.3239, w = (q, p) => [1634 + C * q - S * p, -906 + S * q + C * p];
    for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
    const push = async (from, to) => { const [x, z] = from, [u, v] = to, th = Math.atan2(u - x, -(v - z)); Object.assign(car, { x, z, th, ph: th, v: 0, steer: 0, crashes: 0 });
      const t0 = performance.now(); while (performance.now() - t0 < 5000 && !car.crashes && Math.hypot(car.x - u, car.z - v) > 2) { car.v = 9; car.th = car.ph = th; await new Promise((r) => setTimeout(r, 25)); }
      return { crashes: car.crashes, touch: car.touch, left: +Math.hypot(car.x - u, car.z - v).toFixed(1) }; };
    const stop = { hall: await push(w(-5, 15), w(-5, 0)), tub: await push(w(4.6, 17), w(4.6, 5)), drum: await push(w(15.5, 16), w(15.5, 4)), tickets: await push(w(21.6, 15), w(21.6, 2)), guimardMouth: await push([2041, -699.1], [2052, -696.6]), guimardBack: await push([2066, -693.3], [2052, -696.6]), nordSud: await push([1998.5, -709], [1998.2, -717]), third: await push([2032, -708], [2022, -710.4]), fountain: await push([2011, -683], [1999, -683]) };
    const pass = {}, P = route.filter(([x, z]) => Math.hypot(x - 1650, z + 890) < 95 || Math.hypot(x - 2022, z + 697) < 60); let hits = 0, legs = 0;
    for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]); if (l < 3 || l > 60) continue; legs++; const r = await push(P[i], P[i + 1]); if (r.crashes) { hits++; pass["leg" + i] = { ...r, from: P[i].map(Math.round) }; } }
    let sails = null; R.scene.traverse((o) => { if (o.type === "Group" && o.children[0]?.type === "Group" && Math.hypot(o.position.x - 1632.5, o.position.z + 901.5) < 1) sails = o.children[0]; });
    Object.assign(car, { x: 1650, z: -883, v: 0 }); await new Promise((r) => setTimeout(r, 300)); const a = sails?.rotation.z; await new Promise((r) => setTimeout(r, 1000)); const turn = sails ? +((((a - sails.rotation.z) * 180) / Math.PI + 360) % 360).toFixed(0) : null;
    return { stop, pass, legs, hits, turn };
  });
  console.log(JSON.stringify(out));
  for (const [k, r] of Object.entries(out.stop)) assert.ok(r.crashes > 0, k + " did not stop the car");
  for (const [k, r] of Object.entries(out.pass)) assert.equal(r.crashes, 0, k + " is blocked");
  assert.ok(out.legs > 10, "too few route legs tested"); assert.ok(out.turn > 10 && out.turn < 45, "the sails do not turn as set: " + out.turn);
});
