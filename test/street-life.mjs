// Pictures of the people and animals of the morning (src/people.js, src/life.js), one of each kind, close by.
// [PAGE=_x.html] node test/street-life.mjs <label> [kind ...]   kinds: walk mate stand dog jog sw rider sky crowd   -> shots/check/<label>/
import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs";
const [label = "life", ...only] = process.argv.slice(2), out = `shots/check/${label}/`; mkdirSync(out, { recursive: true });
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await page.addStyleTag({ content: "#hud,#flyhelp{display:none!important}" });
  const at = process.env.AT ? process.env.AT.split(" ").map(Number) : [48.8672, 2.3345];
  await page.evaluate(([la, lo]) => { const R = window.__rdv, [x, z] = R.project(la, lo); Object.assign(R.car, { x, z, v: 0 }); }, at); await new Promise((r) => setTimeout(r, 2500));
  console.log(JSON.stringify(await page.evaluate(() => window.__rdv.life.counts())));
  for (const kind of only.length ? only : ["walk", "mate", "stand", "dog", "jog", "sw", "rider", "crowd", "leaf", "sky"]) {
    const ok = await page.evaluate(async (kind) => {
      const R = window.__rdv, L = R.life, wait = (ms) => new Promise((r) => setTimeout(r, ms)), look = (x, z, h, tx, tz, p) => { const [la, lo] = R.unproject(x, z); R.lookFrom(la, lo, h, (Math.atan2(tx - x, -(tz - z)) * 180) / Math.PI, p); };
      if (kind === "sky") { const q = L.sky.find((s) => s.on); look(R.car.x, R.car.z, 1.6, q.x, q.z, 22); await wait(500); return 1; }
      if (kind === "leaf") { const f = L.leaves.filter((q) => q.on).sort((a, b) => Math.hypot(a.x - R.car.x, a.z - R.car.z) - Math.hypot(b.x - R.car.x, b.z - R.car.z))[0]; look(f.x + 1.6, f.z + 1.2, 0.5, f.x, f.z, -14); await wait(400); return 1; }
      if (kind === "crowd") { const p = L.people.find((q) => q.on && q.mate && !q.stand) ?? L.people[0], n = p.s.data; look(p.x + n.nx * 9, p.z + n.nz * 9, 1.5, p.x + n.nz * 14, p.z - n.nx * 14, -3); await wait(900); return 1; }
      let p = null; for (let i = 0; i < 60 && !p; i++) { p = (kind === "rider" ? L.riders : L.people).find((q) => q.on && q.x !== undefined && Math.hypot(q.x - R.car.x, q.z - R.car.z) < 150 && (kind === "rider" || (kind === "walk" ? !q.sw && !q.jog && !q.dog && !q.stand && !q.mate : q[kind]))); if (!p) await wait(500); }
      if (!p) return 0; const n = p.s.data, sx = -n.nz * p.dir, sz = n.nx * p.dir, e = kind === "rider" ? 1.2 : 0.35; // a little ahead of them, from the road
      const go = () => { const f = [-Math.sin(p.yaw), -Math.cos(p.yaw)], v = p.stand || p.sw ? 0 : p.speed * e; look(p.x + n.nx * 3.4 + f[0] * (1.4 + v), p.z + n.nz * 3.4 + f[1] * (1.4 + v), 1.25, p.x + f[0] * v, p.z + f[1] * v, -5); }; go(); await wait(500); go(); await wait(e * 1000); return 1;
    }, kind);
    if (!ok) { console.log(kind, "none near"); continue; } await page.screenshot({ path: `${out}${kind}.jpg`, type: "jpeg", quality: 88 }); console.log(kind);
  }
});
