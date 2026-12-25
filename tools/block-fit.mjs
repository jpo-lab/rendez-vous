import {solve} from './elevation.mjs';
import {contact,slots} from './block-raster.mjs';
import assert from 'node:assert/strict';
const round=n=>+n.toFixed(2);

export function fit(w,marks,photos,dir){
  const get=id=>{
    const found=photos.filter(p=>p.id.startsWith(id));
    assert.equal(found.length,1,'Select an unambiguous photograph for '+w.id+' ('+id+')');
    return found[0];
  };
  const photo=get(marks.picture),eaves=marks.cornice??w.profile[0.8]?.[1];
  assert(eaves>0&&marks.control.length===8,'Check the eight controls and choose a cornice');
  // Measurements are marked on the 648px preview. Original elevation is twice as large.
  const control=marks.control.map(p=>p*2);
  const rays=marks.checks.map(([id,x])=>{const {s,d}=get(id);return [[s,d],x/18-5]});
  const pairs=rays.flatMap(([[x,z]],i)=>rays.slice(i+1).map(([[X,Z]])=>Math.hypot(x-X,z-Z)));
  const baseline=pairs.find(d=>d>=5&&d<=10);
  let ray;
  try{if(rays.length>=3)ray=solve(rays)}catch{}
  const span=Math.hypot(control[2]-control[0],control[3]-control[1])/36;
  const drift=round(100*(span/w.width-1)),flags=[];
  if(!baseline)flags.push('No 5–10 m camera pair');
  if(!ray||ray.miss>0.10||Math.abs(ray.d)>0.10)flags.push('Wall depth unresolved');
  if(Math.abs(drift)>2)flags.push('Photo scale corrected to map');
  return {...w,photo,control,eaves,ray,baseline,drift,flags,marks};
}
export function inspect(w,dir){
  const raw=dir+'/'+w.photo.file;
  contact(w,raw,dir+'/'+w.id);
  const candidates=slots(w,raw,w.marks.level);
  console.log(w.id,w.flags,w.ray,'Light or shadow candidates',JSON.stringify(candidates));
  return candidates;
}
