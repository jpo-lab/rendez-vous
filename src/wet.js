// Damp streets at dawn, in two halves. DAMP is a piece of shader that says how wet each spot of a street is (used in src/wear.js). WetPass works out
// what those spots mirror: it follows the mirrored line of sight through the finished picture until it meets a wall, a car or the sky.
// A street tells the pass how wet it is through the picture's alpha: 1 = dry, 2 = standing water. Everything else writes 1 or less.
import * as THREE from "three";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { project } from "./data.js";

// Trial: only the Avenue de l'Opéra. The two ends of its middle line.
const [ax, az] = project(48.8636, 2.3354), [bx, bz] = project(48.87085, 2.33195), L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
export const nearWet = (x, z) => { const s = (x - ax) * ux + (z - az) * uz, t = (z - az) * ux - (x - ax) * uz; return s > -300 && s < L + 300 && Math.abs(t) < 300; };
export const WET = { wWet: { value: 0 }, wLine: { value: new THREE.Vector4(ax, az, ux, uz) }, wLen: { value: L } }; // wWet: 1 while the pass is at work, 0 on Low

// Sets wHere: how far this spot lies in the streets that are damp, 0 to 1.
export const PLACE = `
	{ vec2 wa = P - wLine.xy; float ws = dot(wa, wLine.zw), wt = abs(dot(wa, vec2(- wLine.w, wLine.z))); wHere = wWet * smoothstep(24.0, 17.0, wt) * smoothstep(- 12.0, 12.0, ws) * smoothstep(12.0, - 12.0, ws - wLen); }`;
