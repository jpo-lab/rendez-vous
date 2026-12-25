// Place de la Concorde: obelisk, the two fountains, statues of cities, rostral columns, Marly horses.
// Sizes and their evidence: references/concorde.md. The palaces are in src/concorde-palaces.js, the bridge and the Assembly in src/concorde-river.js.
import * as THREE from "three";
import { terrain } from "./data.js";
import { frame, capital, figure } from "./garnier.js";
import { taper } from "./sacre-coeur.js";
import { horse } from "./tuileries.js";
import { buildPalaces } from "./concorde-palaces.js";
import { buildBridge, buildBourbon, bourbonStatue } from "./concorde-river.js";

const PI = Math.PI, SIDES = [-1, 1], RAD = PI / 180;
export const AXIS = [0.9025, 0.4306]; // the square's long street-side direction
const OB = [816.45, 1170.3], FOUNTAINS = [[844.1, 1113], [788.7, 1227.8]];
const black = [0.03, 0.031, 0.034], green = [0.022, 0.095, 0.06], verd = [0.03, 0.072, 0.05], gold = [0.72, 0.42, 0.09], granite = [0.3, 0.285, 0.27], stone = [0.5, 0.42, 0.3], trim = [0.46, 0.385, 0.275], old = [0.36, 0.325, 0.27], dark = [0.02, 0.02, 0.022], iron = [0.025, 0.03, 0.03];

const CITIES = [["LYON", 855.4, 1286.2], ["MARSEILLE", 825.1, 1308.6], ["NANTES", 701.5, 1211.8], ["BORDEAUX", 702.7, 1249.5], ["BREST", 777.6, 1054.4], ["STRASBOURG", 931.6, 1128.5], ["LILLE", 930.1, 1090.8], ["ROUEN", 807.8, 1032]];
const ROSTRAL = [[726.3, 1160.5], [846.6, 1048.7], [752.8, 1105.6], [886.7, 1220.8], [892.2, 1070.8], [785.8, 1291.8], [900.1, 1193.2], [914.9, 1162.3], [740.2, 1269.8], [871.2, 1252.9], [700, 1223.1], [835, 1303.4], [797.9, 1036.9]];
const MARLY = [[725.6, 1108.3, 1], [711.8, 1137.2, -1]];
const by = (list, x, z, r) => list.some((q) => Math.hypot(q[q.length > 2 && typeof q[0] === "string" ? 1 : 0] - x, q[typeof q[0] === "string" ? 2 : 1] - z) < r);

// ---------- what the rest of the game must leave out ----------
export const concordeFountain = (x, z) => by(FOUNTAINS, x, z, 14);
export const concordeStatue = (x, z) => by(CITIES, x, z, 2) || by(MARLY.map((m) => m.slice(0, 2)), x, z, 3) || Math.hypot(OB[0] - x, OB[1] - z) < 3 || bourbonStatue(x, z);
export const rostralLamp = (x, z) => by(ROSTRAL, x, z, 1.6);
export const bridgeLamp = (x, z) => { const p = x - 706.4, q = z - 1398.4; return Math.abs(p * 0.8998 + q * 0.4362) < 22 && Math.abs(p * 0.4362 - q * 0.8998) < 84; }; // on the Pont de la Concorde, not below it
export function oldLantern(x, z) { // the cast-iron lanterns of the square and of the bridge
  if (x < 640 || x > 1000 || z < 960 || z > 1500) return false; const a = x - OB[0], b = z - OB[1], s = a * AXIS[0] + b * AXIS[1], d = -a * AXIS[1] + b * AXIS[0];
  return Math.abs(s) < 112 && Math.abs(d) < 178 || bridgeLamp(x, z); }

