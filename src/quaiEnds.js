// Quay walls only. See references/9-quai-voltaire.md and
// references/17-quai-voltaire.md for image keys and measurement limits.
import * as THREE from "three";

export const quayEnds=[
  {no:9,a:[1616.53,1942.77],b:[1600.87,1934.81],wall:6,eaves:20.6,roofRun:10,
    axes:[1.91,5.52,9.01,12.50,15.86],circles:[1.82,5.50,9.03,12.52],
    levels:[[6.90,4.43,6.80,12.62],[12.98,3.26,12.62,17.28],[17.56,2.34,17.28,20.6]]},
  {no:17,a:[1572.25,1920.15],b:[1565.22,1916.51],wall:31,eaves:19.5,roofRun:4,
    axes:[1.59,4.00,6.32],
    levels:[[5.45,1.84,5.13,8.45],[8.54,3.01,8.45,12.36],[12.64,2.56,12.36,16],[16.45,1.96,16,19.5]]},
];

function lettering(text,bg,ink,font){
  const c=document.createElement("canvas");
  c.width=512;c.height=text==="9"?512:144;
  const g=c.getContext("2d");
  if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);}
  g.fillStyle=ink;g.textAlign="center";g.textBaseline="middle";g.font=font;
  g.fillText(text,256,c.height/2+6,505);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=12;
  return new THREE.MeshStandardMaterial({map,alphaTest:0.4,roughness:0.75});
}

// C, close crop. The heavier top and bottom rails are separate solids.
function balconyPanel(){
  const c=document.createElement("canvas");
  c.width=1024;c.height=288;
  const g=c.getContext("2d");
  g.lineWidth=7;g.strokeStyle="#241f1c";
  g.strokeRect(4,12,1016,264);
  for(const x of [92,512,932]){
    const w=x===512?235:65;
    g.strokeRect(x-w,35,2*w,218);
    g.beginPath();g.ellipse(x,144,0.52*w,84,0,0,2*Math.PI);g.stroke();
    for(const a of [-1,1])for(const b of [-1,1]){
      g.save();g.translate(x,144);g.scale(a*w/235,b);
      g.beginPath();g.moveTo(0,0);g.bezierCurveTo(45,0,49,58,4,49);
      g.bezierCurveTo(107,133,103,-24,168,12);
      g.bezierCurveTo(123,47,194,63,196,16);g.lineTo(235,16);g.stroke();g.restore();
    }
  }
  for(const x of [170,854]){
    g.strokeRect(x-3,10,6,268);
    for(const sign of [-1,1]){
      g.beginPath();g.arc(x+sign*49,144,48,0,2*Math.PI);g.stroke();
    }
  }
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=12;
  return new THREE.MeshStandardMaterial({map,alphaTest:0.39,roughness:0.58,metalness:0.35,side:THREE.DoubleSide});
}

