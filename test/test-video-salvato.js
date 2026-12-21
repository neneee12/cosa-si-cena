// Ricetta da un video salvato: scritte sullo schermo lette col vero lettore dell'app, su un video disegnato qui. node test/test-video-salvato.js (serve v4 -> .)
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.wasm': 'application/wasm' };
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };

// 1) solo testo: dalle righe dei fotogrammi alla ricetta
const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const { videoRecipe, vDose } = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return {videoRecipe,vDose}')();
const L = (t, y, x = 40, c = 92, h = 40) => ({ t, c, x0: x, x1: x + t.length * 20, y0: y, y1: y + h });
ok(vDose('70g') === '70 g' && vDose('600mI') === '600 ml' && vDose('q.b.') === 'q.b.' && vDose('2') === '2', 'dosi pulite');
ok(vDose('708') === '' && vDose('5008') === '', 'numero senza misura (708 = 70g?): non si indovina');
const logo = L('cookist cucina', 60);
let r = videoRecipe([[logo], [logo, L('120g', 400), L('piselli', 460)], [logo, L('120g', 400), L('pisellì', 460)], [logo], [logo, L('708', 400), L('burro', 460)], [logo, L('burro', 460)], [logo, L('Cuoci la pasta', 460), L('per 9 minuti', 505)], [logo, L('Cuoci la pasta', 460), L('per 9 minuti', 505)]]);
ok(/^120 g piselli$/m.test(r.d.ingredienti) && r.d.ingredienti.split('\n').length === 2, 'dose nel riquadro sopra il nome, una volta sola: ' + r.d.ingredienti.replace(/\n/g, ', '));
ok(/^burro$/m.test(r.d.ingredienti) && r.notes.some(n => /a mano: burro/.test(n)), 'dose incerta: lasciata in bianco e detta');
ok(/^Cuoci la pasta per 9 minuti/.test(r.d.passi) && !/cookist/i.test(r.d.passi + r.d.ingredienti), 'frase su due righe = un passo; il marchio non entra');
ok(videoRecipe([[], [], []]) === null && videoRecipe([[logo], [logo], [logo], [logo], [logo], [logo], [logo]]) === null, 'nessuna scritta: niente ricetta inventata');

const srv = http.createServer((q, s) => { fs.readFile(path.join(root, decodeURIComponent(q.url.split('?')[0])), (e, d) => { if (e) { s.writeHead(404); s.end(); return } s.writeHead(200, { 'content-type': types[path.extname(q.url.split('?')[0])] || 'application/octet-stream' }); s.end(d) }) });
(async () => {
  await new Promise(k => srv.listen(8798, k));
  const b = await chromium.launch(), cx = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block' });
  await cx.addInitScript(() => localStorage.setItem('cosasicena.welcomed', '1'));
  await cx.route('**/config.js', x => x.fulfill({ contentType: 'text/javascript', body: '' }));
  const p = await cx.newPage(), errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8798' + APP + '#ricette');
  // video finto: fondo mosso, tre modi di scrivere (riquadro bianco con dose rosa, bianco con bordo, riquadro con testo nero)
  const bytes = await p.evaluate(async () => {
    const c = document.createElement('canvas'); c.width = 540; c.height = 960; const g = c.getContext('2d');
    const S = [['t', 'PASTA AL LIMONE'], ['d', '70g', 'burro'], ['o', '320 g di spaghetti'], ['d', '2', 'limoni'], ['b', 'Cuoci la pasta'], ['o', 'Unisci il burro']], each = 2400;
    const draw = ms => { g.fillStyle = '#6b4a35'; g.fillRect(0, 0, 540, 960); for (let i = 0; i < 24; i++) { g.fillStyle = `hsl(${i * 40},45%,${25 + i % 5 * 9}%)`; g.beginPath(); g.arc((i * 97 + ms / 20) % 560, (i * 181) % 960, 30 + i % 4 * 14, 0, 7); g.fill() }
      const s = S[Math.min(S.length - 1, Math.floor(ms / each))]; g.textBaseline = 'top'; g.font = 'bold 40px Arial, "Liberation Sans", sans-serif'; const box = (t, y, bg, fg) => { const w = g.measureText(t).width; g.fillStyle = bg; g.fillRect(30, y, w + 28, 58); g.fillStyle = fg; g.fillText(t, 44, y + 10) };
      if (s[0] === 'd') { box(s[1], 560, '#fff', '#e0356e'); box(s[2], 618, '#2a0a0a', '#fff') } else if (s[0] === 'b') box(s[1], 600, '#fff', '#111'); else { g.lineWidth = 7; g.strokeStyle = '#000'; g.strokeText(s[1], 44, 600); g.fillStyle = '#fff'; g.fillText(s[1], 44, 600) } };
    draw(0); const rec = new MediaRecorder(c.captureStream(20), { mimeType: 'video/webm', videoBitsPerSecond: 6e6 }), parts = []; rec.ondataavailable = e => parts.push(e.data); const end = new Promise(k => rec.onstop = k), t0 = performance.now(); rec.start(500);
    await new Promise(k => { const iv = setInterval(() => { const ms = performance.now() - t0; draw(ms); if (ms > each * S.length) { clearInterval(iv); k() } }, 50) }); rec.stop(); await end;
    const u = new Uint8Array(await new Blob(parts).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s) });
  await p.click('text=+ Nuova ricetta'); await p.click('[data-act="imptab"][data-v="foto"]');
  ok(await p.locator('#impvid').count() === 1, 'c’è la scelta del video');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-1.png' });
  const t0 = Date.now(); await p.setInputFiles('#impvid', { name: 'reel.webm', mimeType: 'video/webm', buffer: Buffer.from(bytes, 'base64') });
  await p.waitForFunction(() => document.querySelector('#impc').classList.contains('done') || /(non|Prova|più)/i.test(document.querySelector('#impst').textContent), null, { timeout: 90000 }).catch(() => {});
  const o = await p.evaluate(() => { const F = document.querySelector('form[data-form="recipe"]').elements; return { n: F.n.value, i: F.i.value, s: F.s.value, st: document.querySelector('#impst').textContent, ok: document.querySelector('#impok').innerText } });
  console.log('     ' + Math.round((Date.now() - t0) / 1000) + ' s ' + JSON.stringify(o));
  ok(/pasta al limone/i.test(o.n), 'nome dal titolo del video');
  ok(/70 g burro/.test(o.i) && /320 g spaghetti/.test(o.i) && /2 limoni/.test(o.i), 'ingredienti con le dosi');
  ok(/Cuoci la pasta/.test(o.s) && /Unisci il burro/.test(o.s), 'passi');
  ok(/ricontrollale/.test(o.ok), 'avviso di ricontrollare le dosi');
  if (process.env.SHOT) await p.screenshot({ path: process.env.SHOT + '-2.png' });
  await p.click('[data-act="impagain"]').catch(() => {}); await p.click('[data-act="imptab"][data-v="foto"]');
  await p.setInputFiles('#impvid', { name: 'rotto.mp4', mimeType: 'video/mp4', buffer: Buffer.from('non è un video') });
  await p.waitForFunction(() => /non si apre/.test(document.querySelector('#impst').textContent), null, { timeout: 25000 }).then(() => ok(true, 'file rovinato: lo dice'), () => ok(false, 'file rovinato: lo dice'));
  ok(!errs.length, 'nessun errore nella pagina ' + errs.join(' | '));
  await b.close(); srv.close(); console.log(fail ? fail + ' FALLITI' : 'tutto ok'); process.exit(fail ? 1 : 0);
})();
