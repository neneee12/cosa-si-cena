// App unica, passi 2-5: raccolte, frigo (con menù, spesa e Oggi), foto delle ricette, import da testo con fonte e stato.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
// immagine di prova 8x8 rossa (PNG)
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGN4kBCAFTEMLQkANxFkASuAk1cAAAAASUVORK5CYII=', 'base64');
(async () => {
  await new Promise(r => srv.listen(8770, r));
  const base = 'http://localhost:8770' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.CSC_CONFIG={url:"",key:""}' }));
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const page = await ctx.newPage(); page.on('pageerror', e => errs.push(e.message));
  const st = () => page.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const setSt = f => page.evaluate(f).then(() => page.reload());
  const tabTo = t => page.click('.tabs [data-v="' + t + '"]');
  const open = async rid => { await tabTo('ricette'); await page.click('.rc[data-rid="' + rid + '"]'); await page.waitForSelector('.sheet') };
  const close = () => page.click('.sheet [data-act="closeov"]');
  const grid = () => page.$$eval('#rl .rc', a => a.map(x => x.dataset.rid));
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const tomorrow = iso(new Date(Date.now() + 864e5));
  await page.goto(base + '#ricette');

  // ---------- raccolte ----------
  await page.click('.cols [data-act="colnew"]');
  await page.fill('form[data-form="col"] input[name="n"]', 'Per ospiti'); await page.click('form[data-form="col"] button[type="submit"]');
  let s = await st();
  ok(s.cols.length === 1 && s.cols[0].n === 'Per ospiti', 'nuova raccolta creata');
  ok(/È vuota/.test(await page.textContent('.colhd')) && (await grid()).length === 0, 'la raccolta appena creata è selezionata e vuota, con la spiegazione');
  await page.click('.colhd [data-act="colsel"][data-v=""]');
  await open('pastaceci');
  await page.click('.sheet [data-act="coltog"]');
  ok((await st()).cols[0].rids.join() === 'pastaceci', 'dalla scheda ricetta la si aggiunge alla raccolta');
  await page.click('.sheet [data-act="colnew"]');
  await page.fill('form[data-form="col"] input[name="n"]', 'Inverno'); await page.click('form[data-form="col"] button[type="submit"]');
  await page.waitForSelector('.sheet .diary');
  s = await st();
  ok(s.cols.length === 2 && s.cols[1].rids.join() === 'pastaceci', '"+ Nuova raccolta" dalla ricetta la crea con dentro la ricetta e torna alla scheda');
  await close();
  await page.click('.cols [data-act="colsel"][data-v="' + s.cols[0].id + '"]');
  ok(JSON.stringify(await grid()) === '["pastaceci"]', 'scegliendo la raccolta si vedono solo le sue ricette');
  await page.click('.colhd [data-act="colren"]');
  await page.fill('form[data-form="col"] input[name="n"]', 'Ospiti a cena'); await page.click('form[data-form="col"] button[type="submit"]');
  ok((await st()).cols[0].n === 'Ospiti a cena' && /Ospiti a cena/.test(await page.textContent('.colhd')), 'raccolta rinominata');
  await page.click('.colhd [data-act="coldel"]');
  ok((await st()).cols.length === 2, 'il primo tocco su Elimina chiede conferma');
  await page.click('.colhd [data-act="coldel"]');
  s = await st();
  ok(s.cols.length === 1 && s.cols[0].n === 'Inverno' && (await grid()).length > 20, 'secondo tocco: raccolta eliminata, le ricette restano');

  // ---------- foto della ricetta (su questo dispositivo) ----------
  await open('pastaceci');
  await page.setInputFiles('#rcphoto', { name: 'piatto.png', mimeType: 'image/png', buffer: PNG });
  await page.waitForSelector('.sheet img.ph');
  ok(true, 'foto aggiunta alla ricetta');
  await close();
  ok(await page.isVisible('.rc[data-rid="pastaceci"] .art.ph img'), 'la foto compare nella griglia');
  ok(await page.isVisible('.colc .cv.ph img'), 'e fa da copertina della raccolta');
  await open('pastaceci'); await page.click('.sheet [data-act="rcphotodel"]');
  ok(!(await page.isVisible('.sheet img.ph')), '"Togli foto" la toglie');
  await close();

  // ---------- frigo ----------
  // la cena di oggi o di domani diventa pasta e ceci, per vedere la spesa
  await setSt(() => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); s.week.dinners.forEach(d => { d.mode = 'cook' }); s.week.dinners[0].rid = 'pastaceci'; localStorage.setItem('cosasicena.v1', JSON.stringify(s)) });
  await tabTo('spesa');
  await page.click('[data-act="trip"][data-v="1"]');
  const tot0 = await page.textContent('.ticket .big-time');
  await page.click('[data-act="shopsec"][data-v="frigo"]');
  ok(/il menù sceglie prima/.test(await page.textContent('#main')), 'frigo vuoto: spiega a cosa serve');
  await page.fill('form[data-form="fridge"] input[name="n"]', 'Ceci cotti'); await page.fill('form[data-form="fridge"] input[name="q"]', '2 barattoli');
  await page.click('form[data-form="fridge"] button[type="submit"]');
  await page.fill('form[data-form="fridge"] input[name="n"]', 'spinaci'); await page.fill('form[data-form="fridge"] input[name="e"]', tomorrow);
  await page.click('form[data-form="fridge"] button[type="submit"]');
  s = await st();
  ok(s.fridge.length === 2 && s.fridge[0].n === 'ceci cotti' && s.fridge[1].exp === tomorrow, 'due cose nel frigo, con quantità e scadenza');
  const ftxt = await page.textContent('#main');
  ok(/scade domani/.test(ftxt) && ftxt.indexOf('Spinaci') < ftxt.indexOf('Ceci cotti'), 'in cima ciò che scade prima, con "scade domani"');
  // gli spinaci scadono domani: davanti la ricetta che usa entrambe le cose, poi quelle con gli spinaci
  const sugg = await page.$$eval('#main li:has(.rowbtn[data-act="recipe"])', a => a.map(x => x.textContent));
  ok(/Curry di ceci e spinaci/.test(sugg[0] || '') && sugg.length === 5 && sugg.every(x => /spinaci/.test(x)), '"Cosa cucinare con quello che c\'è" propone prima ceci e spinaci insieme, poi gli spinaci che scadono');
  await page.fill('form[data-form="fridge"] input[name="n"]', 'spinaci'); await page.fill('form[data-form="fridge"] input[name="q"]', '300 g');
  await page.click('form[data-form="fridge"] button[type="submit"]');
  s = await st();
  ok(s.fridge.length === 2 && s.fridge.find(f => f.n === 'spinaci').q === '300 g', 'aggiungere di nuovo la stessa cosa la aggiorna, senza doppioni');
  await page.click('[data-act="shopsec"][data-v="lista"]');
  const shop = await page.textContent('#main');
  const tot1 = await page.textContent('.ticket .big-time');
  ok(/Già nel frigo/.test(shop) && /in frigo/.test(shop), 'nella lista i ceci sono "già nel frigo"');
  ok(tot1 !== tot0, 'e non contano nel totale (' + tot0.trim() + ' → ' + tot1.trim() + ')');
  await tabTo('oggi');
  ok(/da usare presto/.test(await page.textContent('#main')) && /Spinaci · scade domani/.test(await page.textContent('#main')), 'Oggi ricorda cosa scade presto');
  await page.click('[data-act="gofridge"]');
  ok(await page.isVisible('form[data-form="fridge"]'), 'il pulsante porta al frigo');
  await open('pastaceci');
  ok(/in frigo/.test(await page.textContent('.sheet')), 'nella ricetta gli ingredienti che hai sono segnati "in frigo"');
  await close();
  await tabTo('spesa'); await page.click('[data-act="shopsec"][data-v="frigo"]');
  await page.click('[data-act="frdel"] >> nth=0');
  ok((await st()).fridge.length === 1, '"Finito" toglie dal frigo');
  // il menù preferisce ciò che c'è nel frigo: le ricette che usano almeno 3 di questi 6 ingredienti escono molto più che a frigo vuoto
  const using = ['pastaceci', 'pastafagioli', 'zuppalenticchie', 'minestrone', 'pastalenticchie', 'pastapatateprovola', 'lenticchiesalsiccia', 'zuppacavolonero'];
  const count = async names => {
    await page.evaluate(names => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); s.fridge = names.map((n, i) => ({ id: 'f' + i, n, q: '', exp: '' })); localStorage.setItem('cosasicena.v1', JSON.stringify(s)) }, names); await page.reload();
    let n = 0; for (let k = 0; k < 20; k++) { await tabTo('settimana'); await page.click('[data-act="gen"]'); n += (await st()).week.dinners.filter(d => using.includes(d.rid)).length } return n };
  const full = await count(['ceci cotti', 'pasta corta', 'passata di pomodoro', 'cipolla', 'carota', 'sedano']), empty = await count([]);
  ok(full >= 20 && full >= empty * 1.5, 'con il frigo pieno il menù usa di più quello che c\'è: ' + full + ' cene in 20 settimane, a frigo vuoto ' + empty);

  // ---------- import da testo: fonte e stato ----------
  await tabTo('ricette'); await page.click('[data-act="newrecipe"]');
  await page.click('[data-act="imptab"][data-v="testo"]');
  await page.fill('#imp', 'Vellutata di zucca\nIngredienti per 2 persone:\n400 g zucca\n1 patata\n1 cipolla\nPreparazione:\nTaglia la zucca e la patata.\nCuoci in pentola con acqua per 20 minuti.\nFrulla e servi.\nhttps://www.instagram.com/p/ABC123/');
  await page.click('[data-act="importfree"]');
  await page.click('form[data-form="recipe"] button[type="submit"]');
  s = await st();
  const nr = s.custom[s.custom.length - 1];
  ok(nr && /zucca/i.test(nr.name), 'ricetta importata dal testo: ' + (nr && nr.name));
  ok(s.rmeta[nr.id] && s.rmeta[nr.id].st === 'prova' && s.rmeta[nr.id].fo === 'https://www.instagram.com/p/ABC123/', 'una ricetta importata parte come "Da provare", con il link come fonte');

  // ---------- compatibilità ----------
  await page.click('.tabs [data-v="tu"]'); await page.click('[data-act="tusec"][data-v="livello"]'); await page.click('[data-act="bkcopy"]');
  const bk = JSON.parse(await page.inputValue('#bk'));
  ok(Array.isArray(bk.state.cols) && Array.isArray(bk.state.fridge), 'il backup contiene raccolte e frigo');

  if (process.env.SHOTS) {
    const sh = process.env.SHOTS;
    await page.evaluate(() => { const t = document.querySelector('#toast'); new MutationObserver(() => { t.innerHTML = '' }).observe(t, { childList: true }); t.innerHTML = '' });
    await setSt(() => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); const d = new Date(Date.now() + 864e5), t = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      s.fridge = [{ id: 'a', n: 'spinaci', q: '300 g', exp: t }, { id: 'b', n: 'ceci cotti', q: '2 barattoli', exp: '' }, { id: 'c', n: 'uova', q: '4', exp: '' }];
      s.cols = [{ id: 'k1', n: 'Cene veloci', rids: ['pastaceci', 'risottozucca'] }, { id: 'k2', n: 'Per ospiti', rids: ['risottozucca'] }]; localStorage.setItem('cosasicena.v1', JSON.stringify(s)) });
    await page.evaluate(() => { const t = document.querySelector('#toast'); new MutationObserver(() => { t.innerHTML = '' }).observe(t, { childList: true }) });
    await tabTo('spesa'); await page.click('[data-act="shopsec"][data-v="frigo"]'); await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: sh + '/frigo.png' });
    await tabTo('ricette'); await page.evaluate(() => window.scrollTo(0, 0)); await page.screenshot({ path: sh + '/raccolte.png' });
    await tabTo('oggi'); await page.$eval('.soon', e => e.scrollIntoView({ block: 'center' })); await page.screenshot({ path: sh + '/oggi.png' });
  }
  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
