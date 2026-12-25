// Materials of the Avenue de l'Opéra fronts only (src/fronts.js): limestone, everything glazed or painted, ironwork.
// Three materials for the whole avenue, so a window costs no extra draw call: what a quad shows is packed into its
// texture coordinates and vertex colour by src/fronts.js.
import * as THREE from "three";
import { photo, thinIron } from "./photo.js";
import { stone } from "./textures.js";
import { signMaterial, plainBars } from "./street-front.js";
import { shopAtlas, paintedRooms, ironwork, inkList } from "./shopAtlas.js";

const GLOW = 0.6; // brightness of lit rooms and shop displays
const VERT = (sh) => {
  sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWp; flat varying vec3 vNw; varying vec2 vQ;")
    .replace("#include <begin_vertex>", "#include <begin_vertex>\n	vWp = position; vNw = normal; vQ = uv;"); // the merged street geometry is already in world metres
};
const HEAD = `varying vec3 vWp; flat varying vec3 vNw; varying vec2 vQ;
float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float n1(float x) { float i = floor(x), f = x - i; return mix(h1(vec2(i, 1.7)), h1(vec2(i + 1.0, 1.7)), f * f * (3.0 - 2.0 * f)); }
// share of the pixel (width f) covered by a bar of half-width hw whose centre line is d away: stays smooth at any distance
float bar(float d, float hw, float f) { return clamp((hw - d) / f + 0.5, 0.0, 1.0) * min(1.0, 2.0 * hw / f); }
void main() {`;
const hooked = (mat, key, frag) => {
  mat.userData.hookKey = key;
  mat.userData.hook = (sh) => { VERT(sh); sh.fragmentShader = frag(sh.fragmentShader.replace("void main() {", HEAD), sh.uniforms); };
  mat.onBeforeCompile = mat.userData.hook; mat.customProgramCacheKey = () => key;
  return mat;
};

// ---------- limestone ----------
// uv.x = metres along the wall + 32 + 128 x (0 plain, 1 thin-jointed ashlar, 2 deep channelled joints); uv.y = courses.
// Colour = tone, warmth, closeness to the ledge above (1 = right under it, 0 = 3.6 m below).
// Modes 3 (painted render) and 4 (brick), for src/street-front.js: the colour is the paint or the brick itself, uv.y = metres.
// Every block takes its own piece of the scan, so the photo never repeats visibly.
const STONE = `vec3 fk = vColor.rgb * 1.275; bool wall = abs(vNw.y) < 0.5;
	vec2 st = wall ? vec2(dot(vWp.xz, vec2(vNw.z, -vNw.x)), vWp.y) : vWp.xz;
	float mode = floor(vQ.x / 128.0), fu = vQ.x - mode * 128.0, cr = floor(vQ.y), cf = vQ.y - cr, own = step(2.5, mode), jointed = step(0.5, mode) * (1.0 - own), rust = step(1.5, mode) * (1.0 - own);
	float bl = mix(0.92, 1.18, rust), bu = fu / bl + h1(vec2(cr, 3.0)) * 0.9 + mod(cr, 2.0) * 0.5, bi = floor(bu);
	float r1 = h1(vec2(bi, cr) + 7.0), r2 = h1(vec2(bi, cr) + 31.0);
	vec2 tuv = st * 0.5 + jointed * floor(vec2(r1, r2) * 64.0) / 9.0, tx = dFdx(st) * 0.5, ty = dFdy(st) * 0.5;
	vec3 col = textureGrad(map, tuv, tx, ty).rgb; float grain = clamp(col.g / 0.5, 0.6, 1.4);
	float streak = smoothstep(0.42, 0.95, n1(st.x * 2.3) * 0.62 + n1(st.x * 7.9 + 40.0) * 0.38); // where rain runs down
	float slow = clamp((texture2D(map, st * 0.027 + 0.37).g - 0.5) / 0.03, -1.5, 1.5);
	col *= fk.r * (1.0 + (r1 - 0.5) * 0.22 * jointed) * (1.0 + slow * 0.05) * mix(vec3(0.96, 1.0, 1.07), vec3(1.05, 1.0, 0.89), clamp(fk.g + (r2 - 0.5) * 0.35 * jointed, 0.0, 1.0));
	float dv = max(fwidth(vQ.y), 1e-4), du = max(fwidth(fu), 1e-4), dh = min(cf, 1.0 - cf), dw = min(fract(bu), 1.0 - fract(bu)) * bl;
	float jh = bar(dh, mix(0.016, 0.058, rust), dv), joint = jointed * max(jh, bar(dw, mix(0.0055, 0.008, rust), du));
	col *= 1.0 - joint * mix(0.52, 0.74, rust);
	float tilt = rust * (cf < 0.5 ? -1.0 : 1.0) * smoothstep(0.17, 0.055, dh) * (1.0 - jh) * clamp(0.12 / dv, 0.0, 1.0); // rounded edges of the channelled blocks
	float below = (1.0 - fk.b) * 3.6, soot = 0.5 * exp(-below * 7.0) + 0.30 * exp(-below * 2.2) * (0.35 + streak) + 0.42 * streak * exp(-below * (0.45 + 1.6 * n1(st.x * 1.3 + 9.0)));
	col *= mix(vec3(1.0), vec3(0.42, 0.40, 0.385), clamp(soot, 0.0, 0.85));
	if (own > 0.5) {
		col = fk * mix(1.0, grain, 0.3) * (1.0 + slow * 0.035) * (1.0 - 0.13 * streak);
		if (mode > 3.5) { float ro = floor(vQ.y / 0.072), bx = fu / 0.23 + 0.5 * mod(ro, 2.0), br = h1(vec2(floor(bx), ro) + 3.0), ry = fract(vQ.y / 0.072), rx = fract(bx);
			float mo = max(bar(min(ry, 1.0 - ry) * 0.072, 0.005, dv), bar(min(rx, 1.0 - rx) * 0.23, 0.005, du)); col = mix(col * (0.74 + 0.52 * br), vec3(0.42, 0.39, 0.34), mo * 0.8); }
	}
	diffuseColor.rgb *= col;`;
