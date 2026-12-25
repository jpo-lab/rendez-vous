// Smoke from the rear tyres while the handbrake and the accelerator are held together, and the steam that rises from the hot rubber
// and the cold road, which goes on for a few seconds after the keys are let go. Soft puffs in one draw call; the processor moves them.
import * as THREE from "three";
import { SUN } from "./render.js";
import { WHEELS } from "./ride.js";
import { WIND } from "./flags.js";

const N = 260, REAR = WHEELS.filter((w) => w[2]), rnd = (a, b) => a + (b - a) * Math.random();

function puffs() { // four different puffs in one small picture: red = how thick, green = how much of the light from above it takes
  const S = 64, data = new Uint8Array(S * 2 * S * 2 * 4), hash = (x, y, s) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
  const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); return (hash(i, j, s) * (1 - f) + hash(i + 1, j, s) * f) * (1 - g) + (hash(i, j + 1, s) * (1 - f) + hash(i + 1, j + 1, s) * f) * g; };
  const thick = (u, v, s) => { let n = 0, a = 0.5, k = 2.2; for (let o = 0; o < 4; o++) { n += a * noise(u * k + 7, v * k + 3, s + o); a *= 0.5; k *= 2.1; } const r = Math.hypot(u, v); return Math.max(0, Math.min(1, (1 - r) * 3.1 * (n - 0.17) - 0.06)); };
  for (let q = 0; q < 4; q++) for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const u = ((i + 0.5) / S) * 2 - 1, v = ((j + 0.5) / S) * 2 - 1, t = thick(u, v, q * 11), k = (((q >> 1) * S + j) * S * 2 + (q & 1) * S + i) * 4;
    data[k] = t * 255; data[k + 1] = Math.max(0, Math.min(1, 0.55 + (t - thick(u, v + 0.16, q * 11)) * 1.5)) * 255; data[k + 2] = 0; data[k + 3] = 255; }
  const t = new THREE.DataTexture(data, S * 2, S * 2); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

