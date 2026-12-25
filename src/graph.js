// Street graph and route finding. No rendering code here, so the tools can use it too.

export function norm(s) {
  return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/’/g, "'").replace(/-/g, " ");
}

import { withTunnelRoads } from "./peripherique.js";

// Baked road records -> road objects with one graph node per polyline point.
export function unpackRoads(D) {
  const un = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };
  let synth = 1e6;
  return withTunnelRoads(D).map((r, idx) => {
    const pts = un(r.p);
    const ids = pts.map((_, i) => (i === 0 ? r.a : i === pts.length - 1 ? r.b : synth++));
    const label = D.names[r.n] || "";
    return { idx, pts, ids, w: r.w / 10, label, name: norm(label), oneway: r.o, lvl: r.l, lanes: r.la, imp: r.i, kind: r.k, ribbon: !!r.rb, ped: !!r.pd, sett: !!r.cb, car: true };
  });
}

export function buildGraph(roads) {
  const nodes = new Map();
  const get = (id, p) => { let n = nodes.get(id); if (!n) nodes.set(id, (n = { id, x: p[0], z: p[1], e: [] })); return n; };
  for (const r of roads) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const a = get(r.ids[i], r.pts[i]), b = get(r.ids[i + 1], r.pts[i + 1]);
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      a.e.push({ to: b, len, road: r, fwd: r.oneway !== -1 });
      b.e.push({ to: a, len, road: r, fwd: r.oneway !== 1 });
    }
  }
  return nodes;
}

class Heap {
  constructor() { this.a = []; }
  push(v, p) { const a = this.a; a.push([p, v]); let i = a.length - 1; while (i > 0) { const j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; [a[i], a[j]] = [a[j], a[i]]; i = j; } }
  pop() { const a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; [a[i], a[m]] = [a[m], a[i]]; i = m; } } return top; }
  get size() { return this.a.length; }
}

const matches = (name, tokens) => !!name && tokens.some((t) => name.includes(t));

function snap(nodes, wp, project, maxD = 420) {
  const [x, z] = project(wp.lat, wp.lon);
  let best = null, bd = Infinity, any = null, ad = Infinity;
  for (const n of nodes.values()) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < ad) { ad = d; any = n; }
    if (d < maxD && d < bd && n.e.some((e) => matches(e.road.name, wp.t))) { bd = d; best = n; }
  }
  return best || any;
}

// 1976 route finding: today's one-way rules are ignored on purpose.
function dijkstra(src, dst, tokens) {
  const dist = new Map([[src, 0]]), prev = new Map(), h = new Heap();
  h.push(src, 0);
  while (h.size) {
    const [d, n] = h.pop();
    if (n === dst) break;
    if (d > dist.get(n)) continue;
    if (d > 9000) break;
    for (const e of n.e) {
      let m = matches(e.road.name, tokens) ? 0.25 : 1;
      if (e.road.ped) m *= 1.3;
      const nd = d + e.len * m;
      if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, n); h.push(e.to, nd); }
    }
  }
  if (!prev.has(dst) && src !== dst) return null;
  const path = [dst]; let c = dst;
  while (c !== src) { c = prev.get(c); path.push(c); }
  return path.reverse();
}

// A polyline [[x,z],...] that follows real streets through the waypoints, in order.
export function computeRoute(nodes, route, project) {
  const snapped = route.map((w) => snap(nodes, w, project));
  const seq = [], legs = [];
  for (let i = 0; i < snapped.length - 1; i++) {
    const a = snapped[i], b = snapped[i + 1];
    if (!a || !b) continue;
    const p = dijkstra(a, b, route[i].t.concat(route[i + 1].t));
    legs.push({ from: route[i].n, to: route[i + 1].n, ok: !!p });
    for (const n of p || [a, b]) if (seq[seq.length - 1] !== n) seq.push(n);
  }
  // Cut out any loop or dead-end spur (a node visited twice), which would make the arrow flip.
  const clean = [], at = new Map();
  for (const n of seq) {
    if (at.has(n)) { const k = at.get(n); for (const m of clean.splice(k + 1)) at.delete(m); continue; }
    at.set(n, clean.length); clean.push(n);
  }
  // A road centreline can graze a traffic island. Only the driving line moves.
  const line = clean.map(n => [n.x, n.z]);
  for (const { offset } of route) {
    if (!offset) continue;
    const [cx, cz] = project(offset.lat, offset.lon);
    for (const p of line) {
      const d = Math.hypot(p[0] - cx, p[1] - cz);
      if (d >= offset.radius) continue;
      const weight = (1 + Math.cos(Math.PI * d / offset.radius)) / 2;
      p[0] += weight * offset.east;
      p[1] += weight * offset.south;
    }
  }
  return { line, nodes: clean, snapped, legs };
}
