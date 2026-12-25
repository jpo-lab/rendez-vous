// Painted sheets for the avenue fronts (src/front-materials.js): shop lettering, window displays, balcony ironwork, and
// plain rooms for when the photographed ones in textures.js are missing.
import * as THREE from "three";
import { rng } from "./textures.js";

// Only names that stand there in the photos: Benlux and its duty-free sign, Café Ruc, Royal Opéra. The other boards have a colour and no word.
export const signs = [
  ["BENLUX", "#0d2443"], ["DUTY FREE", "#12181f"], ["RUC", "#4d1220"], ["", "#2b2621"],
  ["ROYAL OPÉRA", "#4d1a10"], ["", "#4a1c12"], ["", "#e0d8c6"], ["", "#15171a"],
  ["", "#112624"], ["", "#1a2a1f"], ["", "#dcd8ce"], ["", "#2f1d14"],
  ["", "#17181f"], ["", "#23372f"], ["", "#36201a"], ["", "#16182a"],
];
export const inkList = () => signs.map(([, c]) => new THREE.Color(c));

const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; };
const texture = (c, o = {}) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return Object.assign(t, o); };

let atlas = null;
// 2048 x 2048. Top half: eight displays of 512 px (one window wide, standing on the bottom edge, transparent around).
// Bottom half: sixteen words of 1024 x 128, in white; the shader gilds or lights them.
export function shopAtlas() {
  if (atlas) return atlas;
  const [c, g] = sheet(2048, 2048), rand = rng(251);
  const shade = (x, y, w, h, a, b, col) => { // a turned or folded thing: dark edges, light on the left shoulder
    const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, a); l.addColorStop(0.32, col); l.addColorStop(1, b); g.fillStyle = l; };
  const block = (x, y, w, h, col, r = 0) => { shade(x, y, w, h, "#1d1712", "#120e0b", col); g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.fillStyle = "rgba(255,240,215,0.35)"; g.fillRect(x + r, y, w - 2 * r, 2); };
  const cell = (i, draw) => { g.save(); g.translate((i % 4) * 512, i < 4 ? 512 : 0); g.beginPath(); g.rect(0, 0, 512, 512); g.clip(); draw(); g.restore(); };
  const Y = 508, cloths = ["#7d5a3c", "#a98a5f", "#5a2a22", "#2c3a3a", "#c8b591", "#3b3f52"], pick = (a) => a[Math.floor(rand() * a.length)];
  cell(0, () => { // bags on stands of different heights
    for (const [x, top, w] of [[40, 400, 92], [156, 330, 100], [280, 420, 96], [392, 356, 88]]) {
      g.fillStyle = "#a39a89"; g.fillRect(x, top, w, Y - top); g.fillStyle = "rgba(0,0,0,0.28)"; g.fillRect(x + w * 0.72, top, w * 0.28, Y - top); g.fillStyle = "#d8cfbd"; g.fillRect(x, top, w, 5); const bw = w * 0.78, bh = 62 + rand() * 18, bx = x + (w - bw) / 2, by = top - bh, col = pick(cloths);
      g.strokeStyle = "#2b1c12"; g.lineWidth = 5; g.beginPath(); g.ellipse(x + w / 2, by + 6, bw * 0.27, 30, 0, Math.PI, 0); g.stroke();
      block(bx, by, bw, bh, col, 9); g.fillStyle = "rgba(0,0,0,0.3)"; g.beginPath(); g.roundRect(bx + 4, by + 4, bw - 8, bh * 0.42, 6); g.fill(); g.fillStyle = "#c79b52"; g.fillRect(x + w / 2 - 5, by + bh * 0.4, 10, 8);
    }
  });
  cell(1, () => { // two dressed busts
    for (const [x, s, col] of [[150, 1, "#8b8172"], [352, 0.94, "#2f3a4d"]]) {
      g.fillStyle = "#191512"; g.fillRect(x - 4, Y - 150 * s, 8, 150 * s); g.beginPath(); g.ellipse(x, Y - 5, 46, 8, 0, 0, 7); g.fill();
      shade(x - 70 * s, 0, 140 * s, 0, "#241f1b", "#161210", col); const t = Y - 395 * s, b = Y - 120 * s; g.beginPath(); g.moveTo(x - 14, t); g.bezierCurveTo(x - 20, t + 30, x - 72 * s, t + 26, x - 74 * s, t + 64); g.bezierCurveTo(x - 60 * s, t + 120, x - 40 * s, t + 130, x - 50 * s, b);
      g.quadraticCurveTo(x, b + 14, x + 50 * s, b); g.bezierCurveTo(x + 40 * s, t + 130, x + 60 * s, t + 120, x + 74 * s, t + 64); g.bezierCurveTo(x + 72 * s, t + 26, x + 20, t + 30, x + 14, t); g.fill();
      g.fillStyle = "#3a2a1d"; g.beginPath(); g.ellipse(x, t, 15, 8, 0, 0, 7); g.fill(); g.strokeStyle = "rgba(0,0,0,0.35)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, t + 30); g.lineTo(x, b); g.moveTo(x, t + 34); g.lineTo(x - 26, t + 70); g.moveTo(x, t + 34); g.lineTo(x + 26, t + 70); g.stroke();
      g.strokeStyle = pick(["#a23c30", "#c9a864", "#d8d0bf"]); g.lineWidth = 13; g.beginPath(); g.ellipse(x, t + 34, 24, 15, 0, 0, Math.PI); g.stroke();
    }
  });
  const shelves = (rows, item) => rows.forEach((y) => { g.fillStyle = "rgba(20,17,14,0.95)"; g.fillRect(18, y, 476, 6); g.fillStyle = "rgba(255,235,200,0.55)"; g.fillRect(18, y, 476, 2); for (let x = 34; x < 462;) x += item(x, y) + 8 + rand() * 16; });
  cell(2, () => { // books, upright, stacked and face out
    for (const x of [16, 490]) { g.fillStyle = "#1a1411"; g.fillRect(x, 190, 6, Y - 190); }
    shelves([502, 402, 302], (x, y) => { const face = rand() < 0.3, w = face ? 44 : 9 + rand() * 9, h = face ? 60 : 50 + rand() * 26; block(x, y - h, w, h, pick(["#7a2f28", "#d3c6a6", "#2d4153", "#465a3e", "#b28a45", "#8c8478"])); if (face) { g.fillStyle = "rgba(240,230,205,0.8)"; g.fillRect(x + 8, y - h + 10, w - 16, 7); g.fillRect(x + 12, y - h + 23, w - 24, 3); } return face ? w : w - 6; });
  });
  cell(3, () => { // bottles on glass shelves
    shelves([502, 420, 338], (x, y) => { const w = 18 + rand() * 20, h = 26 + rand() * 32; block(x, y - h, w, h, pick(["#d9b878", "#c98d62", "#a7b9b8", "#d8cfc0", "#6b3b4a"]), 4); g.fillStyle = "#2a231d"; g.fillRect(x + w * 0.32, y - h - 11, w * 0.36, 11); g.fillStyle = "rgba(255,250,235,0.6)"; g.fillRect(x + w * 0.2, y - h + 4, 2.5, h - 8); return w; });
  });
  cell(4, () => { // velvet necks and watches on plinths
    for (const [x, top] of [[70, 380], [190, 320], [316, 392], [430, 344]]) {
      block(x - 40, top, 80, Y - top, "#3a3330"); shade(x - 32, 0, 64, 0, "#4b443c", "#2c2722", "#b9ab95");
      g.beginPath(); g.moveTo(x - 12, top - 86); g.lineTo(x + 12, top - 86); g.bezierCurveTo(x + 12, top - 54, x + 38, top - 56, x + 34, top - 28); g.lineTo(x + 22, top); g.lineTo(x - 22, top); g.lineTo(x - 34, top - 28); g.bezierCurveTo(x - 38, top - 56, x - 12, top - 54, x - 12, top - 86); g.fill();
      g.strokeStyle = "#e3c27c"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 13, top - 72); g.quadraticCurveTo(x, top - 6, x + 13, top - 72); g.stroke();
    }
  });
  cell(5, () => { // cakes on stands
    for (const [x, top, r] of [[86, 440, 58], [226, 392, 66], [372, 446, 60], [462, 400, 40]]) {
      g.fillStyle = "#8f8a80"; g.fillRect(x - 5, top, 10, Y - top); g.beginPath(); g.ellipse(x, Y - 4, 30, 6, 0, 0, 7); g.fill(); g.fillStyle = "#d9d5cb"; g.beginPath(); g.ellipse(x, top, r, 8, 0, 0, 7); g.fill();
      for (let k = 0; k < 3; k++) for (let j = -2 + k * 0.5; j <= 2 - k * 0.5; j++) block(x + j * r * 0.36 - r * 0.16, top - 24 - k * 23, r * 0.32, 21, pick(["#d79a9b", "#cbb06f", "#a9b487", "#6a3d2b", "#e6d9bb"]), 8);
    }
  });
  // bistro chairs of cane: put up on the table for the night, or stacked beside it
  const chair = (x, y, k, up) => { g.save(); g.translate(x, y); g.scale(k, up ? -k : k); g.strokeStyle = "#4a3019"; g.lineWidth = 7;
    for (const [a, b] of [[-31, -25], [31, 25], [-15, -19], [15, 19]]) { g.beginPath(); g.moveTo(a, 0); g.lineTo(b, -84); g.stroke(); } g.lineWidth = 4; g.beginPath(); g.moveTo(-27, -34); g.lineTo(27, -34); g.stroke();
    g.fillStyle = "#8a6d42"; g.beginPath(); g.roundRect(-35, -96, 70, 15, 6); g.fill(); g.fillStyle = "rgba(94,72,40,0.92)"; g.beginPath(); g.moveTo(-27, -98); g.bezierCurveTo(-36, -186, 36, -186, 27, -98); g.fill(); g.lineWidth = 7; g.stroke();
    g.strokeStyle = "rgba(196,166,112,0.7)"; g.lineWidth = 2; for (let i = -4; i <= 4; i++) { g.beginPath(); g.moveTo(i * 6, -102); g.lineTo(i * 5, -156); g.stroke(); } g.restore(); };
  const table = (x) => { g.fillStyle = "#17130f"; g.fillRect(x - 6, Y - 150, 12, 150); g.beginPath(); g.ellipse(x, Y - 5, 44, 7, 0, 0, 7); g.fill(); g.fillStyle = "#6d6352"; g.fillRect(x - 78, Y - 156, 156, 9); g.fillStyle = "#c09a55"; g.fillRect(x - 78, Y - 149, 156, 4); };
  cell(6, () => { chair(116, Y - 156 - 98, 0.95, true); chair(196, Y - 156 - 98, 0.95, true); table(156); for (let k = 4; k >= 0; k--) chair(392 + k * 5, Y - k * 30, 1.12, false); });
  cell(7, () => { // clipped shrubs in square planters
    for (const [x, k] of [[96, 1], [256, 0.82], [416, 1]]) {
      const top = Y - 96; g.fillStyle = "#4a4742"; g.fillRect(x - 46, top, 92, Y - top); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x + 20, top, 26, Y - top); g.fillStyle = "#8a857a"; g.fillRect(x - 50, top, 100, 7);
      for (let i = 0; i < 520; i++) { const a = rand() * 6.283, q = Math.sqrt(rand()), px = Math.cos(a) * q * 58 * k, py = Math.sin(a) * q * 92 * k, l = 0.5 + 0.5 * (-px / 60 - py / 95) * 0.5 + rand() * 0.25; g.fillStyle = `rgb(${26 + l * 44},${40 + l * 62},${18 + l * 26})`; g.save(); g.translate(x + px, top - 92 * k + py + 6); g.rotate(rand() * 3.14); g.beginPath(); g.ellipse(0, 0, 8, 3.6, 0, 0, 7); g.fill(); g.restore(); }
    }
  });

  signs.forEach(([name], i) => {
    const x = (i % 2) * 1024 + 512, y = 2048 - (i >> 1) * 128 - 64, serif = [4, 5, 6, 9, 13, 14].includes(i);
    g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = serif ? '600 84px Didot, "Bodoni 72", Georgia, serif' : '700 78px "Libertinus Sans", Optima, Futura, Helvetica, sans-serif';
    g.letterSpacing = serif ? "8px" : "16px"; g.fillText(name, x + 6, y + 5, 990);
  });
  return (atlas = { map: texture(c, { premultiplyAlpha: true }) });
}

