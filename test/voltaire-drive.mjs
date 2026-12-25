// Exercise the real menu start, then isolate the fixed obstacles for repeatable
// forward, reverse-direction and closed-gate collision checks.
import {offlineGame} from "./offline.mjs";
import assert from "node:assert/strict";
await offlineGame("high",async page=>{
  await page.evaluate(()=>window.__rdv.start("13 Quai Voltaire"));
  await page.waitForFunction(()=>window.__rdv.game.state==="drive");
  const info=await page.evaluate(()=>{
    const {game,world,traffic}=window.__rdv;
    for(const c of traffic.cars.splice(0)) c.mesh.visible=false;
    return [game.mode,game.startAt.label,world.front13,world.quayWidths];
  });
  console.log(info);
  assert.deepEqual(info.slice(0,2),["free","13 Quai Voltaire"]);
  assert.ok(Math.abs(info[2].width-3.6273)<0.001);
  assert.ok(Math.abs(info[3][11]-13.6862)<0.001 && Math.abs(info[3][15]-14.8431)<0.001);
  for(const direction of [1,-1,0]){
    const result=await page.evaluate(async dir=>{
      const {car,props}=window.__rdv;
      const u=-3.22/3.6273,v=-1.67/3.6273;
      const x=dir===1?car.x:1587.11-u*dir*24-v*12;
      const z=dir===1?car.z:1927.675-v*dir*24+u*12;
      const th=dir===1?car.th:dir?Math.atan2(-u,v):Math.atan2(v,u);
      Object.assign(car,{x,z,th,ph:th,steer:0,crashes:0,touch:"",v:16,shake:0});
      props.update(x,z,true);
      const start=performance.now();
      while(!car.crashes&&performance.now()-start<7500&&Math.hypot(car.x-x,car.z-z)<45)
        await new Promise(resolve=>requestAnimationFrame(resolve));
      return {crashes:car.crashes,contact:car.touch,run:Math.hypot(car.x-x,car.z-z)};
    },direction);
    console.log(direction,result);
    if(direction)assert.ok(!result.crashes && result.run>=45);
    else assert.ok(result.crashes && result.contact.startsWith("b @") && Math.abs(result.run-9.75)<0.25);
  }
});

// Start at each end of the block by its name.
// Then drive into each closed opening from just inside the parking lane.
for(const number of [9,17]){
  await offlineGame("high",async page=>{
    const start=number+" Quai Voltaire";
    await page.evaluate(n=>window.__rdv.start(n),start);
    await page.waitForFunction(()=>window.__rdv.game.state==="drive");
    const info=await page.evaluate(()=>{
      const {game,world,traffic}=window.__rdv;
      for(const c of traffic.cars.splice(0)) c.mesh.visible=false;
      return [game.mode,game.startAt.label,world.quayWidths];
    });
    assert.deepEqual(info.slice(0,2),["free",start]);
    assert.ok(Math.abs(info[2][9]-17.56693)<0.001&&Math.abs(info[2][17]-7.91647)<0.001);
    for(const opening of number===9?[null,15.97]:[null,5.885,1.925]){
      const t=await page.evaluate(async (n,s)=>{
        const {car,props}=window.__rdv;
        if(s!==null){
          const [x,z,dx,dz]=n===9?[1616.53,1942.77,-15.66,-7.96]:[1572.25,1920.15,-7.03,-3.64];
          const len=Math.hypot(dx,dz),u=dx/len,v=dz/len;
          const th=Math.atan2(v,u);
          Object.assign(car,{x:x+s*u-4.4*v,z:z+s*v+4.4*u,th,ph:th});
        }
        const {x,z}=car;
        Object.assign(car,{v:16,crashes:0,touch:"",steer:0,shake:0});
        props.update(x,z,true);
        const since=performance.now(),run=()=>Math.hypot(car.x-x,car.z-z);
        while(!car.crashes&&run()<85&&performance.now()-since<11500)
          await new Promise(r=>requestAnimationFrame(r));
        return {run:run(),crashes:car.crashes,contact:car.touch};
      },number,opening);
      console.log(start,opening??"pass",t);
      if(opening===null)assert.ok(t.run>=85&&!t.crashes);
      else assert.ok(t.crashes&&t.contact.startsWith("b @")&&Math.abs(t.run-2.15)<0.1);
    }
  });
}
