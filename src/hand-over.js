// Once the graphics card holds a painted or scanned picture, the page's own copy is dead weight: some 600 MB for the whole city.
// This sends every picture over while the title is showing, then lets the originals go.
import * as THREE from "three";

const pause = () => new Promise((r) => setTimeout(r, 0));

// Every texture the scene can draw with: those in the materials' own slots, and those handed to a shader by hand.
function pictures(renderer, scene) {
  const out = new Map(), seen = new Set(), add = (t, slot) => { if (t && t.isTexture && !t.isRenderTargetTexture && !t.isDepthTexture && !out.has(t)) out.set(t, slot); };
  scene.traverse((o) => {
    for (const m of [o.material, o.customDepthMaterial].flat()) {
      if (!m || seen.has(m)) continue; seen.add(m);
      for (const [slot, v] of Object.entries(m)) add(v, slot);
      for (const u of [m.uniforms, renderer.properties.get(m).uniforms]) for (const v of Object.values(u || {})) add(v && v.value, "");
    }
  });
  return out;
}

// Weaker computers get smaller pictures, a quarter of the memory each: on Low all the large ones, on Medium only lit windows and gloss.
const LARGE = 1024, SMALLER = { low: () => true, medium: (slot) => slot === "emissiveMap" || slot === "roughnessMap" };
function half(p) {
  const c = document.createElement("canvas"), g = c.getContext("2d"); c.width = Math.ceil(p.width / 2); c.height = Math.ceil(p.height / 2);
  g.imageSmoothingQuality = "high"; g.drawImage(p, 0, 0, c.width, c.height); return c;
}

export async function handOver(renderer, scene, quality) {
  const byPicture = new Map(); // several textures can share one picture
  for (const [t, slot] of pictures(renderer, scene)) { const p = t.image; if (p instanceof HTMLCanvasElement || p instanceof HTMLImageElement) { if (!byPicture.has(p)) byPicture.set(p, { list: [], slot }); byPicture.get(p).list.push(t); } }
  let t0 = performance.now();
  const blank = document.createElement("canvas"); blank.width = blank.height = 1;
  for (const [p, { list, slot }] of byPicture) {
    if (!p.width || !p.height) continue;
    const less = Math.max(p.width, p.height) >= LARGE && SMALLER[quality]?.(slot) && half(p);
    if (less) for (const t of list) t.source.data = less;
    for (const t of list) renderer.initTexture(t);
    for (const t of list) t.source.data = blank;
    for (const c of [p, less]) if (c instanceof HTMLCanvasElement) c.width = c.height = 1; // empties it
    if (performance.now() - t0 > 30) { await pause(); t0 = performance.now(); }
  }
}
