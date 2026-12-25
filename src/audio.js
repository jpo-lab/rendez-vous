// Synthesised cross-plane V8, built like a recorded engine in a racing game: short sound loops at several
// engine speeds, on and off the throttle, pitched and cross-faded as the revs move. No audio files: each loop
// is computed when the game starts from a small physical model. Eight combustion pulses per two crank turns,
// fired in the V8 order 1-8-4-3-6-5-7-2, so each bank's exhaust gets its pulses at uneven intervals (the
// "burble"). Every pulse is slightly different in strength and timing, then rings through two exhaust pipes
// and a silencer. That irregularity is what makes it sound mechanical rather than like a synthesiser.
// Around it: tyre squeal, road roar, the drum of setts, wind, bumps and scrapes, and an echo off the facades (`road`, `hit`).
import { SLIDE } from "./ride.js";
export const REDLINE = 6800, IDLE = 800;

const RPMS = [800, 1300, 2000, 2800, 3700, 4700, 5800, 6900];
const BANK = [0, 1, 1, 0, 1, 0, 0, 1]; // which bank fires at each 90-degree step (firing order 1-8-4-3-6-5-7-2, odd cylinders left)

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// RBJ band-pass (0 dB peak), run over a whole array
function bandpass(x, sr, f, q) {
  const w = (2 * Math.PI * f) / sr, al = Math.sin(w) / (2 * q), a0 = 1 + al, b0 = al / a0, b2 = -al / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - al) / a0;
  const y = new Float32Array(x.length); let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < x.length; i++) { const v = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = x[i]; y2 = y1; y1 = v; y[i] = v; }
  return y;
}

// One seamless loop of the engine at `rpm`, on (load 1) or off (load 0) the throttle.
function synth(sr, rpm, on, seed) {
  if (rpm <= 1000) on = true; // at idle the engine is still firing steadily
  const r = rng(seed), gauss = () => (r() + r() + r() - 1.5) * 1.15;
  const cyc = 120 / rpm, nC = Math.max(5, Math.round(1.3 / cyc)), len = Math.round(nC * cyc * sr), tail = Math.round(0.35 * sr), N = len + tail;
  const ex = [new Float32Array(N), new Float32Array(N)];
  const tau1 = sr * (on ? 0.0013 : 0.0008), tau2 = sr * 0.0003, taun = sr * (on ? 0.0035 : 0.0022), P = Math.round(tau1 * 7);
  for (let c = 0; c < nC; c++) for (let k = 0; k < 8; k++) {
    let t0 = Math.round((c * 8 + k + gauss() * (on ? 0.012 : 0.03)) * (cyc / 8) * sr); if (t0 < 0) t0 += len;
    let amp = on ? 1 + gauss() * 0.13 : 0.3 + gauss() * 0.1, tn = taun;
    if (!on && r() < 0.06) { amp *= 2.6; tn *= 0.6; } // the odd crackle on the overrun
    amp = Math.max(0.05, amp);
    const e = ex[BANK[k]];
    for (let n = 0; n < P && t0 + n < N; n++) e[t0 + n] += amp * (Math.exp(-n / tau1) - Math.exp(-n / tau2)) + amp * 0.45 * (r() * 2 - 1) * Math.exp(-n / tn);
  }
  // each bank's pipe: a wave running back and forth, inverted at the open end (quarter-wave resonances)
  const mix = new Float32Array(N);
  [1.45, 1.62].forEach((L, b) => {
    const D = Math.round((sr * 2 * L) / 343), x = ex[b], y = new Float32Array(N); let s = 0;
    for (let n = 0; n < N; n++) { s += 0.45 * ((n >= D ? y[n - D] : 0) - s); y[n] = x[n] - 0.55 * s; mix[n] += y[n] * (b ? 0.95 : 1); }
  });
  // silencer and body: a few broad resonances, then a gentle roll-off of the top
  const r1 = bandpass(mix, sr, 95, 1.4), r2 = bandpass(mix, sr, 240, 2.2), r3 = bandpass(mix, sr, 560, 2.8), r4 = bandpass(mix, sr, 1300, 2);
  const out = new Float32Array(N), fc = on ? 2400 : 1700, a = 1 - Math.exp((-2 * Math.PI * fc) / sr); let l1 = 0, l2 = 0;
  for (let n = 0; n < N; n++) {
    const v = mix[n] * 0.35 + r1[n] * 1.3 + r2[n] * 1.0 + r3[n] * (on ? 0.55 : 0.75) + r4[n] * (on ? 0.25 : 0.4) + (r() * 2 - 1) * 0.012;
    l1 += a * (v - l1); l2 += a * (l1 - l2); out[n] = l2;
  }
  for (let i = 0; i < tail; i++) out[i] += out[len + i]; // wrap the ringing back to the start: the loop is seamless
  const res = out.slice(0, len); let e2 = 0; for (const v of res) e2 += v * v;
  const g = 0.22 / Math.sqrt(e2 / len || 1); for (let i = 0; i < len; i++) res[i] *= g;
  return res;
}

