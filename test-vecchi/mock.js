const { chromium, devices } = require(process.env.PW); const fs=require('fs'), path=require('path');
const app='file://'+path.resolve('fase2/index.html'); const faces=fs.readFileSync('dl/sans-faces.css','utf8');
const out=path.resolve('varianti/shots'); fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 for(const v of ['orig','a','b','c']){
  const c=await b.newContext({...devices['iPhone 13'],colorScheme:v==='c'?'light':'dark',locale:'it-IT'}); await c.addInitScript(()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}});const p=await c.newPage();
  const style=async()=>{await p.addStyleTag({content:faces});if(v!=='orig')await p.addStyleTag({path:'varianti/'+v+'.css'});await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(300)};
  await p.goto(app+'#oggi'); await p.evaluate(()=>{localStorage.clear()}); await p.goto(app+'#oggi'); await p.reload();
  await style(); await p.screenshot({path:out+'/'+v+'-oggi.jpg',type:'jpeg',quality:82});
  await p.click('[data-act="tab"][data-v="spesa"]'); await style(); await p.screenshot({path:out+'/'+v+'-spesa.jpg',type:'jpeg',quality:82});
  await p.click('[data-act="tab"][data-v="oggi"]'); await p.click('#main [data-act="cook"]'); for(let k=0;k<8&&!(await p.$('[data-act="cmtimer"]'));k++)await p.click('[data-act="cmnext"]');
  await p.click('[data-act="cmtimer"]'); await p.waitForTimeout(1100); await p.screenshot({path:out+'/'+v+'-cucina.jpg',type:'jpeg',quality:82});
  await c.close()}
 await b.close()})();
