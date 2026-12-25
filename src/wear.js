// What years of traffic do to a street, worked out in the shader from the place on the map: repair patches, cracks and
// their tar, tyre and oil darkening, worn paint, iron covers, drains, damp gutters. No extra polygons or draw calls.
// Three lookup tables tell each pixel where it is: the road it belongs to, the iron cover near it, how far the kerb is.
import * as THREE from "three";
import * as T from "./textures.js";
import { unflat } from "./data.js";
import { photo } from "./photo.js";
import { avenueTrees } from "./champs-avenue.js";
import { WET, PLACE, DAMP } from "./wet.js";

const CELL = 4, KERB = 2, REACH = 6, W2 = 2048; // metres per cell of the road table and of the kerb table; how far from the kerb it measures
const none = (type, format, internal, A, n) => { const t = new THREE.DataTexture(new A(n), 1, 1, format, type); if (internal) t.internalFormat = internal; t.needsUpdate = true; return t; };
const U = { // shared by every street material, filled by wearMap()
  wCell: { value: none(THREE.UnsignedShortType, THREE.RGBAIntegerFormat, "RGBA16UI", Uint16Array, 4) }, wSeg: { value: none(THREE.FloatType, THREE.RGBAFormat, null, Float32Array, 4) },
  wKerb: { value: none(THREE.UnsignedByteType, THREE.RedFormat, null, Uint8Array, 1) }, wTrees: { value: none(THREE.FloatType, THREE.RedFormat, "R32F", Float32Array, 1) }, wBox: { value: new THREE.Vector4(0, 0, 1, 1) }, wMask: { value: null }, wIron: { value: null }, wIronN: { value: null }, ...WET,
};

const COMMON = `
varying vec2 vWear;
uniform sampler2D wCol, wNor, wRou, wMask, wIron, wIronN, wKerb; uniform highp usampler2D wCell; uniform highp sampler2D wSeg; uniform highp sampler2D wTrees; uniform vec4 wBox; uniform vec4 wLook, wLine; uniform float wWet, wLen;
float wHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 wN = vec2(0.0); float wRough = 0.9, wShine = 0.3, wWater = 0.0, wHere = 0.0; // wShine: how much of a low, glancing sky gets past the cars and shopfronts to be mirrored
const mat2 wRot = mat2(0.8, -0.6, 0.6, 0.8);
float wSpan(float v, float a, float b, float f) { return clamp((min(v + f * 0.5, b) - max(v - f * 0.5, a)) / f, 0.0, 1.0); } // share of a pixel, f wide, that lies between a and b
// signed distance to a rectangle: negative inside
float wRect(vec2 p, vec2 h) { vec2 d = abs(p) - h; return max(d.x, d.y); }
void main() {`;

// the scan twice, turned and mixed by a slow noise, so that its repeat never shows
const SCAN = `
	vec2 P = vWear, u1 = P * wLook.x, u2 = wRot * P * wLook.x * 1.07 + 0.37;
	vec2 dPx = dFdx(P), dPy = dFdy(P); float px = max(length(dPx), length(dPy)); // metres of street under one pixel, on its longer side
	vec3 lo = texture2D(wMask, P / 41.0).rgb, md = texture2D(wMask, wRot * P / 8.0).rgb;
	float mixK = smoothstep(0.4, 0.6, md.b), big = lo.b;
	vec3 col = mix(texture2D(wCol, u1).rgb, texture2D(wCol, u2).rgb, mixK);
	vec2 n1 = texture2D(wNor, u1).xy * 2.0 - 1.0, n2 = (texture2D(wNor, u2).xy * 2.0 - 1.0) * wRot;
	wN = mix(n1, n2, mixK) * wLook.z;
	float grain = dot(col, vec3(0.333));
	col = mix(vec3(grain), col, 0.35) * wLook.y; // the scans are browner than Paris
	float bite = (grain * wLook.y - wLook.w) / wLook.w; // stones and gaps between them, around 0: gives painted cracks and edges a crumbled outline
	col *= 1.0 + 0.4 * clamp(bite, -1.0, 1.5);
	wRough = mix(texture2D(wRou, u1).g, 0.92, 0.5);
	float kd = (texture2D(wKerb, (P - wBox.xy) * wBox.zw).r - 0.5) * ${(REACH * 2).toFixed(1)}; // metres from the kerb, negative on the pavement`;

