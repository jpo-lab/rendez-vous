// Procedural PBR textures, painted on canvases at start-up: colour, relief (turned into a normal
// map), roughness and, where needed, light (lit windows). No image files.
import * as THREE from "three";

export function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}
function canvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w; c.height = h;
  return [c, c.getContext("2d", { willReadFrequently: true })];
}
function tex(c, srgb = true, aniso = 8, format = THREE.RGBAFormat) { // format: roughness is read from green, relief from red; the other channels need no memory
  const t = new THREE.CanvasTexture(c); t.format = format;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const grey = (v) => { v = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${v},${v},${v})`; };

// Three canvases painted together: colour, height (128 = flat) and roughness (255 = matt).
class Paint {
  constructor(w, h, base, rough = 230) {
    this.w = w; this.h = h;
    [this.c, this.g] = canvas(w, h); [this.hc, this.hg] = canvas(w, h); [this.rc, this.rg] = canvas(w, h);
    this.g.fillStyle = base; this.g.fillRect(0, 0, w, h);
    this.hg.fillStyle = grey(128); this.hg.fillRect(0, 0, w, h);
    this.rg.fillStyle = grey(rough); this.rg.fillRect(0, 0, w, h);
  }
  emissive() { if (!this.ec) { [this.ec, this.eg] = canvas(this.w, this.h); this.eg.fillStyle = "#000"; this.eg.fillRect(0, 0, this.w, this.h); } return this.eg; }
  rect(x, y, w, h, col, height, rough) {
    if (col) { this.g.fillStyle = col; this.g.fillRect(x, y, w, h); }
    if (height != null) { this.hg.fillStyle = grey(height); this.hg.fillRect(x, y, w, h); }
    if (rough != null) { this.rg.fillStyle = grey(rough); this.rg.fillRect(x, y, w, h); }
  }
  // soft blotches: a small random image stretched over the canvas
  blotch(r, cells, alpha, light = false, target = this.g) {
    const [s, sg] = canvas(cells, cells), id = sg.createImageData(cells, cells);
    for (let i = 0; i < cells * cells; i++) { const v = light ? 255 : 0; id.data[i * 4] = id.data[i * 4 + 1] = id.data[i * 4 + 2] = v; id.data[i * 4 + 3] = r() * r() * 255 * alpha; }
    sg.putImageData(id, 0, 0);
    target.imageSmoothingEnabled = true; target.imageSmoothingQuality = "high";
    target.drawImage(s, 0, 0, this.w, this.h);
  }
  speckle(r, n, size, lo, hi, alpha, target = this.g) {
    for (let i = 0; i < n; i++) { const v = lo + r() * (hi - lo); target.fillStyle = `rgba(${v | 0},${v | 0},${(v * 0.98) | 0},${alpha})`; const s = size * (0.5 + r()); target.fillRect(r() * this.w, r() * this.h, s, s); }
  }
  normal(strength = 2) {
    const { w, h } = this, src = this.hg.getImageData(0, 0, w, h).data, [nc, ng] = canvas(w, h), out = ng.createImageData(w, h), o = out.data;
    for (let y = 0; y < h; y++) {
      const yu = ((y + h - 1) % h) * w, yd = ((y + 1) % h) * w, yy = y * w;
      for (let x = 0; x < w; x++) {
        const l = src[(yy + ((x + w - 1) % w)) * 4], rr = src[(yy + ((x + 1) % w)) * 4], u = src[(yu + x) * 4], d = src[(yd + x) * 4];
        let nx = ((l - rr) / 255) * strength, ny = ((d - u) / 255) * strength; const il = 1 / Math.sqrt(nx * nx + ny * ny + 1);
        const k = (yy + x) * 4; o[k] = (nx * il * 0.5 + 0.5) * 255; o[k + 1] = (ny * il * 0.5 + 0.5) * 255; o[k + 2] = (il * 0.5 + 0.5) * 255; o[k + 3] = 255;
      }
    }
    ng.putImageData(out, 0, 0);
    return tex(nc, false);
  }
  maps(strength = 2, aniso = 8, depth = false) {
    const m = { map: tex(this.c, true, aniso), normalMap: this.normal(strength), roughnessMap: tex(this.rc, false, aniso, THREE.RGFormat) };
    if (depth) m.depthMap = tex(this.hc, false, aniso, THREE.RedFormat); // relief, for the parallax effect on facades
    if (this.ec) m.emissiveMap = tex(this.ec, true, aniso);
    return m;
  }
}

// ---------- ground ----------
export function asphalt() {
  const S = 512, r = rng(9), p = new Paint(S, S, "#4a4b4d", 225);
  p.blotch(r, 6, 0.22); p.blotch(r, 14, 0.16, true); p.blotch(r, 40, 0.22);
  p.speckle(r, 60000, 1.3, 55, 140, 0.5); p.speckle(r, 9000, 2.0, 25, 50, 0.45); p.speckle(r, 4000, 1.6, 150, 190, 0.35);
  p.speckle(r, 26000, 1.6, 90, 170, 0.5, p.hg); p.speckle(r, 9000, 2.4, 60, 110, 0.5, p.hg);
  p.blotch(r, 10, 0.25, false, p.rg);
  // a few tar-sealed cracks
  for (let i = 0; i < 5; i++) {
    let x = r() * S, y = r() * S; p.g.strokeStyle = "rgba(22,22,24,0.75)"; p.g.lineWidth = 1.5 + r() * 2; p.g.beginPath(); p.g.moveTo(x, y);
    p.rg.strokeStyle = grey(120); p.rg.lineWidth = 3; p.rg.beginPath(); p.rg.moveTo(x, y);
    for (let k = 0; k < 9; k++) { x += (r() - 0.5) * 70; y += (r() - 0.3) * 60; p.g.lineTo(x, y); p.rg.lineTo(x, y); }
    p.g.stroke(); p.rg.stroke();
  }
  return p.maps(2.2, 16);
}

export function cobble() { // rows of granite setts, 512 px = 2.56 m
  const S = 512, r = rng(17), p = new Paint(S, S, "#2c2a28", 240);
  p.rect(0, 0, S, S, null, 60);
  const rh = 32, n = S / rh;
  for (let j = 0; j < n; j++) {
    let x = j % 2 ? -18 : 0;
    while (x < S) {
      const w = 36 + Math.floor(r() * 16), v = 88 + r() * 44, warm = r() * 10;
      for (const ox of [0, x + w > S ? -S : null]) {
        if (ox === null) continue;
        const X = x + ox + 2, Y = j * rh + 2, W = w - 4, H = rh - 4;
        p.g.fillStyle = `rgb(${v + warm | 0},${v + warm * 0.5 | 0},${v - 4 | 0})`; p.g.beginPath(); p.g.roundRect(X, Y, W, H, 5); p.g.fill();
        p.hg.fillStyle = grey(150); p.hg.beginPath(); p.hg.roundRect(X, Y, W, H, 6); p.hg.fill();
        p.hg.fillStyle = grey(182 + r() * 30); p.hg.beginPath(); p.hg.roundRect(X + 3, Y + 3, W - 6, H - 6, 6); p.hg.fill();
        p.rg.fillStyle = grey(120 + r() * 70); p.rg.beginPath(); p.rg.roundRect(X + 3, Y + 3, W - 6, H - 6, 5); p.rg.fill();
      }
      x += w;
    }
  }
  p.speckle(r, 16000, 1.5, 40, 170, 0.35); p.blotch(r, 8, 0.3); p.speckle(r, 9000, 1.6, 150, 215, 0.35, p.hg);
  return p.maps(2.6, 16);
}

export function sidewalk() { // Paris pavements: fine dark asphalt
  const S = 512, r = rng(13), p = new Paint(S, S, "#5d5d5e", 215);
  p.blotch(r, 5, 0.45); p.blotch(r, 18, 0.3, true); p.blotch(r, 50, 0.25);
  p.speckle(r, 16000, 1.2, 70, 150, 0.45); p.speckle(r, 12000, 1.3, 100, 160, 0.4, p.hg);
  for (let i = 0; i < 26; i++) { p.g.fillStyle = `rgba(20,20,20,${0.15 + r() * 0.25})`; p.g.beginPath(); p.g.arc(r() * S, r() * S, 2 + r() * 5, 0, 7); p.g.fill(); } // old chewing gum and stains
  return p.maps(1.4, 16);
}

export function granite() { // kerb stones, each 1 m long; 1024 x 512 px = 2 x 1 m
  const r = rng(21), p = new Paint(1024, 512, "#97948d", 205);
  p.rect(512, 0, 512, 512, "#8f8b86"); p.speckle(r, 26000, 2.2, 60, 215, 0.4); p.speckle(r, 9000, 3, 40, 80, 0.3); p.blotch(r, 7, 0.3); p.blotch(r, 24, 0.22);
  p.speckle(r, 14000, 2.4, 96, 160, 0.45, p.hg);
  for (const x of [0, 512]) { // mortar joint, with chipped edges
    p.rect(x - 1, 0, 6, 512, "#45433f", 70, 250); p.rect(x === 0 ? 1023 : x - 1, 0, 1, 512, "#45433f", 70, 250);
    for (let i = 0; i < 26; i++) { const y = r() * 512, w = 2 + r() * 7; p.rect(x + 4, y, w * 0.6, w, "rgba(60,58,54,0.6)", 92); }
  }
  const m = p.maps(1.6, 8); for (const t of Object.values(m)) t.repeat.set(0.5, 1); return m;
}

export function gutter() { // the strip along the kerb: old asphalt and washed-in grit
  const S = 512, r = rng(23), p = new Paint(S, S, "#4b4b49", 200);
  p.speckle(r, 26000, 1.6, 40, 135, 0.45); p.speckle(r, 900, 3.4, 110, 165, 0.35); p.blotch(r, 5, 0.4); p.blotch(r, 21, 0.3);
  return { map: tex(p.c, true, 8) };
}

// Wear, one picture for all streets, 1024 px = 8 m, without seams. Red: open cracks. Green: cracks sealed with tar. Blue: soft blotches.
export function wear() {
  const S = 1024, r = rng(41), [c, g] = canvas(S, S); g.fillStyle = "#000"; g.fillRect(0, 0, S, S); g.globalCompositeOperation = "lighter"; g.lineJoin = g.lineCap = "round";
  const line = (pts, w, col) => { g.strokeStyle = col; g.lineWidth = w; const x = pts.map((q) => q[0]), y = pts.map((q) => q[1]);
    for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) { if (Math.max(...x) + ox < -9 || Math.min(...x) + ox > S + 9 || Math.max(...y) + oy < -9 || Math.min(...y) + oy > S + 9) continue; g.beginPath(); pts.forEach((q, i) => (i ? g.lineTo(q[0] + ox, q[1] + oy) : g.moveTo(q[0] + ox, q[1] + oy))); g.stroke(); } };
  const walk = (x, y, a, n, step, wob) => { const o = [[x, y]]; let d = a; for (let i = 0; i < n; i++) { d += (a - d) * 0.25 + (r() - 0.5) * wob; x += Math.cos(d) * step; y += Math.sin(d) * step; o.push([x, y]); } return o; };
  for (let i = 0; i < 15; i++) { // long cracks with side branches
    const w = walk(r() * S, r() * S, r() * 6.28, 30 + r() * 60, 8, 1.7); for (let k = 0; k < w.length - 1; k += 4) line(w.slice(k, k + 5), 0.9 + r() * 1.9, "rgba(255,0,0,0.9)");
    for (let k = 0; k < 4; k++) { const q = w[(r() * w.length) | 0]; line(walk(q[0], q[1], r() * 6.28, 6 + r() * 12, 7, 1.9), 0.8 + r() * 0.6, "rgba(255,0,0,0.75)"); }
  }
  for (let i = 0; i < 6; i++) { // crazed areas, where the ground below has given way
    const cx = r() * S, cy = r() * S, R = 70 + r() * 90, e = 17 + r() * 9, n = Math.ceil(R / e), at = {}; for (let u = -n; u <= n + 1; u++) for (let v = -n; v <= n + 1; v++) at[u + "," + v] = [cx + (u + (r() - 0.5) * 0.85 + (v & 1) * 0.5) * e, cy + (v + (r() - 0.5) * 0.8) * e * 0.9];
    for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) { const a = at[u + "," + v], k = 1.25 - Math.hypot(u, v * 0.9) / n; for (const b of [at[u + 1 + "," + v], at[u + "," + (v + 1)]]) if (r() < k) line([a, [(a[0] + b[0]) / 2 + (r() - 0.5) * 6, (a[1] + b[1]) / 2 + (r() - 0.5) * 6], b], 0.8 + r() * 1.1, `rgba(255,0,0,${(0.5 + r() * 0.5).toFixed(2)})`); }
  }
  for (let i = 0; i < 4; i++) { const w = walk(r() * S, r() * S, r() * 6.28, 34 + r() * 46, 9, 1.3); for (let k = 0; k < w.length - 1; k += 2) line(w.slice(k, k + 3), 3.2 + r() * 2.6, "rgba(0,255,0,1)"); }
  const id = g.getImageData(0, 0, S, S), d = id.data, oct = [[5, 0.3], [13, 0.25], [37, 0.24], [110, 0.21]].map(([n, k]) => { const v = new Float32Array(n * n).map(() => r() * k), ix = new Uint16Array(S), f = new Float32Array(S); for (let i = 0; i < S; i++) { const t = (i / S) * n, b = Math.floor(t), q = t - b; ix[i] = b; f[i] = q * q * (3 - 2 * q); } return { n, v, ix, f }; });
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    let s = 0; for (const { n, v, ix, f } of oct) { const i = ix[x], j = ix[y], i1 = (i + 1) % n, j1 = (j + 1) % n, a = f[x], b = f[y]; s += (v[j * n + i] * (1 - a) + v[j * n + i1] * a) * (1 - b) + (v[j1 * n + i] * (1 - a) + v[j1 * n + i1] * a) * b; }
    d[(y * S + x) * 4 + 2] = Math.max(0, Math.min(255, (s - 0.5) * 470 + 128)); // spread over the whole range
  }
  g.putImageData(id, 0, 0); return tex(c, false, 16);
}

// Cast iron. Left half: a round sewer cover, 512 px = 0.86 m. Right half: a drain grate, 0.62 m wide.
export function ironwork() {
  const r = rng(43), p = new Paint(1024, 512, "#2c2a28", 128), { g, hg } = p, disc = (R, col, h) => { for (const [k, f] of [[g, col], [hg, grey(h)]]) { k.fillStyle = f; k.beginPath(); k.arc(256, 256, R, 0, 7); k.fill(); } };
  disc(251, "#66625e", 170); disc(214, "#1c1a19", 60); disc(209, "#504d4a", 150); // frame, gap, lid
  g.save(); hg.save(); for (const k of [g, hg]) { k.beginPath(); k.arc(256, 256, 196, 0, 7); k.clip(); }
  for (let y = 60; y < 460; y += 22) for (let x = 60 + ((y / 22) & 1) * 11; x < 460; x += 22) { const v = 112 + r() * 30; g.fillStyle = `rgb(${v + 3 | 0},${v | 0},${v - 3 | 0})`; g.beginPath(); g.roundRect(x, y, 14, 14, 3); g.fill(); hg.fillStyle = grey(205); hg.beginPath(); hg.roundRect(x, y, 14, 14, 3); hg.fill(); }
  g.restore(); hg.restore();
  for (const a of [0.5, 0.5 + Math.PI]) { const x = 256 + Math.cos(a) * 165, y = 256 + Math.sin(a) * 165; g.fillStyle = "#0d0c0c"; g.fillRect(x - 13, y - 6, 26, 12); hg.fillStyle = grey(30); hg.fillRect(x - 13, y - 6, 26, 12); } // lifting holes
  p.rect(516, 0, 504, 512, "#4b4845", 170); p.rect(552, 56, 432, 400, "#080808", 20); for (let x = 566; x < 980; x += 50) p.rect(x, 50, 26, 412, "#5a5653", 190); p.rect(552, 244, 432, 24, "#565250", 185);
  p.blotch(r, 9, 0.35); p.blotch(r, 40, 0.3); p.speckle(r, 9000, 2.4, 30, 120, 0.3); p.speckle(r, 5000, 2, 100, 180, 0.3, hg);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${92 + r() * 40 | 0},${58 + r() * 20 | 0},38,${(r() * 0.22).toFixed(2)})`; g.beginPath(); g.arc(r() * 1024, r() * 512, 3 + r() * 12, 0, 7); g.fill(); } // rust
  return { map: tex(p.c, true, 8), normalMap: p.normal(2.4) };
}