// ---------- carved signs of the obelisk, as shapes in a 100 x 100 box ----------
const G = {
  falcon: "M30 12C38 4 52 8 54 20L60 34C74 46 86 66 96 96L78 84L66 78L62 92L72 92L72 97L50 97L54 78C38 74 28 56 30 36L18 27L30 22Z", disc: "M50 8A42 42 0 1 0 50.1 8ZM50 38A12 12 0 1 1 49.9 38Z",
  bull: "M8 42L3 26L10 31L15 20L19 32L30 36L82 36C92 38 95 50 92 62L97 80L92 80L88 62L86 93L79 93L77 67L37 67L34 93L27 93L25 63L17 55L7 51Z", duck: "M12 24C14 8 32 8 31 24L35 44L74 44L99 34L85 60C74 74 50 76 40 71L42 91L52 96L33 96L34 70C23 62 23 46 24 34L7 31Z",
  owl: "M30 8L70 8L74 28C82 50 80 76 93 97L76 85L65 85L67 97L42 97L44 85C27 70 26 40 30 8ZM42 20A6 6 0 1 0 42.1 20ZM58 20A6 6 0 1 0 58.1 20Z", viper: "M4 60C12 46 24 50 28 59C39 77 58 72 70 61L97 59L97 69L73 71C54 86 31 86 20 69L14 65L12 77L5 74ZM8 48L3 33L12 47ZM17 47L20 32L23 49Z",
  water: "M2 56L14 38L26 56L38 38L50 56L62 38L74 56L86 38L98 56L98 68L86 50L74 68L62 50L50 68L38 50L26 68L14 50L2 68Z", mouth: "M2 50C25 24 75 24 98 50C75 76 25 76 2 50ZM16 50C35 64 65 64 84 50C65 37 35 37 16 50Z", basket: "M4 34L96 34C90 80 10 80 4 34Z", bread: "M10 68C12 28 88 28 90 68Z",
  reed: "M42 3C68 18 64 52 55 60L55 97L45 97L45 60C38 44 36 20 42 3Z", ankh: "M45 48C18 40 25 3 50 3C75 3 82 40 55 48L55 50L84 50L84 61L55 61L55 98L45 98L45 61L16 61L16 50L45 50ZM50 14C35 14 35 36 50 41C65 36 65 14 50 14Z", was: "M50 3L73 14L55 20L55 89L65 98L54 96L50 92L43 99L45 88L45 18L33 12Z",
  bee: "M8 40L25 32L30 44L44 40L28 7L46 4L57 38L71 8L84 17L65 46L96 62L89 72L58 59L51 63L45 87L37 87L42 61L30 59L20 85L14 82L23 54Z", sedge: "M47 3L55 3L55 30L80 20L83 30L55 43L55 90L72 97L28 97L45 90L45 43L17 30L20 20L45 30Z", eye: "M2 46C25 16 75 16 98 46C75 68 25 68 2 46ZM18 46C35 56 65 56 82 46C65 31 35 31 18 46ZM50 35A10 10 0 1 0 50.1 35Z",
  stool: "M18 8L82 8L82 92L18 92ZM32 22L32 78L68 78L68 22Z", board: "M3 48L97 48L97 70L3 70ZM10 46L10 30L18 30L18 46ZM26 46L26 30L34 30L34 46ZM42 46L42 30L50 30L50 46ZM58 46L58 30L66 30L66 46ZM74 46L74 30L82 30L82 46Z", leg: "M28 5L46 5L49 68L86 82L86 95L28 95Z", god: "M38 6C56 2 62 20 53 29L68 44L72 70L93 74L93 97L16 97L20 50L35 30Z",
  tri: "M50 5L92 97L8 97ZM50 40L69 85L31 85Z", arm: "M3 44L80 44L97 34L97 50L84 58L18 58L18 74L3 74Z", lines: "M8 20L92 20L92 32L8 32ZM8 44L92 44L92 56L8 56ZM8 68L92 68L92 80L8 80Z", three: "M12 6L26 6L26 94L12 94ZM43 6L57 6L57 94L43 94ZM74 6L88 6L88 94L74 94Z",
  king: "M30 8C44 2 55 14 50 25L46 30L60 39L82 32L84 40L60 51L51 49L49 62L68 78L95 86L95 95L18 95L12 84L34 69L23 46L30 32L25 24Z", amun: "M56 1L63 1L61 22L65 30L59 40L73 50L75 64L97 64L97 97L60 97L60 77L47 75L39 92L25 97L23 92L34 88L36 64L58 60L54 52L31 57L31 95L27 95L26 50L50 44L52 38L45 32L50 24ZM67 1L74 3L67 22L63 22Z",
};
// Top to bottom. A name, or [names side by side], with a height in column widths; "c" is a cartouche, "s" the striped panel.
const SIDE_A = [["bull", 0.6], ["arm", 0.4], [["three", "god"], 0.6], ["duck", 0.7], ["s", 0.8], ["owl", 0.85], [["reed", "god"], 0.7], ["water", 0.3], ["basket", 0.35], ["disc", 0.55], ["falcon", 0.9], [["bread", "bread"], 0.35], ["viper", 0.45], [["reed", "reed", "was"], 0.75], ["board", 0.45], ["water", 0.3], ["duck", 0.75], ["mouth", 0.35], [["sedge", "bee"], 0.6], [["bread", "bread"], 0.28], ["c", 1.9], ["duck", 0.7], ["water", 0.3], ["c2", 1.9], ["owl", 0.8], ["lines", 0.5], [["leg", "arm"], 0.55], ["basket", 0.32], ["falcon", 0.9], ["eye", 0.4], [["god", "reed"], 0.7], ["three", 0.55], ["water", 0.3], [["sedge", "bee"], 0.65], [["bread", "bread"], 0.26], ["c", 2.1], ["duck", 0.75], ["c2", 2.1], [["tri", "ankh"], 0.7]];
const MIDDLE = [["bull", 0.62], [["disc", "arm"], 0.4], ["god", 0.65], ["bread", 0.35], ["s", 0.8], ["owl", 0.85], ["owl", 0.85], ["falcon", 0.95], ["duck", 0.7], ["viper", 0.45], ["lines", 0.45], ["falcon", 1], ["mouth", 0.35], ["three", 0.75], ["disc", 0.5], ["duck", 0.7], [["reed", "god", "reed"], 0.7], [["sedge", "bee"], 0.62], ["c", 1.9], ["falcon", 0.95], ["stool", 0.7], ["eye", 0.4], ["water", 0.3], ["owl", 0.85], ["board", 0.4], ["falcon", 1], ["mouth", 0.35], [["leg", "bread"], 0.5], ["basket", 0.32], ["disc", 0.55], ["water", 0.3], ["god", 0.7], ["duck", 0.75], ["c", 2.1], ["disc", 0.5], ["duck", 0.7], ["c2", 2.1], [["ankh", "leg"], 0.7]];
const SIDE_B = [["bull", 0.6], ["bread", 0.3], [["reed", "ankh", "reed"], 0.7], ["viper", 0.42], ["s", 0.8], ["three", 0.6], ["duck", 0.75], ["eye", 0.4], [["god", "was"], 0.7], ["lines", 0.5], ["owl", 0.85], ["water", 0.3], ["arm", 0.4], ["duck", 0.7], ["three", 0.75], ["basket", 0.32], ["falcon", 0.9], ["mouth", 0.35], [["bread", "disc"], 0.4], [["sedge", "bee"], 0.6], ["c2", 1.9], ["water", 0.3], ["owl", 0.85], ["c", 1.9], ["board", 0.42], [["reed", "leg"], 0.7], ["viper", 0.42], ["duck", 0.75], ["water", 0.3], ["falcon", 0.9], ["lines", 0.45], ["stool", 0.6], ["arm", 0.38], [["sedge", "bee"], 0.65], [["bread", "bread"], 0.26], ["c2", 2.1], ["disc", 0.5], ["c", 2.1], [["ankh", "tri"], 0.7]];
const FW = 512, FH = 4096, SHAFT = 20.9, WB = 1.21, WT = 0.775; // one face of the texture; the shaft: height, half widths at foot and top
function carve(g, x0, flip) { // recesses in black on white
  const put = (name, x, y, w, h) => { const p = new Path2D(G[name]); g.save(); g.translate(x, y); g.scale(w / 100, h / 100); g.fill(p, "evenodd"); g.restore(); };
  const sq = (y) => (FH / SHAFT) / (FW / (2 * (WT + (WB - WT) * (y / FH)))); // height in pixels of something as tall as it is wide, per pixel of width
  g.fillStyle = "#000"; g.strokeStyle = "#000"; g.lineWidth = 3;
  { const k = sq(200), h = 470 * 0.8 * k; g.strokeRect(x0 + 34, 30, 444, h); put("king", x0 + (flip ? 270 : 50), 30 + h * 0.4, 175, h * 0.58); put("amun", x0 + (flip ? 60 : 262), 34, 200, h * 0.95); // the offering
    g.save(); g.restore(); put("disc", x0 + (flip ? 400 : 62), 40, 44, 44 * k); put("viper", x0 + (flip ? 300 : 120), 42, 60, 40 * k); for (let i = 0; i < 6; i++) put(["reed", "water", "bread", "duck", "mouth", "god"][i], x0 + (flip ? 280 : 128) + (i % 3) * 42, 44 + 44 * k + (i >> 1) * 20, 32, 32 * k); g.fillRect(x0 + 40, 30 + h - 6, 432, 5); }
  const top = 30 + 376 * sq(200) + 18, end = FH * 0.963;
  g.fillRect(x0 + 180, top, 152, 9); for (const x of [36, 182, 330, 476]) g.fillRect(x0 + x - 1, top + 20, 3, end - top - 20);
  [[SIDE_A, 40, 138], [MIDDLE, 186, 140], [SIDE_B, 334, 138]].forEach(([list, x, w], ci) => {
    const xx = x0 + (flip ? 512 - x - w : x); put("disc", xx + 6, top + 26, w * 0.34, w * 0.34 * sq(300)); put("falcon", xx + w * 0.26, top + 24, w * 0.72, w * 1.2 * sq(300)); g.fillRect(xx + w * 0.44, top + 22, 5, w * 0.4 * sq(300)); g.fillRect(xx + w * 0.55, top + 20, 5, w * 0.4 * sq(300)); // the crowned falcon
    let y = top + 34 + w * 1.25 * sq(300); const total = list.reduce((a, q) => a + q[1] + 0.1, 0), avg = (end - y) / total;
    for (const [n, h] of list) { const H = avg * h, W = w - 14, X = xx + 7;
      if (n === "s") { g.fillRect(X, y, W, 5); g.fillRect(X, y + 12, W, 4); for (let i = 0; i < 9; i++) g.fillRect(X + (i * W) / 9 + 2, y + 22, W / 18, H - 22); }
      else if (n === "c" || n === "c2") { g.lineWidth = 6; const r = W * 0.36; g.beginPath(); g.roundRect(X + 10, y + 3, W - 20, H - 14, [r, r, r, r]); g.stroke(); g.fillRect(X + 8, y + H - 10, W - 16, 6); const a = X + W * 0.24, q = W * 0.52;
        if (n === "c") { put("disc", a + q * 0.18, y + H * 0.07, q * 0.64, H * 0.15); put("god", a - 4, y + H * 0.25, q * 0.55, H * 0.28); put("god", a + q * 0.5, y + H * 0.25, q * 0.55, H * 0.28); put("sedge", a, y + H * 0.57, q * 0.45, H * 0.3); put("three", a + q * 0.48, y + H * 0.6, q * 0.5, H * 0.26); }
        else { put("disc", a, y + H * 0.07, q * 0.46, H * 0.12); put("was", a + q * 0.6, y + H * 0.06, q * 0.3, H * 0.34); put("board", a, y + H * 0.42, q, H * 0.14); put("water", a, y + H * 0.56, q, H * 0.09); put("bread", a + q * 0.1, y + H * 0.67, q * 0.36, H * 0.08); put("leg", a + q * 0.55, y + H * 0.66, q * 0.4, H * 0.2); } }
      else if (Array.isArray(n)) n.forEach((m, i) => put(m, X + (i * W) / n.length + 2, y, W / n.length - 5, H)); else put(n, X + (W - Math.min(W, W * (h > 0.6 ? 0.92 : 0.86))) / 2, y, W * (h > 0.6 ? 0.92 : 0.86), H);
      y += H + avg * 0.1; } });
}
const canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const speckle = (g, x, y, w, h, n, cols, seed = 5) => { let s = seed; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < n; i++) { g.fillStyle = cols[Math.floor(r() * cols.length)]; const q = 1 + r() * 2.6; g.fillRect(x + r() * w, y + r() * h, q, q); } };
function glyphs() { // colour and relief of two different faces, side by side
  if (typeof document === "undefined") return {};
  const h = canvas(FW * 2, FH), g = h.getContext("2d", { willReadFrequently: true }); g.fillStyle = "#fff"; g.fillRect(0, 0, FW * 2, FH); carve(g, 0, false); carve(g, FW, true);
  const c = canvas(FW * 2, FH), k = c.getContext("2d"); k.fillStyle = "#a38672"; k.fillRect(0, 0, FW * 2, FH); speckle(k, 0, 0, FW * 2, FH, 90000, ["rgba(70,50,42,.35)", "rgba(214,184,166,.4)", "rgba(150,108,90,.45)", "rgba(40,34,32,.3)"]);
  for (let i = 0; i < 26; i++) { const x = (i * 377) % 1024, w = 20 + ((i * 61) % 70), q = k.createLinearGradient(x, 0, x + w, 0); q.addColorStop(0, "rgba(60,46,40,0)"); q.addColorStop(0.5, "rgba(60,46,40,.13)"); q.addColorStop(1, "rgba(60,46,40,0)"); k.fillStyle = q; k.fillRect(x, (i * 911) % 2500, w, 900 + ((i * 531) % 1500)); } // rain streaks
  k.globalAlpha = 0.42; k.globalCompositeOperation = "multiply"; k.drawImage(h, 0, 0); k.globalAlpha = 1; k.globalCompositeOperation = "source-over";
  const src = g.getImageData(0, 0, FW * 2, FH).data, n = canvas(FW * 2, FH), q = n.getContext("2d"), out = q.createImageData(FW * 2, FH), W = FW * 2, S = new Float32Array(W * FH);
  for (let y = 1; y < FH - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; S[i] = (src[i * 4] * 2 + src[(i - 1) * 4] + src[(i + 1) * 4] + src[(i - W) * 4] + src[(i + W) * 4]) / 1530; }
  for (let y = 0; y < FH; y++) for (let x = 0; x < W; x++) { const i = y * W + x, dx = x > 1 && x < W - 2 ? S[i - 1] - S[i + 1] : 0, dy = y > 1 && y < FH - 2 ? S[i + W] - S[i - W] : 0, l = Math.hypot(dx * 1.6, dy * 1.6, 1); out.data[i * 4] = 127.5 + (127.5 * dx * 1.6) / l; out.data[i * 4 + 1] = 127.5 + (127.5 * dy * 1.6) / l; out.data[i * 4 + 2] = 127.5 + 127.5 / l; out.data[i * 4 + 3] = 255; }
  q.putImageData(out, 0, 0); const map = new THREE.CanvasTexture(c), normalMap = new THREE.CanvasTexture(n); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = normalMap.anisotropy = 8; return { map, normalMap };
}

