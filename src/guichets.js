// Louvre, Seine side. Frame from the centre passage in the baked map, +z towards the river.
// Bay spacing follows the three mapped roads. Vertical dimensions estimated from
// Immergis / Ville de Paris street photographs, May 2025.
import { project, terrain } from "./data.js";
import { kit } from "./landmarks.js";

const bays = [-11.3, 0, 11.3], radius = 4.18, spring = 5.45, depth = 8.03;
const cream = [1.22, 1.12, 0.95], ashlar = [1.04, 0.94, 0.8], shade = [0.56, 0.47, 0.4];
const iron = [0.12, 0.18, 0.19], gold = [1.22, 0.81, 0.32];
const sides = [-1, 1];

export function louvreFrame(passages) {
  const [x, z] = project(48.8603105, 2.3334462);
  const middle = passages.find(p => Math.hypot((p.a[0] + p.b[0]) / 2 - x, (p.a[1] + p.b[1]) / 2 - z) < 2);
  if (!middle) return null;
  const { a, b } = middle, cx = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]) * Math.sign(b[1] - a[1]);
  const u = (b[1] - a[1]) / len, v = (a[0] - b[0]) / len;
  // Keep neighbouring Louvre wings, roof meshes and the separate rue de Rivoli passages.
  const inside = ([px, pz]) => {
    const dx = px - cx, dz = pz - cz;
    return Math.abs(dx) < 34 && Math.abs(dz) < 21 &&
      Math.abs(dx * u + dz * v) < 28.5 && Math.abs(dz * u - dx * v) < 10.4;
  };
  if (passages.filter(p => inside(p.a) && inside(p.b)).length !== 3) return null;
  return { cx, cz, ex: [u, v], ez: [-v, u], base: terrain(cx, cz) - 0.23, inside };
}

