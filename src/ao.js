// Two cheap passes whose results src/render.js lays over the picture in its last step.
// Ambient occlusion from the depth buffer: darkens creases, corners and the foot of walls, where daylight
// from the sky cannot reach, which is much of what makes a scene look solid. Normals are rebuilt from depth,
// so the city does not have to be drawn a second time. Worked out and smoothed at half size.
import * as THREE from "three";
import { Pass, FullScreenQuad } from "three/addons/postprocessing/Pass.js";

const VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
export const AOShader = {
  uniforms: { tDepth: { value: null }, near: { value: 0.15 }, far: { value: 6000 }, tanHalf: { value: 0.5 }, aspect: { value: 1 }, res: { value: new THREE.Vector2(1, 1) }, radius: { value: 1.1 }, strength: { value: 0.95 }, broad: { value: 0.8 }, up: { value: new THREE.Vector3(0, 1, 0) } },
  vertexShader: VERT,
  fragmentShader: `
    uniform sampler2D tDepth; uniform float near, far, tanHalf, aspect, radius, strength, broad; uniform vec3 up; uniform vec2 res; varying vec2 vUv;
    float viewZ(vec2 uv) { float d = texture2D(tDepth, uv).x; return (near * far) / ((far - near) * d - far); } // negative, in metres
    vec3 viewPos(vec2 uv) { float z = viewZ(uv); return vec3((uv * 2.0 - 1.0) * vec2(tanHalf * aspect, tanHalf) * -z, z); }
    vec2 toUv(vec3 p) { return (p.xy / (-p.z * vec2(tanHalf * aspect, tanHalf))) * 0.5 + 0.5; }
    void main() { // red: light that gets through, green: distance, for the smoothing
      vec3 P = viewPos(vUv); float dist = -P.z;
      if (dist > 160.0) { gl_FragColor = vec4(1.0, dist, 0.0, 1.0); return; }
      vec2 px = 1.0 / res;
      vec3 r = viewPos(vUv + vec2(px.x, 0.0)) - P, l = P - viewPos(vUv - vec2(px.x, 0.0)), u = viewPos(vUv + vec2(0.0, px.y)) - P, b = P - viewPos(vUv - vec2(0.0, px.y));
      vec3 N = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(u.z) < abs(b.z) ? u : b));
      float rnd = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) * 6.2832; // interleaved gradient noise
      vec3 T = normalize(cross(N, abs(N.y) < 0.9 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0))), B = cross(N, T);
      float occ = 0.0, R = radius * (1.0 + dist * 0.012);
      for (int i = 0; i < 12; i++) {
        float fi = float(i), a = rnd + fi * 2.39996, h = 0.2 + 0.8 * (fi + 0.5) / 12.0, s = sqrt(1.0 - h * h), k = fract(fi * 0.618 + rnd);
        vec3 S = P + (T * cos(a) * s + B * sin(a) * s + N * h) * R * (0.12 + 0.88 * k * k); // most samples close by: a firm shadow where things touch
        vec2 su = toUv(S);
        if (su.x < 0.0 || su.y < 0.0 || su.x > 1.0 || su.y > 1.0) continue;
        float sz = viewZ(su), diff = sz - S.z; // > 0: something in front of the sample point
        occ += step(0.02 + dist * 0.002, diff) * smoothstep(0.0, 1.0, R / max(abs(P.z - sz), 0.001));
      }
      float wide = 0.0; // the sky that a whole wall or a car hides from the ground beside it: a broad, soft shade, on level ground only
      if (dot(N, up) > 0.8 && dist < 90.0) for (int i = 0; i < 8; i++) {
        float fi = float(i), a = rnd + 1.3 + fi * 2.39996, h = 0.15 + 0.85 * (fi + 0.5) / 8.0, s = sqrt(1.0 - h * h), k = fract(fi * 0.618 + rnd * 0.7);
        vec3 S = P + (T * cos(a) * s + B * sin(a) * s + N * h) * (0.6 + 3.6 * k);
        vec2 su = toUv(S); if (su.x < 0.0 || su.y < 0.0 || su.x > 1.0 || su.y > 1.0) continue;
        float sz = viewZ(su), diff = sz - S.z; wide += step(0.05 + dist * 0.004, diff) * smoothstep(9.0, 3.0, abs(P.z - sz));
      }
      gl_FragColor = vec4(1.0 - (1.0 - (1.0 - strength * occ / 12.0) * (1.0 - broad * smoothstep(90.0, 60.0, dist) * wide / 8.0)) * smoothstep(160.0, 60.0, dist), dist, 0.0, 1.0);
    }`,
};
const BlurShader = { // depth-aware, over the 4 x 4 pixels in which the noise repeats
  uniforms: { tAO: { value: null } }, vertexShader: VERT,
  fragmentShader: `
    uniform sampler2D tAO; varying vec2 vUv;
    void main() {
      ivec2 p = ivec2(gl_FragCoord.xy), n = textureSize(tAO, 0) - 1; float z = texelFetch(tAO, p, 0).g, sum = 0.0, ws = 0.0;
      for (int j = -2; j < 2; j++) for (int i = -2; i < 2; i++) { vec2 s = texelFetch(tAO, clamp(p + ivec2(i, j), ivec2(0), n), 0).rg; float w = 1.0 / (0.03 + abs(s.g - z) / z); sum += s.r * w; ws += w; }
      gl_FragColor = vec4(sum / ws, z, 0.0, 1.0);
    }`,
};