// ---------- lettering ----------
export const uvs = {}; const area = (id, x, y, w, h) => (uvs[id] = [(x + 1) / 2048, (x + w - 1) / 2048, 1 - (y + h - 1) / 1024, 1 - (y + 1) / 1024]);
area("fr", 0, 0, 500, 890); area("la", 512, 0, 500, 890); area("ma", 1024, 0, 500, 890); area("an", 0, 905, 1500, 110); CITIES.forEach(([n], i) => area(n, 1560, 10 + i * 80, 480, 64));
const FRENCH = [["EN PRÉSENCE DU ROI", 30], ["LOUIS PHILIPPE Iᴱᴿ", 40], ["CET OBÉLISQUE", 26], ["TRANSPORTÉ DE LOUQSOR EN FRANCE", 23], ["A ÉTÉ DRESSÉ SUR CE PIÉDESTAL", 23], ["PAR M. LEBAS, INGÉNIEUR", 28], ["AUX APPLAUDISSEMENTS", 23], ["D'UN PEUPLE IMMENSE", 23], ["LE XXV OCTOBRE", 26], ["M DCCC XXXVI", 28]];
const LATIN = [["LUDOVICUS PHILIPPUS I", 38], ["FRANCORUM REX", 34], ["UT ANTIQUISSIMUM ARTIS AEGYPTIACAE OPUS", 20], ["IDEMQUE", 20], ["RECENTIS GLORIAE AD NILUM ARMIS PARTAE", 20], ["INSIGNE MONUMENTUM", 22], ["FRANCIAE AB IPSA AEGYPTO DONATUM", 21], ["POSTERITATI PROROGARET", 22], ["OBELISCUM", 22], ["ERIGENDUM CURAVIT", 20], ["D XXV OCTOB A M DCCC XXXVI", 26], ["ANNO REGNI SEPTIMO", 24]];
function signs() {
  if (typeof document === "undefined") return null; const c = canvas(2048, 1024), g = c.getContext("2d"), or = "#d9a63a"; g.textAlign = "center"; g.textBaseline = "middle";
  for (const x of [0, 512, 1024]) { g.fillStyle = "#8d8a86"; g.fillRect(x, 0, 506, 890); speckle(g, x, 0, 506, 890, 9000, ["rgba(50,48,46,.45)", "rgba(210,205,198,.4)", "rgba(120,100,92,.4)"], x + 7); }
  const text = (list, x) => { const n = list.length; list.forEach(([t, s], i) => { g.font = `600 ${s}px Optima, "Gill Sans", sans-serif`; const y = 90 + (i * 640) / (n - 1); g.fillStyle = "rgba(25,18,8,.6)"; g.fillText(t, x + 251, y + 2, 440); g.fillStyle = or; g.fillText(t, x + 250, y, 440); }); };
  text(FRENCH, 0); text(LATIN, 512);
  g.strokeStyle = or; g.fillStyle = or; g.lineWidth = 7; const L = (...p) => { g.beginPath(); for (let i = 0; i < p.length; i += 2) g[i ? "lineTo" : "moveTo"](1024 + p[i], p[i + 1]); g.stroke(); };
  g.fillRect(1024 + 60, 250, 380, 9); L(90, 250, 90, 120, 210, 120, 210, 250); L(90, 120, 210, 250); L(210, 150, 330, 215, 330, 250); L(110, 120, 150, 70, 190, 120); L(360, 250, 385, 80, 410, 250); L(370, 180, 400, 180); L(395, 250, 420, 80, 445, 250); g.fillRect(1024 + 230, 216, 90, 34); // the lowering ramp and its sheers
  g.fillRect(1024 + 60, 395, 370, 6); g.fillRect(1024 + 60, 435, 370, 6); L(60, 398, 60, 438); for (let i = 0; i < 9; i++) L(90 + i * 38, 380, 90 + i * 38, 455); g.fillRect(1024 + 150, 405, 200, 26); g.beginPath(); g.moveTo(1024 + 430, 395); g.lineTo(1024 + 480, 418); g.lineTo(1024 + 430, 441); g.fill();
  L(90, 640, 330, 540); L(100, 660, 345, 560); L(330, 540, 345, 560); L(230, 640, 270, 575); L(120, 690, 420, 690); g.beginPath(); g.arc(1024 + 390, 610, 34, 0, 7); g.stroke(); g.beginPath(); g.arc(1024 + 390, 610, 8, 0, 7); g.fill();
  g.fillStyle = "#6b604e"; g.fillRect(0, 905, 1500, 110); g.font = `600 88px "Times New Roman", serif`; if ("letterSpacing" in g) g.letterSpacing = "10px"; g.fillStyle = "rgba(20,14,6,.7)"; g.fillText("ASSEMBLÉE NATIONALE", 753, 967, 1440); g.fillStyle = "#e0b04a"; g.fillText("ASSEMBLÉE NATIONALE", 750, 963, 1440);
  CITIES.forEach(([n], i) => { g.fillStyle = "#8f867a"; g.fillRect(1560, 10 + i * 80, 480, 64); g.font = "600 48px Optima, 'Gill Sans', sans-serif"; g.fillStyle = "#3c362d"; g.fillText(n, 1800, 44 + i * 80, 440); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function band() { // the coursed ground floors: 4 m square, eight courses with sunk joints
  if (typeof document === "undefined") return null; const c = canvas(512, 512), g = c.getContext("2d"); g.fillStyle = "#b9ad98"; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < 8; r++) for (let i = 0; i < 4; i++) { const x = i * 128 + (r % 2) * 64, y = r * 64, v = ((r * 37 + i * 53) % 17) - 8; g.fillStyle = `rgb(${186 + v},${174 + v},${153 + v})`; for (const o of [0, -512]) { g.fillRect(x + o, y, 128, 64); } }
  speckle(g, 0, 0, 512, 512, 5000, ["rgba(90,76,56,.14)", "rgba(255,250,235,.16)"]);
  for (let r = 0; r < 8; r++) { const y = r * 64; g.fillStyle = "rgba(44,34,22,.72)"; g.fillRect(0, y + 56, 512, 6); g.fillStyle = "rgba(255,248,228,.4)"; g.fillRect(0, y + 62, 512, 2); g.fillStyle = "rgba(44,34,22,.34)"; for (let i = 0; i < 4; i++) g.fillRect(i * 128 + (r % 2) * 64, y, 3, 56); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function materials(M) {
  if (M.ccPlain) return; const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), metalness: 0, ...o });
  const share = (m, id) => { m.userData = { ...M[id].userData }; m.onBeforeCompile = M[id].onBeforeCompile; m.customProgramCacheKey = M[id].customProgramCacheKey; return m; }, own = (m, id) => { share(m, "scGlass"); m.userData.hookKey = id; m.customProgramCacheKey = () => id; return m; };
  M.ccStone = share(M.stone.clone(), "scStone"); M.ccStone.color.setRGB(3.2, 3.3, 3.2); M.ccPlain = share(std({ roughness: 0.84, side: THREE.DoubleSide }), "scStone"); M.ccBand = share(std({ map: band(), roughness: 0.88, side: THREE.DoubleSide }), "scTile");
  M.ccSign = own(std({ map: signs(), roughness: 0.7 }), "ccSign"); M.ccGlyph = own(std({ ...glyphs(), roughness: 0.72 }), "ccGlyph"); M.ccBronze = own(std({ roughness: 0.42, metalness: 0.3, envMapIntensity: 1.1, side: THREE.DoubleSide }), "ccBronze"); M.ccGold = own(std({ roughness: 0.34, metalness: 0.5, envMapIntensity: 1.1, side: THREE.DoubleSide }), "ccGold");
  for (const k of Object.keys(M)) if (k.startsWith("cc")) M[k].name = k; // for test/concorde-cost.mjs
}
const KEYS = { opStone: "ccStone", opPlain: "ccPlain", opGlass: "scGlass", opSign: "ccSign", opGilt: "ccGold" };
export const siteAt = (o, ex = AXIS) => ({ O: o, EX: ex, EZ: [-ex[1], ex[0]], keys: KEYS });

// ---------- obelisk ----------
function obelisk(geo, W) {
  const site = siteAt(OB), base = terrain(...OB) + 0.15, F = frame(geo, base, uvs, 0, 0, 0, 1, site), FOOT = 8.87, faces = [[0, 1, "ma", 0], [1, 0, "la", 1], [0, -1, "ma", 0], [-1, 0, "fr", 1]];
  for (const [nx, nz, id, f] of faces) { const Q = frame(geo, base, uvs, 0, 0, nx, nz, site), n = 14, sl = (WB - WT) / SHAFT;
    for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, wa = WB + (WT - WB) * a, wb = WB + (WT - WB) * b; Q.quad("ccGlyph", [-wa, FOOT + SHAFT * a, wa], [wa, FOOT + SHAFT * a, wa], [wb, FOOT + SHAFT * b, wb], [-wb, FOOT + SHAFT * b, wb], [0, sl, 1], [0.82, 0.82, 0.82], [f / 2 + 0.002, f / 2 + 0.498, a, b]); }
    Q.quad("ccGold", [-WT - 0.03, FOOT + SHAFT, WT + 0.03], [WT + 0.03, FOOT + SHAFT, WT + 0.03], [0, FOOT + SHAFT + 3.6, 0], [0, FOOT + SHAFT + 3.6, 0], [0, 0.21, 0.98], [0.95, 0.62, 0.17]); // gilded cap
    const u = uvs[id], y0 = 1.75, y1 = 7.35, w0 = 1.7, w1 = 1.55; for (let i = 0; i < 4; i++) { const a = i / 4, b = (i + 1) / 4, p = w0 + (w1 - w0) * a, q = w0 + (w1 - w0) * b, h = y1 - y0; Q.quad("ccSign", [-p, y0 + h * a, p], [p, y0 + h * a, p], [q, y0 + h * b, q], [-q, y0 + h * b, q], [0, 0.03, 1], [0.8, 0.8, 0.8], [u[0], u[1], u[2] + (u[3] - u[2]) * a, u[2] + (u[3] - u[2]) * b]); }
    // railing with gilded points on its stone kerb
    Q.box("opStone", -7.2, 7.2, -0.4, 0.28, 6.85, 7.2, [0.75, 0.73, 0.7]); for (const y of [0.45, 1.35]) Q.box("ccBronze", -7, 7, y, y + 0.05, 6.98, 7.03, iron, true);
    for (let i = 0; i <= 84; i++) { const x = -7 + i / 6; Q.box("ccBronze", x - 0.014, x + 0.014, 0.28, 1.5, 6.99, 7.02, iron, true); if (i % 14 === 0) { Q.box("ccBronze", x - 0.05, x + 0.05, 0.28, 1.6, 6.95, 7.05, iron, true); Q.ball("ccGold", x, 1.72, 7, 0.07, 0.12, 0.07, gold, 6, 4); } else Q.quad("ccGold", [x - 0.035, 1.5, 7.005], [x + 0.035, 1.5, 7.005], [x, 1.68, 7.005], [x, 1.68, 7.005], [0, 0, 1], gold); }
  }
  const g = [0.62, 0.62, 0.62], step = (a, y0, b, y1) => taper(F, 0, 0, [[a, a, y0], [b, b, y1]], { key: "opPlain", t: granite });
  step(2.25, -0.4, 2.25, 0.75); step(2.05, 0.75, 2.05, 1.25); step(1.95, 1.25, 1.75, 1.55); step(1.78, 1.55, 1.72, 1.75); step(1.56, 7.35, 1.62, 7.5); step(1.62, 7.5, 1.95, 7.85); step(2.02, 7.85, 2.02, 8.25); step(2.02, 8.25, 1.75, 8.45); step(1.42, 8.45, 1.42, FOOT);
  for (const y of [7.85]) F.box("opPlain", -2.02, 2.02, y - 0.01, y, -2.02, 2.02, granite); void g;
  const C = [[-7.05, -7.05], [7.05, -7.05], [7.05, 7.05], [-7.05, 7.05]].map(([a, b]) => { const p = F.L(a, 0, b); return [p[0], p[2]]; }); C.forEach((p, i) => W.colliders.addSeg(...p, ...C[(i + 1) % 4], "wall"));
}

