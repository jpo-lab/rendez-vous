// Builds dist/rendez-vous.html (the game) and dist/paris-data.js (the baked map of Paris).
import { build } from "esbuild";
import { readFileSync, writeFileSync, existsSync, mkdirSync, statSync, readdirSync } from "fs";

mkdirSync("dist", { recursive: true });
const r = await build({ entryPoints: ["src/main.js"], bundle: true, minify: !process.argv.includes("--debug"), format: "iife", write: false, target: "es2022", loader: { ".png": "dataurl" } });
const js = r.outputFiles[0].text.replace(/<\/script/g, "<\\/script");
// The map: gzipped JSON from tools/bake.mjs, wrapped as a script so the page also works when opened from disk.
const src = "data/paris.json.gz", dst = "dist/paris-data.js";
if (!existsSync(src)) console.log("WARNING: data/paris.json.gz is missing. Run: node tools/fetch.mjs && node tools/bake.mjs");
else if (!existsSync(dst) || statSync(dst).mtimeMs < statSync(src).mtimeMs) {
  writeFileSync(dst, 'window.RDV_DATA="' + readFileSync(src).toString("base64") + '";\n');
  console.log("built dist/paris-data.js", (statSync(dst).size / 1048576).toFixed(1) + " MB");
}

// Photo-scanned materials (Poly Haven, CC0) from tools/textures.mjs, also wrapped as a script.
if (existsSync("data/tex")) {
  const tex = {}; for (const f of readdirSync("data/tex").filter((f) => f.endsWith(".jpg")).sort()) tex[f.slice(0, -4)] = readFileSync("data/tex/" + f).toString("base64");
  writeFileSync("dist/textures.js", "window.RDV_TEX=" + JSON.stringify(tex) + ";\n");
  console.log("built dist/textures.js", (statSync("dist/textures.js").size / 1048576).toFixed(1) + " MB");
} else console.log("no data/tex: the game will use painted textures. Run: node tools/textures.mjs");

// The page, last: it carries the sizes of the two files beside it, for the loading bar of the online version.
const files = ["textures.js", "paris-data.js"].filter((f) => existsSync("dist/" + f)).map((name) => ({ name, bytes: statSync("dist/" + name).size }));
// Title lettering, embedded so the page still works offline (Libertinus Sans, SIL Open Font License, assets/fonts/).
const fonts = [["Regular", 400], ["Bold", 700]].map(([f, w]) => `  @font-face{font-family:"Libertinus Sans";font-weight:${w};src:url(data:font/woff2;base64,${readFileSync(`assets/fonts/LibertinusSans-${f}.woff2`).toString("base64")}) format("woff2")}`).join("\n");
const out = readFileSync("template.html", "utf8").replace("/*FONTS*/", () => fonts).replace("/*STILL*/", () => "data:image/jpeg;base64," + readFileSync("assets/start.jpg").toString("base64")) /* the tunnel, while the city loads: node test/start.mjs still */.replace("/*FILES*/", () => JSON.stringify(files)).split("/*BUNDLE*/").join(js);
const page = process.argv.find((a) => a.startsWith("--page="))?.slice(7) || "rendez-vous.html"; // another name for a trial beside the game
writeFileSync("dist/" + page, out);
console.log("built dist/" + page, (out.length / 1024).toFixed(0) + " KB");
