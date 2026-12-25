// Street-facing walls only. Work in metres along and to the right of each street.
// This keeps the selection independent of the order of IGN features after a bake.
import * as THREE from "three";
import { project } from "./data.js";
import {rucFace, buildRuc} from "./ruc.js";
import { signs } from "./shopAtlas.js";
import { rotundaAt, drawRotunda } from "./opera-rotundas.js";
import { tenantsOf } from "./opera-tenants.js";
import * as street from "./street-front.js";

function axis(lat,lon,heading) {
  const [x,z] = project(lat,lon), h=heading*Math.PI/180, u=Math.sin(h), v=-Math.cos(h);
  return (X,Z) => [(X-x)*u+(Z-z)*v, -(X-x)*v+(Z-z)*u];
}
const rohan = axis(48.862745,2.335270,22), opera = axis(48.863580,2.335356,-16);
export function clearRohanKerb(x,z) {
  const [s,t]=rohan(x,z);
  return s>7 && s<38 && Math.abs(t)<9;
}
export function onBoulevard(x,z) {
  const [s,t]=opera(x,z);
  return (s>31 && s<756 && Math.abs(t)<16) || clearRohanKerb(x,z);
}

export function frontage(a,b) {
  const rotunda=rotundaAt(a,b);
  if (rotunda) return {rotunda};
  const x=(a[0]+b[0])/2, z=(a[1]+b[1])/2;
  const [s,t]=rohan(x,z), l=Math.hypot(a[0]-b[0],a[1]-b[1]);
  if (s>10 && s<46 && Math.abs(t)<19 && (s-rohan(...a)[0])*t>0)
    return {s,t,rohan:true,corner:Math.abs(t)>13};
  const [d,r]=opera(x,z);
  if (d<37 || d>755 || Math.abs(r)>24 || (d-opera(...a)[0])*Math.sign(r)<0.09*l) return null;
  return {s:d,t:r,rohan:false,corner:Math.abs(r)>16.5 || l<6};
}

const inks = signs.map(([,color])=>new THREE.Color(color).toArray());
const iron=[0.023,0.024,0.027], brass=[0.55,0.38,0.17], up=[0,1,0], down=[0,-1,0], white=[1,1,1];
const scale=(c,k)=>[c[0]*k,c[1],c[2]]; // stone colours are tone, warmth, closeness to a ledge above
const times=(c,k)=>c.map(v=>v*k);
const unit=[0,1,0,1];
// what a pane of "frGlass" shows (src/front-materials.js)
const CASEMENT=1, SHUTTER=2, SHOP=3, CAFE=4, DOOR=5, ROLLER=6, GATE=7, ENTRESOL=8, SIGN=9, CLOTH=10, FAN=11;
// display for each trade: 0 bags, 1 busts, 2 books, 3 bottles, 4 jewels, 5 cakes, 6 stacked chairs, 7 shrubs
const wares=[3,3,6,1,6,6,5,3,4,2,4,0,4,5,5,7], isCafe=k=>[2,4,5].includes(k);

