// Ricette vere copiate da pagine intere e lette tramite link (dicembre 2026). node test/test-pagine.js
// Le righe sono quelle che un "seleziona tutto e copia" dà davvero su questi siti (menu, pubblicità e consigli compresi).
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.resolve(__dirname, '..', 'app.js'), 'utf8');
const PX = new Function(src.slice(src.indexOf('/*PARSER-START*/'), src.indexOf('/*PARSER-END*/')) + ';return {parseText:parseText,fromStructured:fromStructured}')();
let fail = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) fail++ };
const menu = n => Array.from({ length: n }, (_, i) => 'Voce di menu ' + i);
const P = lines => { const r = PX.parseText(lines.join('\n')); return { t: r.d.nome, m: r.d.minuti, tipo: r.d.tipo, i: r.d.ingredienti.split('\n').filter(Boolean), s: r.d.passi.split('\n').filter(Boolean), notes: r.notes } };

// --- Fatto in casa da Benedetta: nome e quantità su righe diverse, "Dosi per / 8 / persone", pubblicità tra i passi
let r = P(['Fatto in casa da Benedetta', 'Shop', 'Ricette', 'Raccolte', 'Natale', 'Ingredienti', '16', 'Facilità', 'facile', 'Pronto in', '45 minuti', '440 voti',
  'Cannelloni furbi: come prepararli', 'Preparazione', '15 minuti', 'Cottura', '30 minuti', ...menu(10), 'Ingredienti', 'Dosi per', '8', 'persone', '250 g', 'sfoglie sottili pronte per lasagne', '500 g', 'passata di pomodoro',
  '400 g', 'besciamella', 'olio d\'oliva', 'q.b.', 'sale fino', 'q.b.', 'formaggio grattugiato', 'q.b. per il gratin', 'PER IL RIPIENO', '500 g', 'carne macinata mista', '1', 'carote', 'vino bianco', '0,5 bicchiere',
  '1', 'cucchiaio', 'formaggio grattugiato', 'Inviami lista della spesa', 'Gli utensili di Benedetta', 'Padella 28cm', '€ 49,90 Compra ora', 'Pubblicità', 'Preparazione', 'Come fare: Cannelloni furbi', 'Modalità Passo passo',
  'Prepariamo il ripieno: in una padella facciamo soffriggere con un filo d’olio la carota.', 'Quando le verdure sono rosolate aggiungiamo la carne macinata.', 'Pubblicità', 'Intanto prendiamo la pirofila e spalmiamo un po’ di sugo sul fondo.',
  'Ecco pronti i nostri appetitosi cannelloni furbi! Serviamoli belli caldi!', 'Qualche consiglio', 'Per il macinato possiamo usare quello di vitello.', 'Conservazione']);
ok(r.t === 'Cannelloni furbi', 'Benedetta: il nome è quello della ricetta, non “Fatto in casa da Benedetta”');
ok(r.i.includes('65 g sfoglie sottili pronte per lasagne') && r.i.some(x => /^125 g passata di pomodoro/.test(x)) && r.i.some(x => /^100 g besciamella/.test(x)), 'Benedetta: “250 g” sopra “sfoglie” diventa una riga sola, scalata a 2 persone');
ok(!r.i.some(x => /dosi|persone|facil|voti|lista della spesa|padella/i.test(x)), 'Benedetta: niente “Dosi per 8 persone”, “facile”, “voti” o utensili tra gli ingredienti');
ok(r.i.some(x => /^0,5 bicchiere di vino bianco/.test(x)), 'Benedetta: “0,5 bicchiere” non perde la virgola');
ok(r.i.some(x => /^formaggio grattugiato per il gratin$/.test(x)), 'Benedetta: “q.b. per il gratin” non lascia puntini');
ok(r.s.length === 4 && /^Prepariamo/.test(r.s[0]) && !/consigl|Pubblicit|vitello/i.test(r.s.join(' ')) , 'Benedetta: 4 passi, la pubblicità in mezzo non li interrompe e i consigli restano fuori (' + r.s.length + ')');
ok(r.m === 45 && r.tipo === 'pasta', 'Benedetta: 45 minuti, pasta');

