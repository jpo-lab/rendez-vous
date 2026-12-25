// Downloads the raw map data for the game area into data/raw/.
// Sources (all open data):
//   IGN Géoplateforme  : RGE ALTI elevation model (WMS), BD TOPO buildings (WFS)
//   Ville de Paris     : plan de voirie (carriageways, pavements, islands, crossings, stairs),
//                        street trees, street lighting (opendata.paris.fr)
//   OpenStreetMap      : street network, traffic signals, water, parks, landmark 3D parts (Overpass)
//   APUR               : EMPRISE_BATIE_PARIS, construction period, urban fabric and roof form of every building (ODbL)
// Usage: node tools/fetch.mjs [dtm] [mnh] [bati] [routes] [paris] [osm] [arr] [apur] [apurfile]   (no argument = everything missing)
import { writeFileSync, readFileSync, existsSync, mkdirSync, statSync } from "fs";
import { gunzipSync } from "node:zlib";
import { fileURLToPath } from "url";
import { AREA, GARDEN, project, LAT0, LON0, KX, KZ } from "./area.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const RAW = root + "data/raw/";
mkdirSync(RAW, { recursive: true });
const UA = { "User-Agent": "map-data-fetch/1.0" };
const want = process.argv.slice(2);
const todo = (name, file) => (want.length ? want.includes(name) : !existsSync(RAW + file));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, opt = {}, tries = 4, timeout = 180000) {
  let err;
  for (let k = 0; k < tries; k++) {
    try {
      const r = await fetch(url, { ...opt, headers: { ...UA, ...(opt.headers || {}) }, signal: AbortSignal.timeout(timeout) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r;
    } catch (e) { err = e; await sleep(1500 * (k + 1)); }
  }
  throw new Error(url.slice(0, 120) + " : " + err.message);
}

// ---------- elevation ----------
async function dtm() {
  const { S, W, N, E } = AREA.dtm, step = AREA.dtm.step;
  const nx = Math.round(((E - W) * AREA.KX) / step), nz = Math.round(((N - S) * AREA.KZ) / step);
  const out = new Float32Array(nx * nz);
  const T = 512;
  for (let j0 = 0; j0 < nz; j0 += T) for (let i0 = 0; i0 < nx; i0 += T) {
    const w = Math.min(T, nx - i0), h = Math.min(T, nz - j0);
    const lonA = W + ((E - W) * i0) / nx, lonB = W + ((E - W) * (i0 + w)) / nx;
    const latA = N - ((N - S) * j0) / nz, latB = N - ((N - S) * (j0 + h)) / nz;
    const url = `https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=ELEVATION.ELEVATIONGRIDCOVERAGE.HIGHRES&STYLES=&CRS=EPSG:4326&BBOX=${latB},${lonA},${latA},${lonB}&WIDTH=${w}&HEIGHT=${h}&FORMAT=image/x-bil;bits=32`;
    const buf = Buffer.from(await (await get(url)).arrayBuffer());
    if (buf.length !== w * h * 4) throw new Error("unexpected elevation answer: " + buf.toString("utf8").slice(0, 200));
    const f = new Float32Array(buf.buffer, buf.byteOffset, w * h);
    for (let j = 0; j < h; j++) out.set(f.subarray(j * w, (j + 1) * w), (j0 + j) * nx + i0);
    process.stdout.write(".");
  }
  let mn = Infinity, mx = -Infinity, bad = 0;
  for (const v of out) { if (v < -100 || v > 1000) { bad++; continue; } mn = Math.min(mn, v); mx = Math.max(mx, v); }
  writeFileSync(RAW + "dtm.bin", Buffer.from(out.buffer));
  writeFileSync(RAW + "dtm.json", JSON.stringify({ S, W, N, E, nx, nz, step, note: "row 0 = north; cell centres" }));
  console.log(`\ndtm ${nx}x${nz}, ${mn.toFixed(1)}..${mx.toFixed(1)} m, ${bad} no-data cells`);
}

// ---------- IGN BD TOPO (WFS) ----------
async function wfs(type, file, props) {
  const { S, W, N, E } = AREA.box;
  const NX = 6, NZ = 4, seen = new Map();
  for (let a = 0; a < NX; a++) for (let b = 0; b < NZ; b++) {
    const w = W + ((E - W) * a) / NX, e = W + ((E - W) * (a + 1)) / NX, s = S + ((N - S) * b) / NZ, n = S + ((N - S) * (b + 1)) / NZ;
    for (let start = 0; ; start += 4000) {
      const url = `https://data.geopf.fr/wfs/ows?SERVICE=WFS&VERSION=2.0.0&REQUEST=GetFeature&TYPENAMES=BDTOPO_V3:${type}&BBOX=${s},${w},${n},${e},urn:ogc:def:crs:EPSG::4326&OUTPUTFORMAT=application/json&COUNT=4000&STARTINDEX=${start}&SORTBY=cleabs`;
      const j = await (await get(url)).json();
      for (const f of j.features) {
        const p = {}; for (const k of props) p[k] = f.properties[k];
        seen.set(f.properties.cleabs, { g: f.geometry, p });
      }
      process.stdout.write(".");
      if (j.features.length < 4000) break;
    }
  }
  writeFileSync(RAW + file, JSON.stringify([...seen.values()]));
  console.log(`\n${type}: ${seen.size} features`);
}

// ---------- Ville de Paris ----------
async function paris(ds, file, select) {
  const { S, W, N, E } = AREA.box;
  const u = new URL(`https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/${ds}/exports/geojson`);
  u.searchParams.set("where", `in_bbox(geo_point_2d,${S - 0.002},${W - 0.003},${N + 0.002},${E + 0.003})`);
  if (select) u.searchParams.set("select", select);
  const t = await (await get(u.href, {}, 4, 600000)).text();
  const j = JSON.parse(t);
  writeFileSync(RAW + file, t);
  console.log(`${ds}: ${j.features.length} features, ${(t.length / 1048576).toFixed(1)} MB`);
}
const PARIS = [
  ["plan-de-voirie-chaussees", "chaussees.geojson", "lib_classe"],
  ["plan-de-voirie-trottoirs-emprises", "trottoirs.geojson", "lib_classe"],
  ["plan-de-voirie-terre-pleins", "terrepleins.geojson", "lib_classe"],
  ["plan-de-voirie-ilots-directionnels", "ilots.geojson", "lib_classe"],
  ["plan-de-voirie-passages-pietons", "passages.geojson", "lib_classe"],
  ["plan-de-voirie-emprises-espaces-verts", "espacesverts.geojson", "lib_classe"],
  ["plan-de-voirie-aires-mixtes-vehicules-et-pietons", "airesmixtes.geojson", "lib_classe"],
  ["plan-de-voirie-voies-en-escalier", "escaliers.geojson", "lib_classe"],
  ["plan-de-voirie-voies-deau", "eau.geojson", "lib_classe"],
  ["plan-de-voirie-rampes-de-souterrains", "rampes.geojson", "lib_classe"],
  ["les-arbres", "arbres.geojson", "domanialite,libellefrancais,genre,circonferenceencm,hauteurenm,stadedeveloppement"],
  ["signalisation-tricolore", "feux.geojson", "cod_ouvrag,lib_lumi_1,lib_suppor,lib_voie"],
  ["eclairage-public", "eclairage.geojson", "lib_ouvrag,support_famille,support_libelle,support_hauteur,support_type,luminaire_libelle,luminaire_famille,voie_libelle"],
];

// ---------- OpenStreetMap ----------
const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter",
];
async function osm(name, body, box = AREA.box) {
  const { S, W, N, E } = box, bb = `${S},${W},${N},${E}`;
  const q = `[out:json][timeout:240][maxsize:1073741824];\n(\n${body.replaceAll("BB", bb)}\n);\nout geom;`;
  let err;
  for (let round = 0; round < 3; round++) for (const url of OVERPASS) {
    try {
      const r = await fetch(url, { method: "POST", body: "data=" + encodeURIComponent(q), headers: { ...UA, "Content-Type": "application/x-www-form-urlencoded" }, signal: AbortSignal.timeout(300000) });
      if (!r.ok) throw new Error("HTTP " + r.status);
      const t = await r.text();
      const j = JSON.parse(t);
      if (!j.elements || j.elements.length < 50) throw new Error("empty answer");
      writeFileSync(RAW + name, t);
      console.log(`${name}: ${j.elements.length} elements, ${(t.length / 1048576).toFixed(1)} MB from ${new URL(url).host}`);
      return;
    } catch (e) { err = e; console.log(`  ${name} via ${new URL(url).host}: ${e.message}`); await sleep(4000); }
  }
  throw new Error("OpenStreetMap download failed for " + name + ": " + err.message);
}
const OSM = [
  ["osm-roads.json", ` way["highway"](BB);\n node["highway"="traffic_signals"](BB);\n way["natural"="water"](BB);\n relation["natural"="water"](BB);\n way["leisure"~"^(park|garden)$"](BB);\n node["man_made"="obelisk"](BB);\n nwr["amenity"="fountain"](BB);\n node["advertising"="column"](BB);\n node["amenity"="newsagent"]["shop"!~"."](BB);\n nwr["railway"="subway_entrance"](BB);\n way["barrier"~"^(wall|fence|retaining_wall)$"](BB);`],
  ["osm-garden.json", ` way["highway"](BB);
 way["landuse"~"^(grass|flowerbed)$"](BB);
 way["leisure"~"^(garden|park|playground|pitch)$"](BB);
 relation["leisure"~"^(garden|park)$"](BB);
 node["natural"="tree"](BB);
 way["natural"~"^(water|scrub|tree_row)$"](BB);
 nwr["amenity"="fountain"](BB);
 way["barrier"](BB);
 node["tourism"="artwork"](BB);
 node["historic"~"^(memorial|monument)$"](BB);
 way["building"](BB);
 way["man_made"](BB);\n node["barrier"="gate"](BB);\n node["entrance"](BB);`, GARDEN],
  ["osm-parts.json", ` way["building:part"](BB);\n relation["building:part"](BB);\n way["building"]["name"](BB);\n relation["building"]["name"](BB);\n way["building"]["historic"](BB);\n way["building"~"^(church|cathedral|basilica|chapel|train_station|civic|government|public|museum)$"](BB);\n relation["building"~"^(church|cathedral|basilica|chapel|train_station|civic|government|public|museum)$"](BB);\n way["tunnel"="building_passage"](BB);`],
];

// ---------- IGN LiDAR HD: height of whatever stands on the ground (buildings, trees), 0.5 m grid ----------
// Only a band around Lelouch's route, in tiles of 256 m saved as Float32 files in data/raw/mnh/.
async function mnh() {
  const { ROUTE } = await import("../src/route.js");
  mkdirSync(RAW + "mnh", { recursive: true });
  const T = 256, PX = 512, BAND = 400;
  const pts = []; for (let i = 0; i < ROUTE.length - 1; i++) { const a = project(ROUTE[i].lat, ROUTE[i].lon), b = project(ROUTE[i + 1].lat, ROUTE[i + 1].lon), n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 20); for (let k = 0; k <= n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
  const tiles = new Set();
  for (const [x, z] of pts) for (let i = Math.floor((x - BAND) / T); i <= Math.floor((x + BAND) / T); i++) for (let j = Math.floor((z - BAND) / T); j <= Math.floor((z + BAND) / T); j++) {
    const cx = (i + 0.5) * T, cz = (j + 0.5) * T; if (Math.hypot(cx - x, cz - z) < BAND + T * 0.71) tiles.add(i + "_" + j);
  }
  let done = 0;
  const list = [...tiles].filter((k) => !existsSync(RAW + "mnh/" + k + ".bin"));
  console.log("LiDAR tiles:", tiles.size, "to download:", list.length);
  const one = async (k) => {
    const [i, j] = k.split("_").map(Number), x0 = i * T, z0 = j * T;
    const lon0 = LON0 + x0 / KX, lon1 = LON0 + (x0 + T) / KX, latN = LAT0 - z0 / KZ, latS = LAT0 - (z0 + T) / KZ;
    const url = `https://data.geopf.fr/wms-r?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&LAYERS=IGNF_LIDAR-HD_MNH_ELEVATION.ELEVATIONGRIDCOVERAGE.LAMB93&STYLES=&CRS=EPSG:4326&BBOX=${latS},${lon0},${latN},${lon1}&WIDTH=${PX}&HEIGHT=${PX}&FORMAT=image/x-bil;bits=32`;
    const buf = Buffer.from(await (await get(url)).arrayBuffer());
    if (buf.length !== PX * PX * 4) throw new Error("unexpected LiDAR answer: " + buf.toString("utf8").slice(0, 200));
    writeFileSync(RAW + "mnh/" + k + ".bin", buf);
    if (++done % 20 === 0) process.stdout.write(done + " ");
  };
  for (let q = 0; q < list.length; q += 4) await Promise.all(list.slice(q, q + 4).map(one));
  writeFileSync(RAW + "mnh/index.json", JSON.stringify({ T, PX, tiles: [...tiles] }));
  console.log("\nLiDAR done");
}

// ---------- APUR building ages ----------
// ArcGIS REST layer, queried by the game box in pages; geometry in WGS84, rounded to about 1 cm.
// Inner rings are courtyards. A separate building inside one needs its own period.
function footprint(poly, p) {
  const round = ring => ring.map(([x, y]) => [Math.round(x * 1e7) / 1e7, Math.round(y * 1e7) / 1e7]);
  return { g: round(poly[0]), ...(poly.length > 1 ? { holes: poly.slice(1).map(round) } : {}),
    p: [p.c_perconst ?? 0, p.an_const ?? 0, p.c_tissu || "", p.c_forme_toit ?? 0] };
}
async function apur() {
  const { S, W, N, E } = AREA.box, base = "https://carto2.apur.org/apur/rest/services/OPENDATA/EMPRISE_BATIE_PARIS/MapServer/0/query";
  const out = [], PAGE = 2000;
  for (let off = 0; ; off += PAGE) {
    const q = new URLSearchParams({ where: "1=1", geometry: `${W},${S},${E},${N}`, geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", spatialRel: "esriSpatialRelIntersects",
      outFields: "c_perconst,an_const,c_tissu,c_forme_toit", orderByFields: "OBJECTID", resultOffset: String(off), resultRecordCount: String(PAGE), f: "geojson" });
    const j = await (await get(base + "?" + q)).json();
    if (!Array.isArray(j.features)) throw Error("Invalid APUR response");
    for (const f of j.features) {
      const g = f.geometry; if (!g) continue;
      const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [];
      const p = f.properties;
      for (const poly of polys) out.push(footprint(poly, p));
    }
    process.stdout.write(`\rAPUR ${out.length} footprints`);
    if (!(j.features || []).length || (j.features.length < PAGE && !j.properties?.exceededTransferLimit)) break;
  }
  if (!out.some(f => f.p[0] > 0 && f.p[0] !== 99)) throw Error("No dated APUR footprints in the game area");
  writeFileSync(RAW + "apur.json", JSON.stringify(out));
  console.log("\nAPUR saved");
}
// Fallback when carto2.apur.org does not answer: the whole-Paris GeoJSON from APUR's open-data portal (ArcGIS Hub,
// about 200 MB; slow the first time), kept to the game box.
async function apurHub() {
  const file = RAW + "apur-hub.geojson";
  const compressed = file + ".gz";
  let bytes, downloaded = false;
  if (existsSync(compressed)) bytes = gunzipSync(readFileSync(compressed));
  else if (existsSync(file) && statSync(file).size >= 150e6) bytes = readFileSync(file);
  else {
    console.log("APUR: downloading the whole-Paris file from opendata.apur.org (about 200 MB, can take a long time)…");
    const r = await get("https://hub.arcgis.com/api/v3/datasets/85fa0a4303744ad4ab6e2a89882b5fca_0/downloads/data?format=geojson&spatialRefId=4326&where=1%3D1", {}, 2, 4 * 3600e3);
    bytes = Buffer.from(await r.arrayBuffer());
    downloaded = true;
  }
  const { S, W, N, E } = AREA.box, out = [];
  const source = JSON.parse(bytes);
  if (source.type !== "FeatureCollection" || !source.features?.length) throw Error("Invalid APUR export");
  for (const f of source.features) {
    const g = f.geometry; if (!g) continue;
    const polys = g.type === "Polygon" ? [g.coordinates] : g.type === "MultiPolygon" ? g.coordinates : [], p = f.properties;
    for (const poly of polys) {
      const ring = poly[0]; if (!ring.some(([x, y]) => x >= W && x <= E && y >= S && y <= N)) continue;
      out.push(footprint(poly, p));
    }
  }
  if (!out.some(f => f.p[0] > 0 && f.p[0] !== 99)) throw Error("No dated APUR footprints in the game area");
  writeFileSync(RAW + "apur.json", JSON.stringify(out));
  if (downloaded) writeFileSync(file, bytes);
  console.log("APUR saved from the portal file: " + out.length + " footprints in the game box");
}

const failed = [];
const run = async (label, fn) => { try { await fn(); } catch (e) { failed.push(label); console.log("FAILED " + label + ": " + e.message); } };
if (todo("dtm", "dtm.bin")) await run("dtm", dtm);
if (todo("mnh", "mnh/index.json")) await run("mnh", mnh);
if (todo("bati", "batiment.json")) await run("bati", () => wfs("batiment", "batiment.json", ["nature", "usage_1", "construction_legere", "nombre_d_etages", "hauteur", "altitude_minimale_sol", "altitude_maximale_toit", "altitude_minimale_toit", "materiaux_de_la_toiture"]));
if (todo("routes", "troncons.json")) await run("routes", () => wfs("troncon_de_route", "troncons.json", ["nature", "nom_collaboratif_gauche", "nom_collaboratif_droite", "nom_voie_ban_gauche", "nom_voie_ban_droite", "importance", "position_par_rapport_au_sol", "nombre_de_voies", "largeur_de_chaussee", "sens_de_circulation", "acces_vehicule_leger", "prive"]));
for (const [ds, file, sel] of PARIS) if (todo("paris", file)) await run(ds, () => paris(ds, file, sel));
for (const [file, body, box] of OSM) if (todo("osm", file)) await run(file, () => osm(file, body, box));
if (want.includes("apurfile")) await run("apur", apurHub); // straight from the portal file
else if (todo("apur", "apur.json")) await run("apur", async () => { try { await apur(); } catch (e) { console.log("\nAPUR server: " + e.message + "; trying the portal file"); await apurHub(); } });
if (todo("arr", "arrondissements.geojson")) await run("arrondissements", async () => { const t = await (await get("https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/arrondissements/exports/geojson?select=c_ar,l_ar")).text(); writeFileSync(RAW + "arrondissements.geojson", t); console.log("arrondissements saved"); });
for (const f of ["dtm.bin", "batiment.json", "troncons.json", "apur.json", ...PARIS.map((p) => p[1]), ...OSM.map((o) => o[0])]) console.log(f.padEnd(24), existsSync(RAW + f) ? (statSync(RAW + f).size / 1048576).toFixed(1) + " MB" : "MISSING");
if (failed.length) { console.log("Some downloads failed: " + failed.join(", ") + ". Run the script again to retry only those."); process.exit(1); }