// ---------- fountains ----------
const seated = (F, y, z, s, skin, cloth, clothKey, hands) => { // upright on a seat, knees outwards
  const A = figure(F, "ccBronze", 0, y, z, s, 0, skin), B = figure(F, clothKey, 0, y, z, s, 0, cloth);
  B.limb([[0, 0.48, -0.04, 0.2], [0, 0.53, 0.2, 0.225], [0, 0.44, 0.42, 0.205], [0, 0.22, 0.47, 0.2], [0, 0.0, 0.5, 0.25]], 14, 0.22); for (const d of SIDES) B.limb([[d * 0.1, 0.52, 0.05, 0.12], [d * 0.15, 0.55, 0.44, 0.105], [d * 0.13, 0.08, 0.52, 0.07]], 8); B.limb([[-0.2, 0.62, -0.02, 0.09], [0, 0.56, 0.14, 0.1], [0.22, 0.6, 0.02, 0.08]], 7);
  A.limb([[0, 0.46, 0, 0.17], [0, 0.7, 0.01, 0.13], [0, 0.94, 0.02, 0.172], [0, 1.07, 0, 0.11], [0, 1.18, 0.01, 0.052]], 10); A.head([0, 1.3, 0.03]); A.arms(hands, 1.04); for (const d of SIDES) A.limb([[d * 0.12, 0.06, 0.52, 0.05], [d * 0.13, 0.02, 0.66, 0.045]], 5); return [A, B]; };
