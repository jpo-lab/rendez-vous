// Low-polygon cars built in code from a few cross-sections each: today's Paris (MODELS, shaped in car-body.js) and 1976 (MODELS_1976, unused since 2026-11-24).
// Local axes: forward is -Z, up is +Y, the origin is on the ground under the middle of the car.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { buildBody, bodyMaterials, carAtlas, groundShadow } from "./car-body.js";

// Cross-sections from nose to tail: [distance from the nose, underside, waistline, roof, half-width at the waist, half-width at the roof].
// roof == waistline means there is no cabin at that station (bonnet or boot).
export const MODELS_1976 = [
  { name: "Renault 4", W: 1.49, wheel: [0.62, 3.06], r: 0.29, st: [[0, 0.42, 0.72, 0.72, 0.64], [0.12, 0.34, 0.8, 0.8, 0.7], [0.95, 0.3, 0.9, 0.9, 0.74], [1.15, 0.3, 0.92, 0.92, 0.745], [1.6, 0.3, 0.92, 1.5, 0.745, 0.6], [3.25, 0.3, 0.92, 1.53, 0.745, 0.62], [3.6, 0.32, 0.9, 1.34, 0.73, 0.58], [3.66, 0.4, 0.74, 0.74, 0.7]], cols: [0xd8d2c0, 0x9c2b24, 0x2f5d7c, 0xc9a23a, 0x6e7f5a, 0xe8e4d8, 0xc9773a] },
  { name: "Citroën 2CV", W: 1.48, wheel: [0.55, 2.95], r: 0.3, st: [[0, 0.46, 0.62, 0.62, 0.4], [0.3, 0.38, 0.8, 0.8, 0.56], [1.0, 0.33, 0.96, 0.96, 0.68], [1.2, 0.3, 0.98, 0.98, 0.7], [1.38, 0.3, 0.98, 1.5, 0.71, 0.56], [2.5, 0.3, 0.97, 1.58, 0.72, 0.58], [3.2, 0.32, 0.94, 1.38, 0.7, 0.52], [3.7, 0.4, 0.8, 0.8, 0.6], [3.83, 0.46, 0.6, 0.6, 0.48]], cols: [0x8fa7b5, 0xb9b39b, 0x6f8a5c, 0xc8c3b0, 0xa33b2a, 0xd9c36a, 0x5f6f7f] },
  { name: "Citroën DS", W: 1.8, wheel: [0.95, 4.05], r: 0.32, st: [[0, 0.42, 0.56, 0.56, 0.5], [0.5, 0.28, 0.7, 0.7, 0.84], [1.7, 0.24, 0.83, 0.83, 0.9], [1.85, 0.24, 0.84, 0.84, 0.9], [2.4, 0.24, 0.85, 1.42, 0.9, 0.66], [3.3, 0.24, 0.84, 1.44, 0.88, 0.64], [4.05, 0.26, 0.78, 1.18, 0.8, 0.5], [4.6, 0.32, 0.66, 0.66, 0.62], [4.87, 0.4, 0.56, 0.56, 0.44]], cols: [0x1c1c1e, 0x3a3f45, 0xd9d4c6, 0x5a2a25, 0x2a3b33, 0x8f9aa3] },
  { name: "Peugeot 504", W: 1.69, wheel: [0.82, 3.56], r: 0.31, st: [[0, 0.38, 0.7, 0.7, 0.76], [0.2, 0.3, 0.76, 0.76, 0.83], [1.3, 0.28, 0.86, 0.86, 0.845], [1.42, 0.28, 0.87, 0.87, 0.845], [1.98, 0.28, 0.87, 1.42, 0.845, 0.64], [3.1, 0.28, 0.87, 1.43, 0.845, 0.64], [3.72, 0.28, 0.9, 0.9, 0.835], [4.38, 0.3, 0.8, 0.8, 0.8], [4.49, 0.38, 0.7, 0.7, 0.76]], cols: [0xd9d6cc, 0x3b4a5a, 0x7a2a22, 0xb7a57a, 0x2c2c2e, 0x8b6b3a, 0x566b4c] },
  { name: "Renault 5", W: 1.52, wheel: [0.6, 3.0], r: 0.27, st: [[0, 0.38, 0.66, 0.66, 0.7], [0.12, 0.3, 0.72, 0.72, 0.74], [0.78, 0.28, 0.82, 0.82, 0.76], [0.9, 0.28, 0.83, 0.83, 0.76], [1.38, 0.28, 0.84, 1.36, 0.76, 0.62], [2.85, 0.28, 0.86, 1.38, 0.76, 0.62], [3.44, 0.3, 0.82, 1.08, 0.75, 0.58], [3.52, 0.4, 0.68, 0.68, 0.7]], cols: [0xd97a2b, 0xd4c23a, 0x8fbf4a, 0xc8372c, 0xe6e0d0, 0x4a7fb0, 0x7a4a2a] },
  { name: "Citroën GS", W: 1.61, wheel: [0.72, 3.27], r: 0.29, st: [[0, 0.36, 0.6, 0.6, 0.7], [0.15, 0.28, 0.66, 0.66, 0.78], [0.95, 0.26, 0.76, 0.76, 0.8], [1.1, 0.26, 0.77, 0.77, 0.8], [1.68, 0.26, 0.8, 1.31, 0.8, 0.62], [2.65, 0.26, 0.8, 1.33, 0.8, 0.62], [3.72, 0.28, 0.83, 1.0, 0.78, 0.56], [4.05, 0.3, 0.76, 0.76, 0.74], [4.12, 0.38, 0.68, 0.68, 0.7]], cols: [0xb58a3c, 0x5c7a4f, 0x9aa7ad, 0x7b3a2a, 0xd8d0b8, 0x3f566b] },
  { name: "Citroën Type H", W: 1.99, wheel: [0.75, 3.3], r: 0.33, van: true, st: [[0, 0.5, 1.05, 1.05, 0.88], [0.22, 0.38, 1.12, 1.12, 0.96], [0.3, 0.36, 1.15, 2.0, 0.985, 0.9], [0.75, 0.36, 1.18, 2.3, 0.995, 0.95], [4.18, 0.36, 1.18, 2.3, 0.995, 0.95], [4.26, 0.44, 1.18, 2.24, 0.98, 0.93]], cols: [0x8d9499, 0x9aa0a3, 0x7c8388, 0xb9b6aa] },
];