export function yard() { // private courtyards and anything unsurveyed
  const S = 512, r = rng(29), p = new Paint(S, S, "#77726a", 235);
  p.blotch(r, 7, 0.4); p.blotch(r, 22, 0.3, true); p.speckle(r, 14000, 1.6, 80, 160, 0.4); p.speckle(r, 9000, 1.6, 95, 165, 0.4, p.hg);
  return p.maps(1.6, 8);
}

export function grass() {
  const S = 512, r = rng(31), p = new Paint(S, S, "#3f5a2c", 245);
  p.blotch(r, 6, 0.45); p.blotch(r, 20, 0.3, true);
  for (let i = 0; i < 30000; i++) { const v = r(); p.g.fillStyle = `rgba(${50 + v * 60 | 0},${85 + v * 70 | 0},${30 + v * 30 | 0},0.5)`; p.g.fillRect(r() * S, r() * S, 1.2, 2.5 + r() * 2); }
  p.speckle(r, 20000, 1.5, 80, 180, 0.5, p.hg);
  return p.maps(2.5, 8);
}

// ---------- stone, plaster, roofs ----------
function ashlar(p, r, x0, y0, w, h, course, tone = 0.2) { // dressed-stone joints
  for (let y = y0; y < y0 + h; y += course) {
    p.rect(x0, y, w, 2, `rgba(70,60,48,${tone})`, 104);
    const off = (Math.round((y - y0) / course) % 2) * 0.5;
    for (let x = x0 + (off + r() * 0.1) * course * 2.4; x < x0 + w; x += course * 2.4) p.rect(x, y, 2, course, `rgba(70,60,48,${tone * 0.8})`, 108);
  }
}
function streaks(p, r, x0, y0, w, h, n, alpha) { // rain and soot running down from ledges
  for (let i = 0; i < n; i++) {
    const x = x0 + r() * w, len = h * (0.3 + r() * 0.7), ww = 2 + r() * 9;
    const gr = p.g.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, `rgba(35,30,26,${alpha * (0.4 + r() * 0.6)})`); gr.addColorStop(1, "rgba(35,30,26,0)");
    p.g.fillStyle = gr; p.g.fillRect(x, y0, ww, len);
  }
}

