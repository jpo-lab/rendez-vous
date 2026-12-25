// Rue Saint-Roch: the Suzuki is there and solid and stands alone, and the dachshund goes to the doorway when a car comes near, then back. Pictures in shots/check/saint-roch/.
// Usage: node test/saint-roch.mjs [high|medium|low]
import { mkdirSync } from "node:fs"; import assert from "node:assert/strict"; import { offlineGame } from "./offline.mjs";
const q = process.argv[2] || "high", dir = "shots/check/saint-roch/"; mkdirSync(dir, { recursive: true });
await offlineGame(q, async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await page.addStyleTag({ content: "#hud,#credits,.credits{display:none!important}" });
  const at = (u, v) => [1609.6 + u * 0.4 + v * 0.9165, 1232.3 - u * 0.9165 + v * 0.4];
  const cars = await page.evaluate(([x, z]) => [...window.__rdv.world.colliders.query(x, z, 6)].filter((s) => s.data === "car" && Math.hypot((s.ax + s.bx) / 2 - x, (s.az + s.bz) / 2 - z) < 5.5).length, at(56.9, -2.55)); console.log("cars standing round the Suzuki's place:", cars); assert.equal(cars, 1);
  const go = (u, v, kmh, turn = 0) => page.evaluate(([[x, z], k, t]) => { const c = window.__rdv.car, th = Math.atan2(-0.4, -0.9165) + t; for (const o of window.__rdv.traffic.cars) if (Math.hypot(o.x - x, o.z - z) < 40) { o.e = null; o.mesh.visible = false; } Object.assign(c, { x, z, th, ph: th, v: k / 3.6, crashes: 0 }); }, [at(u, v), kmh, turn]);
  const dog = () => page.evaluate(() => { const d = window.__rdv.dachshund; return { x: +d.at.x.toFixed(2), z: +d.at.z.toFixed(2), away: d.state.away, sit: +d.state.sit.toFixed(2), seen: d.root.visible }; }), wait = (ms) => new Promise((r) => setTimeout(r, ms));
  await go(71.5, 0.4, 0, 0.3); await wait(1500); const rest = await dog(); console.log("at rest  ", rest); await page.screenshot({ path: dir + q + "-rest.png" }); assert(rest.seen && !rest.away);
  await go(80, 0.2, 45); let far = 0, last; for (let i = 0; i < 14; i++) { await wait(150); last = await dog(); far = Math.max(far, Math.hypot(last.x - rest.x, last.z - rest.z)); if (i === 5) await page.screenshot({ path: dir + q + "-pass.png" }); } console.log("car passes: went", far.toFixed(2), "m", last); assert(far > 0.4);
  await go(78, 0.4, 0); await wait(9000); const back = await dog(); console.log("afterwards", back); assert(Math.hypot(back.x - rest.x, back.z - rest.z) < 0.1);
});
