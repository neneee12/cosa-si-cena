// Fase 3: accesso, spazio di casa condiviso, sincronizzazione, conflitti e lavoro senza rete.
// Usa un Supabase finto (in memoria, lato Node) con le stesse regole del vero: ognuna vede solo lo spazio di cui fa parte.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v3') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });

/* ---------- database finto ---------- */
const db = { users: {}, households: {}, members: [], n: 0 };
let mute = false; const pages = [];
const isMember = (uid, hid) => db.members.some(m => m.user_id === uid && m.household_id === hid);
function pick(row, cols) { if (!cols || cols === '*') return { ...row }; const o = {}; cols.split(',').forEach(c => o[c.trim()] = row[c.trim()]); return o }
async function handle(req) {
  const { kind, uid } = req;
  if (kind === 'signup') { if (db.users[req.email]) return { error: { message: 'User already registered' } };
    const u = { id: 'u' + (++db.n), email: req.email }; db.users[req.email] = { ...u, password: req.password }; return { data: { user: u, session: { user: u } } } }
  if (kind === 'login') { const u = db.users[req.email]; if (!u || u.password !== req.password) return { error: { message: 'Invalid login credentials' } };
    const v = { id: u.id, email: u.email }; return { data: { user: v, session: { user: v } } } }
  if (!uid) return { error: { message: 'not authenticated' } };
  if (kind === 'rpc') {
    if (req.name === 'create_household') {
      const m = db.members.find(m => m.user_id === uid); if (m) return { data: [db.households[m.household_id]] };
      const id = 'h' + (++db.n), h = { id, invite_code: 'AB' + (1000 + db.n), state: {}, updated_at: 0 };
      db.households[id] = h; db.members.push({ household_id: id, user_id: uid }); return { data: [h] } }
    if (req.name === 'join_household') {
      const h = Object.values(db.households).find(h => h.invite_code === String(req.args.code || '').trim().toUpperCase());
      if (!h) return { error: { message: 'Codice non trovato' } };
      if (!isMember(uid, h.id)) db.members.push({ household_id: h.id, user_id: uid }); return { data: [h] } }
  }
  const q = req.q;
  if (q.table === 'members') { let rows = db.members.filter(m => m.user_id === uid); if (q.limit) rows = rows.slice(0, q.limit); return { data: rows.map(r => pick(r, q.cols)) } }
  if (q.table === 'households') {
    let rows = Object.values(db.households).filter(h => isMember(uid, h.id) && q.filters.every(([k, v]) => String(h[k]) === String(v)));
    if (q.op === 'update') {
      rows.forEach(h => Object.assign(h, JSON.parse(JSON.stringify(q.values))));
      if (rows.length && !mute) for (const p of pages) p.evaluate(a => window.__rtFire && window.__rtFire(a), { id: rows[0].id, updated_at: rows[0].updated_at }).catch(() => {});
      return { data: q.ret ? rows.map(r => pick(r, q.ret)) : null } }
    if (q.single) return rows.length ? { data: pick(rows[0], q.cols) } : { error: { message: 'no rows' } };
    return { data: rows.map(r => pick(r, q.cols)) }
  }
  return { error: { message: 'unknown' } };
}
const FAKE = () => {
  const S = 'fake.session', ses = () => { try { return JSON.parse(localStorage.getItem(S)) } catch (e) { return null } };
  const call = o => window.fakeDb(JSON.stringify({ ...o, uid: (ses() || { user: {} }).user.id })).then(JSON.parse);
  const subs = [];
  window.__rtFire = p => subs.forEach(s => { if (s.f === 'id=eq.' + p.id) s.cb({ new: p }) });
  function Q(t) { this.q = { table: t, op: 'select', filters: [] } }
  Q.prototype.select = function (c) { if (this.q.op === 'update') this.q.ret = c; else this.q.cols = c; return this };
  Q.prototype.limit = function (n) { this.q.limit = n; return this };
  Q.prototype.eq = function (k, v) { this.q.filters.push([k, v]); return this };
  Q.prototype.single = function () { this.q.single = true; return this };
  Q.prototype.update = function (o) { this.q.op = 'update'; this.q.values = o; return this };
  Q.prototype.then = function (a, b) { return call({ kind: 'q', q: this.q }).then(a, b) };
  window.CSC_FAKE_SUPABASE = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: ses() } }),
      signUp: o => call({ kind: 'signup', email: o.email, password: o.password }).then(r => { if (r.data) localStorage.setItem(S, JSON.stringify(r.data.session)); return r }),
      signInWithPassword: o => call({ kind: 'login', email: o.email, password: o.password }).then(r => { if (r.data) localStorage.setItem(S, JSON.stringify(r.data.session)); return r }),
      signOut: () => { localStorage.removeItem(S); return Promise.resolve({}) }
    },
    from: t => new Q(t),
    rpc: (name, args) => call({ kind: 'rpc', name, args: args || {} }),
    channel: () => { const c = { on: (ev, o, cb) => { subs.push({ f: o.filter, cb }); return c }, subscribe: () => c }; return c },
    removeChannel: () => { subs.length = 0 }
  };
};

(async () => {
  await new Promise(r => srv.listen(8768, r));
  const base = 'http://localhost:8768' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  async function device(fake) {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] });
    if (fake) { await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await handle(JSON.parse(s)))); await ctx.addInitScript(FAKE) }
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); if (fake) pages.push(p); return { ctx, p };
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const sync = p => p.textContent('#sync');
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const norm = s => { const o = JSON.parse(JSON.stringify(s)); delete o.updatedAt; return JSON.stringify(o) };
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

  // 4) modifiche contemporanee: nessuna sparisce in silenzio
  mute = true;
  await chip(A.p, 'patate'); await wait(1100);
  await chip(B.p, 'verza'); await wait(1500);
  mute = false;
  const bAfter = await st(B.p), asideB2 = await B.p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.messa-da-parte')));
  ok(hasNo(bAfter, 'patate') && hasNo(h.state, 'patate'), 'conflitto: si tiene la versione salvata per prima');
  ok(asideB2 && hasNo(asideB2.state, 'verza'), 'conflitto: la modifica dell\'altra è messa da parte, recuperabile');
  await B.p.click('.tabs [data-v="tu"]'); await B.p.click('[data-act="tusec"][data-v="livello"]');
  await B.p.click('[data-act="aside-restore"]'); await wait(1300);
  ok(hasNo(await st(B.p), 'verza') && hasNo(h.state, 'verza'), '"Usa questa copia" rimette la modifica e la salva online');
  await wait(300); ok(hasNo(await st(A.p), 'verza'), 'e arriva anche ad Agnese');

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