const STONE_N = `if (wall) { vec3 upV = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, bump = upV * tilt * 0.75;
		if (dv < 0.12) { vec3 rt = normalize(cross(upV, normal)), mn = textureGrad(stoneNor, tuv, tx, ty).xyz * 2.0 - 1.0; bump += (rt * mn.x + upV * mn.y) * 1.2; } // the grain is below a pixel further off
		normal = normalize(normal + bump); }`;

// ---------- glass, joinery, shutters, shops ----------
// uv.x = metres from the left + 4 + 16 x (kind + 16 x a); uv.y = metres from the foot + 4 + 16 x (height above the street in
// quarter metres). Colour = width, height (2.5 cm steps; 5 cm for signs) and b, except paint and cloth, which use it as a colour.
const GLASS_PARS = `uniform sampler2D rooms, atlas; uniform vec3 inks[16]; uniform float glow;
float rectIn(vec2 p, vec4 r) { return min(min(p.x - r.x, r.z - p.x), min(p.y - r.y, r.w - p.y)); }
// a moulded panel: xy = tilt of the surface, z = shade
vec3 fielded(vec2 p, vec4 r, float f) {
	float e = rectIn(p, r); if (e < 0.0) return vec3(0.0, 0.0, 1.0);
	vec2 c = 0.5 * (r.xy + r.zw), hs = 0.5 * (r.zw - r.xy), q = (p - c), a = hs - abs(q), dir = a.x < a.y ? vec2(sign(q.x), 0.0) : vec2(0.0, sign(q.y));
	float inn = smoothstep(0.034, 0.02, e), out2 = smoothstep(0.05, 0.06, e) * smoothstep(0.10, 0.09, e), k = clamp(0.03 / f, 0.0, 1.0);
	return vec3(dir * (-inn + out2 * 0.8) * k, 1.0 - 0.45 * bar(abs(e - 0.045), 0.007, f)); }
void main() {`;
const GLASS = `vec3 Nw = normalize(vNw), Rt = vec3(Nw.z, 0.0, -Nw.x), eye = normalize(vWp - cameraPosition);
	float pk = floor(vQ.x / 16.0), kind = mod(pk, 16.0), sa = floor(pk / 16.0), up4 = floor(vQ.y / 16.0);
	vec2 p = vec2(vQ.x - pk * 16.0, vQ.y - up4 * 16.0) - 4.0, gx = dFdx(p), gy = dFdy(p), fw = max(vec2(length(vec2(gx.x, gy.x)), length(vec2(gx.y, gy.y))), 1e-4);
	vec3 cb = floor(vColor.rgb * 255.0 + 0.5); float unit = kind == 9.0 ? 0.05 : 0.025, w = cb.r * unit, h = cb.g * unit, sb = cb.b;
	float s1 = h1(vec2(sb, sa + 1.0)), s2 = h1(vec2(sb + 91.0, sa + 5.0)), s3 = h1(vec2(sb + 37.0, sa + 9.0));
	vec2 sl = vec2(dot(eye, Rt), eye.y) / max(-dot(eye, Nw), 0.05); // sideways and upward drift per metre behind the glass
	vec2 away = vec2(sl.x > 0.0 ? 1e-3 : -1e-3, sl.y > 0.0 ? 1e-3 : -1e-3); // keeps divisions by sl off zero. Not sign(sl): that is 0 for a window exactly level with the eye, and gave a broken pixel
	vec3 base = vec3(0.3), emi = vec3(0.0); float gl = 0.0, rough = 0.5; vec2 tilt = vec2(0.0);
	// where the line of sight meets the photographed room: a box whose picture was taken from 0.84 half-widths in front of the glass
	float hw = max(w * 0.5, 0.2); vec2 rp = vec2(p.x / hw - 1.0, (p.y - 1.95) / hw), far2 = vec2(sl.x > 0.0 ? 1.12 - rp.x : 1.12 + rp.x, sl.y > 0.0 ? 1.25 - rp.y : 1.16 + rp.y);
	float rz = min(1.7, min(far2.x / max(abs(sl.x), 1e-3), far2.y / max(abs(sl.y), 1e-3)));
	float mir = sa > 7.5 ? -1.0 : 1.0, tile = sa - (sa > 7.5 ? 8.0 : 0.0);
	vec2 ruv = clamp((rp + sl * rz) * 0.839 / (0.839 + rz) * (0.84 + 0.12 * s1) * vec2(mir, 1.0) + vec2((s2 - 0.5) * 0.14, 0.0), -0.985, 0.985) * 0.5 + 0.5;
	ruv = (vec2(mod(tile, 4.0), 1.0 - floor(tile / 4.0)) + ruv) * vec2(0.25, 0.5); vec2 rgx = dFdx(ruv), rgy = dFdy(ruv);

	if (kind < 0.5) { // painted wood and metal
		base = vColor.rgb * 1.275; rough = 0.42;
	} else if (kind < 1.5) { // tall casement window: two leaves, a fixed light above
		float bars = mod(sa, 4.0), leaf = abs(p.x - w * 0.5), top = h > 2.35 ? h - 0.56 : h; vec2 q = p + sl * 0.035;
		float ql = abs(q.x - w * 0.5), fr = 0.0, back = 0.0, n = bars < 1.5 ? 3.0 : 1.0, lh = top / n;
		fr = max(bar(min(p.x, w - p.x), 0.085, fw.x), max(bar(leaf, 0.052, fw.x), max(bar(p.y, 0.15, fw.y), bar(h - p.y, 0.075, fw.y))));
		if (h > 2.35) fr = max(fr, bar(abs(p.y - top), 0.055, fw.y));
		if (n > 1.0 && p.y < top) fr = max(fr, bar(abs(fract(p.y / lh + 0.5) - 0.5) * lh + (p.y < lh * 0.5 ? 1.0 : 0.0), 0.017, fw.y));
		if (bars == 0.0 && p.y < 0.62) fr = max(fr, bar(max(p.y - 0.55, 0.0), 0.06, fw.y)); // solid lower panel
		back = max(max(bar(min(q.x, w - q.x), 0.085, fw.x), bar(ql, 0.052, fw.x)), bar(min(h - q.y, abs(q.y - top)), 0.075, fw.y));
		float fs = floor(sa / 4.0); vec3 paint = fs < 1.5 ? vec3(0.70, 0.69, 0.65) : fs < 2.5 ? vec3(0.47, 0.48, 0.47) : vec3(0.13, 0.10, 0.08);
		// the room: a box in metres behind the opening, lit by the window
		vec2 lo = vec2(-0.5 - s1 * 1.6, -0.4), hi = vec2(w + 0.5 + s2 * 1.6, h + 0.28), wall = (vec2(sl.x > 0.0 ? hi.x : lo.x, sl.y > 0.0 ? hi.y : lo.y) - q) / (sl + away);
		float t = min(3.6 + s3, min(wall.x, wall.y)); vec2 at = q + sl * t; vec3 paper = mix(vec3(0.62, 0.58, 0.50), mix(vec3(0.42, 0.46, 0.44), vec3(0.58, 0.44, 0.36), s2), step(0.5, s3));
		vec3 room = paper; if (t == wall.y) room = sl.y > 0.0 ? vec3(0.78, 0.77, 0.73) * (1.0 - 0.3 * smoothstep(0.24, 0.16, min(min(at.x - lo.x, hi.x - at.x), 3.6 + s3 - t))) : vec3(0.22, 0.15, 0.10);
		else if (at.y > hi.y - 0.2) room = vec3(0.74, 0.72, 0.68); else if (t > 3.55 && abs(at.x - mix(lo.x, hi.x, s1)) < 0.45 && at.y < 2.1) room = vec3(0.30, 0.24, 0.19);
		room *= 0.62 / (1.0 + t * t * 0.32); float lit = step(0.945, s1), warmth = 0.55 / (0.55 + 0.09 * dot(at - vec2(w * 0.5, h - 0.5), at - vec2(w * 0.5, h - 0.5)) + 0.02 * t * t);
		vec3 inside = room, light = room * warmth * vec3(2.6, 1.75, 0.95);
		// curtains 14 cm behind the glass, blinds just behind it
		vec2 c = p + sl * 0.17, bq = p + sl * 0.07; float cs = s2 * 5.0, fold = 0.5 + 0.5 * sin(c.x * 41.0 + 1.7 * sin(c.x * 9.0 + s1 * 6.0)), foldK = clamp(0.05 / fw.x, 0.0, 1.0);
		float hang = cs < 1.0 ? 0.0 : cs < 2.2 ? 0.17 + 0.05 * s3 : cs < 3.1 ? 0.33 + 0.12 * s3 : cs < 3.7 ? 0.5 : 0.0, edge = w * hang * (0.86 + 0.14 * smoothstep(0.9, 2.2, abs(c.y - 1.1)));
		float cur = hang > 0.0 ? clamp((edge - min(c.x, w - c.x)) / max(fw.x, 0.01) + 0.5, 0.0, 1.0) : 0.0, sheer = cs > 3.7 && cs < 4.4 ? 0.72 : 0.0;
		vec3 cloth = mix(vec3(0.62, 0.58, 0.50), mix(vec3(0.46, 0.40, 0.32), vec3(0.40, 0.42, 0.44), step(0.5, s1)), step(0.62, s3)) * (1.0 - 0.42 * (1.0 - fold) * foldK);
		inside = mix(inside, vec3(0.60, 0.59, 0.56) * (0.80 + 0.2 * fold), sheer); light = mix(light, light * 0.4 + vec3(0.55, 0.37, 0.20), sheer);
		inside = mix(inside, cloth, cur); light = mix(light, cloth * vec3(0.55, 0.34, 0.17), cur);
		float drop = cs > 4.4 ? h * (0.22 + 0.6 * s3) : 0.0, bl = drop > 0.0 ? clamp((bq.y - (h - drop)) / fw.y + 0.5, 0.0, 1.0) : 0.0;
		inside = mix(inside, vec3(0.66, 0.64, 0.58) * (1.0 - 0.35 * bar(abs(bq.y - (h - drop)), 0.02, fw.y)), bl); light = mix(light, vec3(0.70, 0.46, 0.24), bl);
		gl = 1.0 - fr; base = mix(inside * 0.8, paint * 0.6, back); base = mix(base, paint, fr); emi = light * lit * glow * (1.0 - back) * gl;
		tilt = gl * (vec2(h1(vec2(sb, step(w * 0.5, p.x))), h1(vec2(sb + 5.0, floor(p.y / lh) + 3.0 * step(w * 0.5, p.x)))) - 0.5) * 0.035; // old panes never sit quite true
		rough = mix(0.45, 0.05, gl); tilt.x += fr * (p.x < w * 0.5 ? -1.0 : 1.0) * smoothstep(0.03, 0.055, leaf) * smoothstep(0.075, 0.05, leaf) * 0.5;
	} else if (kind < 2.5) { // louvred shutters, closed or folded into the reveal
		float n = max(2.0, floor(w / 0.42 + 0.5)), lw = w / n, lx = mod(p.x, lw), ed = min(lx, lw - lx), k = smoothstep(0.028, 0.009, fw.y), f = fract(p.y / 0.055);
		float stile = max(bar(ed, 0.045, fw.x), max(bar(min(p.y, h - p.y), 0.07, fw.y), bar(abs(p.y - h * 0.5), 0.05, fw.y)));
		base = (sa < 5.0 ? vec3(0.66, 0.65, 0.61) : sa < 10.0 ? vec3(0.50, 0.52, 0.51) : sa < 16.0 ? vec3(0.60, 0.57, 0.49) : sa < 21.0 ? vec3(0.10, 0.17, 0.13) : vec3(0.20, 0.125, 0.08)) * (0.92 + 0.12 * s1);
		base *= mix(mix(0.72, mix(0.42, 1.0, smoothstep(0.0, 0.45, f)), k), 1.0, stile) * (1.0 - 0.55 * bar(ed, 0.006, fw.x)); tilt.y = (1.0 - stile) * k * 0.45; rough = 0.6;
	} else if (kind < 5.5) { // shop window, café window, shop door
		float door = step(4.5, kind), cafe = step(3.5, kind) * (1.0 - door), spr = mod(sb, 8.0), lv = mod(floor(sb / 8.0), 4.0), rv = floor(sb / 32.0) / 8.0, foot = mix(mix(0.78, 0.55, rv), 0.42, door);
		float fr = max(bar(min(p.x, w - p.x), 0.055, fw.x), max(bar(h - p.y, 0.06, fw.y), bar(abs(p.y - foot), 0.035, fw.y))), tr = mix(2.75, 2.55, door); vec2 q = p + sl * 0.05; float back = bar(min(q.x, w - q.x), 0.055, fw.x);
		if (door > 0.5 || w > 2.5) { fr = max(fr, bar(abs(p.x - w * 0.5), mix(0.028, 0.065, door), fw.x)); back = max(back, bar(abs(q.x - w * 0.5), mix(0.028, 0.065, door), fw.x)); }
		if (door > 0.5 || rv > 0.4) { fr = max(fr, bar(abs(p.y - tr), 0.035, fw.y)); back = max(back, bar(abs(q.y - tr), 0.035, fw.y)); }
		vec3 metal = rv < 0.3 ? vec3(0.030, 0.031, 0.034) : rv < 0.65 ? vec3(0.055, 0.045, 0.036) : vec3(0.036, 0.042, 0.040); float low = step(p.y, foot);
		vec3 room = textureGrad(rooms, ruv, rgx, rgy).rgb; room *= room * 1.45 + 0.16; // the scan is evenly lit: put the shadows back
		float power = lv < 0.5 ? 0.0 : lv < 1.5 ? 0.13 : lv < 2.5 ? 0.62 : 1.0; vec3 warm = mix(vec3(1.12, 0.93, 0.70), vec3(1.0, 0.97, 0.90), rv);
		vec3 inside = room * 0.5, light = room * warm * power * 1.5;
		// the display, or the chairs put up for the night, 45 cm behind the glass
		vec2 dq = p + sl * mix(0.45, 0.85, cafe); float dh = foot - 0.06 + cafe * -0.2, dsz = min(w, 2.6); vec2 du = vec2((dq.x - w * 0.5) / dsz * mir + 0.5, (dq.y - dh) / dsz), cl = clamp(du, 0.004, 0.996);
		vec4 dis = textureGrad(atlas, (vec2(mod(spr, 4.0), 2.0 + floor(spr / 4.0)) + cl) * 0.25, gx * vec2(mir, 1.0) * 0.25 / dsz, gy * vec2(mir, 1.0) * 0.25 / dsz);
		dis.a *= step(abs(du.x - 0.5), 0.496) * step(du.y, 0.996) * step(0.0, du.y) * (1.0 - door); vec3 dc = dis.rgb / max(dis.a, 0.02);
		float spot = 0.35 + 0.9 * smoothstep(1.1, 0.0, abs(du.x - 0.5) * 1.6 + abs(du.y - 0.35) * 0.7);
		inside = mix(inside, dc * 0.45, dis.a); light = mix(light, dc * warm * power * spot * mix(1.15, 0.34, cafe), dis.a);
		gl = (1.0 - fr) * (1.0 - low); base = mix(inside, metal * 0.6, back); emi = light * glow * (1.0 - back) * gl;
		base = mix(base, metal, 1.0 - gl); vec3 pn = fielded(p, vec4(0.12, 0.33, w - 0.12, foot - 0.07), fw.y); tilt = low * pn.xy * 0.5; base *= mix(1.0, pn.z, low);
		if (door > 0.5) { float hd = bar(abs(abs(p.x - w * 0.5) - 0.13), 0.016, fw.x) * step(abs(p.y - 1.45), 0.42); base = mix(base, vec3(0.62, 0.45, 0.22), hd); gl *= 1.0 - hd; emi *= 1.0 - hd; }
		else tilt += gl * (vec2(s1, s2) - 0.5) * 0.012; rough = mix(0.38, 0.045, gl);
	} else if (kind < 6.5) { // metal shutter, down for the night
		float f = fract(p.y / 0.105), k = smoothstep(0.045, 0.015, fw.y), rail = bar(min(p.x, w - p.x), 0.05, fw.x), foot = bar(max(p.y - 0.42, 0.0), 0.045, fw.y);
		base = mix(vec3(0.30, 0.31, 0.32), vec3(0.42, 0.40, 0.37), s1) * (1.0 - 0.7 * bar(min(f, 1.0 - f) * 0.105, 0.006, fw.y) * (1.0 - rail) * (1.0 - foot)) * (0.72 + 0.28 * smoothstep(0.2, 1.4, p.y));
		tilt.y = (f - 0.55) * 0.9 * k * (1.0 - rail) * (1.0 - foot); rough = 0.4;
	} else if (kind < 7.5) { // carriage door: two moulded leaves
		float ax = abs(p.x - w * 0.5), lw = w * 0.5; vec2 q = vec2(ax, p.y); float f = max(fw.x, fw.y);
		base = sa < 6.0 ? vec3(0.200, 0.085, 0.038) : sa < 11.0 ? vec3(0.145, 0.068, 0.034) : sa < 14.0 ? vec3(0.095, 0.050, 0.029) : vec3(0.022, 0.036, 0.032); rough = 0.36; // varnished wood on every carriage door in the street photos
		vec3 a = fielded(q, vec4(0.15, 0.55, lw - 0.13, 1.42), f) , b = fielded(q, vec4(0.15, 1.56, lw - 0.13, 1.92), f), c = fielded(q, vec4(0.15, 2.06, lw - 0.13, h - 0.62), f), e = fielded(q, vec4(0.15, h - 0.50, lw - 0.13, h - 0.12), f);
		tilt = (a.xy + b.xy + c.xy + e.xy) * vec2(p.x < w * 0.5 ? -1.0 : 1.0, 1.0) * 0.8; base *= a.z * b.z * c.z * e.z * (1.0 - 0.8 * bar(ax, 0.007, fw.x)) * (0.75 + 0.25 * smoothstep(0.3, 0.9, p.y));
		float brass = max(clamp((0.035 - length(q - vec2(0.075, 1.48))) / f + 0.5, 0.0, 1.0), bar(abs(length((q - vec2(lw * 0.5, 1.74)) * vec2(1.0, 0.75)) - 0.055), 0.012, f));
		base = mix(base, vec3(0.55, 0.38, 0.17), brass);
	} else if (kind < 8.5) { // mezzanine: dark metal frame, office behind
		float n = max(1.0, floor(w / 0.98 + 0.5)), lw = w / n, li = floor(p.x / lw), lx = p.x - li * lw; vec2 q = p + sl * 0.05; float qx = abs(fract(q.x / lw + 0.5) - 0.5) * lw, tr = h * 0.74;
		float fr = max(bar(min(lx, lw - lx), 0.034, fw.x), max(bar(min(p.y, h - p.y), 0.06, fw.y), bar(abs(p.y - tr), 0.03, fw.y))), back = max(bar(qx, 0.034, fw.x), bar(abs(q.y - tr), 0.03, fw.y));
		vec3 metal = sa < 8.0 ? vec3(0.040, 0.042, 0.045) : sa < 12.0 ? vec3(0.075, 0.062, 0.050) : vec3(0.45, 0.44, 0.41);
		vec2 lo = vec2(-1.2, -0.7), hi = vec2(w + 1.2, h + 0.18), wall = (vec2(sl.x > 0.0 ? hi.x : lo.x, sl.y > 0.0 ? hi.y : lo.y) - q) / (sl + away); float t = min(5.0, min(wall.x, wall.y)); vec2 at = q + sl * t;
		vec3 room = vec3(0.50, 0.49, 0.46); if (t == wall.y && sl.y > 0.0) { vec2 g = abs(fract(vec2(at.x, t) / vec2(0.6, 1.2)) - 0.5); room = vec3(0.66) * (g.x > 0.47 || g.y > 0.48 ? 0.75 : 1.0); }
		float strip = t == wall.y && sl.y > 0.0 && abs(fract(at.x / 2.4) - 0.5) < 0.05 && abs(fract(t / 2.4) - 0.5) < 0.25 ? 1.0 : 0.0, lit = step(0.93, s1);
		vec3 inside = room * 0.62 / (1.0 + t * t * 0.3), light = room * vec3(0.95, 0.88, 0.72) * 0.8 + strip * 3.0;
		vec2 bq = p + sl * 0.10; float bi = floor(bq.x / lw), drop = h1(vec2(sb + bi, sa)) * 1.3 - 0.45, bl = clamp((bq.y - h * (1.0 - max(drop, 0.0))) / fw.y + 0.5, 0.0, 1.0) * step(0.02, drop);
		inside = mix(inside, vec3(0.60, 0.58, 0.53), bl); light = mix(light, vec3(0.55, 0.45, 0.30), bl);
		gl = 1.0 - fr; base = mix(mix(inside * 0.8, metal * 0.7, back), metal, fr); emi = light * lit * glow * 0.8 * (1.0 - back) * gl; rough = mix(0.4, 0.045, gl);
		tilt = gl * (vec2(h1(vec2(sb, li)), h1(vec2(li, sb + 3.0))) - 0.5) * 0.02;
	} else if (kind < 9.5) { // fascia board with its trade word
		base = inks[int(sa)]; float tw = min(w * 0.94, h * 7.2), th = tw / 8.0; vec2 lq = (p - vec2(w, h) * 0.5) / vec2(tw, th) + 0.5, o = vec2(-0.0022, 0.02), ok = step(abs(lq - 0.5), vec2(0.499, 0.49));
		vec2 cell = vec2(mod(sa, 2.0), floor(sa / 2.0)), k = vec2(0.5, 0.0625), g1 = gx / vec2(tw, th) * k, g2 = gy / vec2(tw, th) * k;
		float a = textureGrad(atlas, (cell + clamp(lq, 0.0, 1.0)) * k, g1, g2).a * ok.x * ok.y, sh = textureGrad(atlas, (cell + clamp(lq + o, 0.0, 1.0)) * k, g1, g2).a * ok.x * ok.y;
		vec3 pn = fielded(p, vec4(0.05, 0.05, w - 0.05, h - 0.05), fw.y); tilt = pn.xy * 0.5 * (1.0 - a); base *= pn.z * (1.0 - 0.6 * sh * (1.0 - a)); rough = 0.4;
		float on = step(0.5, mod(sb, 2.0)); vec3 ink = inks[int(sa)].r > 0.4 ? vec3(0.035, 0.032, 0.03) : on > 0.5 ? vec3(0.74, 0.71, 0.64) : vec3(0.62, 0.46, 0.22); on *= step(inks[int(sa)].r, 0.4); base = mix(base, ink, a); emi = a * on * vec3(1.0, 0.86, 0.64) * glow * 0.9;
	} else if (kind < 10.5) { // awning cloth
		float seam = abs(fract(p.x / 1.1) - 0.5) * 1.1; base = vColor.rgb * 1.275 * (1.0 - 0.28 * bar(abs(seam - 0.55), 0.012, fw.x)) * (0.93 + 0.07 * sin(p.x * 5.7)); rough = 0.95;
	} else { // half-round fanlight over a carriage door
		vec2 q = vec2(p.x - w * 0.5, p.y); float r = length(q), an = atan(q.y, q.x) / 3.14159 * 6.0, f = max(fw.x, fw.y), fr = max(bar(abs(fract(an + 0.5) - 0.5) / 6.0 * 3.14159 * r, 0.013, f), max(bar(abs(r - h * 0.42), 0.014, f), bar(abs(r - h * 0.94), 0.05, f)));
		fr = max(fr, max(bar(p.y, 0.07, fw.y), bar(max(r - h * 0.13, 0.0), 0.012, f))); gl = 1.0 - fr; base = mix(vec3(0.05), vec3(0.030, 0.032, 0.034), fr); rough = mix(0.4, 0.06, gl); emi = vec3(0.30, 0.19, 0.09) * glow * gl * step(0.6, s1);
	}
	diffuseColor.rgb *= base; totalEmissiveRadiance += emi;`;
