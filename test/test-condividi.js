// Condividi una ricetta con un link: nell'app punta al sito, se il foglio di sistema non va c'è il link da copiare, chi lo apre vede subito la ricetta. node test/test-condividi.js
const { chromium, devices } = require(process.env.PW || 'playwright');
const http=require('http'),fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..');
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.svg':'image/svg+xml','.json':'application/json'};
const srv=http.createServer((q,r)=>{const p=path.join(root,decodeURIComponent(q.url.split('?')[0]));fs.readFile(p,(e,d)=>{if(e){r.writeHead(404);r.end();return}r.writeHead(200,{'content-type':T[path.extname(p)]||'application/octet-stream'});r.end(d)})});
let fail=0;const ok=(c,m)=>{console.log((c?'OK   ':'FAIL ')+m);if(!c)fail++};
(async()=>{await new Promise(r=>srv.listen(8792,r));
const b=await chromium.launch({});
async function mk(init){const c=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p=await c.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 await p.addInitScript(()=>localStorage.setItem('cosasicena.welcomed','1'));if(init)await p.addInitScript(init);
 await p.goto('http://localhost:8792/v4/index.html');await p.waitForTimeout(400);
 await p.click('.tabs [data-v="ricette"]');await p.click('[data-act="newrecipe"]');await p.click('[data-act="imptab"][data-v="testo"]');
 await p.fill('#imp','Risotto alla milanese\nIngredienti per 2 persone:\n160 g riso carnaroli\n30 g burro\nPreparazione:\nTosta il riso.\nCuoci con il brodo per 18 minuti.');
 await p.click('[data-act="importfree"]');await p.waitForTimeout(200);await p.click('form[data-form="recipe"] button[type="submit"]');await p.waitForTimeout(300);
 const id=await p.evaluate(()=>{const s=JSON.parse(localStorage.getItem('cosasicena.v1'));return s.custom[s.custom.length-1].id});
 await p.evaluate(id=>{location.hash='#ricetta='+id},id);await p.waitForTimeout(300);
 return {c,p,errs}}
// 1) nativo con plugin Share
let {c,p,errs}=await mk(()=>{window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:()=>false,Plugins:{Share:{share:async o=>{window.__sh=o}}}}});
await p.click('[data-act="rshare"]');await p.waitForTimeout(200);const sh=await p.evaluate(()=>window.__sh);
ok(sh&&/^https:\/\/neneee12\.github\.io\/cosa-si-cena\/#r1=/.test(sh.url),'app: il link punta al sito, non a capacitor:// ('+(sh&&sh.url.slice(0,50))+')');
const shared=sh.url;await c.close();
// 2) nativo senza plugin, navigator.share che rifiuta, appunti che rifiutano → finestra col link
({c,p,errs}=await mk(()=>{window.Capacitor={isNativePlatform:()=>true,Plugins:{}};navigator.share=()=>Promise.reject(Object.assign(new Error('x'),{name:'NotAllowedError'}));Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('no'))}})}));
await p.click('[data-act="rshare"]');await p.waitForTimeout(300);
ok(/neneee12\.github\.io/.test(await p.inputValue('#slurl').catch(()=>'')),'se Condividi non va: finestra con il link da copiare');
await p.screenshot({path:(process.env.SHOTS||'/tmp')+'/4-link.png'});
await p.click('.sheet [data-act="closeov"]');await p.waitForTimeout(200);
ok(await p.isVisible('[data-act="rshare"]'),'chiudendo si torna alla ricetta');ok(errs.length===0,'nessun errore '+errs.join('|'));await c.close();
// 3) sito: appunti ok → avviso
({c,p,errs}=await mk(()=>{Object.defineProperty(navigator,'share',{value:undefined});Object.defineProperty(navigator,'clipboard',{value:{writeText:t=>{window.__cl=t;return Promise.resolve()}}})}));
await p.click('[data-act="rshare"]');await p.waitForTimeout(200);
ok(/^http:\/\/localhost:8792\/v4\/(index\.html)?#r1=/.test(await p.evaluate(()=>window.__cl)||''),'sito: link copiato negli appunti');await c.close();
// 4) chi riceve il link, prima volta (benvenuto)
const c2=await b.newContext({...devices['iPhone 13'],serviceWorkers:'block'});const p2=await c2.newPage();
await p2.goto(shared.replace('https://neneee12.github.io/cosa-si-cena/','http://localhost:8792/v4/index.html'));await p2.waitForTimeout(600);
ok(await p2.isVisible('[data-act="savshared"]')&&!(await p2.isVisible('.wel')),'chi apre il link la prima volta vede subito la ricetta');
await p2.evaluate(()=>{if(window.CSCSync&&CSCSync.showLogin)CSCSync.showLogin()});await p2.waitForTimeout(200);
ok(!(await p2.isVisible('#auth .auth'))&&await p2.isVisible('[data-act="savshared"]'),'anche senza account la ricetta resta sopra la schermata di accesso');
await p2.screenshot({path:(process.env.SHOTS||'/tmp')+'/5-ricevuta.png'});
await b.close();srv.close();console.log(fail?fail+' fallite':'Tutte le prove passate');process.exit(fail?1:0)})();