// Today's Paris (2026-11-24). [Unverified] dimensions from memory of the makers' published figures (length, width,
// height, wheelbase); shapes simplified, no makers' badges. `body` is read by car-body.js; all distances are metres from the nose:
// top = outline of the roof and bonnet along the middle, belt = shoulder line, cowl/head = foot and top of the windscreen, rend = end
// of the roof, dlo = side windows [front, rear at the foot, rear at the top], pillars [where, half width, lean], doors = shut lines.
// face and back are drawn in [distance round the outline from the middle, height]; rim = [spokes, width at the hub, at the rim, twin, tone, plain trim].
const WHITE = 0xe8e9ea, BLACK = 0x18191b, GREY = 0x6b6f73, SILVER = 0xa7abaf, DGREY = 0x3b3e42, NAVY = 0x1e2b45;
const oval = (x, y, a, b, n = 14) => Array.from({ length: n }, (_, k) => { const t = Math.PI - (k / n) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); return [x + Math.sign(c) * Math.abs(c) ** 0.8 * a, y + Math.sign(s) * Math.abs(s) ** 0.8 * b]; });
export const MODELS = [
  { name: "Renault Clio", W: 1.8, L: 4.05, wheel: [0.84, 3.42], r: 0.31, modern: true, cols: [WHITE, WHITE, GREY, BLACK, 0xb7461f, NAVY, SILVER, 0x8e1c22], body: {
    top: [[0, 0.56], [0.03, 0.68], [0.1, 0.765], [0.22, 0.82], [0.6, 0.9], [1.0, 0.955], [1.1, 0.975], [1.5, 1.2], [1.9, 1.38], [2.1, 1.425], [2.5, 1.44], [3.0, 1.43], [3.4, 1.395], [3.6, 1.36], [3.68, 1.29], [3.84, 1.11], [3.92, 1.01], [3.98, 0.93], [4.02, 0.8], [4.05, 0.62]],
    belt: [[0, 0.64], [0.3, 0.79], [0.9, 0.885], [1.3, 0.925], [2.4, 0.955], [3.1, 0.985], [3.5, 1.02], [3.75, 1.03], [4.05, 0.98]], cowl: 1.1, head: 1.95, rend: 3.58, tum: 0.5, dlo: [1.42, 3.34, 3.46], pillars: [[2.3, 0.045, -0.02]], doors: [1.27, 2.3, 3.24], rim: [5, 0.34, 0.2, 0.17],
    face: { plate: 0.42, black: [[[0, 0.555], [0.4, 0.575], [0.47, 0.64], [0.44, 0.69], [0, 0.705]], [[0, 0.24], [0.52, 0.24], [0.46, 0.36], [0, 0.36]]], chrome: [[[[0, 0.632], [0.44, 0.63]], 0.012]],
      lamp: { lens: [[0.44, 0.665], [0.6, 0.735], [0.82, 0.775], [1.1, 0.8], [1.02, 0.725], [0.84, 0.665], [0.6, 0.635]], eyes: [[0.62, 0.685, 0.042], [0.78, 0.71, 0.045]], drl: [[0.96, 0.765], [0.9, 0.7], [0.84, 0.65], [0.8, 0.6], [0.66, 0.6]] } },
    back: { win: [3.63, 3.85], plate: 0.72, shut: 0.6, lamp: { lens: [[0.46, 0.9], [0.5, 0.985], [0.8, 1.0], [1.08, 0.995], [1.1, 0.93], [0.9, 0.85], [0.68, 0.845]], glow: [[[[0.52, 0.915], [0.62, 0.965], [1.05, 0.975]], 0.022], [[[0.7, 0.875], [0.86, 0.88], [1.05, 0.94]], 0.022]], white: [0.66, 0.905, 0.12, 0.022], amber: [0.82, 0.91, 0.12, 0.022] } } } },
  { name: "Peugeot 208", W: 1.75, L: 4.06, wheel: [0.86, 3.4], r: 0.31, modern: true, cols: [WHITE, BLACK, GREY, DGREY, 0xc9a227, 0x2a4f8c, SILVER], body: {
    top: [[0, 0.58], [0.025, 0.7], [0.08, 0.79], [0.2, 0.845], [0.6, 0.905], [1.05, 0.955], [1.14, 0.975], [1.55, 1.2], [1.95, 1.375], [2.15, 1.42], [2.5, 1.43], [3.0, 1.415], [3.4, 1.38], [3.6, 1.345], [3.69, 1.26], [3.84, 1.09], [3.92, 1.0], [3.98, 0.94], [4.03, 0.8], [4.06, 0.6]],
    belt: [[0, 0.66], [0.3, 0.81], [0.9, 0.885], [1.3, 0.925], [2.4, 0.965], [3.1, 1.0], [3.5, 1.03], [3.75, 1.03], [4.06, 0.98]], cowl: 1.14, head: 1.98, rend: 3.58, tum: 0.5, dlo: [1.46, 3.16, 3.34], pillars: [[2.32, 0.045, -0.02]], doors: [1.29, 2.32, 3.22], strip: 1, rim: [5, 0.42, 0.34, 0, "#8f9498"],
    face: { plate: 0.4, black: [[[0, 0.42], [0.46, 0.43], [0.54, 0.56], [0.42, 0.69], [0, 0.7]], [[0, 0.24], [0.56, 0.24], [0.5, 0.33], [0, 0.34]]], chrome: [[[[0, 0.695], [0.42, 0.685], [0.54, 0.56]], 0.01]],
      lamp: { lens: [[0.5, 0.67], [0.56, 0.755], [0.82, 0.79], [1.06, 0.805], [1.0, 0.725], [0.78, 0.675]], eyes: [[0.64, 0.715, 0.036], [0.76, 0.728, 0.036], [0.88, 0.745, 0.036]], drl: [[0.79, 0.665], [0.755, 0.56], [0.735, 0.4]], drlW: 0.03 } },
    back: { win: [3.63, 3.83], plate: 0.5, shut: 0.63, gloss: [[[0, 0.82], [0.62, 0.82], [0.62, 0.95], [0, 0.95]]], lamp: { base: "#1c0405", lens: [[0.6, 0.815], [0.6, 0.955], [0.84, 0.97], [1.07, 0.975], [1.05, 0.86], [0.86, 0.815]], glow: [[[[0.69, 0.925], [0.665, 0.85]], 0.026], [[[0.8, 0.935], [0.775, 0.85]], 0.026], [[[0.91, 0.94], [0.885, 0.86]], 0.026]], white: [0.96, 0.89, 0.07, 0.03] } } } },
  { name: "Citroën C3", W: 1.75, L: 3.99, wheel: [0.8, 3.34], r: 0.31, modern: true, cols: [WHITE, 0xd8d2c4, GREY, 0x9c2a22, NAVY, 0x5d7f9a, BLACK], body: {
    top: [[0, 0.62], [0.02, 0.76], [0.07, 0.86], [0.18, 0.91], [0.55, 0.96], [0.95, 0.99], [1.03, 1.01], [1.4, 1.22], [1.8, 1.42], [2.0, 1.465], [2.4, 1.475], [2.9, 1.465], [3.35, 1.435], [3.6, 1.395], [3.68, 1.31], [3.81, 1.13], [3.88, 1.04], [3.93, 0.97], [3.965, 0.83], [3.99, 0.62]],
    belt: [[0, 0.7], [0.3, 0.87], [0.9, 0.94], [1.2, 0.965], [2.4, 0.985], [3.1, 1.01], [3.5, 1.04], [3.75, 1.05], [3.99, 1.0]], cowl: 1.03, head: 1.84, rend: 3.58, nose: [0.64, 0.5], tum: 0.46, dlo: [1.32, 3.28, 3.34], pillars: [[2.22, 0.045, -0.02]], doors: [1.2, 2.22, 3.18], clad: 0.1, pads: true, rim: [7, 0.24, 0.15],
    face: { plate: 0.44, black: [[[0, 0.55], [0.44, 0.55], [0.5, 0.64], [0.44, 0.7], [0, 0.7]], [[0, 0.24], [0.6, 0.24], [0.5, 0.36], [0, 0.36]]], chrome: [[[[0, 0.79], [0.3, 0.8], [0.6, 0.825], [0.94, 0.86]], 0.014], [[[0, 0.74], [0.32, 0.745], [0.56, 0.755], [0.62, 0.8]], 0.014]],
      lamp: { lens: [[0.56, 0.56], [0.55, 0.67], [0.62, 0.705], [0.86, 0.71], [0.93, 0.65], [0.88, 0.555], [0.7, 0.535]], eyes: [[0.67, 0.625, 0.055], [0.81, 0.63, 0.05]], drl: [[0.62, 0.8], [0.8, 0.82], [0.98, 0.85]], drlW: 0.032 }, fog: [[0.78, 0.4, 0.045]] },
    back: { win: [3.63, 3.81], plate: 0.76, shut: 0.62, lamp: { lens: [[0.6, 0.86], [0.6, 1.0], [0.66, 1.03], [1.02, 1.03], [1.05, 0.96], [1.02, 0.86], [0.8, 0.84]], glow: [[oval(0.73, 0.945, 0.075, 0.05).concat([[0.655, 0.945]]), 0.018], [oval(0.91, 0.95, 0.075, 0.05).concat([[0.835, 0.95]]), 0.018]], white: [0.7, 0.93, 0.06, 0.03] } } } },
  { name: "Renault Twingo", W: 1.65, L: 3.62, wheel: [0.6, 3.09], r: 0.3, modern: true, cols: [WHITE, 0xd6b62a, 0x3a6fb0, 0xb02a26, GREY, BLACK], body: {
    top: [[0, 0.58], [0.03, 0.72], [0.1, 0.82], [0.22, 0.885], [0.5, 0.96], [0.72, 1.0], [0.8, 1.02], [1.1, 1.25], [1.4, 1.47], [1.6, 1.535], [2.0, 1.555], [2.6, 1.545], [3.0, 1.52], [3.24, 1.48], [3.31, 1.39], [3.45, 1.14], [3.53, 1.03], [3.58, 0.94], [3.605, 0.8], [3.62, 0.62]],
    belt: [[0, 0.66], [0.3, 0.86], [0.7, 0.94], [1.0, 0.965], [2.0, 0.98], [2.6, 1.0], [3.1, 1.06], [3.4, 1.08], [3.62, 1.0]], cowl: 0.8, head: 1.46, rend: 3.22, nose: [0.55, 0.5], tum: 0.42, dlo: [1.06, 2.76, 2.98], pillars: [[1.98, 0.045, -0.02]], doors: [0.98, 1.98, 2.86], hidden: true, rim: [8, 0.2, 0.14],
    face: { plate: 0.42, black: [[[0, 0.24], [0.6, 0.24], [0.52, 0.36], [0, 0.36]]], gloss: [[[0, 0.63], [0.4, 0.645], [0.44, 0.7], [0, 0.7]]], lamp: { lens: oval(0.62, 0.7, 0.17, 0.085), eyes: [[0.6, 0.7, 0.07]], drl: [[0.62, 0.44], [0.8, 0.45]], drlW: 0.04 } },
    back: { win: [3.27, 3.47], plate: 0.5, shut: 0.6, lamp: { lens: [[0.6, 0.86], [0.6, 1.0], [0.68, 1.03], [0.98, 1.02], [1.02, 0.95], [0.98, 0.85], [0.7, 0.83]], glow: [[[[0.66, 0.9], [0.66, 0.98], [0.94, 0.98], [0.94, 0.9], [0.66, 0.9]], 0.02]], white: [0.74, 0.92, 0.12, 0.04] } } } },
  { name: "Volkswagen Golf", W: 1.79, L: 4.28, wheel: [0.88, 3.5], r: 0.32, modern: true, cols: [WHITE, BLACK, DGREY, SILVER, NAVY, GREY], body: {
    top: [[0, 0.56], [0.025, 0.67], [0.08, 0.745], [0.2, 0.8], [0.6, 0.885], [1.1, 0.96], [1.2, 0.98], [1.6, 1.19], [2.0, 1.385], [2.2, 1.435], [2.6, 1.455], [3.1, 1.45], [3.55, 1.42], [3.82, 1.38], [3.9, 1.3], [4.05, 1.13], [4.14, 1.03], [4.21, 0.95], [4.255, 0.82], [4.28, 0.62]],
    belt: [[0, 0.64], [0.3, 0.77], [0.9, 0.87], [1.4, 0.92], [2.5, 0.955], [3.2, 0.975], [3.7, 1.0], [4.0, 1.02], [4.28, 0.97]], cowl: 1.2, head: 2.04, rend: 3.8, tum: 0.5, dlo: [1.54, 3.32, 3.54], pillars: [[2.4, 0.05, -0.03]], doors: [1.34, 2.4, 3.3], strip: 1, rim: [5, 0.3, 0.17, 0.2],
    face: { plate: 0.42, black: [[[0, 0.645], [0.46, 0.645], [0.46, 0.7], [0, 0.705]], [[0, 0.25], [0.62, 0.26], [0.7, 0.35], [0.5, 0.375], [0, 0.375]]], chrome: [[[[0, 0.672], [0.46, 0.672]], 0.01]],
      lamp: { lens: [[0.47, 0.63], [0.47, 0.715], [0.8, 0.745], [1.08, 0.775], [1.03, 0.69], [0.86, 0.635]], eyes: [[0.62, 0.675, 0.04], [0.79, 0.688, 0.042]], drl: [[0.5, 0.645], [0.7, 0.642], [0.86, 0.655], [0.96, 0.72]], drlW: 0.016 } },
    back: { win: [3.85, 4.05], plate: 0.76, shut: 0.6, lamp: { lens: [[0.5, 0.87], [0.52, 0.99], [0.8, 1.0], [1.08, 1.0], [1.09, 0.9], [0.92, 0.86]], glow: [[[[0.57, 0.965], [0.57, 0.895], [0.74, 0.89]], 0.022], [[[0.82, 0.97], [0.82, 0.895], [1.04, 0.92]], 0.022]], white: [0.62, 0.93, 0.13, 0.025] } } } },
  { name: "Tesla Model 3", W: 1.85, L: 4.69, wheel: [0.84, 3.715], r: 0.335, modern: true, cols: [WHITE, BLACK, BLACK, GREY, 0x1d3a7a, 0x9e1a20], body: {
    top: [[0, 0.5], [0.03, 0.61], [0.09, 0.69], [0.22, 0.745], [0.6, 0.82], [1.05, 0.89], [1.14, 0.91], [1.6, 1.16], [2.05, 1.36], [2.3, 1.425], [2.6, 1.443], [3.0, 1.42], [3.4, 1.335], [3.8, 1.2], [4.1, 1.09], [4.25, 1.065], [4.5, 1.06], [4.57, 1.045], [4.62, 0.96], [4.66, 0.82], [4.69, 0.6]],
    belt: [[0, 0.58], [0.3, 0.72], [0.9, 0.82], [1.4, 0.87], [2.5, 0.92], [3.4, 0.965], [4.0, 0.995], [4.4, 1.0], [4.69, 0.96]], cowl: 1.14, head: 2.12, rend: 3.2, crear: 0.14, rearTop: [3.24, 4.08], glassRoof: true, far: [3.8, 4.2], nose: [0.58, 0.6], tail: [0.72, 0.42], tum: 0.54, sill: 0.18, dlo: [1.5, 3.74, 3.5], pillars: [[2.42, 0.045, -0.02], [3.36, 0.012, 0.12]], doors: [1.34, 2.42, 3.36], blackHandle: true, rim: [10, 0.18, 0.1, 0, "#6f7376"],
    face: { plate: 0.42, black: [[[0, 0.235], [0.6, 0.24], [0.66, 0.32], [0, 0.33]]], lamp: { lens: [[0.52, 0.605], [0.62, 0.665], [0.86, 0.715], [1.13, 0.745], [1.04, 0.665], [0.84, 0.61]], eyes: [[0.68, 0.645, 0.034], [0.84, 0.67, 0.034]], drl: [[0.56, 0.612], [0.82, 0.622], [1.0, 0.67], [1.08, 0.72]], drlW: 0.014 } },
    back: { plate: 0.78, shut: 0.68, lamp: { lens: [[0.52, 0.865], [0.52, 0.955], [0.8, 0.985], [1.12, 0.985], [1.13, 0.94], [0.94, 0.86]], glow: [[[[0.56, 0.93], [0.8, 0.96], [1.08, 0.965], [0.96, 0.885], [0.74, 0.88]], 0.018]], white: [0.6, 0.888, 0.1, 0.022], amber: [0.78, 0.91, 0.12, 0.02] } } } },
  { name: "Peugeot 2008", W: 1.82, L: 4.3, wheel: [0.86, 3.46], r: 0.34, modern: true, cols: [WHITE, GREY, BLACK, DGREY, 0x2c4a7c, SILVER], body: {
    top: [[0, 0.66], [0.02, 0.8], [0.06, 0.895], [0.16, 0.945], [0.6, 1.0], [1.03, 1.035], [1.12, 1.055], [1.5, 1.28], [1.88, 1.48], [2.08, 1.53], [2.5, 1.545], [3.1, 1.535], [3.6, 1.51], [3.84, 1.47], [3.92, 1.38], [4.06, 1.18], [4.15, 1.08], [4.22, 1.0], [4.265, 0.86], [4.3, 0.66]],
    belt: [[0, 0.74], [0.3, 0.9], [0.9, 0.97], [1.3, 1.005], [2.4, 1.035], [3.1, 1.06], [3.6, 1.09], [4.0, 1.1], [4.3, 1.04]], cowl: 1.12, head: 1.92, rend: 3.82, sill: 0.27, nose: [0.64, 0.5], tum: 0.46, dlo: [1.42, 3.28, 3.5], pillars: [[2.34, 0.05, -0.02]], doors: [1.32, 2.34, 3.28], clad: 0.12, strip: 1, rim: [5, 0.44, 0.38, 0, "#8a8e92"],
    face: { plate: 0.45, black: [[[0, 0.5], [0.5, 0.51], [0.58, 0.66], [0.48, 0.8], [0, 0.81]], [[0, 0.3], [0.62, 0.3], [0.56, 0.4], [0, 0.41]]],
      lamp: { lens: [[0.55, 0.79], [0.6, 0.86], [0.84, 0.89], [1.08, 0.9], [1.03, 0.82], [0.82, 0.785]], eyes: [[0.68, 0.825, 0.034], [0.8, 0.836, 0.034], [0.92, 0.85, 0.034]], drl: [[0.82, 0.775], [0.79, 0.66], [0.77, 0.48]], drlW: 0.03 } },
    back: { win: [3.87, 4.07], plate: 0.6, shut: 0.72, apron: 0.24, gloss: [[[0, 0.9], [0.62, 0.9], [0.62, 1.03], [0, 1.03]]], lamp: { base: "#1c0405", lens: [[0.6, 0.895], [0.6, 1.035], [0.84, 1.05], [1.08, 1.055], [1.06, 0.94], [0.86, 0.895]], glow: [[[[0.69, 1.005], [0.665, 0.93]], 0.026], [[[0.8, 1.015], [0.775, 0.93]], 0.026], [[[0.91, 1.02], [0.885, 0.94]], 0.026]], white: [0.96, 0.97, 0.07, 0.03] } } } },
  { name: "Renault Kangoo", W: 1.86, L: 4.43, wheel: [0.84, 3.56], r: 0.32, modern: true, van: 2.15, cols: [WHITE, WHITE, WHITE, 0xd9dbdc, GREY], body: {
    top: [[0, 0.62], [0.03, 0.78], [0.1, 0.89], [0.25, 0.97], [0.6, 1.06], [0.88, 1.11], [0.95, 1.13], [1.25, 1.42], [1.6, 1.71], [1.8, 1.785], [2.2, 1.815], [3.4, 1.82], [4.2, 1.8], [4.3, 1.785], [4.34, 1.7], [4.385, 1.3], [4.41, 1.0], [4.43, 0.66]],
    belt: [[0, 0.7], [0.3, 0.91], [0.8, 1.02], [1.1, 1.05], [2.4, 1.07], [4.0, 1.09], [4.43, 1.06]], cowl: 0.95, head: 1.68, rend: 4.29, crear: 0.03, sill: 0.24, tail: [0.88, 0.2], far: [4.2], tum: 0.17, dlo: [1.22, 2.02, 2.05], pillars: [], doors: [1.16, 2.12, 3.1], blackMirror: true, blackHandle: true, rim: [9, 0.13, 0.13, 0, "#8a8d90", true],
    face: { plate: 0.44, black: [[[0, 0.62], [0.46, 0.64], [0.4, 0.75], [0, 0.77]], [[0, 0.24], [1.3, 0.24], [1.3, 0.4], [0.6, 0.52], [0, 0.52]]], lamp: { lens: [[0.48, 0.67], [0.56, 0.82], [0.8, 0.9], [1.02, 0.94], [1.0, 0.8], [0.88, 0.69], [0.66, 0.64]], eyes: [[0.68, 0.75, 0.072], [0.86, 0.79, 0.05]], amber: [0.92, 0.84, 0.1, 0.06] }, fog: [[0.78, 0.38, 0.045]] },
    back: { win: [4.33, 4.385], plate: 0.72, shut: 0.52, apron: 0.28, lamp: { lens: [[0.82, 0.78], [0.82, 1.32], [0.92, 1.36], [1.02, 1.34], [1.02, 0.78]], glow: [[[[0.91, 1.12], [0.91, 1.28]], 0.09], [[[0.91, 0.84], [0.91, 0.9]], 0.07]], white: [0.84, 1.0, 0.16, 0.05], amber: [0.84, 0.94, 0.16, 0.05] } } } },
  { name: "Smart Fortwo", W: 1.66, L: 2.7, wheel: [0.44, 2.31], r: 0.3, modern: true, cols: [WHITE, BLACK, SILVER, 0xb02a26, GREY], body: {
    top: [[0, 0.62], [0.02, 0.78], [0.07, 0.87], [0.2, 0.93], [0.5, 1.0], [0.6, 1.02], [0.9, 1.26], [1.2, 1.46], [1.4, 1.53], [1.7, 1.55], [2.1, 1.545], [2.34, 1.51], [2.42, 1.47], [2.5, 1.26], [2.56, 1.08], [2.62, 0.96], [2.67, 0.82], [2.7, 0.62]],
    belt: [[0, 0.7], [0.2, 0.89], [0.6, 0.95], [0.9, 0.965], [2.0, 1.0], [2.4, 1.05], [2.7, 1.0]], cowl: 0.6, head: 1.27, rend: 2.38, nose: [0.62, 0.42], tail: [0.78, 0.3], far: [2.52], tum: 0.4, dlo: [0.86, 1.78, 1.9], pillars: [], doors: [0.86, 1.9, 1.9], cell: "#5d6165", mirror: 0.98, rim: [8, 0.22, 0.13],
    face: { plate: 0.38, black: [[[0, 0.44], [0.56, 0.45], [0.62, 0.55], [0.56, 0.6], [0, 0.6]], [[0, 0.24], [0.6, 0.24], [0.5, 0.32], [0, 0.32]]], lamp: { lens: [[0.55, 0.68], [0.55, 0.78], [0.62, 0.82], [0.84, 0.84], [0.93, 0.8], [0.9, 0.7], [0.8, 0.66]], eyes: [[0.7, 0.745, 0.065]], drl: [[0.59, 0.77], [0.59, 0.69], [0.72, 0.675]], drlW: 0.02 } },
    back: { win: [2.43, 2.56], plate: 0.56, shut: 0.68, lamp: { lens: [[0.62, 0.82], [0.62, 0.97], [0.68, 1.0], [0.92, 1.0], [0.96, 0.95], [0.94, 0.84], [0.86, 0.81]], glow: [[[[0.68, 0.86], [0.68, 0.95], [0.88, 0.95], [0.88, 0.86], [0.68, 0.86]], 0.026]], white: [0.75, 0.885, 0.07, 0.035] } } } },
];