export function buildQuayEnd(rec,k){
  const {W,base,width,outer,top,L,N,G,front,quad,panel,block,iron,face,vault,collision,windowBay,crown}=k;
  const {axes,levels,eaves,roofRun}=rec,nine=rec.no===9;
  const stone=nine?[0.67,0.54,0.37]:[0.72,0.60,0.45],lip=[0.79,0.69,0.54];
  const dark=[0.026,0.025,0.023],reveal=[0.37,0.28,0.18],glass=[0.025,0.031,0.034];
  const white=[1,1,1],uv=[0,1,0,1],zinc=[0.12,0.14,0.17];
  W.mats.quayPane ??= W.mats.voltaireGlass.clone();
  W.mats.quayPane.roughness=0.245;
  const railY=nine?6.80:8.45,depth=nine?0.84:0.83;
  const line=(x,y,X,Y,t,d,c)=>{
    const a=Math.atan2(Y-y,X-x),u=-Math.sin(a)*t/2,v=Math.cos(a)*t/2;
    G("trim").quad(L(x-u,y-v,d),L(X-u,Y-v,d),L(X+u,Y+v,d),L(x+u,y+v,d),front,uv,c);
  };
  function ring(x,y,r,t,z,c){
    const p=(j,R)=>L(x+R*Math.cos(j*Math.PI/32),y+R*Math.sin(j*Math.PI/32),z);
    for(let j=0;j<64;j++)G("trim").quad(p(j,r),p(j+1,r),p(j+1,r+t),p(j,r+t),front,uv,c);
  }
  function doorPanels(l,r,h,back,paint,edge,inset,parts){
    const m=(l+r)/2;
    panel(l,r,-0.30,h,back,paint);
    block(l,r,0.06,0.18,back,back+0.085,edge);
    for(const [a,b] of [[l,m],[m,r]]){
      for(const [y,Y] of parts){
        const x=a+0.14,X=b-0.14;
        block(x,X,y,Y,back,back+0.048,edge);
        block(x+0.052,X-0.052,y+0.055,Y-0.055,back+0.048,back+0.07,inset);
        block(x+0.105,X-0.105,y+0.11,Y-0.11,back+0.07,back+0.095,paint);
      }
      const p=(a+b)/2;
      if(nine){
        block(a+0.14,b-0.14,0.97,1.16,back,back+0.055,inset);
        for(const dx of [-0.1,0.1])block(p+dx-0.038,p+dx+0.038,1.02,1.1,back+0.055,back+0.16,dark);
      }
      block(p-0.11,p+0.11,1.03,1.085,back,back+0.14,nine?dark:[0.57,0.38,0.11]);
    }
    block(m-0.04,m+0.04,-0.19,h,back,back+0.112,edge);
  }
  function rectangular(l,r,y,Y,d,color){
    quad("quayPane",l,r,y,Y,-d,color);
    for(const x of [l-0.09,r])block(x,x+0.09,y,Y,-d,0.045,stone);
    block(l,r,Y,Y+0.08,-d,0.045,stone);
    block(l,r,y-0.1,y,-d,0.05,stone);
  }
  if(nine){
    // C. Four recessed oculi with radial lights above independent openings.
    const cuts=[0,3.62,7.23,10.72,14.20];
    rec.circles.forEach((x,i)=>{
      const l=cuts[i],r=cuts[i+1],a=x-0.805,b=x+0.805;
      panel(l,a,-0.3,3.4,0,stone);panel(b,r,-0.3,3.4,0,stone);
      panel(a,b,-0.3,0.10,0,stone);
      rectangular(a,b,0.1,3.4,0.20,i===3?[0.47,0.45,0.39]:glass);
      for(const t of [a-0.23,b])block(t,t+0.23,0,3.62,0,0.094,lip);
      block(a-0.23,b+0.23,3.4,3.61,0,0.14,lip);
      block(a-0.27,b+0.27,3.61,3.78,0,0.26,lip);
      block(a-0.37,b+0.37,3.78,3.87,0,0.29,zinc);
      block(a-0.19,b+0.19,3.87,4.07,0,0.17,lip);
      for(const direction of [-1,1]){
        const left=x+direction*1.21,right=x+direction*0.55;
        const pt=(p,y,d)=>L(p,y,d);
        G("trim").quad(pt(left,4.07,0.27),pt(right,4.26,0.27),pt(right,4.36,0.27),pt(left,4.17,0.27),front,uv,zinc);
        G("trim").quad(pt(left,4.17,0),pt(right,4.36,0),pt(right,4.36,0.27),pt(left,4.17,0.27),N(0,1,0),uv,zinc);
      }
      block(x-0.55,x+0.55,4.23,4.36,0,0.27,zinc);
      const y=5.15,radius=0.69;
      quad("quayPane",x-radius,x+radius,y-radius,y+radius,-0.16,glass);
      for(let j=0;j<64;j++){
        const angle=j*Math.PI/32,A=(j+1)*Math.PI/32;
        const p=(t,z)=>L(x+radius*Math.cos(t),y+radius*Math.sin(t),z);
        const q=t=>L(x+radius*Math.cos(t),j<32?railY:3.4,0);
        G("trim").quad(p(angle,0),p(A,0),q(A),q(angle),front,uv,stone);
        G("trim").quad(p(angle,0),p(A,0),p(A,-0.16),p(angle,-0.16),N(-Math.cos(angle),-Math.sin(angle),0),uv,reveal);
        if(j%8===0)line(x+0.33*Math.cos(angle),y+0.33*Math.sin(angle),x+radius*Math.cos(angle),y+radius*Math.sin(angle),0.024,-0.125,lip);
      }
      ring(x,y,0.32,0.037,-0.125,lip);
      ring(x,y,radius,0.095,0.035,lip);
      panel(l,x-radius,3.4,railY,0,stone);panel(x+radius,r,3.4,railY,0,stone);
      block(r-0.21,r+0.21,0,6.41,0,0.12,lip);
      for(let f=0;f<7;f++)panel(r-0.165+f*0.052,r-0.144+f*0.052,0.97,6.05,0.123,[0.55,0.44,0.32]);
      block(r-0.29,r+0.29,0,0.96,0,0.20,stone);
      block(r-0.31,r+0.31,6.05,6.37,0,0.19,lip);
      panel(l+0.28,l+0.76,1.83,2.35,0.034,dark);
    });
    const l=14.71,r=17.23,m=15.97,s=4.35;
    face("trim",(x,y)=>[x,y-0.3,0],[0,0,1],14.2,width,railY+0.3,[{c:m,w:r-l,s:s+0.3}],stone);
    vault("trim",(x,y,z)=>[m+x,y-0.3,z],r-l,s+0.3,-0.20,0,reveal);
    for(let i=0;i<64;i++){
      const rim=(j,r)=>L(m+r*Math.cos(j*Math.PI/64),s+r*Math.sin(j*Math.PI/64),0.06);
      G("trim").quad(rim(i,1.26),rim(i+1,1.26),rim(i+1,1.44),rim(i,1.44),front,uv,lip);
    }
    const wood=[0.34,0.125,0.043],brown=[0.19,0.057,0.014];
    quad("quayPane",l,r,s,5.61,-0.20,[0.13,0.15,0.16]);
    doorPanels(l,r,s,-0.20,wood,brown,[0.48,0.21,0.07],[[0.24,0.92],[1.21,3.85]]);
    for(const x of [m-0.63,m,m+0.63])block(x-0.034,x+0.034,s,5.61,-0.20,-0.135,wood);
    block(l,r,3.95,4.52,-0.2,-0.07,brown);
    block(m-0.53,m+0.53,4.04,4.39,-0.07,-0.042,wood);
    block(m-0.47,m+0.47,4.09,4.34,-0.042,-0.027,[0.33,0.20,0.07]);
    for(const x of [l-0.11,r-0.09])block(x,x+0.20,-0.1,0.36,0,0.23,dark);
    block(l,r,3.84,3.96,-0.2,-0.04,dark);
    W.mats.quayNumber=lettering("9","#18244a","#fcf7e2","bold 445px Georgia");
    quad("quayNumber",14.39,14.60,2.61,2.78,0.16,white);
    collision(0,l,0);collision(l,r,-0.20);collision(r,width,0);
  }else{
    // P3/P21. The left entrance is a gallery, the right is a carriage gate.
    for(const [x,X] of [[0,0.41],[3.44,4.48],[7.29,width]])panel(x,X,-0.30,5.13,0,stone);
    panel(0.41,3.44,4.12,5.13,0,stone);panel(4.48,7.29,4.2,5.13,0,stone);
    rectangular(0.41,3.44,-0.30,4.12,0.45,glass);
    panel(3.92,3.955,-0.1,5.13,0.007,reveal);
    panel(5.77,6.01,4.77,4.96,0.018,[0.063,0.068,0.11]);
    for(let x=0.48;x<3.44;x+=0.126)block(x,x+0.023,-0.3,4.12,-0.21,-0.178,[0.081,0.078,0.072]);
    for(const y of [0.49,1.63,3.60])block(0.41,3.44,y,y+0.032,-0.23,-0.174,dark);
    W.mats.dutko=lettering("DUTKO",null,"#33272b","bold 132px Helvetica");
    quad("dutko",1.47,2.38,4.41,4.7,0.018,white);
    rectangular(4.48,7.29,-0.30,4.20,0.23,glass);
    doorPanels(4.48,7.29,4.20,-0.22,[0.038,0.093,0.227],[0.019,0.046,0.107],[0.097,0.183,0.33],
      [[1.24,2.14],[2.25,3.07],[3.17,4.08]]);
    for(const x of [4.32,7.29])block(x,x+0.16,0,4.32,0,0.11,lip);
    block(4.32,7.45,4.20,4.34,0,0.11,lip);
    collision(0,0.41,0);collision(0.41,3.44,-0.18);collision(3.44,4.48,0);collision(4.48,7.29,-0.22);collision(7.29,width,0);
  }
  for(const [i,[y,h,lo,hi]] of levels.entries()){
    const centers=!nine&&!i?[1.58,4.02,6.34]:axes,w=nine?1.48:1.32;
    centers.forEach((x,j)=>{
      const start=j?(centers[j-1]+x)/2:0,end=j===centers.length-1?width:(x+centers[j+1])/2;
      windowBay(x,w,y,h,start,end,lo,hi,0,stone,false,2,nine?[5,4,3][i]:[3,2,4,2][i],"quayPane");
      if(!nine){
        for(const p of [x-w/2-0.14,x+w/2])block(p,p+0.14,y-0.05,y+h+0.16,0,0.104,lip);
        block(x-w/2-0.14,x+w/2+0.14,y+h,y+h+0.16,0,0.119,lip);
        if(i!==1){
          for(const offset of [0.06,i===0?0.39:0.57])block(x-w/2,x+w/2,y+offset,y+offset+0.042,0,0.092,dark);
        }
      }else if(i>0)iron(x-w/2,x+w/2,y,0.62,0.10);
      if(!nine&&i===2)block(x-1.04,x+1.04,15.68,15.81,0,0.31,lip);
      if(nine&&i<2){
        if(j>0){
          const a=centers[j-1]+1.01,b=x-1.01;
          for(const p of [a,b])panel(p,p+0.038,y,y+h,0.024,reveal);
          for(const p of [y,y+h])panel(a,b,p,p+0.038,0.024,reveal);
        }
        for(let j=0;j<32;j++){
          const point=(k,v,z=0.118)=>L(x+0.83*(k/16-1),y+h+0.13*(1-(k/16-1)**2)+v,z);
          G("trim").quad(point(j,0,0),point(j+1,0,0),point(j+1,0),point(j,0),N(0,-1,0),uv,reveal);
          G("trim").quad(point(j,0),point(j+1,0),point(j+1,0.10),point(j,0.10),front,uv,lip);
        }
      }
    });
    block(0,width,lo-0.13,lo,0,0.16,lip);
    if(i>0)block(0,width,lo-0.24,lo-0.13,0,0.09,stone);
  }
  block(0,width,railY-0.24,railY,0,depth,lip);
  block(0,width,railY-0.31,railY-0.24,0,depth-0.07,reveal);
  if(nine){
    W.mats.ironNine=balconyPanel();
    const bays=[0,3.62,7.23,10.72,14.2,width];
    for(let i=0;i<5;i++)quad("ironNine",bays[i],bays[i+1],railY,railY+1.01,depth-0.03,white);

    for(const x of [0.32,3.62,7.23,10.72,14.20,width-0.32]){
      for(const dx of [-0.19,0.19]){
        const p=x+dx;
        block(p-0.027,p+0.027,railY-1.37,railY-0.26,0,0.11,dark);
        for(let i=0;i<24;i++){
          block(p-0.028,p+0.028,railY-1.37+i/24,railY-1.37+(i+1)/24,0.092+0.61*(i/24)**2,0.168+0.61*(i/24)**2,dark);
        }
      }
    }
  }else{
    for(let j=0;j<11;j++){
      const x=0.29+j*(width-0.58)/10;
      for(let t=0;t<3;t++)block(x-0.105,x+0.105,railY-0.79+0.19*t,railY-0.60+0.19*t,0,0.26+t*0.18,stone);
    }
    for(let j=0;j<=52;j++){
      const p=0.06+(width-0.12)*j/52;
      block(p-0.014,p+0.014,railY,railY+1,depth-0.06,depth-0.03,dark);
    }
  }
  for(const y of [railY+0.06,railY+0.96]){
    block(0,width,y,y+0.054,depth-0.08,depth,dark);
    for(const x of [0,width-0.04])block(x,x+0.04,y,y+0.054,0,depth,dark);
  }
  for(let j=0;j<24;j++){
    const pipe=(i,h)=>L((nine?width-0.078:0.075)+0.044*Math.cos(i*Math.PI/12),h,0.095+0.044*Math.sin(i*Math.PI/12));
    G("trim").quad(pipe(j,0),pipe(j+1,0),pipe(j+1,eaves),pipe(j,eaves),N(Math.cos(j*Math.PI/12),0,Math.sin(j*Math.PI/12)),uv,nine?reveal:lip);
  }
  block(0,width,eaves-0.36,eaves-0.19,0,0.24,stone);
  block(0,width,eaves-0.19,eaves,0,0.46,lip);
  // Keep the existing rear cap. Its two new vertices follow the actual
  // party edges, so lowering the terrace never changes the courtyard walls.
  function section(d){
    return [[rec.a,outer[1]],[rec.b,outer.at(-2)]].map(([p,q])=>{
      const x=q[0]-p[0],z=q[1]-p[1],t=-d/(x*front[0]+z*front[2]);
      return [p[0]+x*t,p[1]+z*t];
    });
  }
  const roof=nine?[[0,eaves],[1.5,21.5],[4,22.7],[8,24.0],[roofRun,top-base]]:
    [[0,eaves],[1.9,eaves],[2.5,20.52],[roofRun,top-base]];
  for(let j=1;j<roof.length;j++){
    const [d,y]=roof[j-1],[D,Y]=roof[j],ab=section(d),cd=section(D);
    const pt=([x,z],h)=>[x,base+h,z],len=Math.hypot(D-d,Y-y);
    G("zinc").quad(pt(ab[0],y),pt(ab[1],y),pt(cd[1],Y),pt(cd[0],Y),
      N(0,(D-d)/len,(Y-y)/len),[0,width/4,d/4,D/4],[0.8,0.81,0.83]);
    for(let i=0;i<2;i++){
      const bottom=Math.min(y,Y,eaves)-0.1;
      G("trim").quad(pt(ab[i],bottom),pt(cd[i],bottom),pt(cd[i],Y),pt(ab[i],y),N(i?1:-1,0,0),uv,stone);
      if(!nine)G("trim").quad(pt(ab[i],y),pt(cd[i],Y),pt(cd[i],Math.max(23.6,Y)),pt(ab[i],Math.max(23.6,y)),N(i?-1:1,0,0),uv,reveal);
    }
  }
  if(!nine){
    block(0,width,eaves,eaves+0.60,-0.20,0.10,stone);
    block(0,width,eaves+0.60,eaves+0.68,-0.22,0.16,zinc);
  }
  for(const x of axes){
    const y=eaves+(nine?0.30:2.60),Y=y+(nine?1.96:1.60),d=nine?-0.31:-2.13;
    block(x-0.81,x+0.81,eaves,Y+0.18,d-(nine?3.6:1.31),d,zinc);
    if(!nine)block(x-0.78,x+0.78,y-0.15,y,d-0.05,d+0.17,lip);
    quad("quayPane",x-0.65,x+0.65,y,Y,d+0.012,[0.13,0.16,0.2]);
    for(const p of [x-0.67,x-0.028,x+0.614])block(p,p+0.056,y,Y,d,d+0.08,lip);
    panel(x-0.65,x+0.65,y+0.74,y+0.79,d+0.062,lip);
    if(nine)iron(x-0.67,x+0.67,y,0.57,d+0.15);
    for(let j=0;j<32;j++){
      const point=(i,h,z=d+0.18)=>{const u=i/16-1;return L(x+0.92*u,Y+0.12+h+0.24*(1-(nine?Math.abs(u):u*u)),z)};
      const edge=i=>L(x+0.92*(i/16-1),Y+0.10,d+0.18);
      G("trim").quad(edge(j),edge(j+1),point(j+1,0),point(j,0),front,uv,zinc);
      G("trim").quad(point(j,0.12),point(j+1,0.12),point(j+1,0.12,d-1.1),point(j,0.12,d-1.1),N(0,1,0),uv,zinc);
      G("trim").quad(edge(j),edge(j+1),L(x+0.92*((j+1)/16-1),Y+0.10,d-0.20),L(x+0.92*(j/16-1),Y+0.10,d-0.20),N(0,-1,0),uv,reveal);
      G("trim").quad(point(j,0),point(j+1,0),point(j+1,0.12),point(j,0.12),front,uv,zinc);
    }
  }
  return section(roofRun);
}