// --- GialloZafferano: valori nutrizionali sopra gli ingredienti, numeri delle foto nei passi
r = P(['SPECIALE Pasta italiana: sapore unico', 'in collaborazione con', 'PRIMI PIATTI', 'Spaghetti aglio olio e peperoncino', '4,2', '/5', 'Preparazione: 5 min', 'Cottura: 10 min', 'Dosi per: 4 persone', 'Costo: Molto basso', 'ASCOLTA LA RICETTA',
  'Se parliamo di primi piatti veloci cosa immaginate? Cacio e pepe, una pasta al tonno.', ...menu(8), 'INGREDIENTI', '458,3', 'Calorie per porzione', 'Energia', 'Kcal', '458,3', 'Carboidrati', 'g', '61,3', 'di cui zuccheri', 'g', '2,3', 'Proteine', 'g', '10,7',
  'Sodio', 'mg', '103,3', 'Dati forniti da', 'Attenzione. I valori nutrizionali e i dati di apporto calorico sono forniti da Edamam a scopo meramente informativo, e rappresentano una stima basata sugli ingredienti e sul metodo di preparazione della ricetta.',
  'Spaghetti grossi 320 g', 'Aglio 3 spicchi', 'Peperoncino fresco 1', 'Prezzemolo q.b.', 'Olio extravergine d\'oliva 70 g', 'Sale fino q.b.', 'AGGIUNGI ALLA LISTA DELLA SPESA', 'PREPARAZIONE', 'COME PREPARARE GLI SPAGHETTI AGLIO OLIO E PEPERONCINO',
  'Per preparare gli spaghetti aglio, olio e peperoncino, sbucciate gli spicchi d’aglio 1, divideteli a metà e privateli dell’anima, quindi affettateli 2. Spuntate il peperoncino 3.', 'Tagliatelo per il lungo 4 e privatelo dei semi 5. Poi tritate il peperoncino 6.',
  'Lavate e tritate il prezzemolo 7 8. Scaldate una padella, versate l’olio e unite aglio e peperoncino 9. Cuocete per 10 minuti mescolando spesso.', 'CONSERVAZIONE', 'Si consiglia di consumare subito.']);
ok(r.t === 'Spaghetti aglio olio e peperoncino', 'GialloZafferano: nome dalla ricetta, non dal “SPECIALE” in cima');
ok(r.i.length === 4 && r.i[0] === '160 g spaghetti grossi' && !r.i.some(x => /carboidrati|zuccher|sodio|kcal|attenzione|458/i.test(x)), 'GialloZafferano: ingredienti senza la tabella delle calorie (' + r.i.join(' ; ') + ')');
ok(r.s.length === 3 && !/\s\d{1,2}(\s|[.,])/.test(r.s.join(' ').replace(/10 minuti/, '')), 'GialloZafferano: 3 passi, senza i numeri delle foto');
ok(r.m === 15 && r.tipo === 'pasta', 'GialloZafferano: 15 minuti (5 + 10), pasta');

// --- Cookist: nome sopra e quantità sotto in maiuscolo, “Step N”, indice dei passi
r = P(['NEWS', 'RICETTE', 'Spaghetti allo scoglio: la ricetta per farli cremosi come al ristorante', 'Salva', 'Preparazione: 45 Min', 'Cottura: 30 Min', 'Dosi per: 2 persone', 'Ingredienti', 'SPAGHETTI', '200 g', 'VONGOLE', '500 g', 'COZZE', '500 g', 'AGLIO', '3-4 spicchi',
  'OLIO EXTRAVERGINE DI OLIVA', 'q.b.', 'PEPERONCINO', 'q.b.', 'Gli spaghetti allo scoglio sono un primo di mare immancabile nei menu dei ristoranti e delle trattorie di pesce.', 'Come preparare gli spaghetti allo scoglio', 'Step 1',
  'Per preparare gli spaghetti allo scoglio, innanzitutto metti a bagno le vongole e le cozze 1.', 'Step 2', 'Pulisci i gamberi con uno stecchino 2.', 'Step 3', 'Versa un filo d\'olio in una padella 3 e copri.', 'Consigli e conservazione', 'Puoi usare altri frutti di mare.']);
ok(r.t === 'Spaghetti allo scoglio' && r.i.includes('200 g spaghetti') && r.i.includes('500 g vongole') && r.i.length === 4, 'Cookist: nome dal “Come preparare”, quantità sotto al nome (' + r.i.join(' ; ') + ')');
ok(r.s.length === 3 && /^Per preparare/.test(r.s[0]) && !/Step|Consigli/.test(r.s.join(' ')), 'Cookist: 3 passi, senza “Step N” e senza consigli');

