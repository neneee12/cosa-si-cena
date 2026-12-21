module.exports={
// foto di un libro: righe spezzate, intestazioni maiuscole, nome prima della quantità
libro:`124
PASTA ALLA NORMA
INGREDIENTI PER 4 PERSONE
Spaghetti 320 g
Melanzane 2
Pomodori pelati 400 g
Ricotta salata 80 g
Basilico fresco q.b.
Olio extravergine di oliva
q.b.
Sale q.b.
PREPARAZIONE
Tagliate le melanzane a fette spesse
mezzo centimetro e friggetele in
abbondante olio caldo finché sono
dorate.
Preparate il sugo con i pelati e uno
spicchio d'aglio, cuocendo per 15
minuti a fuoco basso.
Lessate la pasta, scolatela e
conditela con il sugo e le melanzane.
Servite con la ricotta grattugiata.`,
// quaderno scritto a mano (OCR di Vision): numeri, righe corte
quaderno:`Torta di mele della nonna
Dosi per 8 persone
3 uova
150 g zucchero
250 g farina 00
100 g burro fuso
1 bustina di lievito
3 mele
scorza di 1 limone
Procedimento
1. Sbattere le uova con lo
zucchero finché diventano
spumose.
2. Aggiungere il burro fuso e la
farina setacciata con il lievito.
3. Unire le mele a fettine e
cuocere in forno a 180° per
40 minuti.`,
// ricetta copiata da un sito con ingredienti spezzati
sito:`Risotto ai funghi
Tempo totale: 35 minuti
Ingredienti:
- 160 g di riso Carnaroli
- 300 g di funghi champignon
- 1 scalogno
- 1 litro di brodo vegetale
- 30 g di burro
- 40 g di parmigiano
  grattugiato
Preparazione:
Tritate lo scalogno e fatelo appassire nel burro. Aggiungete i funghi a fettine e cuocete 5 minuti. Tostate il riso, poi versate il brodo poco alla volta per 18 minuti. Mantecate con il parmigiano.`,
};
Object.assign(module.exports,{
insta:`🍋 PASTA AL LIMONE CREMOSA 🍋 pronta in 15 minuti!
Ingredienti per 2 persone:
🍝 180 g di spaghetti
🍋 1 limone bio
🧀 50 g di parmigiano
🧈 20 g di burro
Sale e pepe q.b.
Procedimento:
Cuoci la pasta. Nel frattempo grattugia la scorza del limone e spremi il succo. Scola la pasta tenendo un po' di acqua di cottura e manteca con burro, parmigiano e limone.
Salva la ricetta e seguimi per altre idee! #pasta #limone`,
english:`Chickpea curry
Serves 4
Ingredients
1 tbsp olive oil
1 onion, diced
2 cloves garlic, minced
1 can (400 g) chickpeas
1 can coconut milk
2 cups spinach
Instructions
1. Fry the onion in the oil for 5 minutes.
2. Add garlic, chickpeas and coconut milk and simmer for 15 minutes.
3. Stir in the spinach and serve.`,
fase1:'Pasta al limone\nIngredienti per 4 persone:\n320 g spaghetti\n2 limoni\n60 g parmigiano\nPreparazione:\nCuoci gli spaghetti per 9 minuti.\nCondisci con limone e parmigiano.',
});