export function stone() { // monuments, quay walls, parapets: 512 px = 4 m
  const S = 512, r = rng(3), p = new Paint(S, S, "#b9ad96", 225);
  p.blotch(r, 6, 0.35); p.blotch(r, 16, 0.3, true); p.speckle(r, 9000, 1.6, 120, 215, 0.35);
  ashlar(p, r, 0, 0, S, S, 64, 0.5); streaks(p, r, 0, 0, S, S, 40, 0.25);
  p.speckle(r, 7000, 1.5, 105, 150, 0.4, p.hg);
  return p.maps(2.2, 8);
}

export function plaster() { // courtyard walls and blank gable ends: 512 px = 6.4 m wide, 6.2 m tall (two floors)
  const S = 512, r = rng(41), p = new Paint(S, S, "#b3a892", 235);
  p.blotch(r, 5, 0.4); p.blotch(r, 12, 0.3, true); p.blotch(r, 30, 0.2); streaks(p, r, 0, 0, S, S, 30, 0.3);
  p.speckle(r, 6000, 1.5, 110, 150, 0.4, p.hg);
  return p.maps(1.5, 8);
}
export function courtyard() { // plain rear walls with small windows: 4 bays x 2 floors
  const S = 512, r = rng(43), p = new Paint(S, S, "#aea38e", 235);
  p.blotch(r, 5, 0.4); p.blotch(r, 12, 0.3, true); streaks(p, r, 0, 0, S, S, 22, 0.3);
  const e = p.emissive();
  for (let fl = 0; fl < 2; fl++) for (let b = 0; b < 4; b++) {
    const x = b * 128 + 40, y = fl * 256 + 60, w = 48, h = 120;
    if (r() < 0.2) continue;
    p.rect(x - 5, y - 5, w + 10, h + 12, "#c4baa4", 140);
    const shut = r() < 0.5, lit = !shut && r() < 0.06;
    p.rect(x, y, w, h, lit ? "#e9bf7c" : shut ? "#8f948c" : "#1e252c", 96, shut ? 200 : 25);
    if (lit) { e.fillStyle = "#b97f38"; e.fillRect(x, y, w, h); }
    if (shut) for (let k = 0; k < h; k += 5) p.rect(x, y + k, w, 1.5, "rgba(40,44,40,0.5)", 88);
    else { p.rect(x + w / 2 - 2, y, 4, h, "#d8d2c4", 110, 200); p.rect(x, y + h * 0.4, w, 3, "#d8d2c4", 110, 200); }
    p.rect(x - 7, y + h + 4, w + 14, 6, "#cfc6b2", 160);
    streaks(p, r, x - 6, y + h + 10, w + 12, 50, 4, 0.35);
  }
  p.speckle(r, 6000, 1.5, 110, 150, 0.4, p.hg);
  return p.maps(2, 8, true);
}

