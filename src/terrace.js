// Reusable café components. All dimensions in metres in the front's local frame.
// The wall is at depth 0, positive depth points out towards the street.
import * as THREE from "three";
import {terrain} from "./data.js";

export function terraceMaterials() {
  const cloth = document.createElement("canvas");
  cloth.width=1024; cloth.height=128;
  const ctx=cloth.getContext("2d");
  const fold=ctx.createLinearGradient(0,0,0,128);
  fold.addColorStop(0,"#66142c"); fold.addColorStop(.18,"#a22844");
  fold.addColorStop(.92,"#871932"); fold.addColorStop(1,"#561229");
  ctx.fillStyle=fold; ctx.fillRect(0,0,1024,128);
  ctx.fillStyle="#ffda94"; ctx.font="bold 73px Georgia, serif";
  ctx.textAlign="center"; ctx.fillText("RUC",512,88);
  ctx.fillStyle="#37101a55";
  for(let i=0;i<1024;i+=4) ctx.fillRect(i,0,.6,128);
  const map=new THREE.CanvasTexture(cloth);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=8;
  const spot=document.createElement("canvas");
  spot.width=spot.height=128;
  const c=spot.getContext("2d"), fade=c.createRadialGradient(64,64,0,64,64,64);
  fade.addColorStop(0,"white"); fade.addColorStop(.56,"rgba(255,255,255,.47)");
  fade.addColorStop(1,"rgba(255,255,255,0)");
  c.fillStyle=fade; c.fillRect(0,0,128,128);
  const falloff=new THREE.CanvasTexture(spot);
  const decal={map:falloff,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2};
  return {
    valance:new THREE.MeshStandardMaterial({map,roughness:.92,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.22}),
    cafeGlass:new THREE.MeshStandardMaterial({color:0x7191a2,roughness:.15,metalness:.52,envMapIntensity:1.65,transparent:true,opacity:.3,depthWrite:false}),
    cafeGlow:new THREE.MeshBasicMaterial({...decal,color:0xffa556,opacity:.19,blending:THREE.AdditiveBlending}),
    seatShadow:new THREE.MeshBasicMaterial({...decal,color:0x120d10,opacity:.64}),
  };
}

const up=[0,1,0], down=[0,-1,0], uv=[0,1,0,1], white=[1,1,1];
const wood=[.066,.029,.018], iron=[.033,.026,.021], cane=[.83,.69,.43], brass=[.71,.42,.14];
const scale=(c,s)=>c.map(v=>v*s);
export function terraceKit({at,n,right,left,g,world}) {
  function box(x,y,z,w,h,d,color,key="trim") {
    const a=x-w/2, b=x+w/2, f=z+d/2, r=z-d/2, Y=y+h;
    const q=g(key);
    for (const [u,N] of [[f,n],[r,scale(n,-1)]])
      q.quad(at(a,y,u),at(b,y,u),at(b,Y,u),at(a,Y,u),N,uv,color);
    for (const [u,N] of [[a,left],[b,right]])
      q.quad(at(u,y,r),at(u,y,f),at(u,Y,f),at(u,Y,r),N,uv,color);
    for (const [v,N] of [[y,down],[Y,up]])
      q.quad(at(a,v,r),at(b,v,r),at(b,v,f),at(a,v,f),N,uv,color);
  }
  function pavement(x,z) {
    const [X,,Z]=at(x,0,z);
    return terrain(X,Z)+world.liftAt(X,Z);
  }
  function pool(x,z,w,d,key) {
    const p=(a,b)=>at(a,pavement(a,b)+.012,b);
    g(key).quad(p(x-w,z-d),p(x+w,z-d),p(x+w,z+d),p(x-w,z+d),up,uv);
  }
  function chair(x,z) {
    const y=pavement(x,z);
    for (const a of [-.18,.18]) for(const b of [-.16,.16])
      box(x+a,y-.028,z+b,.034,b<0?.94:.48,.034,wood);
    box(x,y+.425,z,.42,.054,.39,cane);
    box(x,y+.55,z-.16,.35,.3,.028,cane);
    for(const h of [.52,.85]) box(x,y+h,z-.16,.4,.035,.045,wood);
    for(const u of [-.13,-.095,.095,.13]) box(x+u,y+.55,z-.14,.014,.29,.012,wood);
  }
  function seating(x,z) {
    const y=pavement(x,z);
    pool(x,z-.09,1.08,.57,"seatShadow");
    for (const s of [-1,1]) chair(x+s*.51,z-.22);
    box(x,y-.025,z+.08,.34,.065,.34,iron);
    box(x,y+.04,z+.08,.066,.68,.066,iron);
    // Faceted brass rim with a pale top, merged into the street chunk.
    const point=(a,h)=>at(x+.304*Math.cos(a),y+h,z+.08+.304*Math.sin(a));
    for(let i=0;i<20;i++){
      const a=i*Math.PI/10, b=(i+1)*Math.PI/10, m=(a+b)/2;
      const normal=n.map((v,j)=>v*Math.sin(m)+right[j]*Math.cos(m));
      g("bronze").quad(point(a,.71),point(b,.71),point(b,.75),point(a,.75),normal,uv,brass);
      g("trim").quad(at(x,y+.75,z+.08),point(a,.75),point(b,.75),at(x,y+.75,z+.08),up,uv,white);
    }
    const [a,,b]=at(x-.49,0,z-.09), [c,,d]=at(x+.49,0,z-.09);
    world.colliders.addSeg(a,b,c,d,"t",.34);
  }
  function canopy(x,X,y,depth,joins,labels) {
    const a=x-depth*joins[0],b=X+depth*joins[1], rise=.84;
    const length=Math.hypot(depth,rise);
    const normal=[n[0]*rise/length,depth/length,n[2]*rise/length];
    const roof=[at(x,y+rise,0),at(X,y+rise,0),at(b,y,depth),at(a,y,depth)];
    g("trim").quad(...roof,normal,uv,[.36,.017,.054],[.55,.03,.07]);
    g("trim").quad(...roof,scale(normal,-1),uv,[.16,.008,.02]);
    for(let j=0;j<labels;j++){
      const u=a+(b-a)*j/labels, v=a+(b-a)*(j+1)/labels;
      g("valance").quad(at(u,y-.37,depth),at(v,y-.37,depth),at(v,y,depth),at(u,y,depth),n,uv);
      if(j) box(u,y-.38,depth,.024,.4,.04,wood);
    }
    box((a+b)/2,y-.38,depth,b-a,.018,.025,[.18,.01,.025]);
    for(const [u,N,j] of [[x,left,joins[0]],[X,right,joins[1]]]) if(!j)
      g("trim").quad(at(u,y+rise,0),at(u,y,depth),at(u,y-.37,depth),at(u,y+rise-.37,0),N,uv,[.31,.012,.032]);
  }
  return {box,pool,seating,canopy};
}
