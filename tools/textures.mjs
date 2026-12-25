// Downloads photo-scanned materials from Poly Haven (CC0, public domain) into data/raw/tex/, then shrinks them into
// data/tex/*.jpg for the game. Usage: node tools/textures.mjs [name ...]   (no name = all)
import { writeFileSync, existsSync, mkdirSync } from "fs";
import { execFileSync } from "child_process";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url)), RAW = root + "data/raw/tex/", OUT = root + "data/tex/";
mkdirSync(RAW, { recursive: true }); mkdirSync(OUT, { recursive: true });
// name in the game: [Poly Haven id, size in the game (px)]
export const SETS = {
  asphalt: ["asphalt_pit_lane", 1024], sidewalk: ["asphalt_04", 1024], setts: ["cobblestone_square", 1024], slabs: ["granite_tile_04", 512],
  blocks: ["concrete_pavement", 512], plaster: ["grey_plaster", 512], grass: ["leafy_grass", 512], gravel: ["gravel_floor", 1024], bark: ["bark_platanus", 512],
};
const MAPS = { Diffuse: "col", nor_gl: "nor", Rough: "rough" };
const only = process.argv.slice(2), UA = { "User-Agent": "texture-fetch/1.0" };
for (const [name, [id, px]] of Object.entries(SETS)) {
  if (only.length && !only.includes(name)) continue;
  const files = await (await fetch("https://api.polyhaven.com/files/" + id, { headers: UA })).json();
  for (const [key, short] of Object.entries(MAPS)) {
    const src = RAW + `${id}_${short}_2k.jpg`;
    if (!existsSync(src)) {
      const u = files[key]?.["2k"]?.jpg?.url; if (!u) { console.log("no", key, "for", id); continue; }
      writeFileSync(src, Buffer.from(await (await fetch(u, { headers: UA })).arrayBuffer()));
    }
    // macOS 'sips' resizes and re-encodes the JPEG
    const n = short === "rough" ? px / 2 : px, q = short === "col" ? "80" : short === "nor" ? "72" : "60";
    execFileSync("sips", ["-s", "format", "jpeg", "-s", "formatOptions", q, "-z", String(n), String(n), src, "--out", OUT + `${name}_${short}.jpg`], { stdio: "ignore" });
  }
  console.log(name, "<-", id);
}
