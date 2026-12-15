// Uso: metti in raw/ le schermate dell'app larghe 744 px (es. tagliate dalle immagini App Store o scattate a 412 px x DPR), poi: node compose.js → out/.
// Immagini per Google Play: 1080x1920 (9:16), cornice Android, titoli in italiano; più grafica in primo piano 1024x500 e icona 512.
const { chromium } = require('playwright'); const fs = require('fs');
const S = [
 ['1_oggi','Stasera','La cena di stasera è <em>già decisa</em>','Chi cucina, a che ora iniziare, e la notifica arriva quando serve.','#74d3bd'],
 ['widget','Sulla Home','Stasera, <em>già sotto gli occhi</em>','Il widget con il piatto e l\'ora. E un avviso quando è ora di cominciare.','#f2cd76'],
 ['3_piano','Settimana','Il menù della settimana <em>con un tocco</em>','Blocca i piatti che ti piacciono, rimescola gli altri. La spesa si fa da sola.','#b3a8f2'],
 ['4_spesa','Spesa','La spesa, già <em>in ordine di corsia</em>','Si spunta insieme, da due telefoni, in tempo reale.','#74d3bd'],
 ['2_adesso','Adesso','Cosa cucino <em>con quello che ho?</em>','Idee in base al frigo, al tempo che hai e alla stagione.','#f2cd76'],
 ['5_frigo','Frigo','Il frigo si riempie <em>con una foto</em>','Scontrino o codice a barre. E gli avanzi non si dimenticano più.','#ef9a86'],
 ['6_import','Ricette','Condividi una ricetta <em>e si compila da sola</em>','Da un sito, da Instagram o da una foto: Condividi → Cosa si cena.','#f2cd76'],
 ['7_cook','In cucina','Cucina <em>passo passo</em>','Testo grande, timer, lettura ad alta voce e schermo sempre acceso.','#b3a8f2'],
];
const b64 = f => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
const SB = `<div class=sb><span>18:40</span><span class=r><svg width="34" height="34" viewBox="0 0 24 24"><path d="M12 20 1.5 8.5a15 15 0 0 1 21 0z" fill="#fff"/></svg><svg width="30" height="34" viewBox="0 0 24 24"><path d="M2 22 22 2v20z" fill="#fff"/></svg><svg width="20" height="36" viewBox="0 0 12 22"><rect x="0" y="2" width="12" height="20" rx="2.5" fill="#fff"/><rect x="3.5" y="0" width="5" height="3" rx="1" fill="#fff"/></svg></span></div>`;
function home() {
  return `<div class=home><div class=clk>18:40</div><div class=dt>martedì 15 dicembre</div>
   <div class=wg><div class=wtop><span class=wl>STASERA · A TAVOLA ALLE 20:30</span><span class=wb>+ Spesa</span></div>
    <div class=wp>Curry di ceci e spinaci con riso</div><div class=wr>Inizia alle 20:00 · 30 min · Marta</div><div class=wd>Domani: Pasta al limone</div></div>
   <div class=nt><div class=nh><span class=ni>🍲</span> Cosa si cena · adesso</div><div class=ntt>È ora di cominciare</div><div class=nb>Curry di ceci e spinaci con riso: 30 minuti, a tavola alle 20:30.</div></div>
   <div class=nt><div class=nh><span class=ni>🍲</span> Cosa si cena · 16:00</div><div class=ntt>Stasera: Curry di ceci e spinaci con riso</div><div class=nb>Cucina Marta. Si comincia alle 20:00 per mangiare alle 20:30.</div></div>
   <div class=apps>${['#74d3bd','#f2cd76','#b3a8f2','#ef9a86'].map(c => `<i style="background:${c}"></i>`).join('')}</div></div>`;
}
(async () => {
  const br = await chromium.launch(); const p = await br.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  fs.mkdirSync('out', { recursive: true });
  const css = `*{box-sizing:border-box;margin:0}body{width:1080px;height:1920px;overflow:hidden;font-family:Inter,sans-serif;color:#f6f3ff;position:relative}
  .txt{position:absolute;left:90px;right:90px;top:110px}.k{font:600 32px Inter;letter-spacing:.14em;text-transform:uppercase;margin-bottom:26px}
  h1{font:700 80px/1.06 'Inter Display',Inter;letter-spacing:-.02em}p{font:400 36px/1.34 Inter;color:#c9c2e0;margin-top:26px}
  .ph{position:absolute;left:50%;transform:translateX(-50%);top:640px;width:780px;padding:18px;border-radius:70px;background:#0b0a10;box-shadow:0 0 0 4px #3a3450,0 50px 110px rgba(0,0,0,.55)}
  .sc{position:relative;border-radius:54px;overflow:hidden;height:1500px}
  .sb{height:74px;display:flex;align-items:center;justify-content:space-between;padding:6px 52px 0 56px;font:600 30px Inter;color:#fff}.sb .r{display:flex;gap:12px;align-items:center}
  .cam{position:absolute;top:22px;left:50%;transform:translateX(-50%);width:34px;height:34px;border-radius:50%;background:#000}
  .sc img{display:block;width:744px}
  .home{padding:40px 36px;height:100%;background:radial-gradient(700px 600px at 80% 10%,#4b3f7a,transparent 70%),linear-gradient(160deg,#2d2648,#141120)}
  .clk{font:300 150px/1 'Inter Display';margin-top:40px}.dt{font:500 32px Inter;color:#d8d2ee;margin:14px 0 50px 6px}
  .wg{border-radius:40px;padding:34px;background:linear-gradient(315deg,#231e33,#3b3262);box-shadow:0 20px 50px rgba(0,0,0,.4)}
  .wtop{display:flex;justify-content:space-between;align-items:center}.wl{font:700 22px Inter;letter-spacing:.06em;color:#74d3bd}.wb{background:#74d3bd;color:#231e33;font:700 24px Inter;padding:8px 20px;border-radius:22px}
  .wp{font:700 46px/1.15 Inter;margin-top:16px}.wr{font:500 30px Inter;color:#f2cd76;margin-top:8px}.wd{font:500 26px Inter;color:#b3a8f2;margin-top:16px}
  .nt{margin-top:28px;border-radius:34px;padding:26px 30px;background:rgba(246,243,255,.93);color:#231e33}.nh{font:500 24px Inter;color:#5b5470;display:flex;align-items:center;gap:10px}.ni{font-size:26px}
  .ntt{font:700 32px Inter;margin-top:10px}.nb{font:400 28px/1.3 Inter;margin-top:6px;color:#3b3550}
  .apps{position:absolute;bottom:60px;left:0;right:0;display:flex;justify-content:center;gap:56px}.apps i{width:110px;height:110px;border-radius:50%;opacity:.85}`;
  for (const [f, kick, title, sub, acc] of S) {
    const inner = f === 'widget' ? home() : SB + `<img src="${b64('raw/' + f + '.png')}">`;
    const top = f === 'widget' ? '' : 'background:#1c1829';
    await p.setContent(`<!doctype html><html><head><style>${css}
      body{background:radial-gradient(900px 800px at 85% 6%, ${acc}33, transparent 70%),radial-gradient(1000px 900px at 0% 100%, #b3a8f222, transparent 70%),#1c1829}
      .k{color:${acc}} h1 em{font-style:normal;color:${acc}}</style></head><body>
      <div class=txt><div class=k>${kick}</div><h1>${title}</h1><p>${sub}</p></div>
      <div class=ph><div class=sc style="${top}">${inner}<div class=cam></div></div></div></body></html>`);
    await p.waitForTimeout(150); await p.screenshot({ path: 'out/' + f + '.png' });
  }
  // grafica in primo piano 1024x500
  await p.setViewportSize({ width: 1024, height: 500 });
  await p.setContent(`<!doctype html><html><head><style>*{margin:0;box-sizing:border-box}body{width:1024px;height:500px;overflow:hidden;font-family:Inter;color:#f6f3ff;
    background:radial-gradient(600px 500px at 85% 20%,#74d3bd30,transparent 70%),radial-gradient(700px 500px at 10% 100%,#b3a8f22a,transparent 70%),#1c1829;display:flex;align-items:center;gap:56px;padding:0 80px}
    img{width:270px;height:270px;border-radius:64px;box-shadow:0 30px 70px rgba(0,0,0,.5)}h1{font:700 76px/1 'Inter Display'}p{font:400 34px/1.3 Inter;color:#c9c2e0;margin-top:20px}em{font-style:normal;color:#74d3bd}</style></head>
    <body><img src="${b64('/home/user/repo/icons/icon-512.png')}"><div><h1>Cosa si cena</h1><p>Il menù della settimana, la spesa e la cena di stasera. <em>In due, senza pensarci.</em></p></div></body></html>`);
  await p.waitForTimeout(150); await p.screenshot({ path: 'out/grafica-1024x500.png' });
  await br.close();
})();
