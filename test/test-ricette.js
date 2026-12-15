// App unica, passo 1: stato delle ricette, dettagli, etichette, filtri, archivio fuori dal menù, diario "l'ho cucinata".
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
(async () => {
  await new Promise(r => srv.listen(8769, r));
  const base = 'http://localhost:8769' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.CSC_CONFIG={url:"",key:""}' }));
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  const st = () => page.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const open = async rid => { await page.click('.tabs [data-v="ricette"]'); await page.click('.rc[data-rid="' + rid + '"]'); await page.waitForSelector('.sheet') };
  const close = () => page.click('.sheet [data-act="closeov"]');
  const grid = () => page.$$eval('#rl .rc', a => a.map(x => x.dataset.rid));

  await page.goto(base + '#ricette');
  const all0 = await grid();
  ok(all0.length >= 20, 'scheda Ricette: ' + all0.length + ' ricette');

  // stato
  await open('pastaceci');
  await page.click('.sheet [data-act="rst"][data-v="pref"]');
  ok((await st()).rmeta.pastaceci.st === 'pref', 'stato "Preferita" salvato');
  await close();
  ok(/Preferita/.test(await page.textContent('.rc[data-rid="pastaceci"]')), 'la scheda nella griglia mostra ♥ Preferita');
  await page.click('[data-act="rsf"][data-v="pref"]');
  ok(JSON.stringify(await grid()) === '["pastaceci"]', 'filtro Preferite: solo quella');
  await page.click('[data-act="rsf"][data-v=""]');

  // dettagli
  await open('pastaceci');
  await page.click('.sheet [data-act="rdet"]');
  await page.fill('form[data-form="rmeta"] input[name="pz"]', '4');
  await page.fill('form[data-form="rmeta"] input[name="cu"]', 'Italia');
  await page.fill('form[data-form="rmeta"] input[name="fo"]', 'https://www.example.com/pasta-e-ceci');
  await page.fill('form[data-form="rmeta"] input[name="tg"]', 'Inverno, per ospiti, #inverno');
  await page.click('form[data-form="rmeta"] label.chip:has(input[value="vegan"])');
  await page.click('form[data-form="rmeta"] label.chip:has(input[value="salato"])');
  await page.click('form[data-form="rmeta"] button[type="submit"]');
  const m = (await st()).rmeta.pastaceci;
  ok(m.pz === 4 && m.cu === 'Italia' && JSON.stringify(m.tg) === '["inverno","per ospiti"]', 'porzioni, cucina ed etichette salvate (etichette pulite, senza doppioni)');
  ok(JSON.stringify(m.at) === '["veg","vegan"]', 'caratteristiche salvate: ' + JSON.stringify(m.at));
  const sheet = await page.textContent('.sheet');
  ok(/#inverno/.test(sheet) && /4 porzioni/.test(sheet) && /Vegana/.test(sheet) && await page.isVisible('.sheet a[href="https://www.example.com/pasta-e-ceci"]'), 'la scheda mostra etichette, porzioni, caratteristiche e link alla fonte');
  await close();
  await page.click('[data-act="rtf"][data-v="t:per ospiti"]');
  ok(JSON.stringify(await grid()) === '["pastaceci"]', 'filtro per etichetta');
  await page.click('[data-act="rtf"][data-v="a:vegan"]');
  ok(JSON.stringify(await grid()) === '["pastaceci"]', 'filtro per caratteristica (Vegana)');
  await page.click('[data-act="rtf"][data-v=""]');

  // archivio
  const victim = all0.find(x => x !== 'pastaceci');
  await open(victim); await page.click('.sheet [data-act="rst"][data-v="arch"]'); await close();
  ok((await grid()).indexOf(victim) < 0, 'una ricetta archiviata sparisce da "Tutti gli stati"');
  await page.click('[data-act="rsf"][data-v="arch"]');
  ok(JSON.stringify(await grid()) === JSON.stringify([victim]), 'e si ritrova in Archiviate');
  await page.click('[data-act="rsf"][data-v=""]');
  // archivia tutto tranne 8 ricette veloci e genera più volte: mai una archiviata nel menù
  const keep = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); return s });
  await page.evaluate(ids => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); ids.forEach(id => { s.rmeta[id] = Object.assign(s.rmeta[id] || {}, { st: 'arch' }) }); localStorage.setItem('cosasicena.v1', JSON.stringify(s)) }, all0.slice(8));
  await page.reload();
  let archPicked = 0;
  for (let k = 0; k < 6; k++) { await page.click('.tabs [data-v="tu"]'); await page.click('[data-act="tusec"][data-v="gusti"]'); await page.click('[data-act="gen"]');
    const s = await st(); s.week.dinners.forEach(d => { if (d.rid && s.rmeta[d.rid] && s.rmeta[d.rid].st === 'arch') archPicked++ }) }
  ok(archPicked === 0, 'il menù generato non usa mai ricette archiviate');
  await page.evaluate(k => localStorage.setItem('cosasicena.v1', JSON.stringify(k)), keep); await page.reload();

  // diario
  await open('pastaceci');
  ok(/Quando la cucinate/.test(await page.textContent('.sheet .diary')), 'diario vuoto: spiega cosa fare');
  await page.click('.sheet [data-act="cooked"]');
  await page.click('.sheet [data-act="rstar"][data-v="4"]');
  await page.fill('#rnote', 'più rosmarino');
  await page.click('.sheet [data-act="rsave"]');
  await page.waitForSelector('.sheet .diary');
  const dtext = await page.textContent('.sheet .diary');
  ok(/Fatta una volta/.test(dtext) && /più rosmarino/.test(dtext) && /★★★★☆/.test(dtext), 'dopo "L\'ho cucinata" si torna alla ricetta e il diario mostra voto e nota');
  await close();
  ok(/★ 4,0/.test(await page.textContent('.rc[data-rid="pastaceci"]')), 'la media voti compare nella griglia');
  await open('pastaceci'); await page.click('.sheet [data-act="cooked"]'); await page.click('.sheet [data-act="closeov"]');
  ok(/Fatta una volta/.test(await page.textContent('.sheet .diary')), '"Annulla" torna alla ricetta senza cambiare il diario');
  await close();
  await page.click('.tabs [data-v="tu"]'); await page.click('[data-act="tusec"][data-v="livello"]');
  ok(/Cucinata ·/.test(await page.textContent('#main')), 'la cottura compare anche nei Ricordi');
  await open('pastaceci'); await page.click('.sheet .diary [data-act="memedit"]'); await page.click('.sheet [data-act="rdel"]');
  ok(/Quando la cucinate/.test(await page.textContent('.sheet .diary')), '"Togli dal diario" la toglie');
  await close();
  // cena del menù segnata come cucinata: entra nel diario di quella ricetta
  const today = await page.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') });
  await page.evaluate(t => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); s.cooked[t] = { r: 'pastaceci', e: 'n' }; localStorage.setItem('cosasicena.v1', JSON.stringify(s)) }, today);
  await page.reload(); await open('pastaceci');
  ok(/Fatta una volta/.test(await page.textContent('.sheet .diary')), 'una cena del menù segnata come cucinata entra nel diario');
  await close();

  // backup: i dettagli viaggiano con il backup
  await page.click('.tabs [data-v="tu"]'); await page.click('[data-act="tusec"][data-v="livello"]');
  await page.click('[data-act="bkcopy"]');
  const bk = JSON.parse(await page.inputValue('#bk'));
  ok(bk.state.rmeta && bk.state.rmeta.pastaceci.pz === 4, 'il backup contiene stati e dettagli delle ricette');

  if (process.env.SHOTS) {
    await page.evaluate(() => { const t = document.querySelector('#toast'); const o = new MutationObserver(() => { t.innerHTML = '' }); o.observe(t, { childList: true }); t.innerHTML = '' });
    await open('pastaceci'); await page.click('.sheet [data-act="cooked"]'); await page.click('.sheet [data-act="rstar"][data-v="5"]'); await page.fill('#rnote', 'cremosa, da rifare'); await page.click('.sheet [data-act="rsave"]');
    await page.waitForSelector('.sheet .diary');
    await page.screenshot({ path: process.env.SHOTS + '/ricetta.png' });
    await page.$eval('.sheet .diary', e => e.scrollIntoView({ block: 'center' })); await page.screenshot({ path: process.env.SHOTS + '/diario.png' });
    await page.click('.sheet [data-act="rdet"]'); await page.screenshot({ path: process.env.SHOTS + '/dettagli.png' }); await close();
    await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: process.env.SHOTS + '/griglia.png' });
  }
  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
