// Import da link (servizio su Supabase), ricetta da foto (lettura del testo sul telefono), scontrino e prodotto per il frigo.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.woff2':'font/woff2', '.wasm':'application/wasm', '.gz':'application/gzip' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const URL1 = 'https://www.giallozafferano.it/ricette/Pasta-e-patate.html';
const CV = require('./casi-video.js'), V = { JfBegWaOGRE: CV.tazza, vuotaVIDEO0: CV.vuota, soloINGRED0: CV.soloIng };
F.st.fn = (name, body) => name === 'leggi-ricetta' && body.url === URL1
  ? { ok: true, kind: 'recipe', url: URL1, name: 'Pasta e patate', ingredients: ['Pasta mista 320 g', 'Patate 600 g', 'Provola 150 g', 'Sale fino q.b.'], steps: ['Sbucciate le patate e tagliatele a cubetti.', 'Cuocete la pasta nel brodo per 12 minuti, mescolando.'], minutes: 70, yield: '4' }
  : name === 'leggi-ricetta' && /youtu/.test(body.url) ? { ok: true, kind: 'video', url: 'https://www.youtube.com/watch?v=' + body.url.slice(-11), ...V[body.url.slice(-11)] }
  : { error: 'Il sito ha risposto 404' };
// Disegna un'immagine con del testo (e un codice EAN-13) come una foto.
const draw = ({ lines, ean }) => {
  const c = document.createElement('canvas'); c.width = 900; c.height = 140 + lines.length * 46 + (ean ? 260 : 0);
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#111'; g.font = '30px monospace';
  lines.forEach((l, i) => g.fillText(l, 40, 70 + i * 46));
  if (ean) {
    const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
    const G = L.map(x => [...x].map(b => b === '1' ? '0' : '1').reverse().join('')), R = L.map(x => [...x].map(b => b === '1' ? '0' : '1').join(''));
    const P = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'][+ean[0]];
    let bits = '101'; for (let i = 1; i <= 6; i++) bits += (P[i-1] === 'L' ? L : G)[+ean[i]]; bits += '01010'; for (let i = 7; i <= 12; i++) bits += R[+ean[i]]; bits += '101';
    const y0 = 100 + lines.length * 46, w = 6; [...bits].forEach((b, i) => { if (b === '1') g.fillRect(120 + i * w, y0, w, 150) });
    g.font = '28px monospace'; g.fillText(ean, 260, y0 + 190);
  }
  return c.toDataURL('image/png');
};
(async () => {
  await new Promise(r => srv.listen(8775, r));
  const base = 'http://localhost:8775' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE);
  let offCalls = 0;
  await ctx.route('https://world.openfoodfacts.org/**', r => { offCalls++; r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(/8001234567897/.test(r.request().url()) ? { status: 1, product: { product_name_it: 'Yogurt greco bianco', brands: 'Fattoria, Altro', quantity: '500 g' } } : { status: 0 }) }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/ocr|rror/.test(m.text())) console.log('CONSOLE', m.type(), m.text().slice(0, 300)) }); F.pages.push(p);
  await p.goto(base);
  const img = async (lines, ean) => Buffer.from((await p.evaluate(draw, { lines, ean })).split(',')[1], 'base64');
  // senza accesso: il link non si può leggere, e lo dice
  await p.click('[data-auth="local"]'); await p.click('.tabs [data-v="ricette"]'); await p.click('[data-act="newrecipe"]');
  await p.fill('#implink', URL1); await p.click('[data-act="implink"]');
  ok(/serve l'accesso/.test(await p.textContent('#impst')), 'senza accesso: dice che per i link serve entrare');
  await p.click('.sheet [data-act="closeov"]');
  // accesso
  await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="livello"]'); await p.click('[data-act="acc-login"]');
  await p.click('[data-auth="tosignup"]'); await p.fill('.auth input[name="email"]', 'a@casa.it'); await p.fill('.auth input[name="password"]', 'segreta1');
  await p.click('.auth button[type="submit"]'); await p.waitForSelector('[data-auth="create"]'); await p.click('[data-auth="create"]'); await p.waitForFunction(() => document.querySelector('#auth').innerHTML === '');

  // 1) ricetta da link
  await p.click('.tabs [data-v="ricette"]'); await p.click('[data-act="newrecipe"]');
  await p.fill('#implink', URL1); await p.click('[data-act="implink"]');
  await p.waitForFunction(() => document.querySelector('#impc').classList.contains('done'));
  ok(/Ricetta letta da giallozafferano\.it/.test(await p.textContent('#impok')) && !(await p.isVisible('#implink')), 'a lettura finita: riepilogo al posto dei campi di import');
  const F1 = await p.evaluate(() => { const f = document.querySelector('form[data-form="recipe"]'); return { n: f.n.value, t: f.t.value, i: f.i.value, s: f.s.value } });
  ok(F1.n === 'Pasta e patate', 'dal link: il nome');
  ok(/160 g pasta mista/i.test(F1.i) && /300 g patate/i.test(F1.i) && !/sale/i.test(F1.i), 'gli ingredienti, portati da 4 a 2 persone (sale tolto): ' + F1.i.replace(/\n/g, ' | '));
  ok(/Sbucciate/.test(F1.s) && /12/.test(F1.s) && F1.s.split('\n').length === 2, 'i passi, con il minuto del timer');
  ok(F1.t === '70', 'il tempo totale');
  await p.click('form[data-form="recipe"] button[type="submit"]'); await wait(300);
  const s1 = await p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const r1 = s1.custom[s1.custom.length - 1];
  ok(s1.rmeta[r1.id].fo === URL1 && s1.rmeta[r1.id].st === 'prova', 'salvata come "Da provare", con il link come fonte');
  await p.click('[data-act="newrecipe"]'); await p.fill('#implink', 'https://esempio.it/niente'); await p.click('[data-act="implink"]');
  await p.waitForFunction(() => /404/.test(document.querySelector('#impst').textContent));
  ok(/incollarlo/.test(await p.textContent('#impst')), 'link che non funziona: lo dice e suggerisce di incollare il testo');

  // 1b) ricetta da un video di YouTube
  const yt = async u => { await p.click('.sheet [data-act="closeov"]'); await p.click('[data-act="newrecipe"]'); await p.fill('#implink', u); await p.click('[data-act="implink"]') };
  const form = () => p.evaluate(() => { const f = document.querySelector('form[data-form="recipe"]'); return { n: f.n.value, i: f.i.value, s: f.s.value } });
  await yt('https://youtu.be/soloINGRED0'); await p.waitForFunction(() => document.querySelector('#impc').classList.contains('done'));
  ok(/solo gli ingredienti/.test(await p.textContent('#impok')) && !(await form()).s, 'video con i soli ingredienti: lo dice');
  await yt('https://youtu.be/vuotaVIDEO0'); await p.waitForFunction(() => /non c'è/.test(document.querySelector('#impst').textContent));
  ok((await form()).n === 'Crepes con solo due ingredienti' && !(await form()).i, 'video senza ricetta nella descrizione: mette il nome e non inventa');
  await yt('https://youtu.be/JfBegWaOGRE'); await p.waitForFunction(() => document.querySelector('#impc').classList.contains('done'));
  const FV = await form(); ok(/descrizione del video/.test(await p.textContent('#impok')) && /farina/.test(FV.i) && FV.s.split('\n').length === 3, 'video con la ricetta: modulo compilato');
  await p.click('form[data-form="recipe"] button[type="submit"]'); await wait(300);
  ok(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')), r = s.custom[s.custom.length - 1]; return s.rmeta[r.id].fo === 'https://www.youtube.com/watch?v=JfBegWaOGRE' }), 'il link del video resta come fonte');
  await p.click('[data-act="newrecipe"]');

  // 2) ricetta da foto
  const t0 = Date.now();
  await p.setInputFiles('#impocr', { name: 'ricetta.png', mimeType: 'image/png', buffer: await img(['Frittata di zucchine', 'Ingredienti per 2 persone:', '4 uova', '2 zucchine', '30 g parmigiano', 'Preparazione:', '1. Taglia le zucchine a rondelle.', '2. Cuocile in padella per 8 minuti.', '3. Aggiungi le uova sbattute e cuoci 6 minuti.']) });
  await p.waitForFunction(() => document.querySelector('#impc').classList.contains('done') || /non vedo|Non riesco/.test(document.querySelector('#impst').textContent), null, { timeout: 120000 });
  const F2 = await p.evaluate(() => { const f = document.querySelector('form[data-form="recipe"]'); return { n: f.n.value, i: f.i.value, s: f.s.value } });
  ok(/frittata di zucchine/i.test(F2.n), 'dalla foto: il nome (' + F2.n + ', ' + Math.round((Date.now() - t0) / 1000) + ' s la prima volta)');
  ok(/4 uova/.test(F2.i) && /zucchine/.test(F2.i) && /parmigiano/.test(F2.i), 'gli ingredienti: ' + F2.i.replace(/\n/g, ' | '));
  ok(F2.s.split('\n').length === 3, 'i 3 passi');
  await p.click('.sheet [data-act="closeov"]');

  // 3) scontrino
  await p.click('.tabs [data-v="spesa"]'); await p.click('[data-act="shopsec"][data-v="frigo"]');
  await p.setInputFiles('#frrcpt', { name: 'scontrino.png', mimeType: 'image/png', buffer: await img(['SUPERMERCATO ROSSI SPA', 'VIA ROMA 12 MILANO', 'DOCUMENTO COMMERCIALE', 'LATTE INTERO 1L          1,29', 'SPINACI 450G             1,99', '2 X 0,89', 'YOGURT GRECO             1,78', 'MOZZARELLA               0,99', 'SCONTO                  -0,50', 'TOTALE                   5,55', 'CONTANTE                10,00', 'RESTO                    4,45']) });
  await p.waitForSelector('.sheet [data-act="rcsave"]', { timeout: 60000 });
  const items = await p.$$eval('.sheet [data-chg="rcname"]', els => els.map(e => e.value));
  ok(items.includes('spinaci') && items.includes('mozzarella') && items.some(x => /latte/.test(x)) && items.some(x => /yogurt/.test(x)), 'dallo scontrino: i prodotti (' + items.join(', ') + ')');
  ok(!items.some(x => /totale|contante|resto|sconto|via|documento/.test(x)), 'senza totale, resto, sconti e intestazione');
  await p.uncheck('.sheet [data-chg="rcon"][data-i="0"]');
  await p.click('.sheet [data-act="rcsave"]'); await wait(200);
  const fr = (await p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')))).fridge.map(f => f.n);
  ok(fr.includes('spinaci') && fr.length === items.length - 1, 'nel frigo finisce quello spuntato (' + fr.join(', ') + ')');

  // 4) prodotto: codice a barre + scadenza
  await p.setInputFiles('#frprod', { name: 'prodotto.png', mimeType: 'image/png', buffer: await img(['YOGURT GRECO', 'DA CONSUMARSI ENTRO IL 12/03/2027'], '8001234567897') });
  await p.waitForFunction(() => /Controlla|non è nell|Non vedo/.test(document.querySelector('#frst').textContent), null, { timeout: 60000 });
  const F4 = await p.evaluate(() => { const f = document.querySelector('form[data-form="fridge"]'); return { n: f.n.value, q: f.q.value, e: f.e.value, m: document.querySelector('#frst').textContent } });
  ok(F4.n === 'yogurt greco bianco' && F4.q === '500 g', 'dal codice a barre: nome e quantità (' + F4.m + ')');
  ok(F4.e === '2027-03-12', 'e la scadenza letta dalla confezione');
  await p.setInputFiles('#frprod', { name: 'x.png', mimeType: 'image/png', buffer: await img(['niente codice qui']) });
  await p.waitForFunction(() => /Non vedo/.test(document.querySelector('#frst').textContent), null, { timeout: 60000 });
  ok(true, 'senza codice a barre: lo dice');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  if (process.env.SHOTS) {
    await p.setInputFiles('#frrcpt', { name: 's.png', mimeType: 'image/png', buffer: await img(['LATTE INTERO 1L          1,29', 'SPINACI 450G             1,99', 'MOZZARELLA               0,99', 'TOTALE                   4,27']) });
    await p.waitForSelector('.sheet [data-act="rcsave"]', { timeout: 60000 }); await p.evaluate(() => document.querySelector('#toast').innerHTML = ''); await p.screenshot({ path: process.env.SHOTS + '/scontrino.png' }); await p.click('.sheet [data-act="closeov"]'); await p.evaluate(() => { document.querySelector('#toast').innerHTML = ''; window.scrollTo(0, 0) });
    await p.screenshot({ path: process.env.SHOTS + '/frigo-foto.png' });
    await p.click('.tabs [data-v="ricette"]'); await p.click('[data-act="newrecipe"]'); await p.evaluate(() => document.querySelector('#toast').innerHTML = ''); await p.screenshot({ path: process.env.SHOTS + '/import.png' });
  }
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