function ribbon(g, pts, w, seed, axis) { for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1], v0 = (i / (pts.length - 1)) * 0.7, v1 = ((i + 1) / (pts.length - 1)) * 0.7; for (const [a, b, c] of [[axis[0] * w, 0, axis[1] * w], [0, w, 0]]) g.quad([p[0] - a, p[1] - b, p[2] - c], [p[0] + a, p[1] + b, p[2] + c], [q[0] + a, q[1] + b, q[2] + c], [q[0] - a, q[1] - b, q[2] - c], [0, 1, 0], [0, 1, v0, v1], [seed, 1, 1]); } }
function fountain(geo, W, [cx, cz], sea) {
  const base = terrain(cx, cz) + 0.12, site = siteAt([cx, cz]), at = (deg) => frame(geo, base, uvs, 0, 0, Math.sin(deg * RAD), Math.cos(deg * RAD), site), F = at(0), br = "ccBronze", gd = "ccGold", WY = 0.94;
  F.lathe("opStone", 0, 0, [[8.05, -0.5], [8.05, 0.14], [7.9, 0.26], [7.76, 0.3], [7.76, 0.98], [7.9, 1.06], [7.9, 1.2], [7.2, 1.2], [7.12, 1.08], [7.12, 0.5]], [1, 0.86, 0.68], 90, { hard: true });
  for (let k = 0; k < 6; k++) { const mid = k * 60;
    for (const [c, half, n] of [[mid, 16.3, 10], [mid + 30, 6.2, 5]]) for (let i = 0; i < n; i++) { const Q = at(c - half + ((i + 0.5) * 2 * half) / n), w = (7.76 * 2 * half * RAD) / n / 2 - 0.035; // moulded panels with a disc
      Q.band("opPlain", 0, 0.64, w * 0.66, w * 0.8, 7.74, 7.79, trim, 0, 2 * PI, 16); for (const s of SIDES) { Q.box("opPlain", s * w - 0.02, s * w + 0.02, 0.36, 0.93, 7.74, 7.78, trim); Q.box("opPlain", -w, w, 0.64 + s * 0.28 - 0.018, 0.64 + s * 0.28 + 0.018, 7.74, 7.78, trim); } }
    for (const d of [-20, 20]) { const Q = at(mid + d), m = 7.78; // posts under bronze hoods
      Q.box("opStone", -0.62, 0.62, -0.5, 0.16, m - 0.5, m + 0.72, [0.92, 0.79, 0.62]); Q.box("opStone", -0.5, 0.5, 0.16, 1.22, m - 0.5, m + 0.6, [1, 0.86, 0.68]); Q.box("opPlain", -0.56, 0.56, 1.22, 1.34, m - 0.56, m + 0.66, stone); for (const s of SIDES) { Q.box("opPlain", s * 0.33 - 0.02, s * 0.33 + 0.02, 0.32, 1.08, m + 0.6, m + 0.63, trim); Q.box("opPlain", -0.33, 0.33, 0.7 + s * 0.38 - 0.02, 0.7 + s * 0.38 + 0.02, m + 0.6, m + 0.63, trim); }
      taper(Q, 0, m + 0.05, [[0.64, 0.64, 1.34], [0.64, 0.64, 1.42], [0.46, 0.46, 1.58], [0.26, 0.26, 1.8], [0.15, 0.15, 1.9]], { key: br, t: verd }); for (const a of SIDES) for (const b of SIDES) { Q.ball(br, a * 0.5, 1.58, m + 0.05 + b * 0.5, 0.1, 0.12, 0.1, verd, 7, 4); Q.tube(br, [[a * 0.5, 1.56, m + 0.05 + b * 0.5, 0.05], [a * 0.3, 1.78, m + 0.05 + b * 0.3, 0.04], [a * 0.14, 1.92, m + 0.05 + b * 0.14, 0.03]], verd, 5); }
      for (let i = 0; i < 4; i++) { const a = i * PI / 2, c = Math.cos(a), s = Math.sin(a); for (const t of [-0.22, 0, 0.22]) Q.tube(br, [[c * 0.6 - s * t * 1.5, 1.45, m + 0.05 + s * 0.6 + c * t * 1.5, 0.03], [c * 0.42 - s * t, 1.66, m + 0.05 + s * 0.42 + c * t, 0.045], [c * 0.2 - s * t * 0.4, 1.87, m + 0.05 + s * 0.2 + c * t * 0.4, 0.02]], verd, 5); }
      Q.lathe(br, 0, m + 0.05, [[0.2, 1.88], [0.1, 1.95], [0.17, 2.04], [0.2, 2.16], [0.15, 2.32], [0.04, 2.44]], verd, 10); for (let r = 0; r < 4; r++) for (let i = 0; i < 7; i++) { const a = (i + (r % 2) / 2) * (2 * PI / 7), q = [0.17, 0.195, 0.17, 0.11][r]; Q.ball(br, Math.cos(a) * q, 2.03 + r * 0.095, m + 0.05 + Math.sin(a) * q, 0.045, 0.05, 0.045, verd, 5, 3); } }
    // the ship's prow and the figure seated above it
    const P = at(mid); P.tube(br, [[0, 0.75, 1.2, 0.5], [0, 0.85, 1.75, 0.46], [0, 1.0, 2.15, 0.3], [0, 1.25, 2.4, 0.14]], green, 10); P.box(br, -0.42, 0.42, 1.18, 1.36, 1.1, 1.95, green); P.box(gd, -0.45, 0.45, 1.3, 1.37, 1.1, 1.98, gold);
    P.tube(gd, [[0, 1.15, 2.3, 0.13], [0, 1.5, 2.5, 0.12], [0, 1.82, 2.52, 0.13], [0, 1.96, 2.36, 0.13], [0, 1.86, 2.22, 0.1], [0, 1.74, 2.3, 0.05]], gold, 8); for (const s of SIDES) { for (let i = 0; i < 4; i++) P.ball(gd, s * (0.47 - i * 0.045), 1.02 + (i % 2) * 0.05, 1.3 + i * 0.27, 0.05, 0.15, 0.13, gold, 7, 4); P.tube(gd, [[s * 0.46, 1.3, 1.2, 0.035], [s * 0.4, 1.24, 1.8, 0.04], [s * 0.14, 1.4, 2.35, 0.05]], gold, 5); P.tube(gd, [[s * 0.46, 0.8, 1.2, 0.035], [s * 0.38, 0.8, 1.8, 0.04], [s * 0.1, 1.1, 2.32, 0.05]], gold, 5); }
    const male = k % 2 === 0, [A] = seated(P, 1.42, 0.86, 1.62, black, green, br, [Object.assign([-0.3, 0.72, 0.36], { e: [-0.33, 0.8, 0.1] }), Object.assign(male ? [0.32, 0.98, 0.3] : [0.16, 0.78, 0.38], { e: [0.34, 0.8, 0.08] })]);
    const H = figure(P, gd, 0, 1.42, 0.86, 1.62, 0, gold); for (let i = 0; i < 7; i++) { const a = (i / 6) * PI; H.ball([Math.cos(a) * 0.115, 1.36 + Math.sin(a) * 0.05, 0.05], 0.034, 0.05, 0.034); } if (male) { A.limb([[0, 1.24, 0.11, 0.05], [0, 1.12, 0.15, 0.03]], 6); H.limb([[0.32, 0.1, 0.42, 0.03], [0.32, 1.45, 0.26, 0.024]], 5); H.ball([0.32, 0.22, 0.42], 0.09, 0.22, 0.03); } else { H.ball([0.12, 0.76, 0.42], 0.11, 0.06, 0.09); H.limb([[-0.3, 0.72, 0.36, 0.03], [-0.36, 1.0, 0.34, 0.02], [-0.32, 1.16, 0.36, 0.04]], 5); }
    // gilded dolphin or swan between two prows, over its rock
    const D = at(mid + 30); D.ball(br, 0, 0.95, 1.6, 0.4, 0.55, 0.35, green, 10, 5); D.tube(gd, [[0, 1.42, 1.98, 0.09], [0, 1.4, 1.75, 0.17], [0, 1.62, 1.55, 0.16], [0.02, 1.95, 1.62, 0.1], [0, 2.12, 1.8, 0.05]], gold, 8); D.ball(gd, 0, 1.44, 1.96, 0.13, 0.12, 0.18, gold, 8, 5); for (const s of SIDES) { D.ball(gd, s * 0.12, 2.14, 1.82, 0.12, 0.05, 0.08, gold, 6, 3); D.ball(gd, s * 0.2, 1.48, 1.68, 0.05, 0.13, 0.16, gold, 6, 3); }
    // sea creature with a gilded fish
    const T = at(mid + 30), s = 1.55, y = -0.12, z = 5.2, X = figure(T, br, 0, y, z, s, k % 2 ? 0.25 : -0.25, k % 3 ? black : [0.04, 0.07, 0.07]), sg = k % 2 ? 1 : -1;
    X.limb([[0, 1.0, 0, 0.15], [0, 0.8, 0.04, 0.2], [0.02, 0.66, 0.0, 0.25], [sg * 0.16, 0.6, -0.26, 0.21], [sg * 0.44, 0.68, -0.4, 0.15], [sg * 0.62, 0.92, -0.36, 0.1], [sg * 0.56, 1.14, -0.3, 0.06]], 14, 0.2); for (const d of SIDES) X.limb([[sg * 0.56, 1.12, -0.3, 0.05], [sg * 0.56 + d * 0.14, 1.28, -0.3, 0.07], [sg * 0.56 + d * 0.22, 1.32, -0.3, 0.02]], 5); for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * PI; X.limb([[Math.cos(a) * 0.17, 0.86, 0.03 + Math.sin(a) * 0.17, 0.05], [Math.cos(a) * 0.28, 0.66, Math.sin(a) * 0.28, 0.07], [Math.cos(a) * 0.3, 0.5, Math.sin(a) * 0.3, 0.03]], 5); }
    X.limb([[0, 0.95, 0, 0.155], [0, 1.08, 0.01, 0.13], [0, 1.28, 0.02, 0.175], [0, 1.4, 0, 0.11], [0, 1.52, 0.01, 0.052]], 10); X.head([0, 1.64, 0.03]); X.arms([Object.assign([-0.08, 1.2, 0.26], { e: [-0.3, 1.12, 0.12] }), Object.assign([0.12, 1.36, 0.24], { e: [0.3, 1.14, 0.14] })], 1.38);
    const Y = figure(T, gd, 0, y, z, s, k % 2 ? 0.25 : -0.25, gold); Y.limb([[-0.34, 0.92, 0.2, 0.03], [-0.2, 0.96, 0.3, 0.07], [-0.02, 1.12, 0.32, 0.1], [0.12, 1.34, 0.27, 0.1], [0.17, 1.5, 0.22, 0.075], [0.18, 1.6, 0.22, 0.05]], 9); for (const d of SIDES) Y.ball([0.1 + d * 0.1, 1.28, 0.3], 0.05, 0.1, 0.02); Y.ball([0.03, 1.2, 0.43], 0.02, 0.12, 0.06); for (const d of SIDES) Y.limb([[-0.33, 0.92, 0.2, 0.035], [-0.43, 0.94 + d * 0.09, 0.16, 0.045], [-0.5, 0.95 + d * 0.16, 0.12, 0.012]], 5); for (let i = 0; i < 6; i++) { const a = (i / 5) * PI; Y.ball([Math.cos(a) * 0.11, 1.7 + Math.sin(a) * 0.05, 0.03], 0.03, 0.045, 0.03); }
    { const g = geo(cx, cz, "jet"), pts = []; for (let i = 0; i <= 12; i++) { const u = i / 12, r = 5.1 - 3.3 * u, h = 2.4 + 2.75 * u + 8.6 * u * (1 - u); pts.push(T.L(0.15 * (1 - u), h, r)); } const ax = T.N(1, 0, 0); ribbon(g, pts, 0.15, (k * 0.17 + 0.1) % 1, [ax[0], ax[2]]); }
  }
  // central stem, bowls and finial
  F.lathe(br, 0, 0, [[1.6, 0.4], [1.6, 1.3], [1.45, 1.42], [0.95, 1.46], [0.95, 2.0], [0.78, 2.1], [0.74, 3.55], [0.84, 3.7], [0.78, 3.85], [1.05, 4.05]], green, 36); for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * PI, c = Math.cos(a), s = Math.sin(a); F.tube(gd, [[c * 0.79, 2.15, s * 0.79, 0.025], [c * 0.755, 3.5, s * 0.755, 0.025]], gold, 4); F.tube(gd, [[c * 0.84, 3.72, s * 0.84, 0.05], [c * 1.0, 3.95, s * 1.0, 0.08], [c * 1.18, 4.06, s * 1.18, 0.03]], gold, 5); }
  const bowl = (o, R, r0, y0, y1, n) => { const k = (a) => r0 + (R - r0) * a, h = y1 - y0; F.lathe(br, 0, 0, [[r0, y0], [k(0.35), y0 + h * 0.12], [k(0.55), y0 + h * 0.34], [k(0.62), y0 + h * 0.52]], green, 48); F.lathe(br, 0, 0, [[k(0.62), y0 + h * 0.52], [k(0.68), y0 + h * 0.5], [k(0.86), y0 + h * 0.66], [k(0.95), y0 + h * 0.8], [R, y0 + h * 0.86], [R, y1], [R - 0.1, y1 + 0.03], [R - 0.2, y1 - 0.06]], green, 48, { hard: true }); F.lathe(br, 0, 0, [[R - 0.2, y1 - 0.05], [0.2, y1 - 0.05]], [0.05, 0.08, 0.075], 40);
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = o * 0.03; F.tube(gd, [[c * k(0.3), y0 + h * 0.07, s * k(0.3), q * 0.8], [c * k(0.5), y0 + h * 0.26, s * k(0.5), q * 1.5], [c * k(0.61), y0 + h * 0.48, s * k(0.61), q * 1.9]], gold, 5); F.ball(gd, c * k(0.74), y0 + h * 0.55, s * k(0.74), q * 1.6, q * 1.3, q * 1.6, gold, 6, 3); F.ball(br, c * R, y0 + h * 0.9, s * R, q * 1.9, q * 1.9, q * 1.4, [0.03, 0.105, 0.07], 6, 3); }
    F.lathe(gd, 0, 0, [[k(0.87), y0 + h * 0.65], [k(0.89), y0 + h * 0.69], [k(0.91), y0 + h * 0.72]], gold, 48); };
  bowl(1, 2.8, 0.95, 4.02, 5.02, 40); F.lathe(br, 0, 0, [[0.95, 4.95], [0.9, 5.2], [0.5, 5.32], [0.4, 5.5], [0.38, 6.8], [0.5, 6.95]], green, 24); bowl(0.62, 1.46, 0.45, 6.95, 7.55, 28);
  for (let k = 0; k < 4; k++) { const Q = at(k * 90 + 45), A = figure(Q, br, 0, 5.22, 0.58, 0.98, 0, k % 2 ? black : green); A.robed([[-0.34, 1.52, 0.05], [0.24, 1.0, 0.22]]); figure(Q, gd, 0, 5.22, 0.58, 0.98, 0, gold).ball([0, 1.74, 0.0], 0.1, 0.05, 0.1); const S = at(k * 90); S.tube(gd, [[0, 5.25, 0.5, 0.12], [0, 5.42, 0.72, 0.17], [0, 5.62, 0.86, 0.08], [0, 5.86, 0.8, 0.055], [0, 5.98, 0.92, 0.05], [0, 5.92, 1.06, 0.025]], gold, 7); for (const s of SIDES) S.ball(gd, s * 0.18, 5.52, 0.62, 0.06, 0.2, 0.2, gold, 7, 4); }
  F.lathe(br, 0, 0, [[0.62, 7.5], [0.56, 7.66], [0.4, 7.82], [0.26, 7.9], [0.4, 7.98], [0.4, 8.04], [0.24, 8.12], [0.2, 8.2], [0.28, 8.28], [0.22, 8.42], [0.06, 8.6]], verd, 20); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; F.ball(gd, Math.cos(a) * 0.41, 8.01, Math.sin(a) * 0.41, 0.04, 0.04, 0.04, gold, 5, 3); F.ball(br, Math.cos(a) * 0.52, 7.7, Math.sin(a) * 0.52, 0.1, 0.13, 0.1, [0.03, 0.105, 0.07], 6, 4); }
  if (sea) for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * PI; F.ball(gd, Math.cos(a) * 1.55, 1.38, Math.sin(a) * 1.55, 0.09, 0.06, 0.09, gold, 6, 3); } // shells: the only drawn difference between the two
  // water
  { const w = geo(cx, cz, "pool"), n = 48, id = [w.v(cx, base + WY, cz, 0, 1, 0, 0, 0, 0.07, 0.13, 0.125)]; for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI; id.push(w.v(cx + 7.14 * Math.cos(a), base + WY, cz + 7.14 * Math.sin(a), 0, 1, 0, 0, 0, 0.07, 0.13, 0.125)); } for (let i = 1; i <= n; i++) w.tri(id[0], id[i + 1], id[i]);
    const g = geo(cx, cz, "jet"); for (const [r0, y1, r1, y0, m] of [[2.82, 5.0, 3.0, WY, 40], [1.47, 7.5, 1.58, 5.02, 24]]) for (let i = 0; i < m; i++) { const a = (i / m) * 2 * PI, b = ((i + 0.3 + 0.12 * (i % 3)) / m) * 2 * PI, P = (r, q, y) => [cx + r * Math.cos(q), base + y, cz + r * Math.sin(q)], c = Math.cos((a + b) / 2), s = Math.sin((a + b) / 2); g.quad(P(r1, a, y0), P(r1, b, y0), P(r0, b, y1), P(r0, a, y1), [c, 0, s], [0.2, 0.8, 0, 0.84], [(i * 0.377) % 1, 1, 1]); } }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, b = ((i + 1) / 24) * 2 * PI; W.colliders.addSeg(cx + 8.05 * Math.cos(a), cz + 8.05 * Math.sin(a), cx + 8.05 * Math.cos(b), cz + 8.05 * Math.sin(b), "wall"); }
}

