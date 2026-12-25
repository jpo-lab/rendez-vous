import {camera,frame,flatten} from "./elevation.mjs";
import fs from "node:fs";
const root="data/raw/references/left-bank/";
const items=JSON.parse(fs.readFileSync(root+"voltaire.json")).features;
const wall=frame([1588.72,1928.51],[1585.5,1926.84]);
console.log("Width",wall.width);
const next=process.argv.includes("--next");
if(!next)for (const i of [1,15,20,34,3,7,28,41,0,26,45,44]){
  const c=camera(items[i]);
  console.log(i,wall.local(c.pos),c.heading);
  flatten(root+"p"+i+".jpg",root+"e"+i+".png",c,wall,{left:-6,right:10,top:22,ppm:40});
}
// Wider crops of the same dated views for separate building records.
for (const [id,a,b,photos] of next ? [
  [17,[1572.25,1920.15],[1565.22,1916.51],[3,7,15]],
  [9,[1616.53,1942.77],[1600.87,1934.81],[26,41,45]]
] : [
  [11,[1600.87,1934.81],[1588.72,1928.51],[26,45,28,41,15]],
  [15,[1585.5,1926.84],[1572.25,1920.15],[3,7,1,15,20,26,28]]
]) for (const i of photos)
  flatten(root+"p"+i+".jpg",root+"e"+id+"-"+i+".png",camera(items[i]),frame(a,b),{left:-7,right:23,top:30,ppm:36,bottom:-4});
if(next){
  const nine=JSON.parse(fs.readFileSync(root+"nine.json")).features;
  for(const [tag,points,list,pictures] of [
    ["p",[[1572.25,1920.15],[1565.22,1916.51]],items,[3,7,25,20]],
    ["n",[[1616.53,1942.77],[1600.87,1934.81]],nine,[0,18,37]]
  ]){
    const w=frame(...points);
    for(const i of pictures){
      const f=tag+i,c=camera(list[i]);
      console.log(f,w.local(c.pos),c.pos,list[i].id);
      flatten(root+f+".jpg",root+f+"-front.png",c,w,{left:-4,right:tag==="n"?22:13,top:29,bottom:-3,ppm:60,grid:false});
    }
  }
}
