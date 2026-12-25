// Relief on a flat wall (parallax occlusion mapping): each pixel looks up the texture where the line of sight
// would really meet the recessed surface, so windows, doors and shutters sit behind the wall and the surrounds
// and sills stand proud, without any extra polygons. It fades out with distance.
import * as THREE from "three";

const CHUNKS = ["map_fragment", "roughnessmap_fragment", "emissivemap_fragment", "normal_fragment_maps"];

const HEAD = `uniform sampler2D depthMap; uniform float pxDepth;
float pxD(vec2 uv) { return clamp((0.56 - texture2D(depthMap, uv).r) * 2.8, 0.0, 1.0); }
void main() {`;

const MARCH = `#include <clipping_planes_fragment>
	vec2 pUv = vMapUv;
	{
		vec3 P = - vViewPosition, dp1 = dFdx(P), dp2 = dFdy(P); vec2 d1 = dFdx(vMapUv), d2 = dFdy(vMapUv);
		float det = d1.x * d2.y - d1.y * d2.x, dist = length(vViewPosition), amt = pxDepth * smoothstep(110.0, 30.0, dist);
		if (abs(det) > 1e-14 && amt > 0.002) {
			vec3 Pu = (dp1 * d2.y - dp2 * d1.y) / det, Pv = (dp2 * d1.x - dp1 * d2.x) / det;
			float mu = length(Pu), mv = length(Pv);
			vec3 V = normalize(vViewPosition), N = normalize(cross(Pu, Pv)); if (dot(N, V) < 0.0) N = - N;
			vec3 t = vec3(dot(V, Pu / mu), dot(V, Pv / mv), dot(V, N));
			vec2 dir = t.xy / max(t.z, 0.3) * amt / vec2(mu, mv), stp = dir / 14.0;
			vec2 uv = vMapUv; float layer = 0.0, d = pxD(uv), pl = 0.0, pd = d;
			for (int i = 0; i < 14; i ++) { if (layer < d) { pl = layer; pd = d; uv -= stp; layer += 1.0 / 14.0; d = pxD(uv); } }
			float a = d - layer, b = pd - pl, w = a / (a - b + 1e-5);
			pUv = mix(uv, uv + stp, clamp(w, 0.0, 1.0));
		}
	}`;

// depth: how far the deepest point of the texture lies behind the wall, in metres
export function deep(mat, depthMap, depth) {
  mat.userData.hook = (sh) => {
    sh.uniforms.depthMap = { value: depthMap }; sh.uniforms.pxDepth = { value: depth };
    let f = sh.fragmentShader.replace("void main() {", HEAD).replace("#include <clipping_planes_fragment>", MARCH);
    for (const c of CHUNKS) f = f.replace(`#include <${c}>`, THREE.ShaderChunk[c].replace(/v(Map|NormalMap|RoughnessMap|EmissiveMap)Uv/g, "pUv"));
    sh.fragmentShader = f;
  };
  mat.onBeforeCompile = mat.userData.hook;
  mat.customProgramCacheKey = () => "px";
  return mat;
}

// splits the relief map off a texture set, so the rest can go straight into a material
export const relief = (t) => { const { depthMap, ...rest } = t; return [rest, depthMap]; };