export function createEngine() {
  let ctx, master, out, src = [], popGain, muted = false, road = null, lastHit = {};
  let lastLoad = 0, lastRpm = IDLE, started = false, cutUntil = 0, sload = 0;
  try { muted = localStorage.getItem("rdv-muted") === "1"; } catch { /* ignore */ }

  const RATE = 48000, made = new Map(), sample = (i, on, sr) => made.get(sr + " " + i + on) || synth(sr, RPMS[i], on === 1, 1000 + i * 7 + on);
  function noiseBuffer(smooth = 0.6) { // 2 s of noise; `smooth` darkens it (0 = white)
    const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = last * smooth + (Math.random() * 2 - 1) * (1 - smooth); d[i] = last; }
    return b;
  }
  const filt = (type, f, q = 0.7) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; return n; };
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const loopNoise = (buf) => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(ctx.currentTime + Math.random() * 0.5); return s; };

  // Tyres, road and wind, and the echo off nearby facades. Everything ends in `out`, which the mute switches off.
  function buildRoad() {
    const white = noiseBuffer(0), dark = noiseBuffer(0.85), bus = gain(1);
    // tyre squeal: two narrow bands of white noise, wobbling a little
    const sq = loopNoise(white), b1 = filt("bandpass", 1250, 7), b2 = filt("bandpass", 2480, 9), sqG = gain();
    const lfo = ctx.createOscillator(), lfoG = gain(60); lfo.frequency.value = 5.5; lfo.connect(lfoG); lfoG.connect(b1.frequency); lfo.start();
    sq.connect(b1); sq.connect(b2); b1.connect(sqG); b2.connect(sqG); sqG.connect(bus);
    // road roar: dark noise, rising with speed
    const rr = loopNoise(dark), rrF = filt("lowpass", 380), rrG = gain(); rr.connect(rrF); rrF.connect(rrG); rrG.connect(bus);
    // setts: a low murmur, rising and falling a little as the tyres cross the stones, heard from inside the car (measured by test/rumble.mjs)
    const cb = loopNoise(dark), cbF = filt("lowpass", 160, 0.6), cbAM = gain(1), cbG = gain();
    const chop = ctx.createOscillator(), chopG = gain(0.45); chop.type = "sine"; chop.frequency.value = 50; chop.connect(chopG); chopG.connect(cbAM.gain); chop.start();
    cb.connect(cbF); cbF.connect(cbAM); cbAM.connect(cbG); cbG.connect(bus);
    // wind
    const wd = loopNoise(white), wdF = filt("bandpass", 650, 0.5), wdG = gain(); wd.connect(wdF); wdF.connect(wdG); wdG.connect(bus);
    bus.connect(out);
    // echo: a delay whose time is the trip to the facades and back, fed by the engine and the road, darkened on each pass
    const send = gain(0), dl = ctx.createDelay(0.5), fb = gain(0), dF = filt("lowpass", 2200);
    master.connect(send); bus.connect(send); send.connect(dl); dl.connect(dF); dF.connect(fb); fb.connect(dl); dF.connect(out);
    return { bus, sqG, b1, rrG, rrF, cbG, chop, wdG, send, dl, fb, white, dark };
  }

  return {
    get muted() { return muted; },
    get ctx() { return ctx; },
    // `use` lets a test render the sound offline instead of to the speakers.
    start(use) {
      if (started) return;
      started = true;
      try {
        ctx = use || new (window.AudioContext || window.webkitAudioContext)();
        const sr = ctx.sampleRate;
        master = ctx.createGain(); master.gain.value = 0;
        out = ctx.createGain(); out.gain.value = muted ? 0 : 1;
        const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 32; hp.Q.value = 0.7;
        const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
        master.connect(out); out.connect(hp); hp.connect(comp); comp.connect(ctx.destination);
        RPMS.forEach((rpm, i) => [1, 0].forEach((on) => {
          const q = made.size && !use ? RATE : sr, d = sample(i, on, q), b = ctx.createBuffer(1, d.length, q); b.getChannelData(0).set(d);
          const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.value = 0;
          s.connect(g); g.connect(master); s.start(ctx.currentTime + Math.random() * 0.05);
          src.push({ rpm, on, s, g });
        }));
        // pops on lift-off
        const pn = ctx.createBufferSource(); pn.buffer = noiseBuffer(); pn.loop = true;
        const php = ctx.createBiquadFilter(); php.type = "bandpass"; php.frequency.value = 420; php.Q.value = 0.9;
        popGain = ctx.createGain(); popGain.gain.value = 0;
        pn.connect(php); php.connect(popGain); popGain.connect(master); pn.start();
        road = buildRoad();
      } catch { ctx = null; }
    },
    // Works out the engine's sound behind the menu, a piece at a time: at the click it would hold up the picture for a sixth of a second.
    async prepare() { for (let i = 0; i < RPMS.length; i++) for (const on of [1, 0]) { await new Promise((r) => setTimeout(r, 60)); if (started) return; made.set(RATE + " " + i + on, synth(RATE, RPMS[i], on === 1, 1000 + i * 7 + on)); } },
    // rpm, load 0..1 (throttle)
    set(rpm, load) {
      if (!ctx) return;
      const t = ctx.currentTime;
      sload += (load - sload) * 0.25; // throttle response is not instant
      let i = 0; while (i < RPMS.length - 2 && rpm > RPMS[i + 1]) i++;
      const w = Math.max(0, Math.min(1, (rpm - RPMS[i]) / (RPMS[i + 1] - RPMS[i])));
      for (const q of src) {
        const wr = q.rpm === RPMS[i] ? Math.sqrt(1 - w) : q.rpm === RPMS[i + 1] ? Math.sqrt(w) : 0;
        const wl = q.on ? Math.sqrt(sload) : Math.sqrt(1 - sload) * 0.8;
        q.g.gain.setTargetAtTime(wr * wl, t, 0.03);
        if (wr > 0) q.s.playbackRate.setTargetAtTime(rpm / q.rpm, t, 0.03);
      }
      const vol = 0.55 + load * 0.25 + (rpm / REDLINE) * 0.15;
      master.gain.setTargetAtTime(t < cutUntil ? vol * 0.35 : vol, t, t < cutUntil ? 0.012 : 0.05);
      if (lastLoad > 0.5 && load < 0.1 && lastRpm > REDLINE * 0.55) {
        for (let k = 0; k < 5; k++) {
          const at = t + 0.06 + Math.random() * 0.7;
          popGain.gain.setValueAtTime(0, at);
          popGain.gain.linearRampToValueAtTime(0.3 + Math.random() * 0.3, at + 0.006);
          popGain.gain.exponentialRampToValueAtTime(0.001, at + 0.05 + Math.random() * 0.05);
          popGain.gain.setValueAtTime(0, at + 0.11);
        }
      }
      lastLoad = load; lastRpm = rpm;
    },
    // speed m/s, slip (radians between heading and travel), brake 0..1, cobble true on setts,
    // echo {d: distance to the facades in metres, k: 0..1 how enclosed}, locked: rear wheels held by the handbrake, spin 0..1: turning on the spot
    road(speed, slip, brake, cobble, echo, locked = false, spin = 0) {
      if (!ctx || !road) return;
      const t = ctx.currentTime, v = Math.abs(speed), R = road, c = Math.min(1, v / 10);
      R.bus.gain.setTargetAtTime(1, t, 0.1);
      let sq = Math.min(1, Math.max(0, (Math.abs(slip) - SLIDE) / 0.25)) * c + (brake > 0.6 && v > 14 ? 0.25 * Math.min(1, (v - 14) / 20) : 0);
      if (locked && v > 2) sq = Math.max(sq, 0.55 * Math.min(1, v / 8));
      if (spin > 0.1) sq = Math.max(sq, 0.62 * spin); // and spinning ones shriek even when the car stands still
      R.sqG.gain.setTargetAtTime(Math.min(1.6, sq * 1.5), t, sq > 0.05 ? 0.04 : 0.12);
      R.b1.frequency.setTargetAtTime(1150 + Math.min(1, Math.abs(slip) * 3) * 250, t, 0.1);
      R.rrG.gain.setTargetAtTime(Math.min(1, v / 50) * 0.75, t, 0.08);
      R.rrF.frequency.setTargetAtTime(260 + v * 9, t, 0.1);
      R.cbG.gain.setTargetAtTime(cobble ? Math.min(1, v / 14) * 1.5 : 0, t, 0.25);
      R.chop.frequency.setTargetAtTime(Math.max(8, v / 0.14), t, 0.05); // a sett is about 14 cm long
      R.wdG.gain.setTargetAtTime(Math.min(0.5, (v / 60) * (v / 60) * 0.5), t, 0.1);
      const d = Math.max(2, Math.min(40, echo ? echo.d : 40)), k = echo ? echo.k : 0;
      R.dl.delayTime.setTargetAtTime((2 * d) / 343, t, 0.15);
      R.send.gain.setTargetAtTime(0.38 * k, t, 0.15);
      R.fb.gain.setTargetAtTime(0.15 + 0.3 * k, t, 0.15);
    },
    // one-off sounds: "kerb", "scrape", "crash", "flutter" (pigeons), strength 0..1
    hit(kind, strength = 1) {
      if (!ctx || !road) return;
      const t = ctx.currentTime; if ((lastHit[kind] || 0) > t - (kind === "scrape" ? 0.12 : kind === "kerb" ? 0.06 : 0.25)) return; lastHit[kind] = t;
      const S = { kerb: ["lowpass", 160, 0.9, 0.16, road.dark, 4], scrape: ["bandpass", 2600, 2.5, 0.22, road.white, 0.5], crash: ["lowpass", 900, 0.6, 0.6, road.dark, 1.6], flutter: ["bandpass", 1100, 1.2, 0.7, road.white, 0.6] }[kind];
      if (!S) return;
      const [type, f, q, len, buf, vol] = S, n = ctx.createBufferSource(), fl = filt(type, f, q), g = gain(0);
      n.buffer = buf; n.connect(fl); fl.connect(g); g.connect(road.bus);
      const a = Math.min(1, strength) * vol;
      if (kind === "flutter") for (let k = 0; k < 14; k++) { const at = t + k * 0.045 + Math.random() * 0.015; g.gain.setValueAtTime(a * (1 - k / 16), at); g.gain.setTargetAtTime(0.0001, at + 0.012, 0.01); }
      else { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.008); g.gain.setTargetAtTime(0.0001, t + 0.02, len / 4); }
      if (kind === "crash") { const m = ctx.createBufferSource(), mf = filt("bandpass", 3200, 4), mg = gain(0); m.buffer = road.white; m.connect(mf); mf.connect(mg); mg.connect(road.bus); mg.gain.setValueAtTime(a * 0.6, t); mg.gain.setTargetAtTime(0.0001, t + 0.03, 0.12); m.start(t, Math.random()); m.stop(t + 1); }
      n.start(t, Math.random()); n.stop(t + len * 2 + 0.1);
    },
    shift() { if (ctx) cutUntil = ctx.currentTime + 0.09; },
    silence() { if (ctx) { master.gain.setTargetAtTime(0, ctx.currentTime, 0.1); if (road) { road.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.1); road.send.gain.setTargetAtTime(0, ctx.currentTime, 0.1); } } },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem("rdv-muted", muted ? "1" : "0"); } catch { /* ignore */ }
      if (ctx) out.gain.setTargetAtTime(muted ? 0 : 1, ctx.currentTime, 0.02);
      return muted;
    },
  };
}
