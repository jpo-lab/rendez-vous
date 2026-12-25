// Regenerate the survey register from the current local bake. A footprint is
// an inventory unit, not necessarily a separate postal address or property.
import fs from "node:fs";
import zlib from "node:zlib";
import { project, unproject, unflat } from "../src/data.js";
import { unpackRoads } from "../src/graph.js";

const D=JSON.parse(zlib.gunzipSync(fs.readFileSync("data/paris.json.gz")));
const roads=unpackRoads(D);
const districts=JSON.parse(fs.readFileSync("data/raw/arrondissements.geojson")).features
  .filter(f=>[5,6,7].includes(f.properties.c_ar))
  .map(f=>[f.properties.c_ar,f.geometry.coordinates[0].map(([lon,lat])=>project(lat,lon))]);
const inside=([x,z],r)=>r.reduce((v,[a,b],i)=>{
  const [c,d]=r[(i+1)%r.length];
  return (b>z)!==(d>z) && x<a+(c-a)*(z-b)/(d-b) ? !v : v;
},false);
const west=2.313457,east=2.356790;
const path=(name,min=west,max=east)=>roads.filter(r=>r.name===name).flatMap(r=>r.pts)
  .filter(p=>{const [,lon]=unproject(...p);return lon>min-1e-7&&lon<max+1e-7;})
  .sort((a,b)=>a[0]-b[0]);
const south=[
  ...path("rue de sevres"), ...path("rue du vieux colombier"),
  project(48.851237,2.332954),project(48.851248,2.333796),
  ...path("rue saint sulpice",2.33429,2.337058),...path("rue de tournon").sort((a,b)=>a[1]-b[1]),
  ...path("rue de vaugirard",2.337327), ...path("boulevard saint michel",2.341731,2.342632),
  ...path("rue des ecoles"), ...path("rue des fosses saint bernard"),project(48.849405,east)
];
const perimeter=[project(48.87,west),project(unproject(...south[0])[0],west), ...south,project(48.87,east)];
const result=[];
const coords=p=>unproject(...p).map(v=>v.toFixed(7)).join(",");
for(const [i,b] of D.bld.entries()){
  const ring=unflat(b.r[0]), mid=ring.map(([x,z],j)=>{
    const [X,Z]=ring[(j+1)%ring.length]; return [(x+X)/2,(z+Z)/2];
  });
  const centre=ring.reduce((c,p)=>c.map((v,k)=>v+p[k]/ring.length),[0,0]);
  const walls=mid.map((_,j)=>j).filter(j=>"sv".includes(b.f[0][j]));
  const point=[centre,...walls.map(j=>mid[j])].find(p=>inside(p,perimeter));
  if(!point) continue;
  const district=districts.find(([,r])=>inside(point,r))?.[0];
  if(!district)continue;
  result.push([i,district,coords(centre),b.h/10,b.y||"",b.m||"",walls.join(" "),coords(ring[0])].join(","));
}
fs.mkdirSync("references",{recursive:true});
fs.writeFileSync("references/left-bank.csv",["map_index,arrondissement,latitude,longitude,map_height_m,apur_period,monument_code,street_wall_indices,first_latitude,first_longitude",...result].join("\n")+"\n");
console.log(D.made, result.length,"footprints,",result.filter(l=>l.split(",")[7]).length,"with street walls");
for (const n of [7,6,5]) console.log(n,result.filter(l=>+l.split(",")[1]===n).length);