// The opposite side of the 30 m wide avenue, mirrored in every pane: pale fronts with dark windows up to the roofs, then the sky.
const MIRROR = `#include <lights_fragment_maps>
	{ vec3 nT = normalize(Nw + Rt * tilt.x + vec3(0.0, tilt.y, 0.0)), rw = reflect(eye, nT); float run = 30.0 / max(dot(rw, Nw), 0.04), hy = up4 * 0.25 + p.y + rw.y * run, hx = dot(vWp, Rt) + dot(rw, Rt) * run, fh = fwidth(hx) + fwidth(hy);
		float win = smoothstep(0.78, 0.66, abs(fract(hx / 3.5) - 0.5) * 3.5) * smoothstep(1.32, 1.2, abs(fract((hy - 7.2) / 3.7) - 0.5) * 3.7) * clamp(1.0 - fh * 0.35, 0.0, 1.0);
		vec3 front = vec3(0.50, 0.45, 0.37) * mix(1.0, 0.32, win) * (hy < 4.3 ? 0.3 : 1.0) * (hy < 0.0 ? 0.6 : 1.0), across = iblIrradiance;
		#if NUM_DIR_LIGHTS > 0
			across += directionalLights[0].color * max(-dot(nonPerturbedNormal, directionalLights[0].direction), 0.0) * smoothstep(15.5, 17.5, hy); // the sun only reaches the top floors
		#endif
		radiance = mix(radiance, front * across * RECIPROCAL_PI, gl * smoothstep(23.0, 21.5, hy)); }`;