const FRAME = `
	uvec4 cell = texelFetch(wCell, clamp(ivec2(floor((P - wBox.xy) / ${CELL.toFixed(1)})), ivec2(0), textureSize(wCell, 0) - 1), 0);
	vec4 sA = vec4(P, 1.0, 0.0), sB = vec4(0.0, 4.0, 2.0, 0.0); bool road = cell.r > 0u;
	if (road) { int i = int(cell.r) - 1; ivec2 at = ivec2((i % ${W2 / 2}) * 2, i / ${W2 / 2}); sA = texelFetch(wSeg, at, 0); sB = texelFetch(wSeg, at + ivec2(1, 0), 0); }
	vec2 rel = P - sA.xy, st = vec2(dot(rel, sA.zw) + sB.x, dot(rel, vec2(- sA.w, sA.z))); // metres along the road, and across it from its centre line
	float hw = sB.y; // and one pixel measured along and across the road: from the bumper it is long and thin
	vec2 fp = vec2(length(vec2(dot(dPx, sA.zw), dot(dPy, sA.zw))), length(vec2(dot(dPx, vec2(- sA.w, sA.z)), dot(dPy, vec2(- sA.w, sA.z)))));`;

// The pavement of the Champs-Élysées, drawn from its photographs laid flat (references/champs-elysees.md). c = metres north of the middle line, metres
// from the Arc. T = distance from the inner row of trees. Slabs with small dark ones between the two rows, setts round the trees and along the houses.
const PAVING = `
	vec2 cA = P - vec2(- 1097.28, 247.17), c = vec2(dot(cA, vec2(0.4344, - 0.9007)), dot(cA, vec2(0.9007, 0.4343))), cf = max(fwidth(c), 0.002); float cq = abs(c.x), T = cq - 25.3;
	bool ch = cq < 37.0 && c.y > 122.0 && c.y < 1158.0;
	if (ch) {
		int side = c.x > 0.0 ? 0 : 2; ivec2 at = ivec2(int(c.y), side); float t1 = abs(c.y - texelFetch(wTrees, at, 0).r), t2 = abs(c.y - texelFetch(wTrees, at + ivec2(0, 1), 0).r); // nearest tree of the inner and of the outer row
		float house = wSpan(cq, 27.3, 50.0, cf.x), row = wSpan(T, - 1.45, 0.85, cf.x), rim = wSpan(cq, 0.0, 17.1, cf.x), pave = wSpan(cq, 17.45, 23.45, cf.x), path = wSpan(T, 1.2, 1.65, cf.x);
		float dark = wSpan(cq, 17.1, 17.45, cf.x) + wSpan(T, - 1.85, - 1.45, cf.x) + wSpan(T, 0.85, 1.2, cf.x) + wSpan(T, 1.65, 2.0, cf.x) + wSpan(cq, 34.5, 34.85, cf.x) + (house * step(cq, 34.6) + 0.0) * wSpan(t1, 1.03, 1.38, cf.y) + row * wSpan(t1, - 1.0, 1.38, cf.y) + rim * wSpan(t2, - 1.0, 1.38, cf.y);
		dark = min(dark, 1.0);
		float far = max(cf.x, cf.y), n = wHash(floor(P / 0.008)) - 0.5, grit = 1.0 + 0.34 * n * smoothstep(0.03, 0.004, px); // speckled granite
		// slabs: strips 0.6 m wide across the avenue, a dark piece every 1.08 m in every second strip
		float k = floor(c.y / 0.6), odd = mod(k, 2.0), off = odd * 0.54 + floor(k * 0.5) * 0.31, r = c.x / 1.08 + off, f = fract(r) * 1.08; vec2 id = vec2(k, floor(r));
		float bit = (1.0 - odd) * wSpan(f, 0.0, 0.19, cf.x), line = max(wSpan(fract(c.y / 0.6) * 0.6, 0.0, 0.009, cf.y), max(wSpan(f, 0.0, 0.009, cf.x), (1.0 - odd) * wSpan(f, 0.19, 0.199, cf.x)));
		float fade = smoothstep(0.7, 0.25, cf.x); bit = mix(0.088, bit, fade); line = mix(0.03, line, fade * smoothstep(0.45, 0.2, cf.y));
		vec3 slab = mix(vec3(0.285, 0.284, 0.282), vec3(0.335, 0.325, 0.305), step(0.72, wHash(id + 3.3))) * mix(1.0, 0.88 + 0.24 * wHash(id), fade);
		slab = mix(slab, vec3(0.115, 0.115, 0.118) * (0.9 + 0.2 * wHash(id + 8.0)), bit) * (1.0 - 0.62 * line);
		// setts: 11 by 22 cm, laid in rows across the avenue
		float m = floor(c.y / 0.115), g = c.x / 0.225 + wHash(vec2(m, 4.0)) * 0.6 + 0.5 * mod(m, 2.0); vec2 ie = vec2(m, floor(g)); float sf = smoothstep(0.16, 0.05, far);
		float gap = mix(0.1, max(wSpan(fract(c.y / 0.115) * 0.115, 0.0, 0.007, cf.y), wSpan(fract(g) * 0.225, 0.0, 0.007, cf.x)), sf), tone = mix(0.5, wHash(ie), sf);
		vec3 sett = mix(vec3(0.225, 0.212, 0.195), vec3(0.32, 0.302, 0.275), tone * tone * 0.9 + 0.25 * (md.b - 0.2)) * (1.0 - 0.55 * gap);
		float j = wSpan(fract((house > 0.5 && cq < 34.5 ? c.x : c.y) / 1.2) * 1.2, 0.0, 0.009, house > 0.5 ? cf.x : cf.y); // long dark stones, and the slabs of the narrow path
		vec3 band = vec3(0.112, 0.113, 0.118) * (0.9 + 0.2 * wHash(floor(c / 1.2))) * (1.0 - 0.5 * j), walkway = vec3(0.29, 0.287, 0.28) * (0.9 + 0.2 * wHash(floor(c.yy / 1.2))) * (1.0 - 0.6 * j);
		vec3 st1 = mix(sett, slab, pave); st1 = mix(st1, walkway, max(path, wSpan(cq, 34.85, 50.0, cf.x))); st1 = mix(st1, band, dark);
		col = st1 * grit * (0.86 + 0.28 * big + 0.16 * (md.b - 0.5)); wN *= 0.35; wRough = 0.78; wShine = 0.35;
		vec2 gc = floor(P / 0.42), gp = (fract(P / 0.42) - 0.5) * 0.42, go = (vec2(wHash(gc), wHash(gc + 5.1)) - 0.5) * 0.34; float gr = 0.01 + 0.014 * wHash(gc + 9.7); // chewing gum and stains
		col *= (1.0 - 0.35 * step(0.7, wHash(gc + 2.9)) * smoothstep(gr + px, gr - px * 0.5, length(gp - go)) * min(1.0, 0.03 / px)) * (1.0 - 0.2 * smoothstep(0.6, 0.76, md.b)) * (1.0 - 0.15 * smoothstep(- 0.8, 0.0, kd));
	}`;

