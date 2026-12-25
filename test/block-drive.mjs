// Check both named starts, the whole stretch and each closed gate.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { offlineGame } from "./offline.mjs";

const setups = {
  "voltaire-west": { starts: ["19 Quai Voltaire", "27 Quai Voltaire"], pass: 118, gateType: "arch" },
  "voltaire-east": { starts: ["1 Quai Voltaire", "7 Quai Voltaire"], pass: 113, gateType: "gate",
    roads: ["Quai Malaquais", "Quai Voltaire"], requiredGates: ["3 Quai Voltaire", "5 Quai Voltaire"] },
};
const name = process.argv[2] ?? "voltaire-west";
const setup = setups[name];
assert(setup, "Usage: node test/block-drive.mjs [voltaire-east|voltaire-west]");
const block = JSON.parse(readFileSync("src/surveyed.json"))[name] ?? [];
const gates = block.flatMap(({ a, b, no, ground }) =>
  ground.filter(g => g.type === setup.gateType).map(({ l, r }) => ({ a, b, no, s: (l + r) / 2 })));
if (name === "voltaire-west") assert.equal(gates.length, 2);
if (block.length) for (const no of setup.requiredGates ?? []) {
  assert(gates.some(gate => gate.no === no), "Missing surveyed gate at " + no);
}
if (!block.length) console.log(name, "Surveyed records pending. Checking the starts and drive passes.");

for (const [i, start] of setup.starts.entries()) {
  await offlineGame("high", async page => {
    await page.evaluate(n => window.__rdv.start(n), start);
    await page.waitForFunction(() => window.__rdv.game.state === "drive");
    const info = await page.evaluate(() => {
      const { car, game, world, traffic } = window.__rdv;
      for (const c of traffic.cars.splice(0)) c.mesh.visible = false;
      const { d, road } = world.nearestRoad(car.x, car.z, 30);
      return { mode: game.mode, label: game.startAt.label, widths: world.quayWidths,
        road: road.label, roadDistance: d, roadWidth: road.w };
    });
    assert.deepEqual([info.mode, info.label], ["free", start]);
    if (setup.roads) {
      assert.equal(info.road, setup.roads[i]);
      assert(info.roadDistance < info.roadWidth / 2, start + " spawns outside the carriageway");
    }
    for (const { a, b, no } of block) {
      assert(Math.abs(info.widths[no] - Math.hypot(a[0] - b[0], a[1] - b[1])) < 0.001, no);
    }

    const tests = [null, ...gates.filter((_, j) => j % setup.starts.length === i)];
    for (const gate of tests) {
      const result = await page.evaluate(async ({ gate, pass }) => {
        const { car, props } = window.__rdv;
        if (gate) {
          const { a, b, s } = gate;
          const dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
          const u = dx / len, v = dz / len, th = Math.atan2(v, u);
          Object.assign(car, { x: a[0] + s * u - 4.4 * v, z: a[1] + s * v + 4.4 * u, th, ph: th });
        }
        const { x, z } = car;
        Object.assign(car, { v: gate ? 12 : 23, crashes: 0, touch: "", steer: 0, shake: 0 });
        props.update(x, z, true);
        const since = performance.now(), run = () => Math.hypot(car.x - x, car.z - z);
        const distance = gate ? 5 : pass;
        while (!car.crashes && run() < distance && performance.now() - since < 12000) {
          await new Promise(resolve => requestAnimationFrame(resolve));
        }
        return { run: run(), crashes: car.crashes, contact: car.touch };
      }, { gate, pass: setup.pass });
      console.log(start, gate ? `${gate.no} gate at ${gate.s.toFixed(2)} m` : "pass", result);
      if (gate) assert(result.crashes && result.contact.startsWith("b @") && Math.abs(result.run - 2.3) < 0.22);
      else assert(result.run >= setup.pass && !result.crashes);
    }
  });
}
