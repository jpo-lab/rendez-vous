// Renderer, dawn sky, sun with cascaded shadows, image-based ambient light and the film-look post-process.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { CSM } from "three/addons/csm/CSM.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { AOPass, GlowPass } from "./ao.js";
import { WetPass, WET, nearWet } from "./wet.js";

// Sun for an August dawn in Paris: just above the horizon in the east-north-east.
const SUN_AZ = (66 * Math.PI) / 180, SUN_EL = (6.5 * Math.PI) / 180;
export const SUN = new THREE.Vector3(Math.sin(SUN_AZ) * Math.cos(SUN_EL), Math.sin(SUN_EL), -Math.cos(SUN_AZ) * Math.cos(SUN_EL));

// Haze brightens and warms towards the sun (the stock fog has one flat colour).
THREE.ShaderChunk.fog_fragment = `
#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	vec3 fogCol = fogColor;
	#if defined( STANDARD ) && NUM_DIR_LIGHTS > 0
		float sunAmt = pow( max( dot( normalize( - vViewPosition ), directionalLights[ 0 ].direction ), 0.0 ), 5.0 );
		fogCol = mix( fogColor, vec3( 1.2, 0.97, 0.72 ), sunAmt * 0.75 );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogCol, fogFactor );
#endif`;
// The stock sky is far brighter around the sun than a camera could hold: roll the highlights off, from `knee` towards `cap`. `pale` takes some of
// its strong blue-green out, which would otherwise colour everything that only the sky lights.
function tameSky(sky, gain, knee, cap, pale, tint, lift = 0) {
  sky.material.customProgramCacheKey = () => [gain, knee, cap, pale, tint, lift].join(); // two skies, two programs: three.js would otherwise reuse the first
  sky.material.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('gl_FragColor = vec4( texColor, 1.0 );', `texColor.rb -= vec2( 0.6, 0.35 ) * max( 0.0, min( texColor.r, texColor.b ) - texColor.g ); texColor = mix( texColor, vec3( dot( texColor, vec3( 0.25, 0.6, 0.15 ) ) ), ${pale.toFixed(3)} ) * vec3( ${tint.map((v) => (v * gain).toFixed(3))} ) + vec3( ${tint.map((v) => (v * lift).toFixed(3))} ); float mx = max( texColor.r, max( texColor.g, texColor.b ) ); if ( mx > ${knee.toFixed(2)} ) texColor *= ( ${knee.toFixed(2)} + ${(cap - knee).toFixed(2)} * ( 1.0 - exp( ( ${knee.toFixed(2)} - mx ) / ${(cap - knee).toFixed(2)} ) ) ) / mx; gl_FragColor = vec4( texColor, 1.0 );`);
  };
}

// What the windows opposite reflect: a ring of roofs and fronts, the ones across from the sun lit at the top.
function skyline() {
  const c = document.createElement("canvas"), W = c.width = 2048, H = c.height = 256, g = c.getContext("2d");
  let s = 5; const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let x = 0; x < W;) {
    const w = 40 + r() * 90, top = H * (0.12 + r() * 0.3), v = 118 + r() * 34; // stone, then its rows of windows
    g.fillStyle = `rgb(${v + 6 | 0},${v | 0},${v - 11 | 0})`; g.fillRect(x, top, w + 1, H);
    const away = Math.cos(((x + w / 2) / W) * Math.PI * 2 + SUNSIDE); // 1 = straight across from the sun
    if (away > 0.1) { g.fillStyle = `rgba(255,214,164,${Math.min(1, away * 1.6)})`; g.fillRect(x, top, w + 1, H * (0.1 + r() * 0.14)); }
    g.fillStyle = "rgba(74,84,98,0.9)"; g.fillRect(x, top - 9, w, 11); // zinc roof
    g.fillStyle = "rgba(40,44,52,0.75)"; for (let y = top + 14; y < H - 40; y += 20) for (let k = x + 5; k < x + w - 6; k += 11) g.fillRect(k, y, 5, 12);
    g.fillStyle = `rgba(${34 + r() * 26 | 0},${32 + r() * 22 | 0},${34 + r() * 20 | 0},0.94)`; g.fillRect(x, H * 0.66, w + 1, H); // dark shopfronts
    x += w;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; return t;
}
const SUNSIDE = Math.PI / 2 + SUN_AZ; // the cylinder's texture starts at +z and runs towards +x

