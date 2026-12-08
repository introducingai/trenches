// Optional local browser check: requires Playwright and Chromium; no remote RPC.
const {chromium}=require('playwright');
const http=require('node:http'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const {carrierFor}=await import('./carrier.mjs'),{carrierService}=await import('../../field/server/carrier-http.mjs');
 const pair=JSON.parse(await fs.readFile(path.join(__dirname,'../carrier-v1/example-pair.json'))),c=carrierFor(pair[1]);
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'carrier-browser-'));
 await fs.writeFile(path.join(dir,'index.json'),JSON.stringify({schema:'strata/carrier-registry/1',entries:[c.manifest]}));
 await fs.writeFile(path.join(dir,c.manifest.transport.sha256+'.wav.gz'),c.compressed);
 const serve=carrierService(dir),asset={chainId:31337,address:pair[1].collection,tokenId:81,kind:'resident',paired:{address:pair[0].collection,tokenId:81}};
 const server=http.createServer(async(req,res)=>{
  const base='http://127.0.0.1:'+server.address().port;
  if(req.url.startsWith('/api/')){const response=await serve(new Request(base+req.url));res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));}
  else if(req.url==='/carrier-player.mjs'){res.setHeader('content-type','text/javascript');res.end(await fs.readFile(path.join(__dirname,'../../storefront/public/carrier-player.mjs')));}
  else{res.setHeader('content-type','text/html');res.end('<meta name="viewport" content="width=device-width"><article id="holding"></article><script type="module">import {mountCarrier} from "/carrier-player.mjs";window.dispose=mountCarrier(document.querySelector("article"),'+JSON.stringify(asset)+',location.origin);</script>');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser;
 try{
  browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
  const page=await browser.newPage({viewport:{width:375,height:812}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.goto('http://127.0.0.1:'+server.address().port);
  await page.getByRole('button',{name:'Load resident audio'}).click();
  await page.locator('audio').waitFor();
  assert.match(await page.locator('.carrier-panel p').textContent(),/onchain binding unverified/);
  const media=await page.locator('audio').evaluate(async audio=>{
   await new Promise((resolve,reject)=>{audio.onloadedmetadata=resolve;audio.onerror=()=>reject(Error('Audio decode'));audio.load();});
   return {duration:audio.duration,paused:audio.paused,volume:audio.volume};
  });
  assert(Math.abs(media.duration-1.024)<.001);assert(media.paused);assert.equal(media.volume,.2);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.evaluate(()=>window.dispose());assert.equal(await page.locator('audio').count(),0);
  await page.setViewportSize({width:1440,height:900});
  await page.route('**/api/ecosystem/carrier?**',async route=>{
   if(new URL(route.request().url()).searchParams.get('format')==='wav')await route.fulfill({status:200,contentType:'audio/wav',body:Buffer.alloc(c.wav.length)});
   else await route.continue();
  });
  await page.reload();await page.getByRole('button',{name:'Load resident audio'}).click();
  await page.getByText('Carrier hash mismatch. Playback blocked.').waitFor();assert.equal(await page.locator('audio').count(),0);
  assert.deepEqual(errors,[]);console.log('Chromium: mobile layout, audio metadata, no autoplay, cleanup and hash mismatch passed.');
 }finally{await browser?.close();await new Promise(resolve=>server.close(resolve));await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
