// How softly the car rides on the real route: how far the body floats, pitches and leans, how hard it is jolted. The test driver goes from start to finish.
// PAGE=_name.html node test/softness.mjs [m/s]
import { offlineGame } from "./offline.mjs";
await offlineGame("low", async (page) => {
  await page.click("[data-mode=guided]"); await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.evaluate((speed) => { const { auto, car, route, ride } = window.__rdv, log = (window.__soft = { z: [], pitch: [], roll: [], jolt: [], pave: 0, n: 0 }), step = ride.step; let vz = 0;
    ride.step = (c, dt, under) => { step(c, dt, under); if (Math.abs(c.v) > 6) { log.n++; if (ride.pave) log.pave++; else { log.z.push(ride.z * 100); log.pitch.push((ride.pitch * 180) / Math.PI); log.roll.push((ride.roll * 180) / Math.PI); log.jolt.push((ride.vz - vz) / dt); } } vz = ride.vz; };
    const [x, z] = route[0], [u, v] = route[4], th = Math.atan2(u - x, z - v); Object.assign(car, { x, z, th, ph: th, prog: 0, v: 0, steer: 0, crashes: 0, lift: 0, shake: 0 }); Object.assign(auto, { on: true, speed, scale: 240, done: false, log: [], stuckAt: -1, stuckT: 0 }); }, +(process.argv[2] || 17));
  await page.waitForFunction(() => window.__rdv.auto.done || window.__rdv.game.t > 1200, { timeout: 120000 });
  console.log(JSON.stringify(await page.evaluate(() => { const s = window.__soft, q = (a) => { const b = a.map(Math.abs).sort((x, y) => x - y), at = (p) => +b[Math.floor((b.length - 1) * p)].toFixed(2); return { half: at(0.5), nineOfTen: at(0.9), most: at(1) }; }; return { steps: s.n, onPavement: s.pave, "float cm": q(s.z), "pitch deg": q(s.pitch), "lean deg": q(s.roll), "jolt m/s2": q(s.jolt), contacts: window.__rdv.auto.log.length }; }), null, 1));
});
