import fs from 'node:fs';
import assert from 'node:assert/strict';
import {contact,slots} from './block-raster.mjs';
import {review} from './block-review.mjs';

const read=p=>JSON.parse(fs.readFileSync(p));
const x=p=>(p-20)/20,h=p=>(640-p)/20,fmt=n=>Number.isFinite(n)?n.toFixed(2):'?';
const title=w=>w.marks.no+' '+w.marks.street;
const measurements='src/surveyed.json';
function compile(w){
  const {id,a,b,eaves,width,marks:m}=w;
  assert(m.checked===true&&m.no&&m.feature&&m.checks.length>=3,"Missing photo review for "+id);
  assert(![26883,26884,26885,26887,26889].includes(parseInt(id,10)),"Existing bespoke quay front "+id);
  assert(m.checked&&m.id===id&&m.street&&m.detail&&m.gaps&&w.baseline,'Review '+id+' before compiling');
  assert(Math.abs(width-Math.hypot(b[0]-a[0],b[1]-a[1]))<0.001);
  const rows=m.rows.map(([top,bottom,size,shape,guard,axes=m.axes,sizes])=>{
    const xs=axes.map(x),ws=axes.map((_,i)=>(sizes?.[i]??size)/20);
    assert(xs.length&&xs.every((s,i)=>ws[i]>0&&s-ws[i]/2>(i?(xs[i-1]+s)/2:0)&&
      s+ws[i]/2<(i===xs.length-1?width:(xs[i+1]+s)/2)),id+' invalid opening');
    return {xs,ws,y:h(bottom),top:h(top),shape,guard};
  });
  assert(rows.every(({y,top},i)=>top>y&&top<eaves&&y>(rows[i-1]?.top??0)));
  const ground=m.ground.map(([l,r,t,type,label,axes])=>({l:x(l),r:x(r),h:h(t),type,label,xs:axes?.map(x)}));
  assert(ground.every(({l,r,h,type,xs},i)=>l>=(ground[i-1]?.r??0)&&r>l&&r<=width&&h>0&&
    h<(type==='arch'?rows[1]:rows[0]).y&&(!xs||xs.every(s=>s>l&&s<r))),id+' check ground widths');
  const [type,t,bottom,size,axes=m.axes]=m.roof;
  assert(["square","round","pediment","stacks"].includes(type),"Unsupported roof "+id);
  const roof={type,xs:axes.map(x),...(t?{top:h(t),y:h(bottom),w:size/20}:{})};
  assert(type==="stacks"||roof.top>eaves+0.37,id+" dormer below eaves");
  const balcony=m.balcony&&[x(m.balcony[0]),x(m.balcony[1]),h(m.balcony[2])];
  return {id,no:title(w),wall:Number(id.split('-')[1]),a,b,eaves,rows,ground,roof,balcony};
}
function sheet(w,model,images,dir){
  const {marks:m,photo,ray}=w;
  const table=[];
  function item(name,l,y,width,height,shape,material,source='grid',grade='Observed'){
    table.push('| '+[table.length+1,name,fmt(l),fmt(y),fmt(width)+' × '+fmt(height),'?',shape,material,source,grade].join(' | ')+' |');
  }
  item('Front',0,0,w.width,w.eaves,'Mapped plane','Pale masonry','IGN width + MNH proxy','Inferred');
  for(const g of model.ground)item(g.label||g.type,g.l,0,g.r-g.l,g.h,g.xs?'Centres '+g.xs.join(', '):g.type,
    ({arch:'black doors, radial fanlight',boards:'pale boards',grille:'dark metal',canopy:'dark canopy',awning:'dark fabric'})[g.type]||g.type);
  for(const [i,row] of model.rows.entries())row.xs.forEach((s,j)=>item('Row '+(i+1)+' bay '+(j+1),s-row.ws[j]/2,row.y,row.ws[j],row.top-row.y,row.shape+' / '+row.guard,'light frames'));
  if(model.balcony){const [l,r,y]=model.balcony;item('Balcony',l,y,r-l,null,'projecting','stone and metal')}
  const R=model.roof;
  for(const s of R.xs)item(R.type,R.w?s-R.w/2:s,R.y,R.w,R.top-R.y,'roof silhouette',R.w?'grey roof':'light stacks',R.type==='pediment'?'earlier oblique':'grid','Inferred');
  const candidates=slots(w,dir+'/'+photo.file,m.level);
  return `# ${title(w)}

## Identity
Street face ${w.id} at ${w.pos.join(', ')}. Present-day appearance centred on ${photo.date}. Architect and year unconfirmed. Partial evidence, pending review.

## Images
${images.map(p=>{
    const note=m.observations[p.id.slice(0,5)];
    assert(note,'Missing notes for '+p.id);
    return '- ['+p.date+' · '+p.by+' · '+p.license+']('+p.url+') '+note;
  }).join('\n')}

${m.sources||''}

## Flattened elevation
![One metre grid](../${dir}/${w.id}-grid.jpg)

Primary photo ${photo.id}. Local Panoramax crops and alignment only. Original licences apply. The grid fits four traced corners to the IGN edge and a provisional cornice. Unregistered width differs by ${w.drift}%. Camera separation ${fmt(w.baseline)} m. Sightings of the ${m.feature} miss by ${fmt(ray?.miss)} m with implied offset ${fmt(ray?.d)} m. No reliable absolute depth. Keep the surveyed line. ${w.flags.join('. ')}.

## Structure
From the left facing the front. Pavement ${w.foot.join(' to ')} m, width ${w.width} m. Map height ${w.height} m. Median heights at 0.8, 3, 5 m inset are ${[0.8,3,5].map(d=>w.profile[d]?.[1]??'?').join(', ')} m. Cornice proxy ${w.eaves} m. Bottom to top, ${model.rows.map(r=>r.xs.length+' openings at '+r.y+'–'+r.top+' m').join(', ')}. The piers fill the gaps to the surveyed endpoints. Dark bands near ${m.level} m for cross-checking only (centres in metres) ${candidates.map(c=>c[0]).join(', ')}.

## Features
Locations and sizes below are readings from the registered image. Observed describes appearance. Individual metric dimensions are inferred, with 5 cm per pixel and additional registration error.

| ID | Element | Left m | Above pavement m | W × H m | Depth m | Pattern | Material | Source | Label |
|---|---|---|---|---|---|---|---|---|---|
${table.join('\n')}

## Recognition
${m.detail}

## Gaps
${m.gaps}

Inferred details include the nominal opening depths, projections, roof slope, glazing divisions and closed, unlit state at dawn. Unknowns include precise stone joints and wear, mouldings and gutter, shutter hardware, rail motifs, glass and curtains, plaque and number details, thresholds, cellar openings, fixtures, shop interiors, lettering profiles, artwork, side returns, kerbs and lighting. No open vehicle passage established. Retain existing street objects. Review all names before public use. Centimetre tolerances unverified.
`;
}
export function publish(name,records,photos,dir,op){
  const models=records.map(compile);
  if(op==='compile'){
    const sheets=records.map((w,i)=>sheet(w,models[i],photos[w.id],dir));
    const all=fs.existsSync(measurements)?read(measurements):{};
    all[name]=models;
    const ids=Object.values(all).flat().map(w=>w.id.split("-")[0]);
    assert.equal(new Set(ids).size,ids.length,'Only one surveyed edge per building is supported');
    records.forEach((w,i)=>fs.writeFileSync('references/'+name+'-'+w.id+'.md',sheets[i]));
    fs.writeFileSync(measurements,JSON.stringify(all,null,2).replace(/\[\s*([\d,\s.-]+)\s*\]/g,(_,v)=>'['+v.replace(/\s/g,'')+']')+'\n');
  }else{
    assert.deepEqual(JSON.parse(JSON.stringify(models)),read(measurements)[name],'Recompile first');
    const base='shots/check/'+name+'-',before=read(base+'before/metrics.json'),after=read(base+'final/metrics.json');
    for(const k of ['width','height','quality'])assert.equal(before[k],after[k]);
    assert.equal(after.stops.length,3);
    after.stops.forEach((s,i)=>{
      const prev=before.stops[i];
      assert.equal(s.name,prev.name);
      assert(s.camera.every((v,j)=>Math.abs(v-prev.camera[j])<0.05));
      console.log(s.name,prev.fps,s.fps);
    });
    const walls=records.map(w=>{
      const out=base+'final/'+w.id;
      contact(w,dir+'/'+w.photo.file,out,{before:base+'before/'+w.id+'-wall.png',after:out+'-wall.png'});
      return {...w,title:title(w),status:w.marks.gaps};
    });
    fs.writeFileSync('references/'+name+'-review.html',review({name,walls,title:records[0].marks.street+' · '+records[0].marks.no+'–'+records.at(-1).marks.no}));
  }
  console.log(models.length,'fronts,',fmt(records.reduce((s,w)=>s+w.width,0)),'m, partial');
}