// --- Cucchiaio: nessuna intestazione “Ingredienti” sopra la lista, solo “Dosi per”
r = P(['Apri il menu', 'Cerca nei contenuti del sito', 'Ricette', 'Metodo di esecuzione', 'In Pentola', 'Mantieni lo schermo attivo', 'Tempo di riposo: 10 min', 'Dosi per: 4 porzioni', 'Per l\'impasto', '500 g di polpa di zucca - una zucca da circa 1 kg', '350 g di patate rosse',
  '150 g di farina 00', '1 uovo', 'sale', 'Per condire', 'burro', 'salvia', 'Salva nella lista della spesa', 'Gli gnocchi di zucca sono un\'interessante variante dei più classici gnocchi di patate.', 'Come preparare:', 'Gnocchi di zucca', 'Mostra le immagini', '1.',
  'Per preparare gli gnocchi di zucca lavate bene la zucca, quindi tagliatela a metà. Tagliatela a fette regolari e cuocete a 200 °C per 45 minuti circa.', '2.', 'Togliete la zucca dal forno e passatela nello schiacciapatate. Aggiungete l\'uovo e la farina.', 'Altre ricette gustose', 'Gnocchi di patate ricetta base']);
ok(r.t === 'Gnocchi di zucca' && r.i.length === 6 && r.i[0].startsWith('250 g polpa di zucca'), 'Cucchiaio: nome sotto “Come preparare:”, ingredienti dopo “Dosi per” (' + r.i.length + ')');
ok(r.s.length === 2 && !/Mostra|Altre ricette/.test(r.s.join(' ')), 'Cucchiaio: 2 passi, senza “Mostra le immagini” né ricette collegate');

// --- Ricette della Nonna: breadcrumb con », autore e ricette consigliate dopo i passi
r = P([...menu(8), 'ANTIPASTI', 'PRIMI', 'SECONDI', 'NEWS', 'Ricette » Primi Piatti » Primi piatti di pesce » Pasta con asparagi e …', 'Pasta con asparagi e tonno', 'di Stefano Maria Meconi |  19 Dicembre 2026 |  in Ricetta del giorno', 'Un abbinamento fresco e originale per un primo piatto che si può preparare in poco tempo.',
  'Potrebbe interessarti anche: Pasta con asparagi', 'Ingredienti', '320 g di pasta', '200 g di asparagi', '200 g di tonno', 'prezzemolo qb', 'sale qb', 'Tempi e dosi', 'Tempo Preparazione: 20 minuti', 'Tempo Cottura: 30 minuti', 'Dosi: 4 persone', 'Difficoltà: Facile',
  'Procedimento', 'Lavare e pulire gli asparagi, tagliare le punte e tenerle da parte.', 'Tagliare a pezzettini i gambi degli asparagi.', 'Saltare gli spaghetti scolati al dente nella padella con il condimento.', 'Stefano Maria Meconi', 'Giornalista, ma soprattutto appassionato di cucina.', 'Scopri altre ricette']);
ok(r.t === 'Pasta con asparagi e tonno' && r.i.length === 4 && r.i[0] === '160 g pasta', 'Nonna: nome dalle briciole, 4 ingredienti scalati a 2 (' + r.t + ')');
ok(r.s.length === 3 && !/Meconi|Giornalista/.test(r.s.join(' ')) && r.m === 50, 'Nonna: 3 passi senza firma dell’autore, 50 minuti (' + r.m + ')');

// --- Misya: ingredienti dopo “Dosi per”, “Preparazione: 30 min” non è l’inizio dei passi
r = P(['Home > Ricette > Antipasti > Spiedini di paccheri', 'Spiedini di paccheri', '5 /5 VOTA', 'Ricetta Spiedini di paccheri Flavia Imperatore del 18-12-2026', 'Dosi per 15-18 paccheri', '15-20 paccheri', '50 gr di grana grattugiato', '200 gr di ricotta', '1 uovo', 'sale', 'per farcire', '150 gr di spinaci freschi',
  'Inviati la lista della spesa', 'Preparazione: 30 min', 'Cottura: 15 min', 'Totale: 45 min', 'CONDIVIDI', 'PROCEDIMENTO', 'Come fare gli spiedini di paccheri', 'Innanzitutto mettete a bollire l\'acqua per la pasta, leggermente salata.', 'Quando l\'acqua bolle, calate i paccheri e scolateli al dente.',
  'Gli spiedini di paccheri sono pronti, non vi resta che servirli.', 'Ricetta Spiedini di paccheri']);
