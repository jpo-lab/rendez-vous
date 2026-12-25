// Fixed car positions, in degrees clockwise from north. Use the real front bumper camera.
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import { offlineGame } from "./offline.mjs";

import { garnier, stops as routeViews } from "./route-views.mjs";
const stops = [...routeViews];
if (process.argv.includes("--louvre")) {
  const original = stops.find(stop => stop.name === "louvre");
  stops.splice(0, stops.length, original,
    { name: "bridge", lat: 48.85995448, lon: 2.33325512, heading: 19.49 },
    { name: "vault", lat: 48.86021816, lon: 2.33355570, heading: 19.49 },
    { name: "courtyard", lat: 48.86060720, lon: 2.33360540, heading: 199.49 },
    { name: "southbound", lat: 48.86047247, lon: 2.33369217, heading: 199.49 });
}
if (process.argv.includes("--opera")) {
  stops.splice(0, stops.length,
    { name: "rohan", lat: 48.862790, lon: 2.335303, heading: 23 },
    { name: "rohan-west", lat: 48.862949, lon: 2.335409, heading: 304 },
    { name: "rohan-east", lat: 48.862960, lon: 2.335413, heading: 107 },
    { name: "rivoli", lat: 48.863135, lon: 2.335531, heading: 187 },
    { name: "theatre", lat: 48.863592, lon: 2.33535, heading: 344 },
    { name: "opera", lat: 48.864461, lon: 2.335004, heading: 339 },
    { name: "boutiques", lat: 48.865654, lon: 2.334442, heading: 36 },
    { name: "corner", lat: 48.867465, lon: 2.33371, heading: 311 },
    garnier);
}
if (process.argv.includes("--voltaire")) {
  stops.splice(0, stops.length,
    { name: "toward-bac", lat: 48.858717, lon: 2.331871, heading: 282 },
    { name: "voltaire", lat: 48.858832, lon: 2.331527, heading: 155 },
    { name: "toward-conti", lat: 48.858915, lon: 2.331278, heading: 132 });
}
if (process.argv.includes("--quay-ends")) {
  stops.splice(0, stops.length,
    {name:"east-approach",lat:48.85857661,lon:2.33226020,heading:281},
    {name:"nine",lat:48.85866218,lon:2.33200499,heading:235},
    {name:"seventeen",lat:48.85884579,lon:2.33146126,heading:178},
    {name:"west-approach",lat:48.85893261,lon:2.33120703,heading:134});
}
const label = process.argv[2] || "latest";
assert.match(label, /^[a-zA-Z0-9_-]+$/);
mkdirSync("shots/comparisons", { recursive: true });
const dir = "shots/comparisons/" + label;
mkdirSync(dir, { recursive: label === "latest" }); // preserve every named set
await offlineGame("high", async (page, readyMs) => {
  const info = await page.evaluate(() => {
    const { R } = window.__rdv;
    R.lockResolution = true;
    const gl = R.renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info");
    return { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, quality: R.quality,
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), browser: navigator.userAgent };
  });
  assert.equal(info.width, 1280);
  await page.click("[data-view=bumper]");
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  // A passing vehicle can push a stationary car off its mark. Keep parked
  // cars, but clear moving traffic in this isolated architectural comparison.
  if (process.argv.includes("--opera") || process.argv.includes("--voltaire") || process.argv.includes("--quay-ends")) await page.evaluate(() => {
    for (const car of window.__rdv.traffic.cars.splice(0)) car.mesh.visible = false;
  });
  await page.keyboard.press("KeyH");
  for (const stop of stops) {
    const result = await page.evaluate(async ({ lat, lon, heading }) => {
      const { car, project, props, hero, R } = window.__rdv;
      const [x, z] = project(lat, lon), th = heading * Math.PI / 180;
      Object.assign(car, { x, z, th, ph: th, v: 0, pitch: 0, shake: 0 });
      props.update(x, z, true);
      // Let shadows, exposure and streamed props settle. Count wall-clock frames, since game time is capped.
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const start = await frame();
      while ((await frame()) - start < 3000) {}
      const first = await frame();
      let last = first, frames = 0;
      while (last - first < 3000) { last = await frame(); frames++; }
      if (hero.group.visible || Math.hypot(car.x - x, car.z - z) > 0.05) throw Error("Camera moved off mark");
      return { camera: R.camera.position.toArray(), fps: +(1000 * frames / (last - first)).toFixed(1) };
    }, stop);
    Object.assign(stop, result);
    await page.screenshot({ path: dir + "/" + stop.name + ".png" });
    console.log(stop.name, result);
  }
  writeFileSync(dir + "/metrics.json", JSON.stringify({ ...info, readyMs, stops }, null, 2) + "\n");
});
