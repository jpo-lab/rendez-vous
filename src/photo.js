// Photo-scanned materials (Poly Haven, CC0), shipped in dist/textures.js as JPEG data. If that file is missing
// the game falls back to its painted textures.
import * as THREE from "three";

const SIZE = { asphalt: 2, sidewalk: 4.04, setts: 1, slabs: 2, blocks: 1.8, plaster: 1, grass: 2, gravel: 2.25, bark: 1.5, arc: 1, ashlar: 2, rooms: 1 }; // metres covered by one image
const sets = {};

// decodes every image before the city is built
export async function loadPhotos() {
  const src = window.RDV_TEX; if (!src) return false;
  const jobs = [];
  for (const [key, b64] of Object.entries(src)) {
    const img = new Image(); img.src = "data:image/jpeg;base64," + b64;
    jobs.push(img.decode().then(() => {
      const [name, kind] = key.split("_"), t = new THREE.Texture(img);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true;
      if (kind === "col") t.colorSpace = THREE.SRGBColorSpace;
      (sets[name] ||= {})[kind] = t;
    }).catch(() => {}));
  }
  await Promise.all(jobs);
  return Object.keys(sets).length > 0;
}

// Material maps for `name`, where one unit of the mesh's texture coordinates spans `unit` metres.
export function photo(name, unit) {
  const s = sets[name]; if (!s || !s.col) return null;
  const k = unit / SIZE[name], out = { map: s.col.clone() };
  if (s.nor) out.normalMap = s.nor.clone();
  if (s.rough) out.roughnessMap = s.rough.clone();
  for (const t of Object.values(out)) { t.repeat.set(k, k); t.needsUpdate = true; }
  return out;
}

// Hides the repeat of a photo over large areas: a slow, city-scale change of brightness, and for random-looking
// surfaces (asphalt, grass, gravel) a blend with a second, rotated copy of the image at another scale.
export function antiTile(mat, mix) {
  mat.userData.hookKey = mix ? "tm" : "tt";
  mat.userData.hook = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>", `#ifdef USE_MAP
      vec4 sampledDiffuseColor = texture2D( map, vMapUv );
      ${mix ? `vec4 c2 = texture2D( map, mat2( 0.8, -0.6, 0.6, 0.8 ) * vMapUv * 0.57 + vec2( 0.31, 0.17 ) );
      float k = smoothstep( 0.25, 0.75, texture2D( map, vMapUv * 0.041 + vec2( 0.5, 0.2 ) ).g * 1.8 - 0.35 );
      sampledDiffuseColor = mix( sampledDiffuseColor, c2, k * 0.8 );` : ""}
      float big = dot( texture2D( map, vMapUv * 0.0093 + vec2( 0.13, 0.71 ) ).rgb, vec3( 0.33 ) );
      sampledDiffuseColor.rgb *= 0.8 + 0.5 * clamp( big * 1.6, 0.0, 1.0 );
      diffuseColor *= sampledDiffuseColor;
    #endif`);
  };
  mat.onBeforeCompile = mat.userData.hook;
  mat.customProgramCacheKey = () => mat.userData.hookKey;
  return mat;
}

// Railings and other thin ironwork: each bar covers the share of a pixel it really covers, so that slanting rails do not turn
// into steps or dashes. `keep`: how much weight a bar gains each time its picture is halved, so that it does not fade far away.
export const smoothEdges = { on: true }; // off on Low, which draws one sample per pixel
export function thinIron(mat, key, keep) {
  mat.alphaToCoverage = true; mat.userData.hookKey = key;
  mat.userData.hook = (sh) => { sh.fragmentShader = sh.fragmentShader.replace("#include <alphatest_fragment>", `{ vec2 dd = fwidth( vMapUv * vec2( textureSize( map, 0 ) ) );
      float a = min( 1.0, diffuseColor.a * ( 1.0 + max( 0.0, log2( max( dd.x, dd.y ) ) ) * ${keep.toFixed(2)} ) );
      diffuseColor.a = ${smoothEdges.on ? "clamp( ( a - 0.5 ) / clamp( fwidth( a ), 0.05, 1.0 ) + 0.5, 0.0, 1.0 ); if ( diffuseColor.a < 0.06 ) discard" : "a; if ( a < 0.5 ) discard"}; }`); };
  mat.onBeforeCompile = mat.userData.hook; mat.customProgramCacheKey = () => key;
  return mat;
}