// a repair: newer asphalt with a sealed seam. p = place in the road's own frame, c = centre, h = half size
const PATCH = `
	{
		float wob = (md.b - 0.5) * 0.09 + bite * 0.008;
		for (int k = PATCHFROM; k < 2; k ++) {
			vec2 id = vec2(floor(st.x / (k == 0 ? 47.0 : 19.0)), sB.w + float(k) * 17.0); float len = k == 0 ? 47.0 : 19.0;
			float a = wHash(id + 0.5), b = wHash(id + 7.3), c = wHash(id + 13.7), e = wHash(id + 23.1); if (a > PATCHES) continue;
			vec2 h = k == 0 ? vec2(8.0 + 14.0 * b, 0.28 + 0.3 * c) : b > 0.6 ? vec2(0.32 + 0.25 * c, hw * 1.6) : vec2(0.6 + 1.9 * c, 0.5 + 1.1 * e); // along the road, across it, or a square
			vec2 o = vec2((id.x + 0.5) * len + (c - 0.5) * (len - 2.0 * h.x) * 0.8, (k == 1 && b > 0.6) ? 0.0 : PATCHSIDE);
			vec2 e2 = abs(st - o) - h + wob, i2 = smoothstep(fp, - fp, e2); bool end = e2.x > e2.y; float d = end ? e2.x : e2.y, f = end ? fp.x : fp.y, in1 = i2.x * i2.y, seam = smoothstep(0.045 + f, 0.012, abs(d)) * min(1.0, 0.09 / f);
			float tone = wHash(id + 31.0); tone = tone < 0.7 ? 0.38 + 0.4 * tone : 1.1 + 0.6 * (tone - 0.7); // mostly younger and blacker
			col = mix(col, mix(vec3(dot(col, vec3(0.333))), col, 0.5) * tone, in1); wRough = mix(wRough, 0.86, in1); wN *= mix(1.0, 0.75, in1);
			col = mix(col, vec3(0.018), seam * (0.4 + 0.6 * e)); wRough = mix(wRough, 0.6, seam);
		}
	}`;

const COVER = `
	if (cell.a > 0u) { // an iron cover: its place in the cell, its kind and how it is turned
		vec2 q = P - (wBox.xy + (floor((P - wBox.xy) / ${CELL.toFixed(1)}) + vec2(cell.gb) / 65535.0) * ${CELL.toFixed(1)});
		uint kind = cell.a & 3u; float an = float(cell.a >> 2u) * ${(Math.PI * 2 / 16383).toFixed(8)}; vec2 cs = vec2(cos(an), sin(an)); mat2 rt = mat2(cs.x, - cs.y, cs.y, cs.x);
		q = rt * q; float r = kind == 3u ? 0.09 : 0.42, l = length(q);
		if (kind == 2u) { // telephone lid: a steel frame filled with the pavement's own asphalt
			float d = abs(wRect(q, vec2(0.62, 0.36))), m = min(d, abs(q.x) + step(0.36, abs(q.y)));
			float f = smoothstep(0.022 + px, 0.01, m) * min(1.0, 0.05 / px); col = mix(col, vec3(0.085, 0.083, 0.08), f); wRough = mix(wRough, 0.42, f);
		} else {
			float ring = smoothstep(r + 0.2, r + 0.03, l + (md.b - 0.5) * 0.16), ef = abs(dot(dPx, q / l * rt)) + abs(dot(dPy, q / l * rt)), on = smoothstep(r + ef * 0.6, r - ef * 0.6, l);
			col *= 1.0 - 0.42 * ring; // the collar of tar it was bedded in
			vec2 g = vec2(0.25 + 0.245 * q.x / r, 0.5 + 0.49 * q.y / r); vec2 gx = rt * dPx * vec2(0.245, 0.49) / r, gy = rt * dPy * vec2(0.245, 0.49) / r;
			vec3 fe = textureGrad(wIron, g, gx, gy).rgb * 1.7; col = mix(col, fe, on); wRough = mix(wRough, 0.62 - fe.g * 0.9, on); wShine = mix(wShine, 0.6, on);
			wN = mix(wN, ((textureGrad(wIronN, g, gx, gy).xy * 2.0 - 1.0) * rt) * 0.9, on);
		}
	}`;

