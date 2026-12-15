// Passo 4: foto online. Con l'accesso fatto le foto vanno nello spazio privato della casa e arrivano sull'altro telefono.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.webmanifest':'application/manifest+json', '.png':'image/png', '.woff2':'font/woff2' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const PNG = Buffer.from(fs.readFileSync(path.join(__dirname, 'test-unica.js'), 'utf8').match(/Buffer\.from\('([^']+)', 'base64'\)/)[1], 'base64');
(async () => {
  await new Promise(r => srv.listen(8771, r));
  const base = 'http://localhost:8771' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function device() {
    const ctx = await browser.newContext({ ...devices['iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); F.pages.push(p); return p;
  }
  const signup = async (p, email) => {
    await p.click('[data-auth="tosignup"]');
    await p.fill('.auth input[name="email"]', email); await p.fill('.auth input[name="password"]', 'segreta1');
    await p.click('.auth button[type="submit"]'); await p.waitForSelector('[data-auth="create"]');
  };
  const open = async (p, rid) => { await p.click('.tabs [data-v="ricette"]'); await p.click('.rc[data-rid="' + rid + '"]'); await p.waitForSelector('.sheet') };
  const photoKeys = () => Object.keys(F.files);

  // A: prima senza account mette una foto, poi si iscrive: la foto va online
  const A = await device(); await A.goto(base);
  await A.click('[data-auth="local"]');
  await open(A, 'pastaceci');
  await A.setInputFiles('#rcphoto', { name: 'p.png', mimeType: 'image/png', buffer: PNG }); await A.waitForSelector('.sheet img.ph');
  await A.click('.sheet [data-act="closeov"]');
  ok(photoKeys().length === 0, 'senza account la foto resta solo sul telefono');
  await A.click('.tabs [data-v="tu"]'); await A.click('[data-act="tusec"][data-v="livello"]'); await A.click('[data-act="acc-login"]');
  await signup(A, 'a@casa.it'); await A.click('[data-auth="create"]'); await A.waitForFunction(() => document.querySelector('#auth').innerHTML === '');
  await wait(1500);
  const h = Object.values(F.db.households)[0], ua = F.db.users['a@casa.it'].id, PA = () => F.db.personal[ua].state;
  ok(photoKeys().length === 1 && photoKeys()[0] === h.id + '/' + ua + '/r_pastaceci.jpg', 'entrando nello spazio di casa la foto che c\'era va online, nella cartella casa/persona');
  ok(PA().photos && PA().photos['r:pastaceci'] && !h.state.photos, 'e l\'elenco delle foto è nei suoi dati personali');

  // B entra con il codice: vede la foto
  const B = await device(); await B.goto(base);
  await signup(B, 'b@casa.it');
  await B.fill('form[data-auth="join"] input', h.invite_code); await B.click('form[data-auth="join"] button');
  await B.waitForFunction(() => document.querySelector('#auth').innerHTML === '');
  await B.click('.tabs [data-v="ricette"]');
  await B.waitForSelector('.rc[data-rid="pastaceci"] .art.ph img', { timeout: 5000 }).then(() => ok(true, 'sull\'altro telefono la foto arriva da sola'), () => ok(false, 'sull\'altro telefono la foto arriva da sola'));

  // una foto del voto ("Com'è andata?") fatta da B arriva ad A
  await open(B, 'pastaceci'); await B.click('.sheet [data-act="cooked"]');
  await B.setInputFiles('#rphoto', { name: 'q.png', mimeType: 'image/png', buffer: PNG }); await B.waitForSelector('.sheet img.ph');
  await B.click('.sheet [data-act="rsave"]'); await wait(1800); await B.click('.sheet [data-act="closeov"]');
  const ub = F.db.users['b@casa.it'].id;
  ok(photoKeys().length === 2 && photoKeys().some(k => k.startsWith(h.id + '/' + ub + '/')), 'la foto del piatto fatta dall\'altra persona va online, nella sua cartella');
  await A.click('.tabs [data-v="tu"]'); await A.click('[data-act="tusec"][data-v="livello"]'); await wait(800);
  ok(!(await A.isVisible('.mem img')), 'ma il suo diario resta suo: non compare nei Ricordi del primo telefono');
  // una persona non può caricare né togliere foto nella cartella dell'altra
  const steal = await B.evaluate(([hid, ua]) => window.CSC_FAKE_SUPABASE.__raw({ kind: 'st', op: 'rm', paths: [hid + '/' + ua + '/r_pastaceci.jpg'] }), [h.id, ua]);
  ok(steal.error && photoKeys().indexOf(h.id + '/' + ua + '/r_pastaceci.jpg') > -1, 'il database non lascia togliere le foto dell\'altra persona');
  ok(/si salvano online/.test(await (async () => { await open(A, 'pastaceci'); await A.click('.sheet [data-act="cooked"]'); const t = await A.textContent('.sheet'); await A.click('.sheet [data-act="closeov"]'); await A.click('.sheet [data-act="closeov"]'); return t })()), 'con l\'accesso fatto la scheda dice che le foto vanno online');

  // A toglie la foto della ricetta: sparisce anche da B
  await open(A, 'pastaceci'); await A.click('.sheet [data-act="rcphotodel"]'); await A.click('.sheet [data-act="closeov"]');
  await wait(1800);
  ok(photoKeys().length === 1 && !PA().photos['r:pastaceci'], 'togliendo la foto sparisce anche online');
  if (process.env.DBG) console.log(photoKeys(), Object.keys(h.state.photos), await A.evaluate(() => localStorage.getItem('cosasicena.photos.pending')));
  await B.click('.tabs [data-v="oggi"]'); await B.click('.tabs [data-v="ricette"]');
  ok(!(await B.isVisible('.rc[data-rid="pastaceci"] .art.ph img')), 'e dall\'altro telefono');

  // senza rete: la foto aspetta e parte quando la rete torna
  await A.context().setOffline(true);
  await open(A, 'risottozucca'); await A.setInputFiles('#rcphoto', { name: 'z.png', mimeType: 'image/png', buffer: PNG }); await A.waitForSelector('.sheet img.ph'); await A.click('.sheet [data-act="closeov"]');
  await wait(800);
  ok(photoKeys().length === 1, 'senza rete la foto resta in attesa sul telefono');
  await A.context().setOffline(false); await wait(2000);
  ok(photoKeys().indexOf(h.id + '/' + ua + '/r_risottozucca.jpg') > -1, 'quando torna la rete parte da sola');

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
