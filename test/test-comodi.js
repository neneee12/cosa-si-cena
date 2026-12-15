// Le 7 comodità: pulsante +, spesa a voce, corsie, cosa cucino adesso, Siri e link, piano della settimana con anteprima.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const F = require('./fake-supabase.js');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.webmanifest':'application/manifest+json' };
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, {'content-type': types[path.extname(p)]||'application/octet-stream'}); r.end(d) }) });
// Dettatura finta: quando parte, "sente" una frase.
const FAKESR = `Object.defineProperty(window,"webkitSpeechRecognition",{configurable:true,writable:true,value:function(){var s=this;s.start=function(){setTimeout(function(){s.onresult&&s.onresult({results:[[{transcript:window.__say||"pasta e tonno"}]]});setTimeout(function(){s.onend&&s.onend()},30)},30)};s.stop=function(){s.onend&&s.onend()}}});window.SpeechRecognition=window.webkitSpeechRecognition;try{Object.defineProperty(window,"SpeechRecognition",{configurable:true,writable:true,value:window.webkitSpeechRecognition})}catch(e){}`;
(async () => {
  await new Promise(r => srv.listen(8776, r));
  const base = 'http://localhost:8776' + APP;
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
  const errs = []; let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  async function open(when, dev) {
    const ctx = await browser.newContext({ ...devices[dev || 'iPhone 13'] }); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
    await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE); await ctx.addInitScript(FAKESR);
    const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
    await p.clock.install({ time: new Date(when) });
    await p.goto(base); await p.click('[data-auth="local"]');
    return p;
  }
  const S = p => p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')));
  const overflow = p => p.evaluate(() => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll('.sheet *, main *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > W + 1 && !e.closest('.chiprow,.days,.cols,.seg.chips-seg') }).map(e => e.className || e.tagName).slice(0, 5) });

  // Lunedì 14 dicembre, 18:30
  let p = await open('2026-12-14T18:30:00');
  ok(await p.isVisible('#fab'), 'il pulsante + si vede');
  await p.click('#fab'); ok(await p.isVisible('.sheet .qgrid'), 'il + apre il foglio “Aggiungi al volo”');
  ok(!(await p.isVisible('#fab')), 'col foglio aperto il + si nasconde');
  // spesa scritta
  await p.click('[data-act="qsec"][data-v="spesa"]'); await p.fill('#qsn', 'mele, 2 limoni e pane'); await p.press('#qsn', 'Enter');
  ok(/In lista: mele, 2 limoni, pane/.test(await p.textContent('.okline')), 'spesa: aggiunge più cose insieme');
  // spesa a voce
  await p.evaluate(() => window.__say = 'aggiungi alla spesa pasta e tonno'); await p.click('.sheet [data-act="mic"]');
  await p.waitForFunction(() => /tonno/.test((document.querySelector('.okline') || {}).textContent || ''));
  ok(/In lista: pasta, tonno/.test(await p.textContent('.okline')), 'spesa a voce: “aggiungi alla spesa pasta e tonno” diventa due voci');
  let st = await S(p); const ex = st.week.extras.reduce((o, e) => (o[e.name] = e.a, o), {});
  ok(ex.Mele === 'V' && ex['2 limoni'] === 'V' && ex.Pane === 'B' && ex.Pasta === 'D' && ex.Tonno === 'C', 'ogni voce va nel reparto giusto: ' + JSON.stringify(ex));
  // frigo veloce
  await p.click('[data-act="qsec"][data-v="frigo"]'); await p.fill('#qfn', 'spinaci e mozzarella'); await p.press('#qfn', 'Enter');
  st = await S(p); ok(st.fridge.some(f => f.n === 'spinaci') && st.fridge.some(f => f.n === 'mozzarella'), 'frigo veloce: spinaci e mozzarella');
  await p.screenshot({ path: '/tmp/shots/piu.png' });
  await p.click('.sheet [data-act="closeov"]');
  // corsie
  await p.click('.tabs [data-v="spesa"]');
  const order = () => p.$$eval('main .ais', a => a.map(x => x.textContent));
  const o1 = await order();
  ok(o1.indexOf('Pane') > o1.indexOf('Latticini e uova'), 'all\'inizio il pane viene dopo i latticini: ' + o1.join(' > '));
  await p.click('#aisl summary');
  for (let k = 0; k < 3; k++) await p.click('[data-act="aismv"][data-v="B"][data-d="-1"]');
  const o2 = await order(); ok(o2[0] === 'Pane', 'spostato il pane in cima, la lista segue: ' + o2.join(' > '));
  ok(await p.isVisible('#aisl [data-act="aismv"]'), 'il riquadro delle corsie resta aperto mentre sposti');
  st = await S(p); ok(st.aisles && st.aisles[0] === 'B', 'l\'ordine è salvato (e condiviso con la casa)');
  await p.screenshot({ path: '/tmp/shots/corsie.png', fullPage: false });
  // cosa cucino adesso
  await p.click('.tabs [data-v="oggi"]'); await p.click('main [data-act="qsec"][data-v="adesso"]');
  ok(await p.isVisible('.sheet .nowl'), '“Cosa cucino adesso?” propone dei piatti');
  const lim0 = await p.$eval('.sheet [data-act="nowlim"][aria-pressed="true"]', b => b.dataset.v);
  ok(lim0 === '45', 'alle 18:30 con cena alle 20:30 propone piatti fino a 45 minuti');
  await p.click('.sheet [data-act="nowlim"][data-v="15"]');
  const ts = await p.$$eval('.sheet .nowl .rowbtn .muted.small', a => a.map(x => parseInt(x.textContent)));
  ok(ts.length && ts.every(t => t <= 15), 'con 15 minuti solo piatti veloci: ' + ts.join(','));
  const first = await p.$eval('.sheet .nowl [data-act="nowset"]', b => b.dataset.rid);
  await p.click('.sheet .nowl [data-act="nowset"]'); st = await S(p);
  ok(st.week.dinners[1].rid === first && st.week.dinners[1].mode === 'cook', '“Mettila stasera” cambia la cena di lunedì');
  const names1 = await p.$$eval('.sheet .nowl .nm', a => a.map(x => x.textContent));
  await p.click('.sheet [data-act="nowmore"]'); const names2 = await p.$$eval('.sheet .nowl .nm', a => a.map(x => x.textContent));
  ok(names2.length && !names2.some(n => names1.includes(n)), '“Altre idee” ne mostra di diverse');
  await p.click('.sheet [data-act="nowlim"][data-v="45"]'); await p.screenshot({ path: '/tmp/shots/adesso.png' });
  await p.click('.sheet [data-act="closeov"]');
  // #stasera (Siri)
  await p.evaluate(() => location.hash = 'stasera'); await p.waitForSelector('.sheet .big-time');
  const tn = await p.textContent('.sheet h2'); st = await S(p);
  ok(await p.isVisible('.sheet [data-act="cook"]'), '#stasera mostra la cena di stasera con “Cucina ora”: ' + tn);
  await p.screenshot({ path: '/tmp/shots/stasera.png' });
  await p.click('.sheet [data-act="tswap"]'); ok((await p.textContent('.sheet h2')) !== tn, '“Cambia piatto” dalla scheda di stasera');
  await p.click('.sheet [data-act="closeov"]');
  // #aggiungi= da Siri, #frigo=
  await p.evaluate(() => location.hash = 'aggiungi=' + encodeURIComponent('uova, yogurt e zucchine')); await wait(150);
  st = await S(p); ok(['Uova', 'Yogurt', 'Zucchine'].every(n => st.week.extras.some(e => e.name === n)), '#aggiungi= mette in lista quello che hai detto a Siri');
  ok(await p.evaluate(() => location.hash) === '#spesa', 'e poi mostra la spesa');
  await p.evaluate(() => location.hash = 'frigo=ricotta'); await wait(150);
  st = await S(p); ok(st.fridge.some(f => f.n === 'ricotta'), '#frigo= aggiunge al frigo');
  // #importa= senza accesso, con un link: apre l'import e lo spiega
  await p.evaluate(() => location.hash = 'importa=' + encodeURIComponent('https://www.giallozafferano.it/ricette/Pasta-e-patate.html')); await wait(200);
  ok(await p.inputValue('#implink') === 'https://www.giallozafferano.it/ricette/Pasta-e-patate.html', '#importa= apre “Nuova ricetta” con il link già scritto');
  ok(/entra con il tuo account/.test(await p.textContent('#impst')), 'senza accesso dice di entrare');
  await p.click('.sheet [data-act="closeov"]');
  // testo condiviso da Instagram (?text=)
  const cap = 'Pasta al limone\nIngredienti:\n160 g spaghetti\n1 limone\n30 g burro\nPreparazione:\nCuoci la pasta.\nManteca con burro e limone.';
  await p.goto(base.replace('index.html', 'index.html?text=' + encodeURIComponent(cap)));
  await p.waitForSelector('form[data-form="recipe"]'); await p.waitForFunction(() => document.querySelector('form[data-form="recipe"]').n.value, null, { timeout: 3000 }).catch(() => {});
  ok(await p.$eval('form[data-form="recipe"]', f => f.n.value) === 'Pasta al limone', 'testo condiviso (?text=) diventa una ricetta compilata');
  ok(await p.evaluate(() => location.search) === '', 'e l\'indirizzo torna pulito');
  await p.click('.sheet [data-act="closeov"]');
  // scorciatoie
  await p.click('.tabs [data-v="tu"]'); await p.click('[data-act="tusec"][data-v="scorciatoie"]');
  const codes = await p.$$eval('main .cpy code', a => a.map(x => x.textContent));
  ok(codes.length === 5 && codes[0] === base + '#importa=' && codes.includes(base + '#stasera'), 'scheda Siri: gli indirizzi giusti da copiare');
  await p.screenshot({ path: '/tmp/shots/siri.png', fullPage: true });
  ok(!(await overflow(p)).length, 'scheda Siri: niente esce dallo schermo');
  await p.context().close();

  // Domenica 13 dicembre: menù della settimana con anteprima
  p = await open('2026-12-13T10:00:00');
  ok(await p.isVisible('text=Settimana nuova'), 'domenica: c\'è l\'invito a confermare la settimana');
  await p.click('main [data-act="plan"]'); ok(await p.isVisible('.sheet .plan'), 'si apre l\'anteprima della settimana');
  st = await S(p); const before = st.week.dinners.map(d => d.rid);
  const nmA = await p.evaluate(() => document.querySelector('.sheet .plan li .link').textContent);
  const restA = await p.evaluate(() => [...document.querySelectorAll('.sheet .plan li .link')].slice(1).map(x => x.textContent).join('|'));
  await p.click('.sheet [data-act="planlock"][data-i="0"]'); await p.click('.sheet [data-act="planroll"]');
  let now = await p.evaluate(() => [...document.querySelectorAll('.sheet .plan li')].map(li => (li.querySelector('.link') || {}).textContent));
  const nm0 = await p.evaluate(() => document.querySelector('.sheet .plan li .link').textContent);
  ok(await p.getAttribute('.sheet [data-act="planlock"][data-i="0"]', 'aria-pressed') === 'true' && nm0 === nmA, 'il piatto bloccato resta uguale dopo “Rimescola”: ' + nm0);
  ok(now.slice(1).join('|') !== restA, 'gli altri cambiano');
  ok(await p.isDisabled('.sheet [data-act="planswap"][data-i="0"]'), 'e non si può cambiare');
  await p.screenshot({ path: '/tmp/shots/piano.png' });
  ok(!(await overflow(p)).length, 'anteprima: niente esce dallo schermo');
  await p.click('.sheet [data-act="closeov"]');
  st = await S(p); ok(JSON.stringify(st.week.dinners.map(d => d.rid)) === JSON.stringify(before), 'Annulla rimette il menù di prima');
  await p.click('main [data-act="plan"]'); await p.click('.sheet [data-act="planswap"][data-i="2"]'); await p.click('.sheet [data-act="planok"]');
  st = await S(p); ok(st.week.ok === 1 && st.week.dinners[2].rid !== before[2], 'Conferma salva il menù cambiato');
  ok(await p.evaluate(() => location.hash) === '#spesa' && await p.isVisible('text=Spesa grande · domenica'), 'e porta alla spesa grande');
  await p.click('.tabs [data-v="oggi"]'); ok(!(await p.isVisible('text=Settimana nuova')), 'confermata, l\'invito sparisce');
  await p.click('.tabs [data-v="settimana"]'); ok(await p.isVisible('main [data-act="plan"]'), 'l\'anteprima si apre anche dalla Settimana');
  await p.context().close();

  // Sabato: giorno di pianificazione; iPhone SE per lo spazio
  p = await open('2026-12-19T11:00:00', 'iPhone SE');
  ok(await p.isVisible('main [data-act="plan"]:has-text("Guarda e conferma")'), 'sabato: “Guarda e conferma” il menù di domani');
  await p.click('#fab'); await p.click('[data-act="qsec"][data-v="spesa"]');
  ok(!(await overflow(p)).length, 'iPhone SE: il foglio + sta nello schermo');
  await p.click('.sheet [data-act="closeov"]'); await p.click('main [data-act="plan"]');
  ok(!(await overflow(p)).length, 'iPhone SE: l\'anteprima sta nello schermo');
  // foto dal +: porta al frigo
  await p.click('.sheet [data-act="closeov"]'); await p.click('#fab'); await p.click('[data-act="qsec"][data-v="frigo"]');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('[data-act="qphoto"][data-v="frrcpt"]')]);
  ok(!!fc && await p.$('#frst') !== null, '“Foto dello scontrino” dal + apre la fotocamera nel frigo');
  await p.context().close();

  ok(errs.length === 0, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close();
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
