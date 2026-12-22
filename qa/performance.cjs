const {chromium}=require('playwright');
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript; charset=utf-8','.webp':'image/webp','.svg':'image/svg+xml','.ttf':'font/ttf','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{const rel=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname).replace(/^\/+/, '')||'index.html';const filename=path.resolve(root,rel);if(!filename.startsWith(root+path.sep))throw Error('outside root');const buf=await fs.readFile(filename);res.writeHead(200,{'Content-Type':mime[path.extname(filename)]||'application/octet-stream','Content-Length':buf.length,'Cache-Control':'no-store'});res.end(buf)}catch{res.writeHead(404);res.end()}});
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/';const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH || (require('node:fs').existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)});const results={};
try{for(const profile of [{name:'desktop',width:1440,height:900,latency:40,kbps:10000,cpu:1},{name:'mobile',width:390,height:844,latency:100,kbps:2000,cpu:4}]){
 const runs=[];
 for(let i=0;i<3;i++){
 const ctx=await browser.newContext({viewport:{width:profile.width,height:profile.height},deviceScaleFactor:1});
 const page=await ctx.newPage();await page.addInitScript(()=>{window.__perf={lcp:0,cls:0};new PerformanceObserver(l=>{for(const e of l.getEntries())window.__perf.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)window.__perf.cls+=e.value}).observe({type:'layout-shift',buffered:true})});
 const cdp=await ctx.newCDPSession(page);await cdp.send('Network.enable');await cdp.send('Network.setCacheDisabled',{cacheDisabled:true});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:profile.latency,downloadThroughput:profile.kbps*1000/8,uploadThroughput:profile.kbps*1000/8});await cdp.send('Emulation.setCPUThrottlingRate',{rate:profile.cpu});
 await page.goto(url,{waitUntil:'load'});await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(2300);
 const data=await page.evaluate(()=>{const resources=performance.getEntriesByType('resource'),nav=performance.getEntriesByType('navigation')[0];return{lcp:Math.round(window.__perf.lcp),cls:+window.__perf.cls.toFixed(4),transfer:resources.reduce((n,r)=>n+r.transferSize,nav.transferSize),resources:resources.map(r=>({file:r.name.split('/').pop(),bytes:r.transferSize}))}});runs.push(data);console.log(profile.name,i+1,JSON.stringify({lcp:data.lcp,cls:data.cls,transfer:data.transfer}));await ctx.close()
 }
 results[profile.name]={profile,runs,median:{lcp:median(runs.map(x=>x.lcp)),cls:median(runs.map(x=>x.cls)),transfer:median(runs.map(x=>x.transfer))}};
 }
 await fs.writeFile(path.join(__dirname,process.argv[2]||'perf-result.json'),JSON.stringify(results,null,2));console.log('MEDIANS',JSON.stringify(Object.fromEntries(Object.entries(results).map(([k,v])=>[k,v.median]))))
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);server.close();process.exitCode=1});

