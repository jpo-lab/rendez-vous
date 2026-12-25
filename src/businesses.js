// Real businesses: a painted shopfront with the shop's own look, awnings and terrace, laid over the generic ground
// floor of its building. Each front is placed on the street face of the building at (lat, lon) that looks towards
// `facing` (compass letter), starting from the end of that face nearest the point (the corner, for a corner shop).
import * as THREE from "three";
import { project, terrain, unflat } from "./data.js";
import { clothMesh, flagMaterial } from "./flags.js";
import { paintBreadLogo } from "./bread-roses.js";

export const BUSINESSES = [
  // Named place only: its front is built by hand in src/harrys.js. src/points.js finds it here (address point, OpenStreetMap).
  { name: "Harry's New York Bar", lat: 48.869253, lon: 2.332102, kind: "built" },
  // OpenStreetMap nodes 9879858428 (bakery, 7 Rue de Fleurus) and 13168144765 (café, 62 Rue Madame).
  // Look repainted from a street-level reference photo of July 2024: greige woodwork, oak doors, greige awnings
  // lettered "bread&roses", gold lettering on the glass, white café chairs. [Unverified] length of the Rue Madame front.
  {
    name: "bread&roses", sign: "bread & roses", logo: "breadRoses", lat: 48.84698, lon: 2.33143,
    kind: "own", // the whole house, shop, terrace and truck: src/bread-roses.js
  },
  // École alsacienne. Repainted from Panoramax reference photos (immergis, July and November 2024).
  // 109 Rue Notre-Dame-des-Champs: the single-storey stone entrance pavilion with slate roof (OSM: Bâtiment 2, collège, behind it).
  { name: "École alsacienne, 109 Rue Notre-Dame-des-Champs", kind: "facade", paint: "pavilion", lat: 48.8410675, lon: 2.333694, facing: "S", railing: 4.1, railingFrom: -7 },
  // 128 Rue d'Assas: the modern pale-stone building with the glazed entrance slot. [Inference] taken as no. 128:
  // the OSM address point sits on the line between it and its southern neighbour.
  { name: "École alsacienne, 128 Rue d'Assas", kind: "facade", paint: "modern", lat: 48.841557, lon: 2.335451, facing: 50 },
  // East of the pavilion (Street View pictures from the author, 2026-11-24): a black slatted fence and gate across the courtyard,
  // then the large modern school building of pale stone with brown bands, a rounded zinc roof and a passage through its ground floor.
  { name: "École alsacienne, courtyard fence", kind: "fence", from: [48.841033, 2.333754], to: [48.840978, 2.333940], height: 2.6, gate: [9.5, 14.2] },
  { name: "École alsacienne, building on the courtyard", kind: "facade", paint: "annex", lat: 48.841036, lon: 2.333916, facing: 225 },
  { name: "École alsacienne, building on the street", kind: "facade", paint: "annex", passage: true, lat: 48.840965, lon: 2.334056, facing: 200 },
  // 19 Saint Roch, restaurant at 19 Rue Saint-Roch (1st), and Stand Tora, sake bar at 6 Rue de la Sourdière (1st). Both are modelled by hand, with the
  // room behind the glass: src/saint-roch-19.js and src/stand-tora.js. Here only the name and the place, for the search and for the points.
  { name: "19 Saint Roch", kind: "modelled", lat: 48.865436, lon: 2.332213, fronts: [] },
  { name: "Stand Tora, 6 Rue de la Sourdière", kind: "modelled", lat: 48.865375, lon: 2.331864, fronts: [] },
];

const SHOP = 4.3; // ground-floor height used by world.js
const PX = 100; // texture pixels per metre

function inRing(x, z, r) {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < ((r[j][0] - r[i][0]) * (z - r[i][1])) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
  return c;
}
const tex = (cv) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };

// Logos: none are shipped in this copy, so each shop name is written in plain lettering.
const LOGO_SRC = {}, LOGO = {};
export async function loadLogos() {
  await Promise.all(Object.entries(LOGO_SRC).map(async ([k, src]) => { const im = new Image(); im.src = src; try { await im.decode(); LOGO[k] = im; } catch { console.warn("[rdv] logo not loaded: " + k); } }));
}
// Draws a logo centred on (cx, cy), fitted in maxW x maxH pixels, in its own colours or recoloured with `tint`. False if missing.
function drawLogo(ctx, key, cx, cy, maxW, maxH, tint) {
  const im = LOGO[key]; if (!im) return false;
  const s = Math.min(maxW / im.width, maxH / im.height), w = Math.max(1, Math.round(im.width * s)), h = Math.max(1, Math.round(im.height * s));
  let src = im;
  if (tint) { src = document.createElement("canvas"); src.width = w; src.height = h; const g = src.getContext("2d"); g.drawImage(im, 0, 0, w, h); g.globalCompositeOperation = "source-in"; g.fillStyle = tint; g.fillRect(0, 0, w, h); }
  ctx.drawImage(src, cx - w / 2, cy - h / 2, w, h);
  return true;
}

// Bays from the corner: [kind, width] with kind "pil" (pilaster), "door", "win", "menu" (panel with a lamp).
function layout(w, bays) {
  const out = [["pil", 0.3]], menu = 0.75, bw = (w - 0.6 - (bays - 1) * menu) / bays;
  for (let b = 0; b < bays; b++) {
    if (b > 0) out.push(["menu", menu]);
    if (b === 0) out.push(["door", 1.15], ["win", bw - 1.15]);
    else { const s = (bw - 1.15) / 2; out.push(["win", s], ["door", 1.15], ["win", s]); }
  }
  out.push(["pil", 0.3]);
  return out;
}

