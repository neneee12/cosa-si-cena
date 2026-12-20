// Fase 3: accesso, spazio di casa condiviso, sincronizzazione, conflitti e lavoro senza rete.
// Usa un Supabase finto (in memoria, lato Node) con le stesse regole del vero: ognuna vede solo lo spazio di cui fa parte.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v3') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });

const F = require('./fake-supabase.js'); const { db, handle, FAKE, pages } = F;

(async () => {
  await new Promise(r => srv.listen(8768, r));
  const base = 'http://localhost:8768' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  async function device(fake) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    if (!fake) await ctx.route('**/config.js', r => r.fulfill({ body: 'window.CSC_CONFIG={url:"",key:""}', contentType: 'text/javascript' }));
    if (fake) { await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await handle(JSON.parse(s)))); await ctx.addInitScript(FAKE) }
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); if (fake) pages.push(p); return { ctx, p };
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const sync = p => p.textContent('#sync');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => { const o = JSON.parse(JSON.stringify(s)); delete o.updatedAt; ['custom','rmeta','cols','memories','photos'].forEach(k => delete o[k]); return F.stable(o) }; // parte di casa (ordine delle chiavi indifferente)
  const chip = async (p, n) => { await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="gusti"]'); await p.click('[data-act="chip"][data-n="' + n + '"]') };
  const hasNo = (s, n) => s.week.prefs.yes.indexOf(n) > -1;

  // 0) senza config.js compilato: nessuna pagina di accesso, si usa come prima
  { const { ctx, p } = await device(false); await p.goto(base);
    ok((await p.innerHTML('#auth')) === '' && /solo su questo dispositivo/.test(await sync(p)), 'senza database configurato l\'app resta locale, senza accesso');
    await ctx.close() }

  // 1) Agnese ha già dati sul telefono, si iscrive e crea lo spazio di casa
  const A = await device(true); await A.p.goto(base);
  ok(await A.p.isVisible('.auth form[data-auth="login"]'), 'all\'apertura compare la pagina di accesso');
  await A.p.click('[data-auth="local"]');
  await chip(A.p, 'zucca'); const aBefore = await st(A.p);
  ok(hasNo(aBefore, 'zucca'), 'con "usa senza account" l\'app funziona sul dispositivo');
  await A.p.reload(); ok((await A.p.innerHTML('#auth')) === '', 'dopo "usa senza account" la pagina di accesso non torna a ogni apertura');
  await A.p.click('.tabs [data-v="tu"]'); await A.p.click('[data-act="tusec"][data-v="livello"]');
  await A.p.click('[data-act="acc-login"]'); await A.p.click('[data-auth="tosignup"]');
  await A.p.fill('.auth input[name="email"]', 'a@casa.it'); await A.p.fill('.auth input[name="password"]', 'segreta1');
  await A.p.click('.auth button[type="submit"]');
  await A.p.waitForSelector('[data-auth="create"]');
  ok(true, 'dopo l\'iscrizione chiede di creare o raggiungere lo spazio di casa');
  await A.p.click('[data-auth="create"]'); await A.p.waitForFunction(() => document.querySelector('#auth').innerHTML === '');
  await wait(300);
  const h = Object.values(db.households)[0];
  ok(h && norm(h.state) === norm(aBefore), 'i dati che erano sul telefono sono finiti online, identici');
  ok(/online e condiviso/.test(await sync(A.p)), 'stato: salvato online e condiviso');
  await A.p.click('.tabs [data-v="tu"]'); await A.p.click('[data-act="tusec"][data-v="livello"]');
  ok((await A.p.textContent('.pill.code')) === h.invite_code && /a@casa\.it/.test(await A.p.textContent('#main')), 'in Tu si vedono email e codice da dare all\'altra persona');

  // 2) la compagna, con dati suoi sul telefono, entra con il codice
  const B = await device(true); await B.p.goto(base); await B.p.click('[data-auth="local"]');
  await chip(B.p, 'carota'); const bOwn = await st(B.p);
  await B.p.click('.tabs [data-v="tu"]'); await B.p.click('[data-act="tusec"][data-v="livello"]');
  await B.p.click('[data-act="acc-login"]'); await B.p.click('[data-auth="tosignup"]');
  await B.p.fill('.auth input[name="email"]', 'b@casa.it'); await B.p.fill('.auth input[name="password"]', 'segreta2');
  await B.p.click('.auth button[type="submit"]'); await B.p.waitForSelector('form[data-auth="join"]');
  await B.p.fill('form[data-auth="join"] input', 'ZZZZZZ'); await B.p.click('form[data-auth="join"] button');
  await B.p.waitForFunction(() => /Codice non trovato/.test(document.querySelector('#authmsg').textContent));
  ok(true, 'codice sbagliato: messaggio chiaro');
  await B.p.fill('form[data-auth="join"] input', h.invite_code.toLowerCase()); await B.p.click('form[data-auth="join"] button');
  await B.p.waitForFunction(() => document.querySelector('#auth').innerHTML === '');
  const bNow = await st(B.p);
  ok(norm(bNow) === norm(h.state) && hasNo(bNow, 'zucca') && !hasNo(bNow, 'carota'), 'entrata con il codice vede gli stessi dati di Agnese');
  const asideB = await B.p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.messa-da-parte')));
  ok(asideB && norm(asideB.state) === norm(bOwn), 'i dati che aveva prima sul suo telefono sono messi da parte, non persi');
  await B.p.click('.tabs [data-v="tu"]'); await B.p.click('[data-act="tusec"][data-v="livello"]');
  ok(await B.p.isVisible('[data-act="aside-restore"]'), 'la copia messa da parte si vede in Backup');

  // 3) una modifica di Agnese arriva da sola sul telefono della compagna
  await chip(A.p, 'cipolla'); await wait(1300);
  ok(hasNo(h.state, 'cipolla'), 'la modifica è salvata online dopo meno di un secondo');
  ok(hasNo(await st(B.p), 'cipolla'), 'e compare sull\'altro telefono senza ricaricare');

  // 4) modifiche contemporanee: cose diverse si uniscono, la stessa cosa cambiata in due modi non sparisce in silenzio
  await B.p.evaluate(() => localStorage.removeItem('cosasicena.messa-da-parte'));
  F.st.mute = true;
  await chip(A.p, 'patate'); await wait(1100);
  await chip(B.p, 'verza'); await wait(1500);
  F.st.mute = false; await wait(300);
  const bMix = await st(B.p), asideMix = await B.p.evaluate(() => localStorage.getItem('cosasicena.messa-da-parte'));
  ok(hasNo(bMix, 'patate') && hasNo(bMix, 'verza') && hasNo(h.state, 'patate') && hasNo(h.state, 'verza'), 'modifiche diverse fatte insieme: si tengono tutte e due');
  ok(!asideMix, 'e non serve mettere da parte niente');
  const meat = async (p, v) => { await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="gusti"]'); await p.click('[data-act="meat"][data-v="' + v + '"]') };
  F.st.mute = true;
  await meat(A.p, 2); await wait(1100);
  await meat(B.p, 0); await wait(1500);
  F.st.mute = false;
  const bAfter = await st(B.p), asideB2 = await B.p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.messa-da-parte')));
  ok(bAfter.week.prefs.meat === 2 && h.state.week.prefs.meat === 2, 'stessa cosa cambiata in due modi: si tiene la versione salvata per prima');
  ok(asideB2 && asideB2.state.week.prefs.meat === 0, 'conflitto: la modifica dell\'altra è messa da parte, recuperabile');
  await B.p.click('.tabs [data-v="tu"]'); await B.p.click('[data-act="tusec"][data-v="livello"]');
  await B.p.click('[data-act="aside-restore"]'); await wait(1300);
  ok((await st(B.p)).week.prefs.meat === 0 && h.state.week.prefs.meat === 0, '"Usa questa copia" rimette la modifica e la salva online');
  await wait(300); ok((await st(A.p)).week.prefs.meat === 0, 'e arriva anche ad Agnese');

  // 5) senza rete
  await A.ctx.setOffline(true); await wait(100);
  await chip(A.p, 'parmigiano'); await wait(1000);
  ok(/Senza rete/.test(await sync(A.p)) && !hasNo(h.state, 'parmigiano'), 'senza rete: salva sul telefono e lo dice');
  await A.ctx.setOffline(false); await wait(1200);
  ok(hasNo(h.state, 'parmigiano') && /online/.test(await sync(A.p)), 'quando torna la rete la modifica parte da sola');

  // 6) riapertura, uscita e rientro
  await A.p.reload(); await wait(500);
  ok((await A.p.innerHTML('#auth')) === '' && hasNo(await st(A.p), 'parmigiano'), 'riaprendo l\'app resta dentro, con i dati');
  await A.p.click('.tabs [data-v="tu"]'); await A.p.click('[data-act="tusec"][data-v="livello"]');
  await A.p.click('[data-act="acc-logout"]'); await A.p.waitForSelector('.auth form[data-auth="login"]');
  ok(/solo su questo dispositivo/.test(await sync(A.p)), 'dopo "Esci" torna la pagina di accesso');
  await A.p.fill('.auth input[name="email"]', 'a@casa.it'); await A.p.fill('.auth input[name="password"]', 'sbagliata');
  await A.p.click('.auth button[type="submit"]');
  await A.p.waitForFunction(() => /sbagliate/.test(document.querySelector('#authmsg').textContent));
  ok(true, 'password sbagliata: messaggio chiaro');
  await A.p.fill('.auth input[name="password"]', 'segreta1'); await A.p.click('.auth button[type="submit"]');
  await A.p.waitForFunction(() => document.querySelector('#auth').innerHTML === ''); await wait(300);
  ok(norm(await st(A.p)) === norm(h.state), 'rientrata: stessi dati dello spazio di casa');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  if (process.env.SHOTS) { await A.p.click('.tabs [data-v="tu"]'); await A.p.click('[data-act="tusec"][data-v="livello"]');
    await A.p.screenshot({ path: process.env.SHOTS + '/account.png' });
    await A.p.click('[data-act="acc-logout"]'); await A.p.waitForSelector('.auth form'); await A.p.screenshot({ path: process.env.SHOTS + '/accesso.png' }) }
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
