// Confronta l'app originale (orig/) con la nuova (app/): stesse schermate con gli stessi dati, ripristino backup, nessun errore.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.json':'application/json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const TABS = ['oggi','settimana','spesa','ricette','gusti','livello'];
(async () => {
  await new Promise(r => srv.listen(8765, r));
  const base = 'http://localhost:8765';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ ...devices['iPhone 13'], permissions: ['clipboard-read','clipboard-write'] });
  // Blocca Google Fonts: il test non deve dipendere dalla rete
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const errs = [];
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(page.url() + ' ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED/.test(m.text())) errs.push(page.url() + ' ' + m.text()) });
  let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };

  // 1) Originale: crea dati veri (una cena cucinata, una spesa registrata, un gusto), poi "Copia backup"
  await page.goto(base + '/orig/cosa-si-cena.html#gusti');
  await page.click('[data-act="chip"][data-n="zucca"]');                       // gusti: zucca preferita (dalla scheda gusti)
  await page.goto(base + '/orig/cosa-si-cena.html#spesa');
  await page.click('[data-act="logopen"][data-kind="spesa"]');
  await page.fill('form[data-form="log"] input[name="t"]', '52,40'); await page.fill('form[data-form="log"] input[name="b"]', '40');
  await page.click('form[data-form="log"] button[type="submit"]');
  await page.goto(base + '/orig/cosa-si-cena.html#livello');
  await page.click('[data-act="bkcopy"]');
  const backup = await page.inputValue('#bk');
  ok(/"app": ?"cosasicena"/.test(backup), 'backup prodotto dalla versione originale');
  const origState = await page.evaluate(() => localStorage.getItem('cosasicena.v1'));

  // 2) Stesse schermate, stessi dati: l'HTML di ogni scheda deve essere identico
  for (const t of TABS) {
    await page.goto(base + '/orig/cosa-si-cena.html#' + t); const a = await page.innerHTML('#main');
    await page.goto(base + '/'+(process.env.APPDIR||'app')+'/index.html#' + t); const b = await page.innerHTML('#main');
    ok(a === b && a.length > 200, 'scheda ' + t + ' identica all\'originale (' + b.length + ' caratteri)');
  }
  ok(await page.textContent('#sync') === 'Salvato solo su questo dispositivo', 'stato di salvataggio: solo su questo dispositivo');
  const pad = await page.evaluate(() => getComputedStyle(document.body).margin);
  ok(pad === '0px', 'margini del body a zero come su claude.ai');

  // 3) Nuova app da zero (altro dispositivo): ripristino del backup copiato dall'originale
  const ctx2 = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  const p2 = await ctx2.newPage(); p2.on('pageerror', e => errs.push('nuova ' + e.message));
  await p2.goto(base + '/'+(process.env.APPDIR||'app')+'/index.html#livello');
  await p2.fill('#bk', backup); await p2.click('[data-act="bkrestore"]');
  ok(/Backup ripristinato/.test(await p2.textContent('#toast')), 'messaggio "Backup ripristinato."');
  const s2 = JSON.parse(await p2.evaluate(() => localStorage.getItem('cosasicena.v1'))), s1 = JSON.parse(origState);
  delete s1.updatedAt; delete s2.updatedAt;
  ok(JSON.stringify(s1) === JSON.stringify(s2), 'dati ripristinati identici a quelli originali');
  ok(s2.log.length === 1 && Math.abs(s2.log[0].own - 12.4) < 1e-9, 'spesa registrata presente (12,40 € propri)');

  // 4) Modalità cucina e importazione gratuita nella nuova app
  await p2.goto(base + '/'+(process.env.APPDIR||'app')+'/index.html#ricette'); await p2.click('[data-act="recipe"][data-rid="pastabroccoli"]');
  await p2.click('.sheet [data-act="cook"]'); await p2.click('[data-act="cmnext"]');
  await p2.click('[data-act="cmtimer"]'); await p2.waitForTimeout(1200);
  ok((await p2.textContent('[data-act="cmtimer"]'))==='Pausa', 'modalità cucina: timer partito (' + await p2.textContent('.cm .big-time') + ')');
  await p2.click('[data-act="cmexit"]'); await p2.click('[data-act="cmexit"]');
  await p2.click('[data-act="newrecipe"]');
  ok(!(await p2.$('[data-act="import"]')), 'nessun pulsante "Compila con Claude"');
  await p2.fill('#imp', 'Pasta al limone\nIngredienti per 4 persone:\n320 g spaghetti\n2 limoni\n60 g parmigiano\nPreparazione:\nCuoci gli spaghetti per 9 minuti.\nCondisci con limone e parmigiano.');
  await p2.click('[data-act="importfree"]');
  ok(/160 g spaghetti/.test(await p2.inputValue('textarea[name="i"]')), 'importazione gratuita: dosi riportate a 2 persone');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
