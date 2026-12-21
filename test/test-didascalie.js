// Didascalie di Instagram e TikTok: node test/test-didascalie.js
// Testi riscritti da noi sul modello di quelle vere (hashtag, faccine, inviti), non copiati.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
const { parseText } = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return {parseText}')();
let fail = 0;
const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
const read = t => { const d = parseText(t).d; return { ...d, i: d.ingredienti.split('\n').filter(Boolean), s: d.passi.split('\n').filter(Boolean) } };

let r = read(`🎄 STELLA DI SFOGLIA AL CIOCCOLATO

Un dolce che piace a tutti! 😍

📝 INGREDIENTI:

* 2 rotoli di pasta sfoglia
* 150 g di crema al cioccolato
* Zuccherini q.b.

🎅 Provala anche tu: sarà un successo!

#stella #dolci RicetteDiNatale DolciFacili`);
ok(r.nome === 'Stella di sfoglia al cioccolato' && r.i.length === 3, 'inviti e hashtag non diventano ingredienti: ' + r.i.join(', '));

r = read(`🎃 Se ti piace la zucca, prova questa!

✨ Ingredienti per 2 persone:
• 400 g di zucca
• 80 g di brie
• 30 g di noci

Perfetta per una cena veloce con gli amici!

👉 Il procedimento completo lo trovi sul mio blog.

💾 Salva la ricetta per dopo!

#zucca #autunno`);
ok(r.i.length === 3 && r.s.length === 0, 'procedimento sul blog: nessun passo inventato');

r = read(`Una teglia di LASAGNE AL FORNO così mette tutti d'accordo! 😍

👉INGREDIENTI:
500g di lasagne
300g di mozzarella

🍅Per il ragù
400g di macinato

👉PREPARAZIONE:
Tritiamo la cipolla e facciamola rosolare.
Inforniamo a 190°C per 30 minuti.`);
ok(r.nome === 'Lasagne al forno' && r.i.length === 3 && r.s.length === 2, 'nome in maiuscolo dentro la frase: ' + r.nome);

r = read(`Oggi prepariamo insieme dei fagottini di mele in pasta sfoglia: facili e buoni!
Divido un rotolo di pasta sfoglia in 12 quadratini.
Aggiungo un cucchiaio di marmellata al centro e chiudo gli angoli.
Cuocio in forno a 180° per 20 minuti.

#fagottini #mele`);
ok(r.nome === 'Fagottini di mele in pasta sfoglia', 'nome da "Oggi prepariamo": ' + r.nome);
ok(r.i.some(x => /^1 rotolo pasta sfoglia/.test(x)) && r.i.some(x => /marmellata/.test(x)) && !r.i.some(x => /quadratini/.test(x)), 'ingredienti raccontati a voce: ' + r.i.join(', '));

r = read('Pasta al tonno\nIngredienti\n180 g pasta\n1 scatoletta tonno\nPreparazione\nCuoci la pasta.\nProva la pasta e scolala.');
ok(r.nome === 'Pasta al tonno' && r.s.length === 2, 'un testo normale resta com’era');
console.log(fail ? fail + ' FALLITI' : 'tutto ok'); process.exit(fail ? 1 : 0);
