// Per-edge dimensions come from references/<block>-<id>.md via tools/block.mjs.
// Photos and survey metadata stay out of the offline bundle.
import * as THREE from "three";
import surveyed from "./surveyed.json";

const sites=new Map(Object.values(surveyed).flat().map(r=>[parseInt(r.id,10),{...r,batch:true}]));
export function surveyedRecord(index,outer) {
  const r=sites.get(index);
  if(!r)return;
  const same=(p,q)=>p&&p[0]===q[0]&&p[1]===q[1];
  if(same(outer[r.wall],r.b)&&same(outer[(r.wall+1)%outer.length],r.a))return r;
}

const dark=[0.022,0.026,0.028],zinc=[0.14,0.16,0.18],pale=[0.81,0.73,0.58];
const paint={green:[0.013,0.067,0.045],grille:dark,cream:[0.72,0.58,0.39],
  grey:[0.4,0.49,0.53],navy:[0.012,0.035,0.075],awning:[0.043,0.036,0.03]};
const signs=[...sites.values()].flatMap(r=>r.ground.filter(g=>g.label));
function lettering(){
  const c=document.createElement("canvas");
  c.width=2880;c.height=128*signs.length;
  const g=c.getContext("2d");
  g.textAlign="center";g.textBaseline="middle";
  signs.forEach(({label,type,l,r},i)=>{
    g.fillStyle=new THREE.Color(...paint[type]).getStyle();
    g.fillRect(0,i*128,c.width,128);
    g.fillStyle=["grey","cream"].includes(type)?"#353231":"#f2e3b8";
    g.font=type==="navy"?"62px Helvetica":"68px Georgia";
    g.save();g.translate(c.width/2,i*128+64);g.scale(c.width/(220*(r-l)),1);
    g.fillText(label,0,0,190*(r-l));g.restore();
  });
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=12;
  return new THREE.MeshStandardMaterial({map,roughness:0.8});
}

