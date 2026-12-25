// Rue Royale between Place de la Concorde and Rue Saint-Honoré, and the corners that turn into that street: one front for every house, laid down in
// the 1750s. Bay after bay, about 3.85 m apart: a round arch, then a square opening, each with a low mezzanine window; a ledge at 8.5 m; a tall storey with
// iron guards and stone hoods, a lower storey, a deep cornice at 20.5 m (laser survey: 20.3 to 21 m along the whole street, both sides).
// A record in src/fronts/royale.json with "arcade": true comes here from src/street-front.js. Its "shops" are the bays, left to right, one entry a bay:
// "arch": true under a round arch, else square; "k" shop, window, gate, door or wall; "n" letters on the stone over the opening, or "on": "awn" on the
// awning's edge; "fc" and "board" a coloured board over a shopfront ("c") that covers the stone. "heads": {"1": "flat" | "tri" | "seg"}: the hoods.
import { nameCell, lettering } from "./street-front.js";

const CASEMENT = 1, SHOP = 3, DOOR = 5, GATE = 7, CLOTH = 10, FAN = 11, CHANNEL = 2, STEPS = 8;

export function arcadeFront(rec, kit) {
  const { g, at, wall, pane, bar, paint, cheeks, rail, rgb, times, n, width, pave, base, foot, first, top, seed, hash, mat, tone, warm, joins } = kit;
  const gmode = rec.channel ? CHANNEL : mat, q = Math.max(0.75, Math.min(1.12, (first - base) / 8.5)), t = (top - first) / 12, cell = (i) => 4 * ({ white: 1, grey: 2, dark: 3 }[rec.frame] ?? 1) + i;
  const stone = (p, r, s, u, N2, k = 1) => g("frStone").quad(p, r, s, u, N2, [0, 1, 0, 1], [tone * k, warm, 0]);
  const arc = (m, y, r) => Array.from({ length: STEPS + 1 }, (_, i) => [m - r * Math.cos((Math.PI * i) / STEPS), y + r * Math.sin((Math.PI * i) / STEPS)]);
  // stone between a round arch and the square above it; the underside of the arch, going back by "deep"
  const spandrel = (m, y, r, Y, d, mode) => { const P = arc(m, y, r); for (let i = 0; i < STEPS; i++) { const [a, b] = [P[i], P[i + 1]], u = 128 * mode + 32, c = (v) => 64 + (v - first) / 0.32; g("frStone").quad(at(a[0], a[1], d), at(b[0], b[1], d), at(b[0], Y, d), at(a[0], Y, d), n, [u + a[0], u + b[0], c((a[1] + b[1]) / 2), c(Y)], [tone, warm, 0.25]); } };
  const under = (m, y, r, d, deep) => { const P = arc(m, y, r); for (let i = 0; i < STEPS; i++) { const [a, b] = [P[i], P[i + 1]], w = (Math.PI * (i + 0.5)) / STEPS, N2 = [kit.right[0] * Math.cos(w), -Math.sin(w), kit.right[2] * Math.cos(w)]; stone(at(b[0], b[1], d - deep), at(a[0], a[1], d - deep), at(a[0], a[1], d), at(b[0], b[1], d), N2, 0.62 + 0.25 * Math.abs(Math.cos(w))); } };
  const ring = (m, y, r, R, d) => { const P = arc(m, y, r), Q = arc(m, y, R); for (let i = 0; i < STEPS; i++) { const [a, b, c, e] = [P[i], P[i + 1], Q[i + 1], Q[i]], w = (Math.PI * (i + 0.5)) / STEPS, N2 = [-kit.right[0] * Math.cos(w), Math.sin(w), -kit.right[2] * Math.cos(w)];
    stone(at(a[0], a[1], d), at(b[0], b[1], d), at(c[0], c[1], d), at(e[0], e[1], d), n, 1.06); stone(at(e[0], e[1], d), at(c[0], c[1], d), at(c[0], c[1], 0), at(e[0], e[1], 0), N2, 0.95); stone(at(b[0], b[1], d), at(a[0], a[1], d), at(a[0], a[1], 0), at(b[0], b[1], 0), [-N2[0], -N2[1], -N2[2]], 0.6); } };
  const frame = (x, X, y, Y, w, d) => { bar(x - w, x, y, Y - y, d); bar(X, X + w, y, Y - y, d); bar(x - w, X + w, Y, w, d); };
  const letters = (s, m, mid, h, room, d) => { const key = (s.font || "sans") + "|" + s.n, i = nameCell(key), L = lettering(), share = L.wide[i] ?? 0.5, H = Math.min(h, (room * 64) / (1024 * share)), hw = (H * 1024 * share) / 128, cu = ((i % 4) + 0.5) / 4, v1 = 1 - Math.floor(i / 4) / L.rows, off = s.lit ? 2 : 0;
    g("frSign").quad(at(m - hw, mid - H / 2, d), at(m + hw, mid - H / 2, d), at(m + hw, mid + H / 2, d), at(m - hw, mid + H / 2, d), n, [off + cu - share / 8, off + cu + share / 8, v1 - 1 / L.rows, v1], rgb(s.ink || "#8a6d35")); };

  // ---------- the bays of the ground floor and its mezzanine ----------
  const lip = first - 0.36, bays = [...(rec.shops || [])].sort((a, b) => a.x[0] - b.x[0]), mids = []; let x0 = 0;
  for (const [i, s] of bays.entries()) {
    const a = x0, b = i === bays.length - 1 ? width : Math.min(width, s.x[1]), w = b - a, m = s.at ?? (Math.max(a, s.x[0]) + b) / 2, y0 = pave(m), sd = seed + 31 * i, c = rgb(s.c || "#26282b"); if (w < 0.3) continue; x0 = b;
    if (s.k === "wall" && !s.arch && !s.mezz) { wall(a, b, foot, lip, lip, gmode); continue; }
    mids.push(m); const spring = base + 5.75 * q, r = Math.min(1.42 * q, w / 2 - 0.4), gate = s.k === "gate" && s.arch, crown = spring + r;
    // the opening at street level
    const ow = gate ? 2 * r : Math.min(s.w ?? (s.k === "window" ? 1.3 : s.k === "door" ? 1.7 : s.k === "gate" ? 2.5 : 2.75), w - 0.5), o0 = s.k === "window" ? y0 + 1.15 * q : foot, o1 = gate ? spring : s.k === "wall" ? foot : y0 + (s.h ?? (s.k === "window" ? 3.95 : s.k === "door" ? 3.4 : 4.05)) * (s.h ? 1 : q), x = m - ow / 2, X = m + ow / 2, D = gate ? 0.5 : 0.28;
    if (s.k !== "wall") { wall(a, x, foot, spring, lip, gmode); wall(X, b, foot, spring, lip, gmode); wall(x, X, o1, spring, lip, gmode); wall(x, X, foot, o0, lip, gmode); cheeks(x, X, o0, o1, D); } else wall(a, b, foot, spring, lip, gmode);
    if (s.k === "window") { pane(x, X, o0, o1, -D, CASEMENT, cell(2), Math.floor(hash(sd) * 255)); frame(x, X, o0, o1, 0.15, 0.05); bar(x - 0.22, X + 0.22, o0 - 0.16, 0.16, 0.14); paint(m - 0.42, m + 0.42, y0 + 0.12, y0 + 0.5, 0.012, [0.02, 0.02, 0.022]); }
    else if (s.k === "gate" || s.k === "door") { // two leaves with panels, a cross-bar where the arch springs
      if (s.c) { const h = o1 - 0.22; paint(x, X, foot, o1, -D, c); bar(x, X, h, 0.2, 0.1 - D, false, times(c, 1.15), 0); for (const [p, p1] of [[x + 0.1, m - 0.05], [m + 0.05, X - 0.1]]) for (const [v, V] of [[0.25, 1.15], [1.35, h - y0 - 0.15]]) paint(p, p1, y0 + v, y0 + V, 0.02 - D, times(c, 1.28)); paint(m - 0.02, m + 0.02, y0, h, 0.03 - D, times(c, 0.35)); }
      else pane(x, X, foot, o1, -D, GATE, Math.floor(hash(sd + 5) * 15.9), 1);
      if (!s.arch) frame(x, X, foot, o1, 0.16, 0.05);
    } else if (s.k !== "wall") { // glass in a thin frame; the way in on one side
      const lv = s.dark ? 0 : s.lit ? 3 : 1 + (hash(sd + 61) < 0.5 ? 1 : 0), look = Math.floor(hash(sd + 11) * 6) + 8 * lv + 32 * Math.floor(hash(sd + 21) * 7.99), split = ow > 2.2 && s.door !== false ? (hash(sd + 3) < 0.5 ? X - 1.05 : x + 1.05) : 0, cut = split ? [[x, split], [split, X]] : [[x, X]];
      for (const [p, p1] of cut) pane(p + 0.05, p1 - 0.05, foot, o1 - 0.12, -D, split && p1 - p < 1.1 ? DOOR : SHOP, Math.floor(hash(sd + p) * 15.9), look); paint(x, X, o1 - 0.12, o1, 0.02 - D, c); for (const v of split ? [x, split - 0.05, X - 0.05] : [x, X - 0.05]) paint(v, v + (v === split - 0.05 ? 0.1 : 0.05), foot, o1, 0.02 - D, c);
      if (s.board) { paint(a, x, foot, o1, 0.05, c); paint(X, b, foot, o1, 0.05, c); bar(a, b, o1, s.board, 0.14, false, rgb(s.fc || s.c || "#26282b")); bar(a, b, o1 + s.board, 0.08, 0.24, false, times(rgb(s.fc || s.c || "#26282b"), 1.15)); } // a front laid over the stone
      if (s.awn) { const cc = rgb(s.awn), out = s.out ?? 1.15, edge = 0.3, ya = o1 + (s.board ? 0 : 0.06), yb = Math.max(y0 + 2.75, ya - 0.75), A = Math.max(a, x - 0.12), B = Math.min(b, X + 0.12), G2 = g("frGlass"), uv = [16 * CLOTH + 4, 16 * CLOTH + 4 + Math.min(10, B - A), 4, 5.4], R = [at(A, yb, out), at(B, yb, out), at(B, ya, 0.16), at(A, ya, 0.16)], up = [n[0] * 0.5, 0.86, n[2] * 0.5];
        G2.quad(...R, up, uv, cc); G2.quad(R[3], R[2], R[1], R[0], times(up, -1), uv, times(cc, 0.65)); G2.quad(at(A, yb - edge, out), at(B, yb - edge, out), at(B, yb, out), at(A, yb, out), n, uv, cc); G2.quad(at(B, yb - edge, out - 0.01), at(A, yb - edge, out - 0.01), at(A, yb, out - 0.01), at(B, yb, out - 0.01), times(n, -1), uv, times(cc, 0.6));
        if (s.n && s.on === "awn") letters(s, m, yb - edge / 2, 0.34, B - A - 0.2, out + 0.02); }
    }
    if (s.n && s.on !== "awn") letters(s, m, gate ? spring + 0.25 : s.board ? o1 + s.board / 2 : o1 + 0.58 * q, s.board ? Math.min(0.6, s.board * 0.8) : 0.5, s.board ? w - 0.4 : Math.min(w - 0.6, ow + 0.5), gate ? 0.06 - D : s.board ? 0.155 : 0.03);
    // above: a round arch with its own low window, or a framed square one
    if (s.arch) {
      const deep = gate ? 0.5 : 0.3, rw = r * 0.76, w0 = spring + 0.06; wall(a, m - r, spring, lip, lip, gmode); wall(m + r, b, spring, lip, lip, gmode); spandrel(m, spring, r, lip, 0, gmode); under(m, spring, r, 0, deep);
      ring(m, spring, r, r + 0.32, 0.12); bar(m - 0.17, m + 0.17, crown - 0.06, lip - crown + 0.06, 0.17); for (const [p, p1] of gate ? [[m - r - 0.36, m - r], [m + r, m + r + 0.36]] : [[m - r - 0.36, m + r + 0.36]]) bar(p, p1, spring - 0.17, 0.17, 0.12);
      if (gate) pane(m - r, m + r, spring, crown, -deep, FAN, 0, 9);
      else { wall(m - r, m - rw, spring, crown, lip, mat, -deep); wall(m + rw, m + r, spring, crown, lip, mat, -deep); spandrel(m, w0, rw, crown, -deep, mat); pane(m - rw, m + rw, w0, w0 + rw, -deep - 0.1, FAN, 0, 9); under(m, w0, rw, -deep, 0.1); if (rec.guards !== false) rail(m - rw - 0.08, m + rw + 0.08, w0, 0.52, 0.04 - deep); }
    } else {
      const mw = Math.min(1.2, w - 0.6), v0 = base + 5.72 * q, v1 = base + 7.25 * q, l = m - mw / 2, l1 = m + mw / 2; wall(a, l, spring, lip, lip, gmode); wall(l1, b, spring, lip, lip, gmode); wall(l, l1, v1, lip, lip, gmode); cheeks(l, l1, v0, v1, 0.2); pane(l, l1, v0, v1, -0.2, CASEMENT, cell(1), Math.floor(hash(sd + 9) * 255)); frame(l, l1, v0, v1, 0.17, 0.05); bar(l - 0.24, l1 + 0.24, v0 - 0.13, 0.13, 0.12); if (rec.guards !== false) rail(l + 0.02, l1 - 0.02, v0, 0.52, 0.03);
    }
  }
  if (x0 < width - 0.02) wall(x0, width, foot, lip, lip, gmode);
  bar(0, width, first - 0.36, 0.18, 0.12, true); bar(0, width, first - 0.18, 0.2, 0.28, true);

  // ---------- the tall storey and the one above it ----------
  const X = (rec.x || mids).filter((m) => m > 0.7 && m < width - 0.7), storeys = [[0.32, 4.45, 1.42], [6.7, 9.35, 1.32]].map(([p, p1, w]) => [first + p * t, first + p1 * t, w]);
  const hood = (m, w, y, kind) => { if (kind === "none") return; bar(m - w, m + w, y, 0.13, 0.26); for (const e of [-1, 1]) bar(m + e * (w - 0.17) - 0.07, m + e * (w - 0.17) + 0.07, y - 0.34, 0.34, 0.15, false, null, 0); if (kind !== "tri" && kind !== "seg") return; const h = kind === "tri" ? 0.52 : 0.46, y1 = y + 0.13, N = kind === "tri" ? 2 : 6, P = Array.from({ length: N + 1 }, (_, i) => { const u = -1 + (2 * i) / N; return [m + u * w, y1 + (kind === "tri" ? h * (1 - Math.abs(u)) : h * (1 - u * u))]; });
    for (let i = 0; i < N; i++) { const [p, p1] = [P[i], P[i + 1]], lean = [-(p1[1] - p[1]), p1[0] - p[0]], l = Math.hypot(...lean), N2 = [(kit.right[0] * lean[0]) / l, lean[1] / l, (kit.right[2] * lean[0]) / l], th = 0.12; stone(at(p[0], y1, 0.1), at(p1[0], y1, 0.1), at(p1[0], p1[1], 0.1), at(p[0], p[1], 0.1), n, 0.92); stone(at(p[0], p[1], 0.26), at(p1[0], p1[1], 0.26), at(p1[0], p1[1] + th, 0.26), at(p[0], p[1] + th, 0.26), n, 1.04); stone(at(p[0], p[1] + th, 0.26), at(p1[0], p1[1] + th, 0.26), at(p1[0], p1[1] + th, 0), at(p[0], p[1] + th, 0), N2, 0.95); stone(at(p1[0], p1[1], 0.26), at(p[0], p[1], 0.26), at(p[0], p[1], 0.1), at(p1[0], p1[1], 0.1), times(N2, -1), 0.6); } };
  // a balcony before the tall storey: iron along the whole front ("run"), or stone between two windows ([first, last]), on consoles
  const bal = rec.balcony?.[1], onBalcony = (j) => bal === "run" || (Array.isArray(bal) && j + 1 >= bal[0] && j + 1 <= bal[1]);
  if (bal === "run") { bar(0.2, width - 0.2, first - 0.12, 0.24, 0.95); rail(0.2, width - 0.2, first + 0.12, 1, 0.9); for (const e of X.flatMap((m) => [m - 1.1, m + 1.1])) if (e > 0.3 && e < width - 0.3) bar(e - 0.13, e + 0.13, first - 0.72, 0.6, 0.55, false, null, 0); }
  else if (Array.isArray(bal) && X[bal[1] - 1] !== undefined) { const p = X[bal[0] - 1] - 1.9, p1 = X[bal[1] - 1] + 1.9, N = Math.round((p1 - p) / 0.27); bar(p, p1, first - 0.1, 0.26, 1); bar(p, p1, first + 0.95, 0.15, 1, false, null, 0); for (let i = 0; i <= N; i++) { const e = p + 0.09 + ((p1 - p - 0.18) * i) / N; bar(e - 0.07, e + 0.07, first + 0.16, 0.79, 0.94, false, null, 0); } for (const e of [p + 0.35, p1 - 0.35]) { bar(e - 0.2, e + 0.2, first - 1.2, 1.1, 0.7, false, null, 0); bar(e - 0.24, e + 0.24, base, first - 1.2 - base, 0.2, false, null, 0); } }
  let low = first; const kinds = rec.heads?.[1] ?? "flat";
  for (const [k, [y, Y, w]] of storeys.entries()) {
    let from = 0; wall(0, width, low, y, y); for (const [j, m] of X.entries()) {
      const l = m - w / 2, l1 = m + w / 2, blank = (rec.blind || []).some(([a, b]) => a === k + 1 && b === j + 1); if (blank) continue; wall(from, l, y, Y, Y + 1.4); from = l1; cheeks(l, l1, y, Y, 0.26); pane(l, l1, y, Y, -0.26, CASEMENT, cell(0), Math.floor(hash(seed + 7 * j + 59 * k + 3) * 255)); frame(l, l1, y, Y, 0.19, 0.06);
      if (k === 0) { hood(m, w / 2 + 0.46, Y + 0.62 * t, Array.isArray(kinds) ? kinds[j % kinds.length] : kinds); if (rec.guards !== false && !onBalcony(j)) rail(l - 0.24, l1 + 0.24, first + 0.06, 1.02, 0.2); }
      else { bar(l - 0.26, l1 + 0.26, y - 0.15, 0.15, 0.16); if (rec.guards !== false) rail(l - 0.04, l1 + 0.04, y, 0.6, 0.07); }
    }
    wall(from, width, y, Y, Y + 1.4); low = Y;
  }
  wall(0, width, low, top, top); bar(0, width, first + 9.95 * t, 0.14, 0.07, true); bar(0, width, top - 1.2, 0.22, 0.14, true); bar(0, width, top - 0.98, 0.24, 0.3, true); bar(0, width, top - 0.7, 0.28, 0.58, true); bar(0, width, top - 0.42, 0.42, 0.74, true);

  // ---------- slate slope with a stone dormer over every bay, as in the photos of 2017 (most of these houses are flat-roofed in the map) ----------
  const j = Math.max(0.01, joins[0], joins[1]), D2 = Math.min(4.2, (width * 0.4) / j), D1 = Math.min(1.7, D2 * 0.6), rise = 2.9, slate = [0.5, 0.53, 0.6], L = (d) => d * joins[0], Q = (d) => width - d * joins[1], zinc = (a, b, c, e, N2, k = 1) => g("zinc").quad(a, b, c, e, N2, [0, width / 4, 0, 0.8], times(slate, k)), s2 = [n[0] * 0.9, 0.43, n[2] * 0.9];
  if (width > 3 && rec.roof !== false) {
    zinc(at(L(0.35), top, -0.35), at(Q(0.35), top, -0.35), at(Q(D1), top + rise, -D1), at(L(D1), top + rise, -D1), s2); zinc(at(L(D1), top + rise, -D1), at(Q(D1), top + rise, -D1), at(Q(D2), top + rise + 0.25, -D2), at(L(D2), top + rise + 0.25, -D2), [0, 1, 0], 1.3); zinc(at(Q(D2), top, -D2), at(L(D2), top, -D2), at(L(D2), top + rise + 0.25, -D2), at(Q(D2), top + rise + 0.25, -D2), times(n, -1), 0.9);
    for (const [x, N2, left] of [[0, times(kit.right, -1), 1], [width, kit.right, 0]]) if (!joins[left ? 0 : 1]) { const P = [at(x, top, -D2), at(x, top, -0.35), at(x, top + rise, -D1), at(x, top + rise + 0.25, -D2)]; stone(...(left ? P : [P[1], P[0], P[3], P[2]]), N2, 0.8); }
    for (const [i, m] of X.entries()) { const w = 0.78, y = top + 0.12, Y = top + 1.95, F = -0.42, B = -1.75, apex = Y + 0.5; if (m - w < L(1.6) || m + w > Q(1.6)) continue;
      stone(at(m - w, y, F), at(m + w, y, F), at(m + w, Y, F), at(m - w, Y, F), n, 0.98); pane(m - 0.5, m + 0.5, y + 0.22, Y - 0.2, F + 0.015, CASEMENT, cell(0), Math.floor(hash(seed + 17 * i + 5) * 255));
      stone(at(m - w, y, B), at(m - w, y, F), at(m - w, Y, F), at(m - w, Y, B), times(kit.right, -1), 0.85); stone(at(m + w, y, F), at(m + w, y, B), at(m + w, Y, B), at(m + w, Y, F), kit.right, 0.85);
      stone(at(m - w - 0.12, Y, F + 0.12), at(m + w + 0.12, Y, F + 0.12), at(m, apex, F + 0.12), at(m, apex, F + 0.12), n, 1.05); for (const e of [-1, 1]) { const a = at(m + e * (w + 0.12), Y, F + 0.12), b = at(m + e * (w + 0.12), Y, B), c = at(m, apex, B), d = at(m, apex, F + 0.12), N2 = [kit.right[0] * e * 0.5, 0.86, kit.right[2] * e * 0.5]; e > 0 ? zinc(a, b, c, d, N2, 1.2) : zinc(b, a, d, c, N2, 1.2); } }
  }
}
