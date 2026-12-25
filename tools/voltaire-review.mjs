// Reuse the original registration points and preserved pre-build screenshots
// for the first two Quai Voltaire batches. No browser scripts in the result.
import fs from 'node:fs';
import {contact} from './block-raster.mjs';
import {review} from './block-review.mjs';
const prefix='shots/check/voltaire-',out=prefix+'final/';
fs.mkdirSync(out,{recursive:true});
const july={by:'benoitdd',date:'2025-07-01',license:'CC BY-SA 4.0',url:'https://panoramax.fr/#focus=pic&pic=1c695519-d59c-4f84-bc74-0f5678bd71ba'};
const later={by:'benoît c mdp',date:'2025-07-29',license:'Etalab 2.0',url:'https://panoramax.fr/#focus=pic&pic=33737d17-af95-4fb8-86ce-ff8d15f60973'};
const nine={by:'CVB',date:'2024-05-04',license:'CC BY 4.0',url:'https://commons.wikimedia.org/wiki/File:9_quai_Voltaire_Paris.jpg'};
const items=[
  [9,'nine.jpg',[0,502,15,465,582,100],444,17.567,20.6,'next-before','next-final',nine,[3464/495,4618/660],'Check the carriage arch and circular windows.'],
  [11,'e11-26.png',[310,838,215,790,1108,412],410,308/22.5,20.6,'neighbours','block',later,null,'The van obscures part of the shops.'],
  [13,'e26.png',[344,482,308,441,851,395],246,3.625,12.05,'baseline','block',later,null,'Compare the entrance and balcony below the terrace.'],
  [15,'e15-3.png',[200,750,180,720,1140,428],410,334/22.5,23.8,'neighbours','block',july,null,'Projection of the bay distorts its apparent size.'],
  [17,'p3-front.png',[72,239,52,215,655,237],298,7.916,19.5,'next-before','next-final',july,[1020/369,1920/695],'The gallery and blue door share this frontage.']
];
const walls=items.map(([id,file,[l,r,L,R,y,Y],crop,width,eaves,before,after,photo,scale,status])=>{
  const control=[l,y,r,y,L,Y,R,Y].map((v,i)=>v*(scale?.[i%2]??1));
  const game=id===13?'elevation':'wall'+id;
  const w={width,eaves,control,crop,projective:id===9,ppm:id===13?40:22.5,zero:id===13?700:675};
  contact(w,'data/raw/references/left-bank/'+file,out+id,{
    before:prefix+before+'/'+game+'.png',after:prefix+after+'/'+game+'.png'
  });
  return {id,title:(id===17?'17 and 17 bis':id)+' Quai Voltaire',photo,status};
});
fs.writeFileSync('references/voltaire-review.html',review({name:'voltaire',title:'Quai Voltaire · 9–17 bis',walls}));