// Upper floors of a Paris apartment block: 8 window bays x 6 floors, 256 x 192 px per bay.
// Floor 1 and floor 4 (counting from 0 above the shops) carry the long balconies, which are real geometry.
export function facade(kind = 0) {
  const BW = 256, FH = 192, W = BW * 8, H = FH * 6, r = rng(7 + kind * 100);
  // 0 Haussmann dressed stone · 1 older plaster (Montmartre, side streets) · 2 early-1900s brick with stone dressings · 3 post-war concrete
  const haus = kind === 0, plas = kind === 1, brick = kind === 2, modern = kind === 3;
  const base = haus ? "#c6bba3" : plas ? "#bdb29c" : brick ? "#8a5038" : "#b8b4aa";
  const p = new Paint(W, H, base, brick ? 240 : 232), e = p.emissive();
  p.blotch(r, 9, 0.3); p.blotch(r, 30, 0.25, true); p.speckle(r, 26000, 1.6, 120, 215, 0.25);
  if (haus) ashlar(p, r, 0, 0, W, H, 32, 0.17);
  if (brick) { // stretcher bond, 0.22 x 0.065 m bricks at 80 px/m
    for (let y = 0; y < H; y += 6) { p.rect(0, y, W, 1.2, "rgba(205,190,165,0.55)", 112); const off = (y / 6) % 2 ? 9 : 0;
      for (let x = off; x < W; x += 18) { p.rect(x, y, 1.2, 6, "rgba(205,190,165,0.5)", 112); const v = r(); if (v < 0.3) p.rect(x + 1.2, y + 1.2, 16.8, 4.8, `rgba(${v < 0.15 ? "60,25,15" : "175,105,75"},0.25)`); } }
  }
  if (modern) for (let x = 0; x < W; x += BW) p.rect(x, 0, 3, H, "rgba(60,58,52,0.4)", 100); // panel joints
  for (let row = 0; row < 6; row++) {
    const y0 = H - (row + 1) * FH, balc = haus && (row === 1 || row === 4);
    // floor line: stone string course, or the concrete slab edge
    p.rect(0, y0 + FH - 12, W, 12, haus ? "#d2c8b2" : plas ? "#c9bfaa" : brick ? "#cfc3a8" : "#a9a59b", brick || modern ? 160 : 185);
    if (!modern) p.rect(0, y0 + FH - 14, W, 2, "rgba(255,250,235,0.35)", 200);
    p.rect(0, y0 + FH, W, 5, "rgba(30,24,18,0.35)");
    streaks(p, r, 0, y0 + FH + 1, W, 70, 26, modern ? 0.3 : 0.2);
    for (let b = 0; b < 8; b++) {
      const cx = b * BW + BW / 2, ww = modern ? 196 : haus ? 100 : brick ? 92 : 86, wh = modern ? 118 : balc ? 146 : brick ? 140 : 132;
      const x = cx - ww / 2, y = y0 + FH - 14 - wh - (balc ? 0 : modern ? 30 : 22);
      const fr = haus ? 13 : brick ? 11 : plas ? 8 : 0;
      if (fr) p.rect(x - fr, y - fr - (haus ? 6 : 0), ww + fr * 2, wh + fr + (haus ? 6 : 0) + (balc ? 0 : 10), haus ? "#d4cab5" : brick ? "#d6cab0" : "#cbc1ac", 168);
      if (haus && row <= 2) { p.rect(x - fr - 7, y - fr - 16, ww + fr * 2 + 14, 10, "#d8ceb9", 200); p.rect(x - fr - 7, y - fr - 6, ww + fr * 2 + 14, 4, "rgba(30,24,18,0.3)"); p.rect(cx - 9, y - fr - 6, 18, fr + 4, "#dcd2bd", 205); }
      if (brick) { p.rect(x - fr - 4, y - fr - 12, ww + fr * 2 + 8, 14, "#ddd2b9", 205); p.rect(cx - 8, y - fr - 12, 16, 16, "#e4dac3", 215); } // stone lintel and keystone
      if (modern) { // spandrel panel below the window, and an aluminium frame
        p.rect(x - 4, y + wh + 2, ww + 8, 28, "#7f8a8c", 130, 120);
        p.rect(x - 4, y - 4, ww + 8, wh + 6, "#9da2a3", 150, 90);
      }
      // the opening
      const st = r(), shut = !modern && st < 0.42, blind = modern && st < 0.45, lit = !shut && st > 0.965, curtain = !shut && !blind && !lit && r() < 0.55;
      p.rect(x, y, ww, wh, shut ? (haus ? "#aeb0aa" : brick ? "#5f6b63" : "#9aa39a") : lit ? "#f0c684" : "#161c22", 84, shut ? 150 : 18);
      if (shut) { // folding metal shutters, closed
        for (let k = 3; k < wh; k += 5) p.rect(x, y + k, ww, 2, "rgba(45,48,46,0.45)", 76);
        for (const q of [0.25, 0.5, 0.75]) p.rect(x + ww * q - 1, y, 2, wh, "rgba(40,42,40,0.55)", 70);
      } else {
        if (lit) { e.fillStyle = "#c48a3e"; e.fillRect(x, y, ww, wh); }
        if (blind) { const bh = wh * (0.3 + r() * 0.6); p.rect(x, y, ww, bh, ["#c9b98f", "#b9a37a", "#d0c9b8", "#9a8f7c"][Math.floor(r() * 4)], 92, 200); for (let k = 4; k < bh; k += 6) p.rect(x, y + k, ww, 1, "rgba(0,0,0,0.25)"); }
        if (curtain) { const gr = p.g.createLinearGradient(x, 0, x + ww, 0); gr.addColorStop(0, "rgba(225,220,205,0.75)"); gr.addColorStop(0.28 + r() * 0.2, "rgba(225,220,205,0.12)"); gr.addColorStop(0.72 - r() * 0.2, "rgba(225,220,205,0.12)"); gr.addColorStop(1, "rgba(225,220,205,0.75)"); p.g.fillStyle = gr; p.g.fillRect(x, y, ww, wh); }
        const fc = modern ? "#a8adae" : "#dbd6c9";
        p.rect(x, y, ww, 5, fc, 104, 190); p.rect(x, y, 5, wh, fc, 104, 190); p.rect(x + ww - 5, y, 5, wh, fc, 104, 190);
        if (modern) { for (const q of [0.33, 0.66]) p.rect(x + ww * q - 2, y, 4, wh, fc, 104, 120); }
        else { p.rect(cx - 3, y, 6, wh, fc, 108, 190); for (const q of [0.3, 0.62]) p.rect(x, y + wh * q, ww, 3, fc, 100, 190); }
        p.rect(x + 5, y + 5, ww - 10, 9, "rgba(0,0,0,0.35)");
      }
      if (!balc && !modern) { // sill and window guard
        p.rect(x - fr - 3, y + wh, ww + fr * 2 + 6, 9, brick ? "#ddd2b9" : "#d6ccb7", 190);
        p.rect(x - fr - 3, y + wh + 9, ww + fr * 2 + 6, 3, "rgba(30,24,18,0.3)");
        streaks(p, r, x - fr, y + wh + 12, ww + fr * 2, 40, 5, 0.3);
        p.g.fillStyle = "#17181a"; p.g.fillRect(x, y + wh - 44, ww, 3); p.g.fillRect(x, y + wh - 8, ww, 3);
        for (let k = 3; k < ww; k += 9) p.g.fillRect(x + k, y + wh - 44, 2, 38);
        for (let k = 8; k < ww; k += 18) { p.g.beginPath(); p.g.arc(x + k + 1, y + wh - 26, 6, 0, 7); p.g.strokeStyle = "#17181a"; p.g.lineWidth = 1.5; p.g.stroke(); }
      } else if (balc) p.rect(x - fr, y + wh - 4, ww + fr * 2, 18, "rgba(25,20,16,0.35)");
    }
  }
  p.blotch(r, 12, 0.22);
  return p.maps(3, 8, true);
}

