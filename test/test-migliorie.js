// Le 8 migliorie: chi cucina e promemoria, spesa in tempo reale, avanzi, stagione, link, foto grandi, modalità cucina, anno in cucina.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const PNG = Buffer.from(fs.readFileSync(path.join(__dirname, 'test-unica.js'), 'utf8').match(/Buffer\.from\('([^']+)', 'base64'\)/)[1], 'base64');
const NOW = new Date('2026-12-14T10:00:00'); // lunedì
(async () => {
  await new Promise(r => srv.listen(8773, r));
  const base = 'http://localhost:8773' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function device(fake = true) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'], acceptDownloads: true }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    if (fake) { await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE) }
    else await ctx.route('**/config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.CSC_CONFIG={url:"",key:""}' }));
    await ctx.addInitScript(() => {
      navigator.share = o => { window.__shared = o.url; return Promise.resolve() };
      window.__said = []; if (window.speechSynthesis) { speechSynthesis.speak = u => window.__said.push(u.text); speechSynthesis.cancel = () => {} }
    });
    const p = await ctx.newPage(); await p.clock.setFixedTime(NOW);
    p.on('pageerror', e => errs.push(e.message)); if (fake) F.pages.push(p); return p;
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const tab = (p, v) => p.click('.tabs [data-v="' + v + '"]');
  const signup = async (p, email) => {
    await p.click('[data-auth="tosignup"]');
    await p.fill('.auth input[name="email"]', email); await p.fill('.auth input[name="password"]', 'segreta1');
    await p.click('.auth button[type="submit"]'); await p.waitForSelector('[data-auth="create"]');
  };
  const inside = p => p.waitForFunction(() => document.querySelector('#auth').innerHTML === '');

  const A = await device(); await A.goto(base); await signup(A, 'agnese@casa.it'); await A.click('[data-auth="create"]'); await inside(A); await wait(400);
  const h = Object.values(F.db.households)[0], ua = F.db.users['agnese@casa.it'].id;
  await tab(A, 'tu'); await A.click('[data-act="tusec"][data-v="livello"]'); await A.fill('form[data-form="accname"] input', 'Agnese'); await A.click('form[data-form="accname"] button');
  const B = await device(); await B.goto(base); await signup(B, 'bea@casa.it');
  await B.fill('form[data-auth="join"] input', h.invite_code); await B.click('form[data-auth="join"] button'); await inside(B); await wait(500);
  const ub = F.db.users['bea@casa.it'].id;
  await tab(B, 'tu'); await B.click('[data-act="tusec"][data-v="livello"]'); await B.fill('form[data-form="accname"] input', 'Bea'); await B.click('form[data-form="accname"] button'); await wait(1300);

  // 1) chi cucina stasera + promemoria
  await tab(A, 'oggi');
  ok(await A.isVisible('.hero [data-act="who"][data-v="both"]'), 'nella cena di stasera si sceglie chi cucina (Io, Bea, Insieme)');
  await A.click('.hero [data-act="who"][data-v="' + ub + '"]'); await wait(1300);
  ok(h.state.week.dinners[1].who === ub, 'la scelta è salvata nei dati di casa');
  await tab(B, 'settimana'); await tab(B, 'oggi');
  ok(/Cucini tu/.test(await B.textContent('.remind')), 'sul telefono di Bea il promemoria dice "Cucini tu"');
  ok(/Cucina Bea/.test(await A.textContent('.remind')), 'su quello di Agnese "Cucina Bea"');
  ok(/Si comincia alle/.test(await B.textContent('.remind')), 'il promemoria dice a che ora cominciare');
  if (process.env.SHOTS) { await B.evaluate(() => document.querySelector('.remind').scrollIntoView()); await B.screenshot({ path: process.env.SHOTS + '/promemoria.png' }) }
  const [dl] = await Promise.all([B.waitForEvent('download'), B.click('.remind [data-act="ics"]')]);
  const ics = fs.readFileSync(await dl.path(), 'utf8');
  ok(/BEGIN:VEVENT/.test(ics) && /BEGIN:VALARM/.test(ics) && /SUMMARY:Cena: /.test(ics), 'il calendario riceve le cene con un avviso (' + (ics.match(/BEGIN:VEVENT/g) || []).length + ' cene)');
  ok(!/DTSTART:20261214T/.test(fs.readFileSync(await (await Promise.all([A.waitForEvent('download'), A.click('.remind [data-act="ics"]')]))[0].path(), 'utf8')), 'nel calendario di Agnese non c\'è la cena che cucina Bea');

  // 2) avanzi
  await tab(A, 'spesa'); const tot0 = await A.textContent('.ticket .big-time');
  await tab(A, 'oggi'); await A.check('.hero [data-chg="dbl"][data-i="1"]'); await wait(1200);
  ok(h.state.week.lunchPlan[1].mode === 'left', 'cucina doppio: il pranzo di domani diventa "Avanzi"');
  await tab(A, 'spesa'); const tot1 = await A.textContent('.ticket .big-time');
  const n = s => parseFloat(s.replace(/[^\d,]/g, '').replace(',', '.'));
  ok(n(tot1) > n(tot0), 'e la spesa tiene conto della dose doppia (' + tot0 + ' → ' + tot1 + ')');
  await tab(A, 'settimana'); ok(/Avanzi di/.test(await A.textContent('#main')), 'in Settimana il pranzo di martedì mostra gli avanzi della sera prima');
  ok(await A.isVisible('.pill.mint >> text=doppio'), 'e la cena di lunedì è segnata "doppio"');

  // 3) spesa in tempo reale
  await tab(A, 'spesa'); await tab(B, 'spesa');
  const keys = await A.$$eval('[data-chg="chk"]', els => els.map(e => e.dataset.k));
  await B.check('[data-chg="chk"][data-k="' + keys[0] + '"]'); await wait(700);
  ok(h.state.week.checked[keys[0]] === ub, 'la spunta di Bea si salva quasi subito');
  ok((await st(A)).week.checked[keys[0]], 'e arriva sul telefono di Agnese senza ricaricare');
  await tab(A, 'oggi'); await tab(A, 'spesa');
  ok(/Bea/.test(await A.textContent('.pill.who')), 'Agnese vede chi l\'ha presa');
  const asideOf = p => p.evaluate(() => localStorage.getItem('cosasicena.messa-da-parte'));
  const asA = await asideOf(A), asB = await asideOf(B);
  F.st.mute = true;
  await A.check('[data-chg="chk"][data-k="' + keys[1] + '"]'); await B.check('[data-chg="chk"][data-k="' + keys[2] + '"]'); await wait(1500);
  F.st.mute = false; await wait(300);
  ok(h.state.week.checked[keys[1]] && h.state.week.checked[keys[2]], 'spuntando insieme nello stesso momento non si perde nessuna spunta');
  ok(await asideOf(A) === asA && await asideOf(B) === asB, 'e non serve mettere da parte niente');

  // 4) stagione
  await tab(A, 'settimana');
  ok(/Di stagione a dicembre/.test(await A.textContent('.season')) && /zucca/.test(await A.textContent('.season')), 'in Settimana: cosa è di stagione a dicembre');
  await tab(A, 'ricette');
  ok(await A.isVisible('.rc[data-rid="risottozucca"] .pill.mint'), 'il risotto alla zucca ha "Di stagione"');
  ok(!(await A.isVisible('.rc[data-rid="piadine"] .pill.mint')), 'le piadine con i pomodori no');

  // 5) foto grandi
  const rid = h.state.week.dinners[1].rid;
  await tab(A, 'ricette'); await A.click('.rc[data-rid="' + rid + '"]'); await A.waitForSelector('.sheet');
  await A.setInputFiles('#rcphoto', { name: 'p.png', mimeType: 'image/png', buffer: PNG }); await A.waitForSelector('.sheet img.ph');
  await A.click('.sheet [data-act="colnew"]'); await A.fill('form[data-form="col"] input', 'Inverno'); await A.click('form[data-form="col"] button[type="submit"]');
  await A.click('.sheet [data-act="closeov"]');
  await tab(A, 'oggi'); ok(await A.isVisible('.hero img.heroph'), 'la foto del piatto di stasera è grande in Oggi');
  await tab(A, 'ricette'); await A.click('.colc >> text=Inverno');
  ok(await A.isVisible('.pgrid img'), 'nella raccolta le ricette con foto sono in grande');

  // 6) link
  await A.click('.pgrid button'); await A.click('.sheet [data-act="rshare"]');
  ok(/#ricetta=/.test(await A.evaluate(() => window.__shared)), 'una ricetta di base si condivide con un link corto');
  await A.click('.sheet [data-act="closeov"]'); await A.click('[data-act="colsel"][data-v=""]');
  await A.click('[data-act="newrecipe"]');
  await A.click('[data-act="imptab"][data-v="testo"]');
  await A.fill('#imp', 'Crema di ceci al rosmarino\nIngredienti:\n2 barattoli ceci\n1 rametto rosmarino\nPreparazione:\nScalda i ceci con il rosmarino.\nFrulla tutto con un filo d\'olio.');
  await A.click('[data-act="importfree"]'); await A.click('form[data-form="recipe"] button[type="submit"]'); await wait(300);
  const cid = (await st(A)).custom[0].id;
  await A.click('.rc[data-rid="' + cid + '"]'); await A.click('.sheet [data-act="rshare"]');
  const url = await A.evaluate(() => window.__shared); await A.click('.sheet [data-act="closeov"]');
  ok(/#r1=/.test(url), 'una ricetta tua si condivide con tutto dentro il link');
  const C = await device(false); await C.goto(url.replace(/^https?:\/\/[^/]+/, 'http://localhost:8773'));
  await C.waitForSelector('.sheet [data-act="savshared"]');
  ok(/Crema di ceci al rosmarino/.test(await C.textContent('.sheet')), 'chi apre il link vede la ricetta, anche senza account');
  await C.click('.sheet [data-act="savshared"]'); await wait(200);
  const cs = await st(C);
  ok(cs.custom.length === 1 && cs.custom[0].steps.length === 2 && cs.rmeta[cs.custom[0].id].st === 'prova', 'e la salva tra le sue, come "Da provare"');

  // 7) modalità cucina
  await tab(A, 'oggi'); await A.click('.hero [data-act="cook"]'); await A.waitForSelector('.cm');
  await A.click('.cm [data-act="cmbig"]'); ok(await A.isVisible('.cm.big'), 'testo grande');
  await A.click('.cm [data-act="cmtap"]'); ok(/Passo 2/.test(await A.textContent('.cm .lab')), 'toccando il testo si passa al passo dopo');
  await A.click('.cm [data-act="cmvoice"]'); await wait(100);
  ok((await A.evaluate(() => window.__said)).some(t => /^Passo 2\./.test(t)), 'con "Leggi ad alta voce" il passo viene letto');
  await A.click('.cm [data-act="cmtap"]'); await wait(100);
  ok((await A.evaluate(() => window.__said)).some(t => /^Passo 3\./.test(t)), 'e anche i passi successivi');
  await A.click('.cm [data-act="cmexit"]'); if (await A.isVisible('.cm')) await A.click('.cm [data-act="cmexit"]');
  await A.reload(); await A.clock.setFixedTime(NOW); await tab(A, 'oggi'); await A.click('.hero [data-act="cook"]');
  ok(await A.isVisible('.cm.big'), 'il testo grande resta la volta dopo');
  await A.click('.cm [data-act="cmexit"]'); if (await A.isVisible('.cm')) await A.click('.cm [data-act="cmexit"]');

  // 8) segna cucinata: avanzi in frigo, poi l'anno in cucina
  await tab(A, 'oggi'); await A.click('.hero [data-act="markdone"]'); await A.waitForSelector('.sheet'); await A.click('.sheet [data-act="rstar"][data-v="5"]'); await A.click('.sheet [data-act="rsave"]'); await wait(1300);
  ok(h.state.fridge.some(f => /^avanzi: /.test(f.n)), 'cucinata doppia: gli avanzi finiscono nel frigo, con la scadenza');
  ok(h.state.cooked['2026-12-14'].w === ub, 'si ricorda chi ha cucinato');
  await tab(A, 'tu'); await A.click('[data-act="tusec"][data-v="livello"]'); await A.click('[data-act="anno"]'); await A.waitForSelector('.ygrid');
  const yt = await A.textContent('.sheet');
  ok(/Il vostro 2026 in cucina/.test(yt) && /1\s*cena cucinata/.test(yt), 'l\'anno in cucina conta le cene');
  ok(/Bea/.test(yt) && /dicembre/.test(yt), 'e dice chi era ai fornelli e il mese più cucinato');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  if (process.env.SHOTS) {
    const S = process.env.SHOTS;
    await A.screenshot({ path: S + '/anno.png' }); await A.click('.sheet [data-act="closeov"]');
        await tab(B, 'spesa'); await B.screenshot({ path: S + '/spesa.png' });
    await tab(B, 'settimana'); await B.evaluate(() => document.querySelector('.season').scrollIntoView()); await B.screenshot({ path: S + '/stagione.png' });
    await tab(A, 'ricette'); await A.screenshot({ path: S + '/raccolta.png', fullPage: true });
    await tab(A, 'oggi'); await A.click('.hero [data-act="cook"]'); await A.screenshot({ path: S + '/cucina.png' });
  }
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