// Balcony ironwork, one period: 1.5 m long, 1 m high. Scrolled panels between pairs of plain bars, as along the avenue.
export function ironwork() {
  const W = 1024, H = 683, m = 683, [c, g] = sheet(W, H); g.strokeStyle = g.fillStyle = "#1b1c1e"; g.lineCap = "round"; g.lineJoin = "round";
  const barX = (x, w = 0.018) => g.fillRect((x - w / 2) * m, 0.03 * m, w * m, 0.95 * m), rail = (y, h) => g.fillRect(0, y * m, W, h * m);
  rail(0, 0.032); rail(0.105, 0.014); rail(0.87, 0.014); rail(0.955, 0.026);
  for (const x of [0.06, 0.18, 1.32, 1.44]) barX(x); for (const x of [0.12, 1.38]) { barX(x, 0.012); g.beginPath(); g.ellipse(x * m, 0.5 * m, 13, 34, 0, 0, 7); g.fill(); }
  for (let x = 0.03; x < 1.5; x += 0.06) { g.lineWidth = 5; g.beginPath(); g.arc(x * m, 0.068 * m, 13, 0, 7); g.stroke(); g.beginPath(); g.arc(x * m, 0.914 * m, 14, 0, 7); g.stroke(); } // small rings above and below
  const spiral = (cx, cy, r, a0, turns, dir, w) => { g.lineWidth = w; g.beginPath(); for (let i = 0; i <= 70; i++) { const t = i / 70, a = a0 + dir * t * turns * 6.283, q = r * (1 - 0.86 * t); g[i ? "lineTo" : "moveTo"]((cx + Math.cos(a) * q) * m, (cy + Math.sin(a) * q) * m); } g.stroke(); const e = a0 + dir * turns * 6.283; g.beginPath(); g.arc((cx + Math.cos(e) * r * 0.14) * m, (cy + Math.sin(e) * r * 0.14) * m, w * 1.05, 0, 7); g.fill(); };
  const curve = (w, ...p) => { g.lineWidth = w; g.beginPath(); g.moveTo(p[0] * m, p[1] * m); g.bezierCurveTo(...p.slice(2).map((v) => v * m)); g.stroke(); };
  for (const s of [-1, 1]) { const X = (x) => 0.75 + s * x, d = -s;
    spiral(X(0.315), 0.30, 0.155, s > 0 ? Math.PI : 0, 1.7, s, 12); spiral(X(0.33), 0.68, 0.145, s > 0 ? Math.PI : 0, 1.6, -s, 12); // the two great volutes
    curve(12, X(0.16), 0.30, X(0.13), 0.42, X(0.13), 0.56, X(0.185), 0.68); spiral(X(0.075), 0.70, 0.07, s > 0 ? 0 : Math.PI, 1.4, s, 9); curve(9, X(0.145), 0.70, X(0.15), 0.80, X(0.08), 0.84, X(0.0), 0.86);
    curve(9, X(0.0), 0.60, X(0.10), 0.52, X(0.10), 0.30, X(0.035), 0.20); curve(8, X(0.45), 0.49, X(0.40), 0.47, X(0.30), 0.50, X(0.20), 0.49);
    for (const [px, py, a] of [[0.045, 0.235, 0.5], [0.085, 0.29, 0.95]]) { g.beginPath(); g.ellipse(X(px) * m, py * m, 11, 34, s * a, 0, 7); g.fill(); } } // palmette
  for (let x = 0.27; x < 1.27; x += 0.12) barX(x, 0.0085); // slim uprights behind the scrolls
  g.beginPath(); g.ellipse(0.75 * m, 0.205 * m, 12, 40, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0.75 * m, 0.45 * m, 17, 46, 0, 0, 7); g.fill(); g.fillRect(0.744 * m, 0.24 * m, 0.012 * m, 0.63 * m);
  return texture(c, { wrapS: THREE.RepeatWrapping });
}

