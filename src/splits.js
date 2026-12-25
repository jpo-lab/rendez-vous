// Split times on Lelouch's route: a short note when passing Étoile, Concorde, Opéra and Pigalle.
// EVEN PACE, NOT LELOUCH'S REAL SPLITS. No sourced times of the film at these four places were at hand (December 2026), so the
// comparison is his 8:39 shared out evenly over the distance. The game calls it "the 8:39 pace". Once the real times are known,
// write them into PLACES as a third entry, in seconds, and they are used instead.
const PLACES = [["Étoile", "Place Charles de Gaulle"], ["Concorde", "Place de la Concorde"], ["Opéra", "Place de l'Opéra"], ["Pigalle", "Place Pigalle"]];

export function createSplits({ $, fmt, places, wpIdx, route, cum, goal }) {
  const total = cum[cum.length - 1];
  const gates = PLACES.map(([n, street, real]) => { const i = wpIdx[places.findIndex((p) => p.n === street)]; return { n, s: cum[i], x: route[i][0], z: route[i][1], par: real ?? (goal * cum[i]) / total, real: real !== undefined, t: null }; });
  return {
    gates, reset() { for (const g of gates) g.t = null; $("split").className = ""; },
    update(car, gd, t) {
      const s = total - gd.remaining;
      for (const g of gates) {
        if (g.t !== null || s < g.s || s > g.s + 250 || gd.off > 60 || Math.hypot(car.x - g.x, car.z - g.z) > 110) continue; // really there, not a jump of the guidance
        g.t = t; const d = t - g.par, el = $("split"), off = Math.abs(d) < 60 ? Math.abs(d).toFixed(1) + " s" : fmt(Math.abs(d));
        el.innerHTML = `<b>${g.n}</b> ${fmt(t)}<span>${off} ${d <= 0 ? "ahead of" : "behind"} ${g.real ? "Lelouch" : "the 8:39 pace"}</span>`;
        el.className = ""; void el.offsetWidth; el.className = d <= 0 ? "on good" : "on bad"; // starts the fade afresh
      }
    },
  };
}
