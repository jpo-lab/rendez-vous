// Repeatable reference projections for the narrow bay of 13 quai Voltaire.
// Neutral light is test-only. Render a straight elevation at 40 px per metre.
import {offlineGame} from "./offline.mjs";
import fs from "node:fs";
import assert from "node:assert/strict";
const label=process.argv[2];
assert.match(label,/^[a-z0-9-]+$/);
const dir="shots/check/voltaire-"+label;
fs.mkdirSync(dir,{recursive:true});
await offlineGame("high",async page=>{
  await page.click("[data-mode=free]");
  await page.waitForFunction(()=>window.__rdv.game.state==="drive");
  await page.keyboard.press("KeyH");
  await page.evaluate(()=>{
    const {traffic,lookFrom}=window.__rdv;
    for(const c of traffic.cars.splice(0)) c.mesh.visible=false;
    lookFrom(48.858811,2.331738,1.8,207.4,18);
    document.querySelector("#flyhelp").style.display="none";
  });
  await new Promise(r=>setTimeout(r,1800));
  await page.screenshot({path:dir+"/upper.png"});
  for(const [num,lat,lon,heading] of [[9,48.85866218,2.33200499,206.95],[17,48.85884579,2.33146126,207.38]]){
    await page.evaluate((y,x,h)=>{
      window.__rdv.lookFrom(y,x,1.8,h,30);
      document.querySelector("#flyhelp").style.display="none";
    },lat,lon,heading);
    await new Promise(resolve=>setTimeout(resolve,500));
    await page.screenshot({path:dir+"/upper"+num+".png"});
  }
  const images=await page.evaluate(()=>{
    const {R,world,project}=window.__rdv, {camera,scene,renderer}=R;
    const [x,z]=[1587.11,1927.675], h=Math.atan2(1.67,-3.22);
    const ground=world.front13?.base ?? camera.position.y-1.8+0.15;
    const frames={};
    function render(name,c){
      c.updateMatrixWorld();
      renderer.setRenderTarget(null);
      renderer.render(scene,c);
      frames[name]=renderer.domElement.toDataURL("image/png");
    }
    const cam=camera.clone();
    // South-west line of sight from the quay, perpendicular to the front.
    cam.rotation.set(0,h,0);
    cam.position.set(x+1.67/3.6273*5,ground+8.5,z-3.22/3.6273*5);
    cam.projectionMatrix.makeOrthographic(-16,16,9,-9,0.05,100);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    scene.fog=null;
    for(const l of R.csm.lights){l.color.setRGB(1,1,1);l.intensity=1.6;}
    scene.environmentIntensity=1.4;
    render("elevation",cam);
    // Camera matched to the entrance centre in the July 29 panorama.
    const ref=camera.clone();
    ref.position.set(x+1.67/3.6273*18.274,ground+1.8,z-3.22/3.6273*18.274);
    ref.rotation.set(17*Math.PI/180,h,0);
    ref.fov=55;ref.updateProjectionMatrix();
    render("street",ref);
    for (const [num,X,Z,U,V] of [[9,1608.70,1938.79,7.96,15.66],[17,1568.735,1918.33,3.64,7.03],[11,1594.795,1931.66,6.30,12.15],[15,1578.875,1923.495,6.69,13.25]]) {
      const l=Math.hypot(U,V);
      cam.position.set(X+4*U/l,ground+14,Z-4*V/l);
      cam.rotation.set(0,Math.atan2(U,-V),0);
      cam.projectionMatrix.makeOrthographic(-28.4444,28.4444,16,-16,0.05,110);
      cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      render("wall"+num,cam);
      // P3 and P41 are the available panorama positions. Aim towards
      // each façade centre. The eye height remains an estimate.
      const [px,pz]=num===17?[1578.17,1901.59]:num===9?[1604.38,1914.51]:[X+18*U/l,Z-18*V/l];
      ref.position.set(px,ground+1.8,pz);
      ref.rotation.set(24*Math.PI/180,Math.atan2(px-X,pz-Z),0);
      ref.fov=73;ref.updateProjectionMatrix();
      render("front"+num,ref);
    }
    return frames;
  });
  for(const [name,url] of Object.entries(images))fs.writeFileSync(dir+"/"+name+".png",Buffer.from(url.split(",")[1],"base64"));
});
