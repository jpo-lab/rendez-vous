// The map fills the trenches of underpasses the game does not have (tools/bake.mjs), but only up to 3 m beyond their surveyed outline. The height
// survey blurs a trench wider than that, which left holes along its edge: 3 m deep in the roadway of Quai des Tuileries at the Concorde.
// Here a point near such a ramp is raised when the ground is higher on both sides of it, up to the straight line between them. A bank, high on
// one side only, stays as it is. Only from Cours la Reine to the Concorde: elsewhere some of these hollows are real tunnel exits (Pont Neuf).
const HERE = [280, 900, 1050, 1420]; // x from, to, z from, to
// Where the deck of the Pont de la Concorde (34.7) meets the square, survey points under its end held the roadway down: 2 m deep on both sides.
const JOINT = { a: [719.5, 1325], b: [753, 1341.5], y: 34.67 }; // the end of the deck, west to east
const inJoint = (x, z) => { const dx = JOINT.b[0] - JOINT.a[0], dz = JOINT.b[1] - JOINT.a[1], L = Math.hypot(dx, dz), u = ((x - JOINT.a[0]) * dx + (z - JOINT.a[1]) * dz) / L, v = ((z - JOINT.a[1]) * dx - (x - JOINT.a[0]) * dz) / L; return u > 0 && u < L - 1.3 && v > -2 && v < 7; }; // v: towards the river
const REACH = 9, STEPS = [1, 2, 3, 4], DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]], LEAST = 0.15;
// height(x, z): what one drives on, bridges included; onBridge(x, z): no ground to raise there; sx, sz: spacing of the survey
export function fillRampDents(ramps, edit, height, onBridge, sx, sz) {
  edit(714, 758, 1320, 1348, (x, z, h) => (inJoint(x, z) ? Math.max(h, JOINT.y) : h));
  for (const ring of ramps) {
    const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    if (x0 < HERE[0] || x1 > HERE[1] || z0 < HERE[2] || z1 > HERE[3]) continue;
    const near = (x, z) => ring.some((a, i) => { const b = ring[(i + 1) % ring.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) < REACH; });
    for (let pass = 0; pass < 2; pass++) {
      const up = new Map();
      edit(x0 - REACH, x1 + REACH, z0 - REACH, z1 + REACH, (x, z, h) => {
        if (onBridge(x, z) || !near(x, z)) return h; let top = h;
        for (const [i, k] of DIRS) for (const a of STEPS) for (const b of STEPS) { if (a + b > 5) continue; const p = height(x - i * sx * a, z - k * sz * a), q = height(x + i * sx * b, z + k * sz * b); if (p > h + LEAST && q > h + LEAST) top = Math.max(top, (p * b + q * a) / (a + b)); }
        if (top > h + LEAST) up.set(x + "," + z, top); return h;
      });
      if (!up.size) break; edit(x0 - REACH, x1 + REACH, z0 - REACH, z1 + REACH, (x, z, h) => up.get(x + "," + z) ?? h);
    }
  }
}
