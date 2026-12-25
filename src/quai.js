// River elevations only. Measurements and evidence limits in
// references/11-quai-voltaire.md and references/15-quai-voltaire.md.
import * as THREE from "three";
import { kit } from "./landmarks.js";
import { buildQuayEnd, quayEnds } from "./quaiEnds.js";
import { terrain } from "./data.js";
import { buildBlock, surveyedRecord } from "./block.js";

const records=[
  ...quayEnds,
  { no:11, a:[1600.87,1934.81], b:[1588.72,1928.51], wall:5, eaves:20.60,
    door:[0.94,3.16,5.3], shops:[[4.85,9.07,3.20,0],[9.07,13.6862,3.20,1]],
    axes:[1.59,4.36,7.02,9.62,12.06], widths:[1.60,1.54,1.48,1.50,1.50],
    windows:[[6.87,3.95],[12.43,3.31],[16.88,2.72]] },
  { no:15, a:[1585.50,1926.84], b:[1572.25,1920.15], wall:11, eaves:23.8,
    door:[0.88,2.66,4.26], shops:[[4.48,10.61,4.38,2],[10.61,14.8431,4.38,3]],
    axes:[1.55,3.02,6.12,9.03,11.92,13.47],
    windows:[[10.03,3.22],[15.03,3.06],[19.16,3.38]] },
];
export function quayRecord(outer,index) {
  const batch=surveyedRecord(index,outer);
  if(batch)return batch;
  const [x,z]=outer[0];
  if(x<1572 || x>1617 || z<1920 || z>1943) return;
  return records.find(({a,b,wall})=>outer.length===wall+1 &&
    Math.hypot(a[0]-x,a[1]-z)<0.04 && Math.hypot(b[0]-outer[wall][0],b[1]-outer[wall][1])<0.04);
}

