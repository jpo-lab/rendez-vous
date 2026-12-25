// Exercise the actual baked footprint, kerbs, terrain and chunk mesher without a browser.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as THREE from 'three';
import {unflat,project} from '../src/data.js';
import {unpackRoads} from '../src/graph.js';
import {build} from 'esbuild';
const bundle=await build({stdin:{contents:"export {buildWorld} from './src/world.js'; export {loadMap} from './src/data.js'",resolveDir:process.cwd()},format:'esm',bundle:true,
  write:false,loader:{'.png':'dataurl'},platform:'node'});
const {buildWorld,loadMap:loadWorldMap}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'));

globalThis.window={RDV_DATA:readFileSync('data/paris.json.gz').toString('base64')};
// No browser here: a stand-in canvas for the painted sign at Porte Dauphine.
const pen=new Proxy(()=>pen,{get:(o,k)=>k===Symbol.toPrimitive?()=>0:pen,set:()=>true});
globalThis.document??={createElement:()=>({getContext:()=>pen})};
const D=await loadWorldMap(()=>{}), roads=unpackRoads(D);
const scene=new THREE.Scene(), mats=new Proxy({}, {get(o,k){
  return o[k]??=Object.assign(new THREE.MeshBasicMaterial(),{name:k});
}});
D.bld=D.bld.filter((b,i)=>i===28300 || i===40664);
const W=await buildWorld(scene,D,roads,mats,()=>{});
const ring=unflat(D.bld[0].r[0]);
const faces=[2,3].map(i=>{
  const [x,z]=ring[i+1], dx=ring[i][0]-x,dz=ring[i][1]-z,w=Math.hypot(dx,dz);
  return (u,d)=>[x+(dx*u-dz*d)/w,z+(dz*u+dx*d)/w];
});
console.log(W.triangles,'city triangles');
for(const [i,face] of faces.entries()){
  const along=i?[22.5,23,24,25,26,27,28,29,30]:[1,3,5,7,9,11,13,15];
  console.log(along.map(x=>[x,...[.5,1,1.5,2,2.5].map(d=>W.liftAt(...face(x,d)))]));
}
