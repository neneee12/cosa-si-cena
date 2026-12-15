// Fase 2: manifest, icone, service worker, apertura offline con font e modalità cucina.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..', process.env.APPDIR || 'fase2');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const p = path.join(root, u);
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
(async () => {
  await new Promise(r => srv.listen(8766, r));
  const base = 'http://localhost:8766/';
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const page = await ctx.newPage();
  page.on('pageerror', e => errs.push(e.message));
  const external = []; page.on('request', q => { if (!q.url().startsWith(base)) external.push(q.url()) });
  await page.goto(base + '#oggi');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  ok(await page.evaluate(() => !!navigator.serviceWorker.controller), 'service worker attivo');
  ok(external.length === 0, 'nessuna richiesta a siti esterni (Google Fonts compreso)' + (external.length ? ': ' + external.join(', ') : ''));
  const man = JSON.parse(fs.readFileSync(path.join(root, 'manifest.webmanifest'), 'utf8'));
  ok(man.display === 'standalone' && man.icons.every(i => fs.existsSync(path.join(root, i.src))), 'manifest: schermo intero e icone presenti');
  ok(fs.existsSync(path.join(root, 'icons/apple-touch-icon.png')), 'icona per la schermata Home dell\'iPhone');
  // Modalità aereo
  await ctx.setOffline(true); errs.length = 0;
  for (const t of ['oggi','settimana','spesa','ricette','gusti','livello']) {
    await page.goto(base + '#' + t); await page.waitForSelector('#main section, #main details');
    ok((await page.innerHTML('#main')).length > 200, 'offline: scheda ' + t + ' si apre');
  }
  ok(await page.evaluate(() => /-apple-system|system-ui/.test(getComputedStyle(document.body).fontFamily) && [...document.fonts].every(x => x.status !== 'error')), 'offline: i caratteri sono quelli del telefono, niente da scaricare');
  await page.goto(base + '#ricette'); await page.click('[data-act="recipe"][data-rid="pastabroccoli"]');
  await page.click('.sheet [data-act="cook"]'); await page.click('[data-act="cmnext"]'); await page.click('[data-act="cmtimer"]'); await page.waitForTimeout(1500);
  ok((await page.textContent('[data-act="cmtimer"]')) === 'Pausa' && /0[0-5]:[0-5]\d/.test(await page.textContent('.cm .big-time')), 'offline: modalità cucina e timer funzionano');
  ok(errs.length === 0, 'offline: nessun errore' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2) });
