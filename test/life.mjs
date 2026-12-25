// Checks the dawn life (src/life.js): how many people, sweepers and pigeon flocks are around; drives straight at
// five pedestrians and reports how close the car body came (must stay above 1.5 m); drives at a flock and checks it
// took off; saves screenshots of a sweeper, a walker, pigeons in flight and the gutter water.
// Usage: node test/life.mjs [lat lon]   (default: Avenue de l'Opéra)
import puppeteer from "puppeteer-core";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const [lat = 48.8672, lon = 2.3345] = process.argv.slice(2).map(Number);
const browser = await puppeteer.launch({ executablePath: "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: "new", protocolTimeout: 240000, args: ["--no-sandbox", "--use-angle=metal", "--enable-gpu", "--window-size=1280,720"] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
page.on("pageerror", (e) => console.log("pageerror: " + e.message));
await page.goto("file://" + root + "dist/" + (process.env.PAGE || "rendez-vous.html") + "?q=high");
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
await page.click('[data-mode="free"]');
await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 30000 });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await page.evaluate(([lat, lon]) => { const R = window.__rdv, [x, z] = R.project(lat, lon); Object.assign(R.car, { x, z, v: 0 }); }, [lat, lon]);
await wait(2500);
console.log("around the car:", JSON.stringify(await page.evaluate(() => window.__rdv.life.counts())));

// drive at people: start 14 m out in the road, head straight at them at 45 km/h
const dodge = await page.evaluate(async () => {
  const R = window.__rdv, car = R.car, L = R.life, out = [];
  const walkers = L.people.filter((p) => p.on && !p.sw && p.x !== undefined && Math.hypot(p.x - car.x, p.z - car.z) < 120).slice(0, 5);
  for (const p of walkers) {
    const n = p.s.data, sx = p.x + n.nx * 14, sz = p.z + n.nz * 14, th = Math.atan2(-n.nx, n.nz);
    Object.assign(car, { x: sx, z: sz, th, ph: th, v: 12.5 });
    let min = 1e9; const t0 = performance.now();
    while (performance.now() - t0 < 2200) {
      car.th = th; car.ph = th; if (car.v > 1) car.v = 12.5;
      const fx = Math.sin(car.th), fz = -Math.cos(car.th), rx = p.x - car.x, rz = p.z - car.z, a = Math.max(-2.2, Math.min(2.2, rx * fx + rz * fz));
      min = Math.min(min, Math.hypot(rx - fx * a, rz - fz * a));
      await new Promise((r) => requestAnimationFrame(r));
    }
    out.push(+min.toFixed(2));
  }
  car.v = 0; return out;
});
console.log("closest approach to each pedestrian (m, car centre line):", JSON.stringify(dodge), dodge.every((d) => d > 1.5) ? "OK" : "TOO CLOSE");

// a sweeper, seen from the road
const sw = await page.evaluate(() => { const R = window.__rdv, p = R.life.people.find((q) => q.on && q.sw && q.x !== undefined); if (!p) return null; const n = p.s.data;
  const [la, lo] = R.unproject(p.x + n.nx * 5, p.z + n.nz * 5); return [la, lo, (Math.atan2(-n.nx, n.nz) * 180) / Math.PI]; });
if (sw) { await page.evaluate((v) => window.__rdv.lookFrom(v[0], v[1], 1.6, v[2], -8), sw); await page.evaluate(() => (document.getElementById("flyhelp").style.display = "none")); await wait(1200); await page.screenshot({ path: root + "shots/life-sweeper.png" }); console.log("shots/life-sweeper.png"); }
else console.log("no sweeper near");
// a walker
const wk = await page.evaluate(() => { const R = window.__rdv, p = R.life.people.find((q) => q.on && !q.sw && q.x !== undefined); if (!p) return null; const n = p.s.data;
  const [la, lo] = R.unproject(p.x + n.nx * 6, p.z + n.nz * 6); return [la, lo, (Math.atan2(-n.nx, n.nz) * 180) / Math.PI]; });
if (wk) { await page.evaluate((v) => window.__rdv.lookFrom(v[0], v[1], 1.6, v[2], -4), wk); await wait(1200); await page.screenshot({ path: root + "shots/life-walker.png" }); console.log("shots/life-walker.png"); }

// pigeons: back to driving, at a flock
await page.keyboard.press("KeyF"); await wait(500);
console.log("state:", await page.evaluate(() => window.__rdv.game.state));
const fl = await page.evaluate(async () => {
  const R = window.__rdv, car = R.car, tried = []; let r = "no flock";
  for (const f of R.life.flocks.filter((q) => q.on && !q.fly)) { // flocks stand at random: when something blocks the way to one, try the next
  // along the street: 2.5 m out from the flock's kerb, 35 m back, heading past the flock
  const s = f.s, n = s.data, tx = (s.bx - s.ax) / n.len, tz = (s.bz - s.az) / n.len, th = Math.atan2(tx, -tz), px = f.x + n.nx * 6, pz = f.z + n.nz * 6;
  Object.assign(car, { x: px - tx * 35, z: pz - tz * 35, th, ph: th, v: 10 });
  const t0 = performance.now(); while (performance.now() - t0 < 1500 && !f.fly) { car.th = th; car.ph = th; if (car.v > 1) car.v = 10; await new Promise((r) => requestAnimationFrame(r)); }
  r = f.fly ? "took off at " + Math.hypot(f.x - car.x, f.z - car.z).toFixed(1) + " m" : "did NOT take off (car " + Math.hypot(f.x - car.x, f.z - car.z).toFixed(1) + " m away, " + car.v.toFixed(1) + " m/s, crashes " + car.crashes + ")"; car.v = 0; if (f.fly) break; tried.push(r);
  }
  return r + (tried.length ? ` (after ${tried.length} blocked or missed)` : "");
});
console.log("flock:", fl);
await wait(450); await page.screenshot({ path: root + "shots/life-pigeons.png" }); console.log("shots/life-pigeons.png");
await browser.close(); process.exit(0);