// ---------- the eight cities ----------
function city(geo, W, [name, cx, cz], i) {
  const turned = i < 2 || i === 4 || i === 7, ex = turned ? [0.797, -0.604] : [1, 0.02], site = siteAt([cx, cz], ex), base = terrain(cx, cz) + 0.1, F = frame(geo, base, uvs, 0, 0, 0, 1, site); // two of the four corners stand askew on the map
  const dx = OB[0] - cx, dz = OB[1] - cz, lx = dx * ex[0] + dz * ex[1], lz = -dx * ex[1] + dz * ex[0], face = Math.abs(lx) > Math.abs(lz) ? [Math.sign(lx), 0] : [0, Math.sign(lz)], wall = [0.78, 0.76, 0.7];
  taper(F, 0, 0, [[2.4, 2.4, -0.5], [2.28, 2.28, 1.35], [2.36, 2.36, 1.42], [2.36, 2.36, 1.62], [2.05, 2.05, 1.78], [2.0, 2.0, 3.75]], { t: wall }); taper(F, 0, 0, [[2.1, 2.1, 3.7], [2.35, 2.35, 3.95], [2.42, 2.42, 4.15]], { key: "opPlain", t: old }); taper(F, 0, 0, [[2.25, 2.25, 4.15], [1.75, 1.75, 4.55], [1.3, 1.3, 4.95], [1.2, 1.2, 5.0], [1.2, 1.2, 5.5]], { t: wall });
  for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const Q = frame(geo, base, uvs, 0, 0, nx, nz, site), door = nx === -face[0] && nz === -face[1], R = 1.95, cy = 4.05 + 0.85 - R, a = Math.asin(1.62 / R);
    Q.band("opPlain", 0, cy, R - 0.26, R, 1.6, 2.52, old, PI / 2 - a, PI / 2 + a, 16); for (let k = 0; k < 12; k++) { const u = -1.5 + k / 4, v = u + 0.25, t = (q) => cy + Math.sqrt(Math.max(0, (R - 0.2) ** 2 - q * q)); Q.quad("opPlain", [u, 4.0, 2.3], [v, 4.0, 2.3], [v, Math.max(4, t(v)), 2.3], [u, Math.max(4, t(u)), 2.3], [0, 0, 1], [0.3, 0.27, 0.225]); }
    for (const s of SIDES) { Q.box("opPlain", s * 1.32 - 0.2, s * 1.32 + 0.2, 2.75, 3.72, 2.0, 2.22, old); for (const d of [-0.1, 0, 0.1]) Q.box("opPlain", s * 1.32 + d - 0.025, s * 1.32 + d + 0.025, 2.95, 3.6, 2.22, 2.27, [0.28, 0.25, 0.2]); }
    if (door) { Q.box("opPlain", -0.75, 0.75, 0, 3.1, 2.0, 2.5, old); Q.box("opPlain", -0.55, 0.55, 0.05, 2.85, 2.5, 2.53, [0.32, 0.33, 0.33]); Q.box("opPlain", -0.012, 0.012, 0.05, 2.85, 2.53, 2.55, dark); for (const s of SIDES) for (const [p, q] of [[0.2, 0.9], [1.0, 1.7], [1.8, 2.05]]) Q.box("opPlain", s * 0.28 - 0.2, s * 0.28 + 0.2, p, q, 2.53, 2.55, [0.24, 0.25, 0.25]); for (const s of SIDES) Q.box("opPlain", s * 0.28 - 0.18, s * 0.28 + 0.18, 2.2, 2.7, 2.53, 2.545, dark); }
    else { const n = 20; for (let k = 0; k < n; k++) { const p = (k / n) * 2 * PI, q = ((k + 1) / n) * 2 * PI; Q.quad("opPlain", [0, 2.6, 2.09], [Math.cos(p) * 0.5, 2.6 + Math.sin(p) * 0.68, 2.09], [Math.cos(q) * 0.5, 2.6 + Math.sin(q) * 0.68, 2.09], [0, 2.6, 2.09], [0, 0, 1], [0.045, 0.085, 0.07]); Q.ball("opPlain", Math.cos(p) * 0.6, 2.6 + Math.sin(p) * 0.8, 2.08, 0.11, 0.12, 0.09, old, 6, 4); } } // green marble in a wreath
    Q.sign(name, -0.85, 0.85, 5.08, 5.34, 1.215); Q.tube("opPlain", [[-1.1, 5.4, 1.2, 0.07], [0, 5.15 - 0.2, 1.36, 0.1], [1.1, 5.4, 1.2, 0.07]], old, 6); }
  const P = frame(geo, base, uvs, 0, 0, ...face, site); P.box("opPlain", -0.62, 0.62, 5.5, 6.35, -0.75, 0.35, old, true); P.box("opPlain", -0.62, 0.62, 6.3, 7.2, -0.8, -0.55, old, true);
  const m = i % 2 ? 1 : -1, A = figure(P, "opPlain", 0, 5.5, -0.05, 2.05, 0, old), g = old; A.limb([[0, 0.48, -0.04, 0.2], [0, 0.53, 0.2, 0.235], [0, 0.44, 0.42, 0.215], [0, 0.22, 0.47, 0.21], [0, 0, 0.5, 0.27]], 14, 0.26); for (const d of SIDES) A.limb([[d * 0.1, 0.52, 0.05, 0.12], [d * 0.16, 0.56, 0.44, 0.1], [d * 0.14, 0.06, 0.54, 0.07]], 7); A.limb([[0, 0.46, 0, 0.18], [0, 0.72, 0.01, 0.15], [0, 0.94, 0.03, 0.18], [0, 1.07, 0, 0.12], [0, 1.18, 0.01, 0.055]], 12, 0.1); A.limb([[-0.2 * m, 1.04, 0.04, 0.06], [0, 0.82, 0.18, 0.08], [0.22 * m, 0.55, 0.16, 0.08]], 7); A.head([0, 1.3, 0.03]);
  A.arms([Object.assign([-0.34, 0.62, 0.26], { e: [-0.36, 0.78, 0.02] }), Object.assign([0.4, m > 0 ? 0.98 : 0.62, 0.22], { e: [0.36, 0.8, 0.02] })], 1.04); A.limb([[0.4, 0.1, 0.24, 0.028], [0.4, m > 0 ? 1.4 : 0.8, 0.2, 0.03]], 5); for (let k = 0; k < 8; k++) { const a = (k / 8) * 2 * PI; P.box("opPlain", Math.cos(a) * 0.15 - 0.045, Math.cos(a) * 0.15 + 0.045, 5.5 + 2.05 * 1.37, 5.5 + 2.05 * 1.48, -0.02 + Math.sin(a) * 0.15 - 0.045, -0.08 + Math.sin(a) * 0.15 + 0.045, g, true); } // the crown of city walls
  const C = [[-2.35, -2.35], [2.35, -2.35], [2.35, 2.35], [-2.35, 2.35]].map(([a, b]) => { const p = F.L(a, 0, b); return [p[0], p[2]]; }); C.forEach((p, k) => W.colliders.addSeg(...p, ...C[(k + 1) % 4], "b"));
}

