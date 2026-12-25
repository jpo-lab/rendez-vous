// How much louder do cobbles make the drive? Loudness of the whole sound on asphalt and on cobbles at the same speed and revs,
// in decibels: as it is, and weighted as the ear hears it (the A curve, by which low notes count for less). node test/rumble.mjs
import { offlineGame } from "./offline.mjs"; // PAGE=... measures another copy of the game
await offlineGame("low", async (page) => {
  if (process.env.PAGE) { await page.goto(process.env.PAGE); await page.waitForFunction(() => window.__rdv?.createEngine, { timeout: 60000 }); }
  const out = await page.evaluate(async () => {
    const SR = 44100, T = 3, res = {};
    for (const v of [8, 14, 25]) for (const cob of [false, true]) {
      const ctx = new OfflineAudioContext(1, SR * T, SR), e = window.__rdv.createEngine(); let q = 7; Math.random = () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296); e.start(ctx); // the same "random" noise each time, or the comparison wobbles by 3 dB
      for (let t = 0; t < T; t += 0.05) ctx.suspend(t).then(() => { e.set(2600, 0.4); e.road(v, 0, 0, cob, { d: 9, k: 0.5 }); ctx.resume(); });
      const d = (await ctx.startRendering()).getChannelData(0).slice(SR); let all = 0; for (const x of d) all += x * x;
      const n = 4096, bands = { low: 0, mid: 0, high: 0 }; let ear = 0;
      for (let b = 0; b < 12; b++) { const s0 = b * n; for (let k = 2; k < 380; k++) { const f = (k * SR) / n; let re = 0, im = 0; for (let i = 0; i < n; i += 2) { const w = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / n), a = (2 * Math.PI * k * i) / n; re += d[s0 + i] * w * Math.cos(a); im -= d[s0 + i] * w * Math.sin(a); }
        const p = re * re + im * im, f2 = f * f, A = (12194 ** 2 * f2 * f2) / ((f2 + 20.6 ** 2) * Math.sqrt((f2 + 107.7 ** 2) * (f2 + 737.9 ** 2)) * (f2 + 12194 ** 2)) * 1.2589; ear += p * A * A; bands[f < 250 ? "low" : f < 1000 ? "mid" : "high"] += p; } }
      (res[v] ??= {})[cob ? "cobbles" : "asphalt"] = { all: 10 * Math.log10(all / d.length), ear: 10 * Math.log10(ear), low: 10 * Math.log10(bands.low), mid: 10 * Math.log10(bands.mid) };
    }
    return res;
  });
  for (const v in out) { const { asphalt: a, cobbles: c } = out[v], f = (k) => (c[k] - a[k] >= 0 ? "+" : "") + (c[k] - a[k]).toFixed(1); console.log(`${Math.round(v * 3.6)} km/h: cobbles against asphalt ${f("all")} dB, as the ear hears it ${f("ear")} dB, below 250 Hz ${f("low")} dB, 250 to 1000 Hz ${f("mid")} dB`); }
});