// A small cab-forward street-washing truck of the City of Paris (traffic.js runs two at dawn). [Unverified] proportions from
// memory of the compact washers used in Paris: about 4.8 x 2.0 x 2.45 m, white, with a water tank behind the cab.
export const WASHER = { name: "Street washer", W: 2.0, wheel: [1.05, 3.9], r: 0.42, modern: true, van: 1.55, cols: [0xeceeec],
  st: [[0, 0.5, 1.15, 1.15, 0.92], [0.08, 0.42, 1.25, 2.2, 0.98, 0.9], [0.35, 0.42, 1.25, 2.45, 1.0, 0.95], [1.5, 0.42, 1.25, 2.45, 1.0, 0.95], [1.6, 0.55, 1.3, 2.25, 1.0, 0.97], [4.7, 0.55, 1.3, 2.25, 1.0, 0.97], [4.8, 0.6, 1.25, 2.15, 0.96, 0.92]] };

const GLASS = [0.045, 0.06, 0.075], TYRE = [0.03, 0.03, 0.032], CHROME = [0.78, 0.79, 0.8], LAMP = [1.0, 0.82, 0.3], TAIL = [0.55, 0.04, 0.03], DARK = [0.06, 0.06, 0.065];
const LED = [0.92, 0.94, 0.97], PLASTIC = [0.07, 0.075, 0.08], ALLOY = [0.26, 0.27, 0.285], PLATE = [0.86, 0.86, 0.84];

