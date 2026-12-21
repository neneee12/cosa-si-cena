// Lettura delle ricette dal testo (foto di libri e quaderni, siti, Instagram): node test/test-parser.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
const PX = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return {parseText:parseText,fromStructured:fromStructured,cleanTitle:cleanTitle}')();
const parseText = PX.parseText;
const C = require('./casi-ricette.js'); let fail = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
const P = k => { const r = parseText(C[k]).d; return { t: r.nome, m: r.minuti, i: r.ingredienti.split('\n'), s: r.passi.split('\n') } };
let r = P('libro');
ok(r.t === 'Pasta alla norma', 'libro: il titolo salta il numero di pagina');
ok(r.s.length === 4 && /dorate\.$/.test(r.s[0]), 'libro: le frasi spezzate su più righe tornano un passo solo');
ok(r.i.includes('160 g spaghetti') && r.i.includes('1 melanzane') && !r.i.some(x => /^q\.?b/i.test(x)), 'libro: quantità dopo il nome, “q.b.” sulla riga dopo');
r = P('quaderno');
ok(r.s.length === 3 && /spumose\.$/.test(r.s[0]), 'quaderno: passi numerati su più righe');
ok(r.i.includes('40 g zucchero') && r.i.includes('1 uova'), 'quaderno: “Dosi per 8” è l’intestazione, lo zucchero con i grammi resta, i pezzi si arrotondano');
r = P('sito'); ok(r.i.includes('40 g parmigiano grattugiato') && r.m === 35, 'sito: “grattugiato” a capo resta con il parmigiano');
r = P('insta'); ok(r.t === 'Pasta al limone cremosa' && r.m === 15 && r.s.length === 3, 'Instagram: titolo pulito e “pronta in 15 minuti”');
r = P('english'); ok(r.i.includes('0,5 bar. latte di cocco'), 'inglese: coconut milk → latte di cocco');
r = P('fase1'); ok(r.i.includes('160 g spaghetti') && r.s.length === 2, 'il caso semplice di sempre');
const carb = PX.fromStructured({kind:'recipe',name:'Carbonara: ricetta originale cremosissima passo passo',url:'https://blog.giallozafferano.it/dulcisinforno/spaghetti-alla-carbonara/',yield:'2',minutes:25,
  ingredients:['200 g Spaghetti','140 g Guanciale','100 g Pecorino romano','5 Tuorli',' . Pepe nero in grani'],
  steps:['Come fare la carbonara cremosa e perfetta? Oggi vi svelo tutti i miei segreti.','Tagliate il guanciale a listarelle e rosolatelo in padella senza olio per 10 minuti.','In una ciotola sbattete i tuorli con il pecorino e abbondante pepe.','Cuocete gli spaghetti in acqua salata per 9 minuti.','Scolate la pasta, unitela al guanciale e poi alla crema di uova fuori dal fuoco. La carbonara è pronta!','Se volete potete usare la pancetta. Fatemi sapere nei commenti!','Spero di avervi incuriosito, a presto.']}).d;
