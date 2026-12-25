// Matched bumper, dawn and elevation views of surveyed street walls.
import assert from "node:assert/strict";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";

const [, , manifest, label] = process.argv;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
assert(manifest && slug.test(label ?? ""), "Usage: node test/block.mjs <manifest.json> <label>");
const { name, walls } = JSON.parse(readFileSync(manifest, "utf8"));
assert(typeof name === "string" && slug.test(name), "Invalid block name");
const traceFile="references/"+name+"-traces.json", photoFile="data/raw/references/"+name+"/photos.json";
const traces=existsSync(traceFile)?JSON.parse(readFileSync(traceFile)):[];
const photos=existsSync(photoFile)?JSON.parse(readFileSync(photoFile)):{};
assert(Array.isArray(walls) && walls.length, "The manifest needs at least one wall");
const ids = new Set();
for (const { id, a, b, base } of walls) {
  assert(typeof id === "string" && slug.test(id) && !ids.has(id), "Wall IDs must be unique");
  ids.add(id);
  assert([a, b].every(p => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite)),
    id + " needs two endpoints in game metres");
  assert(Number.isFinite(base), id + " needs an absolute pavement height");
  assert(a[0] !== b[0] || a[1] !== b[1], id + " has zero width");
}

// A left-to-right wall tangent gives a streetward normal in the site's x/z plane.
function axis(a, b) {
  const dx = b[0] - a[0], dz = b[1] - a[1], length = Math.hypot(dx, dz);
  assert(length > 0, "The first and last endpoints need a shared block axis");
  return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, nx: -dz / length, nz: dx / length };
}
const block = axis(walls[0].a, walls.at(-1).b);
const stops = [
  { name: "approach", along: -Math.hypot(walls.at(-1).b[0] - block.x, walls.at(-1).b[1] - block.z) - 15 },
  { name: "alongside", along: 0 },
  { name: "opposite", along: Math.hypot(walls.at(-1).b[0] - block.x, walls.at(-1).b[1] - block.z) + 15 },
].map(({ name, along }) => ({
  name,
  x: block.x + block.nz * along + block.nx * 12,
  z: block.z - block.nx * along + block.nz * 12,
  heading: Math.atan2(-block.nz * along - block.nx * 12, -block.nx * along + block.nz * 12) * 180 / Math.PI,
}));