// Street level: 8 bays x 2 rows, 256 x 256 px per bay. Top row: shops, most with their iron shutters
// down at 5 a.m.; bottom row: residential ground floors with carriage doors.
export function shops() {
  const BW = 256, RH = 256, W = BW * 8, H = RH * 2, r = rng(11);
  const p = new Paint(W, H, "#b7ac95", 230), e = p.emissive();
  p.blotch(r, 9, 0.3); p.blotch(r, 28, 0.25, true);
  // The boards stay without words: the author wants no invented shop names. Real names come from the records in src/fronts/.
  const fasc = ["#5e1f22", "#1f3350", "#274028", "#2a2a2c", "#6d5320", "#3c2a22", "#243c44", "#52301f"];
  const door = (x, y, w, h, col) => {
    p.rect(x - 10, y - 12, w + 20, h + 12, "#cabfa9", 175);
    p.rect(x, y, w, h, col, 92, 150);
    p.rect(x + w / 2 - 2, y, 4, h, "rgba(0,0,0,0.5)", 70);
    for (const q of [0.12, 0.56]) for (const s of [0, 1]) { const px = x + 8 + s * (w / 2), py = y + h * q + 6, pw = w / 2 - 16, ph = h * 0.36; p.rect(px, py, pw, ph, "rgba(255,255,255,0.06)", 104); p.rect(px + 3, py + 3, pw - 6, ph - 6, "rgba(0,0,0,0.12)", 90); }
    p.rect(x + w / 2 + 8, y + h * 0.52, 6, 12, "#b9a35a", 120, 60);
  };
  for (let b = 0; b < 8; b++) {
    const x0 = b * BW;
    // --- shops (top row of the image = v 0.5..1) ---
    { const y0 = 0, kind = [0, 2, 0, 1, 0, 3, 0, 4][b], fc = fasc[Math.floor(r() * fasc.length)];
      p.rect(x0, y0, 5, RH, "rgba(70,60,48,0.55)", 100); p.rect(x0, y0, BW, 14, "#cfc5af", 190); p.rect(x0, y0 + 14, BW, 4, "rgba(30,24,18,0.35)");
      if (kind === 1) { // carriage door between shops
        door(x0 + 54, y0 + 44, 148, 212, ["#2c3b2b", "#3a2a20", "#22303f"][b % 3]); ashlar(p, r, x0, y0 + 18, 50, RH, 28, 0.3); ashlar(p, r, x0 + 206, y0 + 18, 50, RH, 28, 0.3);
      } else {
        const x = x0 + 16, w = BW - 32, yF = y0 + 22, hF = 40, yW = yF + hF + 4, hW = RH - (yW - y0) - 16;
        p.rect(x - 6, yF, w + 12, hF, fc, 150, 170); p.rect(x - 6, yF + hF, w + 12, 4, "rgba(0,0,0,0.4)");
        r(); // keeps the other boards and shutters as they were
        p.rect(x - 6, y0 + RH - 16, w + 12, 16, "#55504a", 150); // plinth
        if (kind === 0 || kind === 4) { // iron shutter down
          const col = kind === 0 ? ["#6f736f", "#5f665c", "#77726a"][b % 3] : "#4c5a52";
          p.rect(x, yW, w, hW, col, 100, 130);
          for (let k = 0; k < hW; k += 7) { p.rect(x, yW + k, w, 2, "rgba(0,0,0,0.33)", 84); p.rect(x, yW + k + 2, w, 1.5, "rgba(255,255,255,0.10)", 112); }
          p.rect(x, yW, 6, hW, "rgba(0,0,0,0.3)", 110); p.rect(x + w - 6, yW, 6, hW, "rgba(0,0,0,0.3)", 110);
          streaks(p, r, x, yW, w, hW, 8, 0.35);
        } else { // lit: a café or a bakery already open
          const dark = kind === 3 && r() < 0.5;
          p.rect(x, yW, w, hW, dark ? "#1b2025" : "#e8c486", 90, 20);
          if (!dark) { e.fillStyle = "#c79045"; e.fillRect(x, yW, w, hW); p.rect(x, yW + hW * 0.62, w, hW * 0.38, "rgba(90,55,25,0.55)"); e.fillStyle = "#5a3c1c"; e.fillRect(x, yW + hW * 0.62, w, hW * 0.38); }
          for (const q of [0, 0.34, 0.66, 1]) p.rect(x + (w - 5) * q, yW, 5, hW, "#2a2622", 112, 120);
          p.rect(x, yW, w, 5, "#2a2622", 112, 120);
          if (kind === 2) { p.rect(x - 10, yW - 4, w + 20, 26, "#7c1d1f", 175, 220); for (let k = 0; k < w + 20; k += 22) p.rect(x - 10 + k, yW - 4, 11, 26, "rgba(240,232,215,0.2)"); p.rect(x - 10, yW + 22, w + 20, 5, "rgba(0,0,0,0.4)"); }
        }
      }
    }
    // --- residential (bottom row = v 0..0.5) ---
    { const y0 = RH, kind = [0, 0, 1, 0, 0, 0, 1, 0][b];
      p.rect(x0, y0, BW, 14, "#cfc5af", 190); p.rect(x0, y0 + 14, BW, 4, "rgba(30,24,18,0.35)");
      ashlar(p, r, x0, y0 + 18, BW, RH - 46, 30, 0.42);
      p.rect(x0, y0 + RH - 28, BW, 28, "#9d937f", 165); p.rect(x0, y0 + RH - 30, BW, 3, "rgba(30,24,18,0.3)"); // plinth
      if (kind === 1) door(x0 + 60, y0 + 50, 136, 206, ["#243a2a", "#1f2d3d", "#3b2a1f", "#2b2b2b"][(b >> 1) % 4]);
      else {
        const x = x0 + 80, w = 96, y = y0 + 62, h = 128, shut = r() < 0.6;
        p.rect(x - 12, y - 12, w + 24, h + 20, "#cdc3ad", 170);
        p.rect(x, y, w, h, shut ? "#a6a9a3" : "#141a20", 86, shut ? 150 : 18);
        if (shut) for (let k = 3; k < h; k += 5) p.rect(x, y + k, w, 2, "rgba(45,48,46,0.45)", 76);
        else { p.rect(x + w / 2 - 3, y, 6, h, "#d8d3c6", 108, 190); p.rect(x, y + h * 0.36, w, 3, "#d8d3c6", 100, 190); }
        p.g.fillStyle = "#17181a"; for (let k = 4; k < w; k += 11) p.g.fillRect(x + k, y + h * 0.42, 2.5, h * 0.58); p.g.fillRect(x, y + h * 0.42, w, 3); p.g.fillRect(x, y + h - 4, w, 3);
        streaks(p, r, x - 10, y + h + 8, w + 20, 40, 5, 0.3);
      }
    }
  }
  streaks(p, r, 0, 18, W, 60, 60, 0.18); streaks(p, r, 0, RH + 18, W, 60, 60, 0.18);
  return p.maps(3, 8, true);
}

