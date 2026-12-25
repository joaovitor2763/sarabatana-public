// THREE=three.min.js node rec.js scene outdir [scale] [stills k,k,k]: films one shot of the Christmas game, frame by frame: picture, screen (HUD, see-through) and sound
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const ROOT=process.env.ROOT||path.join(__dirname,'../..'),[,,scene,out,scale='3',still]=process.argv;fs.mkdirSync(out,{recursive:true});
const mt={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
const srv=http.createServer((q,r)=>fs.readFile(path.join(ROOT,decodeURIComponent(q.url.split('?')[0])),(e,d)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mt[path.extname(q.url)]||'application/octet-stream'});r.end(d)})).listen(0);
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),c=await b.newContext({viewport:{width:360,height:640},deviceScaleFactor:+scale,isMobile:true,hasTouch:true}),p=await c.newPage();
p.on('pageerror',e=>{console.log(scene,'PAGEERR',e.message,(e.stack||'').slice(0,700));process.exit(1)});
await p.route(/three\.min\.js/,r=>r.fulfill({path:process.env.THREE,contentType:'text/javascript'}));await p.route(/fonts\.g/,r=>r.abort());
await p.addInitScript(({q})=>{localStorage.setItem('sarabatana.natal.qual2',JSON.stringify(q));localStorage.setItem('sarabatana.natal.mus','0');localStorage.setItem('sarabatana.natal.sawdoor','1');localStorage.setItem('sarabatana.natal.told',JSON.stringify(Object.fromEntries('move tree blow hurt gold dash glide ammo dive roar cane'.split(' ').map(k=>[k,1]))));let s=4242;Math.random=()=>{s=(s*1103515245+12345)&0x7fffffff;return s/0x7fffffff};
 window.requestAnimationFrame=()=>0;const O=window.OfflineAudioContext;window.AudioContext=function(){const x=window.__ac=new O(2,48000*8,48000);Object.defineProperty(x,'state',{get:()=>'running'});return x}},{q:+scale<2?'medium':'high'});
const wr=(k,x,d)=>fs.writeFileSync(`${out}/${x}${String(k).padStart(4,'0')}.${x==='h'?'png':'jpg'}`,d);
await p.exposeFunction('__frame',(k,d)=>wr(k,'f',Buffer.from(d.split(',')[1],'base64')));await p.exposeFunction('__say',s=>console.log(scene,s));
await p.exposeFunction('__hud',async k=>wr(k,'h',await p.screenshot({omitBackground:true,animations:'allow',caret:'initial'})));
await p.goto(`http://localhost:${srv.address().port}/natal.html`);await p.waitForFunction(()=>{try{return G1.mode==='menu'&&!document.getElementById('loading').classList.contains('on')}catch(e){return false}},null,{timeout:180000,polling:500});
await p.addStyleTag({content:`html,body{background:transparent!important}body.shot #view{visibility:hidden}:root{--pt:74px!important}.tbtn,#stick,.br,#tip,#newcomer,#sta{display:none!important}body.nohud #hud>.tl,body.nohud #hud>.tr,body.nohud #over2d{visibility:hidden}#hud .tr{top:calc(var(--pt) + 4px)!important;right:16px!important}#banner{display:none!important}`});
const t0=Date.now(),wav=await p.evaluate(`(async()=>{const S=${fs.readFileSync(__dirname+'/natal_scenes.js','utf8')};const still=${JSON.stringify(still?still.split(',').map(Number):null)};
 Snd.play0=Snd.play;const mute=Snd.play;Snd.play=()=>{};Snd.mus=0;const run=await S[${JSON.stringify(scene)}]();Snd.play=mute;if(!Snd.c)Snd.start();insetR=-9999;const N=Math.round(run.s*30),dt=1/30,cv=document.getElementById('view');
 let now=0,Q=[],id=1e6;const rT=window.setTimeout;window.setTimeout=(f,ms=0,...a)=>{Q.push({f:()=>f(...a),at:now+ms/1000,id:++id});return id};const rC=window.clearTimeout;window.clearTimeout=i=>{Q=Q.filter(q=>q.id!==i);rC(i)};
 const seen=new WeakMap(),anims=d=>{for(const a of document.getAnimations()){try{let t=seen.has(a)?seen.get(a)+d*1000:0;seen.set(a,t);a.pause();const e=a.effect.getComputedTiming().endTime;if(t>=e&&a instanceof CSSTransition)a.finish();else a.currentTime=t}catch(e){}}};
 const EV=(run.on||[]).map(([t,f])=>({t,f}));
 const one=async k=>{const t=k/30;now=t;for(const e of EV)if(!e.done&&t>=e.t-1e-6){e.done=1;e.f()}for(const q of Q.filter(q=>q.at<=t)){Q=Q.filter(o=>o!==q);q.f()}
  const w=run.warp?run.warp(t):1,n=w>.5?2:1;for(let h=0;h<n;h++){const d=dt*w/n;run.pre&&run.pre(t+h*dt/n,d);G1.slowT=0;G1.stop=0;step(d);if(!run.shake)G1.shake=Math.min(G1.shake,.5)}
  document.body.classList.toggle('nohud',!(run.hud&&(run.hud===true||run.hud(t))));run.cam&&run.cam(t,dt*w);anims(dt);if(still&&!still.includes(k))return;draw(dt*w);await __frame(k,cv.toDataURL('image/jpeg',.93));if(run.hud){document.body.classList.add('shot');await __hud(k);document.body.classList.remove('shot')}};
 if(still){for(let k=0;k<N;k++)await one(k);return ''}
 const ac=window.__ac;for(let k=0;k<N;k++)ac.suspend(Math.max(k*dt,.003)).then(()=>one(k)).catch(e=>__say('ERR '+e.message+e.stack.slice(0,300))).then(()=>OfflineAudioContext.prototype.resume.call(ac));
 const buf=await ac.startRendering(),L=buf.getChannelData(0),R=buf.getChannelData(1),n=Math.min(L.length,48000*(run.s+1.5)|0),q=new Int16Array(n*2);for(let i=0;i<n;i++){q[i*2]=Math.max(-1,Math.min(1,L[i]))*32767;q[i*2+1]=Math.max(-1,Math.min(1,R[i]))*32767}
 const u=new Uint8Array(q.buffer);let o='';for(let i=0;i<u.length;i+=32768)o+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(o)})()`);
if(wav)fs.writeFileSync(out+'/a.raw',Buffer.from(wav,'base64'));console.log(scene,'ok',(Date.now()-t0)/1000|0,'s');await b.close();srv.close()})().catch(e=>{console.log(scene,String(e).slice(0,900));process.exit(1)});
