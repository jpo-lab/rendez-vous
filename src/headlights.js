// The car's own headlights: dipped beams, one spot light for both lamps. Three.js's round cone is replaced by the shape of a real
// European dipped beam: wide, brightest just below the horizon, cut off sharply at the top and rising a little to the right, so
// that it lights the kerb and does not dazzle those coming the other way. Dawn is far brighter than headlamps, so their strength
// is chosen for the picture and not measured: a soft pool on a shaded street, plain to see in the tunnel.
import * as THREE from "three";
import { setBack } from "./peripherique.js";

const YELLOW = 0xffcc3e; // The author, 2026-12-23: yellow, as on French cars of the time
const HALF = 0.545, REACH = 70; // metres from the middle of the car to each lamp; how far the light carries
const DIPPED = `
	// share of the lamp's light sent towards a point a to the right and y above the lamp's axis, for each metre ahead
	float dipped( float a, float y ) {
		float top = min( max( a, 0.0 ) * 0.2, 0.05 ), low = y - top;
		return smoothstep( 0.006, - 0.02, low ) / ( low * low + 0.004 ) * ( 0.32 * exp( - a * a / 0.9 ) + 0.68 * exp( - a * a / 0.11 ) );
	}
	// light arriving from both lamps at q, measured from the point between them; f, r, u: ahead, right, up
	float beams( vec3 q, vec3 f, vec3 r, vec3 u, float reach ) {
		float z = dot( q, f ); if ( z < 0.05 || z > reach ) return 0.0;
		float x = dot( q, r ), y = dot( q, u ) / z;
		return ( dipped( ( x - ${HALF} ) / z, y ) + dipped( ( x + ${HALF} ) / z, y ) ) / max( dot( q, q ), 1.0 ) * smoothstep( reach, reach * 0.4, z );
	}`;
const SPOT = `${DIPPED}
	void getSpotLightInfo( const in SpotLight spotLight, const in vec3 geometryPosition, out IncidentLight light ) {
		vec3 f = - spotLight.direction, r = normalize( cross( f, viewMatrix[ 1 ].xyz ) ), q = geometryPosition - spotLight.position;
		light.direction = normalize( - q ); light.color = vec3( 0.0 ); light.visible = false;
		if ( spotLight.color.r > 0.0 ) { light.color = spotLight.color * beams( q, f, r, cross( r, f ), spotLight.distance ); light.visible = light.color.r > 0.0004; }
	}
`;

// The insides of tunnels are painted with their light, so that no lamp reaches them: this adds the headlights to such a material.
// The share of light its surfaces send back is read from the first texture coordinate.
const U = { hlAt: { value: new THREE.Vector3() }, hlF: { value: new THREE.Vector3(0, 0, -1) }, hlR: { value: new THREE.Vector3(1, 0, 0) }, hlC: { value: new THREE.Color(0, 0, 0) }, hlT: { value: new THREE.Vector3(0, 0, 0) }, hlO: { value: new THREE.Vector2(setBack.x, setBack.z) } };
// Each time the menu sets the car back by one step (src/peripherique.js), the grain of the road moves back with it, or the eye would catch it.
export const stepBack = () => { U.hlT.value.x += setBack.turn; U.hlT.value.y += setBack.drop; };
export function takesHeadlights(mat) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec3 vHl, vHn; varying float vHa;\nvoid main() {").replace("#include <fog_vertex>", "#include <fog_vertex>\n	vHl = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vHn = normal; vHa = uv.x;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", `varying vec3 vHl, vHn; varying float vHa; uniform vec3 hlAt, hlF, hlR, hlC, hlT; uniform vec2 hlO;${DIPPED}
	float hlH( vec2 p ) { vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
	float hlN( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f *= f * ( 3.0 - 2.0 * f ); return mix( mix( hlH( i ), hlH( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hlH( i + vec2( 0.0, 1.0 ) ), hlH( i + 1.0 ), f.x ), f.y ); }
	void main() {`).replace("#include <fog_fragment>", `if ( hlC.r > 0.0 ) {
		vec3 q = vHl - hlAt; float e = beams( q, hlF, hlR, cross( hlR, hlF ), ${REACH.toFixed(1)} ) * max( 0.0, dot( normalize( vHn ), - normalize( q ) ) );
		vec2 O = vHl.xz - hlO; float C = cos( hlT.x ), Z = sin( hlT.x ); O = vec2( O.x * C - O.y * Z, O.x * Z + O.y * C ) + hlO;
		vec2 P = vHn.y > 0.5 ? O : vec2( O.x + O.y, vHl.y + hlT.y ); float near = smoothstep( 16.0, 3.0, length( q ) ); // grain of the asphalt and stains on the concrete
		gl_FragColor.rgb += hlC * e * vHa * 0.3183 * ( 0.8 + 0.4 * hlN( P * 0.7 ) ) * mix( 1.0, 0.62 + 0.4 * hlN( P * 130.0 ) + 0.36 * hlN( P * 310.0 ), near );
	}
	#include <fog_fragment>`);
  };
  mat.customProgramCacheKey = () => "hl"; return mat;
}

// Call once, after the renderer is made and before anything is drawn: it rewrites the shader of the only spot light in the game.
export function createHeadlights(scene) {
  const C = THREE.ShaderChunk, i = C.lights_pars_begin.indexOf("void getSpotLightInfo"), j = C.lights_pars_begin.indexOf("#endif", i);
  C.lights_pars_begin = C.lights_pars_begin.slice(0, i) + SPOT + C.lights_pars_begin.slice(j);
  // pixels outside the beam skip the rest of the work
  const s = C.lights_fragment_begin.indexOf("getSpotLightInfo("), k = C.lights_fragment_begin.indexOf("RE_Direct(", s);
  C.lights_fragment_begin = C.lights_fragment_begin.slice(0, k) + "if ( directLight.visible ) " + C.lights_fragment_begin.slice(k);

  const light = new THREE.SpotLight(YELLOW, 0, REACH, 1.2, 0, 2), dir = new THREE.Vector3(); scene.add(light, light.target);
  const H = {
    on: true, power: 4,
    // place of the car, its heading, and how far its nose points up (radians)
    update(x, y, z, th, up) {
      const fx = Math.sin(th), fz = -Math.cos(th); light.intensity = H.on ? H.power : 0; // the light itself stays, or every material would have to be rebuilt
      light.position.set(x + fx * 2.5, y + 0.655 + up * 2.5, z + fz * 2.5);
      light.target.position.copy(light.position).add(dir.set(fx * Math.cos(up), Math.sin(up), fz * Math.cos(up)));
      U.hlAt.value.copy(light.position); U.hlF.value.copy(dir); U.hlR.value.set(-fz, 0, fx); U.hlC.value.copy(light.color).multiplyScalar(light.intensity);
    },
  };
  return H;
}
