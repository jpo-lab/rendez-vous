// How the car corners, brakes, leans and slides, on a flat empty plane far outside the map. The physics is stepped by hand, 240 times a second.
// node test/handling.mjs [page in dist/] [-n: measure only, no checks]
import assert from "node:assert/strict"; import { offlineGame } from "./offline.mjs";
const page_ = process.argv.slice(2).find((a) => a.endsWith(".html")), only = process.argv.includes("-n");
await offlineGame("low", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
  const r = await page.evaluate(() => {
    const { car, ride, step } = window.__rdv, DT = 1 / 240, G = 9.81, I = (o = {}) => ({ thr: 0, brk: 0, steer: 0, hb: 0, ...o }), deg = (a) => +((a * 180) / Math.PI).toFixed(1), out = {};
    const put = (kmh) => { Object.assign(car, { x: 60000, z: 60000, th: 0, ph: 0, v: 0, w: 0, steer: 0, crashes: 0, gear: 0 }); step(DT, I()); for (let i = 0; i < 240; i++) step(DT, I()); Object.assign(car, { x: 61000, z: 60000, th: 0, ph: 0, v: kmh / 3.6 }); step(DT, I()); };
    const go = (t, inp, each) => { for (let i = 0; i < Math.round(t / DT); i++) { const a = car.ph, v = car.v; step(DT, typeof inp === "function" ? inp(i * DT) : inp); each?.({ t: (i + 1) * DT, ay: (car.v * (car.ph - a)) / DT / G, ax: (car.v - v) / DT / G }); } };
    const hold = (kmh, o) => () => I({ ...o, thr: car.v * 3.6 < kmh ? 1 : 0 });
    out.corner = [20, 30, 40, 50, 70, 90, 120, 160].map((kmh) => { put(kmh); let g = 0, n = 0, s = 0, roll = 0, half = 0; const want = []; go(2.5, hold(kmh, { steer: 1 }), ({ t, ay }) => { want.push(ay); if (t > 1.5) { g += ay; s += Math.abs(car.slip); roll += ride.roll; n++; } }); g /= n; half = want.findIndex((a) => a > g / 2) * DT; return { kmh, g: +g.toFixed(2), radius: +((car.v * car.v) / G / g).toFixed(1), slip: deg(s / n), roll: deg(roll / n), secondsToHalf: +half.toFixed(2), kept: +(car.v * 3.6).toFixed(0) }; });
    out.tap = [50, 90].map((kmh) => { put(kmh); const x = car.x; go(1.2, (t) => ({ ...hold(kmh)(), steer: t < 0.2 ? 1 : 0 })); return { kmh, turned: deg(car.th), aside: +(car.x - x).toFixed(2), slipLeft: deg(car.slip) }; });
    { put(100); let t = 0, x = car.z, dive = 0; while (car.v > 0 && t < 10) { step(DT, I({ brk: 1 })); t += DT; dive = Math.min(dive, ride.pitch); } out.brake100 = { metres: +Math.abs(car.z - x).toFixed(1), seconds: +t.toFixed(2), dive: deg(dive) }; let nod = -1; go(1, I(), () => (nod = Math.max(nod, ride.pitch))); out.brake100.nodAfter = deg(nod); }
    { put(0); let t = 0, sq = 0; while (car.v * 3.6 < 100 && t < 30) { step(DT, I({ thr: 1 })); t += DT; sq = Math.max(sq, ride.pitch); } out.to100 = { seconds: +t.toFixed(2), squat: deg(sq) }; }
    out.brakeInTurn = [50, 90].map((kmh) => { put(kmh); go(0.6, hold(kmh, { steer: 1 })); const a = car.ph, v = car.v; let slip = 0; go(0.5, I({ brk: 1, steer: 1 }), () => (slip = Math.max(slip, Math.abs(car.slip)))); return { kmh, turned: deg(car.ph - a), lost: +((v - car.v) * 3.6).toFixed(0), slip: deg(slip) }; });
    out.handbrake = [40, 60, 90].map((kmh) => { put(kmh); let slip = 0; go(1, I({ hb: 1, steer: 1 }), () => (slip = Math.max(slip, Math.abs(car.slip)))); const turned = deg(car.th), v = car.v * 3.6; let back = null, t0 = 0; go(3, I({ thr: 1 }), ({ t }) => { t0 = t; if (back === null && Math.abs(car.slip) < 0.05) back = t; }); void t0; return { kmh, turned, slip: deg(slip), kmhAfter: +v.toFixed(0), secondsToRecover: back && +back.toFixed(2) }; });
    // keys held to the stop, left and right in turn, foot down: must not spin
    out.slalom = [60, 100, 150].map((kmh) => { put(kmh); let slip = 0, roll = 0; go(8, (t) => ({ ...hold(kmh)(), steer: Math.floor(t / 0.7) % 2 ? -1 : 1 }), () => { slip = Math.max(slip, Math.abs(car.slip)); roll = Math.max(roll, Math.abs(ride.roll)); }); return { kmh, slip: deg(slip), roll: deg(roll) }; });
    { put(8); let a = car.x, m = 0; go(30, hold(8, { steer: 1 }), () => (m = Math.max(m, Math.abs(car.x - a)))); out.turningCircle = +m.toFixed(1); }
    { put(0); go(3, I({ brk: 1, steer: 1 })); out.reverse = { kmh: +(car.v * 3.6).toFixed(1), turned: deg(car.th) }; go(1, I()); }
    return out;
  });
  for (const k in r) if (Array.isArray(r[k])) for (const q of r[k]) console.log(k.padEnd(12), JSON.stringify(q)); else console.log(k.padEnd(12), JSON.stringify(r[k]));
  if (only) return;
  const at = (k, kmh) => r[k].find((q) => q.kmh === kmh);
  for (const q of r.corner) { if (q.kmh >= 50) assert.ok(q.g > 1.2 && q.g < 1.55, "grip in a corner " + JSON.stringify(q)); assert.ok(q.slip < 9 && q.secondsToHalf < 0.3 && (q.kmh > 70 || q.secondsToHalf < 0.18), "slides or answers late " + JSON.stringify(q)); assert.ok(q.roll > 1.5 && q.roll < 6.5 && (q.kmh < 50 || q.roll > 4.8), "lean " + JSON.stringify(q)); }
  assert.ok(at("corner", 30).radius < 10 && at("corner", 40).radius < 13 && r.turningCircle < 11.5, "too wide for the streets of Paris");
  assert.ok(r.brake100.metres < 42 && r.brake100.dive < -2.5 && r.brake100.dive > -5, "braking"); assert.ok(r.to100.seconds < 9.5, "acceleration");
  for (const q of r.handbrake) assert.ok(q.slip > 15 && q.slip < 80 && q.secondsToRecover && q.secondsToRecover < 1.5, "handbrake " + JSON.stringify(q));
  for (const q of r.slalom) assert.ok(q.slip < 10 && q.roll < 9.5, "spins or topples " + JSON.stringify(q)); console.log("handling: all fine");
}, page_);