function fasciaMaterial() {
  const c=document.createElement("canvas");
  c.width=1536; c.height=1024;
  const g=c.getContext("2d");
  const labels=[
    ["11    Jean-Marc Lelouch    11","#474044","76px Helvetica"],
    ["Galerie  Gilles Linossier","#10405a","bold 90px Georgia"],
    ["","#ebdfc7","80px Georgia"],
    ["Bois Doré","#4c5765","bold 95px Georgia"]
  ];
  labels.forEach(([label,color,font],i)=>{
    g.fillStyle=color; g.fillRect(0,i*256,c.width,256);
    g.fillStyle="#fbf7e8";g.font=font;g.textAlign="center";g.textBaseline="middle";
    g.fillText(label,768,128+i*256,1410);
  });
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=12;
  return new THREE.MeshStandardMaterial({map,roughness:0.75});
}
export function buildQuay(rec,geo,W,outer,top) {
  const {a,b,axes,eaves,door,shops,windows}=rec,brick=rec.no===15;
  const width=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const ex=[(b[0]-a[0])/width,(b[1]-a[1])/width],ez=[-ex[1],ex[0]];
  const yA=terrain(...a)+0.15,yB=terrain(...b)+0.15,base=(yA+yB)/2;
  (W.quayWidths ??= {})[rec.no]=width;
  const F={cx:a[0],cz:a[1],ex,ez,base};
  const {box,face,vault,L,N}=kit(F,geo,64),G=k=>geo(...a,k);
  const front=N(0,0,1), dark=[0.032,0.034,0.036], pane=[0.105,0.13,0.15];
  const pale=[0.78,0.68,0.51], stone=brick?[0.67,0.53,0.39]:[0.63,0.49,0.32];
  const wall=brick?[0.38,0.115,0.053]:stone,frame=brick?[0.84,0.81,0.71]:[0.55,0.54,0.47];
  const quad=(key,l,r,y,Y,z,color,uv=[0,1,0,1])=>
    G(key).quad(L(l,y,z),L(r,y,z),L(r,Y,z),L(l,Y,z),front,uv,color);
  const panel=(l,r,y,Y,z,c)=>quad("trim",l,r,y,Y,z,c);
  const block=(l,r,y,Y,d,D,c=pale)=>{
    box("trim",l,r,y,Y,d,D,c);
    G("trim").quad(L(l,y,d),L(r,y,d),L(r,y,D),L(l,y,D),N(0,-1,0),[0,1,0,1],c);
  };
  const iron=(l,r,y,h,d)=>quad("railing",l,r,y,y+h,d,[1,1,1],[0,(r-l)/1.6,0,1]);
  W.mats.quaiSigns ??= fasciaMaterial();
  W.mats.voltaireGlass ??= W.mats.trim.clone();
  Object.assign(W.mats.voltaireGlass,{roughness:0.12,metalness:0.46,envMapIntensity:1.3});
  if(rec.batch)return buildBlock(rec,{W,width,L,N,G,front,quad,panel,block,iron,face,vault,collision,windowBay,crown});
  if(rec.roofRun) return buildQuayEnd(rec,{W,base,width,outer,top,L,N,G,front,
    quad,panel,block,iron,face,vault,collision,windowBay,crown});
  // Carriage gates. Neither is an open drive-through in the references.
  const [l,w,h]=door,r=l+w,m=l+w/2, spring=h-w/2;
  const floor=brick?5.18:6.62;
  face("trim",(s,y)=>[s,y-0.32,0],[0,0,1],0,shops[0][0],floor+0.32,
    [{c:m,w,s:spring+0.32}],stone);
  vault("trim",(s,y,z)=>[s+m,y-0.32,z],w,spring+0.32,-0.30,0,stone);
  const wood=brick?[0.22,0.085,0.032]:[0.013,0.014,0.014];
  panel(l,r,-0.32,h,-0.30,wood);
  block(m-0.033,m+0.033,0,spring,-0.30,-0.24,dark);
  block(l,r,spring-0.09,spring,-0.30,-0.24,dark);
  for(const x of [l-0.20,r])block(x,x+0.20,-0.32,spring,0,0.10);
  for(let i=0;i<64;i++){
    const arc=(k,t)=>L(m+(w/2+t)*Math.cos(k*Math.PI/64),spring+(w/2+t)*Math.sin(k*Math.PI/64),0.10);
    G("trim").quad(arc(i,0),arc(i+1,0),arc(i+1,0.20),arc(i,0.20),front,[0,1,0,1],pale);
  }
  function collision(x,X,z) {
    const p=L(x,0,z),q=L(X,0,z);
    W.colliders.addSeg(p[0],p[2],q[0],q[2],"b");
  }
  collision(0,l,0);collision(l,r,-0.3);collision(r,shops[0][0],0);
  for(const [x,X,Y,i] of shops) {
    const color=[[0.054,0.049,0.052],[0.012,0.062,0.103],pale,[0.080,0.100,0.13]][i];
    const fascia=Y-(brick?0.91:0.56);
    quad("voltaireGlass",x,X,-0.34,fascia,-0.16,[0.025,0.032,0.035]);
    for(const p of [x,X-0.17])block(p,p+0.17,-0.34,fascia,-0.16,0.045,color);
    if(i!==3){
      const d=i===0?x+0.22:X-(i===1?2.11:1.51);
      for(const p of [d,d+1.03])block(p,p+0.105,-0.34,fascia,-0.16,0.02,color);
    }
    if(i===3){
      // P21. Clip both diagonal sets to the shutter opening.
      const span=X-x-0.34;
      for(let k=-fascia;k<span;k+=0.20){
        const a=Math.max(k,0),b=Math.min(k+fascia,span);
        for(const side of [-1,1]){
          const bar=(u,v)=>L(side===1?x+0.17+u:X-0.17-u,u-k+v,0);
          G("trim").quad(bar(a,0),bar(b,0),bar(b,0.024),bar(a,0.024),front,[0,1,0,1],[0.28,0.28,0.28]);
        }
      }
    }
    block(x,X,fascia,Y,-0.16,0.07,color);
    quad("quaiSigns",x,X,fascia,Y,0.078,[1,1,1],[0.004,0.996,1-(i+1)/4+0.01,1-i/4-0.01]);
    if(brick)panel(x,X,Y,floor,0,stone);
    collision(x,X,0);
  }
  // Each opening is cut through its own wall strip. The remaining surfaces
  // meet the glass at the back of the jambs, including the arched upper row.
  function windowBay(center,w,y,H,start,end,lo,hi,d,col,arched=false,columns=2,rows=3,glassKey="voltaireGlass") {
    const x=center-w/2,X=center+w/2,Y=y+H;
    const back=d-(brick?0.16:0.20);
    if(arched){
      const spring=H-w/2;
      face("trim",(s,h)=>[s,h+y,d],[0,0,1],start,end,hi-y,[{c:center,w,s:spring}],col);
      vault("trim",(s,h,z)=>[center+s,y+h,z],w,spring,back,d,pale);
      block(x,X,y+spring-0.04,y+spring,back,back+0.07,frame);
    }else{
      panel(start,x,y,hi,d,col);panel(X,end,y,hi,d,col);panel(x,X,Y,hi,d,col);
      block(x,X,Y,Y+0.1,back,d+0.08,pale);
    }
    panel(start,end,lo,y,d,col);
    block(x-0.09,X+0.09,y-0.10,y,back,d+0.12,pale);
    const jamb=brick&&y>9?0.19:0.09;
    for(const p of [x-jamb,X])block(p,p+jamb,y,arched?Y-w/2:Y,back,d+0.048,pale);
    if(arched){
      for(let j=0;j<64;j++){
        const edge=(i,t)=>L(center+(w/2+t)*Math.cos(i*Math.PI/64),Y-w/2+(w/2+t)*Math.sin(i*Math.PI/64),d+0.048);
        G("trim").quad(edge(j,0),edge(j+1,0),edge(j+1,jamb),edge(j,jamb),front,[0,1,0,1],pale);
      }
      block(center-0.025,center+0.025,Y-w/2,Y,back,back+0.058,frame);
    }
    quad(glassKey,x,X,y,Y,back,pane);
    for(let i=1;i<columns;i++){
      const p=x+w*i/columns;
      block(p-0.023,p+0.023,y,arched?Y-w/2:Y,back,back+0.058,frame);
    }
    for(let i=1;i<rows;i++){
      const p=y+(H-(arched?w/2:0))*i/rows;
      panel(x,X,p-0.018,p+0.018,back+0.042,frame);
    }
  }
  function row(centres,widths,y,H,lo,hi,arched,col,guard,start=0,end=width) {
    centres.forEach((p,i)=>{
      const l=i?(centres[i-1]+p)/2:start, r=i===centres.length-1?end:(centres[i+1]+p)/2;
      const w=widths[i];
      windowBay(p,w,y,H,l,r,lo,hi,0,col,arched,2,brick||y===6.87?4:3);
      if(guard)iron(p-w/2,p+w/2,y,0.68,0.10);
    });
  }
  // Plain stone or sheet-metal outline. No guess at the sculpture.
  function crown(x,w,y,rise,z,color,rounded=false){
    const steps=rounded?40:2;
    const shape=t=>rounded?1-t*t:1-Math.abs(t);
    block(x-w/2,x+w/2,y-0.14,y,0,z+0.03,color);
    for(let i=0;i<steps;i++){
      const a=2*i/steps-1,b=2*(i+1)/steps-1;
      const point=(t,h,d)=>L(x+t*w/2,y+h,d);
      const A=shape(a)*rise+0.045,B=shape(b)*rise+0.045;
      G("trim").quad(point(a,0,z),point(b,0,z),point(b,B,z),point(a,A,z),front,[0,1,0,1],color);
      const slope=(A-B)*steps/w,scale=Math.hypot(1,slope);
      G("trim").quad(point(a,A,0),point(b,B,0),point(b,B,z),point(a,A,z),N(slope/scale,1/scale,0),[0,1,0,1],color);
    }
  }
  if(!brick){
    // Four mezzanine openings above the shops are offset from the five bays.
    row([5.46,7.78,10.17,12.34],[0.67,1.22,1.20,1.18],3.42,2.12,3.20,6.62,false,stone,true,4.85);
    const lines=[6.62,11.98,16.45,eaves];
    windows.forEach(([y,h],i)=>row(axes,rec.widths,y,h,lines[i],lines[i+1],false,stone,i>0));
    block(0,width,6.42,6.62,0,0.85);
    iron(0,width,6.62,1.04,0.83);
    for(const x of [0,width-0.04])block(x,x+0.04,7.60,7.66,0,0.85,dark);
    block(0,width,eaves-0.48,eaves-0.28,0,0.24,stone);
    for(const x of axes)for(const o of [-0.81,0.81])block(x+o-0.06,x+o+0.06,5.93,6.42,0,0.48,[0.14,0.11,0.08]);
    for(const y of [11.98,16.45])block(0,width,y-0.13,y,0,0.13);
  }else{
    row(axes,[1.05,1.05,1.05,1.05,1.05,1.05],5.64,2.60,5.18,9.19,true,wall,false);
    for(const x of axes)block(x-0.53,x+0.53,5.46,5.71,0,0.25,[0.055,0.141,0.103]);
    const lines=[9.19,14.88,18.82,eaves];
    for(const [i,[y,h]] of windows.entries()){
      const low=lines[i],high=lines[i+1];
      row(axes.slice(2),[1.14,1.14,1.14,1.14],y,h,low,high,i===2,wall,false,4.48);
      // Projecting multi-light bay with angled returns.
      windowBay(2.4,1.96,y,h,1.02,3.78,low,high,0.90,stone,i===2,4,4);
      for(const [p,q,n] of [[1.02,0,-1],[3.78,4.48,1]]){
        G("trim").quad(L(p,low,0.90),L(q,low,0),L(q,high,0),L(p,high,0.90),
          N(n*0.72,0,0.69),[0,1,0,1],pale);
      }
      if(i>0)iron(1.40,3.40,y,0.63,1.01);
      block(0.98,3.82,low-0.19,low,0.85,1.08);
    }
    for(const [l,r] of [[0.5,4.35],[5.03,7.15],[7.96,10.1],[11,14.47]]){
      const depth=l<1?1.33:0.7;
      block(l,r,8.93,9.19,0,depth);
      block(l,r,9.89,10,depth-0.16,depth);
      const count=Math.round((r-l-0.42)/0.24);
      for(let j=1;j<=count;j++){
        const x=l+0.21+j*(r-l-0.42)/(count+1);
        block(x-0.062,x+0.062,9.19,9.89,depth-0.15,depth);
      }
      for(const x of [l,r-0.21]){
        block(x,x+0.21,9.19,9.89,depth-0.18,depth);
        block(x,x+0.21,8.43,8.93,0,depth*0.62);
      }
    }
    block(0.99,3.81,eaves-0.28,eaves,0,1.06);
    for(const x of [0.12,4.36,7.45,10.38,14.50])block(x,x+0.22,5.18,eaves-0.28,0,0.12);
    for(const [x,w] of [[6.12,2.15],[9.03,2.15],[12.70,3.56]]) {
      crown(x,w,13.94,0.52,0.24,pale);
      for(const y of [14.88,18.82]){
        block(x-w/2,x+w/2,y-0.22,y,0,0.38,pale);
        iron(x-w/2,x+w/2,y,0.80,0.36);
      }
    }
    for(const y of [5.18,14.88,18.82])block(y<9?0:4.48,width,y-0.18,y,0,0.16);
    iron(0,width,eaves,0.98,0.28);
  }
  block(0,width,eaves-0.28,eaves,0,0.42);
  // The existing roof slopes remain. Suppress generated dormers on this edge.
  const attic=brick?[2.4,6.12,9.03,12.70]:axes;
  for(const [i,x] of attic.entries()){
    const w=brick&&(i===0||i===3)?2.38:1.31;
    const y=eaves+0.25,H=brick?2.42:1.86;
    block(x-w/2-0.13,x+w/2+0.13,eaves,y+H+0.18,-1.45,0.03,brick?pale:shadowRoof);
    block(x-w/2-0.18,x+w/2+0.18,y+H+0.13,y+H+0.24,-1.45,0.14,brick?pale:shadowRoof);
    quad("voltaireGlass",x-w/2,x+w/2,y,y+H,0.037,pane);
    crown(x,brick?(w>2?3.50:2.10):1.65,y+H+0.26,brick?0.52:0.25,0.18,brick?pale:shadowRoof,brick&&i===3);
    if(w>2){
      block(x-0.12,x+0.12,y,y+H,0.035,0.135,pale);
      for(const dx of [-w/4,w/4])panel(x+dx-0.025,x+dx+0.025,y,y+H,0.052,frame);
    }else panel(x-0.04,x+0.04,y,y+H,0.052,frame);
    panel(x-w/2,x+w/2,y+H*0.68,y+H*0.68+0.054,0.050,frame);
  }
}
const shadowRoof=[0.18,0.2,0.23];