const dir = "shots/check/" + name + "-" + label;
mkdirSync("shots/check", { recursive: true });
mkdirSync(dir); // Preserve every named capture set, including the baseline.
await offlineGame("high", async (page, readyMs) => {
  const info = await page.evaluate(() => {
    const { R } = window.__rdv;
    R.lockResolution = true;
    const gl = R.renderer.getContext(), ext = gl.getExtension("WEBGL_debug_renderer_info");
    return { width: gl.drawingBufferWidth, height: gl.drawingBufferHeight, quality: R.quality,
      gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), browser: navigator.userAgent };
  });
  assert.equal(info.width, 1280);
  assert.equal(info.height, 720);
  await page.click("[data-view=bumper]");
  await page.click("[data-mode=free]");
  await page.waitForFunction(() => window.__rdv.game.state === "drive");
  await page.keyboard.press("KeyH");
  await page.evaluate(() => {
    const { traffic, life, R } = window.__rdv;
    for (const car of traffic.cars.splice(0)) car.mesh.visible = false;
    life.hide(true);
    R.film.uniforms.grain.value = 0;
  });

  const views=label.startsWith("round")?[]:[...stops];
  if(label==="final"){
    const s=stops[1];
    views.push({...s,name:"clearance",x:s.x+block.nz*5,z:s.z-block.nx*5,heading:s.heading+18});
  }
  for (const stop of views) {
    const result = await page.evaluate(async ({ x, z, heading }) => {
      const { car, props, hero, R } = window.__rdv;
      const th = heading * Math.PI / 180;
      Object.assign(car, { x, z, th, ph: th, v: 0, pitch: 0, shake: 0 });
      props.update(x, z, true);
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const settle = await frame();
      while ((await frame()) - settle < 1600) {}
      const first = await frame();
      let last = first, frames = 0;
      while (last - first < 3000) { last = await frame(); frames++; }
      if (hero.group.visible || Math.hypot(car.x - x, car.z - z) > 0.05) {
        throw Error("Bumper camera moved off mark");
      }
      return { camera: R.camera.position.toArray(), fps: +(1000 * frames / (last - first)).toFixed(1) };
    }, stop);
    Object.assign(stop, result);
    await page.screenshot({ path: dir + "/" + stop.name + ".png" });
    console.log(stop.name, result);
  }

  for (const { id, a, b, base } of walls) {
    const trace=traces.find(t=>t.id===id);
    const source=trace&&photos[id]?.find(p=>p.id.startsWith(trace.picture));
    const wall = { ...axis(a, b), base,source,span:Math.hypot(a[0]-b[0],a[1]-b[1]) };
    await page.evaluate(async ({ x, z, nx, nz }) => {
      const { lookFrom, unproject } = window.__rdv;
      const [lat, lon] = unproject(x + nx * 16, z + nz * 16);
      lookFrom(lat, lon, 1.8, Math.atan2(-nx, nz) * 180 / Math.PI, 28);
      document.querySelector("#flyhelp").style.display = "none";
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      const first = await frame();
      while ((await frame()) - first < 1500) {}
    }, wall);
    await page.screenshot({ path: dir + "/" + id + "-dawn.png" });

    const images = await page.evaluate(({ x, z, nx, nz, base, source, span }) => {
      const { R } = window.__rdv, { camera, scene, renderer } = R;
      const originalFog = scene.fog, originalEnvironment = scene.environmentIntensity;
      const lights = R.csm.lights.map(light => ({ light, color: light.color.clone(), intensity: light.intensity }));
      const render = cam => {
        cam.updateMatrixWorld();
        renderer.setRenderTarget(null);
        renderer.render(scene, cam);
        return renderer.domElement.toDataURL("image/png").split(",")[1];
      };
      const view = (distance, height, pitch) => {
        const cam = camera.clone();
        cam.position.set(x + nx * distance, base + height, z + nz * distance);
        cam.rotation.set(pitch, Math.atan2(nx, nz), 0);
        return cam;
      };
      try {
        scene.fog = null;
        scene.environmentIntensity = 1.4;
        for (const { light } of lights) {
          light.color.setRGB(1, 1, 1);
          light.intensity = 1.6;
        }
        // At 20 px/m, centring 14 m above pavement puts it at row 640.
        const elevation = view(4, 14, 0);
        elevation.projectionMatrix.makeOrthographic(-32, 32, 18, -18, 0.05, 110, renderer.coordinateSystem);
        elevation.projectionMatrixInverse.copy(elevation.projectionMatrix).invert();
        const street = view(20, 1.8, Math.atan2(10 - 1.8, 20));
        street.fov = 60;
        street.updateProjectionMatrix();
        const images={ wall: render(elevation), street: render(street) };
        if(source){
          // Match the flattened panorama's off-axis projection at 20 px/m.
          // Heights are relative to the same assumed 1.8 m camera as elevation.mjs.
          const ref=view(source.d,1.8,0),scale=0.05/source.d,mid=span/2-source.s;
          ref.position.set(source.pos[0],base+1.8,source.pos[1]);
          ref.projectionMatrix.makePerspective((mid-32)*scale,(mid+32)*scale,30.2*scale,-5.8*scale,0.05,110,renderer.coordinateSystem);
          ref.projectionMatrixInverse.copy(ref.projectionMatrix).invert();
          images.reference=render(ref);
        }
        return images;
      } finally {
        scene.fog = originalFog;
        scene.environmentIntensity = originalEnvironment;
        for (const { light, color, intensity } of lights) {
          light.color.copy(color);
          light.intensity = intensity;
        }
      }
    }, wall);
    for (const [view, png] of Object.entries(images)) {
      writeFileSync(dir + "/" + id + "-" + view + ".png", Buffer.from(png, "base64"));
    }
  }
  writeFileSync(dir + "/metrics.json", JSON.stringify({ ...info, readyMs, stops }, null, 2) + "\n");
});
