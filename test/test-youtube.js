// Ricette dai video di YouTube, senza rete e senza chiave: node test/test-youtube.js (serve Node 22.18 o più nuovo, che legge i .ts)
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
const PX = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return {fromVideo:fromVideo,videoTitle:videoTitle}')();
const C = require('./casi-video.js'); let fail = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
(async () => {
  const Y = await import('../supabase/functions/leggi-ricetta/youtube.ts');
  const id = s => Y.videoId(new URL(s));
  ok(['https://www.youtube.com/watch?v=JfBegWaOGRE&pp=x', 'https://youtu.be/JfBegWaOGRE?si=abc', 'https://m.youtube.com/shorts/JfBegWaOGRE?feature=share', 'https://youtube.com/live/JfBegWaOGRE'].every(u => id(u) === 'JfBegWaOGRE'), 'riconosce i link: normale, corto, Shorts, diretta');
  ok(id('https://www.youtube.com/@canale') === null && id('https://www.youtube.com/watch?v=<script>') === null, 'canale o codice strano: non è un video');
  ok(id('https://www.giallozafferano.it/x') === '' && id('https://youtube.com.evil.it/watch?v=JfBegWaOGRE') === '', 'gli altri siti restano come prima');
  ok(Y.recipeLinks(C.churros.text)[0] === 'https://ricette.giallozafferano.it/Churros-golosi.html', 'trova il link alla ricetta scritta');
  ok(!Y.recipeLinks(C.soloIng.text).length && !Y.recipeLinks(C.soloLink.text).length, 'social, negozi e canali non sono ricette');

  const V = k => { const r = PX.fromVideo(C[k]); return r && { ...r.d, i: r.d.ingredienti.split('\n'), s: r.d.passi.split('\n').filter(Boolean) } };
  const show = (k, r) => console.log('     ' + k + ': ' + JSON.stringify(r && [r.nome, r.i, r.s]));
  let r = V('tazza'); show('tazza', r);
  ok(/^Nutella mugcake/.test(r.nome) && r.i.some(x => /farina/.test(x)) && r.i.some(x => /uov/.test(x)), 'titolo e ingredienti anche con “I N G R E D I E N T I”');
  ok(r.s.length === 3 && /microonde/.test(r.s[2]) && !/sapere/.test(r.passi), 'passi senza saluti e hashtag');
  r = V('medaglioni'); show('medaglioni', r);
  ok(r.i.some(x => /50 g formaggio/.test(x)) && r.i.length <= 6 && /^Appiattisci/.test(r.s[0]) && r.s.length >= 3, 'procedimento senza titolo: non finisce negli ingredienti');
  r = V('soloIng'); show('soloIng', r);
  ok(r.i.some(x => /tonno/.test(x)) && r.i.some(x => /350 g pasta/.test(x)), 'solo ingredienti: ci sono');
  ok(!r.s.length && !/video|commento|amici|canale/i.test(r.ingredienti + r.passi), 'solo ingredienti: inviti e saluti non diventano passi');
  r = V('churros'); show('churros', r);
  ok(r.i.some(x => /150 g farina/.test(x)) && !r.s.length && !/social|sito|video/i.test(r.ingredienti + r.passi), 'GialloZafferano: ingredienti giusti, niente pubblicità');
  ok(V('vuota') === null && V('soloLink') === null, 'descrizione vuota o solo link: lo dice, non inventa');
  ok(PX.videoTitle(C.vuota.name) === 'Crepes con solo due ingredienti', 'titolo senza hashtag e faccine: ' + PX.videoTitle(C.vuota.name));

  // Il servizio leggi-ricetta con Google e i siti finti.
  let handler, key = 'chiave-finta', asked = [], page = '';
  globalThis.Deno = { env: { get: k => k === 'YOUTUBE_API_KEY' ? key : undefined }, serve: h => { handler = h } };
  const SN = { JfBegWaOGRE: C.tazza, CHURROSxxxx: C.churros };
  globalThis.fetch = async (u, o) => { u = String(u); asked.push([u, o]);
    if (u.startsWith('https://www.googleapis.com/')) { const c = SN[new URL(u).searchParams.get('id')]; return Response.json({ items: c ? [{ snippet: { title: c.name, description: c.text } }] : [] }) }
    return new Response(page, { headers: { 'content-type': 'text/html' } }) };
  await import('../supabase/functions/leggi-ricetta/index.ts');
  const call = async url => { asked = []; const r = await handler(new Request('https://x/', { method: 'POST', body: JSON.stringify({ url }) })); return { st: r.status, ...(await r.json()) } };
  let a = await call('https://youtu.be/JfBegWaOGRE');
  ok(a.kind === 'video' && a.url === 'https://www.youtube.com/watch?v=JfBegWaOGRE' && /farina/.test(a.text) && asked.length === 1, 'servizio: titolo e descrizione con una sola richiesta a Google');
  ok(!asked[0][0].includes(key) && asked[0][1].headers['X-Goog-Api-Key'] === key && !JSON.stringify(a).includes(key), 'servizio: la chiave non sta negli indirizzi né nella risposta');
  page = '<title>Churros</title><script type="application/ld+json">' + JSON.stringify({ '@type': 'Recipe', name: 'Churros', recipeIngredient: ['Acqua 250 g', 'Farina 150 g'], recipeInstructions: ['Scaldate l’acqua.', 'Friggete.'], recipeYield: '4' }) + '</script>';
  a = await call('https://www.youtube.com/watch?v=CHURROSxxxx');
  ok(a.kind === 'recipe' && a.steps.length === 2 && /CHURROS/.test(a.video) && /giallozafferano/.test(a.url), 'servizio: segue il link alla ricetta scritta e ricorda il video');
  page = '<html>niente</html>'; a = await call('https://www.youtube.com/watch?v=CHURROSxxxx');
  ok(a.kind === 'video', 'servizio: se il sito non ha la ricetta resta la descrizione');
  a = await call('https://youtu.be/AAAAAAAAAAA'); ok(a.st === 404 && /privato/.test(a.error), 'servizio: video che non c’è');
  key = undefined; a = await call('https://youtu.be/JfBegWaOGRE'); ok(a.st === 503 && !asked.length && /non è ancora attiva/.test(a.error), 'servizio: senza chiave lo dice');
  page = '<title>Blog</title><p>Una pagina qualsiasi</p>'; a = await call('https://www.esempio.it/ricetta'); ok(a.kind === 'text' && a.name === 'Blog', 'servizio: gli altri siti come prima');
  console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
})();
