// Più foto insieme: pagine della stessa ricetta, scontrino in più pezzi, più prodotti. La lettura (Vision) è finta; i codici a barre sono veri.
const { chromium, devices } = require(process.env.PW || 'playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const F = require('./fake-supabase.js');
const root = path.resolve(__dirname, '..');
const APP = '/' + (process.env.APPDIR || 'v4') + '/index.html';
const types = { '.html':'text/html', '.js':'text/javascript', '.css':'text/css', '.png':'image/png', '.wasm':'application/wasm' };
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
// 1) unire le pagine (solo testo)
const src = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const PX = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return {joinPages:joinPages,parseText:parseText}')();
const P1 = 'Torta di pere\nIngredienti per 2 persone:\n200 g farina\n2 uova\n3 pere\n12';
const P2 = 'Preparazione:\n1. Sbattere le uova con la farina.\n2. Tagliare le pere e unirle\n13', P3 = 'all\'impasto con delicatezza.\n3. Cuocere in forno per 40 minuti.\n14';
const passi = t => PX.parseText(t).d.passi.split('\n');
let j = PX.joinPages([P1, P2, P3]);
ok(!/^1[234]$/m.test(j) && passi(j).length === 3 && /unirle all'impasto con delicatezza/.test(passi(j)[1]), 'la frase che continua nella pagina dopo resta un passo solo, senza numeri di pagina');
ok(PX.joinPages([P2, P1]).startsWith('Torta di pere'), 'foto in disordine: la pagina con gli ingredienti va per prima');
ok(PX.joinPages(['Budino\nUn dolce antico', 'Ingredienti:\n1 l latte']).startsWith('Budino'), 'la pagina col solo titolo resta prima degli ingredienti');
ok(/2\. Unire[^]*3\. Cuocere/.test(PX.joinPages([P1, '3. Cuocere in forno.\n4. Servire.', '1. Sbattere le uova.\n2. Unire le pere.'])), 'pagine di soli passi: in ordine di numero');
const S1 = '19:42\nTorta di pere\nIngredienti:\n200 g farina\n2 uova\n3 pere mature\n1 bustina di lievito', S2 = '19:43\n2 uova\n3 pere mature\n1 bustina di lievito\nPreparazione:\nMescolare tutto e cuocere per 40 minuti.';
j = PX.joinPages([S1, S2]);
ok(j.match(/3 pere mature/g).length === 1 && !/19:43/.test(j) && /Mescolare/.test(j), 'due schermate che si sovrappongono: le righe ripetute una volta sola');
ok(PX.joinPages([P1, 'Preparazione:\nCuocere.']).split('\n').length === 7, 'pagine diverse: non si perde niente');

const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0]));
  fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return } r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d) }) });
const NATIVE = `window.__q=[];window.Capacitor={isNativePlatform:()=>true,isPluginAvailable:n=>n==="LeggiTesto",Plugins:{LeggiTesto:{leggi:()=>{const x=window.__q.shift();window.__st=(window.__st||[]).concat((document.querySelector('#impst')||{}).textContent||(document.querySelector('#frst')||{}).textContent);return x==='ERR'?Promise.reject(new Error('rotta')):Promise.resolve(typeof x==='string'?{text:x,confidence:92}:x)}}}};`;
const ean = code => { const c = document.createElement('canvas'); c.width = 900; c.height = 400; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 900, 400); g.fillStyle = '#111';
  if (code) { const L = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'], G = L.map(x => [...x].map(b => b === '1' ? '0' : '1').reverse().join('')), R = L.map(x => [...x].map(b => b === '1' ? '0' : '1').join(''));
    const P = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'][+code[0]]; let b = '101'; for (let i = 1; i <= 6; i++) b += (P[i - 1] === 'L' ? L : G)[+code[i]]; b += '01010'; for (let i = 7; i <= 12; i++) b += R[+code[i]]; b += '101';
    [...b].forEach((x, i) => { if (x === '1') g.fillRect(120 + i * 6, 100, 6, 150) }) }
  return c.toDataURL('image/png').split(',')[1] };
