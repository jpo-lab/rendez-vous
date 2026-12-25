// Fountain water: a still surface with small ripples that mirrors its surroundings, and jets.
// The game's sky reflection knows nothing of the buildings and trees around a pool, so the shader works them out:
// in the Louvre court the palace and the pyramid, elsewhere a dark line of trees.
import * as THREE from "three";

export const waterClock = { value: 0 }; // seconds, set by src/main.js
const NOISE = `float wH(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float wN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wH(i), wH(i + vec2(1, 0)), f.x), mix(wH(i + vec2(0, 1)), wH(i + 1.0), f.x), f.y); }`;

export function poolMaterial(court = null) { // court: { o: [x, z], u: [ux, uz], y } axes of the Louvre courtyard
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: new THREE.Color(1.25, 1.25, 1.25), roughness: 0.05, metalness: 0, envMapIntensity: 1, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  const hook = (sh) => {
    sh.uniforms.wT = waterClock; if (court) { sh.uniforms.wO = { value: new THREE.Vector3(court.o[0], court.y, court.o[1]) }; sh.uniforms.wU = { value: new THREE.Vector2(...court.u) }; }
    sh.vertexShader = "varying vec3 vWp;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvWp = (modelMatrix * vec4(position, 1.0)).xyz;");
    sh.fragmentShader = `uniform float wT; varying vec3 vWp; ${court ? "uniform vec3 wO; uniform vec2 wU;" : ""}\n${NOISE}
      float wS(vec2 p) { return wN(p * 0.55 + vec2(wT * 0.25, wT * 0.15)) + 0.4 * wN(p * 1.4 - vec2(wT * 0.4, -wT * 0.3)) + 0.12 * wN(p * 3.6 + wT * 0.7); }
      vec3 wAround(vec3 sky, vec3 p, vec3 r) {
        ${court ? `vec2 a = p.xz - wO.xz, q = vec2(dot(a, wU), dot(a, vec2(-wU.y, wU.x))), d = vec2(dot(r.xz, wU), dot(r.xz, vec2(-wU.y, wU.x))); float y0 = p.y - wO.y; sky *= 0.4; float low = r.y / max(length(r.xz), 1e-3); vec3 c = mix(vec3(0.03, 0.035, 0.03), sky, smoothstep(0.03, 0.06, low + 0.03 * wN(vec2(atan(r.z, r.x) * 30.0, 2.0)))); // distant trees
        float tv = d.y < 0.0 ? (-63.5 - q.y) / d.y : (65.5 - q.y) / max(d.y, 1e-4), tu = d.x > 0.0 ? (126.0 - q.x) / d.x : 1e5, t = min(tv, tu); vec2 h = q + d * t; float y = y0 + r.y * t;
        if (h.x > -88.0) { float s = tv < tu ? h.x : h.y, bay = fract(s / 5.8), mid = abs(bay - 0.5) * 5.8, far = 1.0; // arches, windows, cornices, roof
          bool big = tv < tu && abs(h.x) < 11.5, corner = tv < tu && abs(abs(h.x) - 77.0) < 9.0 && abs(h.x) > 60.0; float top = big ? 46.0 - 0.05 * h.x * h.x : corner ? 39.0 : 29.0, eave = big ? 34.0 : 24.5;
          if (y < top) { vec3 stone = vec3(0.2, 0.165, 0.115) * (0.8 + 0.4 * wN(vec2(s, y))); if (y > eave) stone = vec3(0.05, 0.06, 0.08);
            else { if (y < 8.5 && y > 1.5 && mid < 1.7 * sqrt(max(0.0, 1.0 - pow(max(0.0, y - 6.7) / 1.8, 2.0)))) stone *= 0.25; if (y > 12.2 && y < 16.4 && mid < 0.95) stone *= 0.3; if (y > 19.9 && y < 22.0 && mid < 0.7) stone *= 0.35; if (abs(y - 11.9) < 0.35 || abs(y - 23.6) < 0.4) stone *= 1.35; }
            c = stone; } }
        float lo = 0.0, hi = 1e4, H = 21.6, B = 17.7; // the pyramid
        vec3 P = vec3(q.x, y0, q.y), D = vec3(d.x, r.y, d.y), hitN = vec3(0.0); for (int i = 0; i < 4; i++) { vec3 n = i == 0 ? vec3(H, B, 0) : i == 1 ? vec3(-H, B, 0) : i == 2 ? vec3(0, B, H) : vec3(0, B, -H); float e = H * B - dot(n, P), f = dot(n, D); if (abs(f) < 1e-4) { if (e < 0.0) lo = 1e5; continue; } float k = e / f; if (f < 0.0) { if (k > lo) { lo = k; hitN = n; } } else hi = min(hi, k); }
        if (lo < hi && lo > 0.0 && P.y + D.y * lo > 0.0) { vec3 g = P + D * lo; float al = abs(hitN.x) > 0.0 ? g.z : g.x, up = g.y / H * 9.0, w = al / 1.967; vec2 l = abs(fract(vec2(w + up, w - up)) - 0.5); float bar = smoothstep(0.43, 0.47, max(l.x, l.y)); c = mix(mix(c, sky, 0.45) * 0.9 + vec3(0.012, 0.016, 0.018), vec3(0.018), bar * 0.8); }
        return c;` : `float e = r.y / max(length(r.xz), 1e-3), a = atan(r.z, r.x), line = 0.2 + 0.16 * wN(vec2(a * 9.0, 1.0)) + 0.06 * wN(vec2(a * 40.0, 4.0)); // trees all round
        return mix(vec3(0.028, 0.034, 0.02) * (0.6 + 0.8 * wN(vec2(a * 30.0, e * 20.0))), sky * 0.5, smoothstep(line - 0.03, line + 0.03, e));`}
      }\n` + sh.fragmentShader
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { float far = 1.0 / (1.0 + length(vViewPosition) * 0.06), e = 0.2; vec2 p = vWp.xz; float h = wS(p); vec3 w = normalize(vec3((h - wS(p + vec2(e, 0.0))) * 0.05 * far, e, (h - wS(p + vec2(0.0, e))) * 0.05 * far)); normal = normalize((viewMatrix * vec4(w, 0.0)).xyz); }`)
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        #if defined(USE_ENVMAP) && defined(RE_IndirectSpecular)
        { vec3 wr = inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix); wr.y = abs(wr.y); radiance = wAround(radiance, vWp, normalize(wr)); }
        #endif`);
  };
  const id = court ? "poolCourt" : "pool"; m.userData = { hook, hookKey: id }; m.onBeforeCompile = hook; m.customProgramCacheKey = () => id; return m;
}
export function jetMaterial() { // soft streaks of falling water. uv.x: across, uv.y: up; the red of the vertex colour is a seed
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0xffffff, roughness: 0.6, metalness: 0, envMapIntensity: 1.1, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const hook = (sh) => { sh.uniforms.wT = waterClock;
    sh.vertexShader = "varying vec2 vJ; varying float vSeed;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvJ = uv; vSeed = color.r;");
    sh.fragmentShader = `uniform float wT; varying vec2 vJ; varying float vSeed;\n${NOISE}\n` + sh.fragmentShader.replace("#include <color_fragment>", `diffuseColor.rgb = vec3(0.86, 0.92, 0.97);
      float jx = abs(vJ.x - 0.5) * 2.0, s = vSeed * 97.0, run = wN(vec2(vJ.x * 5.0 + s, vJ.y * 9.0 - wT * 5.0 + s)), fine = wN(vec2(vJ.x * 14.0 + s, vJ.y * 26.0 + wT * 7.0));
      float a = (0.35 + 0.65 * run) * (0.5 + 0.5 * fine) * (1.0 - smoothstep(0.45, 1.0, jx)) * (1.0 - smoothstep(0.72 + 0.22 * wN(vec2(wT * 2.0 + s, s)), 1.0, vJ.y)); diffuseColor.a = clamp(a * 0.5, 0.0, 0.5);`)
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(0.05, 0.06, 0.07);"); };
  m.userData = { hook, hookKey: "jet" }; m.onBeforeCompile = hook; m.customProgramCacheKey = () => "jet"; return m;
}
// One jet: a slim cross of water from y0 up to y1 around (x, z), wider where it falls back. g: a chunk's Geo.
export function jet(g, x, z, y0, y1, w0, w1, seed = 0.5) {
  const c = [seed % 1, 1, 1]; for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI + seed * 3, cx = Math.cos(a), cz = Math.sin(a); g.quad([x - cx * w0, y0, z - cz * w0], [x + cx * w0, y0, z + cz * w0], [x + cx * w1, y1, z + cz * w1], [x - cx * w1, y1, z - cz * w1], [-cz, 0, cx], [0, 1, 0, 1], c); }
}
