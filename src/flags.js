// Flags that move in the wind. The cloth is a small grid whose corners the graphics card moves, so a flag costs the processor nothing.
// One material and one painted picture for all of them: they join the block of the city they stand in.
// A flag on an upright pole flies with the wind; one on a slanting pole hangs from it and swings along the front of the building.
import * as THREE from "three";
import { waterClock } from "./water.js";

const a = (62 * Math.PI) / 180; export const WIND = [Math.sin(a), -Math.cos(a)]; // where the wind blows to: from the south-west, the usual one in Paris
const CW = 256, CH = 176, COLS = 4, ROWS = 2, IDS = ["fr", "eu", "ua", "qa", "dk", "ie", "blue", "white"], RATIO = { fr: 1.5, eu: 1.5, ua: 1.5, qa: 1.9, dk: 1.32, ie: 1.7 };

function paint(g) {
  IDS.forEach((id, i) => { const x = (i % COLS) * CW, y = Math.floor(i / COLS) * CH, box = (c, u0, v0, u1, v1) => { g.fillStyle = c; g.fillRect(x + u0 * CW, y + v0 * CH, (u1 - u0) * CW + 0.5, (v1 - v0) * CH + 0.5); }, across = (...c) => c.forEach((t, k) => box(t, k / c.length, 0, (k + 1) / c.length, 1));
    if (id === "fr") across("#14285f", "#f1efe9", "#c3142b"); else if (id === "ie") across("#168b52", "#f1efe9", "#e87f35"); else if (id === "blue") box("#15307c", 0, 0, 1, 1); else if (id === "white") box("#efece4", 0, 0, 1, 1);
    else if (id === "ua") { box("#1d5cae", 0, 0, 1, 0.5); box("#f3cf2f", 0, 0.5, 1, 1); }
    else if (id === "dk") { box("#bd1a30", 0, 0, 1, 1); box("#f1efe9", 0, 0.43, 1, 0.57); box("#f1efe9", 0.324, 0, 0.432, 1); }
    else if (id === "qa") { box("#7d1639", 0, 0, 1, 1); g.fillStyle = "#f1efe9"; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { g.lineTo(x + 0.3 * CW, y + (k / 9) * CH); g.lineTo(x + 0.42 * CW, y + ((k + 0.5) / 9) * CH); } g.lineTo(x + 0.3 * CW, y + CH); g.lineTo(x, y + CH); g.fill(); }
    else if (id === "eu") { box("#16348f", 0, 0, 1, 1); g.fillStyle = "#f6cb27"; for (let k = 0; k < 12; k++) { const t = (k / 12) * 2 * Math.PI, cx = x + CW / 2 + Math.cos(t) * CH * 0.33, cy = y + CH / 2 + Math.sin(t) * CH * 0.33, r = CH * 0.062; g.beginPath(); for (let q = 0; q < 10; q++) { const w = (q / 10) * 2 * Math.PI - Math.PI / 2, d = q % 2 ? r * 0.42 : r; g.lineTo(cx + Math.cos(w) * d * (CW / CH / 1.5), cy + Math.sin(w) * d); } g.fill(); } } });
}

const MOVE = `uniform float wT; uniform vec2 wDir;
  // position: the point of the hoist this thread starts from; normal: the hoist, upwards; colour: how far along the flag, its length / 8 m, how freely it flies
  void flagAt( out vec3 p, out vec3 n ) {
    float f = color.r * 1.275, L = color.g * 10.2, lift = color.b * 1.275; vec3 h = normalize( normal ), o = vec3( h.x, 0.0, h.z ); float lean = length( o.xz ); o /= max( lean, 1e-3 );
    vec3 t = vec3( - o.z, 0.0, o.x ), w = vec3( wDir.x, 0.0, wDir.y ); float sd = dot( w, t ) < 0.0 ? - 1.0 : 1.0; w = mix( w, t * sd * 0.95 + o * 0.3, smoothstep( 0.15, 0.3, lean ) ); // on a front the wind runs along the wall
    vec2 q = position.xz; float gust = 0.5 + 0.26 * sin( wT * 0.43 - dot( q, wDir ) * 0.05 ) + 0.16 * sin( wT * 1.07 + q.x * 0.31 + q.y * 0.17 ) + 0.08 * sin( wT * 2.3 + q.x * 0.9 );
    float s = clamp( lift * ( 0.5 + 0.75 * gust ), 0.0, 1.0 ), sag = mix( 1.5, 0.1, s ), veer = 0.22 * sin( wT * 0.7 + q.x * 0.2 ); w.xz += vec2( - w.z, w.x ) * veer; w = normalize( w );
    float bend = sag + 0.35 * ( 1.0 - s ) * ( 1.0 - f ); vec3 d = normalize( w * cos( bend ) - vec3( 0.0, sin( bend ), 0.0 ) );
    n = normalize( cross( d, h ) );
    float k = 7.0, ph = f * k - wT * ( 3.6 + 3.0 * s ) + dot( q, vec2( 1.7, 1.3 ) ) + position.y * 0.7, amp = 0.055 + 0.08 * s, up = dot( position, h );
    float ease = f * ( 2.0 - f ), wave = ease * amp * ( sin( ph ) + 0.42 * sin( ph * 1.9 + 1.3 + up * 0.8 ) ), slope = amp * ( ease * k * ( cos( ph ) + 0.8 * cos( ph * 1.9 + 1.3 + up * 0.8 ) ) + ( 2.0 - 2.0 * f ) * sin( ph ) );
    float fold = 0.06 * ( 1.0 - s ) * ease, fp = up * 7.5 + sin( wT * 0.9 + f * 2.0 ) * 0.6; // hanging cloth falls in folds
    p = position + d * L * f * ( 1.0 - 0.1 * amp * k * ease ) + n * L * ( wave + fold * sin( fp ) );
    n = normalize( n - d * slope - h * fold * L * 7.5 * cos( fp ) );
  }`;
