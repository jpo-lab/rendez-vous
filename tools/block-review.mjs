// Generate a local comparison page in references/ from pre-aligned thumbnails.
export function review({ name, walls, title = 'Façade comparison' }) {
  const escape = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;');
  const block = encodeURIComponent(name);
  const sections = walls.map(({ id, title, photo, flags, status }) => {
    const prefix = '../shots/check/' + block + '-final/' + encodeURIComponent(id);
    const figures = [['photo', 'Real'], ['before', 'Before'], ['after', 'After']].map(([kind, label]) =>
      '<figure><figcaption>' + label + '</figcaption><img loading="lazy" src="' + prefix + '-'
        + kind + '.jpg" alt="' + escape(title) + ' · ' + label + '"></figure>').join('\n');
    const attribution = [photo?.by, photo?.date, photo?.license, photo?.url].filter(Boolean).map(escape).join(' · ');
    const notes = (flags ?? []).map(escape).join(' · ');
    return `<section id="${escape(id)}">
<h2>${escape(title)}</h2>
<div class="views">${figures}</div>
${status || notes ? '<p>' + [escape(status), notes].filter(Boolean).join(' · ') + '</p>' : ''}
${attribution ? '<p class="credit">' + attribution + '</p>' : ''}
</section>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rendez-vous · ${escape(title)}</title>
<style>
*{box-sizing:border-box}
body{background:#171e21;color:#f3ecdf;margin:0 auto;padding:3vh 4vw;max-width:1160px;font:16px/1.45 system-ui,sans-serif}
h1{font:normal clamp(26px,4vw,44px) Georgia,serif;margin:0}
section{margin:24px 0;border-top:1px solid #48616c}
h2{font:normal clamp(20px,3vw,28px) Georgia,serif;margin:12px 0 4px}
p{font-size:14px;margin:8px 0}.credit{color:#bbc7c9;overflow-wrap:anywhere}
.views{display:grid;gap:12px;grid-template-columns:repeat(3,minmax(0,1fr))}
figure{margin:0}figcaption{padding:4px 0}img{width:100%;height:auto;max-height:65vh;object-fit:contain;display:block}
@media(max-width:600px){.views{gap:5px}figcaption{font-size:13px}}
</style>
</head>
<body>
<header><h1>${escape(title)}</h1></header>
<main>${sections}</main>
<footer class="credit">Local comparison only. Photographs cropped and aligned to the mapped façades. Depth and fine details remain unverified. CC BY-SA 4.0 crops retain the same licence. creativecommons.org/licenses/by-sa/4.0/ · creativecommons.org/licenses/by/4.0/</footer>
</body>
</html>
`;
}