export function buildBlock(rec,{W,width,L,N,G,front,quad,panel,block,iron,face,vault,collision,windowBay,crown}){
  const {eaves:E,rows,ground,roof}=rec;
  const stone=({square:[0.73,0.65,0.5],round:[0.69,0.58,0.43],stacks:[0.61,0.48,0.32],pediment:[0.73,0.62,0.46]})[roof.type];
  const gates=ground.filter(g=>g.type==="arch");
  const long=roof.type==="stacks";
  const floor=rows[0].y-0.14;
  const strip=(l,r,y,Y,c=stone)=>{if(r>l&&Y>y)panel(l,r,y,Y,0,c)};
  function arch({l,r,h}){
    const w=r-l,x=(l+r)/2,s=h-w/2;
    face("trim",(u,y)=>[u,y-0.35,0],[0,0,1],l,r,rows[1].y+0.21,[{c:x,w,s:s+0.35}],stone);
    vault("trim",(u,y,z)=>[x+u,y-0.35,z],w,s+0.35,-0.3,0,pale);
    panel(l,r,-0.35,h,-0.3,[0.009,0.013,0.016]);
    block(l,r,s-0.09,s,-0.3,-0.19,dark);
    block(x-0.04,x+0.04,0,s,-0.3,-0.21,dark);
    for(const u of [l+0.1,x+0.09]){
      const v=u+w/2-0.2;
      for(const p of [u,v-0.065])block(p,p+0.065,0.24,s-0.22,-0.3,-0.245,dark);
      for(const y of [0.22,0.83,s-0.28])block(u,v,y,y+0.065,-0.3,-0.24,dark);
    }
    for(const u of [l-0.17,r])block(u,u+0.17,-0.35,s,0,0.14);
    for(let i=0;i<64;i++){
      const arc=(k,t)=>L(x+(w/2+t)*Math.cos(k*Math.PI/64),s+(w/2+t)*Math.sin(k*Math.PI/64),0.14);
      G("trim").quad(arc(i,0),arc(i+1,0),arc(i+1,0.17),arc(i,0.17),front,[0,1,0,1],pale);
    }
    for(let i=1;i<6;i++){
      const a=Math.PI*i/6,u=w/2*Math.cos(a),v=w/2*Math.sin(a);
      const point=(t,d)=>L(x+u*t+v*d,s+v*t-u*d,-0.22);
      G("trim").quad(point(0,-0.015),point(0,0.015),point(1,0.015),point(1,-0.015),front,[0,1,0,1],zinc);
    }
  }
  let last=0;
  for(const g of ground){
    const {l,r,h,type,xs=[]}=g;
    strip(last,l,-0.35,floor); last=r;
    if(type==="arch"){arch(g);continue}
    strip(l,r,h,floor);
    if(type==="boards"){
      panel(l,r,-0.35,h,0.02,[0.55,0.37,0.21]);
      block(l,r,0.2,0.33,0,0.11,stone);continue
    }
    const c=paint[type]||dark,y=g.label?h-0.56:h-0.1;
    quad("voltaireGlass",l,r,-0.35,y,-0.16,[0.037,0.055,0.061]);
    for(const p of [l,r-0.12])block(p,p+0.12,-0.35,y,-0.16,0.045,c);
    for(let i=1;i<xs.length;i++){
      const p=(xs[i-1]+xs[i])/2;
      block(p-0.07,p+0.07,-0.35,y,-0.16,0.04,c);
    }
    if(type==="grey"||type==="cream"){
      for(const p of xs){
        for(const side of [-1,1])block(p+side*0.76-0.04,p+side*0.76+0.04,0.22,y,-0.16,0.015,c);
      }
      block(l,r,0.26,0.61,-0.15,0.035,c);
    }
    block(l,r,y,h,-0.16,0.08,c);
    if(type==="grille")for(let u=0.16;u<r-l;u+=0.13)panel(l+u-0.025,l+u,0,y,0.01,zinc);
    if(type!=="grille"){
      block(l,r,y-0.86,y-0.77,-0.16,-0.04,c);
      block(l,r,-0.3,0.26,-0.16,0.035,c);
      if(!xs.length)block((l+r)/2-0.036,(l+r)/2+0.036,0.25,y,-0.16,-0.055,c);
    }
    if(type==="canopy"){
      block(l-0.2,r+0.2,y-0.16,y,0,1.04,c);
      block(l,r,y-0.22,y-0.16,0,0.88,zinc);
    }
    if(type==="awning"){
      block(l,r,h-0.12,h,0,1.87,c);
      block(l,r,y,h,1.84,1.91,c);
    }
    if(g.label){
      W.mats.blockSigns??=lettering();
      const i=signs.indexOf(g),n=signs.length;
      quad("blockSigns",l,r,y,h,type==="awning"?1.925:0.09,[1,1,1],[0,1,1-(i+1)/n+0.006,1-i/n-0.006]);
    }
  }
  strip(last,width,-0.35,floor);
  last=0;
  for(const {l,r} of gates){collision(last,l,0);collision(l,r,-0.3);last=r}
  collision(last,width,0);

  rows.forEach(({xs,ws,y,top,guard,shape},i)=>{
    const lo=y-0.14,hi=i===rows.length-1?E:rows[i+1].y-0.14;
    // End the mezzanine at each carriage opening.
    const breaks=i===0?gates:[];
    for(let j=0;j<xs.length;j++){
      const x=xs[j],w=ws[j],l=x-w/2,r=x+w/2;
      const a=breaks.find(g=>g.r<x&&g.l>xs[j-1])?.r??(j?(xs[j-1]+x)/2:0);
      const b=breaks.find(g=>g.l>x&&g.r<xs[j+1])?.l??(j+1<xs.length?(xs[j+1]+x)/2:width);
      windowBay(x,w,y,top-y,a,b,lo,hi,0,stone,false,w>3?4:2,top-y>2.6?4:3);
      if(long&&i>0){
        for(const p of [l-0.18,r+0.085])block(p,p+0.095,y-0.1,top+0.12,0,0.098,stone);
        if(i<4)block(l-0.29,r+0.29,top+0.1,top+0.23,0,0.32);
      }
      if(roof.type==="round"&&i===0)panel(l,r,top-0.94,top-0.87,-0.13,pale);
      if(shape==="segment"){
        // Mask the two corners to give the light its shallow segmental head.
        for(let n=0;n<24;n++){
          const point=(k,outer)=>L(l+w*k/24,top+(outer?0.04:-0.14*(k/12-1)**2),0.012);
          G("trim").quad(point(n,false),point(n+1,false),point(n+1,true),point(n,true),front,[0,1,0,1],pale);
        }
        crown(x,w+0.24,top+0.1,0.14,0.1,pale,true);
      }
      if(roof.type==="pediment"||roof.type==="round"){
        for(const p of [l-0.15,r+0.09])block(p,p+0.06,y-0.1,top+0.1,0,0.07,stone);
      }
      if(guard==="iron"||guard==="boxes")iron(l,r,y,0.65,0.1);
      if(guard==="boxes"){
        block(l-0.12,r+0.12,y-0.12,y+0.15,0.04,0.4,[0.24,0.1,0.06]);
        block(l-0.07,r+0.07,y+0.15,y+0.29,0.1,0.38,[0.1,0.15,0.056]);
        for(let k=0;k<10;k++){
          const p=l+k*w/10,t=y+0.25+Math.sin(k*7+x)*0.09;
          block(p,p+0.125,t,t+0.11,0.29,0.43,k%3?[0.55,0.087,0.064]:pale);
        }
      }
      if(guard==="stone"){
        for(let k=0;k<7;k++){const p=l+k*(w-0.08)/6;block(p,p+0.08,y,y+0.47,0,0.16)}
        block(l-0.1,r+0.1,y+0.47,y+0.55,0,0.21);
      }
      if(guard==="shutters")for(const p of [l-0.64,r+0.1])block(p,p+0.54,y,top,0,0.075,[0.84,0.82,0.76]);
    }
    if(guard==="rail"||guard==="balcony"){
      const [l,r,Y]=rec.balcony||[0,width,y];
      block(l,r,Y-0.2,Y,0,0.83);iron(l,r,Y,1,0.8);
      block(l,r,Y+0.97,Y+1.02,0.76,0.84,dark);
      for(const p of [l,r-0.045])block(p,p+0.045,Y,Y+1,0,0.8,dark);
      if(long){
        for(const p of xs.slice(0,6)){
          block(p-0.85,p+0.85,Y+0.09,Y+0.34,0.29,0.67,[0.18,0.12,0.073]);
          for(let j=0;j<5;j++) {
            const u=p-0.8+j*0.32;
            block(u,u+0.32,Y+0.34,Y+0.96+0.21*Math.sin(17*u),0.31,0.65,[0.09,0.129,0.036]);
          }
        }
      }
    }else if(!breaks.length)block(0,width,lo-0.06,lo,0,0.12);
  });
  block(0,width,E-0.33,E-0.15,0,0.22,stone);
  block(0,width,E-0.15,E,0,0.42);
  if(long){
    block(0,width,E-1.31,E-1.16,0,0.21);
    for(let p=0.4;p<width-0.12;p+=0.95)block(p,p+0.17,E-0.68,E-0.33,0,0.34);
  }
  // Only the visible front pitch. Keep the existing map cap behind it.
  const rise=long?0.46:roof.top-E-0.14,d=long?1.95:1.3;
  G("zinc").quad(L(0,E,0),L(width,E,0),L(width,E+rise,-d),L(0,E+rise,-d),
    N(0,d/Math.hypot(d,rise),rise/Math.hypot(d,rise)),[0,width/5,0,0.65],[0.72,0.72,0.72]);
  block(0,width,E,E+rise,-d-0.2,-d,zinc);
  for(const x of [0,width]){
    G("trim").quad(L(x,E,0),L(x,E+rise,-d),L(x,E,-d),L(x,E,0),N(x?1:-1,0,0),[0,1,0,1],stone);
  }
  for(const x of roof.xs){
    if(long){
      block(x-0.52,x+0.52,E,E+2.75,-2.7,-2.02,stone);
      block(x-0.59,x+0.59,E+2.75,E+2.88,-2.75,-1.97,zinc);
      continue
    }
    const w=roof.w*(roof.type==="pediment"?0.62:1),y=E+0.09,t=roof.top-0.28;
    const col=roof.type==="square"?zinc:pale;
    block(x-w/2-0.12,x+w/2+0.12,E,t,-d,0.016,col);
    quad("voltaireGlass",x-w/2,x+w/2,y,t,0.025,[0.072,0.085,0.09]);
    panel(x-0.027,x+0.027,y,t,0.043,pale);
    panel(x-w/2,x+w/2,(y+t)/2-0.022,(y+t)/2+0.022,0.043,pale);
    if(roof.type==="square")block(x-w/2-0.19,x+w/2+0.19,t,t+0.14,-d,0.2,col);
    else crown(x,roof.w+0.25,t,0.28,0.19,roof.type==="pediment"?[0.32,0.17,0.12]:col,roof.type==="round");
  }
}
