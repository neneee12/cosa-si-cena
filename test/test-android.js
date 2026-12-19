// App Android: nativo.js con un Capacitor finto (notifiche, widget, link da Condividi, tasto Indietro, scorciatoie).
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.svg':'image/svg+xml', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
const FAKECAP = `(function(){window.__calls=[];window.__L={};window.__sched=[];
  function rec(n){return function(o){__calls.push([n,o]);return Promise.resolve({})}}
  function on(k){return function(e,cb){__L[k+e]=cb;return Promise.resolve({remove:function(){}})}}
  window.Capacitor={isNativePlatform:function(){return true},getPlatform:function(){return"android"},Plugins:{
    LocalNotifications:{requestPermissions:function(){return Promise.resolve({display:"granted"})},createChannel:rec("channel"),
      getPending:function(){return Promise.resolve({notifications:__sched.map(function(n){return{id:n.id}})})},cancel:function(o){__calls.push(["cancel",o]);__sched=[];return Promise.resolve()},
      schedule:function(o){__calls.push(["schedule",o]);__sched=o.notifications;return Promise.resolve({})},addListener:on("N:")},
    App:{addListener:on("A:"),minimizeApp:rec("minimize")},
    CosaSiCena:{aggiornaWidget:rec("widget"),prendiLink:function(){return Promise.resolve(window.__start||{})},addListener:on("W:")},
    SystemBars:{setStyle:rec("bars")},Share:{share:rec("share")}}}})();`;