// The shopfront picture of height h (metres) and width w; the corner is on the left when `cornerLeft`.
function shopfront(biz, front, w, h, cornerLeft) {
  const W = Math.round(w * PX), H = Math.round(h * PX), c = document.createElement("canvas"), e = document.createElement("canvas");
  c.width = e.width = W; c.height = e.height = H;
  const g = c.getContext("2d"), ge = e.getContext("2d"), m = (v) => v * PX;
  ge.fillStyle = "#000"; ge.fillRect(0, 0, W, H);
  // stone band at the top, then the painted wooden front
  g.fillStyle = "#cfc4ab"; g.fillRect(0, 0, W, H);
  const fT = m(0.25), fB = m(0.95), riser = H - m(0.42), sx = (v) => (cornerLeft ? v : W - v); // x measured from the corner
  g.fillStyle = biz.wood; g.fillRect(0, fT, W, H - fT);
  g.fillStyle = biz.woodDark; g.fillRect(0, fB - m(0.05), W, m(0.05)); g.fillRect(0, fT, W, m(0.04));
  g.strokeStyle = "rgba(255,255,255,0.18)"; g.lineWidth = m(0.015); g.strokeRect(m(0.1), fT + m(0.1), W - m(0.2), fB - fT - m(0.22));
  if (front.sign && !drawLogo(g, biz.logo, W / 2, (fT + fB) / 2 + m(0.12), W - m(0.6), m(0.3))) { g.fillStyle = biz.ink; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 ${m(0.3)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.fillText(biz.sign, W / 2, (fT + fB) / 2 + m(0.12), W - m(0.6)); }
  const top = fB + m(0.05);
  let x = 0;
  for (const [kind, bw] of layout(w, front.bays)) {
    const a = Math.min(sx(m(x)), sx(m(x + bw))), b = Math.max(sx(m(x)), sx(m(x + bw))), wd = b - a; x += bw;
    if (kind === "pil") { g.fillStyle = biz.woodDark; g.fillRect(a + wd * 0.15, top, m(0.02), H - top); g.fillRect(b - wd * 0.15, top, m(0.02), H - top); continue; }
    if (kind === "menu") { // greige panel with the menu and a gooseneck lamp
      g.fillStyle = "#c3b8a4"; g.fillRect(a + m(0.08), top + m(0.5), wd - m(0.16), riser - top - m(0.6));
      g.fillStyle = "rgba(70,64,56,0.55)"; g.textAlign = "center"; g.font = `${m(0.06)}px Georgia, serif`;
      for (let k = 0; k < 9; k++) { const y = top + m(0.75 + k * 0.17), lw = (wd - m(0.4)) * (0.5 + 0.5 * ((k * 37) % 10) / 10); g.fillRect(a + (wd - lw) / 2, y, lw, m(0.025)); }
      g.fillStyle = "#2b2824"; g.fillRect(a + wd / 2 - m(0.015), top + m(0.12), m(0.03), m(0.22)); g.beginPath(); g.ellipse(a + wd / 2, top + m(0.36), m(0.11), m(0.05), 0, 0, Math.PI * 2); g.fill();
      ge.fillStyle = "#f0c27a"; ge.beginPath(); ge.ellipse(a + wd / 2, top + m(0.4), m(0.08), m(0.03), 0, 0, Math.PI * 2); ge.fill();
      const halo = g.createRadialGradient(a + wd / 2, top + m(0.45), 0, a + wd / 2, top + m(0.45), m(0.5)); halo.addColorStop(0, "rgba(255,225,170,0.5)"); halo.addColorStop(1, "rgba(255,225,170,0)");
      g.fillStyle = halo; g.fillRect(a, top, wd, m(0.9));
      continue;
    }
    const isDoor = kind === "door", gx = a + m(isDoor ? 0.12 : 0.07), gw = wd - m(isDoor ? 0.24 : 0.14), gy = top + m(0.07), gb = isDoor ? H - m(0.12) : riser, gh = gb - gy;
    if (isDoor) { g.fillStyle = biz.oak; g.fillRect(a + m(0.03), top, wd - m(0.06), H - top); }
    // the lit room behind the glass
    const room = g.createLinearGradient(0, gy, 0, gb); room.addColorStop(0, "#3f352b"); room.addColorStop(0.3, "#a98a5f"); room.addColorStop(0.62, "#c9a774"); room.addColorStop(1, "#5c4430");
    g.fillStyle = room; g.fillRect(gx, gy, gw, gh);
    const glow = ge.createLinearGradient(0, gy, 0, gb); glow.addColorStop(0, "#2a2016"); glow.addColorStop(0.35, "#9c7742"); glow.addColorStop(0.7, "#a8834c"); glow.addColorStop(1, "#3a2a18");
    ge.fillStyle = glow; ge.fillRect(gx, gy, gw, gh);
    if (!isDoor) {
      g.save(); g.beginPath(); g.rect(gx, gy, gw, gh); g.clip();
      for (let k = 0; k < Math.floor(gw / m(1.1)) + 1; k++) { // pendant lamps
        const lx = gx + m(0.55) + k * m(1.1); g.fillStyle = "#3a332b"; g.fillRect(lx - 1, gy, 2, m(0.35));
        g.fillStyle = "#fff0cc"; g.beginPath(); g.ellipse(lx, gy + m(0.4), m(0.1), m(0.06), 0, 0, Math.PI * 2); g.fill();
        ge.fillStyle = "#ffe2a8"; ge.beginPath(); ge.ellipse(lx, gy + m(0.4), m(0.1), m(0.06), 0, 0, Math.PI * 2); ge.fill();
      }
      g.fillStyle = "rgba(95,62,32,0.85)"; for (const q of [0.22, 0.38]) g.fillRect(gx, gy + gh * q, gw, m(0.04)); // back shelves
      for (let s = gx + m(0.1); s < gx + gw - m(0.15); s += m(0.21)) for (const q of [0.22, 0.38]) { g.fillStyle = ["#a8692e", "#c88b45", "#8c5222", "#d9a764"][Math.floor(s / 7) % 4]; g.beginPath(); g.ellipse(s + m(0.08), gy + gh * q - m(0.05), m(0.08), m(0.05), 0, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = "#6f5135"; g.fillRect(gx, gy + gh * 0.68, gw, gh * 0.32); g.fillStyle = "rgba(255,240,210,0.35)"; g.fillRect(gx, gy + gh * 0.66, gw, m(0.05)); // counter
      g.strokeStyle = "rgba(245,242,235,0.9)"; g.lineWidth = m(0.03); // white café chairs inside
      for (let s = gx + m(0.3); s < gx + gw - m(0.3); s += m(0.9)) { const by = gb - m(0.05); g.beginPath(); g.moveTo(s, by); g.lineTo(s, by - m(0.45)); g.lineTo(s + m(0.35), by - m(0.45)); g.lineTo(s + m(0.35), by); g.moveTo(s, by - m(0.45)); g.lineTo(s + m(0.05), by - m(0.85)); g.stroke(); }
      const refl = g.createLinearGradient(gx, gy, gx + gw, gb); refl.addColorStop(0, "rgba(200,215,230,0.22)"); refl.addColorStop(0.5, "rgba(200,215,230,0.04)"); refl.addColorStop(1, "rgba(200,215,230,0.16)");
      g.fillStyle = refl; g.fillRect(gx, gy, gw, gh); g.restore();
      if (drawLogo(g, biz.logo, gx + gw / 2, gy + gh * 0.5, gw - m(0.4), m(0.21), biz.gold)) drawLogo(ge, biz.logo, gx + gw / 2, gy + gh * 0.5, gw - m(0.4), m(0.21), "#5a4520"); // gold on the glass
      else { g.fillStyle = biz.gold; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `500 ${m(0.21)}px "Helvetica Neue", Helvetica, Arial, sans-serif`;
      g.fillText(biz.name, gx + gw / 2, gy + gh * 0.5, gw - m(0.4)); ge.fillStyle = "#5a4520"; ge.font = g.font; ge.textAlign = "center"; ge.textBaseline = "middle"; ge.fillText(biz.name, gx + gw / 2, gy + gh * 0.5, gw - m(0.4)); }
      g.strokeStyle = biz.woodDark; g.lineWidth = m(0.04); g.strokeRect(gx, gy, gw, gh);
      g.fillStyle = biz.wood; g.fillRect(a, riser, wd, H - riser); g.strokeStyle = biz.woodDark; g.lineWidth = m(0.015); g.strokeRect(a + m(0.08), riser + m(0.08), wd - m(0.16), H - riser - m(0.16));
    } else {
      g.strokeStyle = biz.oak; g.lineWidth = m(0.1); g.strokeRect(gx, gy, gw, gh); g.fillStyle = biz.oak; g.fillRect(gx, gy + gh * 0.62, gw, m(0.08));
      g.fillStyle = "#c9b27a"; g.fillRect(cornerLeft ? b - m(0.3) : a + m(0.26), gy + gh * 0.35, m(0.04), m(0.55)); // brass bar
    }
  }
  return { map: tex(c), emissiveMap: tex(e) };
}

// Painted ground floors for shops with their own architecture. Each draws w x h metres (left as seen from the street,
// y = 0 at the pavement) and returns colour, glow and roughness maps.
const LOOKS = {
  saintRoch(biz, front, w, h) {
    const K = canvases(w, h), { g, ge, X, Y, rect } = K, r = rnd(19);
    const rc = document.createElement("canvas"); rc.width = K.W; rc.height = K.H; const gr = rc.getContext("2d");
    const rough = (x0, y0, x1, y1, v) => { gr.fillStyle = `rgb(${v},${v},${v})`; gr.fillRect(X(x0), Y(y1), X(x1 - x0), X(y1 - y0)); };
    rough(0, 0, w, h, 235);
    const STONE = "#d8cba8", GREEN = "#1f4a3d", PL = 0.38; // plinth height
    // arches: [left, right, spring, rise, sill]
    const DOOR = [0.35, 1.65, 2.75, 0.65, 0.12], BIG = [3.25, 5.9, 2.65, 0.78, 0.2], WIN = [6.75, 7.95, 2.85, 0.6, 0.55];
    const archPath = (ctx, [x0, x1, sp, rise, sill], grow = 0) => {
      const cx = (x0 + x1) / 2, hw = (x1 - x0) / 2 + grow;
      ctx.beginPath(); ctx.moveTo(X(cx - hw), Y(sill)); ctx.lineTo(X(cx - hw), Y(sp)); ctx.ellipse(X(cx), Y(sp), X(hw), X(rise + grow), 0, Math.PI, 2 * Math.PI); ctx.lineTo(X(cx + hw), Y(sill)); ctx.closePath();
    };
    // dressed stone with channelled (rusticated) joints, staggered blocks
    const sg = g.createLinearGradient(0, 0, 0, K.H); sg.addColorStop(0, "#d3c6a3"); sg.addColorStop(0.5, STONE); sg.addColorStop(1, "#cbbe9c"); g.fillStyle = sg; g.fillRect(0, 0, K.W, K.H);
    for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${95 + r() * 40},${88 + r() * 30},${70 + r() * 20},${0.03 + r() * 0.06})`; g.fillRect(X(r() * w), Y(r() * h), X(0.15 + r() * 0.7), X(0.1 + r() * 0.6)); }
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(70,66,60,${0.04 + r() * 0.06})`; g.fillRect(X(r() * w), Y(h - r() * 0.8), X(0.3 + r() * 1.2), X(0.2 + r() * 0.5)); } // soot under the cornice
    for (let y = PL + 0.46, k = 0; y < h - 0.1; y += 0.46, k++) {
      rect(g, 0, y - 0.035, w, y + 0.01, "rgba(80,70,52,0.55)"); rect(g, 0, y - 0.05, w, y - 0.035, "rgba(255,250,235,0.35)");
      for (let x = (k % 2) * 0.6 + 0.3; x < w; x += 1.2) rect(g, x - 0.012, y, x + 0.012, y + 0.46, "rgba(80,70,52,0.4)");
    }
    rect(g, 0, 0, w, PL, "#bfb293"); rect(g, 0, PL - 0.03, w, PL, "rgba(70,62,48,0.5)"); // plinth
    // voussoirs: clear a ring of stone round each arch, then the radial joints and the keystone
    for (const A of [DOOR, BIG, WIN]) {
      const [x0, x1, sp, rise] = A, cx = (x0 + x1) / 2, hw = (x1 - x0) / 2, ring = 0.5;
      g.fillStyle = STONE; g.beginPath(); g.ellipse(X(cx), Y(sp), X(hw + ring), X(rise + ring), 0, Math.PI, 2 * Math.PI); g.closePath(); g.fill();
      g.strokeStyle = "rgba(80,70,52,0.5)"; g.lineWidth = 2;
      g.beginPath(); g.ellipse(X(cx), Y(sp), X(hw + ring), X(rise + ring), 0, Math.PI, 2 * Math.PI); g.stroke();
      const n = Math.max(7, Math.round((hw * 3.3) / 0.45)) | 1;
      for (let k = 1; k < n; k++) { const t = Math.PI + (k / n) * Math.PI, c = Math.cos(t), s = Math.sin(t); g.beginPath(); g.moveTo(X(cx + c * hw), Y(sp - s * rise)); g.lineTo(X(cx + c * (hw + ring)), Y(sp - s * (rise + ring))); g.stroke(); }
      const kw = 0.2 + hw * 0.06; rect(g, cx - kw, sp + rise - 0.05, cx + kw, sp + rise + ring + 0.12, "#ddd1b0"); g.strokeRect(X(cx - kw), Y(sp + rise + ring + 0.12), X(2 * kw), X(ring + 0.17));
      g.fillStyle = "rgba(60,52,40,0.55)"; archPath(g, A, 0.06); g.fill(); // shadowed reveal
    }
    // the building door: grey painted panels under a glazed fanlight
    { const [x0, x1, sp] = DOOR; archPath(g, DOOR); g.fillStyle = "#8d918a"; g.fill();
      g.save(); archPath(g, DOOR); g.clip(); rect(g, x0, sp - 0.05, x1, sp + 1, "#2b3034"); for (let x = x0 + 0.2; x < x1 - 0.1; x += 0.22) rect(g, x, sp, x + 0.03, sp + 1, "#6f746e"); g.restore();
      rect(g, x0, sp - 0.08, x1, sp, "#6f746e"); const mid = (x0 + x1) / 2; rect(g, mid - 0.02, DOOR[4], mid + 0.02, sp - 0.08, "#5b5f5a");
      for (const [a, b] of [[x0 + 0.1, mid - 0.1], [mid + 0.1, x1 - 0.1]]) for (const [y0, y1] of [[0.35, 1.05], [1.25, 2.55]]) { rect(g, a, y0, b, y1, "#7b7f78"); rect(g, a + 0.04, y0 + 0.04, b - 0.04, y1 - 0.04, "#959992"); }
      rect(g, mid + 0.08, 1.15, mid + 0.12, 1.25, "#c9b27a");
      rect(g, x0, 0, x1, DOOR[4], "#b0a487"); }
    // blue enamel house number above the door
    { const cx = (DOOR[0] + DOOR[1]) / 2, y = 3.72; rect(g, cx - 0.17, y, cx + 0.17, y + 0.22, "#2d7a55"); rect(g, cx - 0.155, y + 0.015, cx + 0.155, y + 0.205, "#f2f2ec"); rect(g, cx - 0.14, y + 0.03, cx + 0.14, y + 0.19, "#1c3e78");
      g.fillStyle = "#f4f4f0"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 ${X(0.13)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.fillText("19", X(cx), Y(y + 0.11)); }
    // a lit room seen through glass, clipped to `clip`
    const room = (A, bar) => {
      const [x0, x1, sp, rise, sill] = A, top = sp + rise;
      g.save(); archPath(g, A); g.clip(); ge.save(); archPath(ge, A); ge.clip();
      const wall = g.createLinearGradient(0, Y(top), 0, Y(sill)); wall.addColorStop(0, "#2e261f"); wall.addColorStop(0.22, "#8a6a45"); wall.addColorStop(0.55, "#c79f68"); wall.addColorStop(1, "#6a4b30");
      g.fillStyle = wall; g.fillRect(X(x0), Y(top), X(x1 - x0), X(top - sill));
      const gl = ge.createLinearGradient(0, Y(top), 0, Y(sill)); gl.addColorStop(0, "#1c140c"); gl.addColorStop(0.3, "#7d5c32"); gl.addColorStop(0.6, "#9a7442"); gl.addColorStop(1, "#3a2918");
      ge.fillStyle = gl; ge.fillRect(X(x0), Y(top), X(x1 - x0), X(top - sill));
      rect(g, x0, sp + 0.15, x1, sp + 0.42, "#5a3a22"); // brown frieze along the back wall
      for (let x = x0 + 0.25; x < x1 - 0.2; x += 0.16) rect(g, x, sp + 0.24, x + 0.09, sp + 0.33, "rgba(214,176,108,0.35)");
      rect(g, x0, sp + 0.5, x1, sp + 0.56, "#f4efe2"); rect(ge, x0, sp + 0.5, x1, sp + 0.56, "#d8d0bc"); // strip light on the ceiling
      if (bar) { // shelves of bottles, a lamp and two bar stools
        for (const y of [1.55, 2.0]) { rect(g, x0, y, x1, y + 0.04, "#4a3220"); for (let x = x0 + 0.08; x < x1 - 0.05; x += 0.1) { const c = ["#3c5a3a", "#a8692e", "#d8d2c0", "#6b2a22"][Math.floor(r() * 4)]; rect(g, x, y + 0.04, x + 0.05, y + 0.27 + r() * 0.06, c); } }
        g.fillStyle = "#2a2622"; g.beginPath(); g.ellipse(X(x0 + 0.75), Y(sp - 0.05), X(0.16), X(0.11), 0, Math.PI, 2 * Math.PI); g.fill(); ge.fillStyle = "#e8c084"; ge.beginPath(); ge.ellipse(X(x0 + 0.75), Y(sp - 0.07), X(0.14), X(0.04), 0, 0, Math.PI * 2); ge.fill();
        rect(g, x0, 0.95, x1, 1.08, "#3b2a1d"); rect(g, x0, sill, x1, 0.95, "#2a2420"); // counter
        for (const sx of [x0 + 0.3, x0 + 0.85]) { rect(g, sx - 0.17, 0.78, sx + 0.17, 0.86, "#b87a3e"); for (const lx of [-0.13, 0.11]) rect(g, sx + lx, sill, sx + lx + 0.025, 0.78, "#151515"); rect(g, sx - 0.13, 0.95 - 0.35, sx + 0.13, 0.95 - 0.33, "#151515"); }
      } else {
        // checked floor, the dining room, the dark panel with the name, a menu case against the left pane
        for (let y = sill, k = 0; y < sill + 0.32; y += 0.08, k++) for (let x = x0, j = 0; x < x1; x += 0.08, j++) rect(g, x, y, x + 0.08, y + 0.08, (j + k) % 2 ? "#e6e0d2" : "#1d1b19");
        rect(g, x0 + 0.1, 0.55, x0 + 1.0, 1.15, "#5b3f28"); rect(g, x0 + 0.1, 1.12, x0 + 1.0, 1.2, "#3a281a"); // counter, left
        const cx = (x0 + x1) / 2; rect(g, cx - 0.55, 1.5, cx + 0.55, 2.3, "#1e1c1b"); rect(ge, cx - 0.55, 1.5, cx + 0.55, 2.3, "#000"); // dark panel with the logo in white
        drawLogo(g, "saintRoch", X(cx), Y(1.9), X(0.9), X(0.6), "#f3efe6"); drawLogo(ge, "saintRoch", X(cx), Y(1.9), X(0.9), X(0.6), "#b8b4aa");
        for (const lx of [x0 + 0.5, x1 - 0.6]) { rect(g, lx - 0.01, sp - 0.3, lx + 0.01, sp + 0.5, "#2b2622"); g.fillStyle = "#fff0cc"; g.beginPath(); g.ellipse(X(lx), Y(sp - 0.33), X(0.09), X(0.06), 0, 0, Math.PI * 2); g.fill(); ge.fillStyle = "#ffe2a8"; ge.beginPath(); ge.ellipse(X(lx), Y(sp - 0.33), X(0.09), X(0.06), 0, 0, Math.PI * 2); ge.fill(); }
        rect(g, x1 - 0.85, 1.2, x1 - 0.15, 1.6, "#6d5038"); for (let x = x1 - 0.8; x < x1 - 0.2; x += 0.12) rect(g, x, 1.6, x + 0.06, 1.75, "#d8d2c0"); // shelf, right
      }
      const refl = g.createLinearGradient(X(x0), Y(top), X(x1), Y(sill)); refl.addColorStop(0, "rgba(200,212,225,0.24)"); refl.addColorStop(0.45, "rgba(200,212,225,0.03)"); refl.addColorStop(1, "rgba(200,212,225,0.14)");
      g.fillStyle = refl; g.fillRect(X(x0), Y(top), X(x1 - x0), X(top - sill));
      g.restore(); ge.restore();
      gr.fillStyle = "rgb(30,30,30)"; archPath(gr, A); gr.fill();
    };
    // dark green joinery: outer frame, transom at the springing, mullions
    const frame = (A, mullions) => {
      const [x0, x1, sp, , sill] = A, t = 0.12;
      g.strokeStyle = GREEN; g.lineWidth = X(t); archPath(g, A, -t / 2); g.stroke();
      rect(g, x0, sp - 0.06, x1, sp + 0.06, GREEN); rect(g, x0, sill, x1, sill + 0.14, GREEN);
      for (const x of mullions) rect(g, x - 0.055, sill, x + 0.055, sp, GREEN);
      gr.strokeStyle = "rgb(115,115,115)"; gr.lineWidth = X(t); archPath(gr, A, -t / 2); gr.stroke();
    };
    room(BIG, false); room(WIN, true);
    { const [x0, x1, sp, , sill] = BIG, d0 = x0 + 0.85, d1 = x1 - 0.8;
      frame(BIG, [d0, d1]); rect(g, d0, sill, d1, sill + 0.2, GREEN); rect(g, d0 + 0.03, sp - 0.12, d1 - 0.03, sp - 0.04, GREEN); // door bottom rail and head
      rect(g, d1 - 0.16, 0.95, d1 - 0.12, 1.55, "#b5743f"); // copper pull handle
      rect(g, x0 + 0.06, 1.45, d0 - 0.06, 1.85, "#161616"); rect(g, x0 + 0.1, 1.49, d0 - 0.1, 1.81, "#efe9dc"); // menu case
      for (let k = 0; k < 6; k++) rect(g, x0 + 0.18, 1.75 - k * 0.045, d0 - 0.18 - (k % 3) * 0.08, 1.765 - k * 0.045, "rgba(60,55,50,0.6)");
      rect(ge, x0 + 0.1, 1.49, d0 - 0.1, 1.81, "#3a362e");
      rect(g, x0 + 0.12, 0.55, x0 + 0.3, 0.75, "#f1efe8"); rect(g, x0 + 0.14, 0.57, x0 + 0.28, 0.73, "#3f8f55"); // window stickers
      g.fillStyle = "#f1efe8"; g.beginPath(); g.arc(X(x0 + 0.47), Y(0.65), X(0.1), 0, Math.PI * 2); g.fill(); g.fillStyle = "#c8262e"; g.beginPath(); g.arc(X(x0 + 0.47), Y(0.65), X(0.08), 0, Math.PI * 2); g.fill();
      rect(g, x0 - 0.05, 0, x1 + 0.05, sill, "#262626"); for (let x = x0; x < x1; x += 0.05) rect(g, x, 0.02, x + 0.02, sill - 0.02, "#3a3a3a"); // steel grating step
      rough(x0 - 0.05, 0, x1 + 0.05, sill, 120); }
    frame(WIN, []); rect(g, WIN[0] - 0.08, WIN[4] - 0.08, WIN[1] + 0.08, WIN[4], "#e2d6b4"); // stone sill
    const t = tex(rc); t.colorSpace = THREE.NoColorSpace;
    return { map: tex(K.c), emissiveMap: tex(K.e), roughnessMap: t };
  },
};

function valance(biz, w) { // the hanging strip of an awning, with the name
  const W = Math.round(w * PX), H = Math.round(0.3 * PX), c = document.createElement("canvas"); c.width = W; c.height = H;
  const g = c.getContext("2d"); g.fillStyle = biz.canvas; g.fillRect(0, 0, W, H);
  g.fillStyle = "rgba(0,0,0,0.12)"; g.fillRect(0, H - 3, W, 3);
  if (!drawLogo(g, biz.logo, W * 0.62, H * 0.5, W * 0.7, H * 0.5)) { g.fillStyle = biz.ink; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `400 ${H * 0.55}px "Helvetica Neue", Helvetica, Arial, sans-serif`; g.fillText(biz.name, W * 0.62, H * 0.5); }
  return tex(c);
}

function findBuilding(D, px, pz) { // the building that holds the point, or failing that the nearest one
  let best = null, bd = Infinity;
  for (const b of D.bld) {
    const r = unflat(b.r[0]); if (Math.abs(r[0][0] - px) > 80 || Math.abs(r[0][1] - pz) > 80) continue;
    if (inRing(px, pz, r)) return b;
    for (let i = 0; i < r.length; i++) {
      const a = r[i], q = r[(i + 1) % r.length], dx = q[0] - a[0], dz = q[1] - a[1], L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (pz - a[1]) * dz) / L2)), d = Math.hypot(a[0] + dx * t - px, a[1] + dz * t - pz);
      if (d < bd) { bd = d; best = b; }
    }
  }
  return best;
}
// The longest street face whose outward direction is within 50 degrees of `facing` (compass letter or degrees from north).
function findEdge(ring, flags, facing) {
  const want = typeof facing === "number" ? facing : { N: 0, E: 90, S: 180, W: 270 }[facing];
  let edge = null;
  for (let i = 0; i < ring.length; i++) {
    if (flags[i] !== "s" && flags[i] !== "v") continue;
    const a = ring[i], q = ring[(i + 1) % ring.length], L = Math.hypot(q[0] - a[0], q[1] - a[1]); if (L < 2.5) continue;
    let nx = (q[1] - a[1]) / L, nz = -(q[0] - a[0]) / L; const mx = (a[0] + q[0]) / 2, mz = (a[1] + q[1]) / 2;
    if (inRing(mx + nx * 0.5, mz + nz * 0.5, ring)) { nx = -nx; nz = -nz; }
    const hd = (Math.atan2(nx, -nz) * 180) / Math.PI, off = Math.abs((((hd - want) % 360) + 540) % 360 - 180);
    if (off < 50 && (!edge || L > edge.L)) edge = { a, q, L, nx, nz };
  }
  return edge;
}
// Buildings whose street fronts are wholly repainted: world.js leaves off their generic ledges and balconies.
export function plainBuildings(D) {
  const set = new Set();
  for (const biz of BUSINESSES) if (biz.kind === "facade") { const [px, pz] = project(biz.lat, biz.lon), b = findBuilding(D, px, pz); if (b) set.add(b); }
  return set;
}