ok(carb.nome === 'Carbonara', 'link carbonara: nome senza “ricetta originale… passo passo” e senza link');
ok(carb.tipo === 'pasta', 'link carbonara: è un piatto di pasta');
ok(!/(^|\n)\s*[.;]/.test(carb.ingredienti), 'link carbonara: niente “. pepe nero”');
ok(!/2,5/.test(carb.ingredienti), 'link carbonara: niente mezzi tuorli');
const cs = carb.passi.split('\n'); ok(cs.length === 4 && /^Tagliate/.test(cs[0]) && !/commenti|Spero|segreti/.test(carb.passi), 'link carbonara: via presentazione, consigli e saluti ('+cs.length+' passi)');
// Pagine vere dei siti (dati letti il 19/12/2026) e foto di prova di Agnese.
const LK = require('./casi-link.json'), LT = require('./casi-link-testo.json'), FT = require('./casi-foto.js');
const S = k => PX.fromStructured(LK[k]).d, Tx = k => PX.parseText(LT[k].text + '\n' + LT[k].url).d;
let d = S('torta-susy'); ok(d.nome === 'Torta di mele della nonna' && d.passi.split('\n').length === 8 && /^Preriscaldo/.test(d.passi), 'blog torta: nome senza “soffice e facile”, 8 passi staccati');
d = S('carbonara-gz'); ok(!/\s\d{1,2}\s*[.,]/.test(d.passi) && /tagliatelo prima a fette e poi/.test(d.passi) && !/dop/i.test(d.ingredienti), 'GialloZafferano: via i numeri delle foto nei passi e “DOP”');
d = S('pasta-patate-benedetta'); ok(/1 cucch\. concentrato di pomodoro|0,5 cucch\. concentrato/.test(d.ingredienti) && !/è pronta per|fatemi/i.test(d.passi), 'Benedetta: “1 cucchiaio raso” letto, via i saluti finali');
d = S('risotto-dissapore'); ok(d.tipo === 'riso' && !d.carne, 'risotto col brodo di carne: non è “carne”');
d = Tx('risotto-linkiesta'); ok(d.nome === 'Risotto alla milanese' && d.passi.split('\n').length === 7 && !/Franciacorta|Share|Abbonati/.test(d.passi), 'Linkiesta: nome pulito, si ferma prima di vino, Condividi e abbonamenti');
d = Tx('risotto-scatti'); ok(/^Risotto alla milanese/.test(d.nome) && d.passi.split('\n').length === 2 && /665 ml brodo/.test(d.ingredienti) && /17 g burro/.test(d.ingredienti) && d.minuti >= 30, 'Scatti di Gusto: niente firma e articoli correlati, “2-3 litri”, grammi tondi');
d = PX.parseText(FT.libro).d; ok(d.ingredienti.split('\n').length === 6 && /100 g burro$/m.test(d.ingredienti) && /^Spezzettate/.test(d.passi) && !/0,5 spezzettate|cal/.test(d.ingredienti), 'libro: ingredienti separati da • e passi “1 Spezzettate”');
d = PX.parseText(FT.mano).d; ok(d.nome === 'Terrina di frutta e farina di mandorle' && /^frutta$/m.test(d.ingredienti) && d.passi.split('\n').length === 2 && /^Unire/.test(d.passi), 'quaderno senza intestazioni: ingredienti fino al primo “Unire”, poi i passi');
d = S('carbonara-cucchiaio'); ok(/^Per prima cosa pulite/.test(d.passi) && d.passi.split('\n').length === 4, 'Cucchiaio: “Ecco come preparare…:” non fa perdere il primo passo');
// Foto (tesseract): pagine su due colonne, elenchi di seguito, schermate del telefono.
const N4 = k => parseText(C[k]);
r = P('colonna');
ok(r.t === 'Orecchiette porri e salsiccia' && r.s.length === 3 && !/86/.test(r.s[2]), 'foto, colonna: nome e tre passi, senza numero di pagina');
ok(r.i.join() === '160 g orecchiette,2 porri,125 g salsiccia,20 g burro,0,5 bicchiere vino bianco,30 g pecorino', 'foto, colonna: ingredienti senza pallini, tempo e macchie');
ok(N4('colonna').notes.some(n => /½/.test(n)), 'foto, colonna: avvisa che il mezzo bicchiere va controllato');
r = P('seguito');
ok(r.t === 'Orecchiette porri e salsiccia' && r.i.join() === '160 g orecchiette,2 porri,125 g salsiccia,20 g burro,30 g pecorino', 'foto, elenco di seguito dopo “Per 4 persone”');
ok(r.s.length === 4 && /^Fateli stufare .* 12 minuti\. \| 12$/.test(r.s[1]), 'foto, paragrafo: un passo per frase, non per riga');
r = P('rovescio');
ok(r.i.join() === '400 g zucca,125 g ricotta,1 uova,40 g parmigiano,10 g burro' && r.s.length === 3 && /privatela dei semi/.test(r.s[0]), 'foto, preparazione prima degli ingredienti: “80 parmigiano” e “20 9g” sono grammi');
r = P('schermata');
ok(r.t === 'Sformato di zucca' && r.i.join() === '400 g zucca,1 uova,10 g burro' && r.s.length === 2, 'schermata: salta ora e “Indietro”, si ferma a “Il consiglio”');
// Righe con posizione → testo in ordine di lettura.
const LAY = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + src.slice(src.indexOf('function layoutText'), src.indexOf("/* Legge il testo di una foto.")) + ';return{layoutText:layoutText,tessLines:tessLines}')();
const B = (t, x, y, w) => ({ t, x0: x, x1: x + w, y0: y, y1: y + 20 });
let tx = LAY.layoutText([B('Ingredienti', 0, 0, 200), ...['zucca', 'ricotta', 'uova', 'burro'].flatMap((n, i) => [B(n, 0, 40 + i * 40, 150), B((i + 1) * 10 + ' g', 700, 42 + i * 40, 60)])]);
ok(/^zucca 10 g$/m.test(tx) && /^burro 40 g$/m.test(tx), 'tabella: nome e quantità restano sulla stessa riga');
tx = LAY.layoutText([B('Sformato di zucca al forno con ricotta', 0, 0, 900), ...[['800 g zucca', '20 g burro'], ['250 g ricotta', '10 g pepe'], ['80 g grana', '5 g sale']].flatMap((r, i) => [B(r[0], 0, 40 + i * 40, 300), B(r[1], 500, 40 + i * 40, 300)]), B('Procedimento', 0, 170, 200),
  ...[0, 1, 2].flatMap(i => [B('sinistra ' + i, 0, 210 + i * 40, 400), B('destra ' + i, 500, 210 + i * 40, 400)])]);
