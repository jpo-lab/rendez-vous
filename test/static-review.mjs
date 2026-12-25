// The exported pages should work offline with scripts disabled.
import puppeteer from "puppeteer-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import {resolve,dirname} from "node:path";
const browser=await puppeteer.launch({
  executablePath:process.env.CHROME_PATH||"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  headless:true
});
try{
  const page=await browser.newPage();
  await page.setOfflineMode(true);
  await page.setJavaScriptEnabled(false);
  for(const [file,count] of [["references/voltaire-review.html",15],["references/voltaire-west-review.html",12],["shots/comparisons/Paris.html",26]]){
    const html=fs.readFileSync(file,"utf8");
    assert(!/<(script|a |details|input|button|canvas|iframe|video|select)|\son\w+=/i.test(html));
    const names=Array.from(html.matchAll(/<img [^>]*src="([^"]+)"/g),m=>resolve(dirname(file),m[1]));
    assert.equal(names.length,count);
    const bytes=names.reduce((s,n)=>s+fs.statSync(n).size,Buffer.byteLength(html));
    assert(bytes<1100000,file+" grew beyond the local thumbnail budget");
    await page.setViewport({width:1152,height:960});
    await page.goto(new URL("../"+file,import.meta.url).href);
    await page.$$eval("img",els=>Promise.all(els.map(el=>{el.loading="eager";return el.decode()})));
    if(file.includes("west"))await (await page.$('[id="26902-15"]')).screenshot({path:"shots/check/voltaire-west-final/comparison.jpg",quality:87});
    for(const width of [1152,390]){
      await page.setViewport({width,height:960});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    console.log(file,count,"local images,",bytes,"bytes");
  }
}finally{await browser.close()}