// ---------- whole facades ----------
// Painters draw a facade w x h metres, left = left as seen from the street, y = 0 at the pavement.
function canvases(w, h) {
  const W = Math.round(w * PX), H = Math.round(h * PX), c = document.createElement("canvas"), e = document.createElement("canvas");
  c.width = e.width = W; c.height = e.height = H;
  const g = c.getContext("2d"), ge = e.getContext("2d"); ge.fillStyle = "#000"; ge.fillRect(0, 0, W, H);
  const X = (v) => v * PX, Y = (v) => H - v * PX; // metres to pixels; Y from the pavement up
  const rect = (ctx, x0, y0, x1, y1, col) => { ctx.fillStyle = col; ctx.fillRect(X(x0), Y(y1), X(x1 - x0), X(y1 - y0)); };
  return { c, e, g, ge, W, H, X, Y, rect };
}
function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const PAINT = {
  // 109 Rue Notre-Dame-des-Champs: arched oak carriage door, square oak door under a curved hood, stone-and-brick bay, slate roof
  pavilion(w, h) {
    const K = canvases(w, h), { g, X, Y, rect } = K, r = rnd(109), CORN = 5.2;
    rect(g, 0, 0, w, CORN, "#d9ceb6");
    g.strokeStyle = "rgba(120,104,82,0.35)"; g.lineWidth = 2;
    for (let y = 0.5, k = 0; y < CORN; y += 0.42, k++) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(X(w), Y(y)); g.stroke(); for (let x = (k % 2) * 0.45; x < w; x += 0.9) { g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 0.42)); g.stroke(); } }
    rect(g, 0, 0, w, 0.5, "#b9ad95"); // plinth
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(${90 + r() * 40},${80 + r() * 30},${60 + r() * 20},${0.04 + r() * 0.06})`; g.fillRect(X(r() * w), Y(r() * CORN), X(0.2 + r() * 0.6), X(0.1 + r() * 0.5)); } // weathering
    // slate roof with a dormer
    const sl = g.createLinearGradient(0, Y(h), 0, Y(CORN)); sl.addColorStop(0, "#3d4248"); sl.addColorStop(1, "#5a6067"); g.fillStyle = sl; g.fillRect(0, 0, X(w), Y(CORN));
    g.strokeStyle = "rgba(25,28,32,0.5)"; g.lineWidth = 1.5; for (let y = CORN + 0.12; y < h; y += 0.13) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(X(w), Y(y)); g.stroke(); }
    rect(g, 1.2, CORN + 0.35, 2.5, Math.min(h - 0.2, CORN + 1.9), "#d6ccb6"); rect(g, 1.35, CORN + 0.45, 2.35, Math.min(h - 0.35, CORN + 1.75), "#2a3036");
    const dg = g.createLinearGradient(X(1.35), 0, X(2.35), 0); dg.addColorStop(0, "rgba(210,225,235,0.35)"); dg.addColorStop(1, "rgba(210,225,235,0.05)"); g.fillStyle = dg; g.fillRect(X(1.35), Y(Math.min(h - 0.35, CORN + 1.75)), X(1), X(1.3));
    // cornice band
    rect(g, 0, CORN - 0.35, w, CORN, "#e3d9c3"); rect(g, 0, CORN - 0.42, w, CORN - 0.35, "rgba(60,50,40,0.45)");
    const oak = (x0, y0, x1, y1) => { // panelled oak leaves
      rect(g, x0, y0, x1, y1, "#7c4f27");
      const mid = (x0 + x1) / 2; rect(g, mid - 0.025, y0, mid + 0.025, y1, "#4a2e15");
      for (const [a, b] of [[x0, mid], [mid, x1]]) for (let y = y0 + 0.2; y + 0.5 < y1; y += 0.75) { rect(g, a + 0.12, y, b - 0.12, y + 0.6, "#94622f"); rect(g, a + 0.17, y + 0.05, b - 0.17, y + 0.55, "#7a4c24"); }
    };
    // bay 1: arched carriage door
    { const cx = 1.85, hw = 1.25, sp = 2.9, rise = 1.15;
      g.fillStyle = "#e2d8c2"; g.beginPath(); g.moveTo(X(cx - hw - 0.3), Y(0)); g.lineTo(X(cx - hw - 0.3), Y(sp)); g.ellipse(X(cx), Y(sp), X(hw + 0.3), X(rise + 0.3), 0, Math.PI, 2 * Math.PI); g.lineTo(X(cx + hw + 0.3), Y(0)); g.fill();
      g.fillStyle = "#2d2a26"; g.beginPath(); g.moveTo(X(cx - hw), Y(0)); g.lineTo(X(cx - hw), Y(sp)); g.ellipse(X(cx), Y(sp), X(hw), X(rise), 0, Math.PI, 2 * Math.PI); g.lineTo(X(cx + hw), Y(0)); g.fill();
      oak(cx - hw + 0.08, 0, cx + hw - 0.08, sp - 0.1);
      g.save(); g.beginPath(); g.moveTo(X(cx - hw + 0.08), Y(sp - 0.1)); g.ellipse(X(cx), Y(sp - 0.1), X(hw - 0.08), X(rise - 0.02), 0, Math.PI, 2 * Math.PI); g.closePath(); g.clip();
      rect(g, cx - hw, sp - 0.1, cx + hw, sp + rise + 0.2, "#7c4f27"); rect(g, cx - hw + 0.2, sp, cx + hw - 0.2, sp + rise + 0.2, "#30373d");
      for (let x = cx - hw + 0.2; x < cx + hw - 0.15; x += 0.28) rect(g, x, sp, x + 0.06, sp + rise + 0.2, "#7c4f27"); g.restore();
      g.fillStyle = "#e8dfcb"; g.beginPath(); g.arc(X(cx), Y(sp + rise + 0.48), X(0.24), 0, Math.PI * 2); g.fill(); g.strokeStyle = "rgba(90,75,55,0.6)"; g.lineWidth = 3; g.beginPath(); g.arc(X(cx), Y(sp + rise + 0.48), X(0.17), 0, Math.PI * 2); g.stroke();
      rect(g, cx + hw + 0.35, 1.55, cx + hw + 0.55, 1.7, "#f1eee6"); }
    // bay 2: square door under a curved hood
    { const cx = 5.15, hw = 1.05, top = 3.1;
      rect(g, cx - hw - 0.25, 0, cx + hw + 0.25, top + 0.7, "#e2d8c2"); rect(g, cx - hw, 0, cx + hw, top, "#2d2a26"); oak(cx - hw + 0.06, 0, cx + hw - 0.06, top - 0.05);
      rect(g, cx - hw + 0.1, top + 0.08, cx + hw - 0.1, top + 0.5, "#30373d");
      g.fillStyle = "#e9e0cc"; g.beginPath(); g.moveTo(X(cx - hw - 0.4), Y(top + 0.75)); g.quadraticCurveTo(X(cx), Y(top + 1.45), X(cx + hw + 0.4), Y(top + 0.75)); g.lineTo(X(cx + hw + 0.4), Y(top + 0.62)); g.lineTo(X(cx - hw - 0.4), Y(top + 0.62)); g.fill();
      rect(g, cx - hw - 0.4, top + 0.55, cx + hw + 0.4, top + 0.62, "rgba(50,40,30,0.5)"); rect(g, cx + hw + 0.3, 1.2, cx + hw + 0.48, 1.42, "#5a5650"); }
    // bay 3: stone quoins, brick, rubble base, barred window
    { const x0 = 6.6, x1 = w;
      rect(g, x0, 0, x1, CORN - 0.42, "#9a5b42"); g.strokeStyle = "rgba(215,200,180,0.55)"; g.lineWidth = 1.5;
      for (let y = 1.0, k = 0; y < CORN - 0.42; y += 0.075, k++) { g.beginPath(); g.moveTo(X(x0), Y(y)); g.lineTo(X(x1), Y(y)); g.stroke(); }
      rect(g, x0, 0, x1, 1.0, "#8f8572"); for (let i = 0; i < 260; i++) { const v = r() * 30; g.fillStyle = `rgba(${165 + v},${152 + v},${128 + v},0.95)`; g.beginPath(); g.ellipse(X(x0 + r() * (x1 - x0)), Y(r() * 1.0), X(0.08 + r() * 0.12), X(0.05 + r() * 0.08), r(), 0, Math.PI * 2); g.fill(); }
      for (const qx of [x0, x1 - 0.45]) for (let y = 1.0, k = 0; y < CORN - 0.42; y += 0.35, k++) rect(g, qx + (k % 2 && qx > x0 ? 0.15 : 0), y, qx + 0.45 - (k % 2 && qx === x0 ? 0.15 : 0), y + 0.32, "#ddd2bb");
      const wx = (x0 + x1) / 2; rect(g, wx - 0.65, 1.25, wx + 0.65, 3.15, "#e0d6c0"); rect(g, wx - 0.5, 1.4, wx + 0.5, 3.0, "#262c31");
      for (let x = wx - 0.42; x < wx + 0.5; x += 0.14) rect(g, x, 1.4, x + 0.03, 3.0, "#15171a"); }
    return { map: tex(K.c), emissiveMap: tex(K.e), cornice: CORN };
  },

  // 128 Rue d'Assas: pale stone panels, deep-set square windows in a staggered pattern, a tall glazed slot ending in the entrance
  modern(w, h) {
    const K = canvases(w, h), { g, ge, X, Y, rect } = K, r = rnd(128);
    rect(g, 0, 0, w, h, "#ddd5c5");
    g.strokeStyle = "rgba(140,128,110,0.3)"; g.lineWidth = 1.5;
    for (let y = 0.75; y < h; y += 0.75) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(X(w), Y(y)); g.stroke(); }
    for (let x = 1.5; x < w; x += 1.5) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), Y(0)); g.stroke(); }
    for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(${120 + r() * 40},${110 + r() * 30},${95 + r() * 25},${0.03 + r() * 0.04})`; g.fillRect(X(r() * w), Y(r() * h), X(0.3 + r() * 1.2), X(0.2 + r() * 1.5)); }
    const s0 = w * 0.28, s1 = s0 + 2.1, top = h - 3.2, GF = 4.0, FL = 3.05;
    const win = (x0, y0, x1, y1, lit) => { // a window set deep in the wall
      rect(g, x0, y0, x1, y1, "#b3aa99"); rect(g, x0, y1 - 0.28, x1, y1, "#5e574d"); rect(g, x0, y0, x0 + 0.24, y1, "#776e62"); rect(g, x0, y0 - 0.04, x1, y0, "rgba(40,36,30,0.35)");
      rect(g, x0 + 0.2, y0 + 0.05, x1 - 0.06, y1 - 0.2, lit ? "#d8b47c" : "#28313a");
      if (lit) rect(ge, x0 + 0.2, y0 + 0.05, x1 - 0.06, y1 - 0.2, "#7a5a2e");
      else { const rg = g.createLinearGradient(X(x0), Y(y1), X(x1), Y(y0)); rg.addColorStop(0, "rgba(190,205,220,0.28)"); rg.addColorStop(1, "rgba(190,205,220,0.04)"); g.fillStyle = rg; g.fillRect(X(x0 + 0.2), Y(y1 - 0.2), X(x1 - x0 - 0.26), X(y1 - y0 - 0.25)); }
      rect(g, (x0 + x1) / 2 + 0.07, y0 + 0.05, (x0 + x1) / 2 + 0.11, y1 - 0.2, "#3a3f44");
    };
    for (let y = GF + 0.6; y + 1.6 < top; y += FL) { // upper floors: 5 or 6 windows, staggered
      const n = 5 + (r() < 0.4 ? 1 : 0), slots = [];
      for (let k = 0; k < n; k++) { let x; let tries = 0; do { x = 0.4 + r() * (w - 1.6); tries++; } while (tries < 30 && (slots.some((q) => Math.abs(q - x) < 1.6) || (x + 1.2 > s0 - 0.3 && x < s1 + 0.3))); slots.push(x); }
      for (const x of slots) { const tall = r() < 0.25, dy = (r() - 0.5) * 0.6; win(x, y + dy, x + 1.15, y + dy + (tall ? 2.2 : 1.45), r() < 0.08); }
    }
    for (const x of [0.8, w * 0.62, w * 0.8]) win(x, 0.9, x + 1.2, 3.2, false); // ground floor
    // the glazed slot and the entrance
    rect(g, s0 - 0.12, 0, s1 + 0.12, top, "#6e675d");
    const gl = g.createLinearGradient(0, Y(top), 0, Y(0)); gl.addColorStop(0, "#5d6f80"); gl.addColorStop(0.5, "#33414d"); gl.addColorStop(1, "#1d2329"); g.fillStyle = gl; g.fillRect(X(s0), Y(top), X(s1 - s0), X(top));
    for (let x = s0; x <= s1 + 0.01; x += (s1 - s0) / 3) rect(g, x - 0.03, 0, x + 0.03, top, "#14171a");
    for (let y = GF; y < top; y += FL) rect(g, s0, y - 0.05, s1, y + 0.05, "#14171a");
    rect(g, s0, 0, s1, 3.3, "#262b2f"); rect(g, s0 + 0.1, 0, s1 - 0.1, 3.0, "#c9b48c"); rect(K.ge, s0 + 0.1, 0, s1 - 0.1, 3.0, "#5d4a2c"); // lit hall behind the glass doors
    for (const x of [s0 + 0.1, (s0 + s1) / 2 - 0.03, s1 - 0.16]) rect(g, x, 0, x + 0.06, 3.0, "#0e1012"); rect(g, s0, 2.95, s1, 3.3, "#0e1012");
    return { map: tex(K.c), emissiveMap: tex(K.e) };
  },
  // the large school building east of the courtyard: pale stone grid, big dark-framed windows over brown bands, rounded zinc roof
  annex(w, h, biz) {
    const K = canvases(w, h), { g, ge, X, Y, rect } = K, r = rnd(110 + (biz.passage ? 1 : 0)), GF = 4.3, ROOF = 2.8, top = h - ROOF;
    rect(g, 0, 0, w, h, "#dcd3c3");
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(${120 + r() * 40},${110 + r() * 30},${95 + r() * 25},${0.03 + r() * 0.04})`; g.fillRect(X(r() * w), Y(r() * h), X(0.3 + r() * 1.2), X(0.2 + r() * 1.5)); }
    // ground floor: glass hall, and on the street side the passage through to the playground
    const pier = 0.6, gl = biz.passage ? w * 0.42 : w - 2 * pier;
    rect(g, pier, 0, pier + gl, GF - 0.3, "#20262b"); const hall = g.createLinearGradient(0, Y(GF), 0, Y(0)); hall.addColorStop(0, "#9a9b92"); hall.addColorStop(1, "#4c5156");
    g.fillStyle = hall; g.fillRect(X(pier + 0.08), Y(GF - 0.38), X(gl - 0.16), X(GF - 0.38)); rect(ge, pier + 0.08, 0, pier + gl - 0.08, GF - 0.38, "#2e2a22");
    for (let x = pier; x <= pier + gl + 0.01; x += gl / 3) rect(g, x - 0.04, 0, x + 0.04, GF - 0.3, "#111417");
    if (biz.passage) {
      const p0 = pier * 2 + gl, p1 = w - pier; rect(g, p0, 0, p1, GF - 0.1, "#0c0d0e");
      const back = g.createLinearGradient(0, Y(GF), 0, Y(0)); back.addColorStop(0, "#3a3d3c"); back.addColorStop(1, "#8b8d86"); g.fillStyle = back; g.fillRect(X(p0 + 1.0), Y(2.6), X(p1 - p0 - 2.0), X(2.6)); // daylight at the far end
      for (let x = p0 + 1.0; x < p1 - 1.0; x += 0.12) rect(g, x, 0, x + 0.03, 1.6, "#15171a"); rect(g, p0 + 1.0, 1.55, p1 - 1.0, 1.62, "#15171a");
      rect(ge, p0 + 0.4, GF - 0.5, p1 - 0.4, GF - 0.35, "#3a3428"); // ceiling light
    }
    rect(g, 0, GF - 0.1, w, GF + 0.3, "#7d6250"); // brown band over the ground floor
    // upper floors: bays of stone piers and large windows, a brown panel under each window
    const n = Math.max(1, Math.round(w / 3.3)), bw = w / n, FH = 3.0;
    for (let y = GF + 0.3; y + FH <= top + 0.05; y += FH) for (let k = 0; k < n; k++) {
      const x0 = k * bw + pier / 2 + 0.05, x1 = (k + 1) * bw - pier / 2 - 0.05;
      rect(g, x0, y + 0.05, x1, y + 0.55, "#8a6c57");
      rect(g, x0, y + 0.55, x1, y + FH - 0.25, "#25292d"); const lit = r() < 0.07;
      const gg = g.createLinearGradient(X(x0), Y(y + FH), X(x1), Y(y)); gg.addColorStop(0, lit ? "#d6b37a" : "#8e969c"); gg.addColorStop(0.5, lit ? "#caa26a" : "#4d565d"); gg.addColorStop(1, lit ? "#b98f58" : "#6c757b");
      g.fillStyle = gg; g.fillRect(X(x0 + 0.07), Y(y + FH - 0.32), X(x1 - x0 - 0.14), X(FH - 0.94)); if (lit) rect(ge, x0 + 0.07, y + 0.62, x1 - 0.07, y + FH - 0.32, "#6e5228");
      rect(g, x0 + 0.07, y + 0.62, x1 - 0.07, y + 1.2, "rgba(225,225,218,0.18)"); // curtains
      for (const t of [0.36, 0.7]) rect(g, x0, y + 0.55 + (FH - 0.8) * t - 0.03, x1, y + 0.55 + (FH - 0.8) * t + 0.03, "#25292d");
      rect(g, (x0 + x1) / 2 - 0.03, y + 0.55, (x0 + x1) / 2 + 0.03, y + FH - 0.25, "#25292d");
    }
    // rounded zinc roof with dormers
    const zn = g.createLinearGradient(0, Y(h), 0, Y(top)); zn.addColorStop(0, "#9aa1a7"); zn.addColorStop(0.35, "#6d747a"); zn.addColorStop(1, "#596066"); g.fillStyle = zn; g.fillRect(0, 0, X(w), Y(top));
    g.strokeStyle = "rgba(30,34,38,0.35)"; g.lineWidth = 2; for (let x = 0.5; x < w; x += 0.5) { g.beginPath(); g.moveTo(X(x), Y(top)); g.lineTo(X(x), Y(h)); g.stroke(); }
    for (let k = 0; k < n; k += 2) { const cx = (k + 0.5) * bw; rect(g, cx - 0.75, top + 0.3, cx + 0.75, h - 0.15, "#3a3f44"); rect(g, cx - 0.62, top + 0.42, cx + 0.62, h - 0.35, "#7d878e"); rect(g, cx - 0.03, top + 0.42, cx + 0.03, h - 0.35, "#2a2e32"); }
    rect(g, 0, top - 0.12, w, top, "#bdb4a5");
    return { map: tex(K.c), emissiveMap: tex(K.e) };
  },
};

// A black slatted fence (horizontal louvres) on a low stone plinth, with a gate, between two points.
function buildFence(scene, biz, mats) {
  const [ax, az] = project(...biz.from), [bx, bz] = project(...biz.to), L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
  let nx = -uz, nz = ux; if (nz < 0) { nx = -nx; nz = -nz; } // street side: the south
  const cv = document.createElement("canvas"); cv.width = 64; cv.height = 256; const g = cv.getContext("2d");
  g.fillStyle = "#1c1e20"; g.fillRect(0, 0, 64, 256); for (let y = 0; y < 256; y += 8) { g.fillStyle = "#2d3033"; g.fillRect(0, y, 64, 3); g.fillStyle = "#0c0d0e"; g.fillRect(0, y + 6, 64, 2); }
  const t = tex(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping;
  const H = biz.height, mat = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.5 }), plinth = new THREE.MeshStandardMaterial({ color: 0xd2c8b3, roughness: 0.9 }), post = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.5, metalness: 0.6 });
  mats.push(mat, plinth, post);
  const piece = (s0, s1, y0, y1, m, th, repeat) => {
    const s = (s0 + s1) / 2, x = ax + ux * s + nx * 0.12, z = az + uz * s + nz * 0.12, geo = new THREE.BoxGeometry(s1 - s0, y1 - y0, th);
    if (repeat) { const tt = t.clone(); tt.needsUpdate = true; tt.repeat.set((s1 - s0) / 0.6, (y1 - y0) / 0.6); m = m.clone(); m.map = tt; mats.push(m); }
    const o = new THREE.Mesh(geo, m), gy = terrain(x, z); o.position.set(x, gy + (y0 + y1) / 2, z); o.rotation.y = Math.atan2(nx, nz); o.castShadow = o.receiveShadow = true; scene.add(o);
  };
  const [g0, g1] = biz.gate || [L, L];
  piece(0, L, -0.3, 0.35, plinth, 0.3);
  piece(0, g0, 0.35, H, mat, 0.08, true); piece(g0, g1, 0.05, H + 0.15, mat, 0.1, true); if (g1 < L) piece(g1, L, 0.35, H, mat, 0.08, true);
  for (const s of [0, g0, g1, L]) piece(s - 0.06, s + 0.06, 0, H + 0.2, post, 0.14);
  console.log(`[rdv] ${biz.name}: ${L.toFixed(1)} m`);
}

function buildFacade(scene, biz, ring, flags, base, H, mats) {
  const edge = findEdge(ring, flags, biz.facing);
  if (!edge) { console.warn(`[rdv] ${biz.name}: no ${biz.facing} front`); return; }
  const { a, q, L, nx, nz } = edge, mx = (a[0] + q[0]) / 2, mz = (a[1] + q[1]) / 2, theta = Math.atan2(nx, nz), Xx = Math.cos(theta), Xz = -Math.sin(theta);
  const foot = Math.min(terrain(a[0], a[1]), terrain(q[0], q[1])) - 0.3, h = base + H - foot, w = L + 0.02;
  const P = PAINT[biz.paint](w, h, biz);
  const mat = new THREE.MeshStandardMaterial({ map: P.map, emissiveMap: P.emissiveMap, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.0, roughness: 0.75, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.position.set(mx + nx * 0.05, foot + h / 2, mz + nz * 0.05); mesh.rotation.y = theta; mesh.receiveShadow = true; scene.add(mesh); mats.push(mat);
  // a point u metres from the left end (as seen from the street), o metres out from the wall, y metres above `foot`
  const at = (u, o, y) => new THREE.Vector3(mx + Xx * (u - w / 2) + nx * o, foot + y, mz + Xz * (u - w / 2) + nz * o);
  const dark = new THREE.MeshStandardMaterial({ color: 0x1b1d1f, roughness: 0.55, metalness: 0.6 }), stone = new THREE.MeshStandardMaterial({ color: 0xe0d6c1, roughness: 0.85 });
  mats.push(dark, stone);
  const box = (m, sx, sy, sz, p, rotZ = 0, rotX = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.copy(p); o.rotation.set(rotX, theta, rotZ, "YXZ"); o.castShadow = true; o.receiveShadow = true; scene.add(o); return o; };
  if (P.cornice) box(stone, w, 0.3, 0.35, at(w / 2, 0.17, P.cornice - 0.2 + 0.3)); // stone cornice along the pavilion
  if (biz.paint === "pavilion") { // EU, Ukraine and France on poles fanning out from the top of the hood over the second door
    const Lx = new THREE.Vector3(Xx, 0, Xz), N = new THREE.Vector3(nx, 0, nz), UP = new THREE.Vector3(0, 1, 0), root = at(5.15, 0.12, 4.45), cloths = flagMaterial(); mats.push(cloths);
    [[-46, -1], [-10, -1], [34, 1]].forEach(([deg], k) => {
      const a = (deg * Math.PI) / 180, dir = Lx.clone().multiplyScalar(Math.sin(a)).add(UP.clone().multiplyScalar(Math.cos(a))).add(N.clone().multiplyScalar(0.75)).normalize(), len = 2.1;
      const tip = root.clone().addScaledVector(dir, len);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, len, 6), dark); pole.position.copy(root.clone().add(tip).multiplyScalar(0.5));
      pole.quaternion.setFromUnitVectors(UP, dir); pole.castShadow = true; scene.add(pole);
      const h0 = root.clone().addScaledVector(dir, len - 0.85), flag = clothMesh(cloths, h0.toArray(), tip.toArray(), ["eu", "ua", "fr"][k], { lift: 0.4 }); flag.receiveShadow = true; scene.add(flag); // the hoist runs down the pole from its tip
    });
  }
  if (biz.railing) { // black school railing along the kerb: posts, rails and X bracing
    const o = biz.railing, u0 = biz.railingFrom || 0, u1 = w, n = Math.max(1, Math.round((u1 - u0) / 2));
    const seg = (u1 - u0) / n, ylift = (u) => terrain(at(u, o, 0).x, at(u, o, 0).z) - foot;
    for (let i = 0; i <= n; i++) { const u = u0 + i * seg; box(dark, 0.05, 1.0, 0.05, at(u, o, ylift(u) + 0.5)); }
    for (let i = 0; i < n; i++) {
      const u = u0 + (i + 0.5) * seg, yl = ylift(u);
      box(dark, seg, 0.04, 0.04, at(u, o, yl + 0.98)); box(dark, seg, 0.03, 0.03, at(u, o, yl + 0.15));
      const dl = Math.hypot(seg, 0.83), an = Math.atan2(0.83, seg);
      box(dark, dl, 0.025, 0.025, at(u, o, yl + 0.565), an); box(dark, dl, 0.025, 0.025, at(u, o, yl + 0.565), -an);
    }
  }
  console.log(`[rdv] ${biz.name}: facade ${w.toFixed(1)} x ${h.toFixed(1)} m (building ${H} m)`);
}

// Called while D.bld is still loaded. Returns the materials, for the shadow set-up.
export function buildBusinesses(scene, D) {
  const mats = [], white = new THREE.MeshStandardMaterial({ color: 0xf2f0ea, roughness: 0.35, metalness: 0.5 });
  mats.push(white);
  for (const biz of BUSINESSES) {
    if (biz.kind === "own") { paintBreadLogo(LOGO.breadRoses); continue; }
    if (biz.kind === "built") continue;
    if (biz.kind === "fence") { buildFence(scene, biz, mats); continue; }
    const [px, pz] = project(biz.lat, biz.lon), best = findBuilding(D, px, pz);
    if (!best) { console.warn("[rdv] business not placed: " + biz.name); continue; }
    const ring = unflat(best.r[0]), flags = best.f[0];
    let base = Infinity; for (const p of ring) base = Math.min(base, terrain(p[0], p[1]));
    if (biz.kind === "facade") { buildFacade(scene, biz, ring, flags, base, best.h / 10, mats); continue; }
    const top = base + SHOP - 0.27, canvas = biz.canvas && new THREE.MeshStandardMaterial({ color: biz.canvas, roughness: 0.95, side: THREE.DoubleSide });
    if (canvas) mats.push(canvas);
    let placed = 0;
    for (const front of biz.fronts) {
      const edge = findEdge(ring, flags, front.facing);
      if (!edge) { console.warn(`[rdv] ${biz.name}: no ${front.facing} front`); continue; }
      const { a, q, L, nx, nz } = edge, ux = (q[0] - a[0]) / L, uz = (q[1] - a[1]) / L;
      const s = (px - a[0]) * ux + (pz - a[1]) * uz, fromA = s < L / 2, w = Math.min(front.width, L - 0.3);
      const s0 = front.center ? Math.max(0.1, Math.min(L - 0.1 - w, s - w / 2)) : fromA ? 0.1 : L - 0.1 - w, cs = s0 + w / 2, mx = a[0] + ux * cs, mz = a[1] + uz * cs;
      const corner = fromA ? a : q, theta = Math.atan2(nx, nz), Xx = Math.cos(theta), Xz = -Math.sin(theta);
      const cornerLeft = (corner[0] - mx) * Xx + (corner[1] - mz) * Xz < 0;
      const foot = terrain(mx, mz) - 0.05, h = top - foot;
      const { map, emissiveMap, roughnessMap } = biz.look ? LOOKS[biz.look](biz, front, w, h) : shopfront(biz, front, w, h, cornerLeft);
      const mat = new THREE.MeshStandardMaterial({ map, emissiveMap, roughnessMap, emissive: new THREE.Color(1, 1, 1), emissiveIntensity: 1.15, roughness: roughnessMap ? 1 : 0.3, metalness: 0, envMapIntensity: 1.2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      mesh.position.set(mx + nx * 0.06, foot + h / 2, mz + nz * 0.06); mesh.rotation.y = theta; mesh.receiveShadow = true;
      scene.add(mesh); mats.push(mat);
      // awnings, one per bay, sloping out from the top of the fascia
      const yA = top - 0.25, out = 1.35, drop = 0.7, vH = 0.3;
      let x = 0; const lay = layout(w, front.bays), spans = [];
      for (const [kind, bw] of lay) { if (kind === "door" || kind === "win") { if (!spans.length || spans[spans.length - 1].done) spans.push({ x0: x, x1: x + bw }); else spans[spans.length - 1].x1 = x + bw; } else if (spans.length) spans[spans.length - 1].done = true; x += bw; }
      for (const u of front.bollards || []) { // steel bollard, u metres from the left end of the front as seen from the street
        const bx = mx + Xx * (u - w / 2) + nx * 0.35, bz = mz + Xz * (u - w / 2) + nz * 0.35, by = terrain(bx, bz);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.0, 14), white); post.position.set(bx, by + 0.5, bz); post.castShadow = true; scene.add(post);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), white); cap.position.set(bx, by + 1.0, bz); scene.add(cap);
      }
      for (const sp of canvas ? spans : []) {
        const aw = sp.x1 - sp.x0 + 0.2, ac = (fromA ? s0 + (sp.x0 + sp.x1) / 2 : s0 + w - (sp.x0 + sp.x1) / 2), cx = a[0] + ux * ac + nx * 0.08, cz = a[1] + uz * ac + nz * 0.08;
        const P = (t, o, y) => new THREE.Vector3(cx + ux * t + nx * o, y, cz + uz * t + nz * o), hw = aw / 2;
        const slope = new THREE.BufferGeometry().setFromPoints([P(-hw, 0, yA), P(hw, 0, yA), P(hw, out, yA - drop), P(-hw, 0, yA), P(hw, out, yA - drop), P(-hw, out, yA - drop),
          P(-hw, 0, yA), P(-hw, out, yA - drop), P(-hw, 0, yA - drop), P(hw, 0, yA), P(hw, 0, yA - drop), P(hw, out, yA - drop)]);
        slope.computeVertexNormals();
        const sm = new THREE.Mesh(slope, canvas); sm.castShadow = true; sm.receiveShadow = true; scene.add(sm);
        const vm = new THREE.MeshStandardMaterial({ map: valance(biz, aw), roughness: 0.95, side: THREE.DoubleSide }); mats.push(vm);
        const v = new THREE.Mesh(new THREE.PlaneGeometry(aw, vH), vm); const vp = P(0, out, yA - drop - vH / 2);
        v.position.copy(vp); v.rotation.y = theta; v.castShadow = true; scene.add(v);
      }
      // white bistro tables with two chairs each, against the front
      for (let k = 0; k < (front.terrace || 0); k++) {
        const t = fromA ? s0 + 1.6 + k * 2.4 : s0 + w - 1.6 - k * 2.4, tx = a[0] + ux * t + nx * 0.75, tz = a[1] + uz * t + nz * 0.75, ty = terrain(tx, tz);
        const grp = new THREE.Group(); grp.position.set(tx, ty, tz); grp.rotation.y = theta;
        const add = (geo, x, y, z) => { const o = new THREE.Mesh(geo, white); o.position.set(x, y, z); o.castShadow = true; grp.add(o); };
        add(new THREE.CylinderGeometry(0.3, 0.3, 0.03, 20), 0, 0.73, 0); add(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 8), 0, 0.36, 0); add(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 16), 0, 0.01, 0);
        for (const sx of [-0.55, 0.55]) {
          add(new THREE.BoxGeometry(0.4, 0.03, 0.4), sx, 0.45, 0);
          for (const [lx, lz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) add(new THREE.BoxGeometry(0.025, 0.45, 0.025), sx + lx, 0.225, lz);
          add(new THREE.BoxGeometry(0.03, 0.4, 0.38), sx + Math.sign(sx) * 0.19, 0.66, 0);
        }
        scene.add(grp);
      }
      placed++;
    }
    console.log(`[rdv] ${biz.name}: ${placed} front${placed === 1 ? "" : "s"}`);
  }
  return mats;
}