// wet stone is darker, and its relief drowns
const SOAK = `
	{ float s = smoothstep(0.14, 0.42, wWater); col *= 1.0 - 0.42 * s; wN *= 1.0 - 0.45 * s - 0.5 * smoothstep(0.4, 1.0, wWater); wRough = mix(wRough, 0.45, s); }`;

const KIND = {
  road: `${SCAN}${FRAME}
	col *= vec3(0.93, 0.99, 1.02) * (0.62 + 0.76 * big + 0.34 * (md.b - 0.5));
	#define PATCHES 0.62
	#define PATCHFROM 0
	#define PATCHSIDE (e - 0.5) * 1.5 * hw
	float wRut = 0.0;${PLACE}
	if (road && wHere > 0.0) { // whole lanes dug up and laid again, at different times: straight cuts, each length its own grey
		float n = floor(st.y / 3.3 + 40.0), u = st.x / 27.0 + 0.37 * n, id = floor(u), e = fract(u), t0 = wHash(vec2(id, n + sB.w)), t1 = wHash(vec2(id + 1.0, n + sB.w)), c = abs(fract(st.y / 3.3) - 0.5) * 3.3;
		float jag = (md.b - 0.5) * 0.12 + bite * 0.01, tone = mix(t0, t1, smoothstep(1.0 - (fp.x + 0.01) / 27.0, 1.0, e + jag / 27.0)); tone = 1.12 + 0.5 * (smoothstep(0.1, 0.35, tone) - 1.0) + 0.34 * smoothstep(0.6, 0.95, tone);
		col *= mix(1.0, tone * 1.12, wHere); float seam = smoothstep(0.03 + fp.x, 0.008, min(e, 1.0 - e) * 27.0 + jag * 0.3) * min(1.0, 0.05 / fp.x); col = mix(col, vec3(0.02), 0.7 * seam * wHere);
	}
	if (road) {${PATCH}
		// lanes: tyres darken and polish two bands, engines drip between them
		float w2 = 2.0 * hw - (hw > 4.75 ? 4.0 : 0.0), lw = w2 / sB.z, lt = st.y + w2 * 0.5, lc = (fract(lt / lw) - 0.5) * lw, inside = step(0.0, lt) * step(lt, w2);
		float wheel = exp(- pow((abs(lc) - 0.77) / 0.25, 2.0)) * inside; wRut = wheel; float oil = exp(- pow(lc / 0.3, 2.0)) * inside * smoothstep(0.35, 0.75, big + md.b - 0.5);
		col *= 1.0 - 0.17 * wheel * (0.4 + 1.2 * big) - 0.26 * oil; wRough -= 0.1 * wheel + 0.08 * oil;
		float jt = abs(st.y - lw * round(st.y / lw) + (md.b - 0.5) * 0.1); col *= 1.0 - 0.45 * smoothstep(0.02 + fp.y, 0.004, jt) * min(1.0, 0.03 / fp.y) * smoothstep(0.42, 0.55, lo.b); // where two widths of asphalt were laid side by side
	}
	{ // cracks and the tar poured into them, only on some stretches
		vec3 cr = texture2D(wMask, P / 8.0).rgb; float zone = smoothstep(0.42, 0.55, texture2D(wMask, wRot * P / 97.0).b), near = smoothstep(0.02, 0.004, px);
		float open = mix(cr.r * 0.8, smoothstep(0.3, 0.62, cr.r + bite * 0.14), near); col *= 1.0 - 0.86 * open * max(zone, 0.3 * md.b);
		float tar = mix(md.g, smoothstep(0.3, 0.65, md.g * (0.75 + 0.6 * md.b) + bite * 0.12), near) * smoothstep(0.56, 0.46, big); col = mix(col, vec3(0.02), tar * 0.8); wRough = mix(wRough, 0.55, tar); wN *= 1.0 - 0.7 * tar;
	}${COVER}
	{ // the edge of the road: dirt, drips from parked cars, and damp spreading from the gutter
		float dirt = smoothstep(1.6, 0.2, kd), drip = smoothstep(0.62, 0.72, md.b) * smoothstep(0.7, 1.2, kd) * smoothstep(3.0, 2.0, kd);
		col *= (1.0 - 0.24 * dirt * (0.4 + md.b)) * (1.0 - 0.45 * drip);
		float dry = texture2D(wMask, P / 163.0 + 0.4).b, wet = smoothstep(0.0, 0.7, 0.85 - kd * 0.8 + (md.b - 0.5) * 2.4 - smoothstep(0.42, 0.56, dry) * 1.6);
		wet = kd < 5.5 ? wet : 0.0; col *= 1.0 - 0.48 * wet; wRough = mix(wRough, 0.2 + 0.35 * (1.0 - smoothstep(0.7, 1.0, wet)), wet * 0.9); wN *= 1.0 - 0.8 * wet; wShine = mix(wShine, 0.55, wet);
	}${DAMP("0.05 * wRut")}${SOAK}`,
  walk: `${SCAN}${FRAME}
	col *= vec3(0.98, 1.0, 0.99) * (0.72 + 0.56 * big + 0.26 * (md.b - 0.5));
	#define PATCHES 0.55
	#define PATCHFROM 1
	#define PATCHSIDE sign(st.y) * (hw + 0.6 + 3.4 * e)
	if (road) {${PATCH}
	}${COVER}
	{ // cracks, chewing gum, stains, and dirt towards the kerb
		vec3 cr = texture2D(wMask, P / 8.0 + 0.3).rgb; col *= 1.0 - 0.7 * mix(cr.r * 0.8, smoothstep(0.35, 0.7, cr.r + bite * 0.3), smoothstep(0.02, 0.004, px)) * smoothstep(0.5, 0.6, lo.b);
		vec2 gc = floor(P / 0.42), gp = (fract(P / 0.42) - 0.5) * 0.42, go = (vec2(wHash(gc), wHash(gc + 5.1)) - 0.5) * 0.34; float gr = 0.012 + 0.018 * wHash(gc + 9.7);
		col *= 1.0 - 0.42 * step(0.45, wHash(gc + 2.9)) * smoothstep(gr + px, gr - px * 0.5, length(gp - go)) * min(1.0, 0.03 / px);
		col *= (1.0 - 0.3 * smoothstep(0.6, 0.74, md.b)) * (1.0 - 0.18 * smoothstep(- 1.0, 0.0, kd));
	}${PLACE}${DAMP()}${SOAK}`,
  // the avenue's own paving; beyond its edges the usual pavement
  champs: `${SCAN}${FRAME}${PAVING}
	if (! ch) {
	col *= vec3(0.98, 1.0, 0.99) * (0.72 + 0.56 * big + 0.26 * (md.b - 0.5));
	#define PATCHES 0.55
	#define PATCHFROM 1
	#define PATCHSIDE sign(st.y) * (hw + 0.6 + 3.4 * e)
	if (road) {${PATCH}
	}
	}${COVER}
	if (! ch) { // cracks, chewing gum, stains, and dirt towards the kerb
		vec3 cr = texture2D(wMask, P / 8.0 + 0.3).rgb; col *= 1.0 - 0.7 * mix(cr.r * 0.8, smoothstep(0.35, 0.7, cr.r + bite * 0.3), smoothstep(0.02, 0.004, px)) * smoothstep(0.5, 0.6, lo.b);
		vec2 gc = floor(P / 0.42), gp = (fract(P / 0.42) - 0.5) * 0.42, go = (vec2(wHash(gc), wHash(gc + 5.1)) - 0.5) * 0.34; float gr = 0.012 + 0.018 * wHash(gc + 9.7);
		col *= 1.0 - 0.42 * step(0.45, wHash(gc + 2.9)) * smoothstep(gr + px, gr - px * 0.5, length(gp - go)) * min(1.0, 0.03 / px);
		col *= (1.0 - 0.3 * smoothstep(0.6, 0.74, md.b)) * (1.0 - 0.18 * smoothstep(- 1.0, 0.0, kd));
	}`,
  // road paint is ground off the highest stones first, then flakes along cracks and under the wheels
  paint: `
	vec2 P = vWear; float px = max(length(dFdx(P)), length(dFdy(P)));
	vec3 lo = texture2D(wMask, P / 41.0).rgb, md = texture2D(wMask, wRot * P / 8.0).rgb, fn = texture2D(wMask, P / 1.7).rgb, cr = texture2D(wMask, P / 8.0).rgb;
	float grain = dot(texture2D(wCol, P * wLook.x).rgb, vec3(0.333)) * wLook.y;
	vec3 col = vec3(0.6, 0.59, 0.555) * (0.72 + 0.4 * md.b) * (1.0 - 0.25 * smoothstep(0.45, 0.7, fn.b));
	wN = (texture2D(wNor, P * wLook.x).xy * 2.0 - 1.0) * wLook.z * 0.6; wRough = 0.7;
	diffuseColor.a = clamp(1.05 - (md.b - 0.42) * 1.2 - (fn.b - 0.5) * 1.7 - (grain - wLook.w) * 1.7 - cr.r * 0.9 - (lo.b - 0.5) * 0.8, 0.0, 1.0);
	diffuseColor.a = mix(diffuseColor.a, 1.0, smoothstep(0.02, 0.12, px) * 0.6);${PLACE}
	if (wHere > 0.0) { // tyres rub the paint away in their two tracks, and leave it grey
		vec2 dPx = dFdx(P), dPy = dFdy(P);${FRAME}
		if (road) { float w2 = 2.0 * hw - (hw > 4.75 ? 4.0 : 0.0), lw = w2 / sB.z, lc = (fract((st.y + w2 * 0.5) / lw) - 0.5) * lw, rub = wHere * exp(- pow((abs(lc) - 0.77) / 0.34, 2.0));
			diffuseColor.a = clamp(diffuseColor.a - rub * (0.08 + 0.55 * smoothstep(0.35, 0.65, fn.b)) * mix(1.0, 0.35, smoothstep(0.03, 0.15, px)), 0.0, 1.0); col *= 1.0 - 0.18 * rub - 0.06 * wHere * fn.b; }
	}${DAMP()}
	col *= 1.0 - 0.3 * smoothstep(0.14, 0.42, wWater); wN *= 1.0 - wWater;`,
  // u runs along the kerb in metres, v away from it: drains sit at the same u in the gutter and in the kerb's face
  gutter: `
	vec2 P = vWear, K = vMapUv; float px = max(length(dFdx(P)), length(dFdy(P)));
	vec3 md = texture2D(wMask, wRot * P / 8.0).rgb, fn = texture2D(wMask, P / 1.9).rgb; vec4 s = texture2D(map, vec2(K.x, K.y));
	vec3 col = s.rgb * (0.65 + 0.6 * md.b); wN = vec2(0.0);
	float dry = texture2D(wMask, P / 163.0 + 0.4).b, wet = smoothstep(0.0, 1.0, 0.95 - K.y * 1.3 + (fn.b - 0.5) * 0.9 + (md.b - 0.5) - smoothstep(0.42, 0.56, dry) * 0.6);
	col *= 1.0 - 0.45 * wet; wRough = mix(0.85, 0.15 + 0.25 * fn.b, wet); wShine = mix(0.3, 0.6, wet);
	{ float c = floor(K.x / 31.0), o = c * 31.0 + 8.0 + 15.0 * wHash(vec2(c, 3.0)); vec2 q = vec2(K.x - o, K.y - 0.2);
		if (abs(q.x) < 0.31 && abs(q.y) < 0.18) { vec2 g = vec2(0.75 + q.x * 0.4 / 0.5, 0.5 + q.y * 0.8 / 0.5); vec3 fe = textureGrad(wIron, g, dFdx(K) * vec2(0.8, 1.6), dFdy(K) * vec2(0.8, 1.6)).rgb; col = fe; wRough = 0.7 - fe.g * 1.5; }
		col *= 1.0 - 0.4 * smoothstep(0.1, 0.0, wRect(q, vec2(0.31, 0.18))) * step(0.0, wRect(q, vec2(0.31, 0.18))); }${PLACE}${DAMP("0.1")}${SOAK}`,
  granite: `
	vec2 P = vWear, K = vMapUv; float px = max(length(dFdx(K)), length(dFdy(K))); vec3 md = texture2D(wMask, wRot * P / 8.0).rgb; vec4 s = texture2D(map, vMapUv);
	vec3 col = s.rgb * (0.8 + 0.34 * wHash(vec2(floor(K.x), 1.0))) * (0.82 + 0.36 * md.b); wRough = texture2D(roughnessMap, vMapUv).g;
	if (K.y < 0.17) { // the face: splashed at the foot, scuffed by tyres, and open above a drain
		col *= mix(0.5, 1.0, smoothstep(0.0, 0.1, K.y + (md.b - 0.5) * 0.08)) * (1.0 - 0.5 * smoothstep(0.55, 0.68, md.b) * smoothstep(0.05, 0.1, K.y));
		float c = floor(K.x / 31.0), o = c * 31.0 + 8.0 + 15.0 * wHash(vec2(c, 3.0)), d = wRect(vec2(K.x - o, K.y - 0.078), vec2(0.46, 0.045)); col *= smoothstep(- px, px, d); }
	else col *= 1.0 - 0.22 * smoothstep(0.24, 0.2, K.y);`,
};