(async () => {
  await new Promise(r => srv.listen(8797, r));
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }), errs = [];
  const ctx = await browser.newContext({ ...devices['iPhone 13'] });
  await ctx.exposeFunction('fakeDb', async s => JSON.stringify(await F.handle(JSON.parse(s)))); await ctx.addInitScript(F.FAKE); await ctx.addInitScript(NATIVE); await ctx.addInitScript(() => { try { localStorage.setItem('cosasicena.welcomed', '1') } catch (e) {} });
  await ctx.route('https://world.openfoodfacts.org/**', r => { const u = r.request().url(); r.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(/8001234567897/.test(u) ? { status: 1, product: { product_name_it: 'Yogurt greco', quantity: '500 g' } } : /8000000000002/.test(u) ? { status: 1, product: { product_name_it: 'Latte intero', quantity: '1 l' } } : { status: 0 }) }) });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8797' + APP); const loc = await p.$('[data-auth="local"]'); if (loc) await loc.click();
  const shot = async n => { if (process.env.SHOTS) { await p.evaluate(() => { document.querySelector('#toast').innerHTML = '' }); await p.waitForTimeout(400); await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png' }) } };
  const pic = async code => Buffer.from(await p.evaluate(ean, code || ''), 'base64');
  const files = async (...codes) => { const o = []; for (const [i, c] of codes.entries()) o.push({ name: i + '.png', mimeType: 'image/png', buffer: await pic(c) }); return o };
  const q = a => p.evaluate(a => { window.__q = a; window.__st = [] }, a);
  const form = () => p.evaluate(() => { const f = document.querySelector('form[data-form="recipe"]'); return { n: f.n.value, i: f.i.value, s: f.s.value } });
  const again = async () => { await p.click('.sheet [data-act="closeov"]'); await p.click('[data-act="newrecipe"]'); await p.click('[data-act="imptab"][data-v="foto"]') };
  // 2) ricetta in tre foto
  await p.click('.tabs [data-v="ricette"]'); await p.click('[data-act="newrecipe"]'); await p.click('[data-act="imptab"][data-v="foto"]'); await shot('ricetta-scelta');
  await q([P2, P1, P3]); await p.setInputFiles('#impocr', await files(0, 0, 0)); await p.waitForSelector('#impc.done');
  let f = await form(); ok(f.n === 'Torta di pere' && f.i.split('\n').length === 3 && f.s.split('\n').length === 3, 'ricetta in tre foto: una sola ricetta con nome, 3 ingredienti e 3 passi');
  ok((await p.evaluate(() => window.__st)).join('|') === 'Leggo la foto 1 di 3... 30%|Leggo la foto 2 di 3... 30%|Leggo la foto 3 di 3... 30%', 'dice a che foto è arrivato'); await shot('ricetta-fatta');
  await again(); await q([P1, 'ERR', 'ERR', P2]); await p.setInputFiles('#impocr', await files(0, 0, 0)); await p.waitForSelector('#impc.done');
  ok(/La foto 2 non si legge bene: l'ho saltata/.test(await p.textContent('#impok')) && /200 g farina/.test((await form()).i), 'una foto rovinata si salta, le altre si leggono, e lo dice');
  await again(); await q(Array(9).fill(P1)); await p.setInputFiles('#impocr', await files(...Array(9).fill(0))); await p.waitForSelector('#impc.done');
  ok(/al massimo 8 foto/.test(await p.textContent('#impok')) && await p.evaluate(() => window.__q.length) === 1, 'più di 8 foto: legge le prime 8 e lo dice');
  await again(); await q(['', '']); await p.setInputFiles('#impocr', await files(0, 0)); await p.waitForFunction(() => /non vedo abbastanza testo/.test(document.querySelector('#impst').textContent)); ok(true, 'nessuna foto leggibile: lo dice');
  await p.click('.sheet [data-act="closeov"]');
  // 3) scontrino in due foto, con una riga in comune
  await p.click('.tabs [data-v="spesa"]'); await p.click('[data-act="shopsec"][data-v="frigo"]'); await shot('frigo');
  await q(['SPINACI 450G 1,99\nMOZZARELLA 0,99', 'MOZZARELLA 0,99\nPARMIGIANO 3,10\nTOTALE 6,08']); await p.setInputFiles('#frrcpt', await files(0, 0)); await p.waitForSelector('.sheet [data-act="rcsave"]');
  const names = () => p.$$eval('.sheet [data-chg="rcname"]', e => e.map(x => x.value).join());
  ok(await names() === 'spinaci,mozzarella,parmigiano', 'scontrino in due foto: un elenco solo, senza doppioni'); await p.click('.sheet [data-act="closeov"]');
  // 4) più prodotti
  await q(['scade 12/03/2099 ma no', 'DA CONSUMARSI ENTRO IL 12/03/2030']); await p.setInputFiles('#frprod', await files('8001234567897', '', '8000000000002')); await p.waitForSelector('.sheet [data-act="rcsave"]', { timeout: 30000 });
  ok(await names() === 'yogurt greco,latte intero' && /Nella foto 2 non ho riconosciuto/.test(await p.textContent('.sheet')) && /scade/.test(await p.textContent('.sheet')), 'tre foto di prodotti: due riconosciuti con la scadenza, e dice quale manca'); await shot('prodotti');
  await p.click('.sheet [data-act="rcsave"]'); await p.waitForTimeout(200);
  const fr = await p.evaluate(() => JSON.parse(localStorage.getItem('cosasicena.v1')).fridge);
  ok(fr.some(x => x.n === 'latte intero' && x.q === '1 l' && x.exp === '2030-03-12') && fr.some(x => x.n === 'yogurt greco' && x.q === '500 g'), 'nel frigo con quantità e scadenza');
  ok(!errs.length, 'nessun errore JavaScript' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await browser.close(); srv.close(); console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