ok(r.t === 'Spiedini di paccheri' && r.i.length === 5 && !r.i.some(x => /per farcire|lista/i.test(x)) && r.m === 45, 'Misya: nome, 5 ingredienti senza “per farcire”, 45 minuti');
ok(r.s.length === 2 && /^Innanzitutto/.test(r.s[0]), 'Misya: 2 passi, non parte da “Preparazione: 30 min”');

// --- Link: dati dei siti (GialloZafferano, Benedetta, Cookist) letti il 20/12/2026
const S = o => PX.fromStructured(o);
r = S({ kind: 'recipe', name: 'Pasta e patate', yield: '4', minutes: 45, ingredients: ['Pipe Rigate 250 g', 'Patate a pasta gialla 700 g', 'Timo q.b.', 'Olio extravergine d\'oliva 30 g', 'Scalogno 40 g'],
  steps: ['Per preparare la pasta e patate, pelate le patate 1 , poi lavatele 2 e tagliatele a cubetti 3 .', 'Pulite lo scalogno e tritatelo finemente 4 , poi tritate anche il rosmarino 5 . Scaldate l’olio in un tegame, aggiungete lo scalogno 6', 'e il rosmarino tritati 7 e lasciateli rosolare per qualche minuto. Ora unite le patate a cubetti 8 e portatele a cottura 9', 'Cuocete la pasta 10 , scolatela al dente nel tegame 11 e mescolate bene 12 . Servite subito 13 .'] }).d;
ok(r.passi.split('\n').length === 3 && !/\s\d{1,2}(\s|[.,])/.test(r.passi.replace(/\d+ minuti/, '')) && !/(^|\n)e il rosmarino/.test(r.passi), 'GialloZafferano (link): numeri delle foto via anche a metà frase, frasi spezzate dal sito riattaccate (' + r.passi.split('\n').length + ' passi)');
ok(r.ingredienti.split('\n').includes('125 g pipe rigate') && r.tipo === 'pasta', 'GialloZafferano (link): 125 g per 2, pasta');
r = S({ kind: 'recipe', name: 'Polpettone', yield: '8', minutes: 70, ingredients: ['rotolo di pasta sfoglia rettangolare 1', 'macinato misto 500 g', 'vino bianco 0,5 bicchiere', 'noci 100 g tritate', 'riso carnaroli 300 g o Vialone nano', 'tuorli 1 per spennellare la sfoglia', 'Melanzane ovali nere 1,7 kg', 'acqua 1,5 l', 'formaggio grattugiato 50 g', 'formaggio grattugiato 1 cucchiaio'], steps: ['Mescolate bene.'] }).d;
const I = r.ingredienti.split('\n');
ok(I.includes('0,5 bicchiere di vino bianco') && I.includes('25 g noci tritate') && I.includes('425 g melanzane ovali nere') && I.includes('375 ml acqua'), 'Benedetta (link): “0,5 bicchiere”, “noci 100 g tritate”, kg e litri sotto 1 in g e ml');
ok(I.includes('75 g riso carnaroli o vialone nano') && I.includes('0,5 tuorli per spennellare la sfoglia') && r.tipo !== 'pasta', 'Benedetta (link): coda dopo la misura tenuta, “pasta sfoglia” non fa un piatto di pasta');
ok(I.filter(x => /formaggio/.test(x)).length === 1, 'Benedetta (link): lo stesso ingrediente in due sezioni diventa una riga sola');
r = S({ kind: 'recipe', name: 'Cannelloni prosciutto e formaggio', yield: '4 persone', minutes: 40, ingredients: ['Besciamella già pronta, 600 ml circa', 'sfoglie di pasta fresca all’uovo, 9', 'Provola a fette sottili, 200 g'], steps: ['Distribuisci la besciamella nella teglia (1).', 'Spalma un velo di besciamella (2).', 'Aggiungi una fetta di prosciutto (3).', 'Arrotola la sfoglia (5).', 'Condisci con la besciamella (7).'] });
ok(r.d.ingredienti.split('\n').includes('300 ml besciamella già pronta') && r.d.tipo === 'pasta', 'Cookist (link): “600 ml circa” non perde la quantità, cannelloni = pasta');
ok(r.notes.some(x => /solo una parte dei passi/.test(x)), 'Cookist (link): se le foto saltano (1,2,3,5,7) avvisa che mancano dei passi');
console.log(fail ? fail + ' prove fallite' : 'Tutte le prove passate'); process.exit(fail ? 1 : 0);