// Local x reads left to right from the pavement. Positive depth projects into
// the street. The structural wall and all driving collisions stay on the survey.
export function buildFront(site, g, A, B, n, width, foot, base, top, _tint, seed, hash, joins, world) {
  if (site.rotunda) return drawRotunda(site.rotunda, g, A, B, n, width, foot, base, top);
  const ruc=site.rohan && rucFace(A,B);
  const {s,t,corner,rohan}=site;
  const west=t<0, royal=!rohan && west && s>320 && s<335;
  // cleaned and blackened, creamy and greyer neighbours
  const tint=[0.90+0.22*hash(seed+77),0.25+0.6*hash(seed+78),0];
  const light=scale(tint,1.07), shade=scale(tint,0.62);
  const right=[n[2],0,-n[0]]; // tangent from B to A
  const left=times(right,-1);
  const at=(x,y,d)=>[B[0]+right[0]*x+n[0]*d,y,B[2]+right[2]*x+n[2]*d];
  const panel=(x,X,y,Y,d,c=tint,key="frStone",uv=[x/6.3,X/6.3,y/6.3,Y/6.3])=>{
    g(key).quad(at(x,y,d),at(X,y,d),at(X,Y,d),at(x,Y,d),n,uv,c);
  };
  const side=(x,y,Y,a,b,normal,c,key="frStone",uv=unit)=>
    g(key).quad(at(x,y,a),at(x,y,b),at(x,Y,b),at(x,Y,a),normal,uv,c);
  const mezz=base+(rohan?7.65:7.25), fascia=base+4.24;
  const count=ruc?ruc.upper:Math.max(1,Math.round(width/(rohan?4.15:3.3+hash(seed)*0.55))), bay=width/count;
  const floors=ruc?3:Math.max(2,Math.round((top-mezz)/3.75)), step=(top-mezz)/floors;
  const style=Math.floor(hash(seed+43)*4);

  // Coursed stone: ten courses to a storey, so joints meet the ledges. Y0 is the ledge above, where soot gathers.
  const low=(mezz-base)/17, course=y=>y>=mezz ? 64+(y-mezz)/step*10 : 64+(y-mezz)/low;
  const under=(y,Y0)=>Math.max(0,Math.min(1,1-(Y0-y)/3.6));
  const wall=(x,X,y,Y,Y0,mode=1,d=0,c=tint)=>{
    if(X-x<0.002 || Y-y<0.002) return;
    const u=128*mode+32, a=[c[0],c[1],under(y,Y0)], b=[c[0],c[1],under(Y,Y0)];
    g("frStone").quad(at(x,y,d),at(X,y,d),at(X,Y,d),at(x,Y,d),n,[u+x,u+X,course(y),course(Y)],a,b);
  };
  // One quad of glass, joinery or shutter; a and b choose its variant.
  const pane=(x,X,y,Y,d,kind,a=0,b=0,N=n,along=null)=>{
    const w=X-x,h=Y-y,q=kind===SIGN?0.05:0.025,u=16*(kind+16*a)+4,v=16*Math.max(0,Math.round((y-base)*4))+4;
    const byte=k=>(Math.min(255,Math.round(k))+0.5)/200, c=[byte(w/q),byte(h/q),byte(b)];
    const P=along || ((k,y)=>at(k?X:x,y,d));
    g("frGlass").quad(P(0,y),P(1,y),P(1,Y),P(0,Y),N,[u,u+w,v,v+h],c);
  };
  const paint=(x,X,y,Y,d,c)=>g("frGlass").quad(at(x,y,d),at(X,y,d),at(X,Y,d),at(x,Y,d),n,[4,5,4,5],c);
  const paintSide=(x,y,Y,a,b,N,c)=>side(x,y,Y,a,b,N,c,"frGlass",[4,5,4,5]);
  // Offset both ends along the adjoining walls' angle bisectors. The stone
  // bands and the rail above them then meet on the clipped corners.
  function band(x,X,y,h,d,c=light,wrap=false,key="frStone") {
    const wood=key!=="frStone", uv=wood?[4,5,4,5]:unit, dark=wood?times(c,0.6):shade;
    const a=wrap ? x-d*joins[0] : x, b=wrap ? X+d*joins[1] : X;
    panel(a,b,y,y+h,d,c,key,uv);
    for(const [Y,N,C] of [[y,down,dark],[y+h,up,wood?c:scale(c,0.86)]])
      g(key).quad(at(x,Y,0),at(X,Y,0),at(b,Y,d),at(a,Y,d),N,uv,C);
    if (!wrap || !joins[0]) side(x,y,y+h,0,d,left,c,key,uv);
    if (!wrap || !joins[1]) side(X,y,y+h,0,d,right,c,key,uv);
  }
  const timber=(x,X,y,h,d,c,wrap=false)=>band(x,X,y,h,d,c,wrap,"frGlass");
  // Three stacked mouldings read as one profiled cornice.
  function cornice(x,X,y,h,d,c=light,wrap=true) {
    band(x,X,y,h*0.3,d*0.42,c,wrap); band(x,X,y+h*0.3,h*0.3,d*0.78,c,wrap); band(x,X,y+h*0.6,h*0.4,d,c,wrap);
  }
  // A scrolled bracket: deep under the slab, curling back to the wall.
  function bracket(m,w,y,h,d,c=light) {
    const line=[[d,0],[d,0.16],[d*0.86,0.30],[d*0.52,0.46],[d*0.40,0.66],[d*0.30,0.84],[0.02,1]], q=g("frStone");
    for(let i=0;i+1<line.length;i++) {
      const [a,ya]=line[i],[b,yb]=line[i+1], Ya=y-ya*h, Yb=y-yb*h, l=Math.hypot(a-b,Ya-Yb)||1, no=(Ya-Yb)/l, nd=-(a-b)/l;
      q.quad(at(m-w,Yb,b),at(m+w,Yb,b),at(m+w,Ya,a),at(m-w,Ya,a),[n[0]*no,nd,n[2]*no],unit,scale(c,1-0.4*yb));
    }
    for(const [k,N] of [[-1,left],[1,right]]) {
      const id=[[0,0],...line].map(([d,v])=>q.v(...at(m+k*w,y-v*h,d),...N,0,0,...scale(c,0.86)));
      for(let i=1;i+1<id.length;i++) k>0 ? q.tri(id[0],id[i+1],id[i]) : q.tri(id[0],id[i],id[i+1]);
    }
  }
  const row=(y,h,w,d,gap)=>{ // small blocks under a cornice
    const k=Math.max(1,Math.round((width-0.3)/gap));
    for(let j=0;j<k;j++) {
      const m=0.15+(j+0.5)*(width-0.3)/k;
      panel(m-w/2,m+w/2,y-h,y,d,light); side(m-w/2,y-h,y,0,d,left,tint); side(m+w/2,y-h,y,0,d,right,tint);
      g("frStone").quad(at(m-w/2,y-h,0),at(m+w/2,y-h,0),at(m+w/2,y-h,d),at(m-w/2,y-h,d),down,unit,shade);
    }
  };
  function reveal(x,X,y,Y,depth,c=null) {
    const key=c?"frGlass":"frStone", uv=c?[4,5,4,5]:unit, dim=c?times(c,0.7):scale(tint,0.86);
    side(x,y,Y,-depth,0,right,dim,key,uv);
    side(X,y,Y,0,-depth,left,dim,key,uv);
    for(const [h,N,C] of [[y,up,c||scale(tint,0.9)],[Y,down,c?times(c,0.5):shade]])
      g(key).quad(at(x,h,0),at(X,h,0),at(X,h,-depth),at(x,h,-depth),N,uv,C);
  }
  // Ironwork repeats every 1.5 m; a whole number of periods ends each run cleanly.
  const railing=(x,X,y,h,d)=>{
    const k=(X-x)/(1.5*h), r=k>1.8?Math.round(k):k;
    panel(x,X,y,y+h,d,white,"frRail",[0.5-r/2,0.5+r/2,0,1]);
    paint(x,X,y+h-0.012,y+h+0.026,d+0.022,iron);
    g("frGlass").quad(at(x,y+h+0.026,d-0.022),at(X,y+h+0.026,d-0.022),at(X,y+h+0.026,d+0.022),at(x,y+h+0.026,d+0.022),up,[4,5,4,5],iron);
  };

  // A plain wall behind everything casts the front's shadow, in the city's shared
  // material: the detailed pieces need not be drawn again into the shadow maps.
  const core=ruc?1.6:0.6, e0=Math.min(core,width*0.3);
  g("plaster").quad(at(e0,foot,-core),at(width-e0,foot,-core),at(width-e0,top,-core),at(e0,top,-core),n,unit,[0.3,0.3,0.3]);

  const ends=!ruc && width>7.5 && style!==2; // channelled strips at both ends of a building
  const frames=Math.floor(hash(seed+5)*3.99) + 4*[0,0,1,2,3,1][Math.floor(hash(seed+6)*5.99)];
  const persiennes=!ruc && hash(seed+7)<0.4, shutterTone=Math.floor(hash(seed+8)*15.9);
  for(let k=0;k<floors;k++) {
    const y=mezz+step*k, Y=y+step;
    const balcony=k===0 || (k===floors-1 && floors>2);
    const w=Math.min(bay*0.61,rohan?1.83:1.4+0.12*style);
    const sill=y+(balcony?0.1:0.51), head=Y-(k===floors-1?0.83:0.65);
    const over=k+1===floors || (k+2===floors && floors>2) ? Y-0.3 : Y; // the ledge that shelters this storey
    for(let j=0;j<count;j++) {
      const mid=(j+0.5)*bay, x=mid-w/2, X=mid+w/2;
      const pick=hash(seed+13*j+137*k+Math.round(s)), roll=Math.floor(hash(seed+7*j+59*k+3)*255);
      const mode=k===0 && style%2===1 ? 2 : 1;
      wall(j*bay,x,y,Y,over,mode);
      wall(X,(j+1)*bay,y,Y,over,mode);
      wall(x,X,y,sill,over); wall(x,X,head,Y,over);
      const depth=0.24+style*0.03;
      reveal(x,X,sill,head,depth);
      if(pick>0.93) pane(x,X,sill,head,-0.07,SHUTTER,shutterTone,roll);
      else {
        pane(x,X,sill,head,-depth,CASEMENT,frames,roll);
        if(persiennes) for(const [a,dir] of [[x+0.012,right],[X-0.012,left]]) // leaves folded back into the reveal
          pane(0,0.42,sill+0.03,head-0.03,0,SHUTTER,shutterTone,roll,dir,(e,h)=>at(a,h,(dir===right?e:1-e)*0.42-depth+0.03));
      }
      band(x-0.15,X+0.15,sill-0.1,0.1,0.18);
      if(!balcony) {
        railing(x-0.03,X+0.03,sill,0.74,0.08);
        for(const m of [x+0.02,X-0.02]) bracket(m,0.075,sill-0.1,0.24,0.14);
      }
      if(k<2 || corner) {
        band(x-0.15,x,sill,head-sill,0.05); band(X,X+0.15,sill,head-sill,0.05); band(x-0.15,X+0.15,head,0.13,0.05);
        cornice(x-0.24,X+0.24,head+0.13,0.17,0.27,light,false);
        if(ruc && k===0) {
          band(mid-1.32,mid+1.32,head+.30,.08,.30);
          band(mid-1.45,mid+1.45,head+.38,.10,.41);
        }
        if(!rohan && k===0) {
          for(const m of [x-0.075,X+0.075]) bracket(m,0.07,head+0.13,0.36,0.22);
          if(corner || style===1 || (style===3 && j%2===0)) {
            // Triangular stone pediment on the principal floor.
            for(const dir of [-1,1]) {
              const a=mid+dir*(w/2+0.25), h=head+0.30, l=Math.hypot(w/2+0.25,0.34), N=[dir*right[0]*0.34/l,(w/2+0.25)/l,dir*right[2]*0.34/l];
              g("frStone").quad(at(a,h,0.25),at(mid,h+0.34,0.25),at(mid,h+0.46,0.25),at(a,h+0.10,0.25),n,unit,light);
              g("frStone").quad(at(a,h+0.10,0),at(mid,h+0.46,0),at(mid,h+0.46,0.25),at(a,h+0.10,0.25),N,unit,light);
              g("frStone").quad(at(a,h,0.02),at(mid,h+0.34,0.02),at(mid,h+0.34,0.25),at(a,h,0.25),N.map(v=>-v),unit,shade);
            }
          }
        }
        if(k===0) band(mid-0.12,mid+0.12,head-0.05,0.24,0.2);
      }
    }
    if(ends) for(const [a,b] of [[0,0.5],[width-0.5,width]]) {
      wall(a,b,y+0.12,over,over,2,0.07,light);
      side(a,y+0.12,over,0,0.07,left,tint); side(b,y+0.12,over,0,0.07,right,tint);
    }
    if(balcony) {
      const d=k===0?0.89:0.68;
      band(0,width,y-0.31,0.2,d*0.94,tint,true);
      band(0,width,y-0.11,0.05,d,light,true); band(0,width,y-0.06,0.06,d+0.06,light,true);
      railing(-joins[0]*d,width+joins[1]*d,y,1.02,d);
      for(const [x,N,join] of [[0,left,joins[0]],[width,right,joins[1]]])
        if(!join) side(x,y,y+1.02,0,d,N,white,"frRail",[0,d/1.5,0,1]);
      const gap=k?1.05:0.78, m=Math.max(1,Math.round((width-0.4)/gap));
      for(let j=0;j<m;j++) bracket(0.2+(j+0.5)*(width-0.4)/m,k?0.09:0.115,y-0.31,k?0.36:0.42,d*0.8);
    } else cornice(0,width,y-0.1,0.16,0.14,tint);
  }
  row(top-0.53,0.17,0.17,0.17,0.40);
  cornice(0,width,top-0.53,0.53,0.56);

  function canopy(x,X,c,full) {
    const d=1.52, y=fascia-1.07;
    const a=full?x-d*joins[0]:x,b=full?X+d*joins[1]:X;
    const uv=[16*CLOTH+4,16*CLOTH+4+Math.min(10,X-x),4,6];
    const roof=[at(x,y+0.86,0.13),at(X,y+0.86,0.13),at(b,y,d),at(a,y,d)];
    for(const sign of [-1,1])
      g("frGlass").quad(...roof,[(n[0]*0.52)*sign,0.85*sign,(n[2]*0.52)*sign],uv,sign>0?c:times(c,0.75));
    for(const N of [n,times(n,-1)]) g("frGlass").quad(at(a,y-0.27,d),at(b,y-0.27,d),at(b,y,d),at(a,y,d),N,uv,c);
    paint(a,b,y-0.015,y+0.015,d+0.012,times(c,0.6)); // hem and front bar
    if(!full || !joins[0]) paintSide(x+0.06,y-0.02,y+0.02,0.1,d,left,iron);
    if(!full || !joins[1]) paintSide(X-0.06,y-0.02,y+0.02,0.1,d,right,iron);
  }

  // Raised and fielded board, as on a painted shopfront.
  function board(x,X,y,Y,d,c) {
    paint(x,X,y,Y,d,c);
    const m=Math.min(0.055,(X-x)*0.2), a=x+m,b=X-m,e=y+m*1.4,f=Y-m*1.4,k=0.022,q=g("frGlass"),uv=[4,5,4,5];
    if(f-e<0.12) return;
    for(const [p0,p1,p2,p3,N] of [
      [at(a,e,d),at(a+k,e+k,d+k),at(a+k,f-k,d+k),at(a,f,d),left],[at(b,e,d),at(b-k,e+k,d+k),at(b-k,f-k,d+k),at(b,f,d),right],
      [at(a,e,d),at(b,e,d),at(b-k,e+k,d+k),at(a+k,e+k,d+k),down],[at(a,f,d),at(b,f,d),at(b-k,f-k,d+k),at(a+k,f-k,d+k),up]])
      q.quad(p0,p1,p2,p3,N.map((v,i)=>(v+n[i])*0.707),uv,c);
    paint(a+k,b-k,e+k,f-k,d+k,c);
  }

  function letters(shop,m,y,h,room) { // the shop's name, from the sheet of letters shared with the rest of the route
    const S=street.lettering?.(); if(!S) return;
    const i=street.nameCell(shop.font+"|"+shop.name), share=S.wide[i]??0.5, tall=Math.min(h,room*64/(1024*share)), w=tall*1024*share/64, u=((i%4)+0.5)/4, v=1-Math.floor(i/4)/S.rows;
    y+=(h-tall)/2;
    g("frSign").quad(at(m-w/2,y,0.07),at(m+w/2,y,0.07),at(m+w/2,y+tall,0.07),at(m-w/2,y+tall,0.07),n,[u-share/8,u+share/8,v-1/S.rows,v],shop.ink);
  }

  let shopNo=Math.floor(hash(seed+21)*8);
  function boutique(x,X,sign,door,awning) { // sign: a number of the painted sheet, or a real shop of src/opera-tenants.js
    const real=typeof sign==="object"?sign:null; if(real) { sign=real.w; awning=!!real.awn; }
    const len=X-x, color=real?real.board:inks[sign], m=(x+X)/2, cafe=real?real.cafe:isCafe(sign), ware=real?real.w:wares[sign];
    const bays=Math.max(1,Math.round(len/3.34)), w=len/bays;
    const cap=fascia-0.78;
    const pale=color[0]>0.4, stony=!real && !pale && !cafe && !rohan && !royal && hash(seed+sign*5+31)<0.45; // glass set straight into the stone, or a timber front
    const joinery=pale?times(color,0.9):color;
    // one light level for the whole shop: most sleep, some keep a night light, a few are lit
    const lamp=hash(seed+sign*17+61), level=cafe?(lamp<0.45?2:1):lamp<0.38?0:lamp<0.62?1:lamp<0.86?2:3;
    const shut=!real && !cafe && !rohan && level===0 && hash(seed+sign*3+5)<0.5;
    for(let j=0;j<bays;j++) {
      const a=x+j*w,b=a+w, pil=stony?Math.min(0.42,w*0.15):Math.min(0.25,w*0.11);
      const entry=j===door, room=(shopNo+=3)%8, seen=cafe?room%4+(room>3?8:0):4+room%4+(room>3?8:0);
      const extra=ware+8*level+32*Math.floor(hash(seed+j*11+sign)*7.99);
      if(stony) { wall(a,a+pil,foot,cap,fascia,2); wall(b-pil,b,foot,cap,fascia,2); }
      else for(const [l,r] of [[a,a+pil],[b-pil,b]]) {
        board(l,r,foot+0.75,cap,0.03,joinery); paint(l,r,foot,foot+0.75,0.05,times(joinery,0.8));
        paintSide(l,foot,cap,0,0.03,left,joinery); paintSide(r,foot,cap,0,0.03,right,joinery);
      }
      const back=entry?0.55:0.2, inn=stony?null:joinery;
      reveal(a+pil,b-pil,foot,cap,shut&&!entry?0.12:back,inn);
      if(shut) pane(a+pil,b-pil,foot,cap,-0.12,ROLLER,0,Math.floor(hash(seed+sign)*255));
      else if(real && real.bank && !entry) pane(a+pil,b-pil,foot,cap,-back,ENTRESOL,Math.floor(hash(seed+j)*7.9),Math.floor(hash(seed+j*23+x)*255));
      else pane(a+pil,b-pil,foot,cap,-back,entry?DOOR:cafe?CAFE:SHOP,seen,extra);
      const sill=fascia+0.18, high=mezz-0.73;
      wall(a,a+pil,fascia,mezz,mezz-0.31); wall(b-pil,b,fascia,mezz,mezz-0.31);
      wall(a+pil,b-pil,fascia,sill,mezz); wall(a+pil,b-pil,high,mezz,mezz-0.31);
      reveal(a+pil,b-pil,sill,high,0.2);
      pane(a+pil,b-pil,sill,high,-0.2,ENTRESOL,Math.floor(hash(seed+9)*15.9),Math.floor(hash(seed+j*23+sign*7)*255));
    }
    // fascia: the word on its board, between two mouldings
    const span=Math.min(len,11.5), f0=m-span/2, f1=m+span/2;
    if(real) { paint(x,X,cap,fascia,0.05,color); if(real.name) letters(real,m,cap+0.1,0.6,len-0.5); }
    else if(len>3.3) pane(f0,f1,cap,fascia,0.05,SIGN,sign,level>1||cafe?1:0); else paint(f0,f1,cap,fascia,0.05,color); // no word on the facets of a rounded corner
    if(!real && len>span) { paint(x,f0,cap,fascia,0.05,color); paint(f1,X,cap,fascia,0.05,color); }
    paintSide(x,cap,fascia,0,0.05,left,color); paintSide(X,cap,fascia,0,0.05,right,color);
    timber(x,X,cap-0.05,0.07,0.09,joinery); timber(x,X,fascia-0.09,0.05,0.12,joinery); timber(x,X,fascia-0.04,0.05,0.19,joinery);
    if(awning) canopy(x,X,real?real.awn:cafe?(sign===4||rohan?color:[0.44,0.44,0.45]):color,royal || (rohan && corner));
    else if(!stony && len>4) timber(x+0.1,X-0.1,cap-0.19,0.13,0.17,cafe?color:[0.30,0.31,0.33]); // rolled-up awning in its box
    for(const p of [x+0.05,X-0.18]) {
      band(p,p+0.13,fascia+0.15,mezz-fascia-0.48,0.08);
      for(let k=0;k<5;k++) band(p-0.03,p+0.16,fascia+0.21+k*0.5,0.45,0.14);
    }
  }

  function portal(x,X) {
    const w=X-x, a=x+w*0.17, b=X-w*0.17, y=fascia+0.18, mid=(a+b)/2, radius=(b-a)/2, deep=0.5, q=g("frStone");
    wall(x,a,foot,mezz,mezz-0.31,2); wall(b,X,foot,mezz,mezz-0.31,2);
    reveal(a,b,foot,y,deep);
    pane(a,b,foot,y-0.09,-deep,GATE,Math.floor(hash(seed+15)*15.9),1);
    band(a,b,y-0.09,0.09,0.02-deep,light);
    pane(a,b,y,Math.min(y+radius,mezz-0.36),-deep,FAN,0,Math.floor(hash(seed+16)*255));
    // stone above the arch, its curved underside and a moulded archivolt
    const p=(r,k,d)=>{const t=Math.PI*(1-k/16); return [mid+r*Math.cos(t),y+Math.min(r*Math.sin(t),mezz-0.36-y+(r-radius)),d];};
    const vert=([u,h,d],c=tint)=>q.v(...at(u,h,d),...n,160+u,course(h),c[0],c[1],under(h,mezz-0.31));
    for(let k=0;k<16;k++) {
      const c0=p(radius,k,0),c1=p(radius,k+1,0), i=[vert(c0),vert(c1),vert([c1[0],mezz,0]),vert([c0[0],mezz,0])];
      q.tri(i[0],i[1],i[2]); q.tri(i[0],i[2],i[3]);
      const am=Math.PI*(1-(k+0.5)/16), N=[-right[0]*Math.cos(am),-Math.sin(am),-right[2]*Math.cos(am)];
      q.quad(at(c0[0],c0[1],0),at(c1[0],c1[1],0),at(c1[0],c1[1],-deep),at(c0[0],c0[1],-deep),N,unit,shade);
      const e0=p(radius+0.24,k,0),e1=p(radius+0.24,k+1,0), cc=scale(light,k%2?1:0.94);
      q.quad(at(c0[0],c0[1],0.09),at(c1[0],c1[1],0.09),at(e1[0],e1[1],0.09),at(e0[0],e0[1],0.09),n,unit,cc);
      q.quad(at(e0[0],e0[1],0),at(e1[0],e1[1],0),at(e1[0],e1[1],0.09),at(e0[0],e0[1],0.09),N.map(v=>-v),unit,light);
      q.quad(at(c0[0],c0[1],0),at(c1[0],c1[1],0),at(c1[0],c1[1],0.09),at(c0[0],c0[1],0.09),N,unit,shade);
    }
    bracket(mid,0.15,Math.min(y+radius+0.34,mezz-0.33),0.5,0.24);
    for(const [l,r] of [[a-0.24,a],[b,b+0.24]]) band(l,r,foot,y-foot,0.09);
    for(const [l,r] of [[a-0.3,a],[b,b+0.3]]) band(l,r,y-0.02,0.13,0.15);
  }

  // The western café turns the corner. The long dark shop opposite has a
  // carriage entrance. The other shops come from src/opera-tenants.js; where none is known the board stays bare.
  if (ruc) {
    if (ruc.from) {
      boutique(0,width*.43,0,1,false);
      boutique(width*.43,ruc.from,1,1,false);
    }
    const stone=k=>g(k==="plaster"?"frStone":k);
    const face=(x,X,y,Y,d,c,key,uv)=>key || d ? panel(x,X,y,Y,d,c,key,uv) : wall(x,X,y,Y,mezz-0.31);
    buildRuc(ruc,{at,n,right,left,g:stone,world,base,mezz,foot,width,joins,band,panel:face,side,tint});
  } else if (tenantsOf(A,B)) {
    const rgb=c=>new THREE.Color(c).toArray(); let x=0;
    const stone=(a,b)=>{ // the stretches between shops: stone, a window over the ground floor where there is room
      if(b-a<0.02) return;
      const w=1.25, y=fascia+0.35, Y=mezz-0.8; let c=a;
      const k=b-a<2.4?0:Math.max(1,Math.round((b-a)/3.2));
      wall(a,b,foot,k?y:mezz,mezz-0.31,2);
      for(let j=0;j<k;j++) {
        const m=a+(j+0.5)*(b-a)/k;
        wall(c,m-w/2,y,Y,mezz-0.31,2); reveal(m-w/2,m+w/2,y,Y,0.24); pane(m-w/2,m+w/2,y,Y,-0.24,CASEMENT,1,Math.floor(hash(seed+j)*255)); c=m+w/2;
      }
      if(k) { wall(c,b,y,Y,mezz-0.31,2); wall(a,b,Y,mezz,mezz-0.31,2); }
    };
    for(const [a,b0,name,board,ink,font,o={}] of tenantsOf(A,B)) {
      const b=Math.min(b0,width); stone(x,a); x=b;
      if(name===undefined) { portal(a,b); continue; }
      const n=Math.max(1,Math.round((b-a)/3.34));
      boutique(a,b,{name,font:font||"sans",board:rgb(board),ink:rgb(ink||"#ffffff"),awn:o.a&&rgb(o.a),cafe:o.k==="cafe",bank:o.k==="bank",w:o.w??(o.k==="cafe"?6:0)},Math.floor(n/2),false);
    }
    stone(x,width);
  } else if (width<3.3) boutique(0,width,royal?4:7,-1,royal);
  else if (rohan && west && corner) boutique(0,width,2,1,true);
  else if (rohan && west) {
    boutique(0,width*0.43,0,1,false); boutique(width*0.43,width*0.77,1,1,false);
    boutique(width*0.77,width,2,0,true);
  } else if(rohan && !corner && width>12) {
    boutique(0,4.5,7,-1,false); portal(4.5,8.1); boutique(8.1,width,3,2,false);
  } else if(royal) boutique(0,width,4,0,true);
  else if(width<4.8) portal(0,width);
  else {
    const start=Math.floor(s/11)+(west?3:0);
    const tenant=(j)=>5+((start+5*j)%11);
    const groups=Math.max(1,Math.round((width-3.3)/10.8));
    const entry=width>12.8, span=(width-(entry?3.36:0))/groups;
    let x=0;
    for(let j=0;j<groups;j++) {
      if(entry && j===Math.floor(groups/2)) { portal(x,x+3.36); x+=3.36; }
      const name=tenant(j);
      boutique(x,x+span,name,Math.floor(span/6.68),name===5 || (name===13 && hash(seed+j)<0.5));
      x+=span;
    }
  }
  band(0,width,fascia,0.14,0.2,tint,true);
}
