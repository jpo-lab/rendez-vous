// references/13-quai-voltaire.md. This is one street bay of a larger IGN
// footprint. Keep the back, the opposite street entrance and both neighbours.
import { terrain } from "./data.js";
import { kit } from "./landmarks.js";

export function voltaireWall(r) {
  if (r.length !== 42 || Math.hypot(r[0][0]-1588.72,r[0][1]-1928.51)>0.04 ||
      Math.hypot(r[41][0]-1585.50,r[41][1]-1926.84)>0.04) return null;
  return {left:r[0],right:r[41],backLeft:r[1],backRight:r[40]};
}

export function buildVoltaire(wall,top,geo,W) {
  const {left:A,right:B,backLeft:C,backRight:D}=wall;
  const width=Math.hypot(B[0]-A[0],B[1]-A[1]), mid=width/2;
  const ex=[(B[0]-A[0])/width,(B[1]-A[1])/width], ez=[-ex[1],ex[0]];
  const footA=terrain(...A)+0.15,footB=terrain(...B)+0.15;
  const F={cx:A[0],cz:A[1],base:(footA+footB)/2,ex,ez};
  const {L,N,box,face,vault}=kit(F,geo,64);
  const G=k=>geo(F.cx,F.cz,k);
  W.front13={base:F.base,width,footA,footB};
  // Each side follows its own surveyed party line as it recedes.
  function inset(a,b,d){
    const dx=b[0]-a[0],dz=b[1]-a[1], k=-d/(dx*ez[0]+dz*ez[1]);
    return [a[0]+k*dx,a[1]+k*dz];
  }
  const bounds=d=>[inset(A,C,d),inset(B,D,d)];
  const stone=[0.65,0.55,0.425], pale=[0.77,0.68,0.52], shadow=[0.39,0.33,0.27];
  const paint=[0.012,0.020,0.019], bevel=[0.038,0.049,0.044], iron=[0.026,0.028,0.027];
  const pane=[0.13,0.16,0.18], front=N(0,0,1), up=[0,1,0], down=[0,-1,0];
  const uv=[0,1,0,1], at=(p,h)=>[p[0],F.base+h,p[1]];
  const panel=(key,x,X,y,Y,z,c)=>G(key).quad(L(x,y,z),L(X,y,z),L(X,Y,z),L(x,Y,z),front,[x/6,X/6,y/6,Y/6],c);
  function band(x,X,y,Y,z,Z,c) {
    box("trim",x,X,y,Y,z,Z,c);
    G("trim").quad(L(x,y,z),L(X,y,z),L(X,y,Z),L(x,y,Z),down,uv,shadow);
  }
  const sill=6.70, terrace=12.05, roof=16.05;
  const [a,b]=bounds(2.2), [c,d]=bounds(5.7), [e,f]=bounds(10);
  // M1–M4. Close the notch with two plain party walls, ledge and roof planes.
  for(const [left,right,n,h] of [[A,e,N(1,0,0),20.60],[B,f,N(-1,0,0),23.80]])
    G("trim").quad(at(left,terrace-0.2),at(right,terrace-0.2),at(right,h),at(left,h),n,[0,1.6,0,1.6],shadow);
  G("trim").quad(at(e,15.8),at(f,15.8),[f[0],top,f[1]],[e[0],top,e[1]],front,uv,shadow);
  for(const [p,q,r,s,h,H] of [[A,B,a,b,terrace,terrace],[a,b,c,d,roof,16.85],[c,d,e,f,16.85,15.8]])
    G("zinc").quad(at(p,h),at(q,h),at(s,H),at(r,H),up,uv,shadow);
  const along=p=>(p[0]-A[0])*ex[0]+(p[1]-A[1])*ex[1];
  panel("trim",along(a),along(b),terrace,roof,-2.2,stone);
  band(along(a),along(b),15.89,roof,-2.2,-2.05,pale);
  // D1. No through passage in the reference. Solid sides and a recessed gate.
  const x=0.68,X=x+2.29,m=(x+X)/2, spring=5.39-1.145;
  face("trim",(s,y)=>[s,y-0.28,0],[0,0,1],0,width,sill+0.28,[{c:m,w:X-x,s:spring+0.28}],stone);
  vault("trim",(s,y,z)=>[m+s,y-0.28,z],X-x,spring+0.28,-0.20,0,shadow);
  const edge=(l,r,z)=>{const a=L(l,0,z),b=L(r,0,z); W.colliders.addSeg(a[0],a[2],b[0],b[2],"b");};
  edge(0,x,0);edge(x,X,-0.2);edge(X,width,0);
  panel("trim",x,X,-0.28,5.39,-0.20,paint);
  // F1. Shallow segmental head, two vertical lights under one curved light.
  const xl=1.10,xr=2.52, y0=6.78,y1=10.72;
  panel("trim",0,xl,sill,terrace,0,stone);
  panel("trim",xr,width,sill,terrace,0,stone);
  band(xl,xr,sill,y0,-0.13,0,stone);
  for(const [p,normal] of [[xl,1],[xr,-1]])
    G("trim").quad(L(p,y0,0),L(p,y0,-0.13),L(p,y1,-0.13),L(p,y1,0),N(normal,0,0),uv,shadow);
  W.mats.voltaireGlass ??= W.mats.trim.clone();
  Object.assign(W.mats.voltaireGlass,{roughness:0.12,metalness:0.46,envMapIntensity:1.3});
  panel("voltaireGlass",xl,xr,y0,y1,-0.13,pane);
  for(let i=0;i<48;i++) {
    const p=i/24-1,q=(i+1)/24-1;
    const l=1.81+0.71*p,r=1.81+0.71*q,lY=y1-0.18*p*p,rY=y1-0.18*q*q;
    G("trim").quad(L(l,lY,0),L(r,rY,0),L(r,terrace,0),L(l,terrace,0),front,[l/6,r/6,lY/6,terrace/6],stone);
    G("trim").quad(L(l,lY,0),L(r,rY,0),L(r,rY,-0.13),L(l,lY,-0.13),down,uv,shadow);
  }
  band(0,width,sill-0.18,sill,0,0.60,pale);
  band(0,width,terrace-0.20,terrace,0,0.22,pale);
  band(0,width,sill-0.26,sill-0.18,0,0.52,stone);
  band(0,width,terrace-0.32,terrace-0.20,0,0.13,stone);
  band(0,width,terrace-0.40,terrace-0.32,0,0.075,pale);
  panel("voltaireGlass",1.1,2.55,terrace,15.15,-2.18,pane);

  // D2–D4. Solid moulding profiles. The twin carved faces and leaf relief
  // remain plain pending measured side views. Keep both lamps unlit.
  const solid=(x,X,y,Y,z,Z,col=iron)=>box("trim",x,X,y,Y,z,Z,col,col);
  function rim(cx,cy,rx,ry,t,z,Z,col,start=0,end=Math.PI*2,segments=80){
    const pt=(a,h,d)=>L(cx+(rx+h)*Math.cos(a),cy+(ry+h)*Math.sin(a),d);
    for(let k=0;k<segments;k++){
      const a=start+(end-start)*k/segments,b=start+(end-start)*(k+1)/segments;
      G("trim").quad(pt(a,0,Z),pt(b,0,Z),pt(b,t,Z),pt(a,t,Z),front,uv,col);
      for(const [h,dir] of [[0,-1],[t,1]]) {
        const an=(a+b)/2;
        G("trim").quad(pt(a,h,z),pt(b,h,z),pt(b,h,Z),pt(a,h,Z),N(dir*Math.cos(an),dir*Math.sin(an),0),uv,col);
      }
    }
  }
  for(const [offset,t,Z,col] of [[0,0.12,0.075,pale],[0.12,0.10,0.038,stone],[0.22,0.07,0.10,pale]]) {
    rim(m,spring,1.145+offset,1.145+offset,t,0,Z,col,0,Math.PI);
    solid(x-offset-t,x-offset,0,spring,0,Z,col);
    solid(X+offset,X+offset+t,0,spring,0,Z,col);
  }
  solid(m-0.022,m+0.022,0,3.50,-0.20,-0.15,bevel);
  rim(m,4.50,0.75,0.49,0.062,-0.20,-0.14,bevel);
  rim(m,4.50,0.91,0.61,0.05,-0.20,-0.16,bevel);
  for(const dir of [-1,1]){
    const center=m+dir*0.57;
    for(const side of [-1,1]){
      const p=center+side*0.42;
      solid(p-0.035,p+0.035,1.39,3.38,-0.20,-0.14,bevel);
    }
    solid(center-0.455,center+0.455,1.36,1.44,-0.2,-0.14,bevel);
    rim(center,3.38,0.385,0.18,0.07,-0.20,-0.14,bevel,0,Math.PI);
    solid(center-0.16,center+0.16,1.18,1.23,-0.20,-0.13,iron);
    const p=m+dir*1.49;
    band(p-0.14,p+0.14,5.52,sill-0.26,0,0.18,stone);
    band(p-0.16,p+0.16,6.10,sill-0.26,0.18,0.36,pale);
    band(p-0.18,p+0.18,6.29,sill-0.26,0.36,0.48,stone);
    rim(m+dir*1.145,0,0.24,0.35,0.043,0,0.135,iron,
      dir<0?0:Math.PI/2,dir<0?Math.PI/2:Math.PI,24);
    rim(center,3.46,0.46,0.31,0.045,-0.2,-0.165,bevel,0,Math.PI);
    solid(p-0.22,p+0.22,-0.22,0.64,-0.04,0.115,shadow);
    solid(p-0.078,p+0.078,3.30,3.63,0,0.12);
    solid(p-0.043,p+0.043,3.43,3.52,0.11,0.46);
    solid(p-0.032,p+0.032,3.50,3.73,0.38,0.445);
    solid(p-0.14,p+0.14,3.72,3.78,0.27,0.55);
    for(let i=0;i<16;i++){
      const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
      const ring=(ang,r)=>L(p+0.124*Math.cos(ang)*Math.cos(r),3.78+0.19*Math.sin(ang),0.41+0.124*Math.cos(ang)*Math.sin(r));
      for(let j=0;j<32;j++){
        const u=j*Math.PI/16,v=(j+1)*Math.PI/16;
        G("trim").quad(ring(a,u),ring(a,v),ring(b,v),ring(b,u),N(Math.cos(u)*Math.cos(a),Math.sin(a),Math.sin(u)*Math.cos(a)),uv,iron);
      }
    }
  }
  for(let i=0;i<24;i++) {
    const a=i*Math.PI/12,b=a+Math.PI/12;
    const pipe=(a,h)=>L(width-0.066+0.04*Math.cos(a),h,0.09+0.04*Math.sin(a));
    G("trim").quad(pipe(a,0),pipe(b,0),pipe(b,terrace),pipe(a,terrace),
      N(Math.cos(a),0,Math.sin(a)),uv,[0.11,0.115,0.115]);
  }
  // F1, F3. Dark frames from the 2025 photographs.
  for(const p of [xl,xr-0.073])solid(p,p+0.073,y0,y1-0.165,-0.13,-0.075,bevel);
  solid(1.77,1.85,y0,9.64,-0.13,-0.072,bevel);
  for(const p of [1.10,1.79,2.48])solid(p,p+0.07,terrace,15.15,-2.18,-2.12,bevel);
  solid(1.1,2.55,14.19,14.27,-2.18,-2.12,bevel);
  rim(1.81,10.07,0.64,0.43,0.072,-0.13,-0.075,bevel,Math.PI,2*Math.PI);
  // B1–B3. Wrought iron scrolls in the front plane between solid rails.
  const guard=(y,z,l,r,count)=>{
    for (const h of [0.06,0.94]) {
      solid(l,r,y+h,y+h+0.045,z-0.026,z+0.026);
      for(const x of [l,r-0.035])solid(x,x+0.035,y+h,y+h+0.045,0,z);
    }
    const step=(r-l)/count;
    for(let j=0;j<=count;j++){
      const p=l+j*step;
      solid(p-0.014,p+0.014,y,y+0.97,z-0.02,z+0.02);
      for (const dir of [-1,1]) {
        if(j===0&&dir<0 || j===count&&dir>0)continue;
        const q=p+dir*step*0.32;
        solid(q-0.007,q+0.007,y+0.28,y+0.75,z-0.009,z+0.009);
        for (const h of [0.18,0.85]) {
          rim(p+dir*step*0.24,y+h,step*0.195,0.08,0.015,z-0.008,z+0.008,
            iron,dir>0?0:Math.PI,(dir>0?0:Math.PI)+Math.PI*1.8,24);
          if(dir>0) solid(q,q+step*0.36,y+(h<0.5?0.27:0.74),y+(h<0.5?0.29:0.76),z-0.01,z+0.01);
        }
      }
    }
  };
  guard(sill,0.58,0.18,width-0.18,8);
  guard(terrace,0.12,0.28,width-0.28,6);
  return [e,f];
}