// ---------- rostral columns ----------
function rostral(geo, W, [cx, cz]) {
  const F = frame(geo, terrain(cx, cz) + W.liftAt(cx, cz), uvs, 0, 0, 0, 1, siteAt([cx, cz])), br = "ccBronze", gd = "ccGold", cel = [0.17, 0.215, 0.145], st = [0.8, 0.78, 0.72], S = (a, y0, b, y1, key = "opStone", t = st) => taper(F, 0, 0, [[a, a, y0], [b, b, y1]], { key, t });
  S(0.98, -0.4, 0.98, 0.3); S(0.88, 0.3, 0.82, 0.42); S(0.8, 0.42, 0.8, 1.95); S(0.8, 1.95, 1.0, 2.1, "opPlain", old); S(1.0, 2.1, 0.92, 2.3, "opPlain", old); S(0.62, 2.3, 0.62, 2.45, br, cel); for (const [nx, nz] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const Q = frame(geo, F.L(0, 0, 0)[1], uvs, 0, 0, nx, nz, siteAt([cx, cz])); Q.box("opPlain", -0.58, 0.58, 0.6, 1.8, 0.8, 0.815, [0.075, 0.11, 0.085]); }
  F.lathe(gd, 0, 0, [[0.56, 2.45], [0.56, 2.55], [0.46, 2.62], [0.5, 2.7], [0.42, 2.78]], gold, 18, { hard: true }); F.lathe(br, 0, 0, [[0.4, 2.78], [0.385, 4.45]], cel, 18); for (let r = 0; r < 9; r++) for (let i = 0; i < 9; i++) { const a = ((i + (r % 2) / 2) / 9) * 2 * PI; F.ball(r === 0 ? gd : br, 0.385 * Math.cos(a), 2.95 + r * 0.175, 0.385 * Math.sin(a), 0.09, 0.11, 0.05, r === 0 ? gold : [0.2, 0.25, 0.17], 5, 3); }
  F.lathe(gd, 0, 0, [[0.42, 4.45], [0.46, 4.55], [0.46, 5.0], [0.4, 5.1]], gold, 18, { hard: true });
  for (const s of SIDES) { F.tube(gd, [[s * 0.3, 4.72, 0, 0.24], [s * 0.75, 4.72, 0, 0.2], [s * 1.1, 4.85, 0, 0.1], [s * 1.25, 4.92, 0, 0.05]], gold, 8); F.tube(br, [[s * 0.4, 5.02, 0, 0.09], [s * 0.85, 5.0, 0, 0.09], [s * 1.12, 5.18, 0, 0.08], [s * 1.06, 5.42, 0, 0.06], [s * 0.92, 5.42, 0, 0.04]], cel, 7);
    F.lathe(br, s * 1.0, 0, [[0.05, 5.3], [0.07, 5.5], [0.15, 5.56]], cel, 8); F.lathe("scGlass", s * 1.0, 0, [[0.13, 5.56], [0.21, 6.05]], [0.5, 0.42, 0.3], 8); F.lathe(gd, s * 1.0, 0, [[0.25, 6.05], [0.25, 6.12]], gold, 8); F.lathe(br, s * 1.0, 0, [[0.25, 6.12], [0.12, 6.32], [0.05, 6.4], [0.08, 6.48], [0, 6.62]], cel, 8); }
  F.shaft(br, 0, 0, 5.1, 7.15, 0.36, 0.33, cel, 12); capital(F, gd, 0, 0, 7.15, 7.75, 0.31, gold, false); F.box(br, -0.52, 0.52, 7.72, 7.84, -0.52, 0.52, cel, true); F.lathe(br, 0, 0, [[0.24, 7.84], [0.12, 7.98]], cel, 10); F.ball("scGlass", 0, 8.2, 0, 0.27, 0.27, 0.27, [0.5, 0.45, 0.36], 12, 8); F.lathe(br, 0, 0, [[0.32, 8.2], [0.32, 8.28], [0.24, 8.42], [0.06, 8.54], [0.05, 8.6], [0, 8.95]], cel, 12);
  W.colliders.addSeg(cx - 0.3, cz, cx + 0.3, cz, "b", 0.8);
}
function marly(geo, W, [cx, cz, way]) { // copies of Coustou's rearing horses at the foot of the Champs-Élysées
  const F = frame(geo, terrain(cx, cz) + 0.1, uvs, 0, 0, 0, 1, siteAt([cx, cz], [-0.447 * way, 0.894 * way])), t = [0.5, 0.475, 0.42];
  taper(F, 0, 0, [[2.0, 1.45, -0.5], [2.0, 1.45, 0.35], [1.75, 1.2, 0.5], [1.75, 1.2, 3.05], [1.98, 1.42, 3.2], [1.98, 1.42, 3.4], [1.7, 1.15, 3.5]], { t: [0.85, 0.83, 0.78] }); F.ball("opPlain", 0.1, 3.75, 0, 1.2, 0.55, 0.6, t, 10, 5); horse(F, 3.5, t, 1.35, 1, -0.3, 0, "opPlain"); figure(F, "opPlain", 0.95, 3.5, 0.65, 1.55, 0.5, t).bare([[-0.3, 1.75, 0.0], [0.34, 1.7, 0.0]], [[[-0.2, 0.48, 0.1], [-0.42, 0.05, 0]], [[0.2, 0.5, 0.12], [0.36, 0.05, 0.02]]], -0.08);
  const C = [[-2, -1.45], [2, -1.45], [2, 1.45], [-2, 1.45]].map(([a, b]) => { const p = F.L(a, 0, b); return [p[0], p[2]]; }); C.forEach((p, k) => W.colliders.addSeg(...p, ...C[(k + 1) % 4], "b"));
}

export function buildConcorde(geo, W) {
  materials(W.mats); obelisk(geo, W); FOUNTAINS.forEach((f, i) => fountain(geo, W, f, i === 1)); CITIES.forEach((c, i) => city(geo, W, c, i)); for (const r of ROSTRAL) rostral(geo, W, r); for (const m of MARLY) marly(geo, W, m);
  buildPalaces(geo, W); buildBridge(geo, W); buildBourbon(geo, W);
}