export function createTyreSmoke(scene, heightAt) {
  const g = new THREE.InstancedBufferGeometry(), place = new Float32Array(N * 4), look = new Float32Array(N * 4), foot = new Float32Array(N), list = [];
  g.setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const A = [["place", place, 4], ["look", look, 4], ["foot", foot, 1]].map(([k, v, s]) => { const b = new THREE.InstancedBufferAttribute(v, s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; });
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, // the alpha left over tells the film pass how much of the street still shows
    uniforms: { puff: { value: puffs() }, sun: { value: SUN }, light: { value: 1 }, fade: { value: new THREE.Vector2(1, 5) } },
    vertexShader: `attribute vec4 place, look; attribute float foot; varying vec2 vU; varying vec3 vL; varying float vH; // place: middle, half size; look: how thick, turn, 1 for steam, which puff
      uniform vec3 sun; uniform vec2 fade;
      void main() { vec4 v = viewMatrix * vec4( place.xyz, 1.0 ); float near = smoothstep( fade.x, fade.y, - v.z ), a = look.x * near, c = cos( look.y ), s = sin( look.y );
        vec2 q = vec2( c * position.x - s * position.y, s * position.x + c * position.y ) * place.w * ( a < 0.004 ? 0.0 : 1.0 ); v.xy += q;
        vec3 up = vec3( viewMatrix[ 0 ].y, viewMatrix[ 1 ].y, viewMatrix[ 2 ].y ), across = vec3( viewMatrix[ 0 ].x, viewMatrix[ 1 ].x, viewMatrix[ 2 ].x );
        vH = place.y + across.y * q.x + up.y * q.y - foot;
        vec2 cell = vec2( mod( look.w, 2.0 ), floor( look.w / 2.0 ) ); vU = ( cell + 0.02 + 0.96 * ( position.xy * 0.5 + 0.5 ) ) * 0.5;
        float toSun = max( 0.0, dot( normalize( place.xyz - cameraPosition ), sun ) ); vL = vec3( a, look.z, toSun * toSun * toSun ); gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform sampler2D puff; uniform float light; varying vec2 vU; varying vec3 vL; varying float vH;
      void main() { vec2 t = texture2D( puff, vU ).rg; float a = t.r * vL.x * smoothstep( 0.0, 0.22, vH ); if ( a < 0.003 ) discard;
        vec3 body = mix( vec3( 0.40, 0.43, 0.48 ), vec3( 0.60, 0.63, 0.67 ), t.g ), steam = vec3( 0.72, 0.75, 0.79 ); // bluish: only the dawn sky lights the streets
        vec3 c = mix( body, steam, vL.y ) + vec3( 0.55, 0.38, 0.22 ) * vL.z * ( 1.2 - t.r ) + vec3( 0.05, 0.035, 0.02 ) * smoothstep( 0.4, 2.0, vH );
        gl_FragColor = vec4( c * light * a, a ); }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 5; mesh.visible = false; scene.add(mesh);
  let heat = 0, cloud = 0, due = 0, dueSteam = 0;
  const add = (p) => { if (list.length >= N) list.shift(); const y = heightAt(p.x, p.z); list.push({ t: 0, turn: rnd(0, 6.3), roll: rnd(-0.6, 0.6), id: Math.floor(rnd(0, 4)), foot: y, ...p, y: y + p.y }); };
  return {
    mesh, get count() { return list.length; }, get heat() { return heat; },
    // car: place, heading th, travel ph, speed v, spin (0 to 1: how hard the rear wheels turn on the spot); light: 1 in the open, less in the tunnels; outside: seen from behind the car
    update(dt, car, light = 1, outside = true) {
      mat.uniforms.fade.value.set(outside ? 1 : 0.35, outside ? 5 : 1.5); // seen from behind, the smoke must not fill the picture
      const spin = car.spin || 0, s = Math.sin(car.th), c = Math.cos(car.th), vx = Math.sin(car.ph) * car.v, vz = -Math.cos(car.ph) * car.v;
      heat = spin > 0.3 ? Math.min(1, heat + dt / 1.6) : Math.max(0, heat - dt / 4.5); cloud = spin > 0.3 ? Math.min(1, cloud + dt / 1.4) : Math.max(0, cloud - dt * 1.5);
      const at = (a, r) => [car.x + s * a + c * r, car.z - c * a + s * r];
      if (spin > 0.15) for (due += dt * spin * (46 + 5 * Math.min(12, Math.abs(car.v))); due >= 1; due--) {
        const [a, r] = REAR[Math.random() < 0.5 ? 0 : 1], sg = Math.sign(r), kind = Math.random(), [x, z] = at(a - 0.12 + rnd(-0.1, 0.1), r + rnd(-0.1, 0.1)); // thrown back along the road, some of it up behind the wheel
        const back = kind < 0.68 ? rnd(1.2, 4) : rnd(0.1, 1.2), out = sg * rnd(-0.3, 1.25), rise = kind < 0.68 ? rnd(0.1, 0.55) : rnd(0.5, 1.25);
        add({ x, z, y: rnd(0.08, 0.2), vx: vx * 0.3 - s * back + c * out, vz: vz * 0.3 + c * back + s * out, vy: rise, life: rnd(1.5, 2.9), r0: rnd(0.16, 0.28), grow: rnd(0.75, 1.15), thick: rnd(0.4, 0.6), steam: 0 });
        if (cloud > 0.5 && Math.random() < (outside ? 0.3 : 0.65) * cloud) { const q = Math.random() < 0.5 ? -1 : 1, [X, Z] = at(rnd(-1, 1.7), q * rnd(0.95, 1.25)), f = rnd(1.8, 6), o = q * rnd(-0.25, 0.6); add({ x: X, z: Z, y: rnd(0.1, 0.3), vx: vx * 0.5 + s * f + c * o, vz: vz * 0.5 - c * f + s * o, vy: rnd(0.1, 0.4), life: rnd(1.6, 2.8), r0: 0.3, grow: rnd(0.5, 0.8), thick: rnd(0.16, 0.27) * (outside ? 1 : 2.2), steam: 0.35 }); } // the cloud spreads along the flanks
      }
      if (heat > 0.12) for (dueSteam += dt * heat * 15; dueSteam >= 1; dueSteam--) { const [a, r] = REAR[Math.random() < 0.5 ? 0 : 1], [x, z] = at(a + rnd(-0.35, 0.3), r + rnd(-0.12, 0.18) * Math.sign(r)); add({ x, z, y: rnd(0.15, 0.6), vx: vx * 0.6, vz: vz * 0.6, vy: rnd(0.6, 1.2), life: rnd(1.8, 3.4), r0: rnd(0.08, 0.16), grow: rnd(0.32, 0.5), thick: rnd(0.16, 0.28) * (0.4 + 0.6 * heat), steam: 1 }); }
      if (!list.length) { mesh.visible = false; return; }
      const drag = Math.exp(-1.35 * dt); let n = 0;
      for (let i = list.length - 1; i >= 0; i--) { const p = list[i]; p.t += dt / p.life; if (p.t >= 1) { list.splice(i, 1); continue; }
        const w = Math.min(1, p.t * 2) * (p.steam ? 0.8 : 0.55); p.vx = (p.vx - WIND[0] * w) * drag + WIND[0] * w; p.vz = (p.vz - WIND[1] * w) * drag + WIND[1] * w; p.vy = (p.vy - 0.42) * drag + 0.42; // a light wind takes it along, warmth lifts it
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.turn += p.roll * dt; }
      for (const p of list) { const age = p.t * p.life, size = p.r0 + p.grow * Math.pow(age, 0.75); place.set([p.x, p.y + size * 0.35, p.z, size], n * 4); look.set([p.thick * Math.min(1, age / 0.14) * Math.pow(1 - p.t, 1.35), p.turn, p.steam, p.id], n * 4); foot[n++] = p.foot; }
      mat.uniforms.light.value += (light - mat.uniforms.light.value) * Math.min(1, dt * 4); g.instanceCount = n; mesh.visible = n > 0;
      for (const b of A) { b.clearUpdateRanges(); b.addUpdateRange(0, n * b.itemSize); b.needsUpdate = true; }
    },
    clear() { list.length = 0; heat = cloud = due = dueSteam = 0; mesh.visible = false; },
  };
}