// The roof storey: zinc or slate slope with dormer windows, 8 bays, 256 x 160 px per bay (3.2 m x 3.4 m of slope).
export function mansard() {
  const BW = 256, W = BW * 8, H = 160, r = rng(5), p = new Paint(W, H, "#5d6670", 115);
  p.blotch(r, 10, 0.35); p.blotch(r, 30, 0.2, true); p.blotch(r, 12, 0.5, false, p.rg);
  for (let x = 0; x < W; x += 32) { p.rect(x, 0, 4, H, "rgba(20,24,30,0.4)", 175); p.rect(x + 4, 0, 2, H, "rgba(220,230,240,0.15)"); } // standing seams
  streaks(p, r, 0, 0, W, H, 60, 0.25);
  const e = p.emissive();
  for (let b = 0; b < 8; b++) {
    if (r() < 0.2) continue;
    const cx = b * BW + BW / 2, w = 78, h = 94, x = cx - w / 2, y = 38;
    p.rect(x - 12, y - 14, w + 24, h + 20, "#c5bba6", 215, 225); p.rect(x - 16, y - 20, w + 32, 9, "#d1c7b2", 235, 225); p.rect(x - 12, y + h + 6, w + 24, 5, "rgba(0,0,0,0.35)");
    const lit = r() < 0.04; p.rect(x, y, w, h, lit ? "#efc27c" : "#141a20", 90, 20);
    if (lit) { e.fillStyle = "#b9833c"; e.fillRect(x, y, w, h); }
    p.rect(cx - 3, y, 6, h, "#d6d1c4", 112, 190); p.rect(x, y + h * 0.4, w, 3, "#d6d1c4", 104, 190);
  }
  p.rect(0, 0, W, 7, "#474e57", 160); // ridge flashing
  return p.maps(2.5, 8, true);
}

