// Real deck heights of the Pont Royal and the Pont du Carrousel, from the IGN laser survey (references/far-bank.md).
// The map joins the two ends of a bridge with a straight line, and it took the Carrousel's south end 5 m too low.
const at = (t, l) => { for (let i = 0; i + 1 < l.length; i++) if (t <= l[i + 1][0]) return l[i][1] + ((l[i + 1][1] - l[i][1]) * Math.max(0, t - l[i][0])) / (l[i + 1][0] - l[i][0]); return l[l.length - 1][1]; };
// [first point, last point, [[share of the length, height], ...]]
export const ROYAL = { a: [1487.1, 1713.2], b: [1436.1, 1815.1], h: [[0, 35.3], [0.1, 36.15], [0.2, 36.6], [0.3, 36.8], [0.4, 37.15], [0.5, 37.6], [0.6, 37.4], [0.7, 37.1], [0.8, 36.75], [0.9, 36.2], [1, 35.4]] };
export const CARROUSEL = { a: [1705.6, 1785.9], b: [1659.2, 1912.4], h: [[0, 34.4], [0.1, 34.85], [0.2, 35.15], [0.3, 35.45], [0.4, 35.8], [0.5, 36], [0.6, 36], [0.7, 35.65], [0.8, 35.3], [0.9, 35], [1, 34.7]] };
const near = (x, z, p, r = 1) => Math.hypot(x - p[0], z - p[1]) < r;
export function deckHeight(B, x, z) { const dx = B.b[0] - B.a[0], dz = B.b[1] - B.a[1]; return at(Math.max(0, Math.min(1, ((x - B.a[0]) * dx + (z - B.a[1]) * dz) / (dx * dx + dz * dz))), B.h); }
const spanOf = (b) => { const p = b.p, m = p.length - 3; for (const B of [ROYAL, CARROUSEL]) { const on = (i) => { const x = p[i] / 100, z = p[i + 1] / 100, dx = B.b[0] - B.a[0], dz = B.b[1] - B.a[1], L = Math.hypot(dx, dz), t = ((x - B.a[0]) * dx + (z - B.a[1]) * dz) / L; return t > -1 && t < L + 1 && Math.abs((x - B.a[0]) * dz - (z - B.a[1]) * dx) / L < 3; }; if (on(0) && on(m)) return B; } return null; };
export const seineSpan = (b) => spanOf(b); // src/seine-bridges.js draws these
export function fixDecks(D) {
  if (D.bridges.some((b) => b.open)) return;
  const fork = (b) => { const m = b.p.length - 3, on = (i) => [ROYAL.a, ROYAL.b].some((e) => near(b.p[i] / 100, b.p[i + 1] / 100, e)); return !spanOf(b) && (on(0) || on(m)); }; // the splayed ends of the Pont Royal are in src/quay-walls.js
  D.bridges = D.bridges.filter((b) => !fork(b));
  for (const b of D.bridges) {
    const p = b.p, B = spanOf(b); if (B) { if (B === ROYAL) { b.wl = b.wr = 910; const dx = B.b[0] - B.a[0], dz = B.b[1] - B.a[1]; for (let i = 0; i < p.length; i += 3) { const s = ((p[i] / 100 - B.a[0]) * dx + (p[i + 1] / 100 - B.a[1]) * dz) / (dx * dx + dz * dz); p[i] = Math.round((B.a[0] + dx * s) * 100); p[i + 1] = Math.round((B.a[1] + dz * s) * 100); } } /* the mapped middle line bows 0.9 m: straightened, or the pavement hangs down into the river on one side */ for (let i = 0; i < p.length; i += 3) p[i + 2] = Math.round(100 * deckHeight(B, p[i] / 100, p[i + 1] / 100)); continue; }
  }
  // the forecourt at the south end, where the survey left a hollow under the deck
  const c = D.bridges.find((b) => spanOf(b) === CARROUSEL); if (!c) return; const q = [], E = CARROUSEL.b, L = Math.hypot(E[0] - CARROUSEL.a[0], E[1] - CARROUSEL.a[1]), ux = (E[0] - CARROUSEL.a[0]) / L, uz = (E[1] - CARROUSEL.a[1]) / L;
  for (let i = 0; i <= 11; i++) q.push(Math.round((E[0] + ux * i * 2) * 100), Math.round((E[1] + uz * i * 2) * 100), Math.round(3470 - i * 6)); D.bridges.push({ p: q, wl: 1700, wr: 1750, name: c.name, open: true });
}

// The survey also left heaps of ground under these two decks, inside the arches: lower them to the river bed and the quays.
export function clearUnder(cells) { // cells(x0, x1, z0, z1, fn): fn(x, z, height) returns the new height
  for (const [B, s0, s1, w, quay] of [[ROYAL, 3, 111, 12, 3], [CARROUSEL, 9, 129, 21, 23]]) { const dx = B.b[0] - B.a[0], dz = B.b[1] - B.a[1], L = Math.hypot(dx, dz), X = [B.a[0], B.b[0]], Z = [B.a[1], B.b[1]];
    cells(Math.min(...X) - 25, Math.max(...X) + 25, Math.min(...Z) - 15, Math.max(...Z) + 15, (x, z, h) => { const s = ((x - B.a[0]) * dx + (z - B.a[1]) * dz) / L, o = Math.abs(((x - B.a[0]) * dz - (z - B.a[1]) * dx) / L); return s > s0 && s < s1 && o < w ? Math.min(h, s < quay ? 28.6 : 26.7) : h; }); }
}
