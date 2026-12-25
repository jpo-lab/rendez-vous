// Local measurement tool. Project full equirectangular images onto a vertical
// plane, never into the game. Input coordinates are surveyed metres. Uses the
// macOS system image converter, no dependency on online services.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { project } from "./area.mjs";

export function camera(f) {
  const [lon,lat]=f.geometry.coordinates,p=f.properties;
  const [a,b=1]=String(p.exif?.["Exif.GPSInfo.GPSImgDirection"] ?? p["view:azimuth"]).split("/").map(Number);
  if(p["pers:interior_orientation"]?.field_of_view!==360)throw Error("Expected a full panorama");
  return {pos:project(lat,lon),heading:a/b};
}
export function frame([x,z],[X,Z]){
  const width=Math.hypot(X-x,Z-z),u=(X-x)/width,v=(Z-z)/width;
  return {width,at:(s,d)=>[x+u*s-v*d,z+v*s+u*d],local:([a,b])=>[(a-x)*u+(b-z)*v,-(a-x)*v+(b-z)*u]};
}
// Ray observations are horizontal positions in the grid flattened at d=0.
// Positive depth is toward the camera. Solve the intersections by least squares.
export function solve(obs) {
  let a=0,b=0,c=0,e=0;
  const rays=obs.map(([[s,d],x])=>{
    const m=(s-x)/d;
    a+=m; b+=m*m; c+=x; e+=x*m;
    return [m,x];
  });
  const n=rays.length,den=n*b-a*a;
  if(n<2 || den<1e-6) throw Error("Insufficient baseline");
  const d=(a*c-n*e)/den,s=(c+a*d)/n;
  return {s,d,miss:Math.max(...rays.map(([m,x])=>Math.abs(s-m*d-x)))};
}
export function flatten(src,dest,cam,wall,{eye=1.8,bottom=-1,top=16,left=-3,right=7,ppm=60,grid=true,depth=0}={}){
  const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"rdv-grid-")), file=path.join(tmp,"ref.bmp");
  try {
    const convert=(src,format,out)=>execFileSync("sips",["-s","format",format,src,"--out",out],{stdio:"ignore"});
    convert(src,"bmp",file);
    const data=fs.readFileSync(file),offset=data.readUInt32LE(10),w=data.readInt32LE(18),h=data.readInt32LE(22);
    if (data.readInt16LE(28)!==24 || w!==Math.abs(h)*2 || w%4) throw Error("Expected 24-bit 2:1 BMP");
    const W=Math.round(ppm*(right-left)),H=Math.round(ppm*(top-bottom)),stride=(3*W+3)&~3;
    const out=Buffer.alloc(54+stride*H);
    data.copy(out,0,0,54);out.writeUInt32LE(out.length,2);out.writeUInt32LE(54,10);
    out.writeInt32LE(W,18);out.writeInt32LE(-H,22);out.writeUInt32LE(stride*H,34);
    for(let i=0;i<W;i++){
      const [x,z]=wall.at(left+i/ppm,depth),dx=x-cam.pos[0],dz=z-cam.pos[1],dist=Math.hypot(dx,dz);
      const col=w*((1.5+Math.atan2(dx,-dz)/(2*Math.PI)-cam.heading/360)%1);
      for(let j=0;j<H;j++){
        const row=Math.abs(h)*(0.5-Math.atan2(top-j/ppm-eye,dist)/Math.PI);
        const iy=Math.floor(row),ix=Math.floor(col),fy=row-iy,fx=col-ix;
        const k=offset+3*((h>0?h-1-iy:iy)*w+ix),dy=h>0?-3*w:3*w,next=ix+1===w?3-3*w:3;
        const line=grid&&((i+Math.round(left*ppm))%ppm===0||(j-Math.round(top*ppm))%ppm===0);
        for(let c=0;c<3;c++){
          const p=k+c;
          const val=(1-fy)*((1-fx)*data[p]+fx*data[p+next])+fy*((1-fx)*data[p+dy]+fx*data[p+dy+next]);
          out[54+j*stride+i*3+c]=line ? 0.46*val+0.54*(c===2?0:255) : val;
        }
      }
    }
    fs.writeFileSync(file,out);convert(file,"png",dest);
  } finally {fs.unlinkSync(file);fs.rmdirSync(tmp);}
}
