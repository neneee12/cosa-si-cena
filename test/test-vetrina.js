// Rifinitura da App Store: benvenuto, tema chiaro, statistiche del mese, festa per "cucinato", stati vuoti,
// copertine, cancellazione dell'account, password dimenticata, sicurezza (testi "cattivi", CSP) e pagine pubbliche.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.svg':'image/svg+xml', '.jpg':'image/jpeg' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const X = '"><img class=pwn src=x>\'<b class=pwn>';
(async () => {
  await new Promise(r => srv.listen(8779, r));
  const base = 'http://localhost:8779/index.html';
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const errs = [], csp = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function device(o) {
    o = o || {};
    const ctx = await browser.newContext({ ...devices['iPhone 13'], colorScheme: o.scheme || 'dark' });
    if (o.welcomed) await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    if (o.fake) { await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE) }
    else await ctx.route('**/config.js', r => r.fulfill({ body: 'window.CSC_CONFIG={url:"",key:""}', contentType: 'text/javascript' }));
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => { if (/Content Security Policy|Refused to/i.test(m.text())) csp.push(m.text().slice(0, 140)) });
    if (o.fake) F.pages.push(p);
    if (o.time) await p.clock.install({ time: new Date(o.time) });
    return p;
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const tab = (p, v) => p.click('.tabs [data-v="' + v + '"]');

  // 1) Prima apertura: tre schermate, i gusti scelti entrano nel menù
  let p = await device({ time: '2026-12-15T18:30:00' }); await p.goto(base);
  await p.waitForSelector('#welcome .wel');
  ok(/Cosa si cena/.test(await p.textContent('#welcome h1')), 'prima apertura: compare il benvenuto');
  await p.click('[data-act="wnext"]');
  ok(/Cosa vi piace/.test(await p.textContent('#welcome h1')), 'secondo passo: i gusti');
  const chips = await p.$$eval('#welcome [data-act="wchip"]', a => a.map(x => x.dataset.n));
  ok(chips.length >= 8, 'ci sono almeno 8 ingredienti da scegliere: ' + chips.length);
  await p.click(`#welcome [data-act="wchip"][data-n="${chips[0]}"]`);
  await p.click(`#welcome [data-act="wchip"][data-n="${chips[1]}"]`); await p.click(`#welcome [data-act="wchip"][data-n="${chips[1]}"]`);
  await p.click('#welcome [data-act="wmeat"][data-v="0"]');
  await p.click('[data-act="wnext"]');
  ok(/Insieme/.test(await p.textContent('#welcome h1')), 'terzo passo: insieme');
  await p.click('[data-act="wend"]'); await wait(200);
  ok(!(await p.$('#welcome .wel')), 'il benvenuto si chiude');
  let s = await st(p);
  ok(s.week.prefs.yes.includes(chips[0]) && s.week.prefs.no.includes(chips[1]) && s.week.prefs.meat === 0, 'gusti salvati: piace ' + chips[0] + ', evita ' + chips[1] + ', niente carne o pesce');
  ok(s.week.dinners.every(d => { const r = d.rid; return !r || !/salmone|tonno|pollo|manzo|merluzzo|salsiccia/.test(r) }), 'il menù è stato rifatto con i gusti scelti');
  await p.reload(); await wait(300);
  ok(!(await p.$('#welcome .wel')), 'alla seconda apertura il benvenuto non torna');

  // 2) Chi aveva già dati non vede il benvenuto
  let q = await device(); await q.addInitScript(() => { if (!localStorage.getItem('cosasicena.v1')) localStorage.setItem('cosasicena.v1', JSON.stringify({ v: 1, prefs: { no: [], yes: [], meat: 1 } })) });
  await q.goto(base); await wait(300);
  ok(!(await q.$('#welcome .wel')), 'chi ha già dati non vede il benvenuto');

  // 3) Con il database: "Crea un account" porta alla registrazione
  let a = await device({ fake: true }); await a.goto(base); await a.waitForSelector('#welcome .wel');
  await a.click('[data-act="wskip"]');
  ok(await a.isVisible('[data-act="wend"][data-v="signup"]'), 'con il database il benvenuto offre account o prova senza');
  await a.click('[data-act="wend"][data-v="signup"]'); await wait(200);
  ok(await a.isVisible('.auth form[data-auth="signup"]'), '“Crea un account” apre la registrazione');
  ok(await a.getAttribute('.auth input[name="password"]', 'minlength') === '8', 'la nuova password vuole almeno 8 caratteri');
  ok(await a.isVisible('.auth a[href="privacy.html"]'), 'la registrazione porta alla privacy');

  // 4) Password dimenticata
  await a.click('[data-auth="tologin"]'); await a.click('[data-auth="toreset"]');
  ok(await a.isVisible('form[data-auth="reset"]'), 'c\'è “Password dimenticata”');

  // 5) Tema: automatico segue il telefono, si può forzare
  let lt = await device({ welcomed: true, scheme: 'light' }); await lt.goto(base); await lt.click('[data-auth="local"]').catch(() => {});
  const bg = x => x.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(await lt.evaluate(() => document.documentElement.dataset.theme) === 'light' && await bg(lt) === 'rgb(246, 244, 250)', 'iPhone in modalità chiara: app chiara');
  ok(await p.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'iPhone in modalità scura: app scura');
  await tab(lt, 'tu'); await lt.click('[data-act="tusec"][data-v="livello"]'); await lt.click('[data-act="tema"][data-v="dark"]');
  ok(await lt.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'in Tu si può scegliere “Scuro” anche col telefono chiaro');
  await lt.reload(); ok(await lt.evaluate(() => document.documentElement.dataset.theme) === 'dark', 'e la scelta resta');

  // 6) Festa e statistiche del mese
  await tab(p, 'oggi'); const hasMark = await p.$('[data-act="markdone"]');
  ok(!!hasMark, 'martedì sera: c\'è “Segna come cucinata”');
  await p.click('[data-act="markdone"]'); await wait(80);
  ok(await p.$$eval('.party i', a => a.length) > 20, 'segnare “cucinata” fa partire la festa');
  await wait(1600); ok(!(await p.$('.party')), 'e poi sparisce');
  await p.evaluate(() => { const c = document.querySelector('.sheet [data-act="closeov"]'); if (c) c.click() });
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); s.cooked['2026-12-01'] = { r: 'pastaceci', e: 'n' }; s.cooked['2026-12-02'] = { r: 'pastaceci', e: 'n' }; s.cooked['2026-11-10'] = { r: 'pastaceci', e: 'n' }; s.log.push({ id: 'd1', date: '2026-12-05', kind: 'delivery', label: 'Sushi', total: 32, buoni: 0, own: 32 }); localStorage.setItem('cosasicena.v1', JSON.stringify(s)) });
  await p.reload(); await wait(300);
  const mc = await p.textContent('main .month');
  ok(/3\s*cene cucinate/.test(mc) && /\+2 rispetto a novembre/.test(mc), 'Oggi mostra il mese: 3 cene, +2 rispetto a novembre');
  ok(/consegne evitate/.test(mc), 'e quanto si è risparmiato col delivery');
  await p.click('main .month [data-act="tab"]'); await wait(200);
  const full = await p.textContent('main .month');
  ok(/ai fornelli/.test(full) && /Pasta e ceci/.test(full) && /32,00/.test(full), 'in Livello: ore ai fornelli, piatto più cucinato e media dei vostri delivery');

  // 7) Stati vuoti
  await tab(p, 'spesa'); await p.click('[data-act="shopsec"][data-v="frigo"]').catch(() => {});
  if (!(await p.$('.nada'))) { await p.evaluate(() => { location.hash = 'frigo' }); }
  await tab(p, 'ricette'); await p.fill('#rq', 'zzzz'); await wait(250);
  ok(/Nessuna ricetta trovata/.test(await p.textContent('#rl .nada')), 'ricerca vuota: disegno, frase e “Nuova ricetta”');
  await p.fill('#rq', ''); await wait(200);

  // 8) Copertine: foto grande o disegno di ripiego, sempre col nome
  await p.click('.rc[data-rid="pastaceci"]'); await p.waitForSelector('.sheet .cover');
  ok(await p.isVisible('.sheet .cover .cvart') && /Pasta e ceci/.test(await p.textContent('.sheet .cover h2')), 'ricetta senza foto: copertina disegnata col nome');
  ok(await p.isVisible('.sheet .cover [data-act="closeov"]'), 'il Chiudi sta sulla copertina');
  await p.click('.sheet [data-act="closeov"]');

  // 9) Cancellare l'account (database finto): foto, dati online, dati sul telefono
  let A = await device({ fake: true, welcomed: true }); await A.goto(base);
  await A.click('[data-auth="tosignup"]'); await A.fill('.auth input[name="email"]', 'prova@casa.it'); await A.fill('.auth input[name="password"]', 'segreta12');
  await A.click('.auth button[type="submit"]'); await A.waitForSelector('[data-auth="create"]'); await A.click('[data-auth="create"]');
  await A.waitForFunction(() => document.querySelector('#auth').innerHTML === ''); await wait(400);
  const uid = F.db.users['prova@casa.it'].id, hid = Object.values(F.db.households).find(h => F.db.members.some(m => m.household_id === h.id && m.user_id === uid)).id;
  F.files[hid + '/' + uid + '/r_x.jpg'] = 'data:image/jpeg;base64,AAAA';
  await tab(A, 'tu'); await A.click('[data-act="tusec"][data-v="livello"]'); await A.click('[data-act="acc-del"]');
  ok(/per sempre/.test(await A.textContent('.warnbox')), 'prima di cancellare chiede conferma e spiega cosa sparisce');
  await A.click('[data-act="acc-del-ok"]'); await wait(1200);
  ok(!F.db.users['prova@casa.it'] && !F.db.households[hid] && !Object.keys(F.files).some(k => k.startsWith(hid + '/' + uid)), 'account, spazio di casa e foto cancellati');
  ok(await A.evaluate(() => !localStorage.getItem('cosasicena.v1') || JSON.parse(localStorage.getItem('cosasicena.v1')).custom.length === 0), 'anche i dati sul telefono ripartono da zero');

  // 10) Sicurezza: testi "cattivi" nei dati non diventano codice
  let x = await device({ welcomed: true }); await x.goto(base); await x.click('[data-auth="local"]').catch(() => {});
  await x.evaluate(X => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')), rid = 'c_evil';
    s.custom = [{ id: rid, name: 'Evil' + X, t: X, base: X, tags: [X], s: false, custom: true, ings: [{ n: 'x' + X, q: X, u: X, a: X, p: X }], steps: [{ x: X, m: X }] }];
    s.week.dinners[2] = { mode: 'cook', rid, energy: X }; s.cols = [{ id: 'k', n: 'C' + X, rids: [rid] }];
    s.rmeta[rid] = { st: X, tg: [X], at: [X], pz: X, cu: X, fo: X, note: X }; s.budget.own = X; s.dinnerTime = X;
    s.memories['2026-12-01|d'] = { r: rid, star: X, note: X }; localStorage.setItem('cosasicena.v1', JSON.stringify(s)) }, X);
  await x.reload(); await wait(300); let pw = 0;
  for (const t of ['oggi', 'settimana', 'spesa', 'ricette', 'tu']) { await tab(x, t); await wait(100); pw += await x.$$eval('.pwn', a => a.length); }
  await x.click('[data-act="tusec"][data-v="livello"]'); pw += await x.$$eval('.pwn', a => a.length);
  await tab(x, 'ricette'); await x.click('[data-act="colsel"][data-v="k"]').catch(() => {}); pw += await x.$$eval('.pwn', a => a.length);
  await x.click('.rc[data-rid="c_evil"]').catch(() => {}); await wait(200); pw += await x.$$eval('.pwn', a => a.length);
  ok(pw === 0, 'nessun testo “cattivo” diventa HTML (' + pw + ' trovati)');

  // 10b) Password dimenticata con codice: niente link da aprire, il codice si scrive nell'app
  let R = await device({ fake: true, welcomed: true }); await R.goto(base);
  await R.click('[data-auth="tosignup"]'); await R.fill('.auth input[name="email"]', 'reset@casa.it'); await R.fill('.auth input[name="password"]', 'vecchia123');
  await R.click('.auth button[type="submit"]'); await R.waitForSelector('[data-auth="create"]'); await R.click('[data-auth="logout"]'); await R.waitForSelector('[data-auth="toreset"]');
  await R.click('[data-auth="toreset"]'); await R.fill('form[data-auth="reset"] input[name="email"]', 'reset@casa.it'); await R.click('form[data-auth="reset"] button');
  await R.waitForSelector('form[data-auth="code"]');
  ok(/reset@casa\.it/.test(await R.textContent('.auth')) && await R.getAttribute('form[data-auth="code"] input[name="code"]', 'autocomplete') === 'one-time-code', 'dopo l\'email chiede il codice (l\'iPhone lo propone dalla posta)');
  await R.fill('form[data-auth="code"] input[name="code"]', '000000'); await R.fill('form[data-auth="code"] input[name="password"]', 'nuovissima9'); await R.click('form[data-auth="code"] button');
  await R.waitForFunction(() => /sbagliato o scaduto/.test(document.querySelector('#authmsg').textContent));
  ok(true, 'codice sbagliato: lo dice chiaramente');
  await R.click('[data-auth="resend"]'); await R.waitForFunction(() => /ultima mail/.test(document.querySelector('#authmsg').textContent));
  await R.fill('form[data-auth="code"] input[name="code"]', '482 913'); await R.click('form[data-auth="code"] button');
  await R.waitForSelector('[data-auth="create"]');
  ok(F.db.users['reset@casa.it'].password === 'nuovissima9', 'codice giusto: password cambiata e si entra');
  // Link della mail (quello che Supabase manda davvero): il sito deve chiedere la nuova password, non aprire l'app
  await R.goto(base + '?da=mail#access_token=x&type=recovery'); await R.waitForSelector('form[data-auth="newpass"]');
  await wait(600);
  ok(await R.isVisible('form[data-auth="newpass"]'), 'dal link della mail resta la pagina “Nuova password” (prima spariva subito)');
  await R.fill('form[data-auth="newpass"] input[name="password"]', 'dallink99'); await R.click('form[data-auth="newpass"] button');
  await R.waitForFunction(() => !document.querySelector('form[data-auth="newpass"]'));
  ok(F.db.users['reset@casa.it'].password === 'dallink99', 'dal link: password cambiata');

  // 11) Pagine pubbliche
  for (const pg of ['presentazione.html', 'privacy.html']) {
    const w = await device(); const r = await w.goto('http://localhost:8779/' + pg);
    const bad = await w.$$eval('img', a => Promise.all(a.map(i => fetch(i.src).then(r => r.ok ? 0 : 1, () => 1))).then(x => x.reduce((m, n) => m + n, 0)));
    ok(r.status() === 200 && bad === 0, pg + ': si apre e le immagini ci sono');
  }
  const pv = await device(); await pv.goto('http://localhost:8779/privacy.html');
  ok(/Cancella account/.test(await pv.textContent('main')) && /Irlanda/.test(await pv.textContent('main')), 'la privacy spiega dove stanno i dati e come cancellarli');

  ok(!csp.length, 'nessun blocco della Content Security Policy' + (csp.length ? ': ' + csp[0] : ''));
  ok(!errs.length, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
