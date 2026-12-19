// Ricette per persona: ognuna ha le sue ricette, stati, raccolte, voti e foto.
// L'altra persona di casa le vede e le usa nel menù, ma non le può modificare. Menù, spesa e frigo restano di casa.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
(async () => {
  await new Promise(r => srv.listen(8772, r));
  const base = 'http://localhost:8772' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function device() {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); F.pages.push(p); return p;
  }
  const st = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const tab = async (p, v) => { await p.click('.tabs [data-v="' + v + '"]') };
  const open = async (p, rid) => { await tab(p, 'ricette'); await p.click('.rc[data-rid="' + rid + '"]'); await p.waitForSelector('.sheet') };
  const close = p => p.click('.sheet [data-act="closeov"]');
  const signup = async (p, email) => {
    await p.click('[data-auth="tosignup"]');
    await p.fill('.auth input[name="email"]', email); await p.fill('.auth input[name="password"]', 'segreta1');
    await p.click('.auth button[type="submit"]'); await p.waitForSelector('[data-auth="create"]');
  };
  const inside = p => p.waitForFunction(() => document.querySelector('#auth').innerHTML === '');

  // A crea lo spazio di casa e una ricetta sua
  const A = await device(); await A.goto(base); await signup(A, 'agnese@casa.it');
  await A.click('[data-auth="create"]'); await inside(A); await wait(400);
  const h = Object.values(F.db.households)[0], ua = F.db.users['agnese@casa.it'].id;
  await tab(A, 'tu'); await A.click('[data-act="tusec"][data-v="livello"]');
  ok(await A.inputValue('form[data-form="accname"] input') === 'agnese', 'il nome parte dall\'email');
  await A.fill('form[data-form="accname"] input', 'Agnese'); await A.click('form[data-form="accname"] button'); await wait(1100);
  ok(F.db.personal[ua] && F.db.personal[ua].name === 'Agnese', 'il nome si salva online');
  await tab(A, 'ricette'); await A.click('[data-act="newrecipe"]');
  await A.click('[data-act="imptab"][data-v="testo"]');
  await A.fill('#imp', 'Torta salata di porri\nIngredienti:\n1 rotolo pasta sfoglia\n2 porri\n2 uova\nPreparazione:\nStufa i porri.\nMescola con le uova e cuoci in forno per 30 minuti.');
  await A.click('[data-act="importfree"]'); await A.click('form[data-form="recipe"] button[type="submit"]');
  await wait(1200);
  const rid = (await st(A)).custom[0].id;
  ok(F.db.personal[ua].state.custom.length === 1 && !(h.state.custom), 'la ricetta di Agnese sta nei suoi dati personali, non in quelli di casa');

  // B entra con il codice: vede la ricetta di A, la usa nel menù, ma non la può modificare
  const B = await device(); await B.goto(base); await signup(B, 'b@casa.it');
  await B.fill('form[data-auth="join"] input', h.invite_code); await B.click('form[data-auth="join"] button'); await inside(B); await wait(500);
  const ub = F.db.users['b@casa.it'].id;
  await tab(B, 'ricette');
  ok(await B.isVisible('.rc[data-rid="' + rid + '"] .pill.of'), 'l\'altra vede la ricetta, con scritto "di Agnese"');
  ok(/di Agnese/.test(await B.textContent('.rc[data-rid="' + rid + '"]')), 'il nome sulla ricetta è quello scelto');
  ok(/più 1 di casa/.test(await B.textContent('#main')), 'il conteggio dice quante ricette sono di casa');
  await open(B, rid);
  ok(!(await B.isVisible('.sheet [data-act="editrecipe"]')) && !(await B.isVisible('.sheet [data-act="delrecipe"]')), 'nella scheda non ci sono Modifica ed Elimina');
  ok(/la modifica solo lei/.test(await B.textContent('.sheet')), 'e la scheda spiega perché');
  // B le dà il suo stato: va nei suoi dati, non cambia quelli di A
  await B.click('.sheet [data-act="rst"][data-v="pref"]'); await close(B); await wait(1200);
  ok(F.db.personal[ub] && F.db.personal[ub].state.rmeta[rid] && F.db.personal[ub].state.rmeta[rid].st === 'pref', 'l\'altra può segnarla come preferita, per sé');
  ok(!(F.db.personal[ua].state.rmeta || {})[rid] || F.db.personal[ua].state.rmeta[rid].st !== 'pref', 'e lo stato di Agnese non cambia');
  // B la mette nel menù di casa
  await tab(B, 'settimana'); await B.click('[data-act="pick"]'); await B.waitForSelector('.sheet');
  await B.click('.sheet [data-act="pickset"][data-rid="' + rid + '"]'); await wait(1300);
  ok(h.state.week.dinners.some(d => d.rid === rid), 'l\'altra la mette nel menù di casa');
  ok((await st(A)).week.dinners.some(d => d.rid === rid), 'e il menù arriva anche ad Agnese');
  // il database non lascia modificare i dati di A a B
  const hack = await B.evaluate(([ua]) => window.CSC_FAKE_SUPABASE.__raw({ kind: 'q', q: { table: 'personal', op: 'update', values: { state: { custom: [] }, updated_at: 1 }, filters: [['user_id', ua]], ret: 'updated_at' } }), [ua]);
  ok((!hack.data || !hack.data.length) && F.db.personal[ua].state.custom.length === 1, 'il database rifiuta le modifiche alla riga di Agnese fatte dall\'altra');
  const hack2 = await B.evaluate(([ua, hid]) => window.CSC_FAKE_SUPABASE.__raw({ kind: 'q', q: { table: 'personal', op: 'insert', values: { user_id: ua, household_id: hid, state: {}, updated_at: 1 }, ret: 'updated_at' } }), [ua, h.id]);
  ok(!!hack2.error, 'e non le lascia nemmeno creare righe a nome suo');
  // B ne fa una copia sua
  await open(B, rid); await B.click('.sheet [data-act="copyrecipe"]'); await wait(1200);
  ok(await B.isVisible('.sheet [data-act="editrecipe"]'), 'la copia si apre e si può modificare');
  ok(F.db.personal[ub].state.custom.length === 1 && /\(mia\)/.test(F.db.personal[ub].state.custom[0].name) && F.db.personal[ua].state.custom.length === 1, 'la copia è sua, l\'originale resta di Agnese');
  await close(B);
  // A modifica la sua ricetta: B vede il nuovo nome
  await open(A, rid); ok(await A.isVisible('.sheet [data-act="editrecipe"]'), 'Agnese invece la può modificare');
  ok(/più 1 di casa/.test(await (async () => { await close(A); await tab(A, 'ricette'); return A.textContent('#main') })()), 'e vede la copia dell\'altra tra quelle di casa');
  await open(A, rid); await A.click('.sheet [data-act="editrecipe"]');
  await A.fill('form[data-form="recipe"] input[name="n"]', 'Torta salata di porri e speck'); await A.click('form[data-form="recipe"] button[type="submit"]'); await wait(1500);
  await tab(B, 'oggi'); await tab(B, 'ricette');
  ok(/porri e speck/.test(await B.textContent('.rc[data-rid="' + rid + '"]')), 'quando Agnese la modifica, l\'altra vede la nuova versione da sola');
  // menù di casa: stesso per tutte e due; preferite: ognuna le sue
  ok(JSON.stringify((await st(A)).week.dinners) === JSON.stringify((await st(B)).week.dinners), 'il menù della settimana è lo stesso sui due telefoni');
  ok(((await st(A)).rmeta[rid] || {}).st === 'prova', 'lo stato messo dall\'altra non compare sul telefono di Agnese (lì resta "Da provare")');

  // un secondo dispositivo di Agnese ritrova le sue ricette
  const A2 = await device(); await A2.goto(base);
  await A2.fill('.auth input[name="email"]', 'agnese@casa.it'); await A2.fill('.auth input[name="password"]', 'segreta1'); await A2.click('.auth button[type="submit"]'); await inside(A2); await wait(500);
  const s2 = await st(A2);
  ok(s2.custom.length === 1 && /speck/.test(s2.custom[0].name), 'sul secondo dispositivo di Agnese ci sono le sue ricette');
  await tab(A2, 'ricette'); ok(/più 1 di casa/.test(await A2.textContent('#main')), 'e anche quelle dell\'altra, da usare');
  // A aggiunge un'etichetta su A2: arriva su A
  await open(A2, 'pastaceci'); await A2.click('.sheet [data-act="rst"][data-v="prova"]'); await close(A2); await wait(1500);
  ok(((await st(A)).rmeta.pastaceci || {}).st === 'prova', 'le modifiche personali passano tra i dispositivi della stessa persona');
  ok(!((await st(B)).rmeta.pastaceci || {}).st, 'ma non all\'altra persona');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  if (process.env.SHOTS) {
    await B.setViewportSize({ width: 390, height: 844 });
    await tab(B, 'ricette'); await B.screenshot({ path: process.env.SHOTS + '/ricette-di-casa.png' });
    await open(B, rid); await B.evaluate(() => { const s = document.querySelector('.sheet'); s.scrollTop = s.scrollHeight }); await B.screenshot({ path: process.env.SHOTS + '/ricetta-altra.png' }); await close(B);
    await tab(A, 'tu'); await A.click('[data-act="tusec"][data-v="livello"]'); await A.screenshot({ path: process.env.SHOTS + '/account-nome.png' });
  }
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