export function buildGuichets(F, chunk, W) {
  // Keep the stone texture and add soft reflected light around the eight lanterns.
  // Only this mesh needs the extra shader work, without scene-wide point lights.
  const material = W.mats.limestone = W.mats.stone.clone();
  material.color.multiplyScalar(1.45);
  material.userData.hookKey = "guichets";
  material.customProgramCacheKey = () => material.userData.hookKey;
  material.onBeforeCompile = material.userData.hook = shader => {
    shader.uniforms.gateOrigin = { value: [F.cx, F.base, F.cz] };
    shader.uniforms.gateAxis = { value: F.ex };
    shader.vertexShader = "uniform vec3 gateOrigin; uniform vec2 gateAxis; varying vec3 vGate;\n" +
      shader.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>
        vec3 delta = position - gateOrigin;
        vGate = vec3(dot(delta.xz,gateAxis),delta.y,dot(delta.xz,vec2(-gateAxis.y,gateAxis.x)));`);
    shader.fragmentShader = "varying vec3 vGate;\n" + shader.fragmentShader.replace("#include <emissivemap_fragment>",
      `#include <emissivemap_fragment>
       vec3 p = abs(vGate);
       vec3 lamp = vec3(min(abs(p.x-5.65),abs(p.x-17.24)),p.y-3.7,p.z-3.57);
       float glow = 1.25 / (1.0 + dot(lamp,lamp));
       float wash = 0.11 + 0.24*smoothstep(5.0,8.3,p.z);
       totalEmissiveRadiance += diffuseColor.rgb * (wash * vec3(1.0,0.94,0.82) + glow * vec3(1.0,0.49,0.17));`);
  };
  const geo = (x,z,key) => chunk(x,z,key === "stone" ? "limestone" : key);
  const { L, N, box, face, vault, dk } = kit(F, geo, 40);
  const stone = geo(F.cx, F.cz, "stone");
  const solid = (x0, x1, z0, z1) => {
    const corners = [[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(([x,z]) => L(x,0,z));
    corners.forEach(([x,,z], i) => {
      const [u,,v] = corners[(i + 1) % 4];
      W.colliders.addSeg(x, z, u, v, "b");
    });
  };
  // The cross openings between the piers make the three lanes one vaulted hall.
  // Two perpendicular half cylinders meet on the diagonals of each groin vault.
  for (const c of bays) {
    for (const sign of sides) {
      vault("stone", (x,y,z) => [c+x,y,sign*z], 2*radius, spring, radius, depth, cream, false);
      for (let i = 0; i < 20; i++) {
        const a = Math.PI * i / 40, b = Math.PI * (i+1) / 40, mid = (a+b)/2;
        for (const swap of [true, false]) for (const quadrant of sides) {
          const point = (angle, outer) => {
            const w = radius * Math.sin(angle), h = spring + radius * Math.cos(angle);
            const extent = quadrant * (outer ? radius : w);
            return swap ? L(c+extent,h,sign*w) : L(c+sign*w,h,extent);
          };
          const n = -sign * Math.sin(mid), ny = -Math.cos(mid);
          stone.quad(point(a,false),point(a,true),point(b,true),point(b,false),
            swap ? N(0,ny,n) : N(n,ny,0), [0,2,i/14,(i+1)/14], dk(cream,0.68));
        }
      }
    }
  }
  for (const sign of sides) {
    const inn = radius, out = 11.3-radius;
    vault("stone", (z,y,x) => [sign*x,y,z], 2*radius, spring, inn, out, ashlar, false);
    // Arcaded side gallery over a stone parapet.
    const edge = 11.3 + radius;
    vault("stone", (z,y,x) => [sign*x,y,z], 2*radius, spring, edge, 18.8, cream, false);
    const low = Math.min(sign*edge, sign*19), high = Math.max(sign*edge, sign*19);
    box("stone",low,high,-0.6,2.45,-radius,radius,ashlar);
    box("stone",low-0.12,high+0.12,2.42,2.65,-radius,radius,cream);
    solid(low,high,-radius,radius);
    for (const x of [inn, out, edge]) {
      const dir = x === out ? 1 : -1;
      face("stone",(z,y)=>[sign*x,y,z],[sign*dir,0,0],-radius,radius,10,
        [{c:0,w:2*radius,s:spring}],dk(cream,0.78));
      arch((z,y,d)=>[sign*(x+dir*d),y,z],(z,y,d)=>N(sign*dir*d,y,z),radius,spring,0.36,0.13,true);
    }
  }
  // A ring of projecting wedge stones with soffits and narrow recessed joints.
  function arch(P, normal, r, h, band, projection, striped = false) {
    const q = (a,rad,d) => L(...P(rad*Math.cos(a), h+rad*Math.sin(a), d));
    const count = 33;
    for (let i=0; i<count; i++) {
      const a = (i+0.018)*Math.PI/count, b = (i+0.982)*Math.PI/count, m = (a+b)/2;
      const key = i === 16, d = projection + (key ? 0.1 : 0), outer = r+band+(key ? 0.16 : 0);
      const t = striped && i%2 ? [0.46,0.27,0.2] : dk(cream, key ? 1 : 0.8 + (i*7%5)*0.035);
      const uv = [i*0.13,(i+1)*0.13,0,band/4];
      stone.quad(q(a,r,d),q(b,r,d),q(b,outer,d),q(a,outer,d),normal(0,0,1),uv,t);
      stone.quad(q(a,r,-0.03),q(b,r,-0.03),q(b,r,d),q(a,r,d),
        normal(-Math.cos(m),-Math.sin(m),0),uv,dk(t,0.68));
      stone.quad(q(a,outer,0),q(b,outer,0),q(b,outer,d),q(a,outer,d),
        normal(Math.cos(m),Math.sin(m),0),uv,t);
      for (const end of [a,b]) {
        const s = end === a ? -1 : 1;
        stone.quad(q(end,r,0),q(end,outer,0),q(end,outer,d),q(end,r,d),
          normal(-s*Math.sin(end),s*Math.cos(end),0),uv,shade);
      }
    }
  }

  for (const s of sides) {
    const front = (x,y,d=0) => [x,y,s*(depth+d)];
    const forward = (x,y,d) => N(x,y,s*d);
    const trim = (x0,x1,y0,y1,d0,d1,t=cream,key="stone") =>
      box(key,x0,x1,y0,y1,s>0?d0:-d1,s>0?d1:-d0,t);
    const piers = [[-19,-15.48],[-7.12,-4.18],[4.18,7.12],[15.48,19]];
    const gates = (c) => {
      // Folded gates sit against the reveals, with iron rails and gilded finials.
      for (const side of sides) {
        const x = c+side*(radius-0.15);
        for (let j=0;j<=15;j++) {
          const z = depth-3.16+j*0.2;
          trim(x-0.034,x+0.034,0.35,4.23,z-0.034,z+0.034,iron,"bronze");
          trim(x-0.044,x+0.044,4.23,4.39,z-0.044,z+0.044,gold,"gilt");
        }
        for (const y of [0.47,0.94,3.85,4.09]) trim(x-0.06,x+0.06,y,y+0.08,depth-3.25,depth-0.1,iron,"bronze");
      }
    };
    const lantern = (x) => {
      // Bracket lanterns on the interior face of each pier.
      trim(x-0.04,x+0.04,4.03,4.11,radius-0.63,radius+0.1,iron,"bronze");
      for (const y of [3.37,3.96]) trim(x-0.23,x+0.23,y,y+0.09,radius-0.84,radius-0.38,iron,"bronze");
      trim(x-0.15,x+0.15,3.46,3.96,radius-0.76,radius-0.46,cream,"lantern");
      for (const dx of [-0.16,0.16]) trim(x+dx-0.025,x+dx+0.025,3.44,4,radius-0.8,radius-0.43,iron,"bronze");
    };
    if (s>0) { // the river front is in src/louvre-quay.js; only gates, piers and lanterns are drawn here
      for (const c of bays) gates(c);
      for (const [l,r] of piers) { solid(l-0.18,r+0.18,radius,depth+0.48); trim(l,r,-0.65,spring,radius,depth-0.015,ashlar); lantern((l+r)/2); }
      for (const side of sides) solid(side*23.6-4.96,side*23.6+4.96,0,10.13);
      continue;
    }
    face("stone",front,[0,0,s],-19,19,18.65,bays.map(c=>({c,w:2*radius,s:spring})),cream);
    for (const c of bays) {
      arch((x,y,d)=>front(c+x,y,d),forward,radius,spring,0.77,0.31);
    }
    for (const [l,r] of piers) {
      solid(l-0.18,r+0.18,s*radius,s*(depth+0.48));
      trim(l,r,-0.65,spring,radius,depth-0.015,ashlar);
      trim(l-0.15,r+0.15,-0.65,0.98,depth-0.48,depth+0.48,ashlar);
      trim(l-0.2,r+0.2,0.98,1.2,depth-0.48,depth+0.55);
      for (let i=0;i<8;i++) {
        const y = 1.2+i*0.5;
        trim(l-0.04,r+0.04,y,y+0.475,depth-0.1,depth+0.32,dk(cream,0.96-i%2*0.06));
      }
      trim(l-0.13,r+0.13,5.2,spring,depth-0.1,depth+0.48);
      lantern((l+r)/2);
    }
    // Banded pilasters fill the spandrels over the two central piers.
    for (const x of [-5.65,5.65]) {
      for (let k=0;k<11;k++) trim(x-0.62,x+0.62,5.45+k*0.45,5.86+k*0.45,
        depth-0.01,depth+0.16,k%2 ? ashlar : cream);
      for (let k=0;k<13;k++) trim(x-0.98,x+0.98,11.15+k*0.48,11.59+k*0.48,
        depth-0.01,depth+0.19,ashlar);
    }
    // Two projecting end pavilions and the tall, blue-grey glazed upper gallery.
    for (const side of sides) {
      const c = side*23.6;
      trim(c-4.96,c+4.96,-0.85,24.95,-0.02,9.98,cream);
      solid(c-4.96,c+4.96,0,s*10.13);
      for (const dx of [-4.22,4.22]) {
        for (let k=0;k<24;k++) trim(c+dx-0.69,c+dx+0.69,k*0.74,k*0.74+0.71,9.96,10.21,ashlar);
      }
      // Recessed side portals, beyond the three road openings.
      face("stone",(x,y)=>[x,y,s*10.25],[0,0,s],c-3.55,c+3.55,10.9,[{c,w:4.6,s:6.52}],cream);
      arch((x,y,d)=>[c+x,y,s*(10.25+d)],forward,2.3,6.52,0.58,0.23);
      trim(c-2.36,c+2.36,-0.35,8.98,9.98,10.01,iron,"bronze");
      for (let k=-9;k<=9;k++) trim(c+k*0.24-0.03,c+k*0.24+0.03,0,7.3,10.02,10.1,ashlar,"bronze");
    }
    for (const c of [-23.6,...bays,23.6]) {
      const pavilion = Math.abs(c)>19, z = pavilion ? 10.26 : depth;
      const half = pavilion ? 4.96 : 5.7;
      for (const [y,h,d] of [[10.55,0.22,0.28],[10.77,0.24,0.48],[11.01,0.14,0.74],[17.45,0.24,0.27],[17.69,0.31,0.59],[18,0.16,0.75]]) {
        trim(c-half,c+half,y,y+h,z-0.33,z+d);
      }
      trim(c-1.55,c+1.55,11.15,16.77,z-0.23,z+0.03,[0.21,0.35,0.45],"bronze");
      for (const dx of [-1.68,1.68]) {
        trim(c+dx-0.19,c+dx+0.19,11.15,16.93,z-0.3,z+0.33);
        trim(c+dx-0.34,c+dx+0.34,16.58,16.97,z-0.33,z+0.48,ashlar);
      }
      trim(c-2.14,c+2.14,16.98,17.24,z-0.33,z+0.47);
      for (let j=1;j<5;j++) trim(c-1.54,c+1.54,11.15+j*1.12,11.23+j*1.12,z+0.03,z+0.12,iron,"bronze");
      trim(c-0.05,c+0.05,11.15,16.77,z+0.03,z+0.12,iron,"bronze");
      geo(F.cx,F.cz,"railing").quad(L(c-half,11.15,s*(z+0.65)),L(c+half,11.15,s*(z+0.65)),
        L(c+half,12.26,s*(z+0.65)),L(c-half,12.26,s*(z+0.65)),N(0,0,s),[0,half/1.4,0,1],iron);
    }
    for (const side of sides) {
      const x = side*17.48;
      trim(x-1.39,x+1.39,0,18.6,depth-0.1,depth+0.2,ashlar);
      for (let i=0;i<34;i++) trim(x-1.42,x+1.42,i*0.52,i*0.52+0.47,depth+0.18,depth+0.44,cream);
    }
    // Steep slate roof and ridge. The existing map provides the rest of the roof.
    geo(F.cx,F.cz,"zinc").quad(L(-19,18.63,s*depth),L(19,18.63,s*depth),L(19,25.1,s*5.9),L(-19,25.1,s*5.9),
      N(0,0.31,s*0.95),[0,8,0,1.7],[0.54,0.6,0.68]);
    trim(-19,19,25.06,25.31,0,6.05,[0.58,0.65,0.72],"zinc");
  }
}