// Sets wWater: 0 dry, about 0.4 a film that darkens and blurs, 1 standing water. Needs P, md (src/wear.js). `low` = extra depth of this spot, e.g. a wheel rut.
export const DAMP = (low = "0.0") => `
	if (wHere > 0.0) {
			float k = (texture2D(wKerb, (P - wBox.xy) * wBox.zw).r - 0.5) * 12.0, a = texture2D(wMask, P / 71.0 + 0.13).b, b = texture2D(wMask, wRot * P / 23.0 + 0.61).b;
			float v = 0.46 * a + 0.32 * b + 0.22 * md.b + ${low} + 0.2 * smoothstep(1.6, 0.1, abs(k)) ; // water runs to the kerb and stays in hollows
			wWater = wHere * (0.14 + 0.3 * smoothstep(0.45, 0.6, v) + 0.56 * smoothstep(0.65, 0.7, v)) * (k < 0.0 ? 0.6 : 1.0); // the night's dew everywhere, damp in places, a few puddles
	}`;

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const Trace = {
  uniforms: { t: { value: null }, tDepth: { value: null }, near: { value: 0.15 }, far: { value: 6000 }, tanHalf: { value: 0.5 }, aspect: { value: 1 }, up: { value: new THREE.Vector3(0, 1, 0) }, res: { value: new THREE.Vector2(1, 1) } }, vertexShader: VERT,
  fragmentShader: `
    uniform sampler2D t, tDepth; uniform float near, far, tanHalf, aspect; uniform vec3 up; uniform vec2 res; varying vec2 vUv;
    float viewZ(vec2 uv) { float d = texture2D(tDepth, uv).x; return (near * far) / ((far - near) * d - far); }
    vec3 viewPos(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2.0 - 1.0) * vec2(tanHalf * aspect, tanHalf) * - z, z); }
    vec2 toUv(vec3 p) { return (p.xy / (- p.z * vec2(tanHalf * aspect, tanHalf))) * 0.5 + 0.5; }
    void main() { // rgb: what is mirrored, alpha: how strongly water mirrors at this angle
      float w = texture2D(t, vUv).a - 1.0; if (! (w > 0.004)) { gl_FragColor = vec4(0.0); return; }
      vec3 P = viewPos(vUv); float dist = - P.z; vec2 px = 1.0 / res;
      vec3 r = viewPos(vUv + vec2(px.x, 0.0)) - P, l = P - viewPos(vUv - vec2(px.x, 0.0)), u = viewPos(vUv + vec2(0.0, px.y)) - P, b = P - viewPos(vUv - vec2(0.0, px.y));
      vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b)); if (dot(N, up) < 0.97) N = up; // the street's own slope, unless an edge is in the way
      vec3 V = normalize(P); float F = 0.02 + 0.98 * pow(1.0 - clamp(dot(- V, N), 0.0, 1.0), 5.0);
      float n1 = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), n2 = fract(n1 * 7.0 + dot(gl_FragCoord.xy, vec2(0.7548777, 0.5698403)));
      float rough = mix(0.1, 0.006, smoothstep(0.1, 0.95, w)), an = n1 * 6.2832, ra = rough * sqrt(n2); // a thin film follows the stones beneath it and blurs, a puddle lies flat
      vec3 X = normalize(cross(N, V)), Y = cross(X, N); vec3 R = reflect(V, normalize(N + (X * cos(an) + Y * sin(an)) * ra)); float ny = dot(R, N); if (ny < 0.004) R = normalize(R + N * (0.004 - ny));
      vec2 uv = vec2(-1.0); float at = 0.0, last = 0.0, step1 = 0.12 + dist * 0.012; bool hit = false;
      for (int i = 0; i < 20; i++) {
        at = step1 * (pow(1.36, float(i) + n2) - 0.6); vec3 S = P + R * at; if (- S.z < near) break; vec2 q = toUv(S); if (q.x < 0.0 || q.x > 1.0 || q.y > 1.0 || q.y < 0.0) break;
        float diff = viewZ(q) - S.z; if (diff > 0.0 && diff < 0.35 + (at - last) * 1.6) { hit = true; break; } last = at;
      }
      if (hit) { float lo = last, hi = at; for (int i = 0; i < 5; i++) { float m = (lo + hi) * 0.5; vec3 S = P + R * m; if (viewZ(toUv(S)) > S.z) hi = m; else lo = m; } uv = toUv(P + R * hi); }
      else if (R.z < - 0.02) uv = toUv(R); // nothing in the way: the sky, or whatever stands far off in that direction
      vec2 e = min(uv, 1.0 - uv); float seen = smoothstep(0.0, 0.05, e.x) * smoothstep(0.0, 0.08, e.y);
      vec3 rest = mix(vec3(0.17, 0.155, 0.13), vec3(0.42, 0.46, 0.52), smoothstep(0.45, 0.85, dot(R, up))); // outside the picture: fronts below, sky above
      vec3 c = seen > 0.0 ? mix(rest, min(texture2D(t, uv).rgb, vec3(5.0)), seen) : rest;
      gl_FragColor = vec4(c, max(F * smoothstep(190.0, 90.0, dist), 0.001));
    }`,
};
const Smooth = { // over the pixels among which the noise is spread, and further up and down than across: that is how a wet street smears its lights
  uniforms: { t: { value: null } }, vertexShader: VERT,
  fragmentShader: `
    uniform sampler2D t; varying vec2 vUv;
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy), n = textureSize(t, 0) - 1; vec4 c = texelFetch(t, p, 0); if (c.a <= 0.0) { gl_FragColor = vec4(0.0); return; }
      vec3 sum = vec3(0.0); float ws = 0.0;
      for (int j = -4; j < 4; j++) for (int i = -2; i < 2; i++) { vec4 s = texelFetch(t, clamp(p + ivec2(i, j), ivec2(0), n), 0); float w = step(1e-4, s.a) / (1.0 + max(s.r, max(s.g, s.b))); sum += s.rgb * w; ws += w; }
      gl_FragColor = vec4(sum / max(ws, 1e-4), c.a);
    }`,
};

export class WetPass extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.trace = new THREE.ShaderMaterial(Trace); this.smooth = new THREE.ShaderMaterial(Smooth);
    const rt = (f) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, minFilter: f, magFilter: f, depthBuffer: false });
    this.a = rt(THREE.NearestFilter); this.b = rt(THREE.LinearFilter); this.texture = this.b.texture; this.quad = new FullScreenQuad(null); this.uniforms = this.trace.uniforms;
  }
  setSize(w, h) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); this.a.setSize(w, h); this.b.setSize(w, h); this.uniforms.res.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.t.value = readBuffer.texture; this.uniforms.tDepth.value = readBuffer.depthTexture;
    renderer.setRenderTarget(this.a); this.quad.material = this.trace; this.quad.render(renderer);
    this.smooth.uniforms.t.value = this.a.texture; renderer.setRenderTarget(this.b); this.quad.material = this.smooth; this.quad.render(renderer);
  }
}
