// Check both stone piers with deliberate impacts, then drive through all three
// portals in both directions with normal physics.
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";

await offlineGame("low", async page => {
  await page.evaluate(() => window.__rdv.start("Guichets du Louvre"));
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  assert.deepEqual(await page.evaluate(() => {
    const { game, car } = window.__rdv;
    return [game.mode, game.startAt.label, Math.round(car.th*180/Math.PI), car.crashes];
  }), ["free", "Guichets du Louvre", 19, 0]);
  for (const dir of [1,-1]) for (const lane of [dir === 1 ? 5.65 : 4.45,-11.3,0,11.3]) {
    const pier = Math.abs(lane) > 4 && Math.abs(lane) < 7;
    const data = await page.evaluate(async (lane,dir) => {
      const { project, car, props, world } = window.__rdv;
      const [cx,cz] = project(48.86031051, 2.33344618);
      const angle = 19.49*Math.PI/180, u = Math.cos(angle), v = Math.sin(angle);
      const th = angle + (dir < 0 ? Math.PI : 0);
      // Aim at the clear part of a pier so the surveyed street lamps do not mask it.
      const startDistance = 18;
      const x = cx + lane*u - dir*startDistance*v, z = cz + lane*v + dir*startDistance*u;
      Object.assign(car, { x,z,th,ph:th,v:16,steer:0,lift:0,crashes:0,touch:"",shake:0 });
      props.update(x,z,true);
      let gap = Infinity, run = 0;
      const start = performance.now();
      while (run < 36 && !car.crashes && performance.now()-start < 8000) {
        await new Promise(resolve => requestAnimationFrame(resolve));
        run = dir*((car.x-x)*v - (car.z-z)*u);
        for (const s of world.colliders.query(car.x, car.z, 8)) {
          const dx = s.bx-s.ax, dz = s.bz-s.az;
          const t = Math.max(0,Math.min(1, ((car.x-s.ax)*dx+(car.z-s.az)*dz)/(dx*dx+dz*dz || 1)));
          gap = Math.min(gap, Math.hypot(car.x-s.ax-t*dx, car.z-s.az-t*dz)-s.r-0.95);
        }
      }
      return { run:+run.toFixed(2), gap:+gap.toFixed(2), crashes: car.crashes, contact: car.touch };
    }, lane,dir);
    console.log(lane, dir, data);
    if (pier) assert.ok(data.crashes && data.contact.startsWith("b @") && data.run > 6 && data.run < 8);
    else assert.ok(!data.crashes && !data.contact && data.gap > 0.5 && data.run >= 36);
  }
});
