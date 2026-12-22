const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const url=pathToFileURL(path.join(root,'index.html')).href;
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)});
 try{
  const report=[];
  for(const [w,h] of [[1920,1080],[1440,900],[1024,768],[820,1180],[768,1024],[390,844],[320,640]]){
   const page=await browser.newPage({viewport:{width:w,height:h},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>errors.push(r.url()+' '+r.failure()?.errorText));
   await page.goto(url);await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(800);
   assert.equal(await page.locator('main>section').count(),6);
   const nav=page.locator('.nav');const menu=page.locator('.menu');
   const scroll=async id=>{await page.locator(id).evaluate(el=>el.scrollIntoView({behavior:'instant',block:'start'}));await page.waitForTimeout(130)};
   const dims=()=>page.evaluate(()=>[document.documentElement.scrollWidth,document.documentElement.clientWidth]);
   const img=async selector=>{await page.locator(selector).evaluate(i=>i.decode());assert.ok(await page.locator(selector).evaluate(i=>i.naturalWidth>0),selector)};
   const screenshot=async(id,label)=>{await scroll(id);if([1440,390].includes(w)){await page.waitForTimeout(750);await page.screenshot({path:path.join(root,'qa',label+'-'+w+'.png')})}};
   for(const id of ['#start','#journey','#locations','#route','#gallery','#night']){
    await scroll(id);let [a,b]=await dims();assert.ok(a<=b,w+' '+id+' '+a+'>'+b);
    assert.equal(await nav.locator('[href="'+id+'"]').getAttribute('aria-current'),'location',id);
   }
   if(w<=820){await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');assert.equal(await menu.evaluate(e=>e===document.activeElement),true);await menu.click();await nav.locator('[href="#locations"]').click();await page.waitForTimeout(950);assert.equal(await menu.getAttribute('aria-expanded'),'false')}
   for(let i=0;i<4;i++){
    await page.locator('[data-location="'+i+'"]').click();await img('#location-picture img');await img('#route-image');
    assert.equal(await page.locator('[data-location="'+i+'"]').getAttribute('aria-pressed'),'true');
    assert.equal(await page.locator('[data-route="'+i+'"]').getAttribute('aria-pressed'),'true');
    assert.ok((await page.locator('#location-name').innerText()).includes(['АЛА-АРЧА','СОН-КУЛЬ','ИССЫК-КУЛЬ','КАРАКОЛ'][i]));
   }
   await page.locator('#location-next').click();assert.equal(await page.locator('[data-location="0"]').getAttribute('aria-pressed'),'true');
   await page.locator('#location-prev').click();assert.equal(await page.locator('[data-location="3"]').getAttribute('aria-pressed'),'true');
   await page.locator('[data-location="1"]').click();await screenshot('#locations','locations');if([1440,390].includes(w)){await page.waitForTimeout(650);await page.locator('.location-visual').screenshot({path:path.join(root,'qa','location-visual-'+w+'.png')})}
   for(let i=0;i<4;i++){
    await page.locator('[data-route="'+i+'"]').click();await img('#route-image');assert.equal(await page.locator('[data-route="'+i+'"]').getAttribute('aria-pressed'),'true');assert.equal(await page.locator('[data-location="'+i+'"]').getAttribute('aria-pressed'),'true');
   }
   await page.locator('#route-next').click();assert.equal(await page.locator('[data-route="0"]').getAttribute('aria-pressed'),'true');
   await screenshot('#route','route');if([1440,390].includes(w))await page.locator('.route-layout').screenshot({path:path.join(root,'qa','route-layout-'+w+'.png')});
   const cards=page.locator('.gallery-card');assert.equal(await cards.count(),8);
   for(let i=0;i<8;i++){await cards.nth(i).scrollIntoViewIfNeeded();await img('.gallery-card:nth-child('+(i+1)+') img')}
   await screenshot('#gallery','gallery');
   await cards.nth(0).click();assert.equal(await page.locator('#lightbox').evaluate(e=>e.open),true);
   await img('#lightbox-img');await page.keyboard.press('ArrowLeft');assert.equal(await page.locator('#lightbox-index').innerText(),'08 / 08');await img('#lightbox-img');await page.locator('#lightbox-next').click();assert.equal(await page.locator('#lightbox-index').innerText(),'01 / 08');
   if([1440,390].includes(w))await page.screenshot({path:path.join(root,'qa','lightbox-'+w+'.png')});
   await page.keyboard.press('Escape');await page.waitForTimeout(100);assert.equal(await page.locator('#lightbox').evaluate(e=>e.open),false);assert.equal(await cards.nth(0).evaluate(e=>e===document.activeElement),true);
   await screenshot('#night','night');await img('.night-image img');
   await page.locator('.night-foot a').click();await page.waitForTimeout(900);assert.equal(await page.locator('#credits').evaluate(e=>e.open),true);assert.equal(await page.locator('#extra-credits p').count(),6);assert.deepEqual(errors,[]);
   await page.close();report.push(w+'x'+h+' PASS: 6 sections, 4 locations, 4 route points, 8 images, modal, credits, no overflow');console.log(report.at(-1));
  }
  const page=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'});
  await page.goto(url);await page.locator('[data-location="1"]').click();assert.equal(await page.locator('#location-picture').evaluate(el=>getComputedStyle(el).animationName),'none');await page.locator('[data-route="2"]').click();assert.equal(await page.locator('#route-image').evaluate(el=>getComputedStyle(el).animationName),'none');await page.locator('.gallery-card').first().click();assert.equal(await page.locator('#lightbox').evaluate(el=>el.open),true);await page.keyboard.press('Escape');console.log('Reduced motion PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});


