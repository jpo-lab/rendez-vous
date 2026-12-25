// Avenue de l'Opéra trial, seen from the bumper. Usage: node test/avenue.mjs <label> [view ...]   (no view named = all)
// Pictures go to shots/avenue/<label>/. Speed: test/avenue-cost.mjs.
import { mkdirSync } from "node:fs";
import { offlineGame } from "./offline.mjs";
const [label = "latest", ...only] = process.argv.slice(2), dir = `shots/avenue/${label}/`; mkdirSync(dir, { recursive: true });
// name, lat, lon, eye height (m), heading, pitch
const VIEWS = [
  ["south", 48.864461, 2.335004, 0.75, 339, 6],     // the avenue ahead, near Rue de l'Échelle
  ["boutiques", 48.865654, 2.334442, 0.75, 36, 6],  // across to the shops
  ["kerb", 48.8667, 2.3341, 0.75, 350, 4],          // along the shopfronts
  ["corner", 48.867465, 2.33371, 0.75, 311, 8],     // a corner building
  ["garnier", 48.869244, 2.33294, 0.75, 344, 5],    // the opera house
  ["back", 48.868, 2.33347, 0.75, 160, 5],          // looking back towards the Louvre
].filter(([n]) => !only.length || only.includes(n));
await offlineGame("high", async (page) => {
  await page.click("[data-mode=free]"); await page.waitForFunction(() => window.__rdv.game.state === "drive"); await page.keyboard.press("KeyH"); await page.addStyleTag({ content: "#flyhelp,#mute,#sound{display:none!important}" });
  const out = {};
  for (const [name, ...v] of VIEWS) {
    out[name] = await page.evaluate(async ([lat, lon, h, head, pitch]) => {
      const { R, lookFrom } = window.__rdv; R.lockResolution = true; lookFrom(lat, lon, h, head, pitch);
      await new Promise((r) => setTimeout(r, 2500)); return { calls: R.calls, mtris: +(R.tris / 1e6).toFixed(2) };
    }, v);
    await page.screenshot({ path: dir + name + ".png" }); console.log(name, JSON.stringify(out[name]));
  }
});