ok(tx.indexOf('5 g sale') < tx.indexOf('Procedimento') && tx.indexOf('sinistra 2') < tx.indexOf('destra 0'), 'ingredienti su due colonne sopra il procedimento: prima tutto l’elenco');
const W = (t, x, y) => ({ text: t, confidence: 90, bbox: { x0: x, x1: x + 60, y0: y, y1: y + 20 } });
const tl = LAY.tessLines({ blocks: [{ paragraphs: [{ lines: [{ words: [W('200', 0, 0), W('farina', 70, 2), W('Mescolate', 300, 9), W('bene', 370, 11)] }] }] }] });
ok(tl.length === 2 && tl[0].t === '200 farina' && Math.abs(tl[0].y0 - tl[1].y0) < 2, 'riga che attraversa due colonne: si divide, e la pendenza si corregge');
// Schemi delle foto vere: ricettario su due colonne, cartello della TV, sito visto dal telefono.
r = P('ricettario');
ok(r.t === 'Ravioli di zucca con burro e salvia', 'ricettario: il nome continua sulla seconda riga');
ok(r.i.join() === '100 g farina di semola di grano duro,1 uova,0,5 rametto rosmarino,200 g zucca lasciata a scolare con acqua e sale per 15 minuti,165 g spinaci lavati,17 g burro', 'ricettario: righe a capo, “I rametto” = 1, niente quantità da sole (' + r.i.join() + ')');
ok(r.s.length === 4 && !/Accessori|Kcal/.test(r.s.join()) && /vel 4\./.test(r.s.join()), 'ricettario: niente accessori né calorie, “vel. 4” non spezza il passo');
r = P('cartello');
ok(r.t === 'Farfalle al salmone' && r.i.join() === '320 g farfalle,100 g salmone affumicato,1 cipolla,1 bar. pomodorini di collina,concentrato pomodoro,0,5 bicchiere panna' && r.s.join('') === '', 'cartello TV: solo ingredienti, nessun passo inventato (' + r.i.join() + ')');
r = P('sito_telefono');
ok(r.t === 'Ciambelle al forno' && r.i.join() === '150 g farina 00,100 g burro,4 uova' && r.s.length === 2 && /^Scaldare/.test(r.s[0]), 'sito dal telefono: nome dalle briciole, niente operatore, “della ricetta” non è un passo (' + r.i.join() + ' / ' + r.s.join(' ; ') + ')');
tx = LAY.layoutText([B('Cassata della casa con ricotta di pecora', 0, 0, 900), ...[['ripieno', 'decorare', 'bagna'], ['ricotta', 'cedro', 'liquore'], ['zucchero', 'canditi', 'acqua'], ['vaniglia', 'glassa', 'limone']].flatMap((r, i) => r.map((t, k) => B(t, k * 330, 40 + i * 30, 200))), ...Array.from({ length: 14 }, (_, i) => B('riga lunga di preparazione numero ' + i, 0, 190 + i * 30, 900))]);
ok(/ripieno\nricotta\nzucchero\nvaniglia\ndecorare/.test(tx) && tx.indexOf('limone') < tx.indexOf('numero 0'), 'tre colonne solo a metà pagina: si leggono una per una');
const BL = (ws, y) => ({ words: ws, baseline: { x0: 0, x1: 800, y0: y, y1: y } });
tx = LAY.tessLines({ blocks: [{ paragraphs: [{ lines: [BL([{ text: 'zucca', confidence: 90, bbox: { x0: 0, x1: 90, y0: 6, y1: 20 } }], 20), BL([{ text: '800', confidence: 90, bbox: { x0: 700, x1: 740, y0: 0, y1: 20 } }, { text: 'g', confidence: 90, bbox: { x0: 745, x1: 760, y0: 6, y1: 34 } }], 20)] }] }] });
ok(tx.length === 2 && tx[0].y0 === tx[1].y0, 'nome e quantità lontani: stessa riga anche se le lettere hanno altezze diverse');
console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
