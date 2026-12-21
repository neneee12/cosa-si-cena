// Prezzi veri dagli scontrini: si leggono prezzo e quantità, finiscono nel listino e cambiano il costo delle ricette.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.wasm':'application/wasm', '.gz':'application/gzip' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const draw = lines => { const c = document.createElement('canvas'); c.width = 900; c.height = 140 + lines.length * 46;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111'; g.font = '30px monospace';
  lines.forEach((l, i) => g.fillText(l, 40, 70 + i * 46)); return c.toDataURL('image/png') };
(async () => {
  await new Promise(r => srv.listen(8779, r));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ }; const errs = [];
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8779/index.html'); await p.click('[data-auth="local"]');
  const st = () => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const cost = async () => { await p.click('.tabs [data-v="ricette"]'); return p.evaluate(() => { const l = [...document.querySelectorAll('li,button,a,div')].reverse().find(x => /Pasta e broccoli/.test(x.textContent) && /min · [\d,]+ €/.test(x.textContent)); const m = l && /Pasta e broccoli.*?min · ([\d,]+) €/.exec(l.textContent); return m ? m[1] : null }) };
  const before = await cost();
  await p.click('.tabs [data-v="spesa"]'); await p.click('[data-act="shopsec"][data-v="frigo"]');
  const img = Buffer.from((await p.evaluate(draw, ['SUPERMERCATO ROSSI SPA', 'DOCUMENTO COMMERCIALE', 'SPINACI 450G             1,99', 'BROCCOLI                 1,02', '0,512 kg x 1,99 €/kg', 'CECI COTTI 400G          1,78', '2 X 0,89', 'UOVA FRESCHE 6 PZ        2,40', 'MOZZARELLA               0,99', 'DETERSIVO PIATTI         2,10', 'TOTALE                  10,28'])).split(',')[1], 'base64');
  await p.setInputFiles('#frrcpt', { name: 'scontrino.png', mimeType: 'image/png', buffer: img });
  await p.waitForSelector('.sheet [data-act="rcsave"]', { timeout: 90000 });
  const rows = async () => p.$$eval('.sheet .list li', ls => ls.map(l => (l.querySelector('[data-chg="rcname"]') || {}).value + ' ' + l.textContent.replace(/\s+/g, ' ') + ' | ' + ((l.querySelector('[data-chg="rcq"]') || {}).value || '')));
  let R = await rows(); console.log(R.join('\n'));
  const row = n => R.find(x => x.includes(n)) || '';
  ok(/4,42 €\/kg/.test(row('spinaci')) && /450 g/.test(row('spinaci')), 'spinaci: 450 g a 1,99 = 4,42 €/kg');
  ok(/1,99 €\/kg/.test(row('broccoli')), 'broccoli a peso: 1,99 €/kg dalla riga della bilancia');
  ok(/0,89 €\/bar/.test(row('ceci')), 'ceci: 2 barattoli, 0,89 l\'uno');
  ok(/0,40 €\/pz/.test(row('uova')), 'uova: 6 pezzi a 2,40 = 0,40 l\'una');
  ok(/scrivi quanto/.test(row('mozzarella')), 'mozzarella senza peso: chiede quanto');
  ok(/non è negli ingredienti/.test(row('detersivo')), 'detersivo: niente prezzo per le ricette');
  const mi = await p.$$eval('.sheet [data-chg="rcname"]', els => els.findIndex(e => e.value === 'mozzarella'));
  await p.fill(`.sheet [data-chg="rcq"][data-i="${mi}"]`, '125 g'); await p.press(`.sheet [data-chg="rcq"][data-i="${mi}"]`, 'Tab');
  ok(/7,92 €\/kg/.test(await p.textContent('#rcu' + mi)), 'scritto 125 g: la mozzarella diventa 7,92 €/kg');
  ok(/5 prezzi veri/.test(await p.textContent('#rcnp')), 'in fondo: 5 prezzi veri per il listino');
  const di = await p.$$eval('.sheet [data-chg="rcname"]', els => els.findIndex(e => /detersivo/.test(e.value)));
  ok(!(await p.$(`.sheet [data-chg="rcq"][data-i="${di}"]`)), 'detersivo: nessuna casella “quanto”');
  await p.fill(`.sheet [data-chg="rcname"][data-i="${di}"]`, 'parmigiano'); await p.press(`.sheet [data-chg="rcname"][data-i="${di}"]`, 'Tab');
  ok(!!(await p.$(`.sheet [data-chg="rcq"][data-i="${di}"]`)) && /7,92/.test(await p.textContent('#rcu' + mi)), 'rinominato in parmigiano: compare “quanto” e il resto resta com\'era');
  await p.fill(`.sheet [data-chg="rcname"][data-i="${di}"]`, 'detersivo piatti'); await p.press(`.sheet [data-chg="rcname"][data-i="${di}"]`, 'Tab');
  if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/scontrino.png' });
  await p.click('.sheet [data-act="rcsave"]'); await p.waitForTimeout(300);
  const s = await st(); const pl = Object.fromEntries(s.plog.map(e => [e.n, e.p]));
  ok(pl.spinaci === 4.42 && pl.broccoli === 1.99 && pl['ceci cotti'] === 0.89 && pl.uova === 0.4 && pl.mozzarella === 7.92 && !pl.detersivo, 'salvati nel diario dei prezzi: ' + JSON.stringify(pl));
  await p.click('[data-act="shopsec"][data-v="lista"]').catch(() => {}); 
  const after = await cost();
  ok(before && after && before !== after, 'il costo di Pasta e broccoli cambia da solo: ' + before + ' → ' + after);
  // listino: mostra il prezzo vero e da dove viene
  await p.click('.tabs [data-v="spesa"]'); const secs = await p.$$eval('[data-act="shopsec"]', b => b.map(x => x.dataset.v));
  for (const v of secs) { await p.click(`[data-act="shopsec"][data-v="${v}"]`); if (await p.$('#plist')) break }
  await p.evaluate(() => document.querySelector('#plist').open = true);
  const pli = await p.textContent('#plist');
  ok(/5 dagli scontrini/.test(pli) && /scontrino del/.test(pli), 'il listino dice quanti prezzi vengono dagli scontrini');
  ok(await p.$eval('#plist [data-n="spinaci"]', e => e.placeholder) === '4,42', 'nel listino gli spinaci mostrano 4,42');
  // prezzo a mano, poi un nuovo scontrino lo sostituisce
  await p.fill('#plist [data-n="spinaci"]', '6'); await p.press('#plist [data-n="spinaci"]', 'Tab'); await p.waitForTimeout(100);
  ok((await st()).prices.spinaci === 6, 'scritto a mano: vale 6');
  // seconda e terza spesa: conta la via di mezzo degli ultimi 3
  for (const pr of ['2,40', '1,50']) {
    await p.click('[data-act="shopsec"][data-v="frigo"]');
    const im2 = Buffer.from((await p.evaluate(draw, ['DOCUMENTO COMMERCIALE', 'SPINACI 450G             ' + pr, 'TOTALE                   ' + pr])).split(',')[1], 'base64');
    await p.setInputFiles('#frrcpt', { name: 's.png', mimeType: 'image/png', buffer: im2 }); await p.waitForSelector('.sheet [data-act="rcsave"]', { timeout: 90000 });
    await p.click('.sheet [data-act="rcsave"]'); await p.waitForTimeout(300);
  }
  const s3 = await st();
  ok(!s3.prices.spinaci && s3.plog.filter(e => e.n === 'spinaci').length === 3, 'lo scontrino nuovo prende il posto del prezzo a mano');
  for (const v of secs) { await p.click(`[data-act="shopsec"][data-v="${v}"]`); if (await p.$('#plist')) break }
  ok(await p.$eval('#plist [data-n="spinaci"]', e => e.placeholder) === '4,42', 'via di mezzo di 4,42 / 5,33 / 3,33 = 4,42');
  if (process.env.SHOTS) { await p.evaluate(() => document.querySelector('#plist').open = true); await p.$eval('#plist', e => e.scrollIntoView()); await p.screenshot({ path: process.env.SHOTS + '/listino.png' }) }
  ok(!errs.length, 'nessun errore: ' + errs.join(' / '));
  await browser.close(); srv.close(); console.log(fail ? fail + ' FALLITI' : 'TUTTO OK'); process.exit(fail ? 1 : 0);
})();
