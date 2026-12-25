// Rue de Rivoli, arcades and Louvre front. Usage: node test/rivoli.mjs <label> [view ...]   Pictures: shots/rivoli/<label>/
// Own views: "name,s,t,height,heading,pitch" with s metres eastwards from the west end of the arcades, t metres south of the middle of the street.
import { mkdirSync } from "node:fs"; import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2), dir = `shots/rivoli/${label}/`; mkdirSync(dir, { recursive: true });
const VIEWS = [["guichet", 852, 9, 1.2, 296, 7], ["crossing-w", 838, 0, 0.9, 292, 6], ["crossing-e", 838, 0, 0.9, 118, 6], ["arcade", 770, 2, 1.2, 330, 12], ["palace", 790, -3, 1.2, 165, 16], ["rohan", 838, -30, 1.2, 206, 10], ["pyramides", 590, -3, 1.2, 116, 6], ["regina", 580, 4, 1.4, 10, 12], ["tuileries", 200, 0, 1.2, 296, 6], ["concorde", -100, 4, 1.2, 100, 8], ["antiquaires", 1040, 2, 1.2, 330, 12], ["above", 800, 80, 45, 330, -14], ["richelieu", 960, -4, 1.2, 160, 18]];
const own = only.filter((o) => o.includes(",")).map((o) => o.split(",").map((v, i) => (i ? +v : v))), list = own.length ? own : VIEWS.filter(([n]) => !only.length || only.includes(n));
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await page.addStyleTag({ content: "#flyhelp,#mute,#hud,#sound{display:none!important}" });
  for (const [n, s, t, h, head, pitch] of list) {
    const r = await page.evaluate(async (s, t, h, head, pitch) => { const { R, lookFrom, project } = window.__rdv; R.lockResolution = true;
      const x = 1104 + 0.8985 * s - 0.439 * t, z = 1107 + 0.439 * s + 0.8985 * t, o = project(48.862, 2.333), a = project(48.863, 2.333), b = project(48.862, 2.334), A = [a[0] - o[0], a[1] - o[1]], B = [b[0] - o[0], b[1] - o[1]], d = A[0] * B[1] - A[1] * B[0], X = x - o[0], Z = z - o[1];
      lookFrom(48.862 + ((X * B[1] - Z * B[0]) / d) * 0.001, 2.333 + ((A[0] * Z - A[1] * X) / d) * 0.001, h, head, pitch); await new Promise((r) => setTimeout(r, 1300)); return `${R.calls} calls ${(R.tris / 1e6).toFixed(2)} M triangles`; }, s, t, h, head, pitch);
    await page.screenshot({ path: `${dir}${n}.png` }); console.log(n, r);
  }
});
