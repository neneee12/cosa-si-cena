// Dati di casa in 4 parti (menu, spesa, frigo, casa): modifiche fatte insieme che si uniscono,
// compatibilità con le app vecchie che salvano ancora il pacchetto unico, aggiornamento dell'app senza perdere niente,
// tempo reale per singola parte. Usa il Supabase finto (test/fake-supabase.js), che imita supabase/setup-parti.sql.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2', '.svg':'image/svg+xml' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
(async () => {
  await new Promise(r => srv.listen(8781, r));
  const base = 'http://localhost:8781' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function device() {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); F.pages.push(p); return { ctx, p };
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const aside = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.messa-da-parte')));
  const noAside = p => p.evaluate(() => localStorage.removeItem('cosasicena.messa-da-parte'));
  const inside = p => p.waitForFunction(() => document.querySelector('#auth').innerHTML === '');
  const signup = async (p, email) => {
    await p.click('[data-auth="tosignup"]');
    await p.fill('.auth input[name="email"]', email); await p.fill('.auth input[name="password"]', 'segreta1');
    await p.click('.auth button[type="submit"]'); await p.waitForSelector('[data-auth="create"]');
  };
  const addShop = async (p, n) => { await p.click('#fab'); await p.click('[data-act="qsec"][data-v="spesa"]'); await p.fill('#qsn', n); await p.press('#qsn', 'Enter'); await p.keyboard.press('Escape').catch(() => {}); await p.evaluate(() => { const b = document.querySelector('.ov [data-act="closeov"], .sheet [data-act="closeov"]'); if (b) b.click() }) };
  const meat = async (p, v) => { await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="gusti"]'); await p.click('[data-act="meat"][data-v="' + v + '"]') };
  const names = s => (s.week.extras || []).map(e => e.name.toLowerCase());
  const has = (s, n) => names(s).indexOf(n) > -1;

  // 0) A crea lo spazio, B entra con il codice
  const A = await device(); await A.p.goto(base); await signup(A.p, 'a@casa.it');
  await A.p.click('[data-auth="create"]'); await inside(A.p); await wait(500);
  const h = Object.values(F.db.households)[0], P = () => F.db.parts[h.id];
  ok(Object.keys(P()).length === 4 && P().menu.updated_at > 0 && P().spesa.updated_at > 0 && P().casa.updated_at > 0, 'lo spazio nuovo ha le 4 parti, tutte salvate');
  ok(P().menu.state.week && !P().menu.state.week.extras && Array.isArray(P().spesa.state.extras) && !P().casa.state.week, 'menù, spesa e casa stanno ognuno nella sua parte');
  const B = await device(); await B.p.goto(base); await signup(B.p, 'b@casa.it');
  await B.p.fill('form[data-auth="join"] input', h.invite_code); await B.p.click('form[data-auth="join"] button'); await inside(B.p); await wait(400);
  ok(F.stable((await st(B.p)).week.extras) === F.stable((await st(A.p)).week.extras), 'B vede la stessa spesa di A');

  // 1) le funzioni pure: dividere e rimettere insieme, come il database
  const aSt = await st(A.p);
  const u = await A.p.evaluate(s => { const t = CSCSync._t, sp = t.splitS(s), j = t.joinS(sp); return { sp, j } }, aSt);
  const sh = JSON.parse(JSON.stringify(aSt)); ['custom', 'rmeta', 'cols', 'memories', 'photos', 'updatedAt'].forEach(k => delete sh[k]);
  ok(F.stable(u.j) === F.stable(sh), 'dividere in parti e rimettere insieme non cambia niente');
  ok(F.stable(u.sp) === F.stable(F.partsOf(aSt)), 'l\'app divide le parti esattamente come il database');
  const m3 = await A.p.evaluate(() => {
    const M = (b, l, r) => { const c = {}; const v = CSCSync._t.merge3(b, l, r, c); return { v, lost: !!c.lost } };
    const b = { extras: [{ id: 1, name: 'latte' }, { id: 2, name: 'pane' }], checked: { a: true } };
    return {
      add: M(b, { ...b, extras: [...b.extras, { id: 3, name: 'uova' }] }, { ...b, extras: [...b.extras, { id: 4, name: 'mele' }] }),
      del: M(b, { ...b, extras: [b.extras[0]] }, { ...b, checked: { a: true, b: true } }),
      chk: M(b, { ...b, checked: { a: true, c: true } }, { ...b, checked: { b: true } }),
      days: M({ d: [1, 2, 3] }, { d: [9, 2, 3] }, { d: [1, 2, 7] }),
      same: M({ x: 1 }, { x: 2 }, { x: 3 }),
      edit: M(b, { ...b, extras: [{ id: 1, name: 'latte', price: 2 }, b.extras[1]] }, { ...b, extras: [{ id: 1, name: 'latte', trip: 2 }, b.extras[1]] })
    } });
  ok(m3.add.v.extras.map(e => e.name).join() === 'latte,pane,mele,uova' && !m3.add.lost, 'unione: cose aggiunte alla spesa da tutte e due restano');
  ok(m3.del.v.extras.length === 1 && m3.del.v.checked.b && !m3.del.lost, 'unione: una cosa tolta qui resta tolta, la spunta dell\'altra resta');
  ok(F.stable(m3.chk.v.checked) === F.stable({ b: true, c: true }) && !m3.chk.lost, 'unione: spunte tolte e messe da tutte e due');
  ok(F.stable(m3.days.v) === F.stable({ d: [9, 2, 7] }) && !m3.days.lost, 'unione: giorni diversi del menù cambiati insieme');
  ok(m3.same.v.x === 3 && m3.same.lost, 'stessa cosa cambiata in due modi: vince quella online e si mette da parte la nostra');
  ok(m3.edit.v.extras[0].price === 2 && m3.edit.v.extras[0].trip === 2 && !m3.edit.lost, 'unione: prezzo e giorno della stessa voce cambiati da due persone');

  // 2) A cambia il menù mentre B aggiunge alla spesa: nessun conflitto
  await noAside(A.p); await noAside(B.p);
  F.st.mute = true;
  await meat(A.p, 2); await addShop(B.p, 'zenzero'); await wait(1500);
  F.st.mute = false; await wait(200);
  ok(h.state.week.prefs.meat === 2 && has(h.state, 'zenzero'), 'menù e spesa cambiati insieme: online ci sono tutte e due le modifiche');
  ok(!(await aside(A.p)) && !(await aside(B.p)), 'e nessuna copia messa da parte');

  // 3) tutte e due aggiungono alla spesa nello stesso momento
  F.st.mute = true;
  await addShop(A.p, 'rucola'); await addShop(B.p, 'capperi'); await wait(1500);
  F.st.mute = false; await wait(300);
  ok(has(h.state, 'rucola') && has(h.state, 'capperi'), 'aggiunte alla spesa fatte insieme: online ci sono tutte e due');
  await B.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await A.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await wait(500);
  const a3 = await st(A.p), b3 = await st(B.p);
  ok(has(a3, 'capperi') && has(b3, 'rucola') && has(a3, 'zenzero'), 'e tutte e due le vedono sul telefono');
  ok(!(await aside(A.p)) && !(await aside(B.p)), 'nessuna copia messa da parte');

  // 4) tempo reale per parte: una spunta di A arriva a B
  await A.p.click('.tabs [data-v="spesa"]'); await B.p.click('.tabs [data-v="spesa"]');
  const k1 = await A.p.getAttribute('input[data-chg="chk"]:not(:checked)', 'data-k');
  const t0 = Date.now(); await A.p.check('input[data-chg="chk"][data-k="' + k1 + '"]');
  await B.p.waitForFunction(k => { const s = JSON.parse(localStorage.getItem('cosasicena.v1')); return s.week.checked[k] }, k1, { timeout: 3000 }).catch(() => {});
  const b4 = await st(B.p);
  ok(b4.week.checked[k1] && Date.now() - t0 < 2000, 'una spunta arriva sull\'altro telefono in meno di 2 secondi');
  ok(await B.p.isChecked('input[data-chg="chk"][data-k="' + k1 + '"]'), 'e si vede spuntata senza ricaricare');

  // 5) un'app vecchia (pacchetto unico) salva ancora: il database divide e le app nuove lo vedono
  const old = JSON.parse(JSON.stringify(h.state)); old.week.extras.push({ id: 'vecchia1', name: 'Olive', price: 0, trip: 1 });
  const r5 = await B.p.evaluate(([hid, s, at]) => window.CSC_FAKE_SUPABASE.__raw({ kind: 'q', q: { table: 'households', op: 'update', values: { state: s, updated_at: at + 1 }, filters: [['id', hid], ['updated_at', at]], ret: 'updated_at' } }), [h.id, old, h.updated_at]);
  ok(r5.data && r5.data.length === 1, 'l\'app vecchia riesce a salvare come prima');
  await wait(600);
  ok(P().spesa.state.extras.some(e => e.id === 'vecchia1') && has(await st(A.p), 'olive'), 'il database lo mette nella parte spesa e arriva alle app nuove');
  const stale = await B.p.evaluate(([hid, s, at]) => window.CSC_FAKE_SUPABASE.__raw({ kind: 'q', q: { table: 'households', op: 'update', values: { state: s, updated_at: at + 5 }, filters: [['id', hid], ['updated_at', at]], ret: 'updated_at' } }), [h.id, {}, r5.data[0].updated_at - 1]);
  ok(!stale.data || !stale.data.length, 'un\'app vecchia con dati non aggiornati non può sovrascrivere');
  await meat(A.p, 1); await wait(1000);
  ok(h.state.week.prefs.meat === 1 && h.updated_at > r5.data[0].updated_at, 'una modifica dall\'app nuova aggiorna anche il pacchetto unico, per le app vecchie');

  // 6) aggiornamento dell'app: un telefono con la sincronizzazione vecchia e una modifica non ancora salvata
  await A.p.evaluate(at => {
    const s = JSON.parse(localStorage.getItem('cosasicena.v1')); s.week.extras.push({ id: 'offline1', name: 'Burrata', price: 0, trip: 1 }); localStorage.setItem('cosasicena.v1', JSON.stringify(s));
    const m = JSON.parse(localStorage.getItem('cosasicena.sync')); delete m.pp; m.sh = 'vecchio'; m.at = at; localStorage.setItem('cosasicena.sync', JSON.stringify(m));
    localStorage.removeItem('cosasicena.sync.base');
  }, h.updated_at);
  await noAside(A.p); await A.p.reload(); await wait(1500);
  ok(has(h.state, 'burrata') && has(h.state, 'olive'), 'dopo l\'aggiornamento la modifica non salvata parte da sola, senza perdere le altre');
  ok(!(await aside(A.p)), 'e non viene messa da parte');
  const mm = await A.p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.sync')));
  ok(mm.pp && mm.pp.spesa && mm.sh === undefined, 'il telefono ora ricorda le date delle singole parti');

  // 7) aggiornamento quando nel frattempo l'altra ha salvato: online vince, la nostra copia è messa da parte
  await A.p.evaluate(at => {
    const s = JSON.parse(localStorage.getItem('cosasicena.v1')); s.week.prefs.meat = 0; localStorage.setItem('cosasicena.v1', JSON.stringify(s));
    const m = JSON.parse(localStorage.getItem('cosasicena.sync')); delete m.pp; m.sh = 'vecchio'; m.at = at - 1; localStorage.setItem('cosasicena.sync', JSON.stringify(m));
  }, h.updated_at);
  await A.p.reload(); await wait(1200);
  const a7 = await aside(A.p);
  ok(h.state.week.prefs.meat === 1 && (await st(A.p)).week.prefs.meat === 1, 'dati online più nuovi: si tengono quelli');
  ok(a7 && a7.state.week.prefs.meat === 0, 'la versione del telefono è messa da parte, recuperabile');

  // 8) senza rete: le modifiche aspettano e partono al ritorno
  await A.ctx.setOffline(true); await wait(100);
  await addShop(A.p, 'datteri'); await wait(900);
  ok(!has(h.state, 'datteri'), 'senza rete resta sul telefono');
  await A.ctx.setOffline(false); await wait(1500);
  ok(has(h.state, 'datteri') && has(await st(B.p), 'datteri'), 'tornata la rete parte da sola e arriva all\'altra');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
