// Reads the LiDAR height-above-ground tiles (data/raw/mnh). Bilinear sample in metres; NaN where there is no tile.
import { readFileSync, existsSync } from "fs";
import { fileURLToPath } from "url";
const RAW = fileURLToPath(new URL("../data/raw/mnh/", import.meta.url));
export function openMNH() {
  if (!existsSync(RAW + "index.json")) return null;
  const { T, PX } = JSON.parse(readFileSync(RAW + "index.json", "utf8")), cache = new Map(), S = T / PX;
  const tile = (i, j) => { const k = i + "_" + j; if (cache.has(k)) return cache.get(k); let t = null; if (existsSync(RAW + k + ".bin")) { const b = readFileSync(RAW + k + ".bin"); t = new Float32Array(b.buffer, b.byteOffset, PX * PX); } cache.set(k, t); return t; };
  const at = (x, z) => { // nearest sample
    const i = Math.floor(x / T), j = Math.floor(z / T), t = tile(i, j); if (!t) return NaN;
    const px = Math.min(PX - 1, Math.max(0, Math.floor((x - i * T) / S))), pz = Math.min(PX - 1, Math.max(0, Math.floor((z - j * T) / S)));
    const v = t[pz * PX + px]; return v < -50 || v > 400 ? NaN : Math.max(0, v);
  };
  return { at, step: S };
}
