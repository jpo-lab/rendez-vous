// Does a change that should not be seen really leave the picture alone? Opens two versions of the game side by side, stops the clock in both,
// draws the same places at the same instant and compares every pixel. node test/old-new.mjs _old.html rendez-vous.html [place ...]
// Quality: Q=medium. Pictures of places that differ go to shots/old-new/.
import puppeteer from "puppeteer-core"; import { mkdirSync, writeFileSync } from "node:fs";
const [A, B, ...only] = process.argv.slice(2), q = process.env.Q || "high";
const VIEWS = [["start", 48.8713, 2.2765, 1.2, 110, 2], ["opera", 48.864461, 2.335004, 0.75, 339, 6], ["garnier", 48.869244, 2.33294, 0.75, 344, 5], ["vendome", 48.8668, 2.3298, 1.2, 330, 8], ["rivoli", 48.86278, 2.33513, 8, 100, 4], ["carrousel", 48.862, 2.3335, 1.5, 290, 5],
  ["concorde", 48.8655, 2.3212, 1.2, 290, 3], ["champs", 48.8695, 2.3085, 1.2, 299, 3], ["arc", 48.8725, 2.2985, 1.2, 299, 6], ["foch", 48.8722, 2.285, 1.2, 110, 4], ["quays", 48.86, 2.327, 1.5, 300, 3], ["orsay", 48.8612, 2.3245, 2, 200, 4],
  ["trinite", 48.8748, 2.3322, 1.2, 0, 6], ["pigalle", 48.8822, 2.3372, 1.2, 270, 4], ["moulin", 48.8840, 2.3335, 1.2, 300, 6], ["junot", 48.888, 2.3352, 1.2, 120, 4], ["sacre", 48.886, 2.3429, 1.6, 10, 10], ["tertre", 48.8865, 2.3407, 1.6, 90, 3], ["hill", 48.8862, 2.3431, 6, 190, -6], ["above", 48.868, 2.333, 140, 200, -25], ["shops", 48.8666, 2.3338, 1.2, 60, 2], ["left-bank", 48.8553, 2.3268, 1.5, 120, 3]].filter((v) => !only.length || only.includes(v[0]));
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, protocolTimeout: 240000, args: ["--use-angle=metal", "--enable-gpu", "--mute-audio", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"] });
// one version at a time: two cities at once would fill the computer's memory
const pictures = async (file) => {
  const page = await b.newPage(); page.on("pageerror", (e) => console.log(file, "error", e.message)); page.on("console", (m) => { if (/warn|error/.test(m.type()) && /Texture|WebGL|shader/.test(m.text())) console.log(file, m.text().slice(0, 200)); });
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument(() => {
    let manual = false, t = 1e6, queue = [], seed = 7; const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance), rnd = Math.random;
    window.requestAnimationFrame = (f) => { if (manual) { queue.push(f); return queue.length; } return raf(f); };
    performance.now = () => (manual ? t : real()); Math.random = () => (manual ? ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) : rnd());
    window.__freeze = async () => { manual = true; await new Promise((r) => setTimeout(r, 200)); };
    window.__frames = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; const q = queue; queue = []; for (const f of q) f(t); } };
  });
  await page.goto(new URL("../dist/" + file + "?q=" + q, import.meta.url).href); await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
  await page.evaluate(async () => {
    const G = window.__rdv, { scene, camera } = G.R, still = new Set(); // cars and people start at random places: leave out all that moves
    document.querySelector("[data-mode=free]").click(); await new Promise((r) => setTimeout(r, 300)); await window.__freeze(); G.R.lockResolution = false; G.traffic.update = () => {}; G.life.update = () => {}; window.__moving = [];
    const s = G.traffic, l = G.life; for (const o of [s, l, ...s.cars]) for (const v of Object.values(o)) for (const m of [v].flat()) if (m?.isObject3D) window.__moving.push(m);
  });
  const out = [];
  for (const [k, [, ...v]] of VIEWS.entries()) out.push(await page.evaluate((v) => {
    const { R, lookFrom } = window.__rdv; lookFrom(...v); window.__frames(30); for (const m of window.__moving) m.visible = false; window.__frames(1);
    const c = document.createElement("canvas"), cv = R.renderer.domElement; c.width = cv.width; c.height = cv.height; c.getContext("2d").drawImage(cv, 0, 0); return c.toDataURL("image/png");
  }, v));
  await page.close(); return out;
};
const a = await pictures(A), z = await pictures(B), p = await b.newPage(); let changed = 0;
for (const [k, [name]] of VIEWS.entries()) {
  const r = await p.evaluate(async (a, z) => { const px = async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(i, 0, 0); return [g.getImageData(0, 0, c.width, c.height), c, g]; };
    const [P] = await px(a), [Z, c, g] = await px(z), p = P.data, q = Z.data; let n = 0, big = 0, most = 0, sum = 0, light = 0; for (let i = 0; i < p.length; i += 4) { const d = Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])); light += q[i + 1]; sum += d; if (d > 3) n++; if (d > 24) big++; if (d > most) most = d; q[i] = q[i + 1] = q[i + 2] = Math.min(255, d * 6); }
    g.putImageData(Z, 0, 0); const N = p.length / 4; return { light: Math.round(light / N), off: n, clearly: big, most, mean: +(sum / N).toFixed(3), map: c.toDataURL("image/png") }; }, a[k], z[k]);
  const bad = r.clearly > 60 || r.light < 5; if (bad) changed++; if (bad || process.env.SAVE) { mkdirSync("shots/old-new", { recursive: true }); for (const [n, u] of [["old", a[k]], ["new", z[k]], ["diff", r.map]]) writeFileSync(`shots/old-new/${name}-${n}.png`, Buffer.from(u.split(",")[1], "base64")); }
  delete r.map; console.log((bad ? "CHANGED " : "same    ") + name.padEnd(10), JSON.stringify(r));
}
console.log(changed ? changed + " places changed" : "no place changed"); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); process.exit(changed ? 1 : 0);
