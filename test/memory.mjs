// Where does the memory go, and how long does each step of loading take?
// node test/memory.mjs [high|medium|low] [seconds of driving]. PAGE=_name.html measures a trial page instead of the game. DETAIL=1 lists what macOS counts.
// Counts every byte handed to the graphics card, the script's own memory, and what macOS says the browser holds.
import puppeteer from "puppeteer-core";
import { execFileSync } from "node:child_process";
const [quality = "high", secs = "20"] = process.argv.slice(2), file = process.env.PAGE || "rendez-vous.html", MB = (b) => +(b / 1048576).toFixed(0);
const b = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", headless: true, protocolTimeout: 240000,
  args: ["--use-angle=metal", "--enable-gpu", "--enable-precise-memory-info", "--js-flags=--expose-gc", "--mute-audio"] });
const kill = setTimeout(() => { console.log("gave up"); b.process()?.kill(); process.exit(1); }, 200000);
const root = b.process().pid;
// the browser's own processes, with the size macOS charges them for (what Activity Monitor shows) and their highest so far
function processes() {
  const all = execFileSync("ps", ["-axo", "pid=,ppid=,command="]).toString().split("\n").map((l) => l.trim().match(/^(\d+)\s+(\d+)\s+(.*)$/)).filter(Boolean).map((m) => ({ pid: +m[1], ppid: +m[2], cmd: m[3] }));
  const out = {}; const unit = { KB: 1 / 1024, MB: 1, GB: 1024 };
  for (const p of all) if (p.ppid === root) {
    const kind = /--type=(\S+)/.exec(p.cmd)?.[1]; if (kind !== "renderer" && kind !== "gpu-process") continue;
    let t = ""; try { t = execFileSync("footprint", ["-p", String(p.pid)], { stdio: ["ignore", "pipe", "ignore"] }).toString(); } catch { continue; }
    const now = /phys_footprint:\s+([\d.]+) (\w+)/.exec(t), top = /phys_footprint_peak:\s+([\d.]+) (\w+)/.exec(t); if (!now) continue;
    if (process.env.DETAIL && now[1] * unit[now[2]] > 100) console.log(kind, t.split("\n").slice(3, 14).join("\n"));
    const v = { now: now[1] * unit[now[2]], peak: top ? top[1] * unit[top[2]] : 0 }, o = (out[kind] ||= { now: 0, peak: 0 }); if (v.now > o.now) Object.assign(o, v);
  }
  return Object.fromEntries(Object.entries(out).map(([k, v]) => [k, `${Math.round(v.now)} MB (highest ${Math.round(v.peak)})`]));
}
const page = await b.newPage(); page.on("pageerror", (e) => console.log("error", e.message));
await page.setViewport({ width: 1512, height: 860, deviceScaleFactor: 2 });
await page.evaluateOnNewDocument(() => {
  const M = (window.__mem = { steps: [], buf: new Map(), tex: new Map(), rb: new Map(), up: 0 }), P = WebGL2RenderingContext.prototype, bound = new WeakMap();
  const now = (gl) => { let o = bound.get(gl); if (!o) bound.set(gl, (o = { tex: {}, buf: {}, rb: null, unit: 0 })); return o; };
  const wrap = (n, f) => { const own = P[n]; P[n] = function (...a) { f(this, a); return own.apply(this, a); }; };
  const BPP = { 0x8058: 4, 0x8C43: 4, 0x881A: 8, 0x8814: 16, 0x8229: 1, 0x822B: 2, 0x822F: 4, 0x8230: 8, 0x822D: 2, 0x822E: 4, 0x81A5: 2, 0x81A6: 4, 0x8CAC: 4, 0x88F0: 4, 0x8C3A: 4, 0x8051: 3, 0x8C41: 3, 0x1908: 4, 0x1907: 3 };
  const COMP = { 0x8E8C: 1, 0x8E8D: 1, 0x83F1: 0.5, 0x83F3: 1, 0x9278: 1, 0x9279: 1, 0x93B0: 1, 0x93D0: 1, 0x9274: 0.5 };
  wrap("activeTexture", (gl, [u]) => { now(gl).unit = u; });
  wrap("bindTexture", (gl, [t, x]) => { const o = now(gl); o.tex[o.unit + "/" + t] = x; });
  const cur = (gl, t) => { const o = now(gl), tt = t >= 0x8515 && t <= 0x851a ? 0x8513 : t; return o.tex[o.unit + "/" + tt]; };
  wrap("texStorage2D", (gl, [t, levels, fmt, w, h]) => { const x = cur(gl, t); if (!x) return; let n = 0; for (let l = 0; l < levels; l++) n += Math.max(1, w >> l) * Math.max(1, h >> l); M.tex.set(x, { w, h, levels, fmt, bytes: n * (BPP[fmt] ?? COMP[fmt] ?? 4) * (t === 0x8513 ? 6 : 1) }); });
  wrap("texStorage3D", (gl, [t, levels, fmt, w, h, d]) => { const x = cur(gl, t); if (x) M.tex.set(x, { w, h, levels, fmt, bytes: w * h * d * (BPP[fmt] ?? COMP[fmt] ?? 4) * (levels > 1 ? 4 / 3 : 1) }); });
  wrap("texImage2D", (gl, a) => { const [t, l, fmt] = a, x = cur(gl, t); if (!x || l) return; const w = a.length > 6 ? a[3] : a[5]?.width, h = a.length > 6 ? a[4] : a[5]?.height; M.tex.set(x, { w, h, levels: 1, fmt, bytes: w * h * (BPP[fmt] || 4) }); });
  wrap("generateMipmap", (gl, [t]) => { const x = cur(gl, t), r = x && M.tex.get(x); if (r && r.levels === 1) { r.levels = 99; r.bytes *= 4 / 3; } });
  wrap("deleteTexture", (gl, [x]) => M.tex.delete(x));
  wrap("bindBuffer", (gl, [t, x]) => { now(gl).buf[t] = x; });
  wrap("bufferData", (gl, [t, d]) => { const x = now(gl).buf[t]; if (x) M.buf.set(x, { index: t === 0x8893, bytes: typeof d === "number" ? d : d?.byteLength || 0 }); });
  wrap("deleteBuffer", (gl, [x]) => M.buf.delete(x));
  wrap("bindRenderbuffer", (gl, [, x]) => { now(gl).rb = x; });
  wrap("renderbufferStorageMultisample", (gl, [, s, fmt, w, h]) => { M.rb.set(now(gl).rb, { bytes: Math.max(1, s) * w * h * (BPP[fmt] || 4) }); });
  wrap("renderbufferStorage", (gl, [, fmt, w, h]) => { M.rb.set(now(gl).rb, { bytes: w * h * (BPP[fmt] || 4) }); });
  wrap("deleteRenderbuffer", (gl, [x]) => M.rb.delete(x));
  M.late = []; for (const n of ["texSubImage2D", "texImage2D"]) wrap(n, (gl, a) => { const p = a.at(-1); if (M.ready && p instanceof Element) M.late.push(`${p.width}x${p.height}`); }); // a picture sent during the drive makes that frame late
  M.programs = 0; wrap("linkProgram", () => { M.programs++; });
  M.sum = () => {
    const s = (m, f = () => true) => [...m.values()].filter(f).reduce((a, o) => a + o.bytes, 0), sizes = {};
    for (const o of M.tex.values()) { const k = `${o.w}x${o.h} ${o.levels > 1 ? "mips" : "flat"} 0x${o.fmt.toString(16)}`; (sizes[k] ||= { n: 0, bytes: 0 }).n++; sizes[k].bytes += o.bytes; }
    return { textures: s(M.tex), vertices: s(M.buf, (o) => !o.index), indices: s(M.buf, (o) => o.index), targets: s(M.rb), nTex: M.tex.size, nBuf: M.buf.size, sizes: Object.entries(sizes).sort((p, q) => q[1].bytes - p[1].bytes).slice(0, 40) };
  };
  addEventListener("DOMContentLoaded", () => { const el = document.querySelector("#prep"); let last = ""; const log = () => { if (el.textContent !== last) { last = el.textContent; M.steps.push([Math.round(performance.now()), last, performance.memory.usedJSHeapSize]); } }; log(); new MutationObserver(log).observe(el, { childList: true, characterData: true, subtree: true }); });
});
const t0 = performance.now();
await page.goto(new URL("../dist/" + file + "?q=" + quality, import.meta.url).href);
await page.waitForFunction(() => document.body.classList.contains("ready"), { timeout: 180000 });
const ready = Math.round(performance.now() - t0), before = await page.evaluate(() => { window.__mem.ready = true; return window.__mem.programs; });
const heap = () => page.evaluate(async () => { for (let i = 0; i < 3; i++) { gc(); await new Promise((r) => setTimeout(r, 100)); } const m = performance.memory; return { used: m.usedJSHeapSize, held: m.totalJSHeapSize }; });
const show = async (label) => { const g = await page.evaluate(() => window.__mem.sum()), h = await heap(); console.log(`\n${label}\n  graphics card: textures ${MB(g.textures)} MB (${g.nTex}), points ${MB(g.vertices)} MB (${g.nBuf} buffers), triangles ${MB(g.indices)} MB, picture buffers ${MB(g.targets)} MB | total ${MB(g.textures + g.vertices + g.indices + g.targets)} MB\n  script: ${MB(h.used)} MB\n  macOS: ${JSON.stringify(processes())}`); return g; };
console.log(file, quality, "ready after", ready, "ms"); const steps = await page.evaluate(() => window.__mem.steps);
steps.forEach((s, i) => console.log("  ", String(s[0]).padStart(6), "ms", i ? ("+" + (s[0] - steps[i - 1][0])).padStart(6) : "      ", MB(s[2]) + " MB", s[1]));
await show("Title screen");
if (+secs) {
  await page.evaluate(() => document.querySelector('[data-mode="guided"]').click());
  await page.waitForFunction(() => window.__rdv.game.state === "drive", { timeout: 60000 });
  await page.evaluate(() => { window.__rdv.auto && (window.__rdv.auto.on = true); });
  const n = 12; // stand at places along the whole route, so that everything there is sent to the graphics card
  await page.evaluate(async (n, ms) => { const { route, car } = window.__rdv; for (let i = 0; i < n; i++) { const k = Math.round(((i + 0.5) / n) * (route.length - 2)), a = route[k], q = route[k + 1]; Object.assign(car, { x: a[0], z: a[1], th: Math.atan2(q[0] - a[0], -(q[1] - a[1])), v: 0 }); await new Promise((r) => setTimeout(r, ms)); } }, n, (+secs * 1000) / n);
  const g = await show("After the whole route");
  const late = await page.evaluate(() => ({ pictures: window.__mem.late, programs: window.__mem.programs, three: window.__rdv.R.renderer.info.programs.length }));
  console.log(`  surfaces prepared: ${before} while loading, ${late.programs - before} during the drive (${late.three} in all) | pictures sent during the drive: ${late.pictures.length} ${[...new Set(late.pictures)].slice(0, 12).join(" ")}`);
  console.log("  largest textures"); for (const [k, v] of g.sizes) console.log("   ", (MB(v.bytes) + " MB").padStart(7), v.n + " x", k);
}
clearTimeout(kill); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 4000))]); process.exit(0);