class Buf {
  constructor() { this.p = []; this.c = []; this.i = []; }
  v(x, y, z, col) { this.p.push(x, y, z); this.c.push(col[0], col[1], col[2]); return this.p.length / 3 - 1; }
  quad(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
  face(A, B, C, D, col) { this.quad(this.v(...A, col), this.v(...B, col), this.v(...C, col), this.v(...D, col)); }
  box(x0, x1, y0, y1, z0, z1, col) {
    const P = (x, y, z) => [x, y, z];
    this.face(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), col); this.face(P(x1, y0, z0), P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), col);
    this.face(P(x1, y0, z1), P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), col); this.face(P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), P(x0, y1, z0), col);
    this.face(P(x0, y1, z1), P(x1, y1, z1), P(x1, y1, z0), P(x0, y1, z0), col);
  }
  geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  }
}

// How to draw one model. Today's cars come from car-body.js: `near` and `glass` for cars close to the camera, `far` for the rest.
// The 1976 set and the street washer are the older, simpler kind below: `body` (paint) and `trim`.
export function buildModel(m) {
  if (m.body) { const near = buildBody(m, MODELS.indexOf(m), true), far = buildBody(m, MODELS.indexOf(m), false); return { near: near.geometry, glass: near.glass, far: far.geometry, L: m.L, W: m.W, name: m.name, cols: m.cols, modern: true, spec: m, F: near.F }; }
  const body = new Buf(), trim = new Buf(), one = [1, 1, 1], st = m.st, L = st[st.length - 1][0], Z = (s) => -L / 2 + s; // nose at -Z
  const cab = (s) => s[3] > s[2] + 0.05;
  for (const sd of [-1, 1]) {
    // lower flank (shared vertices along the length for smooth shading)
    let prev = null;
    for (const s of st) { const cur = [body.v(sd * s[4] * 0.93, s[1], Z(s[0]), one), body.v(sd * s[4], s[2] - 0.12, Z(s[0]), one), body.v(sd * s[4], s[2], Z(s[0]), one)];
      if (prev) for (let k = 0; k < 2; k++) sd > 0 ? body.quad(prev[k], cur[k], cur[k + 1], prev[k + 1]) : body.quad(cur[k], prev[k], prev[k + 1], cur[k + 1]);
      prev = cur; }
    // side windows and pillars
    for (let i = 0; i < st.length - 1; i++) {
      const a = st[i], b = st[i + 1]; if (!cab(a) && !cab(b)) continue;
      const wa = cab(a) ? a[5] : a[4], wb = cab(b) ? b[5] : b[4];
      const A = [sd * a[4], a[2], Z(a[0])], B = [sd * b[4], b[2], Z(b[0])], C = [sd * wb, b[3], Z(b[0])], Dd = [sd * wa, a[3], Z(a[0])];
      const solid = m.van && a[0] > (m.van === true ? 1.2 : m.van), t = solid ? body : trim, col = solid ? one : GLASS;
      sd > 0 ? t.face(A, B, C, Dd, col) : t.face(B, A, Dd, C, col);
      if (!solid && cab(b)) { // pillar at station b
        const e = 0.012, w = 0.055, P0 = [sd * (b[4] + e), b[2], Z(b[0]) - w], P1 = [sd * (b[4] + e), b[2], Z(b[0]) + w], P2 = [sd * (wb + e), b[3], Z(b[0]) + w], P3 = [sd * (wb + e), b[3], Z(b[0]) - w];
        sd > 0 ? body.face(P0, P1, P2, P3, one) : body.face(P1, P0, P3, P2, one);
      }
      if (!solid) { const e = 0.012, y0 = b[3] - 0.07, P0 = [sd * (wa + e), a[3] - 0.07, Z(a[0])], P1 = [sd * (wb + e), y0, Z(b[0])], P2 = [sd * wb, b[3], Z(b[0])], P3 = [sd * wa, a[3], Z(a[0])]; if (cab(a) && cab(b)) sd > 0 ? body.face(P0, P1, P2, P3, one) : body.face(P1, P0, P3, P2, one); } // roof rail
    }
  }
  // top surfaces: bonnet, windscreen, roof, rear window, boot
  let prev = null, prevS = null;
  for (const s of st) {
    const w = cab(s) ? s[5] : s[4], cur = [[-w, s[3], Z(s[0])], [w, s[3], Z(s[0])]];
    if (prev) {
      const glass = cab(s) !== cab(prevS) || (cab(s) && cab(prevS) && Math.abs(s[3] - prevS[3]) > 0.22), t = glass && !(m.van && s[0] > (m.van === true ? 1.2 : m.van)) ? trim : body;
      t.face(prev[1], prev[0], cur[0], cur[1], glass && t === trim ? GLASS : one);
    }
    prev = cur; prevS = s;
  }
  // nose and tail panels
  { const a = st[0], b = st[st.length - 1];
    body.face([-a[4], a[1], Z(0)], [a[4], a[1], Z(0)], [a[4], a[3], Z(0)], [-a[4], a[3], Z(0)], one);
    body.face([b[4], b[1], Z(L)], [-b[4], b[1], Z(L)], [-(cab(b) ? b[5] : b[4]), b[3], Z(L)], [cab(b) ? b[5] : b[4], b[3], Z(L)], one);
    // bumpers, lamps
    const hw = m.W / 2, mod = !!m.modern, bump = mod ? PLASTIC : CHROME;
    // today: black plastic lower grille and diffuser, slim LED lamps, white EU plates; 1976: chrome bumpers, round yellow lamps, black plates
    trim.box(-hw * (mod ? 0.8 : 0.96), hw * (mod ? 0.8 : 0.96), a[1] - 0.02, a[1] + (mod ? 0.16 : 0.1), Z(0) - (mod ? 0.02 : 0.07), Z(0) + 0.02, bump);
    trim.box(-hw * (mod ? 0.8 : 0.96), hw * (mod ? 0.8 : 0.96), b[1] - 0.02, b[1] + (mod ? 0.12 : 0.1), Z(L) - 0.02, Z(L) + (mod ? 0.02 : 0.07), bump);
    for (const sd of [-1, 1]) {
      const hx = sd * a[4] * (mod ? 0.66 : 0.72), hy = mod ? a[2] - 0.08 : Math.min(a[2] - 0.1, a[1] + 0.26), lw = mod ? 0.16 : 0.09, lh = mod ? 0.045 : 0.08;
      trim.box(hx - lw, hx + lw, hy - lh, hy + lh, Z(0) - 0.03, Z(0) + 0.02, mod ? LED : LAMP);
      const tx = sd * b[4] * (mod ? 0.74 : 0.8), ty = mod ? b[2] - 0.06 : Math.min(b[2] - 0.08, b[1] + 0.28), tw = mod ? 0.15 : 0.09, th = mod ? 0.05 : 0.07;
      trim.box(tx - tw, tx + tw, ty - th, ty + th, Z(L) - 0.02, Z(L) + 0.03, TAIL);
    }
    const pl = mod ? PLATE : DARK, py = mod ? a[1] + 0.2 : a[1] + 0.02, qy = mod ? b[1] + 0.3 : b[1] + 0.02;
    trim.box(-0.26, 0.26, py, py + 0.11, Z(0) - 0.045, Z(0) - 0.03, pl);
    trim.box(-0.26, 0.26, qy, qy + 0.11, Z(L) + 0.03, Z(L) + 0.045, pl);
    if (mod) { // the blue EU band on the left of each plate as seen from outside (front: +x, rear: -x)
      const BLUE = [0.05, 0.12, 0.45];
      trim.box(0.21, 0.26, py, py + 0.11, Z(0) - 0.05, Z(0) - 0.044, BLUE); trim.box(-0.26, -0.21, qy, qy + 0.11, Z(L) + 0.044, Z(L) + 0.05, BLUE);
    }
  }
  // underside shadow box and wheels
  trim.box(-m.W / 2 + 0.12, m.W / 2 - 0.12, 0.16, st[1][1] + 0.05, Z(0.2), Z(L - 0.2), DARK);
  for (const s of m.wheel) for (const sd of [-1, 1]) {
    const N = 12, x0 = sd * (m.W / 2 - 0.2), x1 = sd * (m.W / 2 - 0.02), ring = [];
    for (let k = 0; k < N; k++) { const an = (k / N) * Math.PI * 2; ring.push([Math.cos(an) * m.r + m.r, Math.sin(an) * m.r + Z(s)]); }
    const rim = m.modern ? ALLOY : CHROME, hub = trim.v(x1, m.r, Z(s), rim);
    for (let k = 0; k < N; k++) {
      const a = ring[k], b = ring[(k + 1) % N];
      const q = [[x0, a[0], a[1]], [x0, b[0], b[1]], [x1, b[0], b[1]], [x1, a[0], a[1]]];
      sd > 0 ? trim.face(q[0], q[1], q[2], q[3], TYRE) : trim.face(q[1], q[0], q[3], q[2], TYRE);
      const kr = m.modern ? 0.68 : 0.55, va = trim.v(x1, (a[0] - m.r) * kr + m.r, (a[1] - Z(s)) * kr + Z(s), rim), vb = trim.v(x1, (b[0] - m.r) * kr + m.r, (b[1] - Z(s)) * kr + Z(s), rim);
      sd > 0 ? trim.i.push(hub, va, vb) : trim.i.push(hub, vb, va);
      const ta = trim.v(x1, a[0], a[1], TYRE), tb = trim.v(x1, b[0], b[1], TYRE), ua = trim.v(x1, (a[0] - m.r) * kr + m.r, (a[1] - Z(s)) * kr + Z(s), TYRE), ub = trim.v(x1, (b[0] - m.r) * kr + m.r, (b[1] - Z(s)) * kr + Z(s), TYRE);
      sd > 0 ? trim.i.push(ua, ta, tb, ua, tb, ub) : trim.i.push(ua, tb, ta, ua, ub, tb);
    }
  }
  return { body: body.geometry(), trim: trim.geometry(), L, W: m.W, name: m.name, cols: m.cols, nose: st[0], tail: st[st.length - 1], modern: !!m.modern };
}

