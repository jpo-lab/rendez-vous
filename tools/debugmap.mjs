// Draws a top-down picture of part of the baked map, to check it against reality.
// Usage: node tools/debugmap.mjs <lat> <lon> [radius m] [out.png] [--age]   (--age colours buildings by APUR construction period)
import { readFileSync, writeFileSync, mkdirSync } from "fs";
import { gunzipSync } from "zlib";
import { fileURLToPath } from "url";
import puppeteer from "puppeteer-core";
import { project } from "./area.mjs";
import { unpackRoads, buildGraph, computeRoute } from "../src/graph.js";
import { ROUTE } from "../src/route.js";

const root = fileURLToPath(new URL("..", import.meta.url));
const D = JSON.parse(gunzipSync(readFileSync(root + "data/paris.json.gz")).toString("utf8"));
const AGE = process.argv.includes("--age"), args = process.argv.filter((a) => a !== "--age");
const lat = parseFloat(args[2]), lon = parseFloat(args[3]), R = parseFloat(args[4] || "250");
const outFile = args[5] || root + (AGE ? "shots/map-age.png" : "shots/map.png");
const [cx, cz] = project(lat, lon);
const un = (f) => { const o = []; let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]; z += f[i + 1]; o.push([x / 100, z / 100]); } return o; };
const near = (r) => r.some((p) => Math.abs(p[0] - cx) < R * 1.3 && Math.abs(p[1] - cz) < R * 1.3);
const sub = { surf: {}, bld: [], roads: [], zebra: [], parked: [], trees: [], lamps: [], sig: [], passages: [], bridges: [] };
for (const k of Object.keys(D.surf)) sub.surf[k] = D.surf[k].map((p) => ({ r: p.r.map(un), k: p.k })).filter((p) => near(p.r[0]));
sub.bld = D.bld.map((b) => ({ r: b.r.map(un), h: b.h / 10, f: b.f, m: b.m, y: b.y || 0, hb: b.hb || 0 })).filter((b) => near(b.r[0]));
sub.roads = D.roads.map((r) => ({ p: un(r.p), w: r.w / 10, n: D.names[r.n] || "", l: r.l, o: r.o, rb: r.rb })).filter((r) => near(r.p));
for (let i = 0; i < D.zebra.length; i += 5) sub.zebra.push(D.zebra.slice(i, i + 5));
for (let i = 0; i < D.parked.length; i += 4) sub.parked.push(D.parked.slice(i, i + 4));
for (let i = 0; i < D.trees.length; i += 5) sub.trees.push(D.trees.slice(i, i + 5));
for (let i = 0; i < D.lamps.length; i += 4) sub.lamps.push(D.lamps.slice(i, i + 4));
for (const s of D.signals) for (let i = 0; i < s.p.length; i += 2) sub.sig.push([s.p[i], s.p[i + 1]]);
const nr = (a) => Math.abs(a[0] / 100 - cx) < R * 1.2 && Math.abs(a[1] / 100 - cz) < R * 1.2;
for (const k of ["zebra", "parked", "trees", "lamps", "sig"]) sub[k] = sub[k].filter(nr);
sub.passages = D.passages; sub.bridges = D.bridges.filter((b) => nr(b.p));
sub.route = computeRoute(buildGraph(unpackRoads(D)), ROUTE, project).line.filter((p) => Math.abs(p[0] - cx) < R * 1.5 && Math.abs(p[1] - cz) < R * 1.5);
sub.lm = (D.landmarks || []).flatMap((l) => l.p.map((p) => ({ r: un(p.r), h: p.h / 10, m: (p.m || 0) / 10 }))).filter((p) => near(p.r));
const S = 1400;
const html = `<canvas id=c width=${S} height=${S}></canvas><script>
const D=${JSON.stringify(sub)},cx=${cx},cz=${cz},R=${R},S=${S},AGE=${AGE};
const AGEC={1:'#7a5c2e',2:'#b08a4a',3:'#e8d9a8',5:'#c0392b',6:'#7f8c8d',7:'#5d6d7e',8:'#2e86c1',9:'#2e86c1',10:'#1abc9c',11:'#16a085',12:'#16a085',99:'#ffffff',0:'#ff00ff'};
const g=document.getElementById('c').getContext('2d');const k=S/(2*R);
const X=x=>(x-cx)*k+S/2,Z=z=>(z-cz)*k+S/2;
g.fillStyle='#e8e2d4';g.fillRect(0,0,S,S);
function poly(rs,fill,stroke){g.beginPath();for(const r of rs){r.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1])));g.closePath()}if(fill){g.fillStyle=fill;g.fill('evenodd')}if(stroke){g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}}
const col={eau:'#7fa6c9',ev:'#9cc48a',tr:'#c9c9c9',tp:'#b9c7a4',il:'#d8d8b0',am:'#b8a890',es:'#a08060',ch:'#5c5f66',ra:'#30343a'};
for(const l of ['eau','ev','tr','tp','il','am','es','ch','ra'])for(const p of D.surf[l]||[])poly(p.r,col[l]);
// kerbs
g.strokeStyle='#fff';g.lineWidth=Math.max(1,0.2*k);for(const l of ['tr','tp','il'])for(const p of D.surf[l]||[]){if(!p.k)continue;const r=p.r[0];for(let i=0;i<r.length;i++){if(p.k[i]!=='1')continue;const a=r[i],b=r[(i+1)%r.length];g.beginPath();g.moveTo(X(a[0]),Z(a[1]));g.lineTo(X(b[0]),Z(b[1]));g.stroke()}}
g.fillStyle='#fff';for(const z of D.zebra){g.save();g.translate(X(z[0]/100),Z(z[1]/100));g.rotate(z[2]/1000);g.globalAlpha=.8;g.fillRect(-z[3]/200*k,-z[4]/200*k,z[3]/100*k,z[4]/100*k);g.restore()}
for(const b of D.bld){poly(b.r,AGE?(b.hb?'#e67e22':AGEC[b.y]||'#ff00ff'):b.m?'#c9a36a':'#e9d9b8');b.r.forEach((r,ri)=>{for(let i=0;i<r.length;i++){const f=b.f[ri][i];if(f==='x')continue;const a=r[i],q=r[(i+1)%r.length];g.strokeStyle=f==='s'?'#c0392b':f==='p'?'#8e44ad':'#9a8f7a';g.lineWidth=f==='s'?2:1;g.beginPath();g.moveTo(X(a[0]),Z(a[1]));g.lineTo(X(q[0]),Z(q[1]));g.stroke()}});
 if(k>1.6){let x=0,z=0;for(const p of b.r[0]){x+=p[0];z+=p[1]}x/=b.r[0].length;z/=b.r[0].length;g.fillStyle='#444';g.font='10px sans-serif';g.fillText(b.h.toFixed(0),X(x)-6,Z(z)+3)}}
for(const r of D.roads){g.strokeStyle=r.l>0?'#ff8c00':r.rb?'#00c8ff':'#ffd400';g.lineWidth=r.l>0?3:1.5;g.beginPath();r.p.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1])));g.stroke();
 if(r.o){const a=r.p[0],b=r.p[r.p.length-1];const m=[(a[0]+b[0])/2,(a[1]+b[1])/2];const an=Math.atan2(b[1]-a[1],b[0]-a[0])+(r.o<0?Math.PI:0);g.save();g.translate(X(m[0]),Z(m[1]));g.rotate(an);g.fillStyle='#ffd400';g.beginPath();g.moveTo(5,0);g.lineTo(-4,-3);g.lineTo(-4,3);g.fill();g.restore()}}
for(const p of D.lm){poly([p.r],p.m>0?'rgba(200,120,60,.35)':'#d9a066','#7a4a1a')}g.strokeStyle='rgba(255,0,0,.55)';g.lineWidth=Math.max(2,0.6*k);g.beginPath();D.route.forEach((p,i)=>i?g.lineTo(X(p[0]),Z(p[1])):g.moveTo(X(p[0]),Z(p[1])));g.stroke();g.strokeStyle='#ff00ff';g.lineWidth=3;for(const p of D.passages){g.beginPath();g.moveTo(X(p[0]/100),Z(p[1]/100));g.lineTo(X(p[2]/100),Z(p[3]/100));g.stroke()}
for(const c of D.parked){g.save();g.translate(X(c[0]/100),Z(c[1]/100));g.rotate(c[2]/1000);g.fillStyle='#2b6cb0';g.fillRect(-2.1*k,-0.8*k,4.2*k,1.6*k);g.restore()}
for(const t of D.trees){g.fillStyle='rgba(30,120,40,.55)';g.beginPath();g.arc(X(t[0]/100),Z(t[1]/100),Math.max(2,t[2]/10*0.22*k),0,7);g.fill()}
for(const t of D.lamps){g.fillStyle=t[3]?'#f39c12':'#f1c40f';g.fillRect(X(t[0]/100)-2,Z(t[1]/100)-2,4,4)}
for(const t of D.sig){g.fillStyle='#e00';g.beginPath();g.arc(X(t[0]/100),Z(t[1]/100),3,0,7);g.fill()}
const seen=new Set();g.font='bold 12px sans-serif';for(const r of D.roads){if(!r.n||seen.has(r.n))continue;const m=r.p[r.p.length>>1];if(Math.abs(m[0]-cx)>R*.95||Math.abs(m[1]-cz)>R*.95)continue;seen.add(r.n);g.fillStyle='#000';g.strokeStyle='#fff';g.lineWidth=3;g.strokeText(r.n,X(m[0]),Z(m[1]));g.fillText(r.n,X(m[0]),Z(m[1]))}
g.fillStyle='#000';g.fillRect(20,S-30,100*k,4);g.font='12px sans-serif';g.fillText('100 m',20,S-36);
if(AGE){const L=[[1,'before 1800'],[2,'1801-1850'],[3,'1851-1914'],[5,'1915-1939'],['hb','HBM brick housing'],[6,'1940-1967'],[7,'1968-1975'],[8,'1976-1999'],[11,'2000 on'],[0,'no APUR date']];g.font='13px sans-serif';L.forEach(([c,t],i)=>{g.fillStyle=c==='hb'?'#e67e22':AGEC[c];g.fillRect(S-190,20+i*20,14,14);g.strokeStyle='#000';g.lineWidth=1;g.strokeRect(S-190,20+i*20,14,14);g.fillStyle='#000';g.fillText(t,S-170,32+i*20)})}
</script>`;
mkdirSync(root + "shots", { recursive: true });
const tmp = root + "shots/_map.html"; writeFileSync(tmp, html);
const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const browser = await puppeteer.launch({ executablePath: CHROME, headless: "new", args: ["--no-sandbox"] });
const page = await browser.newPage(); await page.setViewport({ width: S, height: S });
await page.goto("file://" + tmp); await page.screenshot({ path: outFile });
await browser.close(); console.log("wrote", outFile);
