// Preserve the original thirteen comparisons as a static contact sheet.
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';
const root='shots/comparisons/';
const pairs=[
  ['corner','Avenue de l’Opéra'],['rohan','Rue de Rohan'],['rohan-west','Café side'],
  ['rohan-east','Carriage door'],['rivoli','Toward Rivoli'],['theatre','First block'],
  ['opera','Up the avenue'],['boutiques','Shop windows'],['garnier','Toward Garnier'],
  ['gates','Louvre arches'],['foch','Avenue Foch'],['louvre','Louvre façades'],['norvins','Rue Norvins']
];
fs.mkdirSync(root+'thumbnails',{recursive:true});
const sections=pairs.map(([key,label],i)=>{
  const dirs=i<9?['fronts-before','opera']:key==='gates'?['apur','louvre']:['original','apur'];
  const figures=dirs.map((dir,j)=>{
    const source=root+'2026-12-20-'+dir+'/'+(key==='gates'?'louvre':key)+'.png';
    const dest='thumbnails/'+key+'-'+j+'.jpg';
    execFileSync('sips',['-Z','640','-s','format','jpeg','-s','formatOptions','54',source,'--out',root+dest],{stdio:'ignore'});
    const side=j?'After':'Before';
    return '<figure><figcaption>'+side+'</figcaption><img loading="lazy" width="640" height="360" alt="'+label+' · '+side+'" src="'+dest+'"></figure>';
  });
  return '<section><h2>'+label+'</h2><div>'+figures.join('')+'</div></section>';
});
fs.writeFileSync(root+'Paris.html',`<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rendez-vous · Paris at dawn</title>
<style>
body{background:#171e21;color:#f3ecdf;margin:3vh auto;padding:0 4vw;max-width:1240px;font:16px/1.45 system-ui,sans-serif}
h1,h2{font-family:Georgia,serif;font-weight:400;margin:12px 0 4px}
section{border-top:1px solid #48616c;margin-top:24px}
div{display:grid;grid-template-columns:1fr 1fr;gap:10px}figure{margin:0}img{width:100%;height:auto}
</style>
<h1>Paris at dawn</h1>
${sections.join('\n')}
</html>\n`);
