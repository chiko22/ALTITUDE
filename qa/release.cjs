const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const ROOT=path.resolve(__dirname,'..');
const target=pathToFileURL(path.join(ROOT,'index.html')).href;
(async()=>{
 const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
 const chrome='C:/Program Files/Google/Chrome/Application/chrome.exe';
 const candidates=[['Chrome',chrome],['Edge',edge]].filter(([,p])=>fs.existsSync(p));if(!candidates.length)candidates.push(['Chromium',undefined]);
 for(const [name,exe] of candidates){
 const browser=await chromium.launch({headless:true,...(exe?{executablePath:exe}:{})});try{
 for(const [w,h] of [[1366,768],[390,844],[844,390]]){
 const page=await browser.newPage({viewport:{width:w,height:h},reducedMotion:'reduce',offline:true});
 const bad=[],external=[];page.on('pageerror',e=>bad.push(e.message));page.on('requestfailed',r=>bad.push(r.url()+' '+r.failure()?.errorText));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
 await page.goto(target);await page.evaluate(()=>document.fonts.ready);
 const data=await page.evaluate(()=>{
 const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
 const anchors=[...document.querySelectorAll('a[href^="#"]')].filter(e=>!document.getElementById(e.getAttribute('href').slice(1))).map(e=>e.href);
 const alt=[...document.images].filter(i=>!i.hasAttribute('alt')).map(i=>i.src);
 return{lang:document.documentElement.lang,title:document.title,h1:document.querySelectorAll('h1').length,dupes:ids.filter((x,i)=>ids.indexOf(x)!==i),anchors,alt,fonts:document.fonts.check('800 30px Manrope'),outer:document.documentElement.scrollWidth,viewport:innerWidth}
 });assert.equal(data.lang,'ru');assert.match(data.title,/Горы Кыргызстана/);assert.equal(data.h1,1);assert.deepEqual(data.dupes,[]);assert.deepEqual(data.anchors,[]);assert.deepEqual(data.alt,[]);assert.ok(data.fonts);assert.ok(data.outer<=data.viewport);
 await page.locator('#start .journey-cta').click();await page.locator('#journey').waitFor({state:'visible'});
 await page.locator('[data-location="2"]').click();await page.locator('#location-picture img').evaluate(i=>i.decode());assert.match(await page.locator('#location-picture img').evaluate(i=>i.currentSrc),/issyk/);
 await page.locator('[data-route="3"]').click();await page.locator('#route-image').evaluate(i=>i.decode());assert.match(await page.locator('#route-image').evaluate(i=>i.currentSrc),/karakol-thumb/);
 await page.locator('.gallery-card').last().click();assert.equal(await page.locator('#lightbox').evaluate(e=>e.open),true);await page.locator('#lightbox-img').evaluate(i=>i.decode());await page.keyboard.press('Escape');assert.equal(await page.locator('#lightbox').evaluate(e=>e.open),false);
 await page.locator('.night-foot a').click();assert.equal(await page.locator('#credits').evaluate(e=>e.open),true);assert.equal(await page.locator('#extra-credits p').count(),6);assert.deepEqual(bad,[]);assert.deepEqual(external,[]);await page.close();console.log(name,w+'x'+h,'offline PASS');
 }
 const nojs=await browser.newPage({javaScriptEnabled:false,viewport:{width:390,height:844},offline:true});await nojs.goto(target);assert.equal(await nojs.locator('.gallery-card').count(),8);assert.equal(await nojs.locator('#extra-credits p').count(),6);await nojs.locator('.gallery-card').first().click();assert.match(nojs.url(),/morning\.webp$/);await nojs.close();console.log(name,'no-JS gallery link and credits PASS');
 }finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
