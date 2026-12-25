// references/cafe-ruc.md. The measured map endpoints select the two returns.
// Sizes behind glass, terrace positions and dawn lighting are visual estimates.
import {terraceKit} from "./terrace.js";

const faces=[
  {start:[1847.24,1463.06],end:[1857.4,1434.47],upper:8,from:22.05,
    breaks:[0,2.75,5.54,8.29],door:1,tables:[1.21,6.39],labels:3},
  {start:[1857.4,1434.47],end:[1853.18,1419.7],upper:5,from:0,
    breaks:[0,3.5,6.26,9.14,11.92,15.36],door:2,tables:[1.32,3.34,5.38,9.97,11.92,13.94],labels:3},
];
const matches=(v,[x,z])=>Math.hypot(v[0]-x,v[2]-z)<.02;
export const rucFace=(A,B)=>faces.find(f=>matches(B,f.start)&&matches(A,f.end));

const dark=[.055,.022,.017],metal=[.62,.34,.095], red=[.235,.024,.038];
const up=[0,1,0],uv=[0,1,0,1], white=[1,1,1];
export function buildRuc(record,frame) {
  const {g,n,at,base,mezz,foot,width,joins,band,panel,side,left,right,tint}=frame;
  const {box,canopy,seating,pool}=terraceKit(frame);
  const {from,breaks,door,tables,labels}=record;
  const floor=base+.22, cap=base+3.93;
  const bounds=breaks.map((u,i)=>i===breaks.length-1?width:from+u);
  canopy(from,width,base+3.13,2.22,[from?0:joins[0],joins[1]],labels);
  // A shallow room per opening, with a separate reflective pane and reveal.
  for(let j=0;j<bounds.length-1;j++){
    const x=bounds[j],X=bounds[j+1],m=(x+X)/2,w=X-x;
    const a=x+.16,b=X-.16, entry=j===door, d=entry?-.29:-.07;
    const back=-1.42;
    panel(x,a,foot,cap,0,dark,"trim"); panel(b,X,foot,cap,0,dark,"trim");
    panel(a,b,foot,cap,back,[.15,.065,.036],"trim");
    side(a,foot,cap,back,0,right,dark,"trim"); side(b,foot,cap,0,back,left,dark,"trim");
    for(const [y,N] of [[floor,up],[cap,[0,-1,0]]])
      g("trim").quad(at(a,y,back),at(b,y,back),at(b,y,0),at(a,y,0),N,uv,dark);
    panel(a,b,foot,floor+.12,d,dark,"trim");
    panel(a,b,floor+.12,cap,d,white,"cafeGlass");
    for(const u of [a,m,b]) box(u,floor,d,.07,cap-floor,.105,dark);
    for(const y of [floor+.12,floor+2.22]) box(m,y,d,b-a,.085,.12,dark);
    if(entry){
      for(const sign of [-1,1]) box(m+sign*.105,floor+.82,d+.083,.033,.46,.045,metal,"bronze");
      pool(m,.77,1.13,.76,"cafeGlow");
    } else {
      box(m,floor,-1.18,w-.41,.89,.3,red);
      box(m,floor+.39,-.93,w-.41,.15,.39,red);
      box(m,floor,-.49,.09,.73,.09,dark);
      box(m,floor+.73,-.49,w*.49,.054,.52,[.41,.28,.17]);
    }
    // Local warm falloff on the timber, with no per-window dynamic lights.
    const bulb=m+(j%2?.27:-.23);
    panel(bulb-.87,bulb+.87,floor+.64,floor+2.68,back+.02,white,"cafeGlow");
    box(bulb,floor+1.97,-1.19,.19,.105,.12,white,"lantern");
    box(bulb,floor+2.075,-1.19,.022,cap-floor-2.075,.025,dark);
  }

  // Paired round-headed end windows on the return. The west has two flat bays.
  panel(from,width,cap,mezz,0,tint);
  const windows=from?[[.58,3.56],[4.28,7.68]]:[[1.21,3.42,true],[5.01,10.38],[11.94,14.15,true]];
  for(const [u,v,arched] of windows){
    const a=from+u,b=from+v,r=(b-a)/2,m=(b+a)/2;
    const bottom=cap+.31, head=mezz-.74-(arched?r:0);
    panel(a,b,bottom,head,.024,[.075,.11,.135],"trim");
    if(arched) {
      const arc=(R,t,d)=>at(m+R*Math.cos(t),head+R*Math.sin(t),d);
      for(let i=0;i<32;i++){
        const t=i*Math.PI/32,T=(i+1)*Math.PI/32;
        g("trim").quad(at(m,head,.024),arc(r,t,.024),arc(r,T,.024),at(m,head,.024),n,uv,[.075,.11,.135]);
        g("plaster").quad(arc(r,t,.07),arc(r+.11,t,.07),arc(r+.11,T,.07),arc(r,T,.07),n,uv,tint);
      }
    }
    for(const p of [a,b]) band(p-.06,p+.06,bottom,head-bottom,.12);
    const panes=b-a>4?4:2;
    for(let i=1;i<panes;i++) box(a+i*(b-a)/panes,bottom,.049,.046,head-bottom+(arched?r:0),.048,dark);
    box(m,head-.065,.056,b-a,.066,.066,dark);
    box(m,bottom-.08,.085,b-a,.39,.14,dark);
    for(let i=0;i<5;i++) box(m,bottom+i*.058,.163,b-a,.019,.035,[.10,.081,.067]);
  }
  for(const x of tables) seating(from+x,1.32);
}