// The last step, in one pass: ambient occlusion and glow are laid over the picture, then exposure, tone curve and a light grade.
const FilmShader = {
  uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, tAO: { value: null }, tGlow: { value: null }, tWet: { value: null }, wetOn: { value: 0 }, glow: { value: 0 }, aoOn: { value: 0 }, near: { value: 0.15 }, far: { value: 6000 }, time: { value: 0 }, exposure: { value: 1 }, speed: { value: 0 }, grain: { value: 1 }, aspect: { value: 1.78 }, fade: { value: 0.006 } },
  vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse, tDepth, tAO, tGlow, tWet; uniform float wetOn, time, exposure, speed, grain, aspect, fade, glow, aoOn, near, far; varying vec2 vUv;
    // Tone curve after Uchimura (Gran Turismo): straight through the shadows and mid-tones, so a shaded street keeps its
    // detail, with a soft shoulder for sunlit stone and sky.
    vec3 curve(vec3 x){
      const float M = 0.2, L = 0.32, C = 1.12, S0 = M + L, S1 = M + L, CP = 1.0 / (1.0 - S1);
      vec3 toe = M * pow(max(x, 0.0) / M, vec3(C)), sh = 1.0 - (1.0 - S1) * exp(-CP * (x - S0));
      vec3 w0 = 1.0 - smoothstep(0.0, M, x), w2 = step(S0, x);
      return toe * w0 + x * (1.0 - w0 - w2) + sh * w2; }
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float occlusion(){ // half-size occlusion brought up to full size without bleeding over edges
      float d = texture2D(tDepth, vUv).x; if (d > 0.99999) return 1.0;
      float z = (near * far) / (far - (far - near) * d), sum = 0.0, ws = 0.0;
      ivec2 n = textureSize(tAO, 0); vec2 p = vUv * vec2(n) - 0.5; ivec2 b = ivec2(floor(p)); vec2 f = p - vec2(b);
      for (int k = 0; k < 4; k++) { ivec2 o = ivec2(k & 1, k >> 1); vec2 s = texelFetch(tAO, clamp(b + o, ivec2(0), n - 1), 0).rg;
        float w = (o.x == 1 ? f.x : 1.0 - f.x) * (o.y == 1 ? f.y : 1.0 - f.y) / (0.02 + abs(s.g - z) / z) + 1e-4; sum += s.r * w; ws += w; }
      return sum / ws; }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot(c * vec2(1.0, 1.0 / aspect) * 1.6, c * vec2(1.0, 1.0 / aspect) * 1.6);
      vec3 col = texture2D(tDiffuse, vUv).rgb;
      float blur = speed * 0.035 * smoothstep(0.08, 0.9, r2); // streaking towards the edges at speed
      if (blur > 0.0005) { for (int i = 1; i <= 5; i++) col += texture2D(tDiffuse, vUv - c * blur * float(i) / 5.0).rgb; col /= 6.0; }
      if (aoOn > 0.0) col *= mix( 1.0, occlusion(), clamp( texture2D( tDiffuse, vUv ).a, 0.0, 1.0 ) ); // smoke takes from the alpha: what it hides must not darken it
      if (wetOn > 0.0) { float w = clamp(texture2D(tDiffuse, vUv).a - 1.0, 0.0, 1.0); if (w > 0.0) { vec4 m = texture2D(tWet, vUv); if (m.a > 0.0) col = mix(col, m.rgb, m.a * min(1.0, w * 1.15) * 0.88); } }
      if (glow > 0.0) col += texture2D(tGlow, vUv).rgb * glow;
      col = curve(col * exposure);
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, 1.04) * mix(vec3(1.0, 1.0, 1.015), vec3(1.02, 1.0, 0.97), smoothstep(0.1, 0.8, l)); // warm lights over neutral shadows
      col = max(col, 0.0) * (1.0 - fade) + fade;
      col *= 1.0 - 0.1 * smoothstep(0.3, 1.3, r2);
      col = pow(col, vec3(1.0 / 2.2));
      col += (hash(gl_FragCoord.xy + fract(time) * 917.0) - 0.5) * 0.012 * grain; // enough to hide banding in the sky
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function createRenderer(container, quality = "high") {
  const R = { quality };
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, quality === "high" ? 1.5 : quality === "medium" ? 1.25 : 1));
  renderer.setSize(innerWidth, innerHeight);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.enabled = quality !== "low";
  renderer.shadowMap.type = THREE.PCFShadowMap;
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.15, 6000);
  camera.rotation.order = "YXZ";
  scene.fog = new THREE.FogExp2(0xd2d3d6, 0.00058);

  // ---- sky ----
  const sky = new Sky(); sky.scale.setScalar(5000);
  const su = sky.material.uniforms;
  su.turbidity.value = 8; su.rayleigh.value = 2.4; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.8; su.sunPosition.value.copy(SUN);
  su.cloudCoverage.value = 0.36; su.cloudDensity.value = 0.32; su.cloudElevation.value = 0.42;
  tameSky(sky, 1.5, 0.55, 1.15, 0.45, [1.0, 0.985, 1.0]);
  sky.material.fog = false; sky.renderOrder = 5; // after everything solid, so that it is only worked out where it shows
  sky.frustumCulled = false;
  scene.add(sky);

  // ---- ambient light and reflections: the same sky, over a ring of roofs and a pale, dusty ground ----
  // Its last number is an even glow added all round: light thrown back and forth between the pale fronts of a street, so that the
  // side facing away from the dawn does not go black. Measured on screen: shaded limestone 105 to 130, asphalt 65 to 85.
  {
    const es = new THREE.Scene(), s2 = new Sky(); s2.scale.setScalar(900);
    for (const k of ["turbidity", "rayleigh", "mieCoefficient", "mieDirectionalG", "cloudCoverage", "cloudDensity", "cloudElevation"]) s2.material.uniforms[k].value = su[k].value;
    s2.material.uniforms.sunPosition.value.copy(SUN); s2.material.uniforms.showSunDisc.value = 0; // the sun itself is the directional light, which casts shadows; keep it out of the reflections
    tameSky(s2, 0.5, 1.2, 2.4, 0.6, [1.08, 0.965, 0.88], 0.31); // a camera balances for the shade it stands in
    es.add(s2);
    const gnd = new THREE.Mesh(new THREE.CircleGeometry(880, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 0.27, 0.225) }));
    gnd.rotation.x = -Math.PI / 2; gnd.position.y = -6; es.add(gnd);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(600, 600, 240, 48, 1, true), new THREE.MeshBasicMaterial({ map: skyline(), color: new THREE.Color(0.96, 0.96, 0.96), side: THREE.BackSide, alphaTest: 0.5 }));
    ring.position.y = 90; es.add(ring);
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(es, 0.01, 1, 2000).texture;
    pm.dispose();
  }

  // ---- sun and shadows ----
  const sunColor = new THREE.Color(1.0, 0.65, 0.4);
  const shadowCam = camera.clone(); shadowCam.fov = 88; shadowCam.far = 6000; shadowCam.updateProjectionMatrix(); // fixed view for the cascades, so that zooming does not make shadows swim
  let csm = null;
  if (renderer.shadowMap.enabled) {
    // the nearest cascade reaches only 32 m, for crisp shadows at bumper height; the wider ones change slowly and are redrawn less often
    csm = new CSM({ camera: shadowCam, parent: scene, cascades: 3, maxFar: quality === "high" ? 900 : 600, mode: "custom", customSplitsCallback: (n, near, far, out) => out.push(32 / far, 165 / far, 1), shadowMapSize: 2048, lightDirection: SUN.clone().negate(), lightIntensity: 3.6, lightMargin: 420, lightFar: 2400, shadowBias: -0.00012 });
    csm.lights.forEach((l, i) => { l.color.copy(sunColor); l.shadow.normalBias = [0.06, 0.25, 0.25][i]; l.shadow.bias = [-0.00004, -0.00012, -0.00012][i]; l.shadow.autoUpdate = false; l.userData.p = new THREE.Vector3(); l.userData.t = new THREE.Vector3(); });
    csm.lights.forEach((l) => { // as three.js would make them, but with one colour channel instead of four: only the depth is read
      const m = l.shadow.map = new THREE.WebGLRenderTarget(2048, 2048, { format: THREE.RedFormat }), d = m.depthTexture = new THREE.DepthTexture(2048, 2048, THREE.UnsignedIntType);
      d.format = THREE.DepthFormat; d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
    });
    csm.fade = true; csm.lights[2].shadow.camera.layers.set(1); // the widest cascade only takes walls, roofs and trees (layer 1, set in world.js and props.js): a lamp post's shadow cannot be seen from 165 m
  } else {
    const l = new THREE.DirectionalLight(sunColor, 1.2); l.position.copy(SUN).multiplyScalar(1000); scene.add(l);
  }
  // The shadow cascades install their own shader hook; keep any hook the material already had (e.g. facade depth).
  // `loose`: surfaces that take the light of all three layers at once, see SUN_THRICE in main.js.
  R.setupMaterials = (list, loose = new Set()) => {
    if (!csm) return;
    for (const m of list) {
      if (loose.has(m)) continue;
      if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) continue;
      const own = m.userData.hook; csm.setupMaterial(m); const theirs = m.onBeforeCompile;
      m.onBeforeCompile = (sh, r) => { if (own) own(sh, r); theirs.call(m, sh, r); };
      m.customProgramCacheKey = () => "csm" + (own ? "-" + (m.userData.hookKey || "px") : "");
    }
  };

  // ---- post-processing ----
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: quality === "low" ? 0 : 4 });
  if (quality !== "low") rt.depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType); // read by the ambient occlusion
  const composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  const ao = quality !== "low" ? new AOPass() : null;
  if (ao) composer.addPass(ao);
  const wet = quality !== "low" ? new WetPass() : null; if (wet) composer.addPass(wet);
  const bloom = quality !== "low" ? new GlowPass() : null;
  if (bloom) composer.addPass(bloom);
  const film = new ShaderPass(FilmShader), fu = film.uniforms; // film.needsSwap stays true: with one picture buffer instead of two, each frame waits for the last one (0.7 ms, test/avenue-cost.mjs)
  composer.addPass(film);

  R.resize = () => {
    renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight);
    camera.aspect = shadowCam.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); shadowCam.updateProjectionMatrix();
    film.uniforms.aspect.value = camera.aspect;
    if (csm) csm.updateFrustums();
  };
  addEventListener("resize", R.resize);
  film.uniforms.aspect.value = camera.aspect;
  if (csm) csm.updateFrustums();

  // Prepares every kind of surface behind the title screen, instead of at the moment it first comes into view on the road.
  R.warm = async () => {
    const kinds = new Map(); // one object for each material and way of drawing it
    scene.traverse((o) => { if (!o.isMesh) return; for (const m of [o.material].flat()) { const k = [m.uuid, o.isInstancedMesh, !!o.instanceColor, o.receiveShadow, Object.keys(o.geometry.attributes).join()].join(); if (!kinds.has(k)) kinds.set(k, o); } });
    const some = { traverse: (f) => kinds.forEach((o) => f(o)), traverseVisible: () => {} };
    renderer.setRenderTarget(composer.readBuffer); // surfaces are prepared for the picture they are drawn into
    const done = renderer.compileAsync(some, camera, scene); renderer.setRenderTarget(null); await done;
  };

  R.ev = 1; // exposure
  // dynamic resolution: keep the frame rate up on slower machines
  let pr = renderer.getPixelRatio(), acc = 0, frames = 0, frameNo = 0, expo = 1, slow = 0, fast = 0, late = 0, patience = 4, steady = 0; const fwd = new THREE.Vector3();
  const prMax = pr, prMin = pr * (quality === "low" ? 0.7 : 0.8), prLast = pr * 0.6; // the sharpest picture, the softest that still looks clean, and the last resort of a machine that cannot even hold the lower frame rate
  renderer.info.autoReset = false;
  const EVERY = [1, 3, 6], TURN = [0, 1, 3]; // the sun does not move: distant shadow cascades are redrawn less often, and never two of them in the same frame, which would make that frame late
  scene.matrixAutoUpdate = false; // otherwise three.js works out the place of all 10,000 fixed objects again in every frame
  // Whole city blocks are left out before three.js looks at each of their pieces: first those outside the view, then, for the
  // shadows, those outside the light's own view.
  const seen = new THREE.Frustum(), lit = [0, 1, 2].map(() => new THREE.Frustum()), eye = new THREE.Object3D(), pv = new THREE.Matrix4(), drawShadows = renderer.shadowMap.render;
  renderer.shadowMap.render = (lights, s, c) => {
    if (R.blocks && csm && lights.length) {
      const now = csm.lights.flatMap((l, i) => { if (!l.shadow.needsUpdate) return []; const sc = l.shadow.camera; sc.position.setFromMatrixPosition(l.matrixWorld); sc.lookAt(eye.position.setFromMatrixPosition(l.target.matrixWorld)); sc.updateMatrixWorld(); return [lit[i].setFromProjectionMatrix(pv.multiplyMatrices(sc.projectionMatrix, sc.matrixWorldInverse))]; });
      R.blocks.forShadows(now);
    }
    drawShadows.call(renderer.shadowMap, lights, s, c);
  };
  R.gap = 10.5; // shortest time between two pictures, ms. 10.5: every second turn of a 120 Hz screen, every turn of a 60 Hz one
  R.work = 0; // how long the script needs for a frame, ms, smoothed (main.js)
  R.render = (dt, speed01) => {
    if (R.blocks) { camera.updateMatrixWorld(); R.blocks.forView(seen.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))); }
    sky.position.copy(camera.position);
    frameNo++;
    if (csm) {
      shadowCam.position.copy(camera.position); shadowCam.quaternion.copy(camera.quaternion); shadowCam.updateMatrixWorld(); csm.update();
      csm.lights.forEach((l, i) => {
        if (frameNo % EVERY[i] === TURN[i] || frameNo < 4) { l.shadow.needsUpdate = true; l.userData.p.copy(l.position); l.userData.t.copy(l.target.position); }
        else { l.position.copy(l.userData.p); l.target.position.copy(l.userData.t); }
      });
    }
    // exposure, as a camera operator would ride it: stopped down when facing the sun
    camera.getWorldDirection(fwd); const facing = Math.max(0, fwd.dot(SUN));
    expo += (R.ev * (1 - 0.35 * facing ** 8) - expo) * Math.min(1, dt * 1.5); film.uniforms.exposure.value = expo;
    renderer.info.reset();
    film.uniforms.fade.value += ((R.dark ? 0.001 : 0.006) - film.uniforms.fade.value) * Math.min(1, dt * 1.2); film.uniforms.time.value += dt; film.uniforms.speed.value = speed01; su.time.value += dt;
    acc += dt; frames++;
    if (dt > (R.gap > 12 ? 0.036 : 0.021)) late++;
    const probe = R.lockResolution && acc > 2 && frameNo > 120; // tests only: time one whole frame including the graphics card's work. It stops everything while it waits, so never in play
    const t0 = probe ? performance.now() : 0;
    if (ao) { // the depth of the frame the scene pass is about to draw into
      const u = ao.uniforms; u.near.value = camera.near; u.far.value = camera.far;
      u.tanHalf.value = Math.tan((camera.fov * Math.PI) / 360); u.aspect.value = camera.aspect; u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
      fu.tDepth.value = composer.readBuffer.depthTexture; fu.tAO.value = ao.texture; fu.near.value = camera.near; fu.far.value = camera.far;
    }
    if (wet) { // only near damp streets
      const on = wet.enabled = R.wet !== false && nearWet(camera.position.x, camera.position.z), u = wet.uniforms; WET.wWet.value = fu.wetOn.value = on ? 1 : 0; fu.tWet.value = wet.texture;
      u.near.value = camera.near; u.far.value = camera.far; u.tanHalf.value = Math.tan((camera.fov * Math.PI) / 360); u.aspect.value = camera.aspect; u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    }
    fu.aoOn.value = ao?.enabled ? 1 : 0; fu.glow.value = bloom?.enabled ? bloom.strength : 0; fu.tGlow.value = bloom ? bloom.texture : null;
    composer.render(dt);
    R.calls = renderer.info.render.calls; R.tris = renderer.info.render.triangles;
    if (probe) {
      renderer.getContext().finish();
      R.frameMs = performance.now() - t0; R.fps = frames / acc; acc = 0; frames = 0; late = 0;
    } else if (acc > 2 && frameNo > 120 && !R.lockResolution) { // a sharper or a softer picture, from how many of the last two seconds' frames missed their turn
      const share = late / frames; R.fps = frames / acc; R.late = share; acc = 0; frames = 0; late = 0;
      slow = share > 0.3 ? slow + 1 : 0; fast = share < 0.04 ? fast + 1 : 0;
      if (R.gap > 12 && slow < 2) { if (++steady >= patience * 3) { R.gap = 10.5; steady = 0; } } // after a while, try the full rate again
      else if (R.gap < 12 && slow >= 2 && (R.work > 10 || pr <= prMin + 0.01)) { R.gap = 20; steady = slow = 0; patience = Math.min(8, patience * 2); } // the processor cannot keep up, or the picture is as soft as it may get: an even 40 (120 Hz) or 30 a second looks better than a ragged 50 or a pixelated picture
      const want = slow >= 2 ? Math.max(R.gap > 12 ? prLast : prMin, pr - 0.15) : fast >= patience ? Math.min(prMax, pr + 0.15) : pr;
      if (Math.abs(want - pr) > 0.01) { if (want < pr) patience = Math.min(8, patience * 2); pr = want; slow = fast = 0; renderer.setPixelRatio(pr); composer.setPixelRatio(pr); } // each time it proves too much, wait longer before trying again
    }
  };
  Object.assign(R, { renderer, scene, camera, composer, film, bloom, csm, sky, ao, wetPass: wet });
  return R;
}
