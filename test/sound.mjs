// Renders 9 seconds of engine sound (idle, full-throttle run up through the revs, lift-off) to shots/engine-sample.wav,
// then 10 seconds of driving sounds (asphalt, setts, a skid between close facades, kerb, scrape, crash, pigeons) to
// shots/road-sample.wav, and prints where the sound's energy sits.
import puppeteer from "puppeteer-core";
import { writeFileSync } from "fs";
import { fileURLToPath } from "url";
const root = fileURLToPath(new URL("..", import.meta.url));
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.goto("file://" + root + "dist/rendez-vous.html?q=low");
await page.waitForFunction(() => !!window.__rdv && !!window.__rdv.createEngine, { timeout: 60000 });
const render = (which) => page.evaluate(async (which) => {
  const SR = 44100, T = which === "engine" ? 9 : 10, ctx = new OfflineAudioContext(1, SR * T, SR), e = window.__rdv.createEngine();
  e.start(ctx);
  if (which === "engine") {
    const plan = []; for (let t = 0; t < T; t += 0.05) { const rpm = t < 2 ? 800 : t < 7 ? 800 + (6600 - 800) * ((t - 2) / 5) : 6600 - (t - 7) * 2500; plan.push([t, rpm, t >= 2 && t < 7 ? 1 : 0]); }
    for (const [t, rpm, load] of plan) ctx.suspend(t).then(() => { e.set(rpm, load); ctx.resume(); });
  } else {
    // [time, speed m/s, slip rad, brake, cobble, echo distance m, enclosure 0..1]
    for (let t = 0; t < T; t += 0.05) {
      const seg = t < 3 ? [20, 0, 0, false, 14, 0.2] : t < 6 ? [14, 0, 0, true, 9, 0.5] : t < 7.5 ? [15, 0.4, 0, false, 5, 0.95] : [10, 0, 0.8, false, 12, 0.3];
      ctx.suspend(t).then(() => { e.set(2500 + seg[0] * 60, 0.4); e.road(seg[0], seg[1], seg[2], seg[3], { d: seg[4], k: seg[5] }); ctx.resume(); });
    }
    for (const [t, k, s] of [[7.7, "kerb", 0.9], [8.2, "scrape", 0.8], [8.9, "crash", 0.9], [9.4, "flutter", 1]]) ctx.suspend(t + 0.025).then(() => { e.hit(k, s); ctx.resume(); });
  }
  const buf = await ctx.startRendering(), d = buf.getChannelData(0);
  const band = (t0) => { const n = 4096, s0 = Math.floor(t0 * SR); let lo = 0, mid = 0, hi = 0, num = 0, den = 0, rms = 0;
    for (let i = 0; i < n; i++) rms += d[s0 + i] * d[s0 + i];
    for (let k = 1; k < 600; k++) { const f = (k * SR) / n; let re = 0, im = 0; for (let i = 0; i < n; i++) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), v = d[s0 + i] * w; re += v * Math.cos((2 * Math.PI * k * i) / n); im -= v * Math.sin((2 * Math.PI * k * i) / n); }
      const p = re * re + im * im; num += f * p; den += p; if (f < 250) lo += p; else if (f < 1000) mid += p; else hi += p; }
    const tot = lo + mid + hi || 1; return { centroidHz: Math.round(num / den), rms: +Math.sqrt(rms / n).toFixed(3), below250: Math.round((100 * lo) / tot) + "%", "250-1000": Math.round((100 * mid) / tot) + "%", above1000: Math.round((100 * hi) / tot) + "%" }; };
  const stats = which === "engine" ? { idle: band(1), "3000 rpm": band(2 + (2200 / 5800) * 5), "6000 rpm": band(6.4) }
    : { asphalt: band(2), setts: band(5), skid: band(6.8), kerb: band(7.72), crash: band(8.92) };
  // 16-bit WAV
  const ab = new ArrayBuffer(44 + d.length * 2), v = new DataView(ab), w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  w(0, "RIFF"); v.setUint32(4, 36 + d.length * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, SR, true); v.setUint32(28, SR * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, d.length * 2, true);
  let peak = 0; for (const x of d) peak = Math.max(peak, Math.abs(x)); const g = peak > 0 ? 0.9 / peak : 1;
  for (let i = 0; i < d.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i] * g)) * 32767, true);
  let bin = ""; const u8 = new Uint8Array(ab); for (let i = 0; i < u8.length; i += 32768) bin += String.fromCharCode(...u8.subarray(i, i + 32768));
  return { stats, wav: btoa(bin) };
}, which);
for (const which of ["engine", "road"]) {
  const out = await render(which);
  writeFileSync(root + `shots/${which}-sample.wav`, Buffer.from(out.wav, "base64"));
  console.log(which, JSON.stringify(out.stats, null, 1));
}
await browser.close();
process.exit(0);
