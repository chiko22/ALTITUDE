const {chromium}=require('playwright');const assert=require('node:assert/strict');const path=require('node:path');const {pathToFileURL}=require('node:url');const fs=require('node:fs/promises');
const root=path.resolve(__dirname,'..'),url=pathToFileURL(path.join(root,'index.html')).href;
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)});try{let total=0,report=[];
for(const [w,h] of [[1440,900],[390,844],[844,390],[821,660],[601,640],[320,640],[2560,1440]]){
 const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce'});await page.goto(url);await page.evaluate(()=>document.fonts.ready);
 const overflow=await page.evaluate(()=>({outer:document.documentElement.scrollWidth,viewport:innerWidth,hero:document.querySelector('.hero-frame').getBoundingClientRect().height,heroParent:document.querySelector('.hero').getBoundingClientRect().height,header:document.querySelector('.header').getBoundingClientRect().height,text:[...document.querySelectorAll('h1,h2,h3,.nav,.hero-content')].filter(e=>getComputedStyle(e).display!=='none'&&e.scrollWidth>e.clientWidth+2).map(e=>[e.textContent.slice(0,40),e.scrollWidth,e.clientWidth])}));console.log(w,h,JSON.stringify(overflow));report.push({w,h,overflow});
 if(w===1440||w===390){
 await page.addScriptTag({path:require.resolve('axe-core/axe.min.js')});
 for(const id of ['#start','#journey','#locations','#route','#gallery','#night','#about']){
 await page.locator(id).evaluate(e=>e.scrollIntoView({behavior:'instant'}));await page.waitForTimeout(120);
 const r=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));const v=r.violations.map(x=>({id:x.id,impact:x.impact,nodes:x.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));if(v.length){total+=v.length;console.log(w,id,JSON.stringify(v));}report.push({w,id,violations:v});
 }
 if(w===390){await page.locator('.menu').click();const r=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));report.push({w,state:'menu',violations:r.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)}))});total+=r.violations.length;await page.keyboard.press('Escape')}
 await page.locator('.gallery-card').first().click();const r=await page.evaluate(async()=>await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}));report.push({w,state:'modal',violations:r.violations.map(x=>({id:x.id,nodes:x.nodes.map(n=>n.target)}))});total+=r.violations.length;
 }
 await page.close()
}
await fs.writeFile(path.join(__dirname,process.argv[2]||'audit-result.json'),JSON.stringify(report,null,2));console.log('AXE violation groups:',total);if(process.argv.includes('--strict')){assert.equal(total,0);for(const a of report.filter(x=>x.overflow)){assert.ok(a.overflow.outer<=a.overflow.viewport);assert.equal(a.overflow.text.length,0)}}
}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});