// Testi come escono da tesseract su pagine di prova (impaginate apposta: libro, rivista, schermata del telefono), con i suoi errori tipici.
Object.assign(module.exports,{
// libro con la colonna degli ingredienti: pallini letti "e"/"*", "½" letto "14", numero di pagina in fondo
colonna:`Orecchiette porri e salsiccia
Un primo ricco per la domenica
A
Ingredienti per 4
persone
* 320 g di orecchiette
* 3 porri i
e 250 g di salsiccia
* 40 g di burro
* 14 bicchiere di vino bianco
e 60 g di pecorino
e sale e pepe
‘Tempo
35 minuti
Preparazione
1. Pulite i porri e tagliateli a
rondelle sottili. Fateli stufare con il burro per 12 minuti.
2. Unite la salsiccia e rosolatela a fuoco vivace per 5
minuti, poi sfumate con il vino bianco.
3. Lessate le orecchiette, scolatele al dente e
saltatele nella padella con il condimento.
86`,
// libro senza la parola "Ingredienti": elenco di seguito dopo "Per 4 persone"
seguito:`PRIMI PIATTI
Orecchiette porri e salsiccia
Per 4 persone
320 g di orecchiette, 3 porri, 250 g di salsiccia, 40 g di burro, 60 g di
pecorino, sale e pepe
Pulite i porri, eliminate la parte verde più dura e tagliateli a rondelle sottili. Fateli stufare in una padella
con il burro e due cucchiai di acqua per 12 minuti. Unite la salsiccia sbriciolata e rosolatela a fuoco
vivace per 5 minuti, poi sfumate con il vino bianco. Lessate le orecchiette in acqua salata, scolatele al
dente e saltatele nella padella con il condimento.`,
// rivista: preparazione a sinistra, ingredienti a destra, parole spezzate a fine riga
rovescio:`Sformato di zucca
Preparazione
Scaldate il forno a 190 gradi. Sbucciate la zucca, priva-
tela dei semi e tagliatela a cubetti regolari.
Disponete la zucca su una teglia con olio e rosmarino e
infornatela per 25 minuti.
Mescolate la ricotta con le uova, il parmigiano e un pizzico
di noce moscata.
Ingredienti
per 4 persone
800 g zucca
250 g ricotta
2 uova
80 parmigiano
20 9g burro
olio extravergine q.b.`,
// schermata del telefono di un sito
schermata:`19:42 4G 78%
< Indietro
Sformato di zucca
Ingredienti
Dosi per 4 persone
zucca 800 g
uova 2
burro 20 9g
Preparazione
1. Scaldate il forno a 190 gradi e tagliate la zucca.
2. Infornate per 25 minuti.
Il consiglio
Il giorno dopo è ancora più buono.`});

// Schemi visti su foto vere trovate in rete (pagine di ricettari, cartelli della TV, schermate di siti), riscritti con altre ricette.
Object.assign(module.exports,{
ricettario:`Ravioli di zucca
! con burro e salvia
Ingredienti per 6 porzioni
Per l'impasto:
+ 300 g di farina di semola di grano
duro
- 3 uova
-10g
Per il ripieno:
+ I rametto di rosmarino
- ] spicchio di aglio
+ 600 g di zucca lasciata a scolare con acqua
e sale per 15 minuti
500 g di spinaci lavati, tagliati a strisce e poi lasciati a scolare in acqua
e sale per 15 minuti
+ 50 g di burro
Accessori utili: matterello e rotella
vassoio
Esecuzio
Preparare l'impasto:
1. Lavorare la farina con le uova: 2 min. a vel. 4.
Coprire e lasciar riposare per 15 minuti.
2. Frullare la zucca: 15 sec. a vel. 8.
Kcal 213
3. Farcire la sfoglia e chiudere i ravioli.`,
cartello:`RAI
FARFALLE AL SALMONE
È 320 g di farfalle
: 100 g di salmone affumicato
1 cipolla
1 barattolo
di pomodorini di collina
concentrato pomodoro q.b.
‘a bicchiere di panna
: olio extravergine d’oliva`,
sito_telefono:`eo000 WIND
3G 12:07
Ti trovi qui: Pagina iniziale Dolci > Ciambelle al forno
INGREDIENTI
150 g farina 00
* 100 g burro
* 4 uova
* zucchero a velo
Preparazione 20 min
RICETTE
PREPARAZIONE DELLA RICETTA
Scaldare acqua e burro per 5 minuti a
vel. 1 e aggiungere la farina.
Formare le ciambelle e cuocerle in forno.`});
