const { chromium, devices } = require(process.env.PW); const path=require('path'),fs=require('fs');
const app='file://'+path.resolve(process.argv[2]||'v2')+'/index.html',out='/tmp/v2s';fs.mkdirSync(out,{recursive:true});
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});
 const c=await b.newContext({...devices['iPhone 13'],colorScheme:'dark',locale:'it-IT'});
 await c.addInitScript(()=>{let s=7;Math.random=()=>{s=(s*16807)%2147483647;return (s-1)/2147483646}});
 const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.goto(app+'#oggi');await p.evaluate(()=>document.fonts.ready);
 const snap=async(n,full)=>{await p.waitForTimeout(250);await p.screenshot({path:`${out}/${n}.jpg`,type:'jpeg',quality:75,fullPage:!!full})};
 await snap('oggi',true);
 for(const t of ['settimana','spesa','ricette','tu']){await p.click(`.tabs [data-v="${t}"]`);await snap(t,true)}
 await p.click('[data-act="tusec"][data-v="livello"]');await snap('livello',true);
 await p.click('.tabs [data-v="oggi"]');await p.click('#main [data-act="cook"]');
 for(let k=0;k<8&&!(await p.$('[data-act="cmtimer"]'));k++)await p.click('[data-act="cmnext"]');
 await p.click('[data-act="cmtimer"]');await p.waitForTimeout(2200);await snap('cucina');
 console.log('errori:',errs);await b.close()})();