(async () => {
  await new Promise(r => srv.listen(8779, r));
  const base = 'http://localhost:8779' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function open(when, start, native = true) {
    const ctx = await browser.newContext({ ...devices['Pixel 7'], colorScheme: 'dark' });
    await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    if (start) await ctx.addInitScript('window.__start=' + JSON.stringify(start));
    if (native) await ctx.addInitScript(FAKECAP);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(when) });
    await p.goto(base); await p.click('[data-auth="local"]');
    return p;
  }
  const calls = (p, n) => p.evaluate(n => __calls.filter(c => c[0] === n).map(c => c[1]), n);

  // Lunedì 14 dicembre, 15:00
  let p = await open('2026-12-14T15:00:00');
  ok(await p.evaluate(() => !!window.CSCNativo && CSCNativo.android), 'dentro l\'app Android c\'è CSCNativo');
  await p.clock.runFor(2000);
  let w = await calls(p, 'widget');
  ok(w.length >= 1, 'il widget riceve il menù all\'avvio');
  let d = JSON.parse(w[w.length - 1].dati), oggi = d.giorni.find(g => g.data === '2026-12-14');
  ok(oggi && oggi.piatto && /^\d\d:\d\d$/.test(oggi.inizio), 'il widget sa il piatto di stasera e l\'ora: ' + (oggi && oggi.piatto + ' alle ' + oggi.inizio));
  ok((await calls(p, 'bars')).length >= 1, 'la barra di stato segue il tema');

  // Tu > Scorciatoie
  await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="scorciatoie"]');
  const tu = await p.textContent('main');
  ok(/Scorciatoie/.test(await p.textContent('.seg')) && !/Siri/.test(await p.textContent('.seg')), 'la scheda si chiama Scorciatoie, non Siri');
  ok(/Widget sulla Home/.test(tu) && /Condividi/.test(tu) && !/Comandi Rapidi/.test(tu), 'spiega widget e Condividi di Android, niente Comandi Rapidi');
  await p.screenshot({ path: '/tmp/shots/android-scorciatoie.png' });

  // Notifiche
  await p.click('main [data-act="ics"]'); await p.clock.runFor(500); await wait(100);
  let s = await p.evaluate(() => __sched);
  ok(s.length >= 2, 'accese le notifiche: ' + s.length + ' programmate');
  ok(s.every(n => n.channelId === 'cene' && n.isExactNotification === false && n.smallIcon === 'ic_stat_cena'), 'canale "cene", icona dell\'app, niente sveglie esatte');
  const start = s.find(n => n.id === 2612144);
  ok(start && start.title === 'È ora di cominciare' && start.extra.link === 'cucina', 'stasera: avviso all\'ora di cominciare (' + (start && new Date(start.schedule.at).toTimeString().slice(0, 5)) + ')');
  ok(s.some(n => n.id === 2612143 && new Date(n.schedule.at).getHours() === 16) || new Date(start.schedule.at).getHours() < 17, 'stasera: avviso delle 16 (se si comincia dopo le 16:30)');
  ok(s.some(n => n.id === 1 && new Date(n.schedule.at).getDay() === 6 && n.extra.link === 'piano'), 'sabato mattina: menù della settimana nuova');
  ok(s.every(n => new Date(n.schedule.at) > new Date('2026-12-14T15:00:00')), 'nessun avviso nel passato');
  ok(/Notifiche/.test(await p.textContent('main')) && await p.isVisible('[data-act="ntfoff"]'), 'nella scheda c\'è "Spegni le notifiche"');
  // cambiando il piatto di stasera, widget e notifiche si aggiornano da soli
  const nW = (await calls(p, 'widget')).length, nS = (await calls(p, 'schedule')).length;
  await p.click('.tabs [data-v="oggi"]');
  const sw = await p.$('main [data-act="swap"]'); if (sw) await sw.click();
  await p.clock.runFor(2000); await wait(100);
  ok((await calls(p, 'widget')).length > nW && (await calls(p, 'schedule')).length > nS, 'cambiato il piatto: widget e notifiche aggiornati');

  // Condividi una ricetta: foglio di condivisione di Android, link al sito pubblico
  await p.click('.tabs [data-v="ricette"]'); await p.click('main [data-act="recipe"]'); await p.click('.sheet [data-act="rshare"]'); await wait(100);
  const sh = await calls(p, 'share');
  ok(sh.length === 1 && sh[0].url.indexOf('https://neneee12.github.io/cosa-si-cena/#') === 0, 'Condividi ricetta: foglio di Android con il link pubblico (' + (sh[0] && sh[0].url.slice(0, 60)) + ')');
  await p.evaluate(() => __L['A:backButton']()); await wait(50);
  // Tasto Indietro
  await p.click('#fab'); ok(await p.isVisible('.sheet'), 'aperto il foglio +');
  await p.evaluate(() => __L['A:backButton']()); await wait(50);
  ok(!(await p.isVisible('.sheet')), 'Indietro chiude il foglio');
  await p.click('.tabs [data-v="spesa"]');
  await p.evaluate(() => __L['A:backButton']()); await wait(100);
  ok(await p.evaluate(() => location.hash) === '#oggi' && /Cena di stasera|Stasera/.test(await p.textContent('main')), 'Indietro da Spesa torna a Oggi');
  await p.evaluate(() => __L['A:backButton']()); await wait(50);
  ok((await calls(p, 'minimize')).length === 1, 'Indietro da Oggi mette l\'app in secondo piano');

  // Condividi → Cosa si cena (testo da Instagram)
  const cap = 'Pasta al limone\nIngredienti:\n160 g spaghetti\n1 limone\n30 g burro\nPreparazione:\nCuoci la pasta.\nManteca con burro e limone.';
  await p.evaluate(t => __L['W:link']({ hash: 'importa=' + encodeURIComponent(t) }), cap);
  await p.waitForSelector('form[data-form="recipe"]'); await p.waitForFunction(() => document.querySelector('form[data-form="recipe"]').n.value !== '', null, { timeout: 5000 }).catch(() => {});
  ok(await p.$eval('form[data-form="recipe"]', f => f.n.value) === 'Pasta al limone', 'testo condiviso diventa una ricetta compilata');
  await p.evaluate(() => __L['A:backButton']()); await wait(50);
  ok(!(await p.isVisible('form[data-form="recipe"]')), 'Indietro chiude anche l\'import');

  // Import vuoto: su Android il pulsante della scrittura a mano parla di Google Lens
  await p.evaluate(() => __L['W:link']({ hash: 'importa=' })); await p.waitForSelector('[data-act="imptab"][data-v="foto"]'); await p.click('[data-act="imptab"][data-v="foto"]'); await p.waitForSelector('[data-act="scanhint"]');
  ok(/Google Lens/.test(await p.textContent('[data-act="scanhint"]')) && !/iPhone/.test(await p.textContent('.sheet')), 'import: scrittura a mano con Google Lens, niente iPhone');
  await p.screenshot({ path: '/tmp/shots/android-import.png' });
  await p.evaluate(() => __L['A:backButton']()); await wait(50);
  // Foto condivisa: va nel lettore di foto dell'import
  const png = 'data:image/png;base64,' + fs.readFileSync(path.join(root, 'icons/favicon-32.png')).toString('base64');
  await p.evaluate(u => __L['W:link']({ immagine: u, nome: 'ricetta.png' }), png); await wait(300);
  ok(await p.isVisible('#impst') && /lettore|Leggo|foto/i.test(await p.textContent('#impst')), 'foto condivisa: parte la lettura (' + (await p.textContent('#impst')).slice(0, 50) + ')');
  await p.evaluate(() => __L['A:backButton']()); await wait(50);

  // Tocco sulla notifica "È ora di cominciare": modalità cucina
  const rid = start && start.extra.rid;
  await p.evaluate(r => __L['N:localNotificationActionPerformed']({ notification: { extra: { link: 'cucina', rid: r } } }), rid); await wait(100);
  ok(await p.isVisible('.cm'), 'tocco sulla notifica: si apre la modalità cucina');
  await p.evaluate(() => __L['A:backButton']()); await wait(100);
  ok(!(await p.isVisible('.cm')), 'Indietro esce dalla modalità cucina');

  // Spegni notifiche
  await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="scorciatoie"]'); await p.click('[data-act="ntfoff"]'); await wait(100);
  ok((await p.evaluate(() => __sched)).length === 0 && await p.isVisible('main [data-act="ics"]'), 'spente: niente più avvisi programmati');

  // Aperta dal widget / scorciatoia "Stasera"
  p = await open('2026-12-15T12:00:00', { hash: 'stasera' }); await p.clock.runFor(500); await wait(100);
  ok(await p.isVisible('.sheet') && /Stasera/.test(await p.textContent('.sheet')), 'aperta dal widget: mostra stasera');
  p = await open('2026-12-15T12:00:00', { hash: 'aggiungi' }); await p.clock.runFor(500); await wait(150);
  ok(await p.isVisible('#qsn'), 'scorciatoia "Spesa": si apre per aggiungere');

  // Sul sito: tutto come prima
  p = await open('2026-12-14T15:00:00', null, false);
  ok(await p.evaluate(() => window.CSCNativo === undefined), 'sul sito nativo.js non fa nulla');
  await p.click('.tabs [data-v="tu"]');
  ok(/Siri/.test(await p.textContent('.seg')), 'sul sito la scheda resta "Siri"');

  ok(errs.length === 0, 'nessun errore nella pagina' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
