// The dial at the bottom left: a map that turns so that the way the camera looks is up, the car a fixed arrow a little below the middle,
// and an N running round the rim, which makes it a compass too.
// The streets are drawn once into a square tile of about a kilometre around the car (again only when the car nears its edge, or goes
// below ground). Thirty times a second that picture is turned and copied into the dial, with the route ahead, the N and the arrow on top.
const BASE = "#161d26", WATER = "#314c61", GREEN = "#2a4035", LANE = "#5a6269", STREET = "#9b9d9b", AVENUE = "#d2cdc1", ROUTE = "#ffc966", INK = "#f3efe6", NORTH = "#ff9a86";
const TILE = 1024, LOW = 0.25;   // tile size in pixels; how far below the middle the car sits (share of the radius)
const SLOW = 190, QUICK = 280;   // metres across half the dial, in town and at full speed: the car sees 240 to 350 m ahead
const pathOf = (rings, close) => { const p = new Path2D(); for (const r of rings) { r.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); if (close) p.closePath(); } return p; };
const boxOf = (pts) => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const [x, z] of pts) { a = Math.min(a, x); b = Math.min(b, z); c = Math.max(c, x); d = Math.max(d, z); } return [a, b, c, d]; };
const areaOf = (r) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(a / 2); };

// D: the map as loaded (before its surfaces are dropped), roads: from src/graph.js, unflat: from src/data.js
export function createMinimap(host, D, roads, unflat) {
  const areas = (list, color, least) => list.map((rs) => rs.map(unflat)).filter((rs) => areaOf(rs[0]) > least).map((rs) => ({ box: boxOf(rs[0]), path: pathOf(rs, true), color }));
  const ground = [...areas(D.surf.ev.map((p) => p.r), GREEN, 400), ...areas(D.garden?.gravel || [], GREEN, 400), ...areas(D.surf.eau.map((p) => p.r), WATER, 200)];
  // drawn in this order: footpaths, streets, avenues, bridges
  const streets = roads.map((r) => ({ box: boxOf(r.pts), pts: r.pts, path: null, w: r.ped ? 4 : Math.max(8, r.w), ped: r.ped, low: r.lvl < 0, deep: r.lvl < 0 || r.name === "boulevard peripherique", rank: r.lvl < 0 ? -1 : r.ped ? 0 : r.w < 12 ? 1 : 2 })).sort((a, b) => a.rank - b.rank);
  const view = document.createElement("canvas"), tile = document.createElement("canvas"), c = view.getContext("2d"), g = tile.getContext("2d", { alpha: false });
  tile.width = tile.height = TILE; host.prepend(view);
  let px = 0, dpr = 1, T = 1, tx = 1e9, tz = 1e9, tLow = null, wait = 0, span = SLOW, lx = 0, lz = 0;
  const M = { view, tile, hd: 0, x: 0, z: 0, updates: 0, ms: 0, tiles: 0, tileMs: 0, toTile: (x, z) => [(x - tx) * T + TILE / 2, (z - tz) * T + TILE / 2] };
  function fit() { // the dial grows a little with the window; sharp on Retina screens
    const w = host.clientWidth; if (!w) return false;
    const d = Math.min(2, devicePixelRatio || 1), p = Math.round(w * d); if (p === px) return true;
    px = view.width = view.height = p; dpr = p / w; T = (px / 2 / SLOW) * 1.15; tx = 1e9; return true;
  }
  addEventListener("resize", () => (px = 0));
  const hits = (b, r) => b[2] > tx - r && b[0] < tx + r && b[3] > tz - r && b[1] < tz + r;
  function redraw(x, z, low) {
    const t0 = performance.now(), half = TILE / 2 / T; tx = x; tz = z; tLow = low;
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = BASE; g.fillRect(0, 0, TILE, TILE); g.setTransform(T, 0, 0, T, TILE / 2 - tx * T, TILE / 2 - tz * T);
    g.globalAlpha = low ? 0.35 : 1; for (const a of ground) if (hits(a.box, half)) { g.fillStyle = a.color; g.fill(a.path, "evenodd"); }
    g.lineCap = g.lineJoin = "round";
    const stroke = (s, color, w) => { g.lineWidth = w; g.strokeStyle = color; g.stroke((s.path ||= pathOf([s.pts]))); };
    for (const s of streets) if (!s.low && hits(s.box, half + 30)) stroke(s, s.rank === 0 ? LANE : s.rank === 1 ? STREET : AVENUE, s.w);
    g.globalAlpha = 1; // below ground the tunnels come to the front and the city above fades; from above they are not shown
    if (low) for (const s of streets) if (s.deep && hits(s.box, half + 30)) { stroke(s, BASE, s.w + 6); stroke(s, AVENUE, s.w); }
    M.tiles++; M.tileMs = performance.now() - t0;
  }
  // x, z: the car; hd: the way the camera looks; nose: the way the car points (both in radians from north); low: below ground;
  // line: { route, cum, i, s } the route and how far along it the car is, or null
  M.update = (dt, x, z, hd, nose, v, low, line) => {
    wait -= dt; if (wait > 0.002) return; wait = Math.max(0, wait + 1 / 30);
    if (!px && !fit()) return;
    const t0 = performance.now(), fast = Math.max(0, Math.min(1, (Math.abs(v) - 14) / 40)); span += (SLOW + (QUICK - SLOW) * fast - span) * 0.04;
    const R = px / 2, k = R / span, ox = R, oy = R * (1 + LOW), reach = (span * (1 + LOW) + 12) * 1.01;
    if (low !== tLow || Math.max(Math.abs(x - tx), Math.abs(z - tz)) > TILE / 2 / T - reach) { // the new tile lies ahead in the direction of travel, so that it lasts
      const lead = low === tLow && Math.hypot(x - lx, z - lz) < 40 ? Math.max(0, TILE / 2 / T - reach) * 0.6 : 0, sp = Math.hypot(x - lx, z - lz) || 1; redraw(x + ((x - lx) / sp) * lead, z + ((z - lz) / sp) * lead, low);
    }
    lx = x; lz = z; M.hd = hd; M.x = x; M.z = z;
    const cs = Math.cos(hd), sn = Math.sin(hd), half = TILE / 2 / T;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = BASE; c.fillRect(0, 0, px, px);
    c.setTransform(cs * k, -sn * k, sn * k, cs * k, ox, oy); // from metres around the car to the dial
    c.drawImage(tile, tx - x - half, tz - z - half, half * 2, half * 2);
    c.lineCap = c.lineJoin = "round";
    if (line) {
      const { route, cum, s } = line, end = s + reach * 1.8; let i = Math.max(0, Math.min(route.length - 2, line.i)); const a = route[i], b = route[i + 1], t = Math.max(0, Math.min(1, (s - cum[i]) / Math.max(0.01, cum[i + 1] - cum[i])));
      c.beginPath(); c.moveTo(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - z); while (++i < route.length && cum[i - 1] < end) c.lineTo(route[i][0] - x, route[i][1] - z);
      c.strokeStyle = BASE; c.lineWidth = (7.6 * dpr) / k; c.stroke(); c.strokeStyle = ROUTE; c.lineWidth = (4.6 * dpr) / k; c.stroke();
    }
    c.setTransform(dpr, 0, 0, dpr, R - sn * (R - 11 * dpr), R - cs * (R - 11 * dpr)); // N, upright, on the rim
    c.fillStyle = BASE; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.fill(); c.fillStyle = NORTH; c.font = "700 12px Helvetica,Arial,sans-serif"; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillText("N", 0, 4.3);
    const q = nose - hd, cq = Math.cos(q) * dpr, sq = Math.sin(q) * dpr; c.setTransform(cq, sq, -sq, cq, ox, oy); // the car, its nose where it really points: down in the rear view
    c.beginPath(); c.moveTo(0, -10); c.lineTo(7.5, 8); c.lineTo(0, 4.2); c.lineTo(-7.5, 8); c.closePath(); c.fillStyle = INK; c.strokeStyle = "#0b0f14"; c.lineWidth = 3; c.stroke(); c.fill();
    M.updates++; M.ms += performance.now() - t0;
  };
  return M;
}
