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
console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
