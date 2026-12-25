// Rubber left on the road: by the rear tyres when the handbrake locks them, by all four in a turn sharp enough to make them squeal.
// One mesh, one draw call; the oldest marks make room for new ones after about 700 metres of tyre.
import * as THREE from "three";
import { WHEELS, SLIDE } from "./ride.js";

const N = 4000, STEP = 0.17, WIDE = 0.185, LONG = 0.13; // stretches kept, metres per stretch, the size of a tyre's footprint

export function createSkids(scene, heightAt) {
  const pos = new Float32Array(N * 12), data = new Float32Array(N * 12), idx = new Uint32Array(N * 6);
  for (let i = 0; i < N; i++) idx.set([0, 1, 2, 2, 1, 3].map((k) => i * 4 + k), i * 6);
  const g = new THREE.BufferGeometry(), P = new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage), M = new THREE.BufferAttribute(data, 3).setUsage(THREE.DynamicDrawUsage);
  g.setAttribute("position", P); g.setAttribute("mark", M); g.setIndex(new THREE.BufferAttribute(idx, 1)); g.setDrawRange(0, 0);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, // darkens what is there, so the mark is lit as the road is
    vertexShader: "attribute vec3 mark; varying vec3 vM; varying vec3 vP; varying float vD; void main() { vM = mark; vP = position; vec4 v = modelViewMatrix * vec4( position, 1.0 ); vD = - v.z; gl_Position = projectionMatrix * v; }",
    fragmentShader: `varying vec3 vM; varying vec3 vP; varying float vD;
      float h( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
      float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1.0, 0.0 ) ), f.x ), mix( h( i + vec2( 0.0, 1.0 ) ), h( i + 1.0 ), f.x ), f.y ); }
      void main() { // vM: across the tyre (-1 to 1), how dark, metres along the mark
        float u = abs( vM.x ), near = smoothstep( 14.0, 4.0, vD );
        float edge = smoothstep( 1.0, 0.86, u ) * ( 0.72 + 0.28 * smoothstep( 0.3, 0.8, u ) ); // the shoulders press hardest
        float ribs = 1.0 - 0.34 * near * smoothstep( 0.32, 0.12, abs( fract( vM.x * 2.5 ) - 0.5 ) ); // the grooves of the tread stay lighter
        float grain = mix( 0.95, 0.6 + 0.75 * n( vP.xz * 85.0 ), near ) * ( 0.7 + 0.6 * n( vec2( vM.z * 2.3, vM.x * 2.0 ) ) ); // only the tops of the stones take rubber
        float a = clamp( vM.y * edge * ribs * grain, 0.0, 1.0 ) * exp( - vD * 0.004 );
        gl_FragColor = vec4( vec3( 1.0 - 0.9 * a ), 1.0 );
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 0; mesh.matrixAutoUpdate = false; scene.add(mesh);

  let next = 0, count = 0; const last = WHEELS.map(() => null);
  const put = (v, p, u, a, s) => { pos[v * 3] = p[0]; pos[v * 3 + 1] = p[1]; pos[v * 3 + 2] = p[2]; data[v * 3] = u; data[v * 3 + 1] = a; data[v * 3 + 2] = s; };
  return {
    get count() { return count; }, mesh,
    // car: place, heading th, direction of travel ph, speed v, slip (radians between the two); locked: handbrake on; grip: 1 on asphalt, less on cobbles; spin: rear wheels turning on the spot
    update(car, locked, grip, spin = 0) {
      const v = Math.abs(car.v), c = Math.cos(car.th), s = Math.sin(car.th), turn = Math.min(1, Math.max(0, (Math.abs(car.slip) - SLIDE) / 0.14)) * Math.min(1, v / 9);
      const from = next;
      WHEELS.forEach(([a, r, rear], k) => {
        const x = car.x + s * a + c * r, z = car.z - c * a + s * r, L = last[k];
        const outer = Math.sign(r) === -Math.sign(car.slip) ? 1 : 0.5; // the weight leans on the wheels outside the turn
        const dark = (rear && spin > 0.3 ? 0.95 * spin : locked && rear && v > 2 ? 0.95 * Math.min(1, v / 6) : turn * outer * (rear ? 0.85 : 0.6)) * grip;
        if (L && Math.hypot(x - L.x, z - L.z) > 2.5) { last[k] = null; return; } // put somewhere else
        if (dark < 0.04 && !(L && L.dark > 0)) { last[k] = null; return; }
        const dx = L ? x - L.x : 0, dz = L ? z - L.z : 0, d = Math.hypot(dx, dz);
        if (L && d < STEP) return;
        const ux = L ? dx / d : Math.sin(car.ph), uz = L ? dz / d : -Math.cos(car.ph); // the way the tyre slides
        const half = (WIDE * Math.abs(ux * s - uz * c) + LONG * Math.abs(ux * c + uz * s)) / 2, side = (sg) => { const X = x - uz * half * sg, Z = z + ux * half * sg; return [X, heightAt(X, Z) + 0.015, Z]; };
        const now = { x, z, dark, run: (L ? L.run : 0) + d, l: side(-1), r: side(1) };
        if (L) { const q = next * 4; put(q, L.l, -1, L.dark, L.run); put(q + 1, L.r, 1, L.dark, L.run); put(q + 2, now.l, -1, dark, now.run); put(q + 3, now.r, 1, dark, now.run); next = (next + 1) % N; count = Math.min(N, count + 1); }
        last[k] = dark > 0.04 ? now : null;
      });
      if (next !== from) { for (const A of [P, M]) { A.clearUpdateRanges(); if (next > from) A.addUpdateRange(from * 12, (next - from) * 12); A.needsUpdate = true; } g.setDrawRange(0, count * 6); }
    },
    clear() { next = count = 0; last.fill(null); g.setDrawRange(0, 0); },
  };
}
