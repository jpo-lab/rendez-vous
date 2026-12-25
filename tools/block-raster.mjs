// Local comparison images only. Same 20 px/m grid as test/block.mjs.
// macOS sips supplies the codecs, the sampling below is independent of Chrome.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';

function raster(file){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'quay-')),bmp=path.join(tmp,'in.bmp');
  try{
    execFileSync('sips',['-s','format','bmp',file,'--out',bmp],{stdio:'ignore'});
    const b=fs.readFileSync(bmp),w=b.readInt32LE(18),h=b.readInt32LE(22),offset=b.readUInt32LE(10);
    const n=b.readUInt16LE(28)/8,stride=Math.ceil(w*n/4)*4;
    assert(n===3||n===4);
    return (x,y)=>{
      x=Math.floor(x);y=Math.floor(y);
      if(x<0||x>=w||y<0||y>=Math.abs(h))return [35,31,25];
      const p=offset+stride*(h<0?y:h-1-y)+x*n;
      return [b[p],b[p+1],b[p+2]];
    };
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
function write(file,w,h,pixel){
  const stride=Math.ceil(w*3/4)*4,b=Buffer.alloc(54+stride*h);
  b.write('BM');b.writeUInt32LE(b.length,2);b.writeUInt32LE(54,10);
  b.writeUInt32LE(40,14);b.writeInt32LE(w,18);b.writeInt32LE(-h,22);
  b.writeUInt16LE(1,26);b.writeUInt16LE(24,28);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const p=54+y*stride+x*3,c=pixel(x,y);
    b[p]=c[0];b[p+1]=c[1];b[p+2]=c[2];
  }
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'quay-')),bmp=path.join(tmp,'out.bmp');
  try{
    fs.writeFileSync(bmp,b);
    execFileSync('sips',['-s','format','jpeg','-s','formatOptions','57',bmp,'--out',file],{stdio:'ignore'});
  }finally{fs.rmSync(tmp,{recursive:true,force:true});}
}
export function register({width,eaves,control,projective},file){
  const [l,y,r,Y,L,h,R,H]=control;
  const source=raster(file);
  // Four manually verified corners on a planar projection. Rectify camera roll
  // and taper. These control points cannot establish absolute wall depth.
  return (s,z)=>{
    const u=s/width,t=z/eaves;
    const v=projective?t*(r-l)/((R-L)*(1-t)+(r-l)*t):t;
    return source((l*(1-u)+r*u)*(1-v)+(L*(1-u)+R*u)*v,
      (y*(1-u)+Y*u)*(1-v)+(h*(1-u)+H*u)*v);
  };
}
export function contact(w,raw,output,game){
  const {ppm=20,zero=640,crop}=w;
  const img=register(w,raw),width=crop??Math.ceil(w.width*ppm/2)*2+40;
  const photo=(x,y)=>img(w.width/2+(x-width/2)/ppm,(zero-y)/ppm);
  if(!game){
    write(output+'-grid.jpg',width,720,(x,y)=>{
      const c=photo(x,y);
      return (x-20)%ppm===0||y%ppm===0?c.map((v,k)=>v*0.6+[250,230,0][k]*0.4):c;
    });
    return;
  }
  write(output+'-photo.jpg',width,720,photo);
  for(const [label,file] of Object.entries(game)){
    const im=raster(file),model=(x,y)=>im(640-width/2+x,y);
    write(output+'-'+label+'.jpg',width,720,model);
    if(label==='after')write(output+'-overlay.jpg',width,720,(x,y)=>{
      const a=photo(x,y),b=model(x,y);
      return a.map((v,i)=>(v+b[i])/2);
    });
  }
}
// Compare measured dark slots on a selected horizontal band with annotated
// centres. The output is diagnostic: no slot is automatically made a window.
export function slots(w,file,level){
  const sample=register(w,file),values=[];
  for(let x=0;x<w.width;x+=0.05){
    let v=0;
    for(let j=0;j<12;j++){
      const c=sample(x,level+(j-6)*0.07);
      v+=(c[0]+2*c[1]+c[2])/48;
    }
    values.push(v);
  }
  const sorted=values.slice().sort((a,b)=>a-b);
  const floor=sorted[Math.floor(sorted.length*0.1)],ceil=sorted[Math.floor(sorted.length*0.85)];
  const mask=values.map(v=>v<(floor+ceil)/2),runs=[];
  for(let i=0;i<mask.length;i++)if(mask[i]){
    let end=i;
    while(end+1<mask.length&&mask.slice(end+1,end+6).some(Boolean))end++;
    end=Math.min(end,mask.length-1);
    if(end-i>=9)runs.push([+((i+end)/40).toFixed(2),+((end-i+1)/20).toFixed(2)]);
    i=end;
  }
  return runs;
}
