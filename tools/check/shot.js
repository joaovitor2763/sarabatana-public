// node shot.js outPrefix WxH scenario[,scenario] [touch] [quality]
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const ROOT=process.env.ROOT||path.join(__dirname,'../..'),[,,out,wh,scen,touch,qual='high']=process.argv,[w,h]=wh.split('x').map(Number);
const mt={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.bin':'application/octet-stream','.png':'image/png','.jpg':'image/jpeg','.glb':'application/octet-stream'};
const srv=http.createServer((q,r)=>{const f=q.url.startsWith('/__w/')?path.join(__dirname,q.url.slice(5)):path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(f)]||'application/octet-stream'});r.end(d)})}).listen(0);
(async()=>{const port=srv.address().port,b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:w,height:h},deviceScaleFactor:+(process.env.DPR||1),isMobile:touch==='1',hasTouch:touch==='1'}),p=await c.newPage();
p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/font|ERR_|GPU stall/i.test(m.text()))console.log('['+m.type()+']',m.text().slice(0,1500))});p.on('pageerror',e=>{console.log('PAGEERR',e.message,e.stack.slice(0,900));process.exit(1)});
await p.route(/three\.min\.js/,r=>r.fulfill({path:__dirname+'/vend/three.min.js',contentType:'text/javascript'}));await p.route(/fonts\.g/,r=>process.env.FONTS?r.continue():r.abort());
await p.addInitScript(q=>{localStorage.setItem('sarabatana.qual2',JSON.stringify(q));let s=12345;const R=Math.random;window.__seed=n=>{s=n;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff}};window.__seed(7);
 const raf=window.requestAnimationFrame.bind(window);window.__hold=true;window.requestAnimationFrame=f=>window.__hold?0:raf(f);},qual);
const t0=Date.now();await p.goto(`http://localhost:${port}/`);await p.waitForFunction(()=>{try{return G1.mode==='menu'&&!document.getElementById('loading').classList.contains('on')}catch(e){return false}},null,{timeout:400000,polling:500});console.log('boot',Date.now()-t0);
if(process.env.POSES)await p.evaluate(q=>{window.__poses=q},process.env.POSES);const S=eval('('+fs.readFileSync((process.env.SCEN||__dirname+'/scen.js'),'utf8')+')');
for(const n of scen.split(',')){const t=Date.now();const i=await p.evaluate(`(${S[n].toString()})()`);if(typeof i==='string'&&i.startsWith('data:'))fs.writeFileSync(`${out}-${n}.jpg`,Buffer.from(i.split(',')[1],'base64'));else await p.screenshot({path:`${out}-${n}.png`,timeout:120000});console.log(n,Date.now()-t,typeof i==='string'?'':JSON.stringify(i)||'')}
await b.close();srv.close()})().catch(e=>{console.log(e);process.exit(1)});