export function frontMaterials() {
  const scan = photo("ashlar", 2), painted = scan || stone(), rooms = photo("rooms", 1);
  const std = (o) => new THREE.MeshStandardMaterial({ vertexColors: true, metalness: 0, ...o });
  const frStone = hooked(std({ map: painted.map, roughness: 0.93 }), "frStone", (f, u) => {
    u.stoneNor = { value: painted.normalMap };
    return f.replace("varying vec3 vWp;", "uniform sampler2D stoneNor;\nvarying vec3 vWp;").replace("#include <map_fragment>", STONE).replace("#include <color_fragment>", "").replace("#include <normal_fragment_maps>", STONE_N);
  });
  const atlas = shopAtlas().map, roomMap = rooms ? rooms.map : paintedRooms(), inks = inkList();
  const frGlass = hooked(std({ roughness: 0.4 }), "frGlass", (f, u) => {
    Object.assign(u, { atlas: { value: atlas }, rooms: { value: roomMap }, inks: { value: inks }, glow: { value: GLOW } });
    return f.replace("void main() {", GLASS_PARS).replace("#include <map_fragment>", GLASS).replace("#include <color_fragment>", "")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = rough;")
      .replace("#include <normal_fragment_maps>", "normal = normalize(normal + (viewMatrix * vec4(Rt * tilt.x + vec3(0.0, tilt.y, 0.0), 0.0)).xyz);")
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n	material.specularColor = material.specularColorBlended = vec3(mix(0.04, 0.085, gl)); // two faces of glass")
      .replace("#include <lights_fragment_maps>", MIRROR);
  });
  const frRail = thinIron(std({ map: ironwork(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.35 }), "frRail", 0.26);
  const frBars = thinIron(std({ map: plainBars(), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.35 }), "frBars", 0.2);
  return { frStone, frGlass, frRail, frBars, frSign: signMaterial() };
}
