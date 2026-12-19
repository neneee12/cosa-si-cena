// Lettura delle ricette dal testo (foto di libri e quaderni, siti, Instagram): node test/test-parser.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
const parseText = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return parseText')();
const C = require('./casi-ricette.js'); let fail = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
const P = k => { const r = parseText(C[k]).d; return { t: r.nome, m: r.minuti, i: r.ingredienti.split('\n'), s: r.passi.split('\n') } };
let r = P('libro');
ok(r.t === 'Pasta alla norma', 'libro: il titolo salta il numero di pagina');
ok(r.s.length === 4 && /dorate\.$/.test(r.s[0]), 'libro: le frasi spezzate su più righe tornano un passo solo');
ok(r.i.includes('160 g spaghetti') && r.i.includes('1 melanzane') && !r.i.some(x => /^q\.?b/i.test(x)), 'libro: quantità dopo il nome, “q.b.” sulla riga dopo');
r = P('quaderno');
ok(r.s.length === 3 && /spumose\.$/.test(r.s[0]), 'quaderno: passi numerati su più righe');
ok(r.i.includes('37,5 g zucchero') && r.i.includes('1 uova'), 'quaderno: “Dosi per 8” è l’intestazione, lo zucchero con i grammi resta, i pezzi si arrotondano');
r = P('sito'); ok(r.i.includes('40 g parmigiano grattugiato') && r.m === 35, 'sito: “grattugiato” a capo resta con il parmigiano');
r = P('insta'); ok(r.t === 'Pasta al limone cremosa' && r.m === 15 && r.s.length === 3, 'Instagram: titolo pulito e “pronta in 15 minuti”');
r = P('english'); ok(r.i.includes('0,5 bar. latte di cocco'), 'inglese: coconut milk → latte di cocco');
r = P('fase1'); ok(r.i.includes('160 g spaghetti') && r.s.length === 2, 'il caso semplice di sempre');
console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