// average reflectance of a texture, so that a new scan needs no retuning
const average = (t) => { const c = document.createElement("canvas"), g = c.getContext("2d", { willReadFrequently: true }); c.width = c.height = 32; g.imageSmoothingQuality = "high"; g.drawImage(t.image, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data; let s = 0; for (let i = 0; i < d.length; i++) if (i % 4 < 3) s += (d[i] / 255) ** 2.2; return s / 3072; };
// Turns a plain material into a street surface. maps: a photo set or painted set, whose texture covers 1 / scale metres.
export function street(mat, kind, maps, { albedo = 0.13, bumps = 1 } = {}) {
  U.wMask.value ??= T.wear(); if (!U.wIron.value) { const f = T.ironwork(); U.wIron.value = f.map; U.wIronN.value = f.normalMap; }
  mat.userData.hookKey = "st" + kind; const bright = maps && average(maps.map); // now: the picture itself is let go after loading (hand-over.js)
  mat.userData.hook = (sh) => {
    Object.assign(sh.uniforms, U); if (maps) Object.assign(sh.uniforms, { wCol: { value: maps.map }, wNor: { value: maps.normalMap }, wRou: { value: maps.roughnessMap }, wLook: { value: new THREE.Vector4(maps.map.repeat.x, albedo / bright, bumps, albedo) } });
    sh.vertexShader = sh.vertexShader.replace("void main() {", "varying vec2 vWear;\nvoid main() {").replace("#include <fog_vertex>", "#include <fog_vertex>\n	vWear = ( modelMatrix * vec4( transformed, 1.0 ) ).xz;");
    sh.fragmentShader = sh.fragmentShader.replace("void main() {", COMMON)
      .replace("#include <map_fragment>", `{ ${KIND[kind]}\n	diffuseColor.rgb *= max( col, 0.004 ); }`)
      .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\n	material.specularF90 = wShine;")
      .replace("#include <lights_fragment_maps>", "#include <lights_fragment_maps>\n	radiance *= 1.0 - smoothstep( 0.0, 0.3, wWater );") // src/wet.js works the mirror image out instead
      .replace("#include <opaque_fragment>", "#include <opaque_fragment>\n	gl_FragColor.a *= 1.0 + wWater;")
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp( wRough, 0.05, 1.0 );");
    if (kind !== "granite") sh.fragmentShader = sh.fragmentShader // kerb stones keep their own relief
      // the ground is level, or nearly: the scan's slopes lie along the map's own axes, with no tangents to work out
      .replace("#include <normal_fragment_maps>", "normal = normalize( normal + ( viewMatrix * vec4( wN.x, 0.0, wN.y, 0.0 ) ).xyz );");
  };
  mat.onBeforeCompile = mat.userData.hook; mat.customProgramCacheKey = () => mat.userData.hookKey;
  return mat;
}
export const scan = (name, painted, size) => photo(name, 1) || (() => { const m = painted(); m.map.repeat.setScalar(1 / size); return m; })();

// Fills the lookup tables, once the streets are known.
export function wearMap(D, roads) {
  U.wTrees.value = avenueTrees(D);
  const [x0, z0, x1, z1] = D.box.map((v) => v / 100), nx = Math.ceil((x1 - x0) / CELL), nz = Math.ceil((z1 - z0) / CELL), kx = nx * (CELL / KERB), kz = nz * (CELL / KERB);
  // --- distance to the kerb, positive on the road ---
  const dist = new Float32Array(kx * kz).fill(REACH);
  for (const list of [D.surf.tr, D.surf.tp, D.surf.il, D.surf.es]) for (const p of list) {
    if (!p.k) continue; const r = unflat(p.r[0]);
    for (let i = 0; i < r.length; i++) {
      if (p.k[i] !== "1") continue;
      const a = r[i], b = r[(i + 1) % r.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - REACH - x0) / KERB)), i1 = Math.min(kx - 1, Math.ceil((Math.max(a[0], b[0]) + REACH - x0) / KERB)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - REACH - z0) / KERB)), j1 = Math.min(kz - 1, Math.ceil((Math.max(a[1], b[1]) + REACH - z0) / KERB));
      for (let j = j0; j <= j1; j++) for (let i2 = i0; i2 <= i1; i2++) {
        const qx = x0 + (i2 + 0.5) * KERB - a[0], qz = z0 + (j + 0.5) * KERB - a[1], side = (qx * dz - qz * dx) / L; if (side > REACH || side < -REACH) continue;
        const t = Math.max(0, Math.min(1, (qx * dx + qz * dz) / (L * L))), ex = qx - dx * t, ez = qz - dz * t, d = Math.sqrt(ex * ex + ez * ez), k = j * kx + i2; if (d < Math.abs(dist[k])) dist[k] = side < 0 ? -d : d;
      }
    }
  }
  const at = (x, z) => dist[Math.max(0, Math.min(kz - 1, Math.floor((z - z0) / KERB))) * kx + Math.max(0, Math.min(kx - 1, Math.floor((x - x0) / KERB)))];
  // --- which stretch of road each cell belongs to ---
  const cells = new Uint16Array(nx * nz * 4), best = new Float32Array(nx * nz).fill(9), segs = [];
  let seed = 0;
  for (const r of roads) {
    if (r.lvl !== 0 || r.ped) continue; seed = (seed + 61) % 997;
    const hw = r.w / 2, w2 = r.w - (r.w > 9.5 ? 4 : 0), lanes = Math.max(2, Math.round(w2 / 3.3)); let s0 = 0; // as the lane markings in src/world.js
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; if (segs.length / 8 >= 65534) break;
      const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, R = hw + 5; segs.push(a[0], a[1], ux, uz, s0, hw, lanes, seed); const id = segs.length / 8;
      const i0 = Math.max(0, Math.floor((Math.min(a[0], b[0]) - R - x0) / CELL)), i1 = Math.min(nx - 1, Math.floor((Math.max(a[0], b[0]) + R - x0) / CELL)), j0 = Math.max(0, Math.floor((Math.min(a[1], b[1]) - R - z0) / CELL)), j1 = Math.min(nz - 1, Math.floor((Math.max(a[1], b[1]) + R - z0) / CELL));
      for (let j = j0; j <= j1; j++) for (let k = i0; k <= i1; k++) {
        const qx = x0 + (k + 0.5) * CELL - a[0], qz = z0 + (j + 0.5) * CELL - a[1], t = Math.max(0, Math.min(L, qx * ux + qz * uz)), ex = qx - ux * t, ez = qz - uz * t, d = (ex * ex + ez * ez) / (R * R), c = j * nx + k;
        if (d < 1 && d < best[c]) { best[c] = d; cells[c * 4] = id; }
      }
      s0 += L;
    }
  }
  // --- iron covers: sewers in the lanes, small water and gas caps, telephone lids on the pavement ---
  let q = 7; const rnd = () => ((q = (q * 1664525 + 1013904223) >>> 0) / 4294967296);
  const put = (x, z, kind, an, room) => { // kept whole inside its cell
    const cx = Math.floor((x - x0) / CELL), cz = Math.floor((z - z0) / CELL); if (cx < 0 || cz < 0 || cx >= nx || cz >= nz) return;
    const fit = (v, c, o) => Math.max(room, Math.min(CELL - room, v - o - c * CELL)), fx = fit(x, cx, x0), fz = fit(z, cz, z0), k = at(x0 + cx * CELL + fx, z0 + cz * CELL + fz), c = (cz * nx + cx) * 4;
    if (cells[c + 3] || (kind === 2 ? k > -0.9 || k < -5 : k < room + 0.6)) return;
    cells[c + 1] = (fx / CELL) * 65535; cells[c + 2] = (fz / CELL) * 65535; cells[c + 3] = (Math.floor((((an / (Math.PI * 2)) % 1) + 1) % 1 * 16383) << 2) | kind;
  };
  for (const r of roads) {
    if (r.lvl !== 0 || r.ped) continue; const w2 = r.w - (r.w > 9.5 ? 4 : 0), lw = w2 / Math.max(2, Math.round(w2 / 3.3)); let next = 9 + rnd() * 20, s0 = 0;
    for (let i = 0; i + 1 < r.pts.length; i++) {
      const a = r.pts[i], b = r.pts[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, go = (s, t, kind, room) => put(a[0] + ux * s - uz * t, a[1] + uz * s + ux * t, kind, Math.atan2(uz, ux), room);
      while (next < s0 + L) {
        const s = next - s0, side = rnd() < 0.5 ? -1 : 1;
        go(s, side * lw * (0.35 + 0.3 * rnd()), 1, 0.46);
        for (let k = 0; k < 2; k++) go(s + (rnd() - 0.5) * 16, (rnd() - 0.5) * w2 * 0.9, 3, 0.14);
        if (rnd() < 0.6) go(s + (rnd() - 0.5) * 14, side * (r.w / 2 + 1.4 + rnd() * 2), 2, 0.75);
        next += 17 + rnd() * 26;
      }
      s0 += L;
    }
  }
  const tex = (A, w, h, format, type, internal) => { const t = new THREE.DataTexture(A, w, h, format, type); if (internal) t.internalFormat = internal; t.needsUpdate = true; t.onUpdate = () => { t.image = { data: null, width: w, height: h }; }; return t; };
  const rows = Math.ceil(segs.length / 4 / W2) || 1, sd = new Float32Array(W2 * rows * 4); sd.set(segs);
  const kb = new Uint8Array(kx * kz); for (let i = 0; i < kb.length; i++) kb[i] = Math.round((dist[i] / (REACH * 2) + 0.5) * 255);
  U.wCell.value = tex(cells, nx, nz, THREE.RGBAIntegerFormat, THREE.UnsignedShortType, "RGBA16UI"); U.wSeg.value = tex(sd, W2, rows, THREE.RGBAFormat, THREE.FloatType);
  const kt = U.wKerb.value = tex(kb, kx, kz, THREE.RedFormat, THREE.UnsignedByteType); kt.minFilter = kt.magFilter = THREE.LinearFilter;
  U.wBox.value.set(x0, z0, 1 / (kx * KERB), 1 / (kz * KERB));
}
