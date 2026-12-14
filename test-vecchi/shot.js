const { chromium, devices } = require(process.env.PW);
(async()=>{const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const c=await b.newContext({...devices['iPhone 13'],colorScheme:'dark'});const p=await c.newPage();
await p.goto('file://'+process.argv[2]+'#oggi');await p.waitForTimeout(1500);await p.screenshot({path:process.argv[3]});await b.close()})();
