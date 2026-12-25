// Offline fallback for Macs on which a separate headless Chrome cannot launch.
// Run after building. Open dist/route-check.html and save the four-view report.
import {readFileSync,writeFileSync} from 'node:fs';
import {stops} from './route-views.mjs';
const label = process.argv[2] || 'route';
if(!/^[a-z0-9-]+$/i.test(label)) throw Error("Use a simple capture name");
async function capture(stops, label) {
  const progress = document.createElement('div');
  progress.style='position:fixed;inset:0 0 auto;background:#182632;color:white;padding:12px;z-index:100';
  document.body.append(progress);
  try {
    const frame = () => new Promise(resolve=>requestAnimationFrame(resolve));
    while(!document.body.classList.contains('ready')) {
      progress.textContent=document.querySelector('#prep').textContent;
      if(progress.textContent.includes("Could not")) return;
      await frame();
    }
    const readyMs=Math.round(performance.now());
    const {car,R,props,project,traffic,hero} = window.__rdv;
    R.lockResolution = true;
    R.renderer.setPixelRatio(1); R.composer.setPixelRatio(1); R.resize();
    const canvas = R.renderer.domElement;
    if (R.quality!=='high'||canvas.width!==1280||canvas.height!==720) throw Error('Need High at 1280 × 720');
    document.getElementById('title').style.display='none';
    for (const c of traffic.cars.splice(0)) c.mesh.visible=false;
    const shots=[];
    for(const stop of stops) {
      progress.textContent='Checking '+stop.name+' · High · 1280 × 720';
      const [x,z] = project(stop.lat,stop.lon), th=stop.heading*Math.PI/180;
      Object.assign(car,{x,z,th,ph:th,v:0,pitch:0,shake:0,lift:0});
      props.update(x,z,true);
      const start=await frame();
      while((await frame())-start<3000){}
      const first=await frame();
      let last=first, frames=0;
      while(last-first<3000){last=await frame();frames++}
      if(hero.group.visible||Math.hypot(car.x-x,car.z-z)>.05) throw Error("Camera moved off mark");
      const fps=+(1000*frames/(last-first)).toFixed(1);
      shots.push({...stop,camera:R.camera.position.toArray(),fps,image:canvas.toDataURL("image/jpeg",.94)});
    }
    const report={label,readyMs,width:canvas.width,height:canvas.height,quality:R.quality,stops:shots};
    const link=document.createElement('a');
    link.download='rdv-'+label+'.json';
    link.href=URL.createObjectURL(new Blob([JSON.stringify(report)],{type:'application/json'}));
    link.textContent='Save '+label+' captures';
    link.style.color='white';
    progress.textContent=shots.map(s=>s.name+' '+s.fps).join(' · ')+' fps | ';
    progress.append(link);
    document.title='Ready · '+label;
  } catch(err){progress.textContent=err.message;console.error(err)}
}
const game = readFileSync('dist/rendez-vous.html','utf8');
const script='<script>('+capture.toString()+')('+JSON.stringify(stops)+',"'+label+'")</script>';
// Keep test-only settings local to this copy. Do not change saved game preferences.
const html=game.replace('<script>window.RDV_FILES','<script>Object.defineProperty(window,"localStorage",{value:{getItem:()=>null,setItem:()=>{}}})</script><script>window.RDV_FILES').replace('</body>',()=>script+'</body>');
writeFileSync('dist/route-frame.html',html);
writeFileSync('dist/route-check.html','<!doctype html><title>Route check · '+label+'</title><style>body{margin:0;background:#121a22}iframe{border:0}</style><iframe width="1280" height="720" src="route-frame.html?q=high"></iframe>');
