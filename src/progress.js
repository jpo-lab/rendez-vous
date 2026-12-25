// The loading bar, and bringing in the two data files beside the page.
const STEPS = [ // what is on screen, and the share of the building work done when it starts (measured with test/memory.mjs)
["Unpacking", 0], ["Laying the streets", 0.09], ["Laying the pavements", 0.23], ["Painting", 0.36], ["Raising the buildings", 0.37], ["Building the landmarks", 0.54], ["Shaping", 0.77], ["Joining", 0.8], ["Planting", 0.87], ["Opening the shops", 0.885], ["Sending", 0.9], ["Paris is ready", 1]];
const online = typeof location !== "undefined" && /^https?:/.test(location.protocol), HEAD = online ? 0.45 : 0; // share of the bar for the download
const bars = () => document.querySelectorAll(".bar i");
const fill = (k) => bars().forEach((b) => (b.style.transform = `scaleX(${k.toFixed(3)})`));

export function say(text) {
  for (const id of ["loadmsg", "prep"]) document.getElementById(id).textContent = text;
  const k = STEPS.findIndex((s) => text.startsWith(s[0])); if (k < 0) return;
  const pc = /(\d+)%/.exec(text), from = STEPS[k][1], to = STEPS[k + 1]?.[1] ?? 1; fill(HEAD + (1 - HEAD) * (from + (pc ? ((to - from) * pc[1]) / 100 : 0)));
}
// Lets the browser draw the bar before the next stretch of work. A page in a hidden tab draws nothing: do not wait for it.
export const breathe = () => new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });

// From a web address the files are fetched, which tells how much has arrived. A page opened from disk may only load them as scripts.
export async function bring(files) { // [{ name, bytes }], sizes written into the page by build.mjs
  if (!online) return void (await Promise.all(files.map(({ name }) => new Promise((r) => { const s = document.createElement("script"); s.src = name; s.onload = s.onerror = r; document.head.append(s); }))));
  const all = files.reduce((a, f) => a + f.bytes, 0), mb = (b) => Math.round(b / 1048576); let got = 0, shown = -1;
  await Promise.all(files.map(async ({ name }) => {
    const parts = []; let r;
    try {
      r = await fetch(name); if (!r.ok) throw new Error(name + ": " + r.status);
      for (const reader = r.body.getReader(); ;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length; if (mb(got) !== shown) { shown = mb(got); say(`Downloading Paris… ${Math.min(shown, mb(all))} of ${mb(all)} MB`); fill(HEAD * Math.min(1, got / all)); } }
    } catch (e) { console.error(e); throw new Error("the download broke off. Check your connection, then reload this page."); }
    const text = await new Blob(parts).text(), at = text.indexOf("="); window[text.slice(0, at).trim().replace("window.", "")] = JSON.parse(text.slice(at + 1, text.lastIndexOf(";")));
  }));
}
