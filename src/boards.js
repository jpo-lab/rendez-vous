// The two boards of best results, kept in the browser, and the name asked for when a drive makes it onto one.
// The rules changed on 24 December 2026 (rolling start, points on both, the pavement costs time), so both boards began anew.
// Older results stay stored, unread: rdv-board-*, rdv-board2-guided, rdv-board2-free, rdv-points-5min.
const KEY = { guided: "rdv-board3-route", free: "rdv-board3-free" };
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const some = (k, one, many = one + "s") => `${k} ${k === 1 ? one : many}`, minus = (p) => String(p).replace("-", "−");

export function createBoards({ $, show, store, fmt, goal }) {
  let pending = null;
  const load = (mode) => { try { const b = JSON.parse(store.get(KEY[mode], "[]")); return Array.isArray(b) ? b : []; } catch { return []; } };
  const ahead = (mode, a, b) => (mode === "guided" ? a.t - b.t : b.pts - a.pts); // below 0: a stands above b
  const html = (mode, mark = -1) => {
    const b = load(mode); if (!b.length) return `<div class="empty">${mode === "guided" ? "No times yet." : "No scores yet."}</div>`;
    return "<table>" + b.map((e, i) => `<tr class="${i === mark ? "me" : ""}"><td>${i + 1}</td><td>${esc(e.name)}${e.gb ? " <small>(manual)</small>" : ""}${e.place ? `<br><small>${esc(e.place)}</small>` : ""}</td>` + (mode === "guided" ? `<td class="${e.t <= goal ? "good" : ""}">${fmt(e.t)}</td><td>${minus(e.pts)} pts</td>` : `<td>${minus(e.pts)} pts</td>`) + `<td>${some(e.crashes, "crash", "crashes")} · ${some(e.reds, "red")}${e.eggs ? " · " + e.eggs + " found" : ""}</td><td>${esc(e.date || "")}</td></tr>`).join("") + "</table>";
  };
  const draw = () => { for (const mode of ["guided", "free"]) { $("board-" + mode).innerHTML = html(mode); const b = load(mode)[0]; $("best-" + mode).textContent = b ? `Best: ${mode === "guided" ? fmt(b.t) : minus(b.pts) + " points"}, ${b.name}` : ""; } };
  function save() {
    if (!pending) return;
    const { mode, entry } = pending, name = ($("name").value || "").trim().slice(0, 16) || "Anonyme", e = { name, ...entry }, b = load(mode); pending = null; store.set("rdv-name", name);
    b.push(e); b.sort((x, y) => ahead(mode, x, y)); b.length = Math.min(10, b.length); store.set(KEY[mode], JSON.stringify(b));
    $("fboard").innerHTML = html(mode, b.indexOf(e)); show("fname", false); draw();
  }
  $("save").addEventListener("click", save); $("name").addEventListener("keydown", (e) => { if (e.key === "Enter") save(); e.stopPropagation(); });
  draw();
  return {
    // The lower half of the finish screen. refuse: why this drive does not count, or "".
    offer(mode, entry, refuse) {
      const rank = load(mode).filter((e) => ahead(mode, e, entry) <= 0).length, in10 = !refuse && rank < 10; pending = in10 ? { mode, entry } : null;
      $("frank").textContent = refuse || (in10 ? `That is number ${rank + 1} on the board.` : "Not in the top 10 this time.");
      $("save").textContent = mode === "guided" ? "Save my time" : "Save my score"; $("fboardname").textContent = mode === "guided" ? "Lelouch's route · best times" : "Free drive · best scores"; $("fboard").innerHTML = html(mode);
      show("fname", in10); $("name").value = store.get("rdv-name", ""); if (in10) setTimeout(() => { $("name").focus(); $("name").select(); }, 50);
    },
  };
}
