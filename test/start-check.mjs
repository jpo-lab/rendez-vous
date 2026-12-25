// Do the named free-drive starts (src/starts.js) work? For each: roll on, then drive straight on for a few seconds, report contacts.
// Usage: node test/start-check.mjs ["Jardin des Tuileries" ...]: without a name, every place of the random start, which must also be a street, in the direction of its traffic.   Pictures in shots/check/starts/.
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const names = process.argv.slice(2), dir = "shots/check/starts/"; mkdirSync(dir, { recursive: true }); let bad = 0;
await offlineGame("low", async (page) => {
  await page.screenshot({ path: dir + "title.png" });
  if (!names.length) names.push(...(await page.evaluate(() => window.__rdv.starts.filter((s) => s.draw).map((s) => s.label))));
  for (const n of names) {
    await page.evaluate((n) => { window.__rdv.start(n); window.__rdv.car.touch = ""; }, n); await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 20000 });
    const ahead = await page.evaluate(async () => { // rolling on without a key for two seconds; before it, how far the street is free straight ahead, and whether it is a street one may drive this way
      const { car, game, world, points } = window.__rdv, fx = Math.sin(car.th), fz = -Math.cos(car.th), r = world.nearestRoad(car.x, car.z); let free = 0;
      while (free < 60 && ![...world.colliders.query(car.x + fx * free, car.z + fz * free, 0.95)].some((s) => { if (["tun", "top"].includes(s.data)) return false; const x = car.x + fx * free, z = car.z + fz * free, dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, k = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L)); return Math.hypot(s.ax + dx * k - x, s.az + dz * k - z) < 0.95 + s.r; })) free += 0.5;
      const o = { street: r.road.label, off: +r.d.toFixed(1), half: r.road.w / 2, pavement: world.liftAt(car.x, car.z) > 0, against: points.rules.wrong(car.x, car.z, fx, fz)?.label ?? "", free, kmh: Math.round(car.v * 3.6) };
      await new Promise((r) => setTimeout(r, 2000)); return { ...o, rolled: +Math.hypot(car.x - game.startAt.x, car.z - game.startAt.z).toFixed(1), touchedRolling: car.touch || "" }; });
    await page.screenshot({ path: dir + n.replace(/[^a-z]+/gi, "-") + ".jpg", type: "jpeg", quality: 88 });
    await page.keyboard.down("KeyW"); await new Promise((r) => setTimeout(r, 3500)); await page.keyboard.up("KeyW");
    const o = await page.evaluate(() => { const { car, game } = window.__rdv; return { label: game.startAt?.label, metres: +Math.hypot(car.x - game.startAt.x, car.z - game.startAt.z).toFixed(1), crashes: car.crashes, touch: car.touch || "" }; });
    const wrong = ahead.pavement || ahead.against || ahead.free < 25 || ahead.touchedRolling || o.metres < 10; if (wrong || (o.crashes && process.argv[2])) bad = 1; console.log(wrong ? "WRONG" : "ok", n, JSON.stringify({ ...ahead, ...o }));
  }
});
process.exitCode = bad;
