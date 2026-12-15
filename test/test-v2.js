// Nuova interfaccia: ogni schermata funziona, i dati della versione vecchia si leggono uguali, cucina e spesa funzionano.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v2') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
(async () => {
  await new Promise(r => srv.listen(8767, r));
  const base = 'http://localhost:8767';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], permissions: ['clipboard-read','clipboard-write'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));

  // 1) dati creati con la versione originale
  await page.goto(base + '/orig/cosa-si-cena.html#gusti');
  await page.click('[data-act="chip"][data-n="zucca"]');
  await page.goto(base + '/orig/cosa-si-cena.html#spesa');
  await page.click('[data-act="logopen"][data-kind="spesa"]');
  await page.fill('form[data-form="log"] input[name="t"]', '52,40'); await page.fill('form[data-form="log"] input[name="b"]', '40');
  await page.click('form[data-form="log"] button[type="submit"]');
  await page.goto(base + '/orig/cosa-si-cena.html#livello');
  await page.click('[data-act="bkcopy"]');
  const backup = await page.inputValue('#bk');
  const before = JSON.parse(await page.evaluate(() => localStorage.getItem('cosasicena.v1')));

  // 2) la nuova app legge gli stessi dati senza cambiarli
  await page.goto(base + APP + '#oggi');
  const after = JSON.parse(await page.evaluate(() => localStorage.getItem('cosasicena.v1')));
  delete before.updatedAt; delete after.updatedAt;
  // campi nuovi aggiunti vuoti dalle versioni successive: non cambiano i dati
  const fresh = o => { ["rmeta", "photos"].forEach(k => { if (o[k] && !Object.keys(o[k]).length) delete o[k] }); ["cols", "fridge"].forEach(k => { if (Array.isArray(o[k]) && !o[k].length) delete o[k] }); return o }; fresh(after);
  ok(JSON.stringify(before) === JSON.stringify(after), 'i dati salvati dalla versione vecchia si aprono identici');

  // 3) schede e indirizzi
  for (const t of ['oggi','settimana','spesa','ricette','tu']) {
    await page.click('.tabs [data-v="' + t + '"]');
    ok((await page.innerHTML('#main')).length > 300 && await page.getAttribute('.tabs [data-v="' + t + '"]', 'aria-current') === 'page', 'scheda ' + t);
  }
  for (const [h, sec] of [['gusti','Gusti di questa settimana'],['livello','Medaglie']]) {
    await page.goto(base + APP + '#' + h);
    ok((await page.textContent('#main')).includes(sec), 'il vecchio indirizzo #' + h + ' apre Tu');
  }
  ok(await page.$$eval('.tabs button', b => b.length) === 5, 'cinque schede in basso');

  // 4) Oggi: striscia dei giorni
  await page.goto(base + APP + '#oggi');
  await page.click('.day[data-v="2"]');
  ok((new Date().getDay() === 2 ? /Cena di stasera/i : /Cena di martedì/i).test(await page.textContent('.hero')), 'tocco martedì e vedo la cena di martedì');

  // 5) Settimana: generatore. Le ricette di base da 15 minuti sono solo 4: con 4 serate "zero voglia" il menù usa solo quelle,
  //    con 5 l'app avvisa che non trova abbastanza piatti e non cambia il menù.
  await page.goto(base + APP + '#settimana');
  for (let i = 0; i < 4; i++) { const b = await page.$(`.wd [data-act="energy"][data-i="${i}"][data-v="z"]`); if (b) await b.click() }
  await page.click('[data-act="gen"]');
  const mins = await page.evaluate(() => [...document.querySelectorAll('.wd')].slice(0,4).map(c => parseInt((c.querySelector('.pill')||{}).textContent)));
  ok(mins.every(m => m <= 15), 'con 4 serate zero voglia il menù propone solo piatti da 15 minuti al massimo (' + mins.join(', ') + ' min)');
  const b5 = await page.$('.wd [data-act="energy"][data-i="4"][data-v="z"]'); if (b5) await b5.click();
  const menuA = JSON.parse(await page.evaluate(() => localStorage.getItem('cosasicena.v1'))).week.dinners.map(d => d.rid).join();
  await page.click('[data-act="gen"]');
  const menuB = JSON.parse(await page.evaluate(() => localStorage.getItem('cosasicena.v1'))).week.dinners.map(d => d.rid).join();
  ok((await page.textContent('#main')).includes('non trovo abbastanza piatti') && menuA === menuB, 'con 5 serate zero voglia avvisa che i piatti da 15 minuti non bastano');

  // 6) Spesa: linguette e spunta
  await page.goto(base + APP + '#spesa');
  await page.click('[data-act="trip"][data-v="1"]');
  const lab0 = await page.textContent('.card .lab');
  await page.click('.tgl input >> nth=0');
  const lab1 = await page.textContent('.card .lab');
  ok(/^0 di \d+ presi/.test(lab0) && /^1 di \d+ presi/.test(lab1), 'spesa: spunto una voce e il conteggio sale (' + lab1 + ')');
  await page.click('[data-act="trip"][data-v="2"]');
  ok((await page.textContent('#main')).includes('Spesa fresca · mercoledì'), 'spesa: linguetta del mercoledì');

  // 7) Ricette: griglia e ricerca
  await page.goto(base + APP + '#ricette');
  const n0 = await page.$$eval('#rl .rc', l => l.length);
  await page.fill('#rq', 'zucca');
  const n1 = await page.$$eval('#rl .rc', l => l.length);
  ok(n0 >= 26 && n1 >= 2 && n1 < n0, 'ricette: ' + n0 + ' schede, la ricerca "zucca" ne lascia ' + n1);

  // 8) Modalità cucina: dose nel passo, timer ad anello, tutti i passi
  await page.fill('#rq', '');
  await page.click('[data-act="recipe"][data-rid="pastabroccoli"]');
  await page.click('.sheet [data-act="cook"]');
  await page.click('[data-act="cmnext"]'); await page.click('[data-act="cmnext"]');
  ok(/pasta\s*180 g/i.test(await page.textContent('.stepx mark')), 'cucina: la dose compare nel passo (' + await page.textContent('.stepx mark') + ')');
  await page.click('[data-act="cmtimer"]');
  const p0 = await page.getAttribute('.tring', 'style'); await page.waitForTimeout(2200); const p1 = await page.getAttribute('.tring', 'style');
  ok(p0 !== p1 && (await page.textContent('[data-act="cmtimer"]')) === 'Pausa', 'cucina: il timer gira e l\'anello si accorcia');
  await page.click('[data-act="cmall"]'); await page.click('.steps [data-v="0"]');
  ok(/Passo 1 di/.test(await page.textContent('.cm')), 'cucina: da "Tutti i passi" torno al passo 1');
  await page.click('[data-act="cmexit"]'); await page.click('[data-act="cmexit"]');

  // 9) Ripristino del backup della versione originale su un altro dispositivo
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] }); await ctx2.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  await ctx2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push('nuova ' + e.message));
  await p2.goto(base + APP + '#livello');
  await p2.fill('#bk', backup); await p2.click('[data-act="bkrestore"]');
  const s2 = JSON.parse(await p2.evaluate(() => localStorage.getItem('cosasicena.v1')));
  delete s2.updatedAt; fresh(s2);
  ok(JSON.stringify(s2) === JSON.stringify(before), 'backup della versione su claude.ai ripristinato identico');

  // 10) Azzera con doppia conferma, sempre in Tu
  await p2.click('[data-act="wipe"]');
  ok((await p2.textContent('[data-act="wipe"]')) === 'Sì, azzera davvero tutto', 'azzera: chiede conferma');
  await p2.click('[data-act="wipe"]');
  ok(JSON.parse(await p2.evaluate(() => localStorage.getItem('cosasicena.v1'))).log.length === 0, 'azzera: dati cancellati');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