export function carMaterials() {
  return {
    ...bodyMaterials(carAtlas(MODELS)), ground: groundShadow(), // near, far, glass; the dark patch on the road
    paint: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.34, metalness: 0.25, envMapIntensity: 1.3, side: THREE.DoubleSide }),
    trim: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.35, envMapIntensity: 1.4, side: THREE.DoubleSide }),
    lamp: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.5, 0.9) }), // 1976: selective yellow, bright enough to bloom
    led: new THREE.MeshBasicMaterial({ color: new THREE.Color(3.0, 3.1, 3.4), side: THREE.DoubleSide }), // today: white LED
    tail: new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 0.08, 0.05), side: THREE.DoubleSide }),
  };
}

// A single moving car (traffic), with lit lamps.
export function carMesh(model, color, mats) {
  if (!model.near) return oldCarMesh(model, color, mats);
  const g = new THREE.LOD(), one = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4()); m.setColorAt(0, new THREE.Color(color)); return m; }; // instances of one, so that they share the parked cars' shaders
  const near = new THREE.Group(), nb = one(model.near, mats.near), far = one(model.far, mats.far); near.add(nb, one(model.glass, mats.glass));
  for (const m of [nb, far]) m.castShadow = m.receiveShadow = true;
  const { F } = model, Z = (s) => s - model.L / 2, lamp = (line, rear) => { // a lit strip laid just in front of the drawn one
    const pts = line.map(([u, y]) => { let lo = 0, hi = 0.5; for (let k = 0; k < 24; k++) { const d = (lo + hi) / 2, s = rear ? model.L - d : d; F.U(s, F.hw(s), rear) < u ? (lo = d) : (hi = d); } let d = hi; while (d < 0.5 && F.topY(rear ? model.L - d : d, 0) < y + 0.01) d += 0.005; const s = rear ? model.L - d : d; return new THREE.Vector3(Math.min(u, F.hw(s) * 0.972), y, Z(s) + (rear ? 0.012 : -0.012)); });
    return pts;
  };
  const strip = (pts, w) => { const p = new THREE.CurvePath(); for (let i = 1; i < pts.length; i++) p.add(new THREE.LineCurve3(pts[i - 1], pts[i])); return new THREE.TubeGeometry(p, pts.length * 3, w, 5); };
  const f = model.spec.body.face.lamp, b = model.spec.body.back.lamp, head = f.drl || [[f.eyes[0][0] - 0.05, f.eyes[0][1]], [f.eyes[0][0] + 0.06, f.eyes[0][1]]];
  const both = (gs) => mergeGeometries(gs.flatMap((q) => [q, q.clone().scale(-1, 1, 1)])), lamps = [new THREE.Mesh(both([strip(lamp(head, false), (f.drlW || 0.022) * 0.5)]), mats.led), new THREE.Mesh(both(b.glow.map(([pts, w]) => strip(lamp(pts, true), Math.min(w, 0.03) * 0.5))), mats.tail)];
  const all = new THREE.Group(); g.addLevel(near, 0); g.addLevel(far, 45, 0.1); all.add(g, ...lamps, underneath(model, mats));
  return all;
}
function underneath(model, { ground }) { const m = new THREE.Mesh(ground.geo, ground.mat); m.scale.set(model.W + 0.7, 1, model.L + 0.6); m.position.y = 0.03; m.renderOrder = -1; return m; }
function oldCarMesh(model, color, mats) {
  const g = new THREE.Group();
  const paint = mats.paint.clone(); paint.color.setHex(color);
  const b = new THREE.Mesh(model.body, paint), t = new THREE.Mesh(model.trim, mats.trim);
  b.castShadow = t.castShadow = true; b.receiveShadow = true;
  g.add(b, t);
  const n = model.nose, tt = model.tail, lg = new THREE.SphereGeometry(0.085, 8, 6);
  for (const sd of [-1, 1]) {
    if (model.modern) { // slim LED strips
      const h = new THREE.Mesh(lg, mats.led); h.scale.set(1.9, 0.55, 0.4); h.position.set(sd * n[4] * 0.66, n[2] - 0.08, -model.L / 2 - 0.035); g.add(h);
      const tl = new THREE.Mesh(lg, mats.tail); tl.scale.set(1.8, 0.6, 0.4); tl.position.set(sd * tt[4] * 0.74, tt[2] - 0.06, model.L / 2 + 0.035); g.add(tl);
      continue;
    }
    const h = new THREE.Mesh(lg, mats.lamp); h.position.set(sd * n[4] * 0.72, Math.min(n[2] - 0.1, n[1] + 0.26), -model.L / 2 - 0.03); g.add(h);
    const tl = new THREE.Mesh(lg, mats.tail); tl.scale.setScalar(0.8); tl.position.set(sd * n[4] * 0.9, n[1] + 0.3, model.L / 2 + 0.03); g.add(tl);
  }
  g.userData.paint = paint; g.add(underneath(model, mats));
  return g;
}
