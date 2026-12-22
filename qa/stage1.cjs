const {chromium}=require("playwright");
const assert=require("node:assert/strict");
const {pathToFileURL}=require("node:url");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require("node:fs").existsSync("C:/Program Files/Google/Chrome/Application/chrome.exe")?"C:/Program Files/Google/Chrome/Application/chrome.exe":undefined)});
 try{
 const checks=[];
 for(const [w,h] of [[1920,1080],[1440,900],[768,1024],[390,844],[320,640]]){
  const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
  const errors=[];page.on("pageerror",e=>errors.push(e.message));page.on("requestfailed",r=>errors.push(r.url()+" "+r.failure()?.errorText));
  await page.goto(pathToFileURL(path.join(root,"index.html")).href);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(1050);
  assert.equal(await page.locator("h1").innerText(),"ВЫШЕ\nПРИВЫЧНОГО.");
  assert.ok(await page.locator(".hero-landscape img").evaluate(i=>i.complete&&i.naturalWidth>0));
  const dimensions=()=>page.evaluate(()=>({scroll:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,title:document.querySelector(".hero-title .second>span").getBoundingClientRect().width}));
  const d=await dimensions();assert.ok(d.scroll<=d.client,JSON.stringify(d));
  if([1440,390,1920].includes(w)) await page.screenshot({path:path.join(root,"qa",`hero-${w}.png`)});
  if(w<=600){
   await page.locator(".menu").click();assert.equal(await page.locator(".menu").getAttribute("aria-expanded"),"true");
   await page.keyboard.press("Escape");assert.equal(await page.locator(".menu").getAttribute("aria-expanded"),"false");assert.equal(await page.locator(".menu").evaluate(e=>e===document.activeElement),true);
   await page.locator(".menu").click();await page.locator(".nav a[href='#journey']").click();await page.waitForTimeout(850);assert.equal(await page.locator(".menu").getAttribute("aria-expanded"),"false");
   await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  }
  const initial=await page.locator(".hero-landscape").evaluate(e=>getComputedStyle(e).transform);
  await page.evaluate(()=>window.scrollTo({top:Math.min(innerHeight*.14,document.querySelector(".hero").offsetHeight-innerHeight),behavior:"instant"}));await page.waitForTimeout(100);
  const moved=await page.locator(".hero-landscape").evaluate(e=>getComputedStyle(e).transform);assert.notEqual(moved,initial);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));await page.locator("#start .journey-cta").click();await page.waitForTimeout(1100);
  assert.ok(Math.abs(await page.locator("#journey").evaluate(e=>e.getBoundingClientRect().top))<3);
  assert.ok(await page.locator(".scene-landscape img").evaluate(i=>i.complete&&i.naturalWidth>0));
  assert.equal(await page.locator(".nav a[href='#journey']").getAttribute("aria-current"),"location");
  assert.ok((await dimensions()).scroll<=w);
  if([1440,390,1920].includes(w))await page.screenshot({path:path.join(root,"qa",`scene-${w}.png`)});
  await page.locator(".scene-foot a").click();await page.waitForTimeout(850);assert.equal(await page.locator("#credits").evaluate(e=>e.open),true);
  assert.deepEqual(errors,[]);
  checks.push(`${w}x${h}: images, no overflow, scroll-linked motion, CTA, credits, nav ${w<=600?"+ mobile menu":""} PASS`);
  await page.close();
 }
 const reduced=await browser.newPage({viewport:{width:390,height:844},reducedMotion:"reduce"});await reduced.goto(pathToFileURL(path.join(root,"index.html")).href);assert.equal(await reduced.locator(".hero-landscape").evaluate(e=>getComputedStyle(e).transform),"none");await reduced.locator("#start .journey-cta").click();assert.ok(Math.abs(await reduced.locator("#journey").evaluate(e=>e.getBoundingClientRect().top))<3);assert.equal(await reduced.locator(".scene-content").evaluate(e=>getComputedStyle(e).transform),"none");checks.push("Reduced motion: transformations disabled and CTA navigates PASS");
 console.log(checks.join("\n"));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});



