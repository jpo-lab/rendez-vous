// Work in one street direction. Never cross an intersection or a corner
// without an explicit new seed. IDs are lookup hints, coordinates are checked.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {loadMap,terrain,unflat,unproject,project} from '../src/data.js';
import {openMNH} from './mnh.mjs';
import {frame} from './elevation.mjs';
import {collect} from './block-photos.mjs';

const [op,name,seed,limit='10']=process.argv.slice(2);
assert(/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name||''),'Expected a block name');
const path='references/'+name+'.json',dir='data/raw/references/'+name;
const round=(n,p=3)=>+n.toFixed(p);
const read=p=>JSON.parse(fs.readFileSync(p));
const save=(p,v)=>fs.writeFileSync(p,JSON.stringify(v,null,2)+'\n');
globalThis.window={RDV_DATA:fs.readFileSync('data/paris.json.gz').toString('base64')};
const D=await loadMap(()=>{}), H=openMNH();
function edge(index,i){
  const b=D.bld[index],ring=unflat(b.r[0]);
  assert(b.f[0][i]==='s','Expected an exterior street wall');
  return {a:ring[(i+1)%ring.length],b:ring[i]};
}
function sample(index,i){
  const {a,b}=edge(index,i),f=frame(a,b),foot=[a,b].map(p=>round(terrain(...p)+0.15));
  const profile={};
  if(H)for(const d of [0.8,1.5,3,5,8]){
    const h=[];
    for(let s=1;s<f.width-0.7;s+=0.5){
      const y=H.at(...f.at(s,-d));
      if(Number.isFinite(y))h.push(y);
    }
    h.sort((a,b)=>a-b);
    if(h.length)profile[d]=[0.15,0.5,0.85].map(q=>round(h[Math.floor(h.length*q)],1));
  }
  const pos=unproject(...f.at(f.width/2,0)).map(x=>round(x,7));
  return {id:index+'-'+i,a,b,width:round(f.width),pos,base:round((foot[0]+foot[1])/2),foot,
    height:D.bld[index].h/10,profile};
}
function walk(seed,limit){
  assert(/^\d+-\d+$/.test(seed)&&Number.isInteger(limit)&&limit>0&&limit<=50);
  const next=new Map();
  for(const [k,b] of D.bld.entries()){
    const ring=unflat(b.r[0]);
    for(let i=0;i<ring.length;i++)if(b.f[0][i]==='s'){
      const key=String(ring[(i+1)%ring.length]);
      if(!next.has(key))next.set(key,[]);
      next.get(key).push([k,i]);
    }
  }
  const walls=[sample(...seed.split('-').map(Number))],axis=frame(walls[0].a,walls[0].b);
  while(walls.length<limit){
    const options=(next.get(String(walls.at(-1).b))||[]).filter(([k,i])=>{
      const {a,b}=edge(k,i),[s,d]=axis.local(a),[S,E]=axis.local(b);
      return S>s&&Math.abs(Math.atan2(E-d,S-s))<Math.PI/12;
    });
    if(options.length!==1)break;
    walls.push(sample(...options[0]));
  }
  return walls;
}
if(op==='scan'){
  assert(!fs.existsSync(path),'Saved survey exists. Pick a new name.');
  const walls=walk(seed,Number(limit));
  save(path,{name,walls});
  console.table(walls.map(w=>({id:w.id,width:w.width,pavement:w.base,map:w.height,edge:w.profile[0.8],roof:w.profile[5]})));
  process.exit(0);
}
const manifest=read(path);
assert.equal(manifest.name,name);
const {walls}=manifest;
const traceFile='references/'+name+'-traces.json';
for(const w of walls){
  const actual=edge(...w.id.split('-').map(Number));
  assert.deepEqual(actual,{a:w.a,b:w.b},w.id+' moved, check the map before generating');
}
if(op==='survey'){
  const online=process.argv.includes('--online');
  fs.mkdirSync(dir,{recursive:true});
  for(const w of walls){
    const [lat,lon]=w.pos,file=dir+'/'+w.id+'-addresses.json';
    if(online&&!fs.existsSync(file)){
      const url='https://data.geopf.fr/geocodage/reverse?lon='+lon+'&lat='+lat+'&index=address&limit=16';
      const r=await fetch(url,{signal:AbortSignal.timeout(15000)});
      if(r.ok)save(file,await r.json());
    }
    const f=frame(w.a,w.b);
    const addresses=(fs.existsSync(file)?read(file).features:[]).map(p=>{
      const [lon,lat]=p.geometry.coordinates,[s,d]=f.local(project(lat,lon));
      return {label:p.properties.label,s:round(s,2),d:round(d,2)};
    }).filter(p=>p.s>=0&&p.s<=w.width&&Math.abs(p.d)<4).sort((a,b)=>a.s-b.s);
    console.log(w.id,addresses);
  }
  const photos=await collect(walls,{dir,online});
  for(const w of walls)console.log(w.id,photos[w.id].length,'images');
  if(!Object.values(photos).some(v=>v.length))throw Error('No imagery in this cache');
  if(!fs.existsSync(traceFile)){
    // No automatic classification of shadows, vehicle edges or scaffolding.
    save(traceFile,walls.map(({id})=>({
      id,checked:false,street:'',no:'',picture:photos[id][0]?.id.slice(0,5)??'',
      control:[],checks:[],feature:'',level:10,axes:[],rows:[],ground:[],roof:[],
      detail:'',gaps:'',observations:Object.fromEntries(photos[id].map(p=>[p.id.slice(0,5),'']))
    })));
  }
}else if(['fit','compile','review'].includes(op)){
  const {fit,inspect}=await import('./block-fit.mjs');
  const traces=read(traceFile),photos=read(dir+'/photos.json');
  assert.equal(traces.length,walls.length);
  const records=[];
  for(const [i,w] of walls.entries()){
    assert.equal(traces[i].id,w.id);
    if(op==='fit'&&traces[i].control.length!==8){
      console.log(w.id,'awaiting corner marks');
      continue;
    }
    records.push(fit(w,traces[i],photos[w.id],dir));
  }
  if(op==='fit') for(const w of records)inspect(w,dir);
  else {
    const {publish}=await import('./block-publish.mjs');
    publish(name,records,photos,dir,op);
  }
}else throw Error('Use scan, survey, fit, compile or review');