export function flagMaterial() {
  let map = null; if (typeof document !== "undefined") { const c = document.createElement("canvas"); c.width = CW * COLS; c.height = CH * ROWS; paint(c.getContext("2d")); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; }
  const m = new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1 });
  const hook = (sh) => { sh.uniforms.wT = waterClock; sh.uniforms.wDir = { value: new THREE.Vector2(...WIND) };
    sh.vertexShader = sh.vertexShader.replace("void main() {", MOVE + "\nvoid main() { vec3 flagP, flagN; flagAt( flagP, flagN );").replace("#include <color_vertex>", "#include <color_vertex>\nvColor.rgb = vec3( 1.0 );").replace("#include <beginnormal_vertex>", "vec3 objectNormal = flagN;").replace("#include <begin_vertex>", "vec3 transformed = flagP;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.035;"); }; // thin cloth lets some light through
  m.userData = { hook, hookKey: "flag" }; m.onBeforeCompile = hook; m.customProgramCacheKey = () => "flag"; return m;
}
export const FLAG_REACH = 6; // metres the cloth may be from its hoist: the blocks' boxes are made that much larger

export const flags = []; // where they all are, for the test
// One flag. g: anything with v() and tri(); foot, top: the ends of the hoist in the world; id: which one; long: metres along the fly; lift: 0 hangs, 1 flies
export function cloth(g, foot, top, id, { long = 0, lift = 0.5, nx = 12, ny = 5 } = {}) {
  flags.push({ id, foot, top }); const h = [0, 1, 2].map((k) => top[k] - foot[k]), H = Math.hypot(...h), n = h.map((v) => v / H), L = long || H * (RATIO[id] ?? 1.5), i = IDS.indexOf(id), u0 = (i % COLS) / COLS, v1 = 1 - Math.floor(i / COLS) / ROWS, e = 0.012;
  const at = Array.from({ length: ny + 1 }, (_, r) => Array.from({ length: nx + 1 }, (_, c) => { const t = r / ny, f = c / nx; return g.v(foot[0] + h[0] * t, foot[1] + h[1] * t, foot[2] + h[2] * t, ...n, u0 + (e + f * (1 - 2 * e)) / COLS, v1 - (e + (1 - t) * (1 - 2 * e)) / ROWS, f, Math.min(1.27, L / 8), lift); }));
  for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) { const A = at[r][c], B = at[r][c + 1], C = at[r + 1][c + 1], D = at[r + 1][c]; g.tri(A, B, C); g.tri(A, C, D); }
}
// The same, as a mesh of its own (src/businesses.js)
export function clothMesh(mat, foot, top, id, o) {
  const p = [], n = [], uv = [], c = [], ix = []; cloth({ v: (x, y, z, a, b, d, u, w, r, g, l) => { p.push(x, y, z); n.push(a, b, d); uv.push(u, w); c.push(...[r, g, l].map((q) => (q * 200) / 255)); return p.length / 3 - 1; }, tri: (...t) => ix.push(...t) }, foot, top, id, o);
  const G = new THREE.BufferGeometry(); for (const [k, v, s] of [["position", p, 3], ["normal", n, 3], ["uv", uv, 2], ["color", c, 3]]) G.setAttribute(k, new THREE.Float32BufferAttribute(v, s)); G.setIndex(ix); G.computeBoundingSphere(); G.boundingSphere.radius += FLAG_REACH; return new THREE.Mesh(G, mat);
}