export function zinc() { // flat and low-pitched roof tops
  const S = 512, r = rng(47), p = new Paint(S, S, "#6a727b", 120);
  p.blotch(r, 7, 0.4); p.blotch(r, 20, 0.25, true); p.blotch(r, 9, 0.5, false, p.rg);
  for (let x = 0; x < S; x += 64) { p.rect(x, 0, 5, S, "rgba(20,24,30,0.4)", 180); p.rect(x + 5, 0, 2, S, "rgba(220,230,240,0.15)"); }
  for (let y = 0; y < S; y += 256) p.rect(0, y, S, 3, "rgba(20,24,30,0.35)", 150);
  return p.maps(2, 8);
}

// ---------- ironwork (colour with alpha) ----------
export function railing() { // balcony ironwork: 256 px = 1.6 m long, 1 m high
  const [c, g] = canvas(256, 128);
  g.strokeStyle = g.fillStyle = "#151617"; g.lineWidth = 3.2;
  g.fillRect(0, 2, 256, 7); g.fillRect(0, 22, 256, 4); g.fillRect(0, 112, 256, 5); g.fillRect(0, 122, 256, 6);
  for (let x = 16; x < 256; x += 32) {
    g.fillRect(x - 2, 9, 4, 113);
    for (const s of [-1, 1]) { g.beginPath(); g.arc(x + s * 8, 46, 8, 0, 7); g.stroke(); g.beginPath(); g.arc(x + s * 8, 88, 8, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(x - 16, 67); g.quadraticCurveTo(x, 50, x + 16, 67); g.quadraticCurveTo(x, 84, x - 16, 67); g.stroke();
  }
  g.fillRect(0, 9, 3, 113);
  const t = tex(c, true, 8); return t;
}
export function pyramidGlass() { // Louvre pyramid: 256 px = 3.3 m, diamond panes in a steel frame, glass mostly see-through
  const [c, g] = canvas(256, 256);
  g.fillStyle = "rgba(150,170,180,0.34)"; g.fillRect(0, 0, 256, 256);
  g.strokeStyle = "rgba(38,42,46,1)"; g.lineWidth = 5;
  for (const [x0, y0, x1, y1] of [[0, 128, 128, 0], [128, 256, 256, 128], [0, 128, 128, 256], [128, 0, 256, 128], [-128, 128, 0, 0], [256, 128, 384, 256]]) { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  g.lineWidth = 2; g.strokeStyle = "rgba(60,66,72,0.8)"; g.beginPath(); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  return tex(c, true, 8);
}
export function lattice() { // Eiffel Tower ironwork: 256 px = one 4 m panel, cross-braced, in its bronze-brown paint
  const [c, g] = canvas(256, 256);
  g.strokeStyle = g.fillStyle = "#5c4a39"; g.lineCap = "square";
  g.fillRect(0, 0, 256, 14); g.fillRect(0, 0, 14, 256); g.fillRect(0, 121, 256, 9);
  g.lineWidth = 9; for (const [a, b, c2, d] of [[0, 0, 128, 128], [128, 0, 0, 128], [128, 128, 256, 256], [256, 128, 128, 256], [128, 0, 256, 128], [256, 0, 128, 128], [0, 128, 128, 256], [128, 128, 0, 256]]) { g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.stroke(); }
  return tex(c, true, 8);
}
export function fence() { // park railing: 256 px = 1.5 m long, 1.5 m high
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#16201a";
  g.fillRect(0, 44, 256, 7); g.fillRect(0, 226, 256, 8);
  for (let x = 12; x < 256; x += 24) { g.fillRect(x - 2.5, 14, 5, 242); g.beginPath(); g.moveTo(x - 6, 16); g.lineTo(x, 0); g.lineTo(x + 6, 16); g.fill(); }
  return tex(c, true, 8);
}

// ---------- trees ----------
export function leaves() { // one cluster of foliage, with alpha
  const S = 256, r = rng(53), [c, g] = canvas(S, S);
  for (let i = 0; i < 520; i++) {
    const a = r() * 6.283, d = Math.pow(r(), 0.6) * S * 0.46, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d * 0.92;
    const v = r(), sh = 0.55 + 0.45 * (1 - y / S);
    g.fillStyle = `rgb(${(38 + v * 50) * sh | 0},${(66 + v * 62) * sh | 0},${(22 + v * 24) * sh | 0})`;
    g.save(); g.translate(x, y); g.rotate(r() * 3.14); g.beginPath(); g.ellipse(0, 0, 5 + r() * 7, 3 + r() * 4, 0, 0, 7); g.fill(); g.restore();
  }
  const t = tex(c, true, 4); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
export function planeLeaves() { // a spray of plane-tree leaves, 3 m across, each about 15 cm with five points
  const S = 512, r = rng(91), [c, g] = canvas(S, S);
  for (let i = 0; i < 900; i++) {
    const a = r() * 6.283, d = Math.pow(r(), 0.62) * S * 0.45, x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d, v = r(), k = 0.5 + 0.5 * (i / 900); // the ones on top catch the light
    g.fillStyle = `rgb(${(54 + v * 62) * k | 0},${(82 + v * 66) * k | 0},${(24 + v * 26) * k | 0})`;
    g.save(); g.translate(x, y); g.rotate(r() * 6.283); g.scale(1, 0.55 + 0.45 * r()); const R = 9 + r() * 6; g.beginPath();
    for (let j = 0; j < 10; j++) { const q = (j / 10) * 6.283, l = R * (j & 1 ? 0.56 : j === 5 ? 0.5 : 1); g.lineTo(Math.cos(q) * l, Math.sin(q) * l); } g.closePath(); g.fill(); g.restore();
  }
  const t = tex(c, true, 4); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
export function planeBark() { // pale cream and grey-green where the old bark has flaked off, brown-grey where it has not
  const W = 256, H = 512, r = rng(97), [c, g] = canvas(W, H); g.fillStyle = "#a9a28c"; g.fillRect(0, 0, W, H);
  const T = ["#c0b99f", "#8f8c74", "#7c7663", "#b3ad95", "#6d6656", "#9b987f", "#cbc4ab", "#857d68"];
  for (let i = 0; i < 420; i++) { const x = r() * W, y = r() * H, w = 4 + r() * 15, h = w * (1.1 + r() * 1.5); g.fillStyle = T[(r() * T.length) | 0]; for (const ox of [-W, 0, W]) for (const oy of [-H, 0, H]) { if (x + ox < -40 || x + ox > W + 40 || y + oy < -60 || y + oy > H + 60) continue; g.beginPath(); for (let j = 0; j < 14; j++) { const q = (j / 14) * 6.283, l = 0.72 + 0.16 * Math.sin(i * 7.1 + q * 2) + 0.12 * Math.sin(i * 3.3 + q * 3); g.lineTo(x + ox + Math.cos(q) * w * l, y + oy + Math.sin(q) * h * l); } g.closePath(); g.fill(); } }
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < 0.5 ? "40,36,28" : "225,220,200"},${0.05 + r() * 0.1})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 3); }
  return tex(c, true, 4);
}
export function bark() {
  const S = 128, r = rng(59), p = new Paint(S, S, "#6b6558", 240);
  for (let i = 0; i < 260; i++) { const v = 60 + r() * 90; p.g.fillStyle = `rgba(${v | 0},${v * 0.95 | 0},${v * 0.8 | 0},0.6)`; p.g.fillRect(r() * S, r() * S, 3 + r() * 9, 8 + r() * 22); } // plane-tree patches
  p.speckle(r, 1500, 2, 90, 170, 0.5, p.hg);
  return p.maps(2, 4);
}

// ---------- small things ----------
export function glow() { // soft round light, for lamp halos
  const [c, g] = canvas(64, 64), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,236,190,1)"); gr.addColorStop(0.25, "rgba(255,214,150,0.45)"); gr.addColorStop(1, "rgba(255,200,120,0)");
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = tex(c, true, 1); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return t;
}