export function paintedRooms() { // eight plain rooms in perspective, in the layout of the photographed sheet
  const [c, g] = sheet(1024, 512), rand = rng(77);
  for (let i = 0; i < 8; i++) {
    g.save(); g.translate((i % 4) * 256, (i >> 2) * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); const wall = ["#8d7b66", "#7c7f7a", "#93826e", "#6f6259"][i % 4], poly = (col, ...p) => { g.fillStyle = col; g.beginPath(); for (let k = 0; k < p.length; k += 2) g.lineTo(p[k], p[k + 1]); g.fill(); };
    poly("#b5ab9c", 0, 0, 256, 0, 176, 84, 80, 84); poly("#5b4635", 0, 256, 256, 256, 176, 168, 80, 168); poly("#6d5f52", 0, 0, 80, 84, 80, 168, 0, 256); poly("#776859", 256, 0, 176, 84, 176, 168, 256, 256); g.fillStyle = wall; g.fillRect(80, 84, 96, 84);
    for (let y = 98; y < 160; y += 15) { g.fillStyle = "#3b2d22"; g.fillRect(88, y + 9, 80, 3); for (let x = 90; x < 164; x += 6) { g.fillStyle = `hsl(${20 + rand() * 40},${20 + rand() * 25}%,${25 + rand() * 40}%)`; g.fillRect(x, y + rand() * 3, 4, 9); } }
    for (const x of [100, 156]) { const l = g.createRadialGradient(x, 40, 1, x, 40, 30); l.addColorStop(0, "#fff1cf"); l.addColorStop(1, "rgba(255,225,170,0)"); g.fillStyle = l; g.fillRect(x - 32, 8, 64, 64); }
    g.restore();
  }
  return texture(c);
}