export class AOPass extends Pass {
  constructor() {
    super(); this.needsSwap = false;
    this.occ = new THREE.ShaderMaterial(AOShader); this.blur = new THREE.ShaderMaterial(BlurShader);
    const rt = () => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, format: THREE.RGFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    this.a = rt(); this.b = rt(); this.texture = this.b.texture;
    this.quad = new FullScreenQuad(null); this.uniforms = this.occ.uniforms;
  }
  setSize(w, h) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); this.a.setSize(w, h); this.b.setSize(w, h); this.uniforms.res.value.set(w, h); }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tDepth.value = readBuffer.depthTexture;
    renderer.setRenderTarget(this.a); this.quad.material = this.occ; this.quad.render(renderer);
    this.blur.uniforms.tAO.value = this.a.texture; renderer.setRenderTarget(this.b); this.quad.material = this.blur; this.quad.render(renderer);
  }
}

// Glow around lamps, lit shop windows and the sun: the bright parts, shrunk step by step from a quarter of the size and added back up.
const Down = {
  uniforms: { t: { value: null }, px: { value: new THREE.Vector2() }, knee: { value: 0 } }, vertexShader: VERT,
  fragmentShader: `
    uniform sampler2D t; uniform vec2 px; uniform float knee; varying vec2 vUv;
    vec3 tap(float x, float y) { vec3 c = texture2D(t, vUv + vec2(x, y) * px).rgb; if (knee <= 0.0) return c;
      if (!(dot(c, vec3(1.0)) < 1e4)) return vec3(0.0); // a pixel that is not a number would spread into a black blob
      float m = max(c.r, max(c.g, c.b)); return c * max(0.0, m - knee) / max(m, 1e-4) / (1.0 + m * 0.12); } // the last factor keeps single bright pixels from flickering
    void main() { gl_FragColor = vec4((tap(-1.0, -1.0) + tap(1.0, -1.0) + tap(-1.0, 1.0) + tap(1.0, 1.0)) * 0.25, 1.0); }`,
};
const Up = {
  uniforms: { t: { value: null }, px: { value: new THREE.Vector2() } }, vertexShader: VERT, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
  fragmentShader: `
    uniform sampler2D t; uniform vec2 px; varying vec2 vUv;
    vec3 tap(float x, float y) { return texture2D(t, vUv + vec2(x, y) * px).rgb; }
    void main() { gl_FragColor = vec4((tap(-1.0, 0.0) + tap(1.0, 0.0) + tap(0.0, 1.0) + tap(0.0, -1.0)) * 0.166 + (tap(-0.7, -0.7) + tap(0.7, -0.7) + tap(-0.7, 0.7) + tap(0.7, 0.7)) * 0.084, 1.0); }`,
};
export class GlowPass extends Pass {
  constructor() {
    super(); this.needsSwap = false; this.strength = 0.16; this.threshold = 1.7;
    this.down = new THREE.ShaderMaterial(Down); this.up = new THREE.ShaderMaterial(Up); this.quad = new FullScreenQuad(null);
    this.rts = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false })); this.texture = this.rts[0].texture;
  }
  setSize(w, h) { this.full = [w, h]; this.rts.forEach((r, i) => r.setSize(Math.max(1, w >> (i + 2)), Math.max(1, h >> (i + 2)))); }
  render(renderer, writeBuffer, readBuffer) {
    const d = this.down.uniforms, u = this.up.uniforms, clear = renderer.autoClear; this.quad.material = this.down;
    this.rts.forEach((r, i) => { const s = i ? this.rts[i - 1] : readBuffer; d.t.value = s.texture; d.px.value.set(1 / s.width, 1 / s.height); d.knee.value = i ? 0 : this.threshold; renderer.setRenderTarget(r); this.quad.render(renderer); });
    this.quad.material = this.up; renderer.autoClear = false;
    for (let i = 2; i >= 0; i--) { const s = this.rts[i + 1]; u.t.value = s.texture; u.px.value.set(1 / s.width, 1 / s.height); renderer.setRenderTarget(this.rts[i]); this.quad.render(renderer); }
    renderer.autoClear = clear;
  }
}
