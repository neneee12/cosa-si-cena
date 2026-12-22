"use strict";
(function(){
var $=function(s,r){return(r||document).querySelector(s)};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var pad=function(n){return String(n).padStart(2,"0")};
var iso=function(d){return d.getFullYear()+"-"+pad(d.getMonth()+1)+"-"+pad(d.getDate())};
var addDays=function(d,n){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate());x.setDate(x.getDate()+n);return x};
var eur=function(n){return(Math.round(n*100)/100).toFixed(2).replace(".",",")+" €"};
var num=function(v){var n=parseFloat(String(v).replace(",","."));return isFinite(n)?n:0};
var uid=function(){return Math.random().toString(36).slice(2,9)};
var clone=function(o){return JSON.parse(JSON.stringify(o))};
var cap1=function(s){return s.charAt(0).toUpperCase()+s.slice(1)};

var DAYS=["Domenica","Lunedì","Martedì","Mercoledì","Giovedì","Venerdì","Sabato"];
var MONTHS=["gennaio","febbraio","marzo","aprile","maggio","giugno","luglio","agosto","settembre","ottobre","novembre","dicembre"];
var AISLES={V:"Frutta e verdura",L:"Latticini e uova",C:"Carne e pesce",B:"Pane",D:"Dispensa",X:"Altro"};
var AORDER=["V","L","C","B","D","X"];
var LIM={n:45,s:25,z:15};
var ELAB={n:"Normale",s:"Corta",z:"Zero voglia"};
var TAGL={veg:"Vegetariana",pesce:"Pesce",carne:"Carne",legumi:"Legumi",uova:"Uova"};

/* ---------- Ricette: sempre per 2, solo fornelli, prezzi medi stimati ---------- */
function R(id,name,t,base,tags,ings,steps,season){
  return{id:id,name:name,t:t,base:base,tags:tags,s:!!season,
    ings:ings.map(function(a){return{n:a[0],q:a[1],u:a[2],a:a[3],p:a[4],f:!!a[5]}}),
    steps:steps.map(function(x){return typeof x==="string"?{x:x}:{x:x[0],m:x[1]}})};
}
var RECIPES=[
R("pastaceci","Pasta e ceci",35,"zuppa",["veg","legumi"],[["ceci cotti",2,"bar.","D",2.2],["pasta corta",160,"g","D",.4],["passata di pomodoro",200,"g","D",.5],["cipolla",1,"pz","V",.25],["carota",1,"pz","V",.2],["sedano",1,"pz","V",.3,1]],[
"Trita finemente cipolla, carota e sedano.",["Soffriggi il trito in 2 cucchiai d'olio a fuoco medio.",5],["Aggiungi la passata e i ceci scolati con 200 ml d'acqua. Cuoci a fuoco dolce.",10],"Schiaccia metà dei ceci contro la parete della pentola con una forchetta: la zuppa diventa cremosa senza frullatore.",["Aggiungi 400 ml d'acqua calda e la pasta. Cuoci mescolando spesso.",11],"Spegni, copri e lascia riposare 2 minuti. Olio a crudo e pepe."]),
R("pastabroccoli","Pasta e broccoli",25,"pasta",["veg"],[["broccoli",400,"g","V",1.2,1],["pasta corta",180,"g","D",.45],["parmigiano",30,"g","L",.6]],[
"Porta a bollore una pentola d'acqua salata. Dividi i broccoli in cimette.",["Butta i broccoli e cuocili.",6],["Nella stessa acqua butta la pasta e cuocila.",10],"Intanto scalda 3 cucchiai d'olio con uno spicchio d'aglio e un pizzico di peperoncino.","Scola tenendo un mestolo d'acqua. Salta pasta e broccoli in padella, schiacciando metà dei broccoli con la forchetta.","Spegni, aggiungi il parmigiano e un po' d'acqua di cottura."],true),
R("risottozucca","Risotto alla zucca",40,"riso",["veg"],[["zucca",400,"g","V",1,1],["riso carnaroli",160,"g","D",.7],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["parmigiano",30,"g","L",.6]],[
"Pela la zucca e tagliala a dadini piccoli. Trita la cipolla. Scalda 800 ml d'acqua con il dado.",["Soffriggi la cipolla in olio, aggiungi la zucca e cuoci a fuoco medio.",8],"Schiaccia metà della zucca con la forchetta, poi aggiungi il riso e tostalo 1 minuto.",["Aggiungi brodo caldo un mestolo alla volta, mescolando, finché il riso è al dente.",16],"Spegni, mantecca con il parmigiano e lascia riposare 2 minuti."],true),
R("frittatapatate","Frittata di patate e cipolla",30,"uova",["veg","uova"],[["uova",5,"pz","L",1.4],["patate",400,"g","V",.7],["cipolla",1,"pz","V",.25],["insalata mista",150,"g","V",1,1]],[
"Pela le patate e tagliale a fettine sottili. Affetta la cipolla.",["Cuoci patate e cipolla in padella con 3 cucchiai d'olio, coperto, mescolando ogni tanto.",15],"Sbatti le uova con sale e pepe e versale sulle patate tiepide.",["Cuoci a fuoco basso con il coperchio.",6],"Gira la frittata con l'aiuto di un piatto e cuoci 3 minuti dall'altro lato. Servi con l'insalata."]),
R("zuppalenticchie","Zuppa di lenticchie rosse e carote",35,"zuppa",["veg","legumi"],[["lenticchie rosse",180,"g","D",.9],["carota",2,"pz","V",.4],["cipolla",1,"pz","V",.25],["passata di pomodoro",100,"g","D",.25],["pane",150,"g","B",.6]],[
"Trita cipolla e carote.",["Soffriggi in olio per qualche minuto, poi aggiungi le lenticchie sciacquate e la passata.",5],["Copri con 700 ml d'acqua e cuoci a fuoco dolce: le lenticchie rosse si sfanno da sole.",20],"Schiaccia con una forchetta se vuoi una zuppa più densa. Sala, aggiungi pepe e un filo d'olio.","Servi con il pane tostato in padella."]),
R("pastafagioli","Pasta e fagioli",30,"zuppa",["veg","legumi"],[["fagioli cannellini",2,"bar.","D",2.2],["pasta corta",150,"g","D",.4],["passata di pomodoro",150,"g","D",.4],["cipolla",1,"pz","V",.25]],[
"Trita la cipolla e soffriggila in olio.",["Aggiungi passata e fagioli scolati e cuoci a fuoco dolce.",8],"Schiaccia un terzo dei fagioli con la forchetta.",["Aggiungi 500 ml d'acqua calda e la pasta. Cuoci mescolando.",11],"Riposo 2 minuti, pepe e olio a crudo."]),
R("shakshuka","Uova al pomodoro (shakshuka)",25,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["passata di pomodoro",400,"g","D",.9],["cipolla",1,"pz","V",.25],["peperone",1,"pz","V",.9,1],["pane",150,"g","B",.6]],[
"Taglia cipolla e peperone a pezzetti piccoli.",["Cuoci in padella larga con olio finché morbidi.",8],["Aggiungi la passata, paprika se ce l'hai, sale e cuoci.",7],"Fai quattro incavi nel sugo e rompi dentro le uova.",["Copri e cuoci a fuoco basso finché gli albumi si rapprendono.",5],"Servi nella padella, con il pane per la scarpetta."]),
R("curryceci","Curry di ceci e spinaci con riso",30,"altro",["veg","legumi"],[["ceci cotti",2,"bar.","D",2.2],["spinaci",300,"g","V",1.4,1],["latte di cocco",200,"ml","D",1],["riso basmati",160,"g","D",.6],["cipolla",1,"pz","V",.25],["curry in polvere",1,"cucch.","D",.1]],[
["Metti il riso in pentola con il doppio dell'acqua, sale, e cuocilo coperto.",12],"Intanto soffriggi la cipolla tritata in olio con il curry.","Aggiungi i ceci scolati e il latte di cocco.",["Cuoci a fuoco medio-basso.",8],["Aggiungi gli spinaci e falli appassire.",3],"Servi il curry sopra il riso."]),
R("gnocchigorgonzola","Gnocchi al gorgonzola e spinaci",15,"altro",["veg"],[["gnocchi",500,"g","D",1.4],["gorgonzola",100,"g","L",1.6],["spinaci",150,"g","V",.8,1]],[
"Porta a bollore l'acqua salata.","In una padella sciogli il gorgonzola con 3 cucchiai d'acqua a fuoco basso.",["Cuoci gli gnocchi: sono pronti quando vengono a galla.",3],"Aggiungi gli spinaci alla padella, poi gli gnocchi scolati. Salta 1 minuto e servi con pepe."]),
R("pastapomodoro","Pasta al pomodoro e basilico",15,"pasta",["veg"],[["pasta",180,"g","D",.45],["passata di pomodoro",300,"g","D",.7],["basilico",1,"mazzetto","V",.9,1],["parmigiano",30,"g","L",.6]],[
"Metti l'acqua a bollire e salala.","Scalda 3 cucchiai d'olio con uno spicchio d'aglio, togli l'aglio e aggiungi la passata con un pizzico di sale.",["Cuoci la pasta.",9],"Scola la pasta e saltala nel sugo con il basilico. Servi con parmigiano."]),
R("uovafunghi","Uova strapazzate ai funghi con pane",15,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["funghi champignon",250,"g","V",1.6,1],["pane",150,"g","B",.6]],[
"Pulisci i funghi con un panno umido e affettali.",["Cuocili in padella con olio e uno spicchio d'aglio a fuoco vivace.",7],"Abbassa il fuoco, versa le uova sbattute con sale e pepe.",["Mescola piano finché sono cremose.",3],"Servi con il pane tostato."],true),
R("risottofunghi","Risotto ai funghi",40,"riso",["veg"],[["funghi champignon",300,"g","V",1.9,1],["riso carnaroli",160,"g","D",.7],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["parmigiano",30,"g","L",.6]],[
"Affetta i funghi e trita la cipolla. Scalda 800 ml di brodo con il dado.",["Rosola i funghi in padella con olio a fuoco vivace e mettili da parte.",6],"Nella pentola soffriggi la cipolla, aggiungi il riso e tostalo 1 minuto.",["Aggiungi brodo caldo poco alla volta mescolando.",14],"A metà cottura rimetti i funghi.","Mantecca con il parmigiano fuori dal fuoco."],true),
R("orecchiettecavolfiore","Orecchiette e cavolfiore",30,"pasta",["veg"],[["orecchiette",180,"g","D",.6],["cavolfiore",600,"g","V",1.8,1],["pecorino",30,"g","L",.7]],[
"Dividi il cavolfiore in cimette piccole.",["Cuoci cimette e orecchiette nella stessa pentola d'acqua salata: prima il cavolfiore, poi la pasta.",14],"Intanto scalda in padella olio, aglio e peperoncino.","Scola, salta tutto in padella schiacciando le cimette.","Servi con il pecorino."],true),
R("farro","Farro tiepido con finocchio e mele",30,"altro",["veg"],[["farro perlato",160,"g","D",.9],["finocchio",1,"pz","V",.9,1],["mela",1,"pz","V",.4],["noci",30,"g","D",.8],["feta",100,"g","L",1.3]],[
["Cuoci il farro in acqua salata.",22],"Intanto affetta finemente il finocchio e taglia la mela a dadini.","Condisci finocchio e mela con olio, succo di limone se c'è, sale e pepe.","Scola il farro, lascialo intiepidire un minuto e uniscilo. Aggiungi noci spezzate e feta a pezzetti."],true),
R("cuscus","Cous cous con verdure e ceci",20,"altro",["veg","legumi"],[["cous cous",160,"g","D",.6],["ceci cotti",1,"bar.","D",1.1],["peperone",1,"pz","V",.9,1],["carota",1,"pz","V",.2]],[
"Taglia peperone e carota a dadini piccoli.",["Salta le verdure in padella con olio e un pizzico di sale.",8],"Aggiungi i ceci scolati e scaldali 2 minuti.","Versa il cous cous in una ciotola con 200 ml d'acqua bollente salata e un filo d'olio. Copri.",["Lascialo gonfiare.",5],"Sgrana con la forchetta e mescola con le verdure."]),
R("merluzzo","Merluzzo in padella con patate e pomodorini",30,"altro",["pesce"],[["merluzzo",300,"g","C",4.5,1],["patate",400,"g","V",.7],["pomodorini",200,"g","V",1.2,1]],[
"Pela le patate e tagliale a fettine sottili.",["Cuocile in padella con olio e sale, coperte.",12],"Aggiungi i pomodorini tagliati a metà e cuoci 3 minuti.","Fai spazio nella padella e appoggia i filetti salati.",["Cuoci coperto, girandoli a metà.",7],"Servi con un filo d'olio e pepe."]),
R("pollolimone","Pollo al limone con carote e riso",25,"altro",["carne"],[["petto di pollo",300,"g","C",3.6,1],["limone",1,"pz","V",.5,1],["carota",2,"pz","V",.4],["riso",120,"g","D",.5]],[
["Metti il riso a cuocere in acqua salata.",12],"Taglia il pollo a straccetti e le carote a bastoncini.",["Rosola il pollo in padella con olio a fuoco vivace.",5],["Aggiungi le carote, un mestolo d'acqua e cuoci coperto.",6],"Spremi il limone, aggiungi sale e pepe. Servi sul riso."]),
R("tofu","Tofu saltato con verdure e riso",25,"altro",["veg"],[["tofu",250,"g","L",2.3],["peperone",1,"pz","V",.9,1],["carota",1,"pz","V",.2],["salsa di soia",2,"cucch.","D",.2],["riso",150,"g","D",.55]],[
["Cuoci il riso in acqua salata.",12],"Taglia il tofu a cubetti e asciugalo con carta da cucina.",["Rosolalo in padella con olio finché dorato, poi mettilo da parte.",6],["Salta le verdure a bastoncini nella stessa padella.",5],"Rimetti il tofu, aggiungi la soia e mescola 1 minuto. Servi sul riso."]),
R("minestrone","Minestrone con pasta",40,"zuppa",["veg","legumi"],[["carota",2,"pz","V",.4],["patate",300,"g","V",.5],["zucca",200,"g","V",.5],["verza",200,"g","V",.7,1],["fagioli cannellini",1,"bar.","D",1.1],["pasta corta",100,"g","D",.3],["passata di pomodoro",100,"g","D",.25]],[
"Taglia tutte le verdure a dadini.",["Soffriggi carote e patate in pentola con olio, poi aggiungi zucca e verza.",6],["Copri con 1 litro d'acqua, aggiungi passata e sale. Cuoci a fuoco medio.",15],["Aggiungi fagioli e pasta e cuoci.",10],"Schiaccia qualche pezzo di patata nella pentola per addensare. Olio a crudo e pepe."],true),
R("quesadillas","Quesadillas con fagioli e formaggio",20,"altro",["veg","legumi"],[["tortillas",4,"pz","D",1],["fagioli borlotti",1,"bar.","D",1.1],["mozzarella",125,"g","L",1],["cipolla",1,"pz","V",.25]],[
"Taglia la cipolla a fettine sottili e cuocila in padella con olio.",["Aggiungi i fagioli scolati, schiacciali con la forchetta e scalda con sale e paprika.",5],"Su una tortilla distribuisci la crema di fagioli e la mozzarella a pezzetti, chiudi con un'altra tortilla.",["Cuoci in padella asciutta dal primo lato.",3],["Gira e cuoci dall'altro lato. Ripeti con le altre due.",3],"Taglia a spicchi e servi."]),
R("pastazucca","Pasta e zucca",30,"pasta",["veg"],[["pasta corta",180,"g","D",.45],["zucca",400,"g","V",1,1],["cipolla",1,"pz","V",.25],["parmigiano",30,"g","L",.6]],[
"Taglia la zucca a dadini piccoli e trita la cipolla.",["Soffriggi la cipolla, aggiungi la zucca e 200 ml d'acqua e cuoci coperto.",12],"Schiaccia la zucca con la forchetta fino a ottenere una crema grezza.",["Aggiungi 500 ml d'acqua e la pasta. Cuoci mescolando.",10],"Spegni, aggiungi il parmigiano e il pepe."],true),
R("carbonara","Carbonara",20,"pasta",["carne","uova"],[["spaghetti",180,"g","D",.45],["uova",3,"pz","L",.85],["pancetta",100,"g","C",1.9,1],["pecorino",40,"g","L",.9]],[
"Porta a bollore l'acqua. Sbatti uova e pecorino con molto pepe.",["Cuoci gli spaghetti.",9],"Rosola la pancetta a cubetti in padella senza olio finché croccante, poi spegni.","Scola la pasta tenendo un mestolo d'acqua e versala nella padella con la pancetta.","Fuori dal fuoco aggiungi il composto di uova e un po' d'acqua di cottura: mescola finché è cremosa."]),
R("salmone","Salmone in padella con spinaci e riso",20,"altro",["pesce"],[["salmone",250,"g","C",5.5,1],["spinaci",250,"g","V",1.5,1],["riso",120,"g","D",.5]],[
["Cuoci il riso in acqua salata.",12],"Asciuga i tranci e salali.",["Cuocili in padella con poco olio, prima dal lato della pelle.",8],"Togli il salmone, nella stessa padella fai appassire gli spinaci con aglio e sale per 2 minuti.","Servi tutto con un filo d'olio."]),
R("piadine","Piadine con stracchino e rucola",20,"altro",["veg"],[["piadine",2,"pz","B",1.3],["stracchino",150,"g","L",1.5],["rucola",100,"g","V",.9,1],["pomodori",2,"pz","V",.8,1]],[
"Taglia i pomodori a fette e lava la rucola.",["Scalda le piadine in padella asciutta, un minuto per lato.",4],"Spalma lo stracchino sulle piadine calde.","Aggiungi pomodoro, rucola, un filo d'olio e sale. Chiudi a metà."]),
R("risosaltato","Riso saltato con uova e verdure",25,"riso",["veg","uova"],[["riso",160,"g","D",.6],["uova",3,"pz","L",.85],["carota",1,"pz","V",.2],["piselli",1,"bar.","D",1.2],["salsa di soia",2,"cucch.","D",.2]],[
["Cuoci il riso in acqua salata e scolalo.",12],"Taglia la carota a dadini piccolissimi.",["Salta carota e piselli in padella ampia con olio.",5],"Spingi le verdure da un lato, rompi le uova nel centro e strapazzale.",["Aggiungi il riso e la soia. Salta a fuoco vivace.",3]]),
R("aglioolio","Spaghetti aglio, olio e peperoncino",15,"pasta",["veg"],[["spaghetti",180,"g","D",.45],["prezzemolo",1,"mazzetto","V",.7,1]],[
"Metti l'acqua a bollire e salala.",["Cuoci gli spaghetti.",9],"Intanto scalda 4 cucchiai d'olio con 2 spicchi d'aglio affettati e peperoncino a fuoco basso, senza farli bruciare.","Scola la pasta tenendo un mestolo d'acqua e saltala nella padella con prezzemolo tritato."]),
/* Aggiunte il 21/12/2026 */
R("spaghettitonno","Spaghetti tonno, olive e capperi",15,"pasta",["pesce"],[["spaghetti",180,"g","D",.45],["tonno in scatola",2,"bar.","D",2.6],["olive nere",50,"g","D",.5],["capperi",15,"g","D",.3],["prezzemolo",1,"mazzetto","V",.7,1]],[
"Metti l'acqua a bollire e salala poco: olive e capperi sono già saporiti.",["Cuoci gli spaghetti.",9],"Intanto scalda in padella 3 cucchiai d'olio con uno spicchio d'aglio, aggiungi olive e capperi sciacquati per un paio di minuti.","Spegni e unisci il tonno sgocciolato, sbriciolandolo appena.","Scola tenendo un mestolo d'acqua, salta la pasta nel condimento e finisci con il prezzemolo tritato."]),
R("cacioepepe","Cacio e pepe",15,"pasta",["veg"],[["spaghetti",180,"g","D",.45],["pecorino",90,"g","L",2.05]],[
"Metti a bollire poca acqua e salala leggermente: più è ricca di amido, meglio viene la crema.",["Cuoci gli spaghetti.",9],"Intanto grattugia fine il pecorino in una ciotola e tosta un cucchiaino di pepe macinato grosso in una padella larga asciutta.","Bagna il pecorino con poca acqua di cottura appena tiepida e mescola fino ad avere una crema densa.","Scola la pasta nella padella con il pepe e mezzo mestolo d'acqua. Togli dal fuoco, aspetta mezzo minuto e aggiungi la crema mescolando svelta."]),
R("pastaricottanoci","Pasta con ricotta e noci",15,"pasta",["veg"],[["pasta corta",180,"g","D",.45],["ricotta",200,"g","L",1.4],["noci",40,"g","D",1.1],["parmigiano",20,"g","L",.4]],[
"Metti l'acqua a bollire e salala.",["Cuoci la pasta.",10],"In una ciotola grande lavora la ricotta con il parmigiano, pepe e mezzo mestolo d'acqua di cottura.","Trita grossolanamente le noci e tostale un minuto in padella asciutta.","Scola la pasta nella ciotola, mescola e copri con le noci."]),
R("raviolisalvia","Ravioli burro e salvia",10,"pasta",["veg"],[["ravioli di magro",400,"g","L",3.6],["burro",40,"g","L",.45],["salvia",1,"mazzetto","V",.9,1],["parmigiano",30,"g","L",.6]],[
"Porta a bollore l'acqua salata.",["Cuoci i ravioli a fuoco non troppo forte, così non si aprono.",4],"Intanto sciogli il burro in padella con una decina di foglie di salvia, finché diventano croccanti.","Solleva i ravioli con la schiumarola, passali nel burro e servi con il parmigiano."]),
R("spaghettiacciughe","Spaghetti acciughe e pangrattato",15,"pasta",["pesce"],[["spaghetti",180,"g","D",.45],["acciughe sott'olio",40,"g","D",1.2],["pane grattugiato",40,"g","D",.1],["prezzemolo",1,"mazzetto","V",.7,1]],[
"Metti l'acqua a bollire e salala poco.",["Cuoci gli spaghetti.",9],["Tosta il pangrattato in padella con un cucchiaio d'olio, mescolando, finché è dorato. Mettilo da parte.",3],"Nella stessa padella scalda 3 cucchiai d'olio con aglio e peperoncino e sciogli le acciughe a fuoco basso.","Salta la pasta con un po' d'acqua di cottura e il prezzemolo, poi copri con il pangrattato croccante."]),
R("risolimone","Riso cremoso al limone",15,"riso",["veg"],[["riso basmati",160,"g","D",.6],["limone",1,"pz","V",.5,1],["burro",20,"g","L",.2],["parmigiano",40,"g","L",.8]],[
["Cuoci il riso in acqua salata.",11],"Intanto gratta la scorza del limone e spremine metà.","Scola il riso lasciandolo un po' umido e rimettilo nella pentola spenta con burro e parmigiano.","Mescola finché è cremoso, poi aggiungi scorza, succo e pepe. Assaggia prima di mettere altro limone."]),
R("zuppacecirosmarino","Zuppa svelta di ceci e rosmarino",15,"zuppa",["veg","legumi"],[["ceci cotti",2,"bar.","D",2.2],["passata di pomodoro",100,"g","D",.25],["rosmarino",1,"mazzetto","V",.9,1],["pane",150,"g","B",.6]],[
"Scalda in pentola 3 cucchiai d'olio con uno spicchio d'aglio e un rametto di rosmarino.",["Aggiungi i ceci scolati, la passata e 400 ml d'acqua calda. Sala e fai sobbollire.",10],"Togli il rosmarino e schiaccia parte dei ceci con la forchetta per addensare.","Tosta il pane in padella e servilo nella zuppa con olio a crudo e pepe."]),
R("stracciatellaspinaci","Stracciatella in brodo con spinaci",15,"zuppa",["veg","uova"],[["uova",3,"pz","L",.85],["parmigiano",40,"g","L",.8],["spinaci",200,"g","V",1,1],["dado vegetale",1,"pz","D",.2],["pane",150,"g","B",.6]],[
["Porta a bollore 800 ml d'acqua con il dado.",5],"Sbatti le uova con parmigiano, pepe e un pizzico di sale.",["Butta gli spinaci lavati nel brodo e falli appassire.",2],"Versa le uova a filo, mescolando con una forchetta: in un minuto si formano gli straccetti.","Servi subito con il pane tostato in padella."]),
R("omelettescamorza","Omelette alla scamorza con insalata",10,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["scamorza",80,"g","L",.95],["insalata mista",150,"g","V",1,1],["pane",120,"g","B",.5]],[
"Condisci l'insalata e taglia la scamorza a fettine sottili.","Sbatti le uova con sale e pepe.",["Versa metà delle uova in padella calda con un filo d'olio e lasciale rapprendere.",2],"Metti metà della scamorza su un lato, piega l'omelette e aspetta che il formaggio fili.","Ripeti per la seconda e servi con insalata e pane."]),
R("uovapiselli","Uova in umido con piselli",15,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["piselli",1,"bar.","D",1.2],["passata di pomodoro",200,"g","D",.5],["cipolla",1,"pz","V",.25],["pane",150,"g","B",.6]],[
["Trita la cipolla e ammorbidiscila in padella con olio.",3],["Aggiungi piselli scolati e passata, sala e cuoci.",5],"Fai quattro spazi e rompici le uova.",["Copri e cuoci finché l'albume è bianco e il tuorlo ancora morbido.",4],"Servi con il pane."]),
R("uovaspinaci","Uova al tegamino su spinaci",10,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["spinaci",300,"g","V",1.5,1],["parmigiano",20,"g","L",.4],["pane",150,"g","B",.6]],[
["Fai appassire gli spinaci in padella con olio, uno spicchio d'aglio e sale.",3],"Allargali sul fondo e rompi sopra le uova.",["Copri e cuoci a fuoco medio-basso.",4],"Finisci con parmigiano e pepe e servi con pane tostato."]),
R("gnocchifilanti","Gnocchi filanti pomodoro e mozzarella",15,"altro",["veg"],[["gnocchi",500,"g","D",1.4],["passata di pomodoro",300,"g","D",.7],["mozzarella",125,"g","L",1],["parmigiano",20,"g","L",.4]],[
"Metti l'acqua a bollire e salala. Taglia la mozzarella a dadini e lasciala sgocciolare.",["Scalda la passata in una padella larga con olio, uno spicchio d'aglio e sale.",7],["Cuoci gli gnocchi finché vengono a galla.",3],"Passali nel sugo, aggiungi mozzarella e parmigiano, spegni e copri un minuto: il formaggio fila da solo."]),
R("scaloppinelimone","Scaloppine di tacchino al limone",15,"altro",["carne"],[["fesa di tacchino",300,"g","C",3.9,1],["farina",20,"g","D",.05],["burro",20,"g","L",.2],["limone",1,"pz","V",.5,1],["insalata mista",150,"g","V",1,1],["pane",120,"g","B",.5]],[
"Infarina leggermente le fettine e scuoti via l'eccesso.",["Rosolale in padella con burro e un filo d'olio, due o tre minuti per lato. Sala.",6],"Aggiungi il succo di mezzo limone e due cucchiai d'acqua.",["Fai restringere girando la carne nella salsa.",2],"Servi con l'insalata condita e il pane."]),
R("tonnocannellini","Insalata di tonno, cannellini e cipolla",10,"altro",["pesce","legumi"],[["tonno in scatola",2,"bar.","D",2.6],["fagioli cannellini",1,"bar.","D",1.1],["cipolla",1,"pz","V",.25],["prezzemolo",1,"mazzetto","V",.7,1],["pane",150,"g","B",.6]],[
["Affetta la cipolla sottilissima e tienila in acqua fredda con un goccio d'aceto: diventa più dolce.",5],"Sciacqua e scola i cannellini.","Mescola fagioli, tonno sgocciolato, cipolla scolata e prezzemolo tritato.","Condisci con olio, aceto, sale e pepe. Servi con il pane."]),
R("cuscustonno","Cous cous tonno, pomodorini e olive",15,"altro",["pesce"],[["cous cous",160,"g","D",.6],["tonno in scatola",2,"bar.","D",2.6],["pomodorini",200,"g","V",1.2,1],["olive nere",50,"g","D",.5],["limone",1,"pz","V",.5,1]],[
["Copri il cous cous con 200 ml d'acqua bollente salata e un filo d'olio. Metti un coperchio.",5],"Intanto taglia i pomodorini in quattro e condiscili con olio, sale e succo di limone.","Sgrana il cous cous con la forchetta.","Unisci pomodorini con il loro succo, tonno sgocciolato e olive. È buono anche freddo."]),
R("piadinececi","Piadine con ceci schiacciati e feta",10,"altro",["veg","legumi"],[["piadine",2,"pz","B",1.3],["ceci cotti",1,"bar.","D",1.1],["feta",100,"g","L",1.3],["limone",1,"pz","V",.5,1],["insalata mista",80,"g","V",.55,1]],[
"Sciacqua i ceci e schiacciali con la forchetta insieme a olio, succo di mezzo limone, sale e pepe.",["Scalda le piadine in padella asciutta, un minuto per lato.",4],"Spalma i ceci, sbriciola la feta e aggiungi l'insalata.","Chiudi a metà e servi calde."]),
R("tortillasavocado","Tortillas con borlotti e avocado",15,"altro",["veg","legumi"],[["tortillas",4,"pz","D",1],["fagioli borlotti",1,"bar.","D",1.1],["avocado",1,"pz","V",1.3,1],["limone",1,"pz","V",.5,1],["cipolla",1,"pz","V",.25]],[
["Affetta la cipolla e falla dorare in padella con olio.",4],["Aggiungi i borlotti scolati con sale e peperoncino e schiacciane una parte.",4],"Schiaccia l'avocado con succo di limone e sale.","Scalda le tortillas in padella asciutta, mezzo minuto per lato.","Farcisci con avocado e fagioli e arrotola."]),
R("tofupizzaiola","Tofu alla pizzaiola",15,"altro",["veg"],[["tofu",250,"g","L",2.3],["passata di pomodoro",250,"g","D",.6],["olive nere",40,"g","D",.4],["capperi",10,"g","D",.2],["pane",150,"g","B",.6]],[
"Taglia il tofu a fette di un centimetro e asciugalo bene.",["Rosolalo in padella con olio, girandolo una volta.",5],["Aggiungi passata, olive, capperi sciacquati, uno spicchio d'aglio e origano se ce l'hai.",7],"Assaggia di sale solo alla fine e servi con il pane."]),
R("caprese","Caprese con crostoni all'aglio",10,"altro",["veg"],[["mozzarella",250,"g","L",2],["pomodori",3,"pz","V",1.2,1],["basilico",1,"mazzetto","V",.9,1],["pane",180,"g","B",.7]],[
"Affetta mozzarella e pomodori e alternali su un piatto.","Condisci con sale, olio e basilico spezzato a mano.",["Tosta il pane in padella da entrambi i lati.",4],"Strofina il pane caldo con uno spicchio d'aglio e aggiungi un filo d'olio."]),
R("insalatagreca","Insalata greca con crostoni",10,"altro",["veg"],[["feta",180,"g","L",2.35],["cetriolo",1,"pz","V",.6,1],["pomodori",3,"pz","V",1.2,1],["cipolla",1,"pz","V",.25],["olive nere",60,"g","D",.6],["pane",180,"g","B",.7]],[
"Taglia i pomodori a spicchi, il cetriolo a mezze rondelle e la cipolla a fettine sottili.","Metti tutto in una ciotola con olive, sale, olio e un goccio d'aceto.",["Tosta il pane in padella.",4],"Aggiungi la feta a pezzi grossi solo alla fine, con origano se ce l'hai."]),
R("amatriciana","Pasta all'amatriciana con pancetta",25,"pasta",["carne"],[["pasta corta",180,"g","D",.45],["pancetta",100,"g","C",1.9,1],["pelati",1,"bar.","D",1.1],["pecorino",40,"g","L",.9]],[
["Taglia la pancetta a listarelle e falla rosolare in padella senza olio. Tienine da parte metà.",6],["Schiaccia i pelati nella padella, aggiungi peperoncino e cuoci.",12],["Intanto cuoci la pasta in acqua poco salata.",10],"Salta la pasta nel sugo con la pancetta tenuta da parte.","Fuori dal fuoco aggiungi il pecorino."]),
R("puttanesca","Spaghetti alla puttanesca",20,"pasta",["pesce"],[["spaghetti",180,"g","D",.45],["pelati",1,"bar.","D",1.1],["acciughe sott'olio",20,"g","D",.6],["olive nere",60,"g","D",.6],["capperi",15,"g","D",.3]],[
"Metti l'acqua a bollire e salala poco.","Sciogli le acciughe in padella con 3 cucchiai d'olio, aglio e peperoncino.",["Aggiungi pelati schiacciati, olive e capperi sciacquati e cuoci a fuoco vivace.",10],["Intanto cuoci gli spaghetti.",9],"Scola e salta tutto insieme un minuto."]),
R("pastazucchinericotta","Pasta zucchine e ricotta",20,"pasta",["veg"],[["pasta corta",180,"g","D",.45],["zucchine",350,"g","V",1,1],["ricotta",150,"g","L",1.05],["parmigiano",20,"g","L",.4]],[
"Metti l'acqua a bollire e salala. Taglia le zucchine a rondelle sottili.",["Saltale in padella con olio e uno spicchio d'aglio a fuoco vivace, finché sono dorate.",9],["Intanto cuoci la pasta.",10],"Stempera la ricotta con un po' d'acqua di cottura.","Unisci pasta, zucchine e ricotta fuori dal fuoco. Finisci con parmigiano e pepe."]),
R("pastaspeckradicchio","Pasta speck e radicchio",20,"pasta",["carne"],[["pasta corta",180,"g","D",.45],["speck",80,"g","C",1.9,1],["radicchio",250,"g","V",1.15,1],["cipolla",1,"pz","V",.25],["parmigiano",20,"g","L",.4]],[
"Metti l'acqua a bollire e salala. Taglia a striscioline speck e radicchio, affetta la cipolla.",["Rosola lo speck in padella con un filo d'olio e mettilo da parte.",3],["Nella stessa padella cuoci la cipolla e poi il radicchio, con un goccio d'acqua.",8],["Intanto cuoci la pasta.",10],"Salta tutto insieme con acqua di cottura e parmigiano. Lo speck va per ultimo, così resta croccante."]),
R("orecchiettecime","Orecchiette alle cime di rapa",25,"pasta",["veg"],[["orecchiette",180,"g","D",.6],["cime di rapa",500,"g","V",1.75,1],["pane grattugiato",30,"g","D",.1]],[
"Pulisci le cime di rapa: tieni foglie tenere e cimette, scarta i gambi duri.",["Cuoci le orecchiette in acqua salata; a metà cottura aggiungi le cime.",12],["Tosta il pangrattato in padella con un cucchiaio d'olio e mettilo da parte.",3],"Scalda 3 cucchiai d'olio con aglio e peperoncino, poi salta pasta e verdura.","Servi con il pangrattato croccante sopra."]),
R("trofiepesto","Trofie al pesto, patate e fagiolini",25,"pasta",["veg"],[["trofie",180,"g","D",.7],["pesto",90,"g","L",1.15],["patate",200,"g","V",.35],["fagiolini",150,"g","V",.75,1]],[
"Pela le patate e tagliale a dadini piccoli. Spunta i fagiolini e dividili in tre.",["Cuoci patate e fagiolini in acqua salata.",5],["Aggiungi le trofie nella stessa pentola.",11],"Allunga il pesto in una ciotola con un po' d'acqua di cottura, senza scaldarlo.","Scola tutto e condisci nella ciotola."]),
R("spaghettigamberi","Spaghetti gamberi e zucchine",25,"pasta",["pesce"],[["spaghetti",180,"g","D",.45],["gamberi surgelati",200,"g","C",3.4,1],["zucchine",250,"g","V",.7,1],["prezzemolo",1,"mazzetto","V",.7,1]],[
["Scongela i gamberi in una ciotola d'acqua fredda, poi asciugali.",10],["Taglia le zucchine a bastoncini e saltale in padella con olio e aglio.",6],["Intanto cuoci gli spaghetti.",9],["Aggiungi i gamberi alle zucchine e cuoci finché sono rosa e opachi anche al centro.",3],"Salta la pasta nel condimento con un po' della sua acqua e il prezzemolo."]),
R("pastapiselli","Pasta e piselli",25,"zuppa",["veg","legumi"],[["pasta corta",160,"g","D",.4],["piselli",1,"bar.","D",1.2],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["parmigiano",30,"g","L",.6]],[
["Trita la cipolla e falla appassire in pentola con olio.",4],"Aggiungi i piselli scolati, il dado e 600 ml d'acqua calda.",["Al bollore butta la pasta e cuoci mescolando spesso.",11],"Deve restare morbida e un po' brodosa: se serve aggiungi acqua.","Spegni, manteca con il parmigiano e riposa 2 minuti."]),
R("frittataspinaci","Frittata di spinaci e ricotta",20,"uova",["veg","uova"],[["uova",5,"pz","L",1.4],["spinaci",250,"g","V",1.25,1],["ricotta",120,"g","L",.85],["parmigiano",20,"g","L",.4],["pane",120,"g","B",.5]],[
["Fai appassire gli spinaci in padella con olio e sale, poi strizzali e tritali.",4],"Sbatti le uova con parmigiano e pepe, unisci spinaci e ricotta a fiocchi.",["Versa in padella calda unta d'olio e cuoci coperto a fuoco basso.",8],["Gira con l'aiuto di un piatto e finisci la cottura.",3],"Servi con il pane, calda o tiepida."]),
R("uovaasparagi","Uova e asparagi al parmigiano",20,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["asparagi",400,"g","V",3.2,1],["parmigiano",30,"g","L",.6],["burro",20,"g","L",.2],["pane",120,"g","B",.5]],[
"Spezza la parte dura degli asparagi e taglia i gambi a metà.",["Cuocili in padella con burro, due dita d'acqua e sale, coperti, finché sono teneri.",9],"Scopri e fai asciugare l'acqua rimasta.",["Rompi le uova sugli asparagi, copri e cuoci.",4],"Copri di parmigiano e pepe e servi con il pane."]),
R("frittatinececi","Frittatine di ceci e zucchine",25,"altro",["veg","legumi"],[["farina di ceci",150,"g","D",.75],["zucchine",250,"g","V",.7,1],["cipolla",1,"pz","V",.25],["insalata mista",150,"g","V",1,1]],[
"Mescola la farina di ceci con 220 ml d'acqua, sale e un cucchiaio d'olio, sciogliendo i grumi.","Gratta le zucchine, strizzale e uniscile alla pastella con la cipolla affettata fine.",["Lascia riposare la pastella.",5],["Cuoci a cucchiaiate in padella ben unta, circa tre minuti per lato, in due volte.",12],"Servi calde con l'insalata."]),
R("crostonicavolonero","Crostoni di cannellini e cavolo nero",20,"altro",["veg","legumi"],[["fagioli cannellini",1,"bar.","D",1.1],["cavolo nero",250,"g","V",1.15,1],["pane",200,"g","B",.8]],[
"Togli la costa dura al cavolo nero e taglia le foglie a strisce.",["Cuocilo in padella con olio, aglio, sale e un bicchiere d'acqua, coperto.",12],["Aggiungi i cannellini scolati e schiacciane metà.",3],"Tosta il pane in un'altra padella e strofinalo con l'aglio.","Copri i crostoni con le verdure, olio a crudo e pepe."]),
R("polentafunghi","Polenta morbida, funghi e gorgonzola",25,"altro",["veg"],[["polenta istantanea",150,"g","D",.4],["funghi champignon",300,"g","V",1.9,1],["gorgonzola",80,"g","L",1.3],["prezzemolo",1,"mazzetto","V",.7,1]],[
["Affetta i funghi e cuocili in padella con olio e aglio a fuoco vivace. Sala alla fine.",9],"Porta a bollore 700 ml d'acqua salata.",["Versa la polenta a pioggia e mescola con una frusta finché è morbida.",5],"Spegni e sciogli dentro metà del gorgonzola.","Servi con funghi, il resto del gorgonzola e prezzemolo."]),
R("pollocurry","Pollo al curry con riso",25,"altro",["carne"],[["petto di pollo",300,"g","C",3.6,1],["latte di cocco",200,"ml","D",1],["curry in polvere",2,"cucch.","D",.2],["cipolla",1,"pz","V",.25],["riso basmati",150,"g","D",.55]],[
["Cuoci il riso in acqua salata.",11],["Intanto affetta la cipolla e falla appassire in padella con olio.",4],["Aggiungi il pollo a bocconcini e il curry e rosola.",4],["Versa il latte di cocco, sala e cuoci finché il pollo è bianco anche al centro.",8],"Servi con il riso."]),
R("merluzzolivornese","Merluzzo alla livornese",25,"altro",["pesce"],[["merluzzo",300,"g","C",4.5,1],["pelati",1,"bar.","D",1.1],["olive nere",50,"g","D",.5],["capperi",10,"g","D",.2],["cipolla",1,"pz","V",.25],["pane",150,"g","B",.6]],[
["Affetta la cipolla e ammorbidiscila in padella con olio.",4],["Aggiungi pelati schiacciati, olive e capperi e fai restringere.",9],["Appoggia il merluzzo nel sugo, copri e cuoci finché si sfalda.",7],"Assaggia di sale e servi con il pane."]),
R("pastalenticchie","Pasta al ragù di lenticchie",30,"pasta",["veg","legumi"],[["pasta corta",180,"g","D",.45],["lenticchie cotte",1,"bar.","D",1.1],["passata di pomodoro",250,"g","D",.6],["carota",1,"pz","V",.2],["cipolla",1,"pz","V",.25],["sedano",1,"pz","V",.3,1]],[
["Trita carota, cipolla e sedano e rosolali in padella con olio.",7],["Aggiungi lenticchie scolate, passata e mezzo bicchiere d'acqua. Sala e cuoci a fuoco dolce.",15],["Intanto cuoci la pasta in acqua salata.",10],"Condisci la pasta e finisci con un filo d'olio e pepe."]),
R("pastacarciofi","Pasta con carciofi e pecorino",35,"pasta",["veg"],[["pasta corta",180,"g","D",.45],["carciofi",4,"pz","V",3.2,1],["limone",1,"pz","V",.5,1],["pecorino",40,"g","L",.9]],[
"Pulisci i carciofi: via foglie dure, punte e fieno. Tagliali a spicchi sottili e tienili in acqua e limone.",["Scolali e cuocili in padella con olio, aglio e un bicchiere d'acqua, coperti.",15],["Intanto cuoci la pasta in acqua salata.",10],"Salta la pasta con i carciofi e un po' d'acqua di cottura.","Spegni e aggiungi pecorino e pepe."]),
R("pastanorma","Pasta alla Norma",40,"pasta",["veg"],[["pasta corta",180,"g","D",.45],["melanzane",400,"g","V",1.05,1],["pelati",1,"bar.","D",1.1],["ricotta",80,"g","L",.55],["basilico",1,"mazzetto","V",.9,1]],[
"Taglia le melanzane a dadini.",["Friggile in padella con abbondante olio, girandole, finché sono morbide e dorate. Scolale su carta e sala.",14],["In un'altra padella cuoci i pelati schiacciati con olio, aglio e sale.",12],["Intanto cuoci la pasta.",10],"Unisci pasta, sugo e melanzane. Servi con basilico e ricotta a fiocchi (la tradizione vuole quella salata)."]),
R("risottoradicchio","Risotto radicchio e noci",35,"riso",["veg"],[["riso carnaroli",160,"g","D",.7],["radicchio",250,"g","V",1.15,1],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["noci",30,"g","D",.8],["parmigiano",30,"g","L",.6]],[
"Trita la cipolla e taglia il radicchio a striscioline. Scalda 800 ml d'acqua con il dado.",["Appassisci la cipolla in olio, poi aggiungi il radicchio.",6],"Unisci il riso e tostalo 1 minuto.",["Aggiungi il brodo un mestolo alla volta, mescolando.",17],"Spegni, manteca con il parmigiano e finisci con le noci spezzate."]),
R("risottozafferano","Risotto allo zafferano",30,"riso",["veg"],[["riso carnaroli",160,"g","D",.7],["zafferano",1,"bustina","D",1.3],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["burro",30,"g","L",.35],["parmigiano",40,"g","L",.8]],[
"Scalda 800 ml d'acqua con il dado e sciogli lo zafferano in mezzo bicchiere di brodo.",["Fai appassire la cipolla tritata con metà del burro, senza colorirla.",5],"Aggiungi il riso e tostalo 1 minuto.",["Cuoci aggiungendo brodo poco alla volta.",17],"Versa lo zafferano, spegni e manteca con il resto del burro e il parmigiano."]),
R("risottoasparagi","Risotto agli asparagi",40,"riso",["veg"],[["riso carnaroli",160,"g","D",.7],["asparagi",350,"g","V",2.8,1],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["burro",20,"g","L",.2],["parmigiano",30,"g","L",.6]],[
"Elimina la base dura degli asparagi. Taglia i gambi a rondelle e tieni intere le punte. Scalda 800 ml d'acqua con il dado.",["Cuoci la cipolla tritata e i gambi in olio con un goccio di brodo.",8],"Aggiungi il riso e tostalo 1 minuto.",["Cuoci aggiungendo brodo poco alla volta. Le punte vanno dentro a metà cottura.",17],"Spegni e manteca con burro e parmigiano."]),
R("risiebisi","Risi e bisi",30,"riso",["veg","legumi"],[["riso carnaroli",160,"g","D",.7],["piselli",1,"bar.","D",1.2],["cipolla",1,"pz","V",.25],["dado vegetale",1,"pz","D",.2],["prezzemolo",1,"mazzetto","V",.7,1],["burro",20,"g","L",.2],["parmigiano",30,"g","L",.6]],[
"Scalda un litro d'acqua con il dado.",["Appassisci la cipolla tritata in olio e aggiungi i piselli scolati.",5],"Unisci il riso e mescola 1 minuto.",["Versa quasi tutto il brodo insieme e cuoci a fuoco medio, mescolando ogni tanto: è più brodoso di un risotto.",17],"Spegni e aggiungi burro, parmigiano e prezzemolo tritato."]),
R("zuppaorzofunghi","Zuppa d'orzo e funghi",45,"zuppa",["veg"],[["orzo perlato",140,"g","D",.5],["funghi champignon",300,"g","V",1.9,1],["carota",1,"pz","V",.2],["cipolla",1,"pz","V",.25],["patate",200,"g","V",.35],["dado vegetale",1,"pz","D",.2]],[
"Trita cipolla e carota, taglia a dadini le patate e affetta i funghi.",["Rosola cipolla, carota e funghi in pentola con olio.",8],["Aggiungi orzo sciacquato, patate, dado e un litro d'acqua calda. Cuoci coperto a fuoco dolce.",30],"Riposa 2 minuti e servi con olio a crudo e pepe."]),
R("zuppacavolonero","Zuppa toscana di cavolo nero e cannellini",45,"zuppa",["veg","legumi"],[["cavolo nero",300,"g","V",1.35,1],["fagioli cannellini",2,"bar.","D",2.2],["patate",200,"g","V",.35],["carota",1,"pz","V",.2],["cipolla",1,"pz","V",.25],["passata di pomodoro",100,"g","D",.25],["pane",150,"g","B",.6]],[
"Trita cipolla e carota, taglia le patate a dadini. Togli la costa al cavolo nero e taglialo a strisce.",["Soffriggi cipolla e carota in pentola con olio.",5],["Aggiungi patate, cavolo, passata, sale e 800 ml d'acqua calda. Cuoci coperto.",22],["Unisci i cannellini, metà interi e metà schiacciati, e continua.",8],"Metti il pane tostato nei piatti e versaci sopra la zuppa con un filo d'olio."]),
R("minestraporri","Minestra di porri e patate",35,"zuppa",["veg"],[["porri",2,"pz","V",1.6,1],["patate",450,"g","V",.8],["dado vegetale",1,"pz","D",.2],["parmigiano",30,"g","L",.6],["pane",150,"g","B",.6]],[
"Affetta i porri a rondelle e lavali bene. Taglia le patate a dadini piccoli.",["Appassisci i porri in pentola con olio, a fuoco basso.",7],["Aggiungi patate, dado e 700 ml d'acqua calda. Cuoci coperto.",18],"Schiaccia le patate nella pentola con la forchetta, finché la minestra è vellutata.","Aggiungi il parmigiano e servi con dadini di pane tostati in padella."]),
R("pastapatateprovola","Pasta e patate con scamorza",40,"zuppa",["veg"],[["pasta corta",140,"g","D",.35],["patate",400,"g","V",.7],["cipolla",1,"pz","V",.25],["sedano",1,"pz","V",.3,1],["passata di pomodoro",50,"g","D",.1],["scamorza",100,"g","L",1.2],["parmigiano",20,"g","L",.4]],[
"Trita cipolla e sedano e taglia le patate a dadini.",["Soffriggi tutto in pentola con olio.",6],["Aggiungi passata, sale e 700 ml d'acqua calda. Cuoci coperto.",12],["Butta la pasta e cuoci mescolando spesso, aggiungendo acqua se serve.",11],"Spegni, unisci scamorza a dadini e parmigiano, copri 2 minuti e servi densa."]),
R("bietolepatateuova","Bietole e patate con uova sode",35,"uova",["veg","uova"],[["uova",4,"pz","L",1.1],["bietole",400,"g","V",1.4,1],["patate",400,"g","V",.7]],[
"Pela le patate e tagliale a tocchetti. Lava le bietole e tagliale a strisce.",["Cuoci le patate in acqua salata.",10],["Aggiungi le bietole nella stessa pentola e finisci di cuocere.",7],["Intanto cuoci le uova in un pentolino, contando dal bollore.",9],["Scola le verdure e ripassale in padella con olio, aglio e peperoncino, schiacciando le patate.",5],"Servi con le uova sgusciate, tagliate a metà."]),
R("lenticchiesalsiccia","Lenticchie e salsiccia in umido",30,"altro",["carne","legumi"],[["lenticchie cotte",2,"bar.","D",2.2],["salsiccia",250,"g","C",2.75,1],["passata di pomodoro",200,"g","D",.5],["carota",1,"pz","V",.2],["cipolla",1,"pz","V",.25],["pane",120,"g","B",.5]],[
["Spezza la salsiccia e rosolala in padella senza olio.",6],["Aggiungi carota e cipolla tritate e lasciale ammorbidire.",5],["Unisci lenticchie scolate, passata e mezzo bicchiere d'acqua. Cuoci coperto a fuoco dolce.",15],"Regola di sale e pepe e servi con il pane."]),
R("polpettesugo","Polpette al sugo",40,"altro",["carne","uova"],[["macinato di manzo",300,"g","C",3.6,1],["uova",1,"pz","L",.3],["pane grattugiato",40,"g","D",.1],["parmigiano",30,"g","L",.6],["passata di pomodoro",400,"g","D",.95],["pane",150,"g","B",.6]],[
"Impasta macinato, uovo, pangrattato, parmigiano, sale e pepe. Se è duro aggiungi un goccio d'acqua.","Forma una dozzina di polpette piccole: cuociono prima.",["Rosolale in padella con olio, girandole.",6],["Aggiungi passata, uno spicchio d'aglio, sale e mezzo bicchiere d'acqua. Cuoci coperto a fuoco dolce, finché dentro non sono più rosa.",20],"Servi con il pane per il sugo."]),
R("polpettetonno","Polpette di tonno e patate",45,"altro",["pesce","uova"],[["tonno in scatola",2,"bar.","D",2.6],["patate",350,"g","V",.6],["uova",1,"pz","L",.3],["pane grattugiato",60,"g","D",.2],["prezzemolo",1,"mazzetto","V",.7,1],["insalata mista",150,"g","V",1,1]],[
["Pela le patate, tagliale a pezzi piccoli e lessale in acqua salata.",13],["Scolale, schiacciale con la forchetta e lasciale intiepidire.",5],"Unisci tonno ben sgocciolato, uovo, prezzemolo, metà del pangrattato, sale e pepe.","Forma delle polpette piatte e passale nel resto del pangrattato.",["Cuocile in padella con olio, girandole una volta con delicatezza.",9],"Servi con l'insalata."]),
R("ciambotta","Verdure estive in umido con pane",40,"altro",["veg"],[["melanzane",300,"g","V",.8,1],["zucchine",250,"g","V",.7,1],["peperone",1,"pz","V",.9,1],["patate",250,"g","V",.45],["cipolla",1,"pz","V",.25],["pelati",1,"bar.","D",1.1],["pane",150,"g","B",.6]],[
"Taglia le verdure a dadini, tenendo separate le patate.",["Rosola cipolla, patate e peperone in pentola con olio.",8],["Aggiungi melanzane, zucchine, pelati schiacciati e sale. Cuoci coperto a fuoco medio-basso.",22],"Scopri e fai asciugare un paio di minuti se è troppo liquido.","Servi calda o tiepida con il pane."]),
R("farropomodorini","Farro con pomodorini, mozzarella e basilico",30,"altro",["veg"],[["farro perlato",160,"g","D",.9],["pomodorini",250,"g","V",1.5,1],["mozzarella",125,"g","L",1],["olive nere",40,"g","D",.4],["basilico",1,"mazzetto","V",.9,1]],[
["Cuoci il farro in acqua salata.",22],"Intanto taglia i pomodorini a metà e condiscili con olio e sale, così fanno il loro succo.","Scola il farro e raffreddalo un attimo sotto l'acqua.","Mescola con pomodorini, mozzarella a dadini, olive e basilico spezzato."])
];
var BASE_N=RECIPES.length,RMAP={};
/* Le ricette delle altre persone di casa: si vedono e si usano nel menù, ma le modifica solo chi le ha scritte. */
var OTHERS=[];
/* Sicurezza: le ricette che arrivano da fuori (database, altra persona, backup) vengono rimesse in forma: solo testi e numeri dei tipi attesi. */
var RBASES=["pasta","riso","zuppa","uova","altro","out","free"];
function txt(v,n){return typeof v==="string"?v.slice(0,n||200):typeof v==="number"&&isFinite(v)?String(v):""}
function nmb(v,lo,hi,d){var n=Number(v);return isFinite(n)?Math.max(lo,Math.min(hi,n)):d}
function cleanRecipe(r){if(!r||typeof r!=="object"||!Array.isArray(r.ings)||!Array.isArray(r.steps))return null;
  var id=txt(r.id,40);if(!/^[\w-]+$/.test(id))return null;
  r.id=id;r.name=txt(r.name,120)||"Ricetta";r.t=Math.round(nmb(r.t,1,600,30));r.base=RBASES.indexOf(r.base)>-1?r.base:"altro";
  r.tags=(Array.isArray(r.tags)?r.tags:[]).filter(function(t){return typeof t==="string"&&TAGL[t]});
  r.ings=r.ings.slice(0,80).filter(function(g){return g&&typeof g==="object"}).map(function(g){var a=AISLES[g.a]?g.a:"X";return{n:txt(g.n,80),q:nmb(g.q,0,1e5,0),u:txt(g.u,12),a:a,p:nmb(g.p,0,1e4,.8),f:a==="V"||a==="C"}}).filter(function(g){return g.n});
  r.steps=r.steps.slice(0,60).filter(function(x){return x&&typeof x==="object"}).map(function(x){var o={x:txt(x.x,600)};var m=nmb(x.m,0,600,0);if(m)o.m=Math.round(m);return o}).filter(function(x){return x.x});
  return r}
function syncCustom(list){RECIPES.length=BASE_N;var mine={};(list||[]).forEach(function(r){if(!cleanRecipe(r))return;RECIPES.push(r);mine[r.id]=1});
  OTHERS.forEach(function(o){o.name=txt(o.name,40);(o.custom||[]).forEach(function(r){if(!r||!r.id||mine[r.id]||!cleanRecipe(r))return;mine[r.id]=1;var x=clone(r);x.custom=false;x.ro=true;x.owner=o.name||"l'altra persona";x.ouid=o.uid;RECIPES.push(x)})});
  Object.keys(RMAP).forEach(function(k){delete RMAP[k]});RECIPES.forEach(function(r){RMAP[r.id]=r})}
function setOthers(list){var j=JSON.stringify(list||[]);if(j===JSON.stringify(OTHERS))return;OTHERS=JSON.parse(j);syncCustom(state?state.custom:[]);if(state){photoPrune();renderAll()}}
syncCustom([]);
var recipe=function(id){return RMAP[id]||null};
var PFIX={"petto di pollo":13.7/12};
function uOf(g){return g.u==="g"||g.u==="ml"?1000:1}
function ipr(g){var o=state&&state.prices&&state.prices[g.n];if(o>0)return o*g.q/uOf(g);var r=state&&state.plog&&g.u!=="cucch."&&realP()[g.n];if(r&&g.q)return r.p*g.q/uOf(g);return g.p*(PFIX[g.n]||1)}
var rcost=function(r){return r.ings.reduce(function(a,i){return a+ipr(i)},0)};
function unitLab(u){return u==="g"?"€/kg":u==="ml"?"€/l":(!u||u==="pz")?"€/pz":"€/"+u}
function priceRows(){var m={};
  RECIPES.concat(BF.map(function(b){return{ings:b.ings}})).forEach(function(r){r.ings.forEach(function(g){if(!g.q)return;
    var x=m[g.n]||(m[g.n]={n:g.n,u:g.u,s:0,c:0});if(x.u!==g.u)return;x.s+=g.p*(PFIX[g.n]||1)/g.q*uOf(g);x.c++})});
  return Object.keys(m).sort().map(function(k){var x=m[k];return{n:x.n,u:x.u,d:x.s/x.c}})}
var priceOpen=false;
var isMP=function(r){return r.tags.indexOf("carne")>-1||r.tags.indexOf("pesce")>-1};
var lvl=function(r){return r.t<=15?"z":r.t<=25?"s":"n"};

/* ---------- Stato e salvataggio ---------- */
var LS="cosasicena.v1";
var state,cm=null,ov=null,tab="oggi",sync="local";
function bi(n,q,u,a,p){return{n:n,q:q,u:u,a:a,p:p,f:a==="V"||a==="C"}}
var BF=[{id:"std",n:"Latte, caffè e biscotti",ings:[]},
 {id:"cap",n:"Cappuccino e brioche",ings:[bi("brioche",2,"pz","B",1.6)]},
 {id:"yog",n:"Yogurt, frutta e cereali",ings:[bi("yogurt",250,"g","L",.9),bi("banane",2,"pz","V",.5),bi("cereali",60,"g","D",.5)]},
 {id:"pan",n:"Pane, ricotta e miele",ings:[bi("pane",120,"g","B",.5),bi("ricotta",100,"g","L",.7),bi("miele",20,"g","D",.3)]},
 {id:"por",n:"Porridge di avena e mela",ings:[bi("fiocchi d'avena",80,"g","D",.3),bi("mele",2,"pz","V",.7)]},
 {id:"tos",n:"Pane tostato in padella e marmellata",ings:[bi("pane in cassetta",4,"pz","B",.6),bi("marmellata",40,"g","D",.3)]}];
var BFMAP={};BF.forEach(function(b){BFMAP[b.id]=b});
function bfBad(o){return state.week.prefs.no.some(function(t){return o.ings.some(function(i){return i.n.toLowerCase().indexOf(t)>-1})})}
function bfName(b){return b.o==="skip"?"Salto la colazione":b.o==="free"?(b.t||"Scrivi cosa mangi"):(BFMAP[b.o]?BFMAP[b.o].n:"Latte, caffè e biscotti")}
function bfRoll(){
  var w=state.week,used={};w.breakfasts.forEach(function(b){if(b.m&&BFMAP[b.o])used[b.o]=1});
  var n=0;w.breakfasts.forEach(function(b,j){if(b.m)return;
    var c=BF.filter(function(o){return!bfBad(o)&&!used[o.id]});if(!c.length){used={};c=BF.filter(function(o){return!bfBad(o)})}
    if(!c.length)return;var pick=c[Math.floor(Math.random()*c.length)];b.o=pick.id;used[pick.id]=1;n++});
  return n}
function bfHtml(j){
  var b=state.week.breakfasts[j],opts=BF.map(function(o){return'<option value="'+o.id+'"'+(b.o===o.id?" selected":"")+'>'+esc(o.n)+(bfBad(o)?" (evitata)":"")+'</option>'}).join("")+'<option value="skip"'+(b.o==="skip"?" selected":"")+'>Salto la colazione</option><option value="free"'+(b.o==="free"?" selected":"")+'>Scrivo io…</option>';
  return'<select data-chg="bf" data-i="'+j+'" aria-label="Colazione">'+opts+'</select>'+(b.o==="free"?'<input type="text" value="'+esc(b.t)+'" data-chg="bft" data-i="'+j+'" placeholder="Cosa mangi a colazione?">':"")}
var LMODES=[["free","Libero"],["cook","Cucino"],["left","Avanzi"],["out","Fuori"],["delivery","Delivery"]];
function leftRecipe(j){var d=state.week.dinners[j];return d&&d.mode==="cook"?recipe(d.rid):null}
function isDouble(i){var l=state.week.lunchPlan[i];return!!(l&&l.mode==="left")}
function lunchBlock(j){
  var lp=state.week.lunchPlan[j],r=recipe(lp.rid),a='data-i="'+j+'" data-k="l"',h="";
  if(lp.mode==="free")h+='<input type="text" value="'+esc(state.week.lunches[j])+'" data-chg="lunch" data-i="'+j+'" placeholder="Cosa mangiate? (lo scrivi tu)">';
  else if(lp.mode==="left"){var lr0=leftRecipe(j);
    h+=lr0?'<p class="small" style="margin:0">Avanzi di <b>'+esc(lr0.name)+'</b> della sera prima: la cena si cucina doppia e la spesa lo tiene già in conto.</p>':'<p class="small muted" style="margin:0">La sera prima non si cucina: niente avanzi. Scegli un\'altra cosa.</p>'}
  else if(lp.mode==="cook"){
    h+='<div>'+(r?'<button class="link" data-act="pick" '+a+'>'+esc(r.name)+'</button><div class="row" style="margin-top:6px"><span class="pill">'+r.t+' min</span><span class="pill">≈ '+eur(rcost(r))+'</span>'+(isMP(r)?'<span class="pill tk">'+(r.tags.indexOf("pesce")>-1?"Pesce":"Carne")+'</span>':"")+'</div>':'<button class="btn" data-act="pick" '+a+'>Scegli un piatto</button>')+'</div>';
    h+='<div class="row sb">'+seg("energy",[["n","Normale"],["s","Corta"],["z","Zero voglia"]],lp.energy,a)+'<button class="btn sm" data-act="swap" '+a+'>Cambia</button></div>'}
  else h+='<p class="muted small" style="margin:0">Non cucini: nessun ingrediente in lista.</p>';
  return h}
/* ---- ricordi: voti e foto ---- */
var PHK="cosasicena.photos";
/* Foto: copia sul dispositivo in localStorage (al massimo 50, si tengono le più recenti e quelle delle ricette).
   Con l'accesso fatto le foto vanno anche online (Supabase Storage, spazio privato della casa) e state.photos
   ne tiene l'elenco, così l'altro dispositivo le scarica quando servono. */
var PHC=null,PHPEND="cosasicena.photos.pending",phFetch={};
function photoAll(){if(PHC)return PHC;try{PHC=JSON.parse(localStorage.getItem(PHK)||"{}")||{}}catch(e){PHC={}}return PHC}
function photoCache(key,data){
  var all=photoAll();if(data)all[key]=data;else delete all[key];
  var ks=Object.keys(all).sort();while(ks.length>50){delete all[ks.shift()]}
  try{localStorage.setItem(PHK,JSON.stringify(all));return true}catch(e){PHC=null;return false}}
function phPend(){try{return JSON.parse(localStorage.getItem(PHPEND)||"{}")||{}}catch(e){return{}}}
function phPendSet(o){try{localStorage.setItem(PHPEND,JSON.stringify(o))}catch(e){}}
function online(){return!!(window.CSCSync&&CSCSync.active())}
function photoSet(key,data){
  var ok=photoCache(key,data);
  if(online()){var pd=phPend();pd[key]=data?1:-1;phPendSet(pd);photoPush()}
  return ok}
/* Manda online le foto in attesa (nuove o tolte). Si riprova a ogni avvio e quando torna la rete. */
function photoPush(){
  if(!online()||navigator.onLine===false)return;var pd=phPend();
  Object.keys(pd).forEach(function(k){
    var d=photoAll()[k];
    if(pd[k]===1&&!d){var q=phPend();delete q[k];phPendSet(q);return}
    (pd[k]===1?CSCSync.photoUp(k,d):CSCSync.photoDel(k)).then(function(){
      var q=phPend();delete q[k];phPendSet(q);
      if(pd[k]===1)state.photos[k]={at:Date.now()};else delete state.photos[k];
      state.updatedAt=Date.now();saveLocal();scheduleWrite()}).catch(function(){})})}
/* Dopo un aggiornamento dall'altra persona: via dal dispositivo le foto che lei ha tolto. */
function photoPrune(){
  if(!online())return;var pd=phPend(),all=photoAll(),ch=false;
  Object.keys(all).forEach(function(k){var o=/^o:([^:]+):(.*)$/.exec(k);
    if(o?!OTHERS.some(function(x){return x.uid===o[1]&&x.photos[o[2]]}):(!state.photos[k]&&!pd[k])){delete all[k];ch=true}});
  if(ch)try{localStorage.setItem(PHK,JSON.stringify(all))}catch(e){}}
/* La prima volta che il dispositivo entra nello spazio di casa, le foto che aveva vanno online. */
function photoMigrate(){
  if(!online())return;var inf=CSCSync.info(),fl="cosasicena.photos.up."+(inf.hid||"x")+"."+(inf.uid||"x");
  if(localStorage.getItem(fl))return;
  var pd=phPend();Object.keys(photoAll()).forEach(function(k){if(!state.photos[k])pd[k]=1});phPendSet(pd);
  try{localStorage.setItem(fl,"1")}catch(e){}photoPush()}
function photoGet(key){
  var c=photoAll()[key];if(c)return c;
  if(state.photos[key])return photoFetch(key,key,null);
  /* Niente foto mia: per una ricetta si usa quella di chi l'ha scritta, o di un'altra persona di casa. */
  if(key.slice(0,2)!=="r:"||!online())return"";
  var r=recipe(key.slice(2)),os=OTHERS.filter(function(o){return o.photos[key]});
  if(r&&r.ouid)os.sort(function(a){return a.uid===r.ouid?-1:1});
  if(!os.length)return"";var ck="o:"+os[0].uid+":"+key;
  return photoAll()[ck]||photoFetch(ck,key,os[0].uid)}
function photoFetch(ck,key,owner){
  if(online()&&!(phFetch[ck]>Date.now())){
    phFetch[ck]=Date.now()+60000;
    CSCSync.photoDown(key,owner).then(function(d){if(d){photoCache(ck,d);renderMain();if(ov&&ov.type==="recipe")renderOv()}}).catch(function(){})}
  return""}
/* ---------- Leggere foto e link: testo dalle foto (sul telefono, gratis), codici a barre, pagine di ricette ---------- */
function absUrl(p){return new URL(p,location.href).href}
var loaded={};
function loadScript(src){return loaded[src]||(loaded[src]=new Promise(function(ok,ko){var sc=document.createElement("script");sc.src=src;sc.onload=function(){ok()};sc.onerror=function(){delete loaded[src];ko(new Error("Non riesco a caricare il lettore: serve la rete la prima volta."))};document.head.appendChild(sc)}))}
/* Apre la foto rimpicciolita. Prima col collegamento diretto al file (poca memoria), poi rileggendolo intero, e un'ultima volta dopo una pausa:
   l'iPhone a volte rifiuta il primo tentativo quando la foto arriva da iCloud o la memoria è piena. */
function shrinkTo(file,max){
  function draw(src){return new Promise(function(ok,ko){var im=new Image();im.onerror=function(){ko(new Error("foto non apribile"))};
    im.onload=function(){try{var sc=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));
      var g=c.getContext("2d");if(!g||!im.width)throw new Error("memoria piena");g.drawImage(im,0,0,c.width,c.height);ok(c)}catch(e){ko(e)}};im.src=src})}
  function direct(){var u=URL.createObjectURL(file),end=function(){URL.revokeObjectURL(u)};return draw(u).then(function(c){end();return c},function(e){end();throw e})}
  function whole(){return new Promise(function(ok,ko){var fr=new FileReader();fr.onerror=function(){ko(fr.error||new Error("file non leggibile"))};fr.onload=function(){ok(String(fr.result))};fr.readAsDataURL(file)}).then(draw)}
  return direct().catch(whole).catch(function(){return new Promise(function(r){setTimeout(r,600)}).then(whole)}).catch(function(e){try{console.warn("foto",e)}catch(z){}
    throw new Error("Non riesco ad aprire questa foto. Se è su iCloud aprila prima nell'app Foto, aspetta che si carichi e riprova.")})}
/* Safari tiene in memoria le copie delle foto finché non si svuotano: dopo qualche lettura non ne crea più. */
function freeCanvas(c){if(c){c.width=0;c.height=0}}
var ocrW=null,ocrProg=null;
/* Nell'app iPhone il testo lo legge Apple Vision (plugin nativo LeggiTesto): veloce, gratis, anche scritto a mano. Sul sito resta tesseract. */
function nativeOcr(){try{var C=window.Capacitor;return C&&C.isNativePlatform&&C.isNativePlatform()&&C.isPluginAvailable&&C.isPluginAvailable("LeggiTesto")&&C.Plugins&&C.Plugins.LeggiTesto||null}catch(e){return null}}
function ocrReady(){return!!ocrW||!!nativeOcr()}
/* Apple Vision non dà una vera percentuale: ogni riga vale 30, 50 o 100, e 50 è normale anche su un testo letto benissimo.
   Se la media è bassa si guarda il testo: se è fatto di parole vere e quantità, la lettura è buona. */
function wordy(t){var w=String(t||"").split(/\s+/).filter(function(x){return/[a-zà-ù0-9½¼¾]/i.test(x)}),all=String(t||"").split(/\s+/).filter(Boolean).length,
    good=w.filter(function(x){var y=x.toLowerCase().replace(/^[^a-zà-ù0-9½¼¾]+|[^a-zà-ù0-9½¼¾]+$/g,"");return/^[a-zà-ù'’]{2,}$/.test(y)&&/[aeiouyà-ù]/.test(y)&&!/(.)\1\1|[bcdfghjklmnpqrstvwxz]{5}/.test(y)||/^[\d½¼¾][\d.,\/x½¼¾-]*(g|gr|kg|ml|cl|dl|l|°|°c|h|min)?$/.test(y)});
  return good.length>=3&&good.length>=all*.65}
/* Una chiamata al lettore dell'iPhone, con un tempo massimo: se non risponde l'app non resta ferma su "Leggo la foto". */
function natRead(nat,cv,q){return new Promise(function(ok,ko){var t=setTimeout(function(){var e=new Error("Il lettore dell'iPhone non risponde. Chiudi e riapri l'app, poi riprova.");e.slow=true;ko(e)},25000);
  nat.leggi({image:cv.toDataURL("image/jpeg",q).split(",")[1]}).then(function(r){clearTimeout(t);ok(r||{})},function(e){clearTimeout(t);ko(e)})})}
/* Il lettore si prepara mentre scegli la foto, così quando arriva è già pronto. */
function ocrWarm(){if(ocrW||nativeOcr())return;loadScript(absUrl("vendor/ocr/tesseract.min.js")).then(function(){if(!ocrW)ocrW=Tesseract.createWorker("ita",1,{workerPath:absUrl("vendor/ocr/worker.min.js"),corePath:absUrl("vendor/ocr/"),langPath:absUrl("vendor/ocr"),
  logger:function(m){if(ocrProg&&m&&m.status==="recognizing text")ocrProg(m.progress||0)}}).catch(function(e){ocrW=null;throw e})}).catch(function(){})}
/* Ruota una foto di 90° o 270°: le pagine fotografate di lato si leggono solo dritte. */
function rotCanvas(cv,deg){var c=document.createElement("canvas");c.width=cv.height;c.height=cv.width;var g=c.getContext("2d");g.translate(c.width/2,c.height/2);g.rotate(deg*Math.PI/180);g.drawImage(cv,-cv.width/2,-cv.height/2);return c}
/* Pagine su due colonne: si leggono prima tutta la colonna di sinistra, poi quella di destra.
   it = righe o parole con riquadro {t,x0,y0,x1,y1}; un titolo che passa sopra le colonne divide la pagina in fasce. */
function layoutText(it,flat){
  it=it.filter(function(w){return w.t&&/[a-zà-ù0-9]/i.test(w.t)});if(it.length<6)return null;
  var hs=it.map(function(w){return w.y1-w.y0}).sort(function(a,b){return a-b}),h=hs[hs.length>>1]||.01;
  var L=Math.min.apply(null,it.map(function(w){return w.x0})),R=Math.max.apply(null,it.map(function(w){return w.x1})),W=R-L,N=400;
  function rows(list){var s=list.slice().sort(function(a,b){return(a.y0+a.y1)-(b.y0+b.y1)}),out=[];
    s.forEach(function(w){var cy=(w.y0+w.y1)/2,r=out[out.length-1];if(r&&Math.abs(cy-r.cy)<h*.6){r.w.push(w);r.cy=(r.cy*(r.w.length-1)+cy)/r.w.length}else out.push({cy:cy,w:[w]})});
    out.forEach(function(r){r.w.sort(function(a,b){return a.x0-b.x0})});return out}
  var all=rows(it),cov=[];if(flat)return all.map(function(r){return r.w.map(function(w){return w.t}).join(" ")}).join("\n");for(var k=0;k<=N;k++)cov.push(0);
  it.forEach(function(w){for(var x=Math.floor((w.x0-L)/W*N);x<=Math.ceil((w.x1-L)/W*N)&&x<=N;x++)cov[x]++});
  var lim=Math.max(2,Math.round(it.length*.12)),gaps=[],st=-1;
  for(var x=0;x<=N;x++){if(cov[x]<=lim){if(st<0)st=x}else if(st>-1){if(x-st>=N*.015)gaps.push([L+st/N*W,L+x/N*W]);st=-1}}
  /* Tabella "zucca ..... 800 g": una colonna di sole quantità non è una colonna di testo, si legge riga per riga. */
  var tab=false;gaps=gaps.filter(function(g){var side=function(f){var a=it.filter(f);return a.length>1&&a.filter(function(w){return QONLY.test(w.t.trim())}).length>=a.length*.6},
    m=(g[0]+g[1])/2,near=function(w){return!(w.x0<g[0]&&w.x1>g[1])};
    if(side(function(w){return near(w)&&w.x0>m})||side(function(w){return near(w)&&w.x1<m})){tab=true;return false}return g[0]>L+W*.2&&g[1]<L+W*.8});
  function rowT(r){return r.w.map(function(w){return w.t}).join(" ")}
  if(!gaps.length){if(tab)return all.map(rowT).join("\n");
    /* Colonne solo in un pezzo di pagina ("per il ripieno | per decorare | per la bagna"): si leggono una per una. */
    var res=[],found=false;
    for(var i=0;i<all.length;){var gs=[],n=0,multi=0,W0=all[i].w;for(var k=1;k<W0.length;k++)if(W0[k].x0-W0[k-1].x1>h)gs.push([W0[k-1].x1,W0[k].x0]);
      if(gs.length){for(n=1,multi=1;i+n<all.length&&all[i+n].cy-all[i+n-1].cy<h*4;n++){var ng=gs.map(function(g){var a=g[0],b=g[1];all[i+n].w.forEach(function(w){var c=(w.x0+w.x1)/2;if(w.x0<g[1]&&w.x1>g[0]){if(c<(g[0]+g[1])/2)a=Math.max(a,w.x1);else b=Math.min(b,w.x0)}});return[a,b]});
          if(ng.some(function(g){return g[1]-g[0]<h*.8}))break;gs=ng;if(all[i+n].w.length>1)multi++}}
      if(multi>2){var part=all.slice(i,i+n).reduce(function(o,r){return o.concat(r.w)},[]),cs=gs.map(function(g){return(g[0]+g[1])/2}),cl=function(w){var c=(w.x0+w.x1)/2,q=0;while(q<cs.length&&c>cs[q])q++;return q},cols=[];
        for(var q=0;q<=cs.length;q++)cols.push(part.filter(function(w){return cl(w)===q}));
        if(!cols.some(function(c){return c.length>1&&c.filter(function(w){return QONLY.test(w.t.trim())}).length>=c.length*.6})){cols.forEach(function(c){rows(c).forEach(function(r){res.push(rowT(r))})});found=true;i+=n;continue}}
      res.push(rowT(all[i]));i++}
    return found?res.join("\n"):null}
  var cuts=gaps.map(function(g){return(g[0]+g[1])/2});
  function col(w){var cx=(w.x0+w.x1)/2,k=0;while(k<cuts.length&&cx>cuts[k])k++;return k}
  function crosses(w){return gaps.some(function(g){return w.x0<g[0]&&w.x1>g[1]})}
  var out=[],band=[];
  function flush(){for(var k=0;k<=cuts.length;k++)rows(band.filter(function(w){return col(w)===k})).forEach(function(r){out.push(r.w.map(function(w){return w.t}).join(" "))});band=[]}
  /* "Procedimento" da solo a sinistra, sotto un elenco di ingredienti su due colonne: prima si finisce l'elenco. */
  function splitHere(r){if(r.w.length!==1||!PH.test(r.w[0].t)||r.w[0].t.length>30||col(r.w[0])!==0)return false;var dx=band.filter(function(w){return col(w)>0});return dx.length>0&&dx.filter(function(w){return ING_Q.test(w.t)}).length>=dx.length*.6}
  all.forEach(function(r){if(r.w.some(crosses)||splitHere(r)){flush();out.push(r.w.map(function(w){return w.t}).join(" "))}else band=band.concat(r.w)});
  flush();return out.join("\n")}
/* Le righe di tesseract con la loro posizione: una riga che attraversa due colonne si taglia dove c'è un vuoto largo, e la pendenza della foto si corregge. */
function tessLines(d){var ls=[],bl=[],sl=[],hs=[];
  (d&&d.blocks||[]).forEach(function(b){(b.paragraphs||[]).forEach(function(q){(q.lines||[]).forEach(function(l){var w=(l.words||[]).filter(function(x){return x.text&&x.text.trim()&&!(x.confidence<40&&x.text.length<4&&!/\d/.test(x.text))});if(!w.length)return;ls.push(w);bl.push(l.baseline&&l.baseline.x1>l.baseline.x0?l.baseline:null);
    var a=w[0].bbox,z=w[w.length-1].bbox;if(w.length>3)sl.push(((z.y0+z.y1)-(a.y0+a.y1))/2/Math.max(1,(z.x0+z.x1-a.x0-a.x1)/2));w.forEach(function(x){hs.push(x.bbox.y1-x.bbox.y0)})})})});
  if(!ls.length)return[];
  var mid=function(a){a.sort(function(x,y){return x-y});return a[a.length>>1]||0},h=mid(hs),k=mid(sl),out=[];if(Math.abs(k)>.15)k=0;
  ls.forEach(function(w,li){var run=[],put=function(){if(!run.length)return;var x0=run[0].bbox.x0,x1=run[run.length-1].bbox.x1,cy=0;run.forEach(function(x){cy+=(x.bbox.y0+x.bbox.y1)/2-k*(x.bbox.x0+x.bbox.x1)/2});cy/=run.length;
      /* La linea di base è uguale per "zucca" e "800 g"; il centro no, perché le lettere hanno altezze diverse. */
      var b=bl[li];if(b)cy=(b.y0+b.y1)/2-k*(b.x0+b.x1)/2-h/2;
      out.push({t:run.map(function(x){return x.text}).join(" "),x0:x0,x1:x1,y0:cy-h/2,y1:cy+h/2});run=[]};
    w.forEach(function(x){var pv=run[run.length-1];if(/^[|¦]$/.test(x.text)){put();return}if(pv&&x.bbox.x0-pv.bbox.x1>h*1.3)put();run.push(x)});put()});
  return out}
/* Legge il testo di una foto. Nell'app per iPhone legge Apple Vision, sul sito tesseract.
   Se la foto si legge male prova anche girata di lato e tiene la lettura migliore. */
function ocrText(file,onp,flat){ocrProg=onp||null;var nat=nativeOcr();
  function once(cv){
    if(nat)return natRead(nat,cv,.9).then(function(r){
      var c=r&&typeof r.confidence==="number"?r.confidence:100,t=String(r&&r.text||"");
      if(r&&Array.isArray(r.lines)&&r.lines.length){var lt=layoutText(r.lines.map(function(l){return{t:String(l.text||""),x0:+l.x,y0:+l.y,x1:+l.x+(+l.w),y1:+l.y+(+l.h)}}),flat);if(lt)t=lt}
      if(c<55&&wordy(t))c=60;
      /* Righe più alte che larghe: la pagina è di lato, va girata anche se le parole si leggono. */
      var L=(r.lines||[]).filter(function(l){return String(l.text||"").length>5});
      if(L.length>2&&L.filter(function(l){return l.h*cv.height>l.w*cv.width*1.5}).length>L.length*.6)c=Math.min(c,50);
      return{c:c,t:t}});
    return ocrW.then(function(w){return Promise.resolve(w.setParameters?w.setParameters({tessedit_pageseg_mode:flat?"6":"3"}):null).then(function(){return w.recognize(cv,{},{text:true,blocks:true})})}).then(function(r){var d=r&&r.data||{},lt=flat?null:layoutText(tessLines(d));return{c:typeof d.confidence==="number"?d.confidence:100,t:lt||String(d.text||"")}})}
  function turned(cv,deg){var k=rotCanvas(cv,deg);return once(k).then(function(r){freeCanvas(k);return r},function(e){freeCanvas(k);throw e})}
  function best(cv){return once(cv).then(function(a){if(a.c>=55)return a;
    /* Se girarla non riesce resta la prima lettura; se invece il lettore è bloccato bisogna dirlo. */
    return turned(cv,90).then(function(b){if(b.c>=55&&b.c>a.c)return b;
      return turned(cv,270).then(function(c){return[a,b,c].sort(function(x,y){return y.c-x.c})[0]})}).catch(function(e){if(e.slow)throw e;return a})})}
  var prep=nat?shrinkTo(file,2400):loadScript(absUrl("vendor/ocr/tesseract.min.js")).then(function(){
    if(!ocrW)ocrW=Tesseract.createWorker("ita",1,{workerPath:absUrl("vendor/ocr/worker.min.js"),corePath:absUrl("vendor/ocr/"),langPath:absUrl("vendor/ocr"),
      logger:function(m){if(ocrProg&&m&&m.status==="recognizing text")ocrProg(m.progress||0)}}).catch(function(e){ocrW=null;throw e});
    return Promise.all([ocrW,shrinkTo(file,1800)]).then(function(x){return x[1]})});
  return prep.then(function(cv){if(nat&&onp)onp(.3);
    /* Se il lettore dell'iPhone rifiuta la foto, si riprova una volta con una copia più piccola. */
    function done(r){freeCanvas(cv);return r}
    return best(cv).catch(function(e){freeCanvas(cv);if(!nat||e.slow)throw e;return shrinkTo(file,1400).then(function(k){cv=k;return best(k)})}).then(done,function(e){done();throw e})}).then(function(r){ocrConf=r.c;if(onp)onp(1);return r.t})}
var ocrConf=100,ocrRun=0,MAXFOTO=8;
/* Più foto insieme: si leggono una dopo l'altra (in parallelo il telefono si pianta). say(numero, percentuale) aggiorna la scritta.
   Una foto rovinata non ferma le altre: torna con testo vuoto e confidenza 0. */
function ocrMany(files,say,flat){var out=[],err=null;
  return files.reduce(function(pr,f,k){return pr.then(function(){
    /* Lettore bloccato: inutile aspettarlo di nuovo per ogni foto. */
    if(err&&err.slow){out.push({n:k+1,t:"",c:0});return}say(k,0);
    return ocrText(f,function(x){say(k,x)},flat).then(function(t){out.push({n:k+1,t:t,c:ocrConf})},function(e){err=e;out.push({n:k+1,t:"",c:0})})})},Promise.resolve())
    .then(function(){if(err&&!out.some(function(x){return x.t}))throw err;return out})}
/* Ricetta da un video salvato sul telefono: il video non esce dal telefono, si guardano fermi immagine e si leggono le scritte. */
var MAXVIDEO=300;
/* Dal fermo immagine: una copia in bianco e nero con le sole scritte bianche, più i riquadri bianchi (con dentro scritte scure o colorate) ritagliati a parte.
   Si parte dalle macchie quasi bianche: piccole = lettere, rettangoli pieni = riquadri, il resto (piatti, riflessi) si butta. */
function vSplit(cv){var W=cv.width,H=cv.height,d=cv.getContext("2d").getImageData(0,0,W,H),a=d.data,n=W*H,m=new Uint8Array(n),lab=new Uint8Array(n),st=new Int32Array(n),i,boxes=[];
  for(i=0;i<n;i++)m[i]=Math.min(a[i*4],a[i*4+1],a[i*4+2])>225?1:0;
  var seen=new Uint8Array(n);
  for(i=0;i<n;i++){if(!m[i]||seen[i])continue;var sp=0,ep=0,x0=W,x1=0,y0=H,y1=0;st[ep++]=i;seen[i]=1;
    while(sp<ep){var p=st[sp++],x=p%W,y=(p/W)|0;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;
      if(x>0&&m[p-1]&&!seen[p-1]){seen[p-1]=1;st[ep++]=p-1}if(x<W-1&&m[p+1]&&!seen[p+1]){seen[p+1]=1;st[ep++]=p+1}if(y>0&&m[p-W]&&!seen[p-W]){seen[p-W]=1;st[ep++]=p-W}if(y<H-1&&m[p+W]&&!seen[p+W]){seen[p+W]=1;st[ep++]=p+W}}
    var w=x1-x0+1,h=y1-y0+1;if(ep<10)continue;
    if(w>W*.07&&h>H*.02&&h<H*.4&&ep>w*h*.4){var o=0,t=0,k,q=Math.max(2,Math.round(h*.06));for(k=x0+q*2;k<=x1-q*2;k++){t+=2;o+=m[(y0+q)*W+k]+m[(y1-q)*W+k]}for(k=y0+q*2;k<=y1-q*2;k++){t+=2;o+=m[k*W+x0+q]+m[k*W+x1-q]}
      if(o>t*.88){boxes.push({x:x0+q,y:y0+q,w:w-q*2,h:h-q*2});continue}}
    if(h>H*.09||w>W*.5||h<4)continue;
    for(k=0;k<ep;k++)lab[st[k]]=1}
  var c=document.createElement("canvas");c.width=W;c.height=H;var g=c.getContext("2d"),e=g.createImageData(W,H),b=e.data;for(i=0;i<n;i++){b[i*4]=b[i*4+1]=b[i*4+2]=lab[i]?0:255;b[i*4+3]=255}g.putImageData(e,0,0);
  return{white:c,boxes:boxes.sort(function(p,q){return q.w*q.h-p.w*p.h}).slice(0,6).map(function(r){var z=r.h<120?2:1,M=20,k=document.createElement("canvas");k.width=r.w*z+M*2;k.height=r.h*z+M*2;var kg=k.getContext("2d");kg.fillStyle="#fff";kg.fillRect(0,0,k.width,k.height);kg.drawImage(cv,r.x,r.y,r.w,r.h,M,M,r.w*z,r.h*z);
    var kd=kg.getImageData(0,0,k.width,k.height),q=kd.data;for(var j=0;j<q.length;j+=4)q[j]=q[j+1]=q[j+2]=Math.min(q[j],q[j+1],q[j+2]);kg.putImageData(kd,0,0);return{c:k,x:r.x,y:r.y,z:z,M:M}})}}
function frameLines(cv){var nat=nativeOcr();
  if(nat)return natRead(nat,cv,.85).then(function(r){var rc=typeof r.confidence==="number"?r.confidence:90;if(rc<72&&wordy((r.lines||[]).map(function(l){return l.text}).join(" ")))rc=72;return(r.lines||[]).map(function(l){return{t:String(l.text||""),c:rc,x0:+l.x*cv.width,y0:+l.y*cv.height,x1:(+l.x+ +l.w)*cv.width,y1:(+l.y+ +l.h)*cv.height}}).filter(function(l){return l.t.trim()})});
  var min=cv.width*.018;
  function pass(img,psm,x,y,z,box){return ocrW.then(function(w){return Promise.resolve(w.setParameters({tessedit_pageseg_mode:psm})).then(function(){return w.recognize(img,{},{text:true,blocks:true})})}).then(function(r){var out=[];
    (r&&r.data&&r.data.blocks||[]).forEach(function(b){(b.paragraphs||[]).forEach(function(p){(p.lines||[]).forEach(function(l){
      var ws=(l.words||[]).filter(function(x){var t=x.text.trim();return/[a-zà-ù\d½¼¾]/i.test(t)&&(x.confidence>=60||(/^\d/.test(t)&&x.confidence>=(box?10:30))||/^q\.?b\.?$/i.test(t))&&(t.length>1||/[\dèeoagl]/i.test(t))});if(!ws.length)return;
      var t=ws.map(function(x){return x.text.trim()}).join(" ");if(!/[a-zà-ù]{3}/i.test(t)&&!/\d/.test(t)&&!/^q/i.test(t))return;
      var y0=1e9,y1=0,c=0;ws.forEach(function(x){y0=Math.min(y0,x.bbox.y0);y1=Math.max(y1,x.bbox.y1);c+=x.confidence});if((y1-y0)/z<min)return;
      if(box&&/^\d{1,4}[89]$/.test(t)&&vTail(img,{x0:ws[0].bbox.x0,x1:ws[0].bbox.x1,y0:y0,y1:y1}))t=t.slice(0,-1)+" g";
      else if(!/[a-zà-ù]{3}/i.test(t)&&c/ws.length<(box?30:75))return;
      out.push({t:t,c:c/ws.length,x0:x+ws[0].bbox.x0/z,x1:x+ws[ws.length-1].bbox.x1/z,y0:y+y0/z,y1:y+y1/z})})})});return out})}
  var S=vSplit(cv);
  return S.boxes.reduce(function(p,b){return p.then(function(o){var one=function(){return pass(b.c,"6",b.x-b.M/b.z,b.y-b.M/b.z,b.z,true)};
    /* Scritte cortissime ("70g") a volte sfuggono: secondo tentativo in bianco e nero netto. */
    return one().then(function(l){if(l.length)return l;var g=b.c.getContext("2d"),d=g.getImageData(0,0,b.c.width,b.c.height),q=d.data;for(var j=0;j<q.length;j+=4)q[j]=q[j+1]=q[j+2]=q[j]>185?255:0;g.putImageData(d,0,0);return one()}).then(function(l){return o.concat(l)})})},pass(S.white,"6",0,0,1))}
/* "70g" letto "708": la g scende sotto la riga dei numeri, l'8 no. Si guarda dove finisce l'ultimo segno. */
function vTail(cv,b){var x=Math.max(0,b.x0),w=b.x1-x,y=Math.max(0,b.y0-4),h=Math.min(cv.height,b.y1+Math.round((b.y1-b.y0)*.4))-y;if(w<8||h<8)return false;var d=cv.getContext("2d").getImageData(x,y,w,h).data,cols=[],i,j;
  for(i=0;i<w;i++){var lo=-1;for(j=0;j<h;j++)if(d[(j*w+i)*4]<150)lo=j;cols.push(lo)}
  var seg=[],cur=null;cols.forEach(function(c){if(c<0){cur=null;return}if(!cur){cur={lo:c,n:0};seg.push(cur)}cur.lo=Math.max(cur.lo,c);cur.n++});seg=seg.filter(function(s){return s.n>3});
  return seg.length>1&&seg[seg.length-1].lo-seg[0].lo>(b.y1-b.y0)*.12}
function readVideoFile(file,say,alive){var v=document.createElement("video"),url=URL.createObjectURL(file);v.muted=true;v.playsInline=true;v.setAttribute("playsinline","");v.preload="auto";
  function on(ev,ms){return new Promise(function(ok,no){var t=setTimeout(function(){off();no(new Error("Il video non si apre. Prova a salvarlo di nuovo in Foto."))},ms);function off(){clearTimeout(t);v.removeEventListener(ev,y);v.removeEventListener("error",n)}function y(){off();ok()}function n(){off();no(new Error("Questo video non si apre su questo dispositivo."))}v.addEventListener(ev,y);v.addEventListener("error",n)})}
  var ready=on("loadeddata",20000);v.src=url;v.load();
  /* iPhone: senza un avvio il primo fotogramma resta nero. */
  try{var pl=v.play();if(pl&&pl.then)pl.then(function(){v.pause()},function(){})}catch(e){}
  var prep=nativeOcr()?null:(ocrWarm(),loadScript(absUrl("vendor/ocr/tesseract.min.js")).then(function(){if(!ocrW)ocrWarm();return ocrW}));
  return Promise.all([ready,prep]).then(function(){v.pause();
    /* Alcune registrazioni non dicono quanto durano: si salta in fondo e lo si scopre. */
    if(v.duration===Infinity){var e=on("seeked",8000);v.currentTime=1e7;return e}}).then(function(){var D=isFinite(v.duration)?v.duration:v.currentTime;if(!(D>0)||D>1e6||!v.videoWidth)throw new Error("Questo video non si apre su questo dispositivo.");
    if(D>MAXVIDEO)throw new Error("Il video dura più di 5 minuti: prova con uno più corto.");
    var step=Math.max(1.5,D/80),T=[],fr=[];for(var t=Math.min(.6,D/2);t<D;t+=step)T.push(t);
    var k=Math.min(1,1000/v.videoWidth),cv=document.createElement("canvas");if(v.videoWidth<700)k=800/v.videoWidth;cv.width=Math.round(v.videoWidth*k);cv.height=Math.round(v.videoHeight*k);
    return T.reduce(function(p,t,i){return p.then(function(){if(alive&&!alive())throw new Error("stop");say(Math.round(i/T.length*100));
      var s=on("seeked",8000);v.currentTime=t;return s.then(function(){return new Promise(function(r){setTimeout(r,30)})}).then(function(){cv.getContext("2d").drawImage(v,0,0,cv.width,cv.height);return frameLines(cv)}).then(function(l){fr.push(l)})})},Promise.resolve()).then(function(){return fr})})
  .then(function(fr){done();return fr},function(e){done();throw e});
  function done(){v.removeAttribute("src");v.load();URL.revokeObjectURL(url)}}
function importVideo(file){var run=++ocrRun,st=function(t){var s=$("#impst");if(s&&run===ocrRun)s.textContent=t};st("Apro il video...");
  return readVideoFile(file,function(p){st("Leggo le scritte del video... "+p+"%")},function(){return run===ocrRun&&!!$("#impc")}).then(function(fr){if(run!==ocrRun)return;var F=$('form[data-form="recipe"]');if(!F)return;
    var r=videoRecipe(fr);if(!r||!(r.d.ingredienti||r.d.passi)){st("In questo video non vedo scritte da leggere. Se la ricetta è nella didascalia, fai uno screenshot e scegli la foto qui sopra.");return}
    fillFrom(F,r.d);impDone(r.d.nome?"Ricetta letta dal video: "+r.d.nome:"Ricetta letta dal video: scrivi tu il nome",r.notes)}).catch(function(e){if(e.message!=="stop")st(e.message||"Non riesco a leggere il video.")})}
function fotoSay(what,n){return function(k,x){return what+(n>1?" "+(k+1)+" di "+n:"")+"..."+(x?" "+Math.round(x*100)+"%":"")}}
var RETAKE="Rifalla più da vicino, dritta e con più luce, poi riprova.";
function fotoSkip(a){var m=a.map(function(x){return x.n});return!m.length?"":m.length===1?"La foto "+m[0]+" non si legge bene: l'ho saltata.":"Le foto "+m.slice(0,-1).join(", ")+" e "+m[m.length-1]+" non si leggono bene: le ho saltate."}
/* Android (app o browser): niente "Scansiona testo" dell'iPhone, c'è Google Lens. */
var ANDR=/Android/i.test(navigator.userAgent||"");
var LIVETXT=ANDR?"Per la scrittura a mano usa Google Lens: apri la foto con Lens, tocca Testo, seleziona tutto, Copia e incollalo qui.":"Per la scrittura a mano usa l'iPhone: tocca la casella qui sotto e scegli “Scansiona testo”, oppure apri la foto in Foto, tieni premuto sul testo e copialo qui.";
var bcReady=false;
function readCode(file){return loadScript(absUrl("vendor/barcode/zxing-reader.js")).then(function(){
    if(!bcReady){ZXingWASM.prepareZXingModule({overrides:{locateFile:function(p,pre){return/\.wasm$/.test(p)?absUrl("vendor/barcode/zxing_reader.wasm"):pre+p}}});bcReady=true}
    /* Codice piccolo in una foto grande: se non si trova si riprova con più dettaglio. */
    function look(max){return shrinkTo(file,max).then(function(c){var d=c.getContext("2d").getImageData(0,0,c.width,c.height);freeCanvas(c);return ZXingWASM.readBarcodes(d,{formats:["EAN13","EAN8","UPCA","UPCE"],tryHarder:true,maxNumberOfSymbols:1})})}
    return look(1600).then(function(rs){return(rs||[]).some(function(x){return x.isValid})?rs:look(3000)})})
  .then(function(rs){var r=(rs||[]).filter(function(x){return x.isValid})[0];return r?r.text:""})}
/* Open Food Facts: archivio libero dei prodotti del supermercato, si cerca col codice a barre. */
function productByCode(code){return fetch("https://world.openfoodfacts.org/api/v2/product/"+encodeURIComponent(code)+".json?fields=product_name,product_name_it,generic_name_it,brands,quantity")
  .then(function(r){return r.json()}).then(function(j){if(!j||j.status!==1||!j.product)return null;var p=j.product,n=String(p.product_name_it||p.product_name||p.generic_name_it||"").trim();
    return n?{n:n.toLowerCase().slice(0,60),q:String(p.quantity||"").slice(0,20),b:String(p.brands||"").split(",")[0]}:null})}
/* Una data di scadenza scritta sulla confezione (es. 12/01/27 o 12.01.2027), se è da oggi in poi. */
function findExp(t){var rx=/(\d{1,2})\s?[\/.\-]\s?(\d{1,2})\s?[\/.\-]\s?(\d{2,4})/g,m,today=iso(new Date()),best="";
  while((m=rx.exec(t))){var d=Number(m[1]),mo=Number(m[2]),y=Number(m[3]);if(y<100)y+=2000;if(d<1||d>31||mo<1||mo>12||y<2020||y>2040)continue;var x=y+"-"+pad(mo)+"-"+pad(d);if(x>=today&&(!best||x<best))best=x}
  return best}
/* Righe dello scontrino: si tengono quelle con un prezzo in fondo, tolti totali, pagamenti, sconti e intestazioni. */
var RSTOP=/(totale|subtot|contant|resto|\biva\b|imponibil|pagament|pagato|bancomat|carta|credito|debito|scont|risparmi|documento|scontrino|cassa|cassier|operator|p\.? ?iva|codice fiscale|telefono|\btel\b|grazie|arrivederci|pezzi|articoli|\bpunti|saldo|buon[oi]|ticket|arrotond|transazion|importo|reparto|tessera|fedelt|vendita|prestazione|\bvia\b|viale|piazza|corso|\bspa\b|\bsrl\b|\bs\.p\.a)/i;
function parseReceipt(t){var out=[],seen={},known=allIngs().sort(function(a,b){return b.length-a.length}),info=ingInfo(),L=String(t||"").split(/\r?\n/).map(function(l){return l.replace(/\s+/g," ").trim()});
  L.forEach(function(l,li){
    var m=/^(.*?[a-zà-ù].*?)\s+(-?\d{1,4}\s?[,.]\s?\d{2})\s*(?:€|eur|[a-z]{1,2}|\*|%)?\s*$/i.exec(l);if(!m||RSTOP.test(l))return;
    var n=(" "+m[1]+" ").replace(/\s\d+([,.]\d+)?\s?(x|kg|gr|g|lt|l|ml|cl|pz|%)(?=\s)/gi," ").replace(/\s(x|kg|gr|pz)(?=\s)/gi," ").replace(/[^a-zà-ù' ]/gi," ").replace(/\s+/g," ").trim().toLowerCase();
    if(n.replace(/[^a-zà-ù]/g,"").length<3)return;
    var k=known.filter(function(x){return(" "+n+" ").indexOf(" "+x+" ")>-1||(" "+n+" ").indexOf(" "+x+"s ")>-1})[0];
    var nm=k||n;if(seen[nm])return;seen[nm]=1;
    var it={n:nm.slice(0,50),raw:l,p:rcNum(m[2]),q:""};
    /* Quanto si è comprato: righe vicine "2 X 0,89" (pezzi) o "0,512 kg x 1,99 €/kg" (a peso), altrimenti la confezione scritta nel nome. */
    var near=[L[li+1]||"",L[li-1]||""],cnt=1,kg=0;
    near.forEach(function(x){var a=/^(\d{1,2})\s?[x×*]\s?(\d+[,.]\d{2})\b/i.exec(x),b=/(\d+[,.]\d{1,3})\s?(kg|k)?\s?[x×*]\s?(\d+[,.]\d{2})\s?(€|eur)?\s?\/\s?kg/i.exec(x);
      if(b&&!kg)kg=rcNum(b[1]);else if(a&&cnt===1&&Number(a[1])>1)cnt=Number(a[1])});
    var u=info[it.n]&&info[it.n].u,pk=/(\d+(?:[,.]\d+)?)\s?(kg|gr|g|lt|l|ml|cl)\b/i.exec(m[1]),pz=/\b(\d{1,2})\s?(pz|pezzi)\b/i.exec(m[1]);
    if(u==="g"||u==="ml"){if(kg)it.q=String(kg).replace(".",",")+" kg";else if(pk){var v=rcNum(pk[1])*cnt,un=pk[2].toLowerCase().replace("gr","g").replace("lt","l");it.q=String(Math.round(v*1000)/1000).replace(".",",")+" "+un}}
    else if(u&&u!=="cucch.")it.q=((pz?Number(pz[1]):1)*cnt)+" pz";
    out.push(it)});
  return out}
function rcNum(s){return Number(String(s).replace(/\s/g,"").replace(",","."))||0}
/* Per ogni ingrediente delle ricette: l'unità (g, ml, pz...) e il prezzo stimato per kg, litro o pezzo. */
function ingInfo(){var m={};priceRows().forEach(function(x){m[x.n]=x});return m}
/* Prezzo per kg, litro o pezzo di una riga dello scontrino; 0 se non si può dire o se è troppo lontano dalla stima (lettura sbagliata). */
function rcUnit(it){var x=ingInfo()[it.n];if(!x||!(it.p>0)||x.u==="cucch.")return 0;
  var m=/(\d+(?:[,.]\d+)?)\s*(kg|gr|g|lt|l|ml|cl|pz|pezzi)?\b/i.exec(it.q||"");if(!m)return 0;var v=rcNum(m[1]),un=(m[2]||"").toLowerCase(),q=0;if(!(v>0))return 0;
  if(x.u==="g"||x.u==="ml")q=un==="kg"||un==="l"||un==="lt"?v:un==="g"||un==="gr"||un==="ml"?v/1000:un==="cl"?v/100:0;
  else q=!un||un==="pz"||un==="pezzi"?v:1;
  if(!q)return 0;var up=it.p/q;if(x.d>0&&(up>x.d*6||up<x.d/6))return 0;return Math.round(up*100)/100}
/* Prezzi veri: per ogni ingrediente la mediana degli ultimi 3 scontrini dell'ultimo anno. Si ricalcola da solo quando arriva uno scontrino. */
var RPC=null,RPS=null,RPK="";
function realP(){var lg=state&&state.plog||[],last=lg[lg.length-1],k=lg.length+"|"+(last?last.d+last.n+last.p:"");
  if(RPC&&RPS===lg&&RPK===k)return RPC;var by={},lim=iso(new Date(Date.now()-365*864e5));
  lg.forEach(function(e){if(e&&e.n&&e.p>0&&e.d>=lim)(by[e.n]=by[e.n]||[]).push(e)});
  RPC={};Object.keys(by).forEach(function(n){var a=by[n].slice(-3),s=a.map(function(e){return e.p}).sort(function(x,y){return x-y});RPC[n]={p:s[(s.length-1)>>1]+(s.length%2?0:(s[s.length>>1]-s[(s.length-1)>>1])/2),d:a[a.length-1].d,c:by[n].length}});
  RPS=lg;RPK=k;return RPC}
function rcKnown(x){var inf=ingInfo()[x.n];return!!inf&&inf.u!=="cucch."}
function rcUnitLab(x){var inf=ingInfo()[x.n],up=rcUnit(x);if(!inf||inf.u==="cucch.")return"non è negli ingredienti delle ricette";if(up)return"= "+eur(up).replace(" €","")+" "+unitLab(inf.u);return x.q?"prezzo strano, non lo uso":"scrivi quanto per il prezzo vero"}
function rcNpLab(n){return n?n+(n===1?" prezzo vero":" prezzi veri")+" per il listino: i costi delle ricette si aggiornano da soli.":""}
function rcBtnLab(nsel){return nsel?"Metti nel frigo ("+nsel+")":"Salva i prezzi"}
/* Aggiorna la riga e il fondo del foglio dello scontrino senza ridisegnarlo (non si perde la casella in cui stai scrivendo). */
function rcRefresh(i){var u=$("#rcu"+i);if(u&&ov.items[i])u.textContent=rcUnitLab(ov.items[i]);var ns=ov.items.filter(function(x){return x.on}).length,np=ov.items.filter(function(x){return rcUnit(x)>0}).length,nb=$('.sheet [data-act="rcsave"]'),npl=$("#rcnp");
  if(npl)npl.textContent=rcNpLab(np);if(nb){nb.textContent=rcBtnLab(ns);nb.disabled=!(ns||np)}}
/* Segna nel diario dei prezzi quelli veri dello scontrino; il prezzo scritto a mano per quella cosa lascia il posto a quello vero. */
function savePrices(items){var d=iso(new Date()),n=0;(items||[]).forEach(function(x){var up=rcUnit(x);if(!up)return;state.plog.push({n:x.n,p:up,d:d});delete state.prices[x.n];n++});
  if(state.plog.length>500)state.plog.splice(0,state.plog.length-500);return n}
/* Mette una ricetta letta da un sito nel formato dell'import da testo, che poi compila il modulo. */
function recipeToText(d){var L=[d.name||""],y=/(\d+)/.exec(d.yield||"");if(d.url)L.push(d.url);if(y)L.push("Per "+y[1]+" persone");if(d.minutes)L.push("Tempo totale: "+d.minutes+" minuti");
  L.push("Ingredienti:");(d.ingredients||[]).forEach(function(x){L.push(x)});L.push("Preparazione:");(d.steps||[]).forEach(function(x,i){L.push((i+1)+". "+x)});return L.join("\n")}
function importLink(url){var st=$("#impst"),tx=$("#imp");if(!st||!tx)return;
  if(!/^https?:\/\/\S+\.\S+/i.test(url)){st.textContent="Incolla un link che inizi con https://";return}
  if(!(window.CSCSync&&CSCSync.active())){st.textContent="Per leggere i link serve l'accesso: entra con il tuo account da Tu → Livello e ricordi.";return}
  st.textContent="Leggo la pagina...";
  CSCSync.callFn("leggi-ricetta",{url:url}).then(function(d){
    if(!d||d.error)throw new Error(d&&d.error||"");
    if(d.kind==="video"){videoRead(d);return}
    tx.value=d.kind==="recipe"?(d.video?d.video+"\n":"")+recipeToText(d):(d.text||"")+"\n"+url;
    if(d.kind==="recipe"){var F=$('form[data-form="recipe"]'),r=fromStructured(d);if(F&&(r.d.ingredienti||r.d.passi)){fillFrom(F,r.d);var host="";try{host=new URL(url).hostname.replace(/^www\./,"")}catch(z){}impDone(d.video?"Ricetta letta da "+(host||"il sito")+", collegata al video.":"Ricetta letta da "+(host||"il sito")+".",r.notes);return}}
    impExtra=d.kind!=="recipe"?"Il sito non dice in modo chiaro quali sono ingredienti e passi: li ho cercati nel testo, controllali bene.":"";
    runFree();
  }).catch(function(e){st.textContent=(e&&e.message&&!/fetch|network|Failed/i.test(e.message)?e.message+". ":"Non riesco a leggere questo link. ")+"Puoi sempre copiare il testo della ricetta e incollarlo qui sotto."})}
/* Un video di YouTube: la ricetta si cerca nella descrizione. Il link resta nel testo, così diventa la fonte. */
function videoRead(d){var F=$('form[data-form="recipe"]'),tx=$("#imp"),st=$("#impst"),r=fromVideo(d);if(!F||!tx||!st)return;
  tx.value=d.url+"\n"+(d.name||"")+(d.text?"\n"+d.text:"");
  if(!r){if(F.elements.n&&!F.elements.n.value)F.elements.n.value=videoTitle(d.name);
    st.textContent="Nella descrizione di questo video la ricetta non c'è. Ho messo il nome e tengo il link: scrivi tu ingredienti e passi, oppure leggili da uno screenshot.";return}
  fillFrom(F,r.d);impDone("Ricetta letta dalla descrizione del video.",(r.d.passi?[]:["Nella descrizione ci sono solo gli ingredienti: aggiungi i passi guardando il video."]).concat(r.notes.filter(function(n){return r.d.passi||!/passaggi/.test(n)})))}
function resizeImage(file,cb){
  var fr=new FileReader();fr.onerror=function(){cb(null)};
  fr.onload=function(){var im=new Image();im.onerror=function(){cb(null)};
    im.onload=function(){var m=560,sc=Math.min(1,m/Math.max(im.width,im.height)),c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));
      c.getContext("2d").drawImage(im,0,0,c.width,c.height);
      try{cb(c.toDataURL("image/jpeg",.65))}catch(e){cb(null)}};
    im.src=String(fr.result)};
  fr.readAsDataURL(file)}
function openRate(date,kd,rid){
  var key=date+"|"+kd,m=state.memories[key]||{};
  ov={type:"rate",key:key,rid:rid||m.r,star:m.star||0,note:m.note||"",photo:photoGet(key)};renderOv()}
function stars(n){return Array(n+1).join("★")+Array(6-n).join("☆")}
function weekStartFor(d){var x=new Date(d.getFullYear(),d.getMonth(),d.getDate()),wd=x.getDay();if(wd===6)x.setDate(x.getDate()+1);else x.setDate(x.getDate()-wd);return iso(x)}
function parseIso(s){var p=s.split("-").map(Number);return new Date(p[0],p[1]-1,p[2])}
function freshWeek(start){return{start:start,
  dinners:[0,1,2,3,4].map(function(){return{mode:"cook",rid:null,energy:"n"}}),
  lunches:["","","","",""],checked:{},
  lunchPlan:[0,1,2,3,4].map(function(){return{mode:"free",rid:null,energy:"s"}}),
  breakfasts:[0,1,2,3,4].map(function(){return{o:"std",t:"",m:false}}),
  extras:[{id:uid(),name:"Latte",price:2.4,trip:1},{id:uid(),name:"Biscotti",price:2.2,trip:1},{id:uid(),name:"Caffè",price:4.8,trip:1}]}}
function defaults(){return{v:1,updatedAt:0,prefs:{no:[],yes:[],meat:1},dinnerTime:"20:30",budget:{buoni:40,own:100},week:null,log:[],cooked:{}}}
function normalize(s){
  var d=defaults();s=s||{};
  s.prefs=Object.assign(d.prefs,s.prefs||{});s.budget=Object.assign(d.budget,s.budget||{});
  s.dinnerTime=s.dinnerTime||d.dinnerTime;s.log=s.log||[];s.cooked=s.cooked||{};s.custom=s.custom||[];syncCustom(s.custom);s.updatedAt=s.updatedAt||0;s.lunchTime=s.lunchTime||"13:00";s.memories=s.memories||{};s.rmeta=s.rmeta&&typeof s.rmeta==="object"?s.rmeta:{};s.cols=Array.isArray(s.cols)?s.cols:[];s.fridge=Array.isArray(s.fridge)?s.fridge:[];s.photos=s.photos&&typeof s.photos==="object"?s.photos:{};s.prices=s.prices||{};s.plog=Array.isArray(s.plog)?s.plog:[];
  cleanState(s);
  var ws=weekStartFor(new Date());
  var prev=(s.week&&s.week.prefs)||s.prefs;
  if(!s.week||s.week.start!==ws){s.week=freshWeek(ws);s.week.prefs=clone(prev);state=s;gen();s.updatedAt=Date.now()}
  else if(!s.week.prefs)s.week.prefs=clone(s.prefs);
  s.week.prefs=Object.assign({no:[],yes:[],meat:1},s.week.prefs);
  if(!Array.isArray(s.week.lunchPlan)||s.week.lunchPlan.length!==5)s.week.lunchPlan=[0,1,2,3,4].map(function(){return{mode:"free",rid:null,energy:"s"}});
  if(!Array.isArray(s.week.breakfasts)||s.week.breakfasts.length!==5)s.week.breakfasts=[0,1,2,3,4].map(function(){return{o:"std",t:"",m:false}});
  return s}
/* Sicurezza: i dati che arrivano dal database o da un backup tornano nei tipi giusti prima di essere mostrati. */
function cleanState(s){
  ["buoni","own"].forEach(function(k){s.budget[k]=nmb(s.budget[k],0,1e5,k==="own"?100:40)});
  if(!/^\d{1,2}:\d{2}$/.test(String(s.dinnerTime)))s.dinnerTime="20:30";if(!/^\d{1,2}:\d{2}$/.test(String(s.lunchTime)))s.lunchTime="13:00";
  Object.keys(s.rmeta).forEach(function(k){var m=s.rmeta[k];if(!m||typeof m!=="object"){delete s.rmeta[k];return}
    if(m.st!=null&&!STL[m.st])delete m.st;["tg","at"].forEach(function(f){if(m[f]!=null)m[f]=Array.isArray(m[f])?m[f].filter(function(x){return typeof x==="string"}).map(function(x){return x.slice(0,40)}):[]});
    ["cu","fo","note"].forEach(function(f){if(m[f]!=null)m[f]=txt(m[f],f==="note"?2000:500)});if(m.pz!=null)m.pz=nmb(m.pz,1,50,2)});
  Object.keys(s.memories).forEach(function(k){var m=s.memories[k];if(!m||typeof m!=="object"){delete s.memories[k];return}
    if(m.star!=null)m.star=Math.round(nmb(m.star,0,5,0));if(m.note!=null)m.note=txt(m.note,2000)});
  s.log=Array.isArray(s.log)?s.log.filter(function(e){return e&&typeof e==="object"&&typeof e.date==="string"}):[];
  s.log.forEach(function(e){["total","buoni","own"].forEach(function(k){e[k]=nmb(e[k],0,1e5,0)})});
  if(s.week&&Array.isArray(s.week.extras))s.week.extras.forEach(function(e){e.price=nmb(e.price,0,1e4,0)});
  return s}
function loadLocal(){try{var r=localStorage.getItem(LS);if(r)return JSON.parse(r)}catch(e){}return null}
function saveLocal(){try{localStorage.setItem(LS,JSON.stringify(state))}catch(e){}if(window.CSCNativo)CSCNativo.aggiorna()}
function touch(fast){state.updatedAt=Date.now();saveLocal();scheduleWrite(fast)}
/* Fase 3: la sincronizzazione online sta in sync.js (Supabase). Qui si avvisa solo che lo stato è cambiato. */
function scheduleWrite(fast){if(window.CSCSync&&CSCSync.active())CSCSync.changed(fast)}
function setSync(s){sync=s;var el=$("#sync");if(!el)return;
  el.textContent={local:"Salvato solo su questo dispositivo",cloud:"Salvato online e condiviso",offline:"Senza rete: salvo qui e sincronizzo appena torna",ro:"Sola lettura: modifiche solo qui",err:"Salvataggio non riuscito, riprovo"}[s]||""}
/* Se due persone spuntano la spesa nello stesso momento, si tengono le spunte di tutte e due. */
function mergeShared(remote,local){
  try{if(!remote.week||!local.week||remote.week.start!==local.week.start)return null;
    var a=clone(remote),b=clone(local);delete a.updatedAt;delete b.updatedAt;var ca=a.week.checked||{},cb=b.week.checked||{};a.week.checked={};b.week.checked={};
    if(JSON.stringify(a)!==JSON.stringify(b))return null;
    var m=clone(remote);m.week.checked=Object.assign({},ca,cb);return m}catch(e){return null}}
function adopt(r){state=normalize(clone(r));saveLocal();photoPrune();renderAll()}
/* Senza config.js compilato l'app funziona come prima, solo su questo dispositivo. */
function initDb(){if(!(window.CSCSync&&CSCSync.configured())){setSync("local");return}
  CSCSync.start({get:function(){return state},
    adopt:function(r,force,cb){if(!force&&(isTyping()||ov||cm)){pending={r:r,cb:cb}}else{pending=null;adopt(r);if(cb)cb()}},
    others:setOthers,
    mergeShared:mergeShared,
    status:function(x){setSync(x);if(x==="cloud"){photoMigrate();photoPush()}},toast:toast,render:function(){if(tab==="tu")renderMain()}})}
var delAsk=false;
function viewAccount(){
  if(!(window.CSCSync&&CSCSync.configured()))return"";
  var i=CSCSync.info(),h='<section class="card stack"><h2 style="margin:0">Account e condivisione</h2>';
  if(i.linked)h+='<p class="small muted" style="margin:0">Sei dentro come <b>'+esc(i.email)+'</b>. Menù, spesa e frigo sono condivisi con chi è nello stesso spazio di casa. Le tue ricette, i voti, le raccolte e le foto sono tuoi: gli altri li vedono e usano le ricette nel menù, ma non possono modificarli.</p><form data-form="accname" class="row"><label class="f" style="flex:1;min-width:150px">Il tuo nome, come lo vedono gli altri<input type="text" name="n" maxlength="30" value="'+esc(i.name)+'"></label><button class="btn sm" type="submit">Salva</button></form>'+(i.code?'<div class="row"><span class="small muted">Codice da dare all\'altra persona:</span><span class="pill tk code">'+esc(i.code)+'</span></div>':"")+'<div class="row"><button class="btn sm g" data-act="acc-logout">Esci</button><button class="btn sm g" data-act="acc-del">Cancella account</button></div>'+(delAsk?'<div class="card warnbox stack" role="alert"><p class="small" style="margin:0"><b>Vuoi cancellare l\'account?</b> Spariscono per sempre le tue ricette, i voti, le raccolte e le foto online, e i dati su questo telefono. Se sei l\'ultima persona dello spazio di casa, sparisce anche quello. Se vuoi tenerli, prima scarica il backup qui sotto.</p><div class="row"><button class="btn sm warn" data-act="acc-del-ok">Sì, cancella tutto</button><button class="btn sm" data-act="acc-del-no">No, tienilo</button></div></div>':"");
  else h+='<p class="small muted" style="margin:0">Ora i dati sono solo su questo dispositivo. Accedi per averli anche sugli altri e condividerli.</p><div class="row"><button class="btn sm p" data-act="acc-login">Accedi o crea account</button></div>';
  return h+'</section>'}
function viewAside(){
  var a=window.CSCSync&&CSCSync.aside();if(!a||!a.state)return"";
  return'<div class="aside stack"><p class="small" style="margin:0"><b>Copia messa da parte</b> il '+esc(new Date(a.at).toLocaleString("it-IT",{day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"}))+' ('+esc(a.why||"")+'). Se ti mancano delle modifiche, sono qui.</p><div class="row"><button class="btn sm" data-act="aside-restore">Usa questa copia</button><button class="btn sm g" data-act="aside-drop">Elimina la copia</button></div></div>'}
var pending=null;
function isTyping(){var a=document.activeElement;return a&&(a.tagName==="INPUT"||a.tagName==="SELECT"||a.tagName==="TEXTAREA")}

/* ---------- Gusti e generatore di menù ---------- */
/* ---------- Scheda ricetta: stato, etichette, caratteristiche, diario (dalla vecchia recipe app) ----------
   Valgono per tutte le ricette, anche quelle di base: stanno in state.rmeta[id ricetta]. */
var STATI=[["idea","Idea"],["prova","Da provare"],["pref","Preferita"],["arch","Archiviata"]],STL={};STATI.forEach(function(x){STL[x[0]]=x[1]});
var ATTR=[["dolce","Dolce"],["salato","Salato"],["veg","Vegetariana"],["vegan","Vegana"],["nolat","Senza lattosio"],["noglu","Senza glutine"]],ATL={};ATTR.forEach(function(x){ATL[x[0]]=x[1]});
function rmOf(rid){return state.rmeta[rid]||{}}
function rmW(rid){return state.rmeta[rid]||(state.rmeta[rid]={})}
function rmClean(rid){var m=state.rmeta[rid];if(m&&!Object.keys(m).some(function(k){var v=m[k];return Array.isArray(v)?true:v!==""&&v!=null}))delete state.rmeta[rid]}
function rStat(r){return rmOf(r.id).st||""}
function isArch(r){return rStat(r)==="arch"}
function rAttrs(r){var m=rmOf(r.id);if(Array.isArray(m.at))return m.at;var a=["salato"];if(!isMP(r))a.push("veg");return a}
function rTags(r){return rmOf(r.id).tg||[]}
function allRTags(){var o={};Object.keys(state.rmeta).forEach(function(k){(state.rmeta[k].tg||[]).forEach(function(t){o[t]=1})});return Object.keys(o).sort()}
/* ---------- Frigo ---------- */
function dayDiff(s){var a=parseIso(s),b=new Date();b=new Date(b.getFullYear(),b.getMonth(),b.getDate());return Math.round((a-b)/864e5)}
function expLabel(f){if(!f.exp)return"";var d=dayDiff(f.exp);return d<0?"scaduto":d===0?"scade oggi":d===1?"scade domani":d<=6?"scade tra "+d+" giorni":"scade il "+prettyDate(f.exp)}
function expSoon(f,n){return f.exp&&dayDiff(f.exp)<=n}
function inFridge(n){n=String(n||"").toLowerCase();if(n.length<3)return null;
  for(var i=0;i<state.fridge.length;i++){var f=state.fridge[i],fn=f.n;if(fn.length>=3&&(n.indexOf(fn)>-1||fn.indexOf(n)>-1))return f}return null}
function fridgeScore(r){var sc=0,seen={};r.ings.forEach(function(i){var f=inFridge(i.n);if(f&&!seen[f.id]){seen[f.id]=1;sc+=1.5+(expSoon(f,3)?2:0)}});return Math.min(sc,6)}
function fridgeSorted(){return state.fridge.slice().sort(function(a,b){return(a.exp||"9999")<(b.exp||"9999")?-1:(a.exp||"9999")>(b.exp||"9999")?1:a.n<b.n?-1:1})}
/* ---------- Raccolte ---------- */
function colById(id){for(var i=0;i<state.cols.length;i++)if(state.cols[i].id===id)return state.cols[i];return null}
function colRecipes(c){return c.rids.map(recipe).filter(Boolean)}
function colCover(c){var rs=colRecipes(c);for(var i=0;i<rs.length;i++){if(photoGet("r:"+rs[i].id))return{ph:photoGet("r:"+rs[i].id)}}return rs.length?{base:rs[0].base}:{base:"altro"}}
function artOf(r,cls){var ph=photoGet("r:"+r.id);return ph?'<span class="art ph'+(cls?" "+cls:"")+'"><img alt="" src="'+ph+'"></span>':'<span class="art t-'+(BASEART[r.base]||BASEART.altro)[0]+(cls?" "+cls:"")+'">'+art(r.base)+'</span>'}
function prettyDate(s){var d=parseIso(s);return d.getDate()+" "+MONTHS[d.getMonth()]+(d.getFullYear()!==new Date().getFullYear()?" "+d.getFullYear():"")}
/* Diario: i voti e le note di "Com'è andata?" (chiave data|tipo) più le cene segnate come cucinate. */
function diaryOf(rid){var o={};
  Object.keys(state.cooked).forEach(function(d){var c=state.cooked[d];if(c&&c.r===rid)o[d+"|d"]={key:d+"|d",date:d}});
  Object.keys(state.memories).forEach(function(k){var m=state.memories[k];if(m&&m.r===rid){var d=k.split("|")[0];o[k]={key:k,date:d,star:m.star||0,note:m.note||""}}});
  return Object.keys(o).map(function(k){return o[k]}).sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:0})}
function lastCook(rid){var d=diaryOf(rid);return d.length?d[0].date:null}
function bad(r){return PR().no.some(function(t){return r.ings.some(function(i){return i.n.toLowerCase().indexOf(t)>-1})})}
function likes(r){var c=0;PR().yes.forEach(function(t){if(r.ings.some(function(i){return i.n.toLowerCase().indexOf(t)>-1}))c++});return c}
function PR(){return state.week.prefs}
/* ---- chi c'è in casa (con l'accesso fatto) ---- */
function people(){if(!online())return[];var i=CSCSync.info(),a=[{id:i.uid,name:i.name||"Io"}];OTHERS.forEach(function(o){a.push({id:o.uid,name:o.name||"l'altra persona"})});return a}
function meId(){return online()?CSCSync.info().uid:""}
function whoName(id){if(!id)return"";if(id==="both")return"Insieme";var p=people().filter(function(x){return x.id===id})[0];return p?p.name:""}
/* ---- stagionalità: mesi buoni per verdura e frutta (Italia). Quelli che ci sono tutto l'anno non contano. ---- */
var SEASON={broccoli:[10,11,12,1,2,3,4],zucca:[9,10,11,12,1],peperon:[6,7,8,9],spinaci:[10,11,12,1,2,3,4],basilico:[5,6,7,8,9],cavolfior:[10,11,12,1,2,3],finocchi:[10,11,12,1,2,3,4],mela:[8,9,10,11,12,1,2,3],mele:[8,9,10,11,12,1,2,3],pomodor:[6,7,8,9],limon:[11,12,1,2,3,4,5],verza:[10,11,12,1,2,3],rucola:[4,5,6,7,8,9,10],carciof:[11,12,1,2,3,4],asparag:[4,5,6],zucchin:[6,7,8,9],melanzan:[7,8,9],"cavolo nero":[11,12,1,2],radicchio:[11,12,1,2,3],fave:[4,5,6],fragol:[4,5,6],arance:[12,1,2,3,4],arancia:[12,1,2,3,4],mandarin:[11,12,1,2],cachi:[10,11,12],pere:[8,9,10,11,12],castagn:[10,11,12],porri:[10,11,12,1,2,3],porro:[10,11,12,1,2,3],cetriol:[6,7,8,9],fagiolini:[6,7,8,9],pesche:[6,7,8,9],albicocch:[6,7],ciliegie:[5,6],anguria:[7,8],melone:[6,7,8,9],uva:[8,9,10],kiwi:[11,12,1,2,3],cime:[11,12,1,2,3],biete:[3,4,5,6,9,10,11],bietole:[3,4,5,6,9,10,11],cavolini:[11,12,1,2],"piselli fresch":[4,5,6],lattuga:[4,5,6,7,8,9]};
var SEASON_SHOW=["zucca","broccoli","cavolfiore","verza","cavolo nero","carciofi","finocchi","spinaci","radicchio","porri","cime di rapa","asparagi","fave","piselli freschi","rucola","lattuga","zucchine","peperoni","pomodori","melanzane","fagiolini","cetrioli","basilico","bietole","cavolini","fragole","ciliegie","albicocche","pesche","melone","anguria","uva","pere","mele","cachi","castagne","kiwi","mandarini","arance","limoni"];
/* Vince la parola più lunga: "melanzane" non deve prendere i mesi di "mela". */
function seasonKey(n){n=String(n||"").toLowerCase();var b=null;for(var k in SEASON)if((n.indexOf(k)===0||n.indexOf(" "+k)>-1)&&(!b||k.length>b.length))b=k;return b}
function inSeasonNow(n,m){var k=seasonKey(n);if(!k)return null;return SEASON[k].indexOf(m||new Date().getMonth()+1)>-1}
/* Solo il reparto verdura: la passata di pomodoro non è mai fuori stagione. */
function seasonInfo(r){var good=[],off=[];r.ings.forEach(function(i){if(i.a!=="V")return;var x=inSeasonNow(i.n);if(x===true)good.push(i.n);else if(x===false)off.push(i.n)});return{good:good,off:off}}
function seasonW(r){var x=seasonInfo(r);return Math.max(-1.2,Math.min(1.6,x.good.length*.8-x.off.length*1))}
function isSeasonal(r){var x=seasonInfo(r);return x.good.length>0&&!x.off.length}
function seasonNow(){var m=new Date().getMonth()+1;return SEASON_SHOW.filter(function(n){return inSeasonNow(n,m)})}
function weeklyCap(){return state.budget.buoni+state.budget.own/4.33}
function gen(){
  var w=state.week,P=PR(),slots=[];
  w.dinners.forEach(function(d,i){if(d.mode==="cook")slots.push(i)});
  if(!slots.length)return true;
  var best=null,bestS=-1e9,cap=weeklyCap()-8;
  for(var k=0;k<80;k++){
    var picks={},used={},meat=0,cost=0,score=0,ok=true;
    for(var s=0;s<slots.length;s++){
      var i=slots[s],d=w.dinners[i];
      var c=RECIPES.filter(function(r){return r.t<=LIM[d.energy]&&!bad(r)&&!isArch(r)&&!used[r.id]});
      if(meat>=P.meat)c=c.filter(function(r){return!isMP(r)});
      var pv=picks[i-1];if(pv)c=c.filter(function(r){return r.base==="altro"||r.base!==pv.base});
      if(!c.length){ok=false;break}
      var wts=c.map(function(r){return Math.max(.15,1+2*likes(r)+seasonW(r)+(rStat(r)==="pref"?1.5:0)+fridgeScore(r))});
      var x=Math.random()*wts.reduce(function(a,b){return a+b},0),pick=c[0];
      for(var j=0;j<c.length;j++){x-=wts[j];if(x<=0){pick=c[j];break}}
      picks[i]=pick;used[pick.id]=1;if(isMP(pick))meat++;cost+=rcost(pick);score+=likes(pick)*2+seasonW(pick)+fridgeScore(pick)*1.5;
    }
    if(!ok)continue;
    score-=Math.max(0,cost-cap)*.6;
    if(score>bestS){bestS=score;best=picks}
  }
  if(!best)return false;
  for(var i2 in best)w.dinners[i2].rid=best[i2].id;
  return true;
}
function slotOf(k,i){var w=state.week;return k==="l"?w.lunchPlan[i]:w.dinners[i]}
function avgStar(rid){var n=0,t=0;Object.keys(state.memories||{}).forEach(function(k){var m=state.memories[k];if(m&&m.r===rid&&m.star){n++;t+=m.star}});return n?{n:n,avg:t/n}:null}
function swapOne(i,k){
  k=k||"d";var w=state.week,d=slotOf(k,i),used={},meat=0;
  w.dinners.forEach(function(x,j){if(k==="d"&&j===i)return;if(x.rid)used[x.rid]=1;var r=recipe(x.rid);if(x.mode==="cook"&&r&&isMP(r))meat++});
  w.lunchPlan.forEach(function(x,j){if(k==="l"&&j===i)return;if(x.mode==="cook"&&x.rid){used[x.rid]=1;var r=recipe(x.rid);if(r&&isMP(r))meat++}});
  var c=RECIPES.filter(function(r){return r.t<=LIM[d.energy]&&!bad(r)&&!isArch(r)&&!used[r.id]&&r.id!==d.rid});
  if(meat>=PR().meat){var c2=c.filter(function(r){return!isMP(r)});if(c2.length)c=c2}
  if(!c.length)return false;
  var wts=c.map(function(r){var a=avgStar(r.id);return Math.max(.2,1+2*likes(r)+seasonW(r)+(rStat(r)==="pref"?1.5:0)+fridgeScore(r)+(a?(a.avg-3)*.6:0))});
  var x=Math.random()*wts.reduce(function(a,b){return a+b},0),pick=c[0];
  for(var j=0;j<c.length;j++){x-=wts[j];if(x<=0){pick=c[j];break}}
  d.rid=pick.id;return true;
}

/* ---------- Lista della spesa ---------- */
function fmtQ(q,u){
  if(!q)return "";
  if(u==="pz")return String(q);
  if(u==="g")return q>=1000?(q/1000).toFixed(1).replace(".",",")+" kg":Math.round(q)+" g";
  return u?q+" "+u:String(q)}
function buildList(){
  var w=state.week,map={};
  function addIngs(list,dayIdx,x){x=x||1;list.forEach(function(g){
      var trip=(g.f&&dayIdx>=3)?2:1,key=trip+"|"+g.n+"|"+g.u;
      var o=map[key]||(map[key]={key:key,n:g.n,u:g.u,a:g.a,q:0,p:0,trip:trip});
      o.q+=g.q*x;o.p+=ipr(g)*x})}
  w.dinners.forEach(function(d,i){if(d.mode!=="cook")return;var r=recipe(d.rid);if(r)addIngs(r.ings,i,isDouble(i)?2:1)});
  w.lunchPlan.forEach(function(d,j){if(d.mode!=="cook")return;var r=recipe(d.rid);if(r)addIngs(r.ings,j+1)});
  w.breakfasts.forEach(function(b,j){var o=BFMAP[b.o];if(o&&o.ings.length)addIngs(o.ings,j+1)});
  var trips=[1,2].map(function(t){
    var items=Object.keys(map).map(function(k){return map[k]}).filter(function(o){return o.trip===t});
    var ex=w.extras.filter(function(e){return e.trip===t}).map(function(e){return{key:"x"+e.id,n:e.name,a:AISLES[e.a]?e.a:"X",q:0,u:"",p:e.price,extra:e.id}});
    items=items.concat(ex);
    items.forEach(function(o){if(!o.extra&&inFridge(o.n))o.fr=1});
    var sub=items.reduce(function(a,o){return a+(o.fr?0:o.p)},0);
    return{t:t,items:items,sub:sub}});
  return{trips:trips,total:trips[0].sub+trips[1].sub}}
function monthOwn(){var mk=iso(new Date()).slice(0,7);return state.log.filter(function(e){return e.date.slice(0,7)===mk}).reduce(function(a,e){return a+e.own},0)}

/* ---------- Livelli, serie e medaglie ---------- */
var GOAL=12,TITLES=["Novellino dei fornelli","Aiuto cuoco","Cuoco di casa","Chef del giovedì","Maestro del tegame","Leggenda della pentola"];
function weekStartOf(k){var d=parseIso(k);d.setDate(d.getDate()-d.getDay());return iso(d)}
function ascii(f){return'<span class="meter"><i style="width:'+Math.round(Math.max(0,Math.min(1,f))*100)+'%"></i></span>'}
function stats(){
  var ck=state.cooked,days=Object.keys(ck).sort(),xp=0,weeks={},rec={},zero=false,months={};
  days.forEach(function(k){xp+=100;var dd=parseIso(k),ws=weekStartOf(k);if(dd.getDay()<=4)weeks[ws]=(weeks[ws]||0)+1;rec[ck[k].r]=1;if(ck[k].e==="z"){zero=true;xp+=30}var mk=k.slice(0,7);months[mk]=(months[mk]||0)+1});
  var five=0;Object.keys(weeks).forEach(function(ws){if(weeks[ws]>=5){five++;xp+=150}});
  var mDone=0;Object.keys(months).forEach(function(m){if(months[m]>=GOAL){mDone++;xp+=200}});
  var today=iso(new Date()),cap=weeklyCap(),spent={};
  state.log.forEach(function(e){var ws=weekStartOf(e.date),o=spent[ws]||(spent[ws]={t:0,s:0});o.t+=e.total;if(e.kind==="spesa")o.s++});
  var under=0;Object.keys(spent).forEach(function(ws){var o=spent[ws];if(o.s>0&&o.t<=cap&&iso(addDays(parseIso(ws),6))<today){under++;xp+=100}});
  var run=0,best=0;
  if(days.length){for(var d=parseIso(days[0]),end=parseIso(today);d<=end;d=addDays(d,1)){var k=iso(d);if(d.getDay()>=5)continue;if(ck[k]){run++;if(run>best)best=run}else if(k!==today)run=0}}
  var lvl=Math.floor(xp/300)+1,nrec=Object.keys(rec).length;
  var badges=[
   {name:"Prima fiamma",desc:"Cucina la tua prima cena",ok:days.length>=1},
   {name:"Tre di fila",desc:"3 cene cucinate in serie",ok:best>=3},
   {name:"Serie da 7",desc:"7 cene cucinate in serie",ok:best>=7},
   {name:"5 su 5",desc:"Tutte e 5 le cene di una settimana",ok:five>=1},
   {name:"Sotto budget",desc:"Una settimana chiusa sotto il tetto di spesa",ok:under>=1},
   {name:"Zero voglia, zero scuse",desc:"Cucina in una serata zero voglia",ok:zero},
   {name:"Esploratore",desc:"10 piatti diversi cucinati",ok:nrec>=10},
   {name:"Traguardo del mese",desc:GOAL+" cene cucinate in un mese",ok:mDone>=1}];
  return{xp:xp,lvl:lvl,into:xp%300,title:TITLES[Math.min(lvl-1,TITLES.length-1)],cur:run,best:best,mcount:months[today.slice(0,7)]||0,badges:badges,total:days.length,nrec:nrec}}
function toast(msg){var c=$("#toast");if(!c)return;var t=document.createElement("div");t.className="t";t.textContent=msg;c.appendChild(t);setTimeout(function(){t.remove()},5000)}
function todayD(){var wd=new Date().getDay();return wd<=4?state.week.dinners[wd]:null}
function markCooked(date,rid,e){
  if(!rid||state.cooked[date])return;
  var a=stats(),wd=parseIso(date).getDay(),dd=wd<=4?state.week.dinners[wd]:null;state.cooked[date]={r:rid,e:e||"n"};
  var cw=dd&&dd.who?dd.who:meId();if(cw)state.cooked[date].w=cw;
  if(dd&&wd<=4&&isDouble(wd)){var rr=recipe(rid);if(rr&&!state.fridge.some(function(f){return f.n==="avanzi: "+rr.name.toLowerCase()}))state.fridge.push({id:uid(),n:"avanzi: "+rr.name.toLowerCase(),q:"2 porzioni",exp:iso(addDays(parseIso(date),2))})}
  var b=stats();touch();celebrate();
  toast("+"+(b.xp-a.xp)+" XP");
  if(b.lvl>a.lvl)toast("Livello "+b.lvl+": "+b.title);
  b.badges.forEach(function(x,i){if(x.ok&&!a.badges[i].ok)toast("Medaglia sbloccata: "+x.name)})}
function hud(){
  var s=stats(),B=state.budget,m=monthOwn(),left=Math.max(0,B.own-m);
  return'<section class="card hud stack"><div class="row sb"><b>Livello '+s.lvl+' · '+esc(s.title)+'</b><span class="pill tk">'+s.xp+' XP</span></div>'+
   '<div class="ascii xp"><span class="ml">XP</span>'+ascii(s.into/300,14)+'<span class="muted">'+s.into+'/300</span></div>'+
   '<div class="ascii en"><span class="ml">Energia</span>'+ascii(B.own?left/B.own:0,14)+'<span class="muted">'+Math.round(left)+'/'+Math.round(B.own)+' €</span></div>'+
   '<div class="row"><span class="pill">serie '+s.cur+'</span><span class="pill">record '+s.best+'</span><span class="pill">mese '+s.mcount+'/'+GOAL+'</span></div></section>'}
function yearData(y){var ck=state.cooked,days=Object.keys(ck).filter(function(k){return k.slice(0,4)===String(y)}),cnt={},mon={},wd={},who={},mins=0;
  days.forEach(function(k){var c=ck[k],r=recipe(c.r);cnt[c.r]=(cnt[c.r]||0)+1;var mo=Number(k.slice(5,7))-1;mon[mo]=(mon[mo]||0)+1;var d=parseIso(k).getDay();wd[d]=(wd[d]||0)+1;if(r)mins+=r.t;if(c.w)who[c.w]=(who[c.w]||0)+1});
  var top=Object.keys(cnt).sort(function(a,b){return cnt[b]-cnt[a]}).slice(0,3).map(function(id){return{r:recipe(id),n:cnt[id]}}).filter(function(x){return x.r});
  var bm=Object.keys(mon).sort(function(a,b){return mon[b]-mon[a]})[0],bw=Object.keys(wd).sort(function(a,b){return wd[b]-wd[a]})[0];
  var stars=[];Object.keys(state.memories).forEach(function(k){var m=state.memories[k];if(k.slice(0,4)===String(y)&&m.star)stars.push(m)});
  var best=stars.slice().sort(function(a,b){return b.star-a.star||b.at-a.at})[0];
  var spent=state.log.filter(function(e){return e.date.slice(0,4)===String(y)}).reduce(function(a,e){return a+e.total},0);
  var ing={};days.forEach(function(k){var r=recipe(ck[k].r);if(r)r.ings.forEach(function(g){if(g.a==="V"||g.a==="L"||g.a==="C")ing[g.n]=(ing[g.n]||0)+1})});
  var ti=Object.keys(ing).sort(function(a,b){return ing[b]-ing[a]})[0];
  return{y:y,n:days.length,diff:Object.keys(cnt).length,top:top,bm:bm,bmn:bm!=null?mon[bm]:0,bw:bw,mins:mins,stars:stars.length,avg:stars.length?stars.reduce(function(a,m){return a+m.star},0)/stars.length:0,best:best,spent:spent,who:who,ing:ti,fr:Object.keys(state.fridge).length}}
function yearHtml(){var y=ov.y||new Date().getFullYear(),Y=yearData(y),h='<div class="row sb"><h2 style="margin:0">Il vostro '+y+' in cucina</h2><button class="btn sm" data-act="closeov">Chiudi</button></div>';
  var prev=yearData(y-1).n;h+='<div class="row">'+(prev?'<button class="btn sm'+(y<new Date().getFullYear()?"":" g")+'" data-act="annoy" data-v="'+(y-1)+'">'+(y-1)+'</button>':"")+(y<new Date().getFullYear()?'<button class="btn sm g" data-act="annoy" data-v="'+(y+1)+'">'+(y+1)+'</button>':"")+'</div>';
  if(!Y.n)return h+'<p class="muted">Nel '+y+' non ci sono ancora cene segnate come cucinate. Ogni volta che premi "Segna come cucinata" o finisci la modalità cucina, finisce qui.</p>';
  function big(v,l){return'<div class="yb"><b>'+v+'</b><span>'+l+'</span></div>'}
  h+='<div class="ygrid">'+big(Y.n,Y.n===1?"cena cucinata":"cene cucinate")+big(Y.diff,Y.diff===1?"piatto diverso":"piatti diversi")+(Y.mins<120?big(Y.mins,"minuti ai fornelli"):big(Math.round(Y.mins/60),"ore ai fornelli"))+big(Y.stars?Y.avg.toFixed(1).replace(".",",")+" ★":"–","voto medio")+'</div>';
  if(Y.top.length)h+='<section class="card stack"><span class="lab">I vostri piatti dell\'anno</span><ol class="ytop">'+Y.top.map(function(x){var ph=photoGet("r:"+x.r.id);return'<li>'+(ph?'<img alt="" src="'+ph+'">':artOf(x.r,"sm"))+'<span class="g"><b>'+esc(x.r.name)+'</b><span class="small muted">'+x.n+(x.n===1?" volta":" volte")+'</span></span></li>'}).join("")+'</ol></section>';
  var lines=[];
  if(Y.bm!=null)lines.push("Il mese più cucinato: <b>"+MONTHS[Y.bm]+"</b>, con "+Y.bmn+" cene.");
  if(Y.bw!=null)lines.push("La sera in cui cucinate di più: il <b>"+DAYS[Y.bw].toLowerCase()+"</b>.");
  if(Y.ing)lines.push("L'ingrediente che torna più spesso: <b>"+esc(Y.ing)+"</b>.");
  if(Y.spent)lines.push("Spesa registrata nell'anno: <b>"+eur(Y.spent)+"</b>.");
  var wk=Object.keys(Y.who);if(wk.length)lines.push("Ai fornelli: "+wk.sort(function(a,b){return Y.who[b]-Y.who[a]}).map(function(k){return"<b>"+esc(k==="both"?"insieme":whoName(k)||"una di voi")+"</b> "+Y.who[k]}).join(", ")+".");
  if(Y.best)lines.push("Il ricordo migliore: "+stars(Y.best.star)+" "+(recipe(Y.best.r)?"<b>"+esc(recipe(Y.best.r).name)+"</b>":"")+(Y.best.note?" · “"+esc(Y.best.note)+"”":""));
  h+='<section class="card stack"><ul class="tips">'+lines.map(function(x){return'<li>'+x+'</li>'}).join("")+'</ul></section>';
  return h}
function viewLevel(){
  var s=stats(),h=monthCard(true)+hud(),okn=s.badges.filter(function(b){return b.ok}).length;
  h+='<section class="card stack"><h2 style="margin:0">Obiettivo di '+MONTHS[new Date().getMonth()]+'</h2><div class="ascii xp">'+ascii(s.mcount/GOAL,20)+'<span class="muted">'+s.mcount+'/'+GOAL+'</span></div><p class="small muted" style="margin:0">'+(s.mcount>=GOAL?"Obiettivo raggiunto: +200 XP e medaglia del mese.":"Cucina "+GOAL+" cene questo mese per sbloccare +200 XP e la medaglia. Ne mancano "+(GOAL-s.mcount)+".")+'</p></section>';
  h+='<button class="btn yearbtn" data-act="anno"><b>Il vostro anno in cucina</b><span class="small">piatti preferiti, ore ai fornelli, ricordi</span></button>';
  h+='<section class="card stack"><h2 style="margin:0">Medaglie '+okn+'/'+s.badges.length+'</h2><div class="stack">'+s.badges.map(function(b){return'<div class="bd'+(b.ok?" ok":"")+'"><span class="k">'+(b.ok?"✓":"○")+'</span><div><div class="t"><b>'+esc(b.name)+'</b></div><div class="small muted">'+esc(b.desc)+'</div></div></div>'}).join("")+'</div></section>';
  h+='<section class="card"><h2>Come si guadagnano i punti</h2><ul class="list">'+[["Ogni cena cucinata","+100"],["Cena cucinata in una serata zero voglia","+30"],["Settimana con 5 cene su 5","+150"],["Settimana chiusa sotto il tetto (serve una spesa registrata)","+100"],["Obiettivo del mese","+200"]].map(function(x){return'<li><span class="g">'+x[0]+'</span><span class="pill tk">'+x[1]+'</span></li>'}).join("")+'</ul><p class="hint" style="margin:10px 0 0">Ogni 300 XP sale il livello. La serie conta solo le sere da domenica a giovedì; una cena fuori o in delivery la interrompe. L\'energia è quello che resta dei tuoi 100 € del mese.</p></section>';
  var mkeys=Object.keys(state.memories).sort().reverse().slice(0,30),pa={};
  h+='<section class="card stack"><h2 style="margin:0">Ricordi</h2>'+(mkeys.length?'<div class="stack">'+mkeys.map(function(k){var m=state.memories[k],rc=recipe(m.r),pp=k.split("|"),d=parseIso(pp[0]);
    return'<div class="mem">'+(photoGet(k)?'<img alt="Foto" src="'+photoGet(k)+'">':"")+'<div class="nm"><div class="small muted">'+(pp[1]==="l"?"Pranzo":pp[1].charAt(0)==="x"?"Cucinata":"Cena")+' · '+dlabel(d)+'</div><div><b>'+esc(rc?rc.name:"Piatto")+'</b></div>'+(m.star?'<div style="color:var(--accent)">'+stars(m.star)+'</div>':"")+(m.note?'<div class="small">'+esc(m.note)+'</div>':"")+'<button class="btn sm g" data-act="memedit" data-key="'+esc(k)+'">Modifica</button></div></div>'}).join("")+'</div>':emptyHtml("ricordi","Ancora nessun ricordo","Quando finisci di cucinare puoi dare un voto, scrivere com'è venuta e aggiungere una foto: li trovi qui."))+'</section>';
  h+=themeCard()+viewAccount();
  h+='<section class="card stack"><h2 style="margin:0">Backup dei dati</h2>'+viewAside()+'<p class="small muted" style="margin:0">Ricette tue, settimane, voti, livello e spese. Le foto restano solo su questo dispositivo. Copialo in una nota per tenerne una copia, o per spostare tutto su un altro indirizzo.</p><div class="row"><button class="btn sm" data-act="bkcopy">Copia backup</button></div><label class="f">Ripristina: incolla qui il backup<textarea id="bk" rows="3" placeholder="{ ... }" style="width:100%"></textarea></label><div class="row"><button class="btn sm" data-act="bkrestore">Ripristina da testo</button><label class="btn sm" style="cursor:pointer">Scegli file<input type="file" id="bkfile" accept=".json,application/json" style="display:none"></label></div></section>';
  h+='<section class="card stack"><h2 style="margin:0">Ricomincia da zero</h2><p class="small muted" style="margin:0">Cancella ricette tue, gusti, settimane, spese, voti, foto, livello e XP. Se vuoi tenerne una copia, usa prima "Copia backup".'+(window.CSCSync&&CSCSync.active()?" Vale anche online: si azzerano menù, spesa e frigo di casa per tutte e due, e le tue ricette. Quelle dell'altra persona restano sue.":"")+'</p><button class="btn'+(wipeAsk?" p":"")+'" data-act="wipe">'+(wipeAsk?"Sì, azzera davvero tutto":"Azzera tutti i dati")+'</button></section>';
  return h}
var wipeAsk=false;
function wipeAll(){
  state=normalize(defaults());state.updatedAt=Date.now();
  try{localStorage.removeItem(PHK)}catch(e){}
  cm=null;ov=null;unlock();wipeAsk=false;touch();renderOv();renderMain();window.scrollTo(0,0);toast("Tutto azzerato: si riparte da zero.")}
function bkJson(){return JSON.stringify({app:"cosasicena",v:1,exported:new Date().toISOString(),state:state},null,1)}
function bkApply(txt){
  var o;try{o=JSON.parse(txt)}catch(e){toast("Non riesco a leggere il backup: il testo è incompleto o sbagliato.");return}
  var st=o&&o.state?o.state:o;
  if(!st||typeof st!=="object"||!(st.week||st.custom||st.log||st.cooked)){toast("Questo non sembra un backup di Cosa si cena.");return}
  
  if(Array.isArray(st.log))st.log=st.log.filter(function(e){return e&&typeof e.date==="string"&&/^\d{4}-\d\d-\d\d/.test(e.date)&&isFinite(e.own)&&isFinite(e.total)});
  if(st.cooked&&typeof st.cooked!=="object")st.cooked={};
  if(!Array.isArray(st.custom))st.custom=[];
  if(typeof st.dinnerTime!=="string"||!/^\d\d:\d\d$/.test(st.dinnerTime))delete st.dinnerTime;
  var old=state;try{state=normalize(st);touch();renderMain();toast("Backup ripristinato.")}catch(x){state=old;renderMain();toast("Il backup è danneggiato: non ho cambiato nulla.")}}

/* ---------- Viste ---------- */
var ICONS={
 oggi:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 settimana:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 spesa:'<path d="M5 7h14l-1.5 11a2 2 0 0 1-2 1.7H8.5a2 2 0 0 1-2-1.7L5 7zM9 7a3 3 0 0 1 6 0"/>',
 ricette:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13"/>',
 tu:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'};
var TABS=[["oggi","Oggi"],["settimana","Settimana"],["spesa","Spesa"],["ricette","Ricette"],["tu","Tu"]];
var HASHES=["oggi","settimana","spesa","ricette","tu","gusti","livello","scorciatoie"];
var tuSec="gusti",selDay=null,shopTrip=null,shopSec="lista",colSel="",colAsk=false;
function goHash(h){if(h==="gusti"||h==="livello"||h==="scorciatoie"){tab="tu";tuSec=h}else tab=h}
/* disegni semplici per tipo di piatto, al posto delle foto */
var BASEART={
 pasta:["y",'<path d="M8 6c0 4 8 4 8 8s-8 4-8 8M12 4c0 4 8 4 8 8M4 8c0 4 8 4 8 8" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 riso:["l",'<path d="M5 14h22a11 9 0 0 1-22 0z" fill="none" stroke-width="2.2"/><circle cx="12" cy="10" r="1.6" stroke="none"/><circle cx="17" cy="8" r="1.6" stroke="none"/><circle cx="21" cy="11" r="1.6" stroke="none"/>'],
 zuppa:["c",'<path d="M4 14h24a12 10 0 0 1-24 0zM12 5c-2 2 2 3 0 6M18 5c-2 2 2 3 0 6" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 uova:["m",'<ellipse cx="16" cy="17" rx="9" ry="11" fill="none" stroke-width="2.2"/><circle cx="16" cy="19" r="4" stroke="none"/>'],
 altro:["n",'<circle cx="16" cy="16" r="11" fill="none" stroke-width="2.2"/><path d="M10 16h12M16 10v12" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 bf:["l",'<path d="M6 12h16v7a6 6 0 0 1-6 6h-4a6 6 0 0 1-6-6zM22 14h2a3 3 0 0 1 0 6h-2M11 4c-1.5 1.5 1.5 3 0 5M16 4c-1.5 1.5 1.5 3 0 5" fill="none" stroke-width="2.2" stroke-linecap="round"/>'],
 out:["c",'<path d="M9 4v10M6 4v6a3 3 0 0 0 6 0V4M9 14v14M21 4c-3 2-4 6-4 10h4v14" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'],
 free:["n",'<path d="M7 25l3-1 14-14-2-2L8 22l-1 3zM19 8l2 2" fill="none" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>']};
function art(b){var a=BASEART[b]||BASEART.altro;return'<svg viewBox="0 0 32 32" aria-hidden="true">'+a[1]+'</svg>'}
function tile(b,cls){var a=BASEART[b]||BASEART.altro;return'<span class="tile t-'+a[0]+(cls?" "+cls:"")+'">'+art(b)+'</span>'}
function slotTile(x){if(x.mode==="out"||x.mode==="delivery")return tile("out","sm");var r=recipe(x.rid);return tile(x.mode==="cook"&&r?r.base:"free","sm")}
function seg(act,items,cur,attrs){
  return'<div class="seg" role="group">'+items.map(function(it){
    return'<button type="button" data-act="'+act+'" '+(attrs||"")+' data-v="'+esc(it[0])+'" aria-pressed="'+(String(it[0])===String(cur))+'">'+esc(it[1])+'</button>'}).join("")+'</div>'}
function startTime(r,tm){var p=(tm||state.dinnerTime).split(":").map(Number),m=p[0]*60+p[1]-r.t;if(m<0)m+=1440;return pad(Math.floor(m/60))+":"+pad(m%60)}
function tagsHtml(r){return r.tags.map(function(t){return'<span class="pill'+(t==="carne"||t==="pesce"?" tk":"")+'">'+TAGL[t]+'</span>'}).join(" ")}
function dateOfDinner(i){return addDays(parseIso(state.week.start),i)}
function dlabel(d){return DAYS[d.getDay()]+" "+d.getDate()}

function dayStrip(sel){
  var w=state.week,ti=iso(new Date()),h='<div class="days" role="group" aria-label="Giorni della settimana">';
  for(var i=0;i<7;i++){var d=addDays(parseIso(w.start),i),off=i>4,k=iso(d),x=off?null:w.dinners[i];
    var dot=off?"":state.cooked[k]?" ok":(x.mode!=="cook"?" away":x.rid?"":" no");
    h+='<button type="button" class="day'+(i===sel?" on":"")+(off?" off":"")+(k===ti?" now":"")+'"'+(off?' disabled aria-label="'+DAYS[d.getDay()]+', libero"':' data-act="day" data-v="'+i+'" aria-pressed="'+(i===sel)+'" aria-label="'+DAYS[d.getDay()]+' '+d.getDate()+'"')+'>'+DAYS[d.getDay()].slice(0,2)+'<b>'+d.getDate()+'</b>'+(off?"":'<span class="dot'+dot+'"></span>')+'</button>'}
  return h+'</div>'}
function dinnerHero(i,isT){
  var w=state.week,d=w.dinners[i],r=recipe(d.rid),dt=dateOfDinner(i),a='data-i="'+i+'"',h='<section class="card hero stack">';
  h+='<div class="row sb"><span class="lab">'+(isT?"Cena di stasera":"Cena di "+DAYS[dt.getDay()].toLowerCase()+" "+dt.getDate())+'</span>'+(d.mode==="cook"&&r?'<span class="row" style="gap:6px">'+tagsHtml(r)+'</span>':"")+'</div>';
  if(d.mode==="cook"){
    if(r){
      var hph=photoGet("r:"+r.id);if(hph)h+='<img class="heroph" alt="" src="'+hph+'">';
      h+='<p class="dish">'+esc(r.name)+'</p><div class="row"><span class="pill">'+r.t+' min</span><span class="pill">≈ '+eur(rcost(r))+'</span>'+(avgStar(r.id)?'<span class="pill tk">★ '+avgStar(r.id).avg.toFixed(1).replace(".",",")+'</span>':"")+'</div>';
      h+='<div class="row sb" style="align-items:flex-end"><div><div class="lab">Inizia alle</div><div class="big-time">'+startTime(r)+'</div></div><label class="f" style="width:130px">Cena alle<input type="time" id="dtime" value="'+esc(state.dinnerTime)+'" data-chg="dtime"></label></div>';
      h+='<button class="btn p big" data-act="cook" data-rid="'+r.id+'">Cucina ora</button>';
      var ppl=people();if(ppl.length)h+='<div><div class="lab" style="margin-bottom:6px">Chi cucina</div>'+seg("who",ppl.map(function(p){return[p.id,p.id===meId()?"Io":p.name]}).concat([["both","Insieme"]]),d.who||"",a)+'</div>';
      if(i<=4)h+='<label class="tgl"><input type="checkbox" data-chg="dbl" data-i="'+i+'"'+(isDouble(i)?" checked":"")+'><span>Cucina doppio: gli avanzi diventano il pranzo di domani</span></label>';
      if(isT){var dn=state.cooked[iso(new Date())];h+=dn?'<div class="row"><span class="pill tk">✓ Cucinata oggi</span><button class="btn sm g" data-act="undone">Annulla</button></div>':'<button class="btn sm" data-act="markdone">Segna come cucinata</button>'}
      h+='<div class="row"><button class="btn sm" data-act="swap" '+a+'>Cambia piatto</button><button class="btn sm" data-act="pick" '+a+'>Scegli tu</button><button class="btn sm" data-act="ingr" data-rid="'+r.id+'">Ingredienti</button></div>';
    }else{h+='<p class="muted" style="margin:0">Nessun piatto scelto per '+(isT?"stasera":"questa sera")+'.</p><div class="row"><button class="btn p" data-act="swap" '+a+'>Proponi un piatto</button><button class="btn" data-act="pick" '+a+'>Scegli tu</button></div>'}
    h+='<div><div class="lab" style="margin-bottom:6px">Com\'è la serata?</div>'+seg("energy",[["n","Normale"],["s","Corta"],["z","Zero voglia"]],d.energy,a)+'<p class="hint" style="margin:6px 0 0">Normale fino a 45 min, corta fino a 25, zero voglia fino a 15.</p></div>';
  }else{
    h+='<p class="muted" style="margin:0">'+(isT?"Stasera non cucini":"Quella sera non cucini")+': il piatto sparisce dalla lista della spesa. Ricordati di segnare quanto spendi.</p><button class="btn" data-act="logopen" data-kind="'+d.mode+'">Segna la spesa</button>'}
  h+='<div>'+seg("mode",[["cook","Cucino"],["out","Fuori"],["delivery","Delivery"]],d.mode,a)+'</div></section>';
  return h}
/* Promemoria per la cena di oggi: chi cucina, cosa preparare prima, a che ora iniziare. */
function prepTips(r,i){var t=[],c=r.ings.filter(function(g){return g.a==="C"}).map(function(g){return g.n});
  if(c.length)t.push("Usi "+c.join(" e ")+" surgelato? Toglilo dal freezer e mettilo in frigo già da stamattina.");
  if(r.ings.some(function(g){return/secch/i.test(g.n)}))t.push("I legumi secchi vanno in ammollo dalla sera prima.");
  if(isDouble(i))t.push("Cucini doppio: metti da parte metà per il pranzo di domani.");
  t.push("Si comincia alle "+startTime(r)+" per mangiare alle "+state.dinnerTime+".");return t}
function remindHtml(i){var d=state.week.dinners[i],r=recipe(d.rid);if(d.mode!=="cook"||!r||state.cooked[iso(new Date())])return"";
  var wn=whoName(d.who),me=d.who&&d.who===meId();
  return'<section class="card stack remind"><div class="row sb"><span class="lab">Promemoria per stasera</span>'+(wn?'<span class="pill'+(me||d.who==="both"?" tk":"")+'">'+(d.who==="both"?"Cucinate insieme":me?"Cucini tu":"Cucina "+esc(wn))+'</span>':"")+'</div><ul class="tips">'+prepTips(r,i).map(function(x){return'<li>'+esc(x)+'</li>'}).join("")+'</ul>'+(window.CSCNativo&&CSCNativo.notifiche?(CSCNativo.notificheAccese()?'<p class="hint" style="margin:0">Notifiche accese: ti avviso nel pomeriggio e quando è ora di cominciare.</p>':'<button class="btn sm" data-act="ics">Avvisami con una notifica nel pomeriggio e all\'ora di cominciare</button>'):'<button class="btn sm" data-act="ics">Metti le cene nel calendario, con promemoria alle 16</button>')+'</section>'}
/* File .ics: il telefono lo aggiunge al calendario e l'avviso arriva anche ad app chiusa. */
function icsText(){var w=state.week,me=meId(),L=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//Cosa si cena//IT","CALSCALE:GREGORIAN"],n=0,stamp=new Date().toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
  function f(x){return String(x).replace(/[;,\x5c]/g,function(c){return"\x5c"+c}).replace(/\n/g,"\x5cn")}
  w.dinners.forEach(function(d,i){var r=recipe(d.rid);if(d.mode!=="cook"||!r)return;if(me&&d.who&&d.who!=="both"&&d.who!==me)return;
    var dt=dateOfDinner(i);if(iso(dt)<iso(new Date()))return;var st=startTime(r).split(":").map(Number),ds=iso(dt).replace(/-/g,"");
    var mins=st[0]*60+st[1]-16*60;n++;
    L.push("BEGIN:VEVENT","UID:cena-"+ds+"-"+r.id+"@cosasicena","DTSTAMP:"+stamp,"DTSTART:"+ds+"T"+pad(st[0])+pad(st[1])+"00","DURATION:PT"+Math.max(15,r.t)+"M","SUMMARY:"+f("Cena: "+r.name),"DESCRIPTION:"+f(prepTips(r,i).join("\n")),
      "BEGIN:VALARM","ACTION:DISPLAY","DESCRIPTION:"+f("Stasera: "+r.name+". "+prepTips(r,i)[0]),"TRIGGER:-PT"+(mins>30?mins:30)+"M","END:VALARM","END:VEVENT")});
  L.push("END:VCALENDAR");return n?L.join("\r\n"):""}
function viewToday(){
  var now=new Date(),wd=now.getDay(),w=state.week,h="";
  var tdi=wd<=4?wd:-1,sel=selDay!=null?selDay:(tdi>-1?tdi:(wd===6?0:-1));
  h+=dayStrip(sel);
  if(wd>=5&&(selDay==null||wd===5&&sel<0))h+='<section class="card stack"><h2 style="margin:0">'+(wd===5?"Fine del piano":"Giorno di pianificazione")+'</h2><p class="muted" style="margin:0">'+(wd===5?"Il piano finisce dopo pranzo: cena e weekend sono liberi. Domani puoi preparare la settimana nuova.":w.ok?"La settimana che parte domani è confermata. Manca solo la spesa grande.":"Il menù della settimana che parte domani è pronto. Guardalo, cambia quello che non ti va e conferma.")+'</p><div class="row">'+(wd===6?'<button class="btn p" data-act="plan">'+(w.ok?"Rivedi il menù":"Guarda e conferma")+'</button>':'<button class="btn p" data-act="tab" data-v="settimana">Vedi la settimana</button>')+'<button class="btn" data-act="tab" data-v="spesa">Lista della spesa</button></div></section>';
  if(wd===0&&!w.ok&&selDay==null)h+='<section class="card stack"><div class="row sb"><h2 style="margin:0">Settimana nuova</h2><span class="pill mint">da confermare</span></div><p class="muted small" style="margin:0">Il menù è pronto: dagli un\'occhiata e conferma, così la spesa è giusta.</p><button class="btn p" data-act="plan">Guarda e conferma</button></section>';
  if(sel>-1&&sel===tdi)h+=remindHtml(sel);
  if(sel>-1)h+=dinnerHero(sel,sel===tdi);
  if(sel>-1&&sel===tdi&&!state.cooked[iso(now)])h+='<button class="btn g" data-act="qsec" data-v="adesso">Non ti va? Vedi cosa puoi cucinare adesso</button>';
  var soon=fridgeSorted().filter(function(f){return expSoon(f,2)});
  if(soon.length)h+='<section class="card stack soon"><div class="row sb"><span class="lab">Dal frigo, da usare presto</span><button class="btn sm g" data-act="gofridge">Frigo</button></div><div class="row" style="gap:6px">'+soon.map(function(f){return'<span class="pill'+(expSoon(f,0)?" warn":" tk")+'">'+esc(cap1(f.n))+' · '+expLabel(f)+'</span>'}).join("")+'</div></section>';
  if(wd>=1&&wd<=5){
    var li=wd-1,lp=w.lunchPlan[li],lr=recipe(lp.rid),la='data-i="'+li+'" data-k="l"',bb=w.breakfasts[li];
    h+='<section class="card stack"><div class="mini">'+slotTile(lp)+'<div class="t"><span class="lab">Pranzo di oggi · '+esc(state.lunchTime)+'</span><b>'+(lp.mode==="cook"&&lr?esc(lr.name):lp.mode==="free"?esc(w.lunches[li]||"Lo scrivi tu"):lp.mode==="out"?"Fuori":"Delivery")+'</b></div></div>'+seg("mode",LMODES,lp.mode,la)+lunchBlock(li);
    if(lp.mode==="cook"&&lr){
      h+='<div class="row sb" style="align-items:flex-end"><div><div class="lab">Inizia alle</div><div class="big-time sm">'+startTime(lr,state.lunchTime)+'</div></div><label class="f" style="width:130px">Pranzo alle<input type="time" value="'+esc(state.lunchTime)+'" data-chg="ltime"></label></div><button class="btn p big" data-act="cook" data-rid="'+lr.id+'" data-k="l">Cucina ora</button><button class="btn sm" data-act="lmark">Segna come fatto</button>'}
    else if(lp.mode==="out"||lp.mode==="delivery")h+='<button class="btn" data-act="logopen" data-kind="'+lp.mode+'">Segna la spesa</button>';
    h+='</section>';
    h+='<section class="card stack"><div class="mini">'+tile("bf","sm")+'<div class="t"><span class="lab">Colazione di oggi</span><b>'+esc(bfName(bb))+'</b></div></div>'+bfHtml(li)+'</section>'}
  if(wd<=3){
    h+='<section class="card"><h2>Prossime cene</h2><ul class="list">';
    for(var j=wd+1;j<=4;j++){var dj=w.dinners[j],rj=recipe(dj.rid);
      h+='<li><button type="button" class="rowbtn" data-act="day" data-v="'+j+'">'+slotTile(dj)+'<span class="g"><span class="muted small">'+DAYS[j]+'</span><span class="nm">'+(dj.mode!=="cook"?'<span class="muted">Fuori o delivery</span>':rj?esc(rj.name):'<span class="muted">Da scegliere</span>')+'</span></span>'+(rj&&dj.mode==="cook"?'<span class="pill">'+rj.t+' min</span>':"")+'</button></li>'}
    h+='</ul></section>'}
  h+=monthCard(false);
  return h}

function themeCard(){var t=window.CSCTheme?CSCTheme.get():"auto";return'<section class="card stack"><h2 style="margin:0">Aspetto</h2>'+seg("tema",[["auto",ANDR?"Come il telefono":"Come l\'iPhone"],["light","Chiaro"],["dark","Scuro"]],t).replace('class="seg"','class="seg wide"')+'</section>'}
function seasonCard(){var sn=seasonNow();if(!sn.length)return"";
  return'<section class="card stack season"><div class="row sb"><span class="lab">Di stagione a '+MONTHS[new Date().getMonth()]+'</span><span class="small muted">il menù le preferisce</span></div><div class="row" style="gap:6px">'+sn.map(function(n){return'<span class="pill mint">'+esc(n)+'</span>'}).join("")+'</div></section>'}
function viewWeek(){
  var w=state.week,out=0,meat=0,cost=0,h="",cap=weeklyCap();
  w.dinners.forEach(function(d){if(d.mode!=="cook")out++;else{var r=recipe(d.rid);if(r){cost+=rcost(r);if(isMP(r))meat++}}});
  h+='<section class="card stack"><div class="row sb"><span class="lab">Cene ≈ '+eur(cost)+' su '+eur(cap)+'</span><span class="pill'+(out>2?" warn":"")+'">Fuori '+out+' / 2</span></div><div class="bar mint"><i style="width:'+Math.min(100,cap?cost/cap*100:0)+'%"></i></div>'+
    '<div class="row"><span class="pill tk">Carne o pesce '+meat+'</span><span class="pill">Cene ≈ '+eur(cost)+'</span></div>'+(out>2?'<p class="small" style="margin:0;color:var(--warn)">Hai segnato più di 2 cene fuori.</p>':'')+
    '<div class="row"><button class="btn p" data-act="plan">Anteprima e conferma</button><button class="btn" data-act="gen">Proponi menù</button><button class="btn" data-act="clear">Svuota</button></div>'+
    '<div class="row"><button class="btn sm" data-act="lgen">Proponi i pranzi da cucinare</button><button class="btn sm" data-act="bfroll">Proponi colazioni diverse</button></div>'+
    '<details class="small"><summary class="muted" style="cursor:pointer;min-height:36px">Come funzionano pranzi e colazioni</summary><p class="hint">Come per la cena: per ogni giorno puoi cucinare un piatto, andare fuori, ordinare o scrivere tu cosa mangi. Gli ingredienti dei piatti finiscono nella lista della spesa.</p><p class="hint" style="margin:0">Scegli una colazione diversa per ogni giorno, saltala o scrivi la tua. "Proponi" cambia solo quelle che non hai scelto tu.</p></details></section>';
  h+=seasonCard();
  for(var k=0;k<=5;k++){
    var dt=addDays(parseIso(w.start),k),hd=k<=4?w.dinners[k]:null,hr=hd?recipe(hd.rid):null;
    h+='<section class="card stack wd"><div class="row sb"><div class="dname">'+dlabel(dt)+'</div>'+(hd?slotTile(hd):"")+'</div>';
    if(hd){var a='data-i="'+k+'"';
      h+='<div class="slot"><div class="row sb"><span class="lab">Cena</span>'+seg("mode",[["cook","Cucino"],["out","Fuori"],["delivery","Delivery"]],hd.mode,a)+'</div>';
      if(hd.mode==="cook"){
        h+='<div>'+(hr?'<button class="link" data-act="pick" '+a+'>'+esc(hr.name)+'</button>'+(hd.who&&whoName(hd.who)?' <span class="pill of">'+(hd.who==="both"?"insieme":hd.who===meId()?"cucini tu":esc(whoName(hd.who)))+'</span>':"")+(isDouble(k)?' <span class="pill mint">doppio</span>':"")+'<div class="row" style="margin-top:6px"><span class="pill">'+hr.t+' min</span><span class="pill">≈ '+eur(rcost(hr))+'</span>'+(isMP(hr)?'<span class="pill tk">'+(hr.tags.indexOf("pesce")>-1?"Pesce":"Carne")+'</span>':"")+'</div>':'<button class="btn" data-act="pick" '+a+'>Scegli un piatto</button>')+'</div>';
        h+='<div class="row sb">'+seg("energy",[["n","Normale"],["s","Corta"],["z","Zero voglia"]],hd.energy,a)+'<button class="btn sm" data-act="swap" '+a+'>Cambia</button></div>';
      }else h+='<p class="muted small" style="margin:0">Non cucini: nessun ingrediente in lista.</p>';
      h+='</div>'}
    if(k>=1){var j=k-1;
      h+='<div class="slot"><div class="row sb"><span class="lab">Pranzo</span>'+seg("mode",LMODES,w.lunchPlan[j].mode,'data-i="'+j+'" data-k="l"')+'</div>'+lunchBlock(j)+'</div>';
      h+='<div class="slot"><label class="f"><span class="lab">Colazione</span>'+bfHtml(j)+'</label></div>'}
    h+='</section>'}
  return h}

var frMsg="";
function viewFridge(){
  var h='',fs=fridgeSorted();
  h+='<section class="card stack"><h2 style="margin:0">Aggiungi al frigo</h2><div class="row"><label class="btn" style="cursor:pointer;flex:1">Foto scontrino<input type="file" id="frrcpt" accept="image/*" multiple style="display:none"></label><label class="btn" style="cursor:pointer;flex:1">Foto prodotti<input type="file" id="frprod" accept="image/*" multiple style="display:none"></label></div><p class="small muted" id="frst" role="status" style="margin:0">'+esc(frMsg)+'</p><form data-form="fridge" class="stack"><div class="row"><label class="f" style="flex:1;min-width:150px">Cosa<input type="text" name="n" list="ingl" required placeholder="es. spinaci" autocomplete="off"></label><label class="f" style="width:110px">Quanto<input type="text" name="q" placeholder="200 g"></label></div><div class="row" style="align-items:flex-end"><label class="f" style="flex:1">Scade il (facoltativo)<input type="date" name="e"></label><button class="btn p" type="submit">Aggiungi</button></div><datalist id="ingl">'+allIngs().map(function(n){return'<option value="'+esc(n)+'">'}).join("")+'</datalist></form></section>';
  h+='<section class="card stack"><div class="row sb"><h2 style="margin:0">Nel frigo</h2><span class="pill">'+fs.length+'</span></div>';
  if(!fs.length)h+=emptyHtml("frigo","Il frigo è vuoto, o quasi","Scrivi qui cosa avete in casa: il menù sceglie prima i piatti che lo usano e la spesa non te lo fa ricomprare.");
  else h+='<ul class="list">'+fs.map(function(f){var lb=expLabel(f),warn=expSoon(f,1);return'<li><div class="g"><b>'+esc(cap1(f.n))+'</b>'+(f.q?' <span class="muted small">'+esc(f.q)+'</span>':"")+(lb?'<div><span class="pill'+(warn?" warn":expSoon(f,3)?" tk":"")+'">'+lb+'</span></div>':"")+'</div><button class="btn sm g" data-act="frdel" data-id="'+f.id+'">Finito</button></li>'}).join("")+'</ul>';
  h+='</section>';
  if(fs.length){var best=RECIPES.filter(function(r){return!isArch(r)}).map(function(r){return{r:r,s:fridgeScore(r)}}).filter(function(x){return x.s>0}).sort(function(a,b){return b.s-a.s}).slice(0,5);
    h+='<section class="card stack"><h2 style="margin:0">Cosa cucinare con quello che c\'è</h2>'+(best.length?'<ul class="list">'+best.map(function(x){var used=x.r.ings.filter(function(i){return inFridge(i.n)}).map(function(i){return i.n});return'<li><button type="button" class="rowbtn" data-act="recipe" data-rid="'+x.r.id+'">'+artOf(x.r,"sm")+'<span class="g"><span class="nm">'+esc(x.r.name)+'</span><span class="muted small">usa '+esc(used.join(", "))+'</span></span></button></li>'}).join("")+'</ul>':'<p class="small muted" style="margin:0">Nessuna ricetta usa questi ingredienti.</p>')+'</section>'}
  return h}
function viewShop(){
  var top=seg("shopsec",[["lista","Lista della spesa"],["frigo","Frigo"+(state.fridge.length?" ("+state.fridge.length+")":"")]],shopSec).replace('class="seg"','class="seg wide"');
  if(shopSec==="frigo")return top+viewFridge();
  return top+viewShopList()}
function viewShopList(){
  var w=state.week,L=buildList(),B=state.budget,h="",wd=new Date().getDay();
  var useB=Math.min(L.total,B.buoni),own=Math.max(0,L.total-B.buoni),m=monthOwn(),left=Math.max(0,B.own-m);
  if(shopTrip==null)shopTrip=(wd>=3&&wd<=5)?2:1;
  h+='<section class="ticket stack"><div class="row sb"><div><div class="lab" style="color:inherit">Stima della settimana</div><div class="big-time">'+eur(L.total)+'</div></div><span class="pill">buoni '+eur(B.buoni)+'</span></div>'+
    '<div><div class="row sb small"><span>Pagati con i buoni</span><span class="mono">'+eur(useB)+'</span></div><div class="bar"><i style="width:'+Math.min(100,B.buoni?useB/B.buoni*100:0)+'%"></i></div></div>'+
    '<div class="row sb small"><span>Da pagare di tasca tua</span><span class="mono"><b>'+eur(own)+'</b></span></div>'+
    '<p class="hint" style="margin:0;color:inherit">Prezzi stimati: correggili nel listino qui sotto con quelli dei tuoi negozi.</p></section>';
  h+=seg("trip",[[1,"Domenica · grande"],[2,"Mercoledì · fresca"]],shopTrip).replace('class="seg"','class="seg wide"');
  L.trips.forEach(function(T){
    if(T.t!==shopTrip)return;
    var title=T.t===1?"Spesa grande · domenica":"Spesa fresca · mercoledì",frs=T.items.filter(function(o){return o.fr});T={t:T.t,sub:T.sub,items:T.items.filter(function(o){return!o.fr})};var nck=T.items.filter(function(o){return w.checked[o.key]}).length;
    h+='<section class="card stack"><div class="row sb"><h2 style="margin:0">'+title+'</h2><span class="pill">'+eur(T.sub)+'</span></div>';
    if(!T.items.length){h+=emptyHtml("spesa","Niente da comprare","In questo giro non serve nulla: il frigo e la dispensa bastano.")}
    else{
      if(nck===T.items.length)h+=emptyHtml("spesa","Spesa fatta!","Tutto nel carrello. Buon ritorno a casa.");
      h+='<div><div class="row sb"><span class="lab">'+nck+' di '+T.items.length+' presi</span>'+(people().length>1?'<span class="small muted">si aggiorna da solo sui vostri telefoni</span>':"")+'</div><div class="bar mint"><i style="width:'+(nck/T.items.length*100)+'%"></i></div></div>';
      aisleOrder().forEach(function(a){
        var its=T.items.filter(function(o){return o.a===a});if(!its.length)return;
        its.sort(function(x,y){return(w.checked[x.key]?1:0)-(w.checked[y.key]?1:0)});
        h+='<div><div class="ais">'+esc(aisleName(a))+'</div><ul class="list">';
        its.forEach(function(o){
          var ck=!!w.checked[o.key];
          h+='<li><label class="tgl'+(ck?" done":"")+' g"><input type="checkbox" data-chg="chk" data-k="'+esc(o.key)+'"'+(ck?" checked":"")+'><span class="nm">'+esc(cap1(o.n))+(o.q?' <span class="muted mono small">'+esc(fmtQ(o.q,o.u))+'</span>':"")+'</span></label>'+(ck&&typeof w.checked[o.key]==="string"&&w.checked[o.key]!==meId()&&whoName(w.checked[o.key])?'<span class="pill of who">'+esc(whoName(w.checked[o.key]))+'</span>':"")+'<span class="mono small muted">'+eur(o.p)+'</span>'+(o.extra?'<button class="btn sm g" data-act="rmextra" data-id="'+o.extra+'" aria-label="Togli '+esc(o.n)+'">Togli</button>':"")+'</li>'});
        h+='</ul></div>'})}
    if(frs.length)h+='<div><div class="ais">Già nel frigo, non le compri</div><ul class="list">'+frs.map(function(o){return'<li><span class="g muted">'+esc(cap1(o.n))+(o.q?' <span class="mono small">'+esc(fmtQ(o.q,o.u))+'</span>':"")+'</span><span class="pill mint">in frigo</span></li>'}).join("")+'</ul></div>';
    h+='</section>'});
  var pr=priceRows(),nmod=pr.filter(function(x){return state.prices[x.n]>0}).length,RP=realP(),nreal=pr.filter(function(x){return RP[x.n]&&x.u!=="cucch."}).length;
  h+=aisleEditor();h+='<details class="card" id="plist"'+(priceOpen?" open":"")+'><summary style="cursor:pointer"><b>Listino prezzi</b> <span class="muted small">'+([nreal?nreal+" dagli scontrini":"",nmod?nmod+" a mano":""].filter(Boolean).join(", ")||"scrivi i prezzi dei tuoi negozi")+'</span></summary><p class="hint" style="margin:8px 0">Il prezzo è per unità (al chilo, al litro o al pezzo). Quando fotografi uno scontrino dal Frigo, i prezzi veri finiscono qui da soli (conta la via di mezzo degli ultimi 3). Se scrivi un prezzo a mano vale quello, finché non arriva uno scontrino nuovo. Cambia i totali di ricette, spesa e settimana.</p><ul class="list">'+
    pr.map(function(x){var cur=state.prices[x.n]>0?String(state.prices[x.n]).replace(".",","):"";
      var rp=x.u!=="cucch."&&RP[x.n];return'<li><span class="g">'+esc(cap1(x.n))+' <span class="muted small">'+unitLab(x.u)+'</span>'+(rp?'<br><span class="muted small">scontrino del '+rp.d.slice(8)+"/"+rp.d.slice(5,7)+'</span>':"")+'</span><input type="text" class="n" inputmode="decimal" style="width:92px" value="'+esc(cur)+'" placeholder="'+(rp?rp.p:x.d).toFixed(2).replace(".",",")+'" data-chg="price" data-n="'+esc(x.n)+'" aria-label="Prezzo '+esc(x.n)+'"></li>'}).join("")+'</ul>'+(nmod?'<button class="btn sm g" data-act="pricereset">Ripristina le stime</button>':"")+'</details>';
  h+='<section class="card"><h2>Aggiungi una voce</h2><form data-form="extra" class="stack"><div class="row"><label class="f" style="flex:1;min-width:150px">Cosa<input type="text" name="n" required></label><label class="f">Prezzo €<input type="text" name="p" inputmode="decimal" class="n" placeholder="0,00"></label></div><div class="row"><select name="t" style="width:auto"><option value="1">Spesa di domenica</option><option value="2">Spesa di mercoledì</option></select><button class="btn p" type="submit">Aggiungi</button></div></form></section>';
  h+='<section class="card stack"><div class="row sb"><h2 style="margin:0">I tuoi soldi del mese</h2><button class="btn sm" data-act="logopen" data-kind="spesa">Registra</button></div>'+
    '<div class="row sb small"><span>Spesi</span><span class="mono">'+eur(m)+' / '+eur(B.own)+'</span></div><div class="bar own'+(m>B.own?" over":"")+'"><i style="width:'+Math.min(100,B.own?m/B.own*100:0)+'%"></i></div>'+
    '<p class="small" style="margin:0">'+(m>B.own?'<b style="color:var(--warn)">Superati di '+eur(m-B.own)+'.</b>':'Restano <b>'+eur(left)+'</b> fino a fine mese.')+'</p>';
  var mk=iso(new Date()).slice(0,7),es=state.log.filter(function(e){return e.date.slice(0,7)===mk}).slice().reverse();
  if(es.length){h+='<ul class="list">'+es.map(function(e){return'<li><div class="g"><div>'+esc(e.label||({spesa:"Spesa",delivery:"Delivery",out:"Cena fuori"}[e.kind]))+'</div><div class="muted small">'+e.date.slice(8)+"/"+e.date.slice(5,7)+(e.buoni?" · buoni "+eur(e.buoni):"")+'</div></div><span class="mono">'+eur(e.own)+'</span><button class="btn sm g" data-act="logdel" data-id="'+e.id+'" aria-label="Elimina">Elimina</button></li>'}).join("")+'</ul>'}
  else h+='<p class="muted small" style="margin:0">Ancora niente registrato questo mese.</p>';
  h+='</section>';
  return h}

var fil="tutte",rq="",rsf="",rtf="";
function recipeCard(r){
  var b=bad(r),st=avgStar(r.id);
  return'<button type="button" class="rc'+(isArch(r)?" arch":"")+'" data-act="recipe" data-rid="'+r.id+'">'+artOf(r)+'<span class="b"><b>'+esc(r.name)+'</b><span class="row" style="gap:5px">'+(rStat(r)&&!isArch(r)?'<span class="pill st-'+rStat(r)+'">'+(rStat(r)==="pref"?"♥ ":"")+STL[rStat(r)]+'</span>':"")+(r.custom?'<span class="pill tk">Tua</span>':r.ro?'<span class="pill of">di '+esc(r.owner)+'</span>':"")+(isSeasonal(r)?'<span class="pill mint">Di stagione</span>':"")+(b?'<span class="pill warn">Evitata</span>':"")+(st?'<span class="pill tk">★ '+st.avg.toFixed(1).replace(".",",")+'</span>':"")+'</span><span class="meta">'+r.t+' min · '+eur(rcost(r))+'</span></span></button>'}
function filtered(){
  return RECIPES.filter(function(r){
    if(rq&&r.name.toLowerCase().indexOf(rq.toLowerCase())<0&&!r.ings.some(function(i){return i.n.toLowerCase().indexOf(rq.toLowerCase())>-1}))return false;
    if(colSel){var cc=colById(colSel);if(!cc||cc.rids.indexOf(r.id)<0)return false}
    if(rsf){if(rStat(r)!==rsf)return false}else if(isArch(r)&&!colSel)return false;
    if(rtf){if(rtf.indexOf("a:")===0){if(rAttrs(r).indexOf(rtf.slice(2))<0)return false}else if(rTags(r).indexOf(rtf.slice(2))<0)return false}
    if(fil==="veloci")return r.t<=25;if(fil==="veg")return!isMP(r);if(fil==="mp")return isMP(r);if(fil==="stagione")return isSeasonal(r);return true})}
function viewRecipes(){
  return'<section class="stack"><div class="row sb"><span class="muted small">'+BASE_N+' ricette di base e '+state.custom.length+' tue'+(RECIPES.length-BASE_N-state.custom.length?', più '+(RECIPES.length-BASE_N-state.custom.length)+' di casa':"")+', tutte per 2 persone.</span><button class="btn p sm" data-act="newrecipe">+ Nuova ricetta</button></div>'+colsHtml()+'<input type="search" id="rq" class="search" placeholder="Cerca un piatto o un ingrediente" value="'+esc(rq)+'" data-inp="rq">'+
    '<div class="chiprow">'+seg("fil",[["tutte","Tutte"],["veloci","Veloci"],["veg","Vegetariane"],["mp","Carne e pesce"],["stagione","Di stagione"]],fil).replace('class="seg"','class="seg chips-seg"')+'</div>'+
    '<div class="chiprow">'+seg("rsf",[["","Tutti gli stati"],["pref","♥ Preferite"],["prova","Da provare"],["idea","Idee"],["arch","Archiviate"]],rsf).replace('class="seg"','class="seg chips-seg"')+'</div>'+
    '<div class="chiprow">'+seg("rtf",[["","Tutte le etichette"]].concat(ATTR.filter(function(a){return a[0]!=="veg"&&a[0]!=="salato"}).map(function(a){return["a:"+a[0],a[1]]}),allRTags().map(function(t){return["t:"+t,"#"+t]})),rtf).replace('class="seg"','class="seg chips-seg"')+'</div>'+
    '<div class="rgrid" id="rl">'+recipeList()+'</div></section>'}
function colsHtml(){
  var h='<div class="cols">'+state.cols.map(function(c){var cv=colCover(c);return'<button type="button" class="colc'+(colSel===c.id?" on":"")+'" data-act="colsel" data-v="'+c.id+'" aria-pressed="'+(colSel===c.id)+'">'+(cv.ph?'<span class="cv ph"><img alt="" src="'+cv.ph+'"></span>':'<span class="cv t-'+(BASEART[cv.base]||BASEART.altro)[0]+'">'+art(cv.base)+'</span>')+'<b>'+esc(c.n)+'</b><span class="muted small">'+c.rids.length+(c.rids.length===1?" ricetta":" ricette")+'</span></button>'}).join("")+
    '<button type="button" class="colc add" data-act="colnew"><span class="cv">+</span><b>Nuova raccolta</b><span class="muted small">es. Per ospiti</span></button></div>';
  var c=colSel&&colById(colSel);
  var big=c?colRecipes(c).filter(function(r){return photoGet("r:"+r.id)}):[];
  if(c)h+='<div class="card stack colhd"><div class="row sb"><h2 style="margin:0">'+esc(c.n)+'</h2><button class="btn sm g" data-act="colsel" data-v="">Tutte le ricette</button></div><p class="small muted" style="margin:0">'+(c.rids.length?"Per togliere o aggiungere una ricetta aprila e tocca la raccolta.":"È vuota: apri una ricetta e tocca “"+esc(c.n)+"” per aggiungerla.")+'</p><div class="row"><button class="btn sm" data-act="colren">Rinomina</button><button class="btn sm g'+(colAsk?" p":"")+'" data-act="coldel">'+(colAsk?"Sì, elimina la raccolta":"Elimina raccolta")+'</button></div></div>';
  if(big.length)h+='<div class="pgrid">'+big.map(function(r){return'<button type="button" data-act="recipe" data-rid="'+r.id+'"><img alt="" src="'+photoGet("r:"+r.id)+'"><b>'+esc(r.name)+'</b></button>'}).join("")+'</div>';
  return h}
function recipeList(){var f=filtered();return f.length?f.map(recipeCard).join(""):'<div class="empty">'+emptyHtml("cerca","Nessuna ricetta trovata",rq?"Nessun piatto con “"+esc(rq)+"”. Prova con un ingrediente, o aggiungila tu.":"Con questi filtri non resta niente: togline uno.",'<button class="btn sm p" data-act="newrecipe">+ Nuova ricetta</button>')+'</div>'}

function allIngs(){var s={};RECIPES.forEach(function(r){r.ings.forEach(function(i){s[i.n.toLowerCase()]=1})});return Object.keys(s).sort()}
function chipState(n){var P=PR();return P.yes.indexOf(n)>-1?"yes":P.no.indexOf(n)>-1?"no":"n"}
function viewTaste(){
  var P=PR(),B=state.budget,h="";
  h+='<section class="card stack"><h2 style="margin:0">Gusti di questa settimana</h2><p class="muted small" style="margin:0">Tocca un ingrediente una volta se lo volete questa settimana, due volte se lo evitate. La settimana prossima si riparte da questi, e potete cambiarli.</p><button class="btn p" data-act="gen">Rigenera il menù con questi gusti</button><div class="chips">'+
    allIngs().map(function(n){var s=chipState(n);return'<button type="button" class="chip" data-act="chip" data-s="'+s+'" data-n="'+esc(n)+'" aria-label="'+esc(n)+(s==="yes"?", adorato":s==="no"?", evitato":"")+'">'+(s==="yes"?"+ ":"")+esc(n)+'</button>'}).join("")+'</div>'+
    '<form data-form="no" class="row"><input type="text" name="n" placeholder="Altro da evitare (es. olive)" style="flex:1;min-width:160px"><button class="btn" type="submit">Aggiungi</button></form>';
  var custom=P.no.filter(function(t){return allIngs().indexOf(t)<0});
  if(custom.length)h+='<div class="chips">'+custom.map(function(t){return'<button type="button" class="chip" data-s="no" data-act="rmno" data-n="'+esc(t)+'">'+esc(t)+' ✕</button>'}).join("")+'</div>';
  h+='<p class="muted small" style="margin:0">Evitati: '+P.no.length+' · Adorati: '+P.yes.length+'</p></section>';
  h+='<section class="card stack"><h2 style="margin:0">Carne e pesce questa settimana</h2>'+seg("meat",[[0,"Mai"],[1,"Uno a settimana"],[2,"Due"],[9,"A sentimento"]],P.meat)+'<p class="hint" style="margin:0">È il massimo di piatti con carne o pesce per ogni menù proposto.</p></section>';
  h+='<section class="card stack"><h2 style="margin:0">Budget e orari</h2><div class="row"><label class="f">Buoni a settimana €<input type="text" class="n" inputmode="decimal" value="'+String(B.buoni).replace(".",",")+'" data-chg="bbuoni"></label><label class="f">Tuoi al mese €<input type="text" class="n" inputmode="decimal" value="'+String(B.own).replace(".",",")+'" data-chg="bown"></label><label class="f">Cena alle<input type="time" value="'+esc(state.dinnerTime)+'" data-chg="dtime" style="width:120px"></label></div><p class="hint" style="margin:0">Tetto settimanale di riferimento: circa '+eur(weeklyCap())+'.</p></section>';
  return h}

function renderTabs(){
  $("#tabs").innerHTML=TABS.map(function(t){return'<button type="button" data-act="tab" data-v="'+t[0]+'"'+(t[0]===tab?' aria-current="page"':"")+'><svg viewBox="0 0 24 24" aria-hidden="true">'+ICONS[t[0]]+'</svg>'+t[1]+'</button>'}).join("")}
function viewTu(){return seg("tusec",[["gusti","Gusti"],["livello","Livello"],["scorciatoie",isAndroidApp()?"Scorciatoie":"Siri"]],tuSec).replace('class="seg"','class="seg wide"')+(tuSec==="gusti"?viewTaste():tuSec==="scorciatoie"?viewShortcuts():viewLevel())}
function hchips(){var s=stats(),B=state.budget,left=Math.max(0,B.own-monthOwn());
  return'<button type="button" class="pill tk" data-act="tab" data-v="livello">Lv '+s.lvl+'</button><button type="button" class="pill mint" data-act="tab" data-v="livello">serie '+s.cur+'</button><button type="button" class="pill own" data-act="tab" data-v="spesa">'+Math.round(left)+' €</button>'}
function renderMain(){
  var now=new Date();
  $("#dateline").textContent=DAYS[now.getDay()]+" "+now.getDate()+" "+MONTHS[now.getMonth()];
  $("#ttl").textContent=({oggi:"Oggi",settimana:"La settimana",spesa:"La spesa",ricette:"Ricette",tu:"Tu"})[tab];
  $("#hchips").innerHTML=hchips();
  $("#main").innerHTML=({oggi:viewToday,settimana:viewWeek,spesa:viewShop,ricette:viewRecipes,tu:viewTu})[tab]();
  renderTabs();setSync(sync)}
function renderAll(){renderMain();if(ov&&!cm&&ov.type!=="edit"&&ov.type!=="rate")renderOv()}

/* ---------- Ricette tue ---------- */
var AK=[["C",/guancial|speck|bresaol|mortadell|salame|pollo|manzo|maiale|pancett|prosciutt|salsicc|salmone|merluzz|tonno|pesce|gamber|vitello|tacchin|acciug/i],["L",/uov|latte|formagg|parmig|pecorin|mozzarell|ricott|yogurt|burro|panna|gorgonzol|stracchin|feta|tofu|mascarpone/i],["B",/^pane|pagnott|piadin|focaccia|bruschett/i],["V",/verd|insalat|pomod|zucch|carot|cipoll|patat|spinac|broccol|funghi|finocch|mela|mele|limon|pera|pere|peper|basil|prezzem|rucol|sedan|cavol|zucca|verza|melanzan|fagiolin|porri|aglio|banan|aranc|clementin|cachi/i]];
function aisleOf(n){if(/cocco|passata|pelati|polpa|concentrato|in scatola|barattolo/i.test(n))return"D";for(var i=0;i<AK.length;i++)if(AK[i][1].test(n))return AK[i][0];return"D"}
function parseIngs(txt){
  var re=/^\s*(\d+(?:[.,]\d+)?)\s*(?:(kg|g|ml|l|pz|bar\.?|barattol[oi]|cucchiai|cucchiaio|cucch\.?|mazzett[oi]|spicchi|spicchio)(?=\s))?\s*(.+?)\s*$/i;
  return txt.split(/\n/).map(function(l){return l.trim()}).filter(Boolean).slice(0,40).map(function(l){
    var q=0,u="",n=l,m=re.exec(l);
    if(m){q=num(m[1]);var x=(m[2]||"pz").toLowerCase();n=m[3];
      if(x==="kg"){q*=1000;u="g"}else if(x==="l"){q*=1000;u="ml"}else if(/^bar/.test(x))u="bar.";else if(/^cucch/.test(x))u="cucch.";else if(/^mazz/.test(x))u="mazzetto";else if(/^spicc/.test(x))u="spicchi";else u=x}
    var a=aisleOf(n);return{n:n.toLowerCase(),q:q,u:u,a:a,p:0,f:a==="V"||a==="C"}})}
function parseSteps(txt){return txt.split(/\n/).map(function(l){return l.trim()}).filter(Boolean).slice(0,30).map(function(l){var m=/^(.*?)\s*\|\s*(\d{1,3})\s*$/.exec(l);return m&&m[1]?{x:m[1],m:Number(m[2])}:{x:l.replace(/\s*\|\s*$/,"")}})}
var SAMPLE=null,SAMPLE_IMG="";
function impBox(){var nat=nativeOcr();
  return'<div class="card stack impc" id="impc" data-tab="link"><h3 style="margin:0">Importa una ricetta</h3>'+
    seg("imptab",[["link","Da un sito"],["foto","Foto o video"],["testo","Da un testo"]],"link").replace('class="seg"','class="seg wide"')+
    '<div class="imp-p stack" data-p="link"><p class="hint" style="margin:0">Incolla il link di una ricetta (GialloZafferano, un blog, il Cucchiaio...) o di un video di YouTube: leggo nome, ingredienti e passi.</p><div class="row"><input type="url" id="implink" inputmode="url" autocapitalize="off" placeholder="https://..." style="flex:1;min-width:0"><button type="button" class="btn p" data-act="implink">Leggi</button></div></div>'+
    '<div class="imp-p stack" data-p="foto"><p class="hint" style="margin:0">'+(nat?"Un libro, uno screenshot o il quaderno scritto a mano: legge l\'iPhone, gratis e in un attimo.":"Un libro, una rivista, uno screenshot: leggo il testo stampato, sul telefono e gratis.")+' Se la ricetta sta su più pagine, scegli tutte le foto insieme.</p><label class="btn p" style="cursor:pointer">Scegli o scatta le foto<input type="file" id="impocr" accept="image/*" multiple style="display:none"></label><label class="btn" style="cursor:pointer">Scegli un video salvato<input type="file" id="impvid" accept="video/*" style="display:none"></label><p class="hint" style="margin:0">Dal video leggo le scritte che compaiono sullo schermo, non la voce. Il video resta sul telefono.</p>'+(nat?"":'<button type="button" class="btn" data-act="scanhint">Scritta a mano? Scansiona con l\'iPhone</button>')+'</div>'+
    '<div class="imp-p stack" data-p="testo"><p class="hint" style="margin:0">Da un messaggio o da un sito: copia il testo e incollalo qui. Dall’app di Instagram la didascalia non si copia: fai uno screenshot e aprilo in “Foto o video”. Riconosco da solo ingredienti e passi.</p><textarea id="imp" rows="5" placeholder="Incolla qui il testo della ricetta"></textarea><div class="row"><button type="button" class="btn p" data-act="importfree">Compila</button></div>'+(SAMPLE?'<details><summary class="small muted" style="cursor:pointer;min-height:36px">Testo disordinato o solo uno screenshot?</summary><div class="stack" style="margin-top:8px"><p class="hint" style="margin:0">Claude legge meglio i testi confusi e le immagini, ma usa il tuo utilizzo di Claude.</p>'+(SAMPLE_IMG?'<label class="f">Screenshot (facoltativo)<input type="file" id="impf" accept="'+esc(SAMPLE_IMG)+'"></label>':"")+'<div class="row"><button type="button" class="btn" data-act="import">Compila con Claude</button></div></div></details>':"")+'</div>'+
    '<p id="impst" class="impst" role="status"></p><div id="impok" class="impok"></div></div>'}
var impExtra="";
function impTab(t){var c=$("#impc");if(!c)return;c.classList.remove("done");c.dataset.tab=t;c.querySelectorAll('[data-act="imptab"]').forEach(function(b){b.setAttribute("aria-pressed",String(b.dataset.v===t))})}
function impDone(title,notes){var c=$("#impc"),ok=$("#impok"),st=$("#impst");if(!c||!ok)return;if(st)st.textContent="";
  var nn=(impExtra?[impExtra]:[]).concat(notes||[]).filter(Boolean);impExtra="";
  ok.innerHTML='<span class="okic" aria-hidden="true">✓</span><div class="stack" style="gap:4px;flex:1;min-width:0"><b>'+esc(title)+'</b><span class="small muted">Qui sotto trovi tutto già compilato: controlla e salva.</span>'+(nn.length?'<ul class="impn">'+nn.map(function(x){return"<li>"+esc(x)+"</li>"}).join("")+'</ul>':"")+'</div><button type="button" class="btn sm g" data-act="impagain">Un\'altra</button>';
  c.classList.add("done");
  var F=$('form[data-form="recipe"]');if(F){["i","s"].forEach(function(k){var el=F.elements[k];if(el)el.rows=Math.min(14,Math.max(4,String(el.value).split("\n").length+1))});var n=F.elements.n;if(n)setTimeout(function(){try{n.scrollIntoView({block:"center",behavior:"smooth"})}catch(z){}},30)}}
if(window.MutationObserver)setTimeout(function(){var o=document.getElementById("ov");if(!o)return;new MutationObserver(function(){var st=document.getElementById("impst");if(!st)return;var t=st.textContent,k=!t?"":/^(Leggo|Preparo|Cerco|Apro)/.test(t)?"load":/^(Fatto|Ricetta letta)/.test(t)?"ok":"info";if(st.dataset.k!==k)st.dataset.k=k}).observe(o,{subtree:true,childList:true,characterData:true})},0);
/*PARSER-START*/
var UNITS={kg:"kg",g:"g",gr:"g",grammi:"g",grammo:"g",ml:"ml",cl:"cl",l:"l",lt:"l",litro:"l",litri:"l",cucchiaio:"cucch.",cucchiai:"cucch.",cucchiaino:"cucch.",cucchiaini:"cucch.",spicchio:"spicchi",spicchi:"spicchi",mazzetto:"mazzetto",mazzetti:"mazzetto",barattolo:"bar.",barattoli:"bar.",lattina:"bar.",lattine:"bar."};
var convUsed=false,halfUsed=false;
var COUNTW=/^(foglie|foglia|rametti|rametto|ciuffi|ciuffo|fette|fetta|filetti|filetto|bicchiere|bicchieri|bustina|bustine|pizzico|tazze|tazza|costa|coste|rotolo|rotoli|noce|noci di)\b/i;
Object.assign(UNITS,{gram:"g",grams:"g",kilogram:"kg",kilograms:"kg",liter:"l",litre:"l",liters:"l",litres:"l",clove:"spicchi",cloves:"spicchi",can:"bar.",cans:"bar.",tin:"bar.",tins:"bar.",jar:"bar.",jars:"bar.",bunch:"mazzetto",bunches:"mazzetto"});
var CONV={tbsp:["cucch.",1],tbs:["cucch.",1],tablespoon:["cucch.",1],tablespoons:["cucch.",1],tsp:["cucch.",1/3],teaspoon:["cucch.",1/3],teaspoons:["cucch.",1/3],cup:["ml",240],cups:["ml",240],oz:["g",28],ounce:["g",28],ounces:["g",28],lb:["g",454],lbs:["g",454],pound:["g",454],pounds:["g",454]};
var TR=[[/\bcoconut milk\b/g,"latte di cocco"],[/\bchicken breasts?\b/g,"petto di pollo"],[/\bchicken\b/g,"pollo"],[/\bbell peppers?\b/g,"peperone"],[/\bchick ?peas?\b/g,"ceci"],[/\blentils?\b/g,"lenticchie"],[/\bbeans\b/g,"fagioli"],[/\beggs?\b/g,"uova"],[/\bonions?\b/g,"cipolla"],[/\btomato(?:es)?\b/g,"pomodori"],[/\bpotato(?:es)?\b/g,"patate"],[/\bcarrots?\b/g,"carote"],[/\bzucchini\b|\bcourgettes?\b/g,"zucchine"],[/\begg ?plants?\b|\baubergines?\b/g,"melanzane"],[/\bmushrooms?\b/g,"funghi"],[/\bspinach\b/g,"spinaci"],[/\bcauliflower\b/g,"cavolfiore"],[/\bpumpkin\b|\bsquash\b/g,"zucca"],[/\blemons?\b/g,"limone"],[/\bbasil\b/g,"basilico"],[/\bparsley\b/g,"prezzemolo"],[/\bflour\b/g,"farina"],[/\bbutter\b/g,"burro"],[/\bmilk\b/g,"latte"],[/\bparmesan\b/g,"parmigiano"],[/\bcheese\b/g,"formaggio"],[/\bcream\b/g,"panna"],[/\brice\b/g,"riso"],[/\bbread\b/g,"pane"],[/\btuna\b/g,"tonno"],[/\bsalmon\b/g,"salmone"],[/\bcod\b/g,"merluzzo"],[/\bshrimps?\b|\bprawns\b/g,"gamberi"],[/\bbacon\b/g,"pancetta"],[/\bsausages?\b/g,"salsiccia"],[/\bham\b/g,"prosciutto"],[/\bbeef\b/g,"manzo"],[/\bpork\b/g,"maiale"],[/\bhoney\b/g,"miele"],[/\bsoy sauce\b/g,"salsa di soia"],[/\bcoconut milk\b/g,"latte di cocco"],[/\b(?:vegetable )?(?:stock|broth)\b/g,"brodo vegetale"],[/\bapples?\b/g,"mela"],[/\bfennel\b/g,"finocchio"],[/\bpeas\b/g,"piselli"],[/\bwalnuts\b/g,"noci"]];
function trName(n){var x=n.toLowerCase();TR.forEach(function(r){x=x.replace(r[0],r[1])});return x.replace(/\s+/g," ").trim()}
var IH=/^(ingredienti|cosa (?:ti |vi )?serve|dosi|dose|ingredients|occorrente|ti servono|you will need|what you need)\b/i,PH=/^(preparazione|procedimento|istruzioni|come si prepara|come preparare|come si fa|metodo|method|esecuzione|realizzazione|come fare|esecuzi\S*|steps?|preparation|directions|instructions|how to make|procedure)\b/i;
var PANTRY=/^(olio|sale|pepe|acqua|aglio|spezie|zucchero|(?:extra[- ]virgin )?olive oil|oil|salt|(?:black |white |ground )?pepper|water|garlic|spices?|sugar)\b/i;
function cleanLine(l){return l.replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu,"").replace(/^[\s\-–—•*·▪→>‘’“”"+=:;!|]+/,"").replace(/^\d+\s*[.)]\s+/,"").replace(/[#@][\w.]+/g,"").replace(/\s+/g," ").trim()}
function normQty(s){return s.replace(/½/g,"0,5").replace(/¼/g,"0,25").replace(/¾/g,"0,75").replace(/(\d+)\s*\/\s*(\d+)/g,function(m,a,b){return String(Math.round(a/b*100)/100).replace(".",",")})}
function fmtN(n){return String(Math.round(n*100)/100).replace(".",",")}
function ingFromLine(l,scale){
  l=normQty(l.replace(/(\d+)\s+(\d+)\s*\/\s*(\d+)/g,function(m,a,b,c){return String(Number(a)+b/c)})).replace(/\(.*?\)/g,"").replace(/\s+/g," ").trim().replace(/[;,:.]+$/,"");
  if(!l||/:$/.test(l)||l.length>80)return null;
  /* Errori tipici della lettura da foto: "20 9g" era "20 g", "14 bicchiere" (al singolare) era "½ bicchiere". */
  l=l.replace(/(\d{2,})\s+(?:9g\b|(?:9|q)(?=\s+di\b|\s*$))/,"$1 g");
  if(/^(?:1A|Y|V2|%|[2-9]|[1-9]\d)\s+(?:bicchiere|cucchiaio|cucchiaino|tazza|bustina|spicchio|litro)\b/.test(l)){l=l.replace(/^\S+/,"0,5");halfUsed=true}
  l=l.replace(/^(un|uno|una|due|tre|a|an)\s+(pizzico|filo|goccio|po|pinch|dash|splash|drizzle)\s+(?:di|of)\s+/i,"").replace(/^(mezz[oa]|1\/2)\s+/i,"0,5 ").replace(/^(\d+(?:[.,]\d+)?)\s*[-–]\s*\d+(?:[.,]\d+)?\b/,"$1").replace(/\b(dop|igp|bio)\b/ig,"").replace(/\s+(raso|rasi|colmo|colmi|abbondante)$/i,"");
  var q=0,u="",n=l,m=/^(\d+(?:[.,]\d+)?)\s*([a-zà-ù.]+)?\s+(?:di\s+|of\s+|d')?(.+)$/i.exec(l);
  if(m){q=parseFloat(m[1].replace(",","."));var uu=(m[2]||"").toLowerCase().replace(/\.$/,"");
    if(uu&&CONV[uu]){u=CONV[uu][0];q=q*CONV[uu][1];n=m[3];convUsed=true}else if(uu&&UNITS[uu]){u=UNITS[uu];n=m[3]}else{n=(m[2]?m[2]+" ":"")+m[3]}}
  else{
    var m2=/^(.+?)\s*[:\-–,]?\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|grammi|ml|cl|l|lt|litri?|cucchia[io]n?[oi]|spicchi?o?|mazzett[oi])?(?:\s+(.+))?$/i.exec(l);
    /* Dopo la misura può esserci una coda: "noci 100 g tritate", "600 ml circa", "basilico 3 foglie". Se la coda ha altri numeri non è questo il formato. */
    if(m2&&m2[4]&&/\d/.test(m2[4]))m2=/^(.+?)\s*[:\-–,]?\s*(\d+(?:[.,]\d+)?)\s*(kg|g|gr|grammi|ml|cl|l|lt|litri?|cucchia[io]n?[oi]|spicchi?o?|mazzett[oi])?$/i.exec(l);
    if(m2&&!/^\d/.test(l)){n=m2[1];q=parseFloat(m2[2].replace(",","."));var u2=(m2[3]||"").toLowerCase();u=u2?UNITS[u2]:"";
      var tail=(m2[4]||"").trim().replace(/^(circa|ca\.?|c\.ca|più o meno|abbondanti?)\b\s*/i,"").trim();
      if(tail){if(COUNTW.test(tail)&&!u){n=tail.split(/\s+/)[0]+" di "+n+(/\s/.test(tail)?" "+tail.replace(/^\S+\s*/,""):"")}else n=n+" "+tail}}
    else if(/^\d+(?:[.,]\d+)?\s*(?:g|gr|ml|cl)?$/.test(l))return null}
  n=n.replace(/^il\s+(?=succo|scorza)/i,"").replace(/^circa\s+(di\s+)?/i,"").replace(/,(?!\d).*$/,"").replace(/\s*\+.*$/,"").replace(/\b(large|medium|small|fresh|chopped|diced|sliced|minced|grated|peeled|ripe|boneless|skinless|finely|roughly|heavy)\b/ig,"").replace(/\s*\bto taste\b/ig,"").replace(/\s+/g," ").replace(/\s*\bq\.?\s?b\b\.?/ig,"").replace(/^[\s.:,;\-]+|[\s:,;\-]+$/g,"").trim();
  n=n.replace(/\s+[b-df-jl-z]$/i,"");
  if(!n)return null;
  if(PANTRY.test(n)&&!(q&&/^(g|ml|l|cl)$/.test(u)))return null;
  if(u==="cl"){q*=10;u="ml"}
  if(!u&&q>=50&&!COUNTW.test(n))u="g";
  if(q&&scale&&scale!==1){q=q*scale;if(!u)q=q>=.75?Math.max(1,Math.round(q)):.5}
  if(!q)return trName(n);
  if((u==="kg"||u==="l")&&q<1){q=q*1000;u=u==="kg"?"g":"ml"}
  if((u==="g"||u==="ml")&&q<10&&q>1&&scale&&scale!==1)q=Math.round(q*2)/2;
  if((u==="g"||u==="ml")&&q>=10)q=q>=20&&scale&&scale!==1?Math.round(q/5)*5:Math.round(q);
  return fmtN(q)+(u?" "+u:"")+" "+trName(n)}
/* Lo stesso ingrediente in più sezioni ("per il ripieno", "per il sugo"): una riga sola, con le quantità sommate. */
function mergeIngs(a){var by={},out=[];
  a.forEach(function(l){var m=/^(\d+(?:,\d+)?)(?: (g|ml|kg|l|cucch\.|spicchi|bar\.|mazzetto))? (.+)$/.exec(l),k=(m?m[3]:l).toLowerCase(),u=m&&m[2]||"",e=by[k];
    if(!e){e={k:k,u:u,q:m?parseFloat(m[1].replace(",",".")):0,raw:l};by[k]=e;out.push(e);return}
    if(m&&e.q&&e.u===u)e.q+=parseFloat(m[1].replace(",","."));else if(m&&!e.q){e.q=parseFloat(m[1].replace(",","."));e.u=u}});
  return out.map(function(e){if(!e.q)return e.raw;var q=(e.u==="g"||e.u==="ml")&&e.q>=20?Math.round(e.q/5)*5:Math.round(e.q*100)/100;return fmtN(q)+(e.u?" "+e.u:"")+" "+e.k})}
/* Titoli da blog: "Carbonara: ricetta originale cremosissima" → "Carbonara". */
function cleanTitle(t){t=String(t||"").replace(/\s+https?:\/\/\S*/g,"").replace(/\s*[|–—-]\s*(giallozafferano|cucchiaio|blog|ricette?|fatto in casa da benedetta|misya|cookist|tavolartegusto|salepepe)\b.*$/i,"").replace(/\s+[|–—-]\s+[^|–—-]{2,40}\.(it|com|net|org|eu)$/i,"").trim();
  var m=/^(.{3,60}?)\s*[:|–—-]\s+(.*)$/.exec(t);if(m&&/ricett|originale|facile|veloce|perfett|passo|cremos|segret|trucch|infallibil|della nonna romana|tradizional/i.test(m[2]))t=m[1];
  t=t.replace(/^(la |una )?ricetta (perfetta |originale )?(del|della|dello|dei|degli|delle|di|per)\s+/i,"").replace(/^(il|la|lo|i|gli|le)\s+(?=[a-zà-ù])/i,"").replace(/^l'(?=[a-zà-ù])/i,"");
  var adj=/(?:\s*,|\s+e|\s+ed)?\s+(ricetta\s+)?(originale|facile|veloce|perfett[ao]|passo passo|cremosissim[ao]|soffice|sofficissim[ao]|golos[ao]|semplice|light|infallibile|della tradizione|fatt[ao] in casa)$/i,k=0;
  while(adj.test(t)&&k++<5){var t2=t.replace(adj,"").trim();if(t2.length<3)break;t=t2}
  return t?t.charAt(0).toUpperCase()+t.slice(1):t}
var CHAT=/provate?la e fatemi|fatemi sapere|nei commenti|spero (di|vi|che)|seguit[ei]mi|iscriviti|link in bio|alla prossima|a casa mia|vi aspetto|lasciate? un|condividete|metti(te)? (un )?like|se vi (è piaciuta|piace)|la vera [^.]* proprio come/i;
/* Fine ricetta: "La pasta è pronta per scaldare il cuore..." non è un passo. */
var DONE=/^(e |ed )?(la|il|lo|i|gli|le|ecco|ed ecco|ora|adesso)\b[^.!?]*\s(è|sono) pront[oaie]\b/i;
/* Siti come GialloZafferano e Cookist mettono nel testo il numero della foto del passaggio ("lungo 4 e privatelo", "(5)"): 1, 2, 3... in fila per tutta la ricetta. */
var PHOTOUNIT=/^(min|minut|second|ore\b|ora\b|gradi|°|g\b|gr\b|kg|ml|cl|l\b|cm|mm|cucchia|mestol|volt|per (?:volta|persona|porzion|ogni)|spicchi|fett|pezz|rametti|foglie|uova|uovo|tuorl|persone|porzion|giorni)/i;
function stripPhotoRefs(a){var par=[];a=a.map(function(x){return String(x||"").replace(/\s*\((\d{1,2})\)/g,function(m,n){par.push(Number(n));return" "})});
  var gap=0;par.sort(function(x,y){return x-y}).forEach(function(n,i){if(i&&n-par[i-1]>1)gap=Math.max(gap,n-par[i-1]-1)});
  var next=1,hi=0;
  a=a.map(function(x){return x.replace(/(\s)(\d{1,2})(?=\s*(?:[.,;:!?)]|\s|$))/g,function(m,sp,n,off,all){var rest=all.slice(off+m.length).trim();
    if(Number(n)===next&&!PHOTOUNIT.test(rest)&&!/^[\/\-–]\s*\d/.test(rest)&&!/(?:^|\s)(?:da|tra|fra|di|circa|ogni|per|a|vel\.?|velocità|ca\.?|dopo|entro|ancora|altri|altre|altro|un|uno|una|x|e|o|-|–)$/i.test(all.slice(0,off))){next++;hi=Number(n);return" "}return m})});
  return{gap:gap,steps:a.map(function(x){return x.replace(/\s{2,}/g," ").replace(/\s+([.,;:!?])/g,"$1").trim()}),refs:hi}}
function cleanSteps(a){
  a=a.reduce(function(o,x){x=String(x||"");if(/\D[.!]\s*\d{1,2}\.\s*\S/.test(x)&&/^\s*1\.\s/.test(x))return o.concat(x.split(/\s*(?:^|(?<=[.!]))\s*\d{1,2}\.\s+/));return o.concat([x])},[]);
  a=a.map(function(x){return String(x||"").replace(/(\S)(\s+\d{1,2})+\s+(?=[.,;:])/g,"$1").replace(/(\s\d{1,2}){1,3}(?=\s+e\s+(poi|quindi|infine)\b)/g,"").replace(/\s+([.,;:])/g,"$1").replace(/^\s*\d{1,2}\.\s+/,"")}).map(function(x){return x.replace(/([.!?])\s+/g,"$1\n").split("\n").filter(function(z){return!CHAT.test(z)}).join(" ").trim()}).filter(function(x){return x.length>3});
  if(a.length&&/^(ecco come|ecco|come fare|come preparare|per preparare)[^:.?]{0,80}:\s*\S/i.test(a[0])){a[0]=a[0].replace(/^[^:]*:\s*/,"");a[0]=a[0].charAt(0).toUpperCase()+a[0].slice(1)}
  if(a.length>2&&(/\?/.test(a[0])||/^(come (fare|preparare|si prepara)|questa ricetta|la ricetta|ecco )/i.test(a[0])))a.shift();
  var end=-1;a.forEach(function(x,i){if(end<0&&/(^|\s)(è|e'|sarà) pront[oa]\b|\bsono pront[ie]\b/i.test(x))end=i});
  if(end<0)a.forEach(function(x,i){if(end<0&&i>=a.length/2&&/\b(servite|servitel[aoie]|impiattate|portate in tavola)\b/i.test(x))end=i});
  if(end>-1&&end<a.length-1)a=a.slice(0,end+1);
  a=a.map(function(x){return x.replace(/([.!?])\s+/g,"$1\n").split("\n").filter(function(z){return!DONE.test(z.trim())}).join(" ").trim()});
  return a.filter(function(x){return x.length>3}).slice(0,25)}
function guessTipo(nm,ings){var all=(nm+" "+ings.join(" ")).toLowerCase().replace(/pasta (sfoglia|brisée|brisee|frolla|fresca all.uovo|di mandorle|per pizza)|pasta d.acciughe|sfoglie? (di|per) pasta/g,"");
  if(/risott|\briso\b|\brice\b|carnaroli|arborio/.test(nm.toLowerCase()))return"riso";
  if(/\b(?:pasta|cannellon|tortell|vermicell|bavett|ditalin|pipe rigate|farfall|fregola|strozzapret|scialatiell|casarecc|cavatell|calamarata|tortiglion|sedanini|conchigli|spaghett|penne|rigaton|noodle|tagliatell|fusill|orecchiett|lasagn|maccheron|bucatin|linguin|paccheri|mezze maniche|carbonara|amatrician|gricia|cacio e pepe|gnocch|ravioli|tortellin|trofie|pappardell|fettuccin)/.test(all))return"pasta";
  if(/zuppa|minestr|vellutata|crema di|passato|soup|stew|brodo/.test(nm.toLowerCase()))return"zuppa";
  if(/frittat|omelet|uova strapazzate|\beggs?\b|uova al/.test(nm.toLowerCase()))return"uova";
  if(/\briso\b|carnaroli|arborio/.test(all))return"riso";return"altro"}
/* Dal servizio che legge i siti arrivano già nome, ingredienti e passi: si usano così, senza indovinare. */
function fromStructured(d){convUsed=false;var notes=[],y=/(\d+)/.exec(d.yield||""),N=y?Number(y[1]):0,scale=1;
  if(N>0&&N!==2&&N<=12){scale=2/N;notes.push("Ho adattato le quantità da "+N+" a 2 persone.")}
  var ings=mergeIngs((d.ingredients||[]).map(function(l){return ingFromLine(cleanLine(String(l)),scale)}).filter(Boolean)).slice(0,40);
  var sp=stripPhotoRefs(d.steps||[]),rawSt=sp.steps.reduce(function(o,x){if(o.length&&/^[a-zà-ù]/.test(x)&&!/[.!?]["”]?$/.test(o[o.length-1]))o[o.length-1]+=" "+x;else o.push(x);return o},[]);
  var st=cleanSteps(rawSt),tsum=0;
  if(sp.gap)notes.push("Il sito dà solo una parte dei passi (mancano le foto "+sp.gap+" di mezzo): controlla che non manchi qualcosa.");
  var stepsOut=st.map(function(x){var m=/(\d+)\s*(?:[-–]\s*\d+\s*)?(minuti|minuto|minutes?|mins?\b|')/i.exec(x),mm=m?Number(m[1]):0;if(mm>0&&mm<=180){tsum+=mm;return x+" | "+mm}return x});
  var nm=cleanTitle(d.name||""),lc=(nm+" "+ings.join(" ")).toLowerCase().replace(/brodo di carne|dado di carne/g,"brodo"),minuti=d.minutes>0?Math.max(5,Math.min(180,d.minutes)):Math.max(5,Math.min(180,tsum>0?tsum+10:30));
  if(!(d.minutes>0))notes.push("Il tempo totale è una stima.");if(convUsed)notes.push("Ho convertito le misure inglesi: controllale.");
  return{notes:notes,d:{nome:nm,minuti:minuti,tipo:guessTipo(nm,ings),costo:null,
    pesce:/pesce|salmon|merluzz|tonno|gamber|baccal|orata|branzin|calamar|cozze|vongol|acciug/.test(lc),
    carne:/\bcarne\b|pollo|manzo|maiale|pancett|guancial|salsicc|prosciutt|vitello|tacchino|macinato|speck|bresaol|mortadell/.test(lc),
    legumi:/legumi|ceci|lenticchi|fagioli|piselli|fave|borlott/.test(lc),uova:/\buova\b|\buovo\b|tuorl|album/.test(lc),
    ingredienti:ings.join("\n"),passi:stepsOut.join("\n")}}}
/* Dopo i passi, sui siti arrivano tempo, vino, pulsanti Condividi, firma e commenti. */
var STOPSEC=/^(tempo (totale|di preparazione|di cottura)|vino abbinato|abbinamento|condividi|share\b|#|tag:|questo articolo|nessun commento|\d+ commenti|lascia un commento|commenti\b|il consiglio|leggi anche|potrebbe interessarti|ti potrebbe|articoli correlati|ricette correlate|iscriviti|newsletter|seguici|continua a leggere|ultimi articoli|qualche consiglio|potrebbero interessarti|conservazione\b|consigli\b|curiosit|note\b|varianti?\b|altre ricette|domande e risposte|scopri (altre|di più|anche)|resta aggiornato|ogni giorno nuove|se ti è piaciuta|il libro di|giornalista|ricette? simil)/i;
/* Righe sopra la ricetta che non sono il nome: categoria del libro, "Indietro", difficoltà e tempi, ora del telefono. */
var NOTITLE=/^(?:[<‹←].*|(?:indietro|menu|menù|cerca|home)|(?:antipasti|primi|secondi|contorni|dolci|dessert|piatti unici|zuppe)(?: piatti)?(?: di \S+)?|(?:difficolt|dosi per|porzioni|tempo\b|cottura\b|per \d+ (?:persone|porzioni)).*|\d{1,2}[:.]\d{2}\b.*|(?:la )?ricetta del giorno|.*\b(?:WIND|TIM|Vodafone|Iliad|LTE|[345]G)\b.*)$/i;
var NSTEP=/^\d{1,2}\s*[.)]?\s+[A-ZÀ-Ý][a-zà-ù']*(ate|ete|ite|are|ere|ire)\b/;
var VERB=/^[a-zà-ù']{2,}(are|ere|ire|ate|ete|ite)\b/i;
var ING_Q=/(?:\b\d+(?:[.,]\d+)?\s*(?:kg|g|gr|ml|cl|l|lt)\b|\bq\.?\s?b\.?(?:\s|$)|^\d+(?:[.,]\d+)?\s+(?!min|ore\b|ora\b|voti|persone|porzion|step|foto|giorni|commenti)[a-zà-ù]{3,})/i;
var ENDI=/^(inviami|inviati|invia la|copia lista|salva nella lista|vai alla lista|aggiungi alla lista|aggiungi alla spesa|lista della spesa|gli utensili|accessori utili|utensili\b|attrezzatura|preparazione\s*:?\s*\d+\s*min|pubblicit|ascolta|video consigliato|tempi e dosi|tempo (preparazione|cottura|riposo|totale)\b|dosi:|difficolt|stampa)/i;
var QONLY=/^(?:(?:\d+(?:[.,]\d+)?(?:\s*[-–]\s*\d+)?|\d+\s*\/\s*\d+|[½¼¾])\s*(?:kg|g|gr|grammi|ml|cl|l|lt|litri?|cucchiai[oi]?|cucchiaini?|spicchi[o]?|mazzett[oi]|bustin[ae]|pizzico|foglie|rametti|fett[ae]|bicchier[ei]|tazz[ae]|noce)?|q\.?\s?b\.?(?:\s+.*)?)\s*$/i;
var ING_HDR=/^(per (?:la|il|lo|i|le|gli|l')\s?\S*|per (?:farcire|condire|guarnire|decorare|servire|completare|ungere)|inoltre|guarnizione|ingredienti (?:per|:)|per )\s*:?\s*$|^per (?:la|il|lo|i|le|gli|l'|farcire|condire|guarnire|decorare)\s?[^\d]{0,30}:?$/i;
var NUTR=/^(calorie per porzione|energia|kcal|carboidrati|proteine|grassi|saturi|fibre|sodio|zuccheri|di cui zuccheri|g|mg|dati forniti da|attenzione\. i valori.*)$/i;
/* Tabella nutrizionale finita in mezzo ai passi. */
var NUTL=/^(k?cal|kj|k[ce]alorie|calorie|proteine|carboidrati|lipidi|glucidi|grassi|colesterolo|fibr[ae]|valor[ei] nutritiv\S*)\b[^.]{0,25}$/i;
var ING_QUAL=/^(o\s|oppure|ed\s|già|tritat|grattugiat|sminuzzat|lessat|sgocciolat|a pezzi|a cubetti|a fette|per\s|circa|facoltativ|opzional|sbucciat|tagliat)/i;
/* Sui siti il nome e la quantità stanno su righe diverse ("500 g" / "macinato misto", oppure "SPAGHETTI" / "200 g"): si rimettono insieme. */
function pairIngs(a){var out=[],pq=null,pn=null;
  a.forEach(function(L){
    if(QONLY.test(L)){if(pn!==null){out.push(pn+" "+L);pn=null}else{if(pq!==null)out.push(pq);pq=L}return}
    if(/\d/.test(L)||/\bq\.?\s?b\.?$/i.test(L)||L.length>50){if(pn!==null){out.push(pn);pn=null}if(pq!==null){out.push(pq);pq=null}out.push(L);return}
    if(ING_QUAL.test(L)){if(pn!==null)pn+=" "+L;else if(out.length)out[out.length-1]+=" "+L;return}
    if(pq!==null){out.push(pq+" "+L);pq=null;return}
    if(pn!==null)out.push(pn);pn=L});
  if(pn!==null)out.push(pn);if(pq!==null)out.push(pq);return out}
/* Più pagine della stessa ricetta in un testo solo. La galleria può dare le foto in disordine: la pagina con gli ingredienti va prima di quella
   con soli passi, e le pagine di passi numerati seguono i numeri. Se due schermate si sovrappongono, le righe ripetute si tengono una volta. */
function joinPages(pages){
  var pg=pages.map(function(t){var L=String(t||"").split(/\r?\n/).map(function(l){return l.trim()}).filter(Boolean);
    while(L.length&&/^\d{1,3}$/.test(L[L.length-1]))L.pop();while(L.length&&/^\d{1,3}$/.test(L[0]))L.shift();
    var ing=L.some(function(l){return IH.test(cleanLine(l))}),nums=L.map(function(l){var m=/^(\d{1,2})\s*[.)]\s+\D/.exec(l);return m?Number(m[1]):0}).filter(Boolean);
    return{L:L,ing:ing,first:nums[0]||0,steps:!ing&&(nums.length>0||L.some(function(l){return PH.test(cleanLine(l))})||/^[a-zà-ù]/.test(L[0]||""))}}).filter(function(x){return x.L.length});
  var fi=-1;pg.forEach(function(x,i){if(fi<0&&x.ing)fi=i});
  if(fi>0){var late=pg.slice(0,fi).filter(function(x){return x.steps});pg=pg.slice(0,fi).filter(function(x){return!x.steps}).concat([pg[fi]],late,pg.slice(fi+1))}
  var st=pg.filter(function(x){return!x.ing&&x.first});
  if(st.length>1&&st.length===pg.filter(function(x){return!x.ing}).length){var so=st.slice().sort(function(a,b){return a.first-b.first}),q=0;pg=pg.map(function(x){return x.ing?x:so[q++]})}
  var key=function(l){return l.toLowerCase().replace(/[^a-zà-ù0-9]/g,"")};
  return pg.reduce(function(out,x){if(!out.length)return x.L.slice();
    var A=out.map(key),B=x.L.map(key),bk=0,ba=0,bb=0;
    for(var a=0;a<=3;a++)for(var b=0;b<=5;b++)for(var k=Math.min(60,A.length-a,B.length-b);k>=2;k--){if(k<=bk)break;
      var same=0,len=0;for(var i=0;i<k;i++)if(A[A.length-a-k+i]===B[b+i]&&B[b+i]){same++;len+=B[b+i].length}
      if(same>=k*.8&&same>=2&&len>=25){bk=k;ba=a;bb=b;break}}
    return bk?out.slice(0,out.length-ba).concat(x.L.slice(bb+bk)):out.concat(x.L)},[]).join("\n")}
/* Didascalie di Instagram e TikTok: via hashtag, faccine e inviti ("salva la ricetta", "il procedimento è sul blog"), che finivano tra ingredienti e passi. */
var EMO=/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}]/gu,
  INVITO=/^(prova(la|lo|le|li|tela|telo|tele|teli)\b|salva\b|segui(mi|ci|teci)\b|condividi(la|lo)?\b|tagga\b|manda(la|lo)\b|comment[ai]\b|lascia(mi|ci)? un|scriv(i|imi|ici)\b.*(commenti|direct|dm\b)|vuoi la ricetta|perfett[oiae] (per|da)\b)|(procedimento|ricetta|preparazione)\b.*\b(blog|link in bio|nei commenti|sul (mio |nostro )?sito)\b/i;
function cleanCaption(txt){
  if(!/(^|\s)#[^\s#\d]\S/.test(txt)&&(txt.match(EMO)||[]).length<2)return txt;
  var caps="",L=String(txt).split(/\r?\n/).map(function(l){
    if(/^\s*#[^\s#]/.test(l))return"";
    return l.replace(/(^|\s)#[^\s#]+/g,"$1").replace(EMO," ").replace(/\s+/g," ").trim()}).filter(function(l){return l&&!INVITO.test(l)});
  /* "Una teglia di ZITI AL FORNO così...": il nome del piatto è la parte in maiuscolo. */
  for(var i=0;i<L.length&&!IH.test(cleanLine(L[i]));i++){var m=/[A-ZÀ-Ý]{3,}(?:['’\s]+[A-ZÀ-Ý]+)+/.exec(L[i]);if(m&&!/RICETTA|INGREDIENT|VIDEO|NOVIT|ATTENZIONE/.test(m[0])){caps=m[0];break}}
  if(caps&&caps!==L[0])L.unshift(caps);
  else if(L[0]){var o=/^(?:oggi|stasera)?\s*(?:prepariamo|cuciniamo|facciamo)\s+(?:insieme\s+)?(?:(?:il|la|lo|i|gli|le|un|uno|una|dei|delle|degli|del|della)\s+|l['’]|un['’])?([^:.!?,]{4,70})/i.exec(L[0]);if(o)L.unshift(o[1].charAt(0).toUpperCase()+o[1].slice(1))}
  return L.join("\n")}
function parseText(txt){
  txt=cleanCaption(txt);
  convUsed=false;halfUsed=false;var notes=[],raw=txt.split(/\r?\n/).map(function(l){return l.trim()}).filter(function(l){return l&&!/^[#@.·\s]+$/.test(l)});
  raw=raw.map(function(l){return/^#\s?\S/.test(l)?"tag:":l}).filter(function(l){return!/^@/.test(l)&&!/^(seguimi|salva|condividi|metti like|link in bio|tagga|follow me|save this|share this)/i.test(l)});
  /* Nelle foto il pallino dell'elenco diventa una "e" o una "o", e una macchia finisce davanti alle intestazioni. */
  if(raw.filter(function(l){return/^[eo*•]\s+\d/.test(l)}).length>1)raw=raw.map(function(l){return l.replace(/^e\s+(?=\S)/,"• ").replace(/^o\s+(?=\d)/,"• ")});
  raw=raw.map(function(l,k){l=l.replace(/^[A-ZÈÉ]\s+(?=\d+\s*(?:g|gr|kg|ml|cl|l)\b)/,"").replace(/^([-+*•]\s*)?[\]I|l]\s+(?=(?:rametto|spicchio|cucchiai|cucchiaino|bicchiere|bustina|pizzico|cipolla|uovo|mazzetto)\b)/,"$11 ").replace(/^(\d.*\S)\s+[A-ZÈ]$/,"$1");
    if(/^\W*[Yy]?a\s+(?:bicchiere|cucchiaio|cucchiaino|tazza)\s+d/.test(l)){l=l.replace(/^\W*[Yy]?a\s+/,"½ ");halfUsed=true}
    /* "vel. 4", "15 sec. e": il punto dell'abbreviazione non chiude la frase. */
    return l.replace(/\b(vel|sec|min|gr)\.(?=\s*[\d\/a-z(])/gi,"$1 ").replace(/\b(vel|sec|min|gr)\.$/i,/^[a-z\d]/.test(raw[k+1]||"")?"$1":"$1.").replace(/\s{2,}/g," ")});
  raw=raw.map(function(l){return l.replace(/^\S{1,2}\s+(?=(?:Ingredienti|Preparazione|Procedimento|INGREDIENTI|PREPARAZIONE|PROCEDIMENTO)\b)/,"")});
  /* Libri senza la parola "Ingredienti": l'elenco comincia dopo "Per 4 persone". */
  if(!raw.some(function(l){return IH.test(cleanLine(l))}))for(var pz=0;pz<raw.length-1;pz++)if(/^per\s+\d+\s+(persone|porzioni)\s*:?$/i.test(raw[pz])&&ING_Q.test(raw[pz+1])){raw[pz]="Ingredienti "+raw[pz];break}
  /* Le foto spezzano le frasi su più righe: si riattaccano prima di leggere. */
  var bul=raw.filter(function(l){return/^[\-–—•*·+]\s*\S/.test(l)}).length>2,j0=[],mode="",anyNum=raw.some(function(l){return/^\d+\s*[.)]\s+\S/.test(l)||NSTEP.test(l)});
  raw.forEach(function(l){var c=cleanLine(l),ns=NSTEP.test(l);if(ns)c=l.replace(/^\d{1,2}\s*[.)]?\s+/,"");if(!c)return;var num=/^\d+\s*[.)]\s+\S/.test(l)||ns,prev=j0[j0.length-1],hd=IH.test(c)||PH.test(c);
    var join=false;
    if(mode==="step"&&NUTL.test(c))return;
    if(prev&&!num&&/[a-zà-ù]-$/.test(prev.t)&&/^[a-zà-ù]/.test(c)){prev.t=prev.t.slice(0,-1)+c;return}
    if(prev&&IH.test(prev.t)&&/\b(per|x)\s+\d+$/i.test(prev.t)&&/^(persone|porzioni|pers\.?)\s*:?$/i.test(c)){prev.t+=" "+c;return}
    if(prev&&mode==="ing"&&!hd&&!num&&!IH.test(prev.t)&&/\([^)]*$/.test(prev.t)&&c.length<30){prev.t+=" "+c;return}
    if(prev&&mode==="ing"&&bul&&!hd&&!num&&!/^[\-–—•*·+]/.test(l)&&/^[a-zà-ù]/.test(c)&&(!/\d/.test(c)||/^e /.test(c))&&!PANTRY.test(c)&&!/:$/.test(c)&&!/:$/.test(prev.t)&&!IH.test(prev.t)&&(prev.bul||/^e /.test(c))){prev.t+=" "+c;return}
    if(prev&&mode==="ing"&&!hd&&!num&&!IH.test(prev.t)&&/(?:\s(?:di|e|con|da)|,)$/i.test(prev.t)){prev.t+=" "+c;return}
    if(prev&&!num&&!hd&&!/^https?:/i.test(c)&&!/^https?:/i.test(prev.t)&&!IH.test(prev.t)&&!PH.test(prev.t)){
      if(/^(q\.?\s?b\.?|qb)$/i.test(c)||/^(grattugiat|tritat|sminuzzat|fus|tagliat|sbucciat|lessat)[oaie]$/i.test(c)||(/^(di|del|della|e|d')\b/i.test(c)&&!/\d/.test(c)&&c.length<30&&!/^[\d.,]+$/.test(prev.t)&&!/^di cui\b/i.test(c)))join=true;
      else if(mode==="step")join=(anyNum&&prev.num&&!/^\d{1,3}$/.test(c)&&!(STOPSEC.test(c)&&c.split(/\s+/).length<6))||(!/[.!?:;]$/.test(prev.t)&&/^([a-zà-ù]|\d+\s*(minut|or[ae]|gradi|°))/.test(c));
      else if(mode!=="ing")join=/^[a-zà-ù]/.test(c)&&!/[.!?:;]$/.test(prev.t)&&prev.t.length>28&&!/^\d/.test(prev.t)}
    if(IH.test(c))mode="ing";else if(PH.test(c)||ns)mode="step";
    if(join){prev.t+=" "+c;return}
    j0.push({t:c,bul:/^[\-–—•*·+]/.test(l),num:num||(prev&&prev.num&&join),ns:ns})});
  var lines=j0.map(function(x){return x.t}),all=lines.join(" "),nsAt=-1;j0.forEach(function(x,i){if(nsAt<0&&x.ns)nsAt=i});
  var ih=-1,ph=-1;lines.forEach(function(l,i){if(ih<0&&IH.test(l))ih=i;else if(ph<0&&PH.test(l)&&(ih<0||i>ih))ph=i});
  /* Pagina intera copiata: "Ingredienti" compare nel menu, nei consigli, nella lista della spesa. Vale quello seguito da più righe con quantità. */
  var best=-1,bs=1;lines.forEach(function(l,i){if(!(IH.test(l)||/^dosi per\b/i.test(l)))return;var sc=0;for(var j=i+1;j<Math.min(lines.length,i+34);j++){var L2=lines[j];if(PH.test(L2)||ENDI.test(L2))break;if(ING_Q.test(L2)&&!NUTR.test(L2))sc++}if(sc>bs){bs=sc;best=i}});
  if(best>-1&&best!==ih)ih=best;
  var timeHead=function(i){var L=lines[i];return/^(preparazione|cottura|totale)\s*:?\s*\d/i.test(L)||(/^(preparazione|cottura)$/i.test(L)&&/^\d+\s*(min|minuti|ore|h)\b/i.test(lines[i+1]||""))};
  if(ih>-1&&(best>-1||ph<ih||(ph>-1&&timeHead(ph)))){ph=-1;for(var pq2=ih+1;pq2<lines.length;pq2++){var Lp=lines[pq2];if((PH.test(Lp)||/^step\s*1\b/i.test(Lp))&&!timeHead(pq2)){ph=pq2;break}}}
  /* Pagine con la preparazione a sinistra e gli ingredienti a destra: gli ingredienti passano davanti. */
  if(ih>-1&&ph<0&&lines.length<80){var p0=-1;for(var pk=0;pk<ih;pk++)if(PH.test(lines[pk])&&!timeHead(pk)){p0=pk;break}
    if(p0>-1&&lines.slice(p0+1,ih).filter(function(l){return l.length>40}).length>1){var sb=lines.slice(p0,ih);lines=lines.slice(0,p0).concat(lines.slice(ih),sb);ph=lines.length-sb.length;ih=p0;nsAt=-1}}
  var sv=/(?:per|x|dosi per|dosi)\s*:?\s*(\d+)\s*(?:persone|porzioni|pers\.?|p\b)|(\d+)\s*(?:persone|porzioni|servings?)|serves\s*(\d+)|(?:for|serving)\s*(\d+)\s*(?:people|persons|servings)/i.exec(all),N=sv?Number(sv.slice(1).filter(Boolean)[0]):0,scale=1;
  if(!N&&ih>-1){var sv2=/\b(?:per|x)\s+(\d{1,2})\s*:?$/i.exec(lines[ih]);if(sv2)N=Number(sv2[1])}
  if(N>0&&N!==2){scale=2/N;notes.push("Ho adattato le quantità da "+N+" a 2 persone.")}
  var title="";for(var i=0;i<lines.length;i++){if(IH.test(lines[i])||PH.test(lines[i])||(lines[i].match(/[a-zà-ù]/gi)||[]).length<4||/^(pagina|pag\.?|p\.)\s*\d+$/i.test(lines[i])||!/[a-zà-ù]{3}/i.test(lines[i])||NOTITLE.test(lines[i])||/^\d+\s*(uova|uovo|cucchia\S*)\b|\d\s*(g|gr|kg|ml|cl)\b/i.test(lines[i]))continue;title=lines[i];break}
  var tparts=title.replace(/[:!]+$/,"").split(/[.!?]\s/);title=(tparts.length>1&&tparts[0].split(/\s+/).length<=2&&tparts[1].length>6?tparts[1]:tparts[0]).replace(/[\s,\-–]+(pront[oaie]|fatt[oaie]|ricetta)\s+in\s+\d+.*$/i,"").replace(/[\s,\-–]+in\s+\d+\s*(min|minuti)\b.*$/i,"").slice(0,70).trim();
  if(title&&title===title.toUpperCase())title=title.charAt(0)+title.slice(1).toLowerCase();
  /* Pagina intera copiata: la prima riga è il menu. Il nome si ricava da "Come preparare X", dalle briciole "Home > Ricette > X" o dalla riga sopra gli ingredienti. */
  var NAVT=/\bmenu\b|speciale|\bnews\b|^home\b|^ricette?$|\bshop\b|accedi|login|\bcerca|cookie|sponsor|newsletter|^chiedi|scarica|seguici|^primi piatti$|^benessere$|^antipasti$|^dolci$|^secondi|^fatto in casa da benedetta$|^le ricette di |^ricette? di /i;
  var navy=NAVT.test(title)||/>/.test(title);
  if(ih>12||navy){var tt="";
    lines.forEach(function(l){if(!tt){var m=/^come (?:preparare|fare|si prepara)[:\s]+(?:(?:(?:il|la|lo|i|gli|le)\s+|l')?)([^.!?]{3,70})$/i.exec(l);if(m)tt=m[1];else if(/^come (?:preparare|fare|si prepara):?$/i.test(l)){var nx=lines[lines.indexOf(l)+1];if(nx&&nx.length<=70&&!/[.!?]$/.test(nx)&&!/^(mostra|video)/i.test(nx))tt=nx}}});
    if(!tt)lines.forEach(function(l,i){if(!tt&&(/^home\s*>/i.test(l)||(l.match(/\s[»>]\s/g)||[]).length>=2)){var sg=l.split(/\s*[»>]\s*/),lastg=sg[sg.length-1].replace(/[….]+$/,"");tt=lines[i+1]&&lines[i+1].toLowerCase().indexOf(lastg.toLowerCase().slice(0,15))===0&&lines[i+1].length<=70?lines[i+1]:lastg}});
    if(!tt&&navy&&ih>0){var pl=lines[ih-1];if(pl&&pl.length<=60&&!/:/.test(pl)&&pl.split(/\s+/).length>=2&&!/[.!?]$/.test(pl)&&!NAVT.test(pl))tt=pl}
    if(tt){var low=tt.toLowerCase().replace(/[\s:]+$/,""),hit=null;lines.forEach(function(l){if(!hit&&l.length<=90&&!/[.!?]$/.test(l)&&cleanTitle(l).toLowerCase()===low)hit=l});title=hit||tt;if(title===title.toUpperCase())title=title.charAt(0)+title.slice(1).toLowerCase();title=title.charAt(0).toUpperCase()+title.slice(1)}}
  lines.forEach(function(l){var m=/^ti trovi qui\b.*>\s*([^>]{4,70})$/i.exec(l);if(m)title=m[1]});
  /* "Ravioli di ricotta" / "con sugo di melanzane": il nome continua sulla riga dopo. */
  var tl=lines.indexOf(title);if(tl>-1&&tl+1<(ih>-1?ih:0)&&/^(con|al|allo|alla|ai|agli|alle|in|di|e)\s/.test(lines[tl+1])&&lines[tl+1].length<40&&!/[.!?]$/.test(lines[tl+1]))title+=" "+lines[tl+1];
  title=cleanTitle(title);
  var ingRaw=[],stepRaw=[];
  if(ih>-1){
    var inl=lines[ih].replace(IH,"").replace(/^[^:]*:/,"").trim();
    if(inl&&/,/.test(inl))inl.split(/,\s*/).forEach(function(x){ingRaw.push(x)});
    var end=ph>ih?ph:lines.length;
    if(ph<0&&nsAt>ih)end=nsAt;
    var nutr=0;
    for(var j=ih+1;j<end;j++){var L=lines[j];
      if(/^calorie per porzione/i.test(L)){nutr=1;if(ingRaw.length&&/^[\d.,]+$/.test(ingRaw[ingRaw.length-1]))ingRaw.pop();continue}
      if(nutr){if(NUTR.test(L)||/^[\d.,]+$/.test(L)||/^di cui/i.test(L))continue;nutr=0}
      if(/^ingredienti:?$/i.test(L))continue;
      if(/^dosi( per)?:?$/i.test(L)){if(/^\d+$/.test(lines[j+1]||"")&&/^(persone|porzioni)/i.test(lines[j+2]||""))j+=2;continue}
      if(/^\d+\s*k?cal\b|\bk?cal\s*\/|calorie/i.test(L)){if(/^calorie per porzione/i.test(L)&&ingRaw.length&&/^[\d.,]+$/.test(ingRaw[ingRaw.length-1]))ingRaw.pop();continue}
      if(ENDI.test(L)){end=j;break}
      /* "500 g di melanzane tagliate a tocchi e lasciate a bagno...": è un ingrediente lungo, non l'inizio dei passi. */
      if(L.length>70&&L.length<130&&/^\d+(?:[.,]\d+)?\s*(?:g|gr|kg|ml|cl|l)\b/i.test(L)&&!/[.!?]\s/.test(L)&&!/^[^,]*,[^,]*\d[^,]*,/.test(L))L=L.slice(0,70).replace(/\s+\S*$/,"");
      if(ingRaw.length&&((L.length>70&&!/^\d[^.]*,[^.]*\d[^.]*,[^.]*$/.test(L))||/[.!?]\s+[A-ZÀ-Ý]/.test(L)&&(ph<0||L.split(/\s+/).length>8))){end=j;break}
      if(/^[\d.,]+$/.test(L)&&lines[j+1]&&/^calorie per porzione/i.test(lines[j+1]))continue;
      ingRaw.push(L)}
    ingRaw=ingRaw.filter(function(x){return!ING_HDR.test(x)&&(x.match(/\bper [^:]{2,20}:/gi)||[]).length<2&&!/^\(?(dosi\s+)?(per\s+)?\d+\s+(persone|porzioni)\)?\s*:?$/i.test(x)&&!/^(tempo|cottura|riposo|difficolt\S*)\s*:?(\s*\d+\s*(min\w*|or[ae]|h))?$/i.test(x)&&!/^\d+\s*(min\.?|minuti|or[ae]|h)$/i.test(x)});
    /* Elenco tutto di seguito: "320 g di orecchiette, 3 porri, 40 g di burro". */
    ingRaw=ingRaw.reduce(function(o,x){var sg=x.split(/,\s+/);return sg.length>2&&sg.filter(function(z){return/^\d|^½|\d\s*(g|ml)$/.test(z)}).length>1?o.concat(sg):o.concat([x])},[]);
    if(ingRaw.some(function(x){return QONLY.test(x)}))ingRaw=pairIngs(ingRaw);
    if(ingRaw.some(function(x){return/[•·▪]/.test(x)}))ingRaw=ingRaw.join(" ").split(/\s*[•·▪]\s*/).filter(function(x){return x.trim()});
    stepRaw=lines.slice(ph>-1?ph+1:end).filter(function(x){return!/^\d{1,3}\.?$/.test(x)}).map(function(x){return x.replace(/^step\s*\d+\s*[:.\-]?\s*/i,"")}).filter(function(x,k){return x&&!/^(pubblicità|advertisement|continua a leggere sotto)$/i.test(x)&&!(/^(come (si )?(fare|preparare|prepara)\b|modalità|mostra le immagini|video consigliato|ricetta\s)/i.test(x)&&!/[.!?]$/.test(x)&&x.length<100)&&!(k<3&&title&&cleanTitle(x).toLowerCase()===title.toLowerCase())});
    var se=-1;stepRaw.forEach(function(l,k){if(se<0&&(STOPSEC.test(l)||(ih>12&&k>=2&&l.split(/\s+/).length<=8&&!/[.!?:;»”)\d]$/.test(l)&&/^[A-ZÀ-Ý]/.test(l))))se=k});if(se>-1)stepRaw=stepRaw.slice(0,se);
    if(ph>-1){var rem=lines[ph].replace(PH,"").replace(/^[\s:.\-]+/,"");if(rem&&!/^(della|del|con|per)\b[^.!?]{0,35}$/i.test(rem)&&!(/^come\b/i.test(lines[ph])&&rem.length<90&&!/[.!?]$/.test(rem)))stepRaw.unshift(rem)}
  }else{
    notes.push("Non ho trovato la parte ingredienti: ho cercato le quantità nel testo.");
    var ti=-1,qn=0,fv=-1;lines.forEach(function(l,i){if(ti<0&&cleanTitle(l).toLowerCase()===title.toLowerCase())ti=i});
    for(var q2=ti+1;q2<lines.length;q2++){var L2=lines[q2];if(/^\d/.test(L2)||/\d+\s*(kg|g|gr|ml|l|cl)\.?$/i.test(L2))qn++;else if(qn>=2&&VERB.test(L2)&&L2.length>=10){fv=q2;break}}
    if(fv>-1&&ph<0){
      lines.slice(ti+1,fv).forEach(function(l){if(!/^(per|dosi|tempo|pronto|cottura)\b/i.test(l)&&l.length<=60)ingRaw.push(l)});
      lines.slice(fv).forEach(function(l){if(VERB.test(l)||!stepRaw.length||/[.!?]$/.test(stepRaw[stepRaw.length-1]))stepRaw.push(l);else stepRaw[stepRaw.length-1]+=" "+l});
    }else lines.forEach(function(l,i){if(i===ti||l===title)return;if((/^[\d½¼¾]/.test(l)||/\d+\s*(kg|g|gr|ml|l|cl)\.?$|\bq\.?\s?b\.?$/i.test(l))&&l.length<=60&&(!/[.!?]$/.test(l)||/\bq\.?\s?b\.?$/i.test(l))&&!/^(per|dosi|tempo|pronto|cottura)\b/i.test(l))ingRaw.push(l);else if(l.length>25&&!PH.test(l))stepRaw.push(l)});
    if(ph>-1){stepRaw=lines.slice(ph+1);var rem2=lines[ph].replace(PH,"").replace(/^[\s:.\-]+/,"");if(rem2&&!/^(della|del|con|per)\b[^.!?]{0,35}$/i.test(rem2))stepRaw.unshift(rem2)}
    if(!stepRaw.length&&ingRaw.length<3){stepRaw=all.replace(/([.!?])\s+/g,"$1\n").split("\n").map(function(x){return x.trim()}).filter(Boolean).slice(1)}
    if(!ingRaw.length){var rx=/(\d+(?:[.,]\d+)?)\s*(kg|g|gr|ml|l|cucchiai|cucchiaio|cucchiaini|cucchiaino)?\s+(?:di\s+|d')?([a-z\u00e0-\u00f9]{3,})/gi,mm2;
      /* "un rotolo di pasta sfoglia", "un cucchiaino di marmellata" */
      var rx2=/\b(?:un|uno|una)\s+(rotolo|cucchiaio|cucchiaino|bicchiere|bustina|spicchio|pizzico|panetto|vasetto)\s+(?:di\s+|d['’])((?:pasta\s+)?[a-zà-ù]{3,})/gi;
      while((mm2=rx2.exec(all)))ingRaw.push("1 "+mm2[1]+" "+mm2[2]);
      while((mm2=rx.exec(all))){if(/\bin\s+$/i.test(all.slice(0,mm2.index))||/^(minut|min$|ore$|ora$|second|person|porzion|grad)/i.test(mm2[3]))continue;ingRaw.push(mm2[1]+(mm2[2]?" "+mm2[2]:"")+" "+mm2[3])}}
  }
  var ings=mergeIngs(ingRaw.map(function(l){return ingFromLine(l,scale)}).filter(Boolean)).slice(0,40);
  if(halfUsed)notes.push("Una quantità si leggeva male e ho scritto mezza dose (½): controllala.");
  if(convUsed)notes.push("Ho convertito le misure inglesi (cup, oz, tbsp...): controllale.");
  /* Un paragrafo fotografato va a capo a metà frase: le righe non sono passi. */
  var wrapped=stepRaw.length>2&&stepRaw.slice(0,-1).filter(function(l){return!/[.!?:;]$/.test(l)}).length>stepRaw.length*.6&&stepRaw.slice(1).filter(function(l){return/^[a-zà-ù\d]/.test(l)}).length>=stepRaw.length*.4;
  var byLines=false,numbered=raw.some(function(l){return/^\d+\s*[.)]\s+\S/.test(l)}),steps=[];
  if(ph>-1&&numbered||stepRaw.length>1&&(ih>12||!wrapped&&stepRaw.every(function(l){return l.length<220}))){steps=stepRaw.slice();byLines=true}
  else steps=stepRaw.join(" ").replace(/([.!?])\s+/g,"$1\n").split("\n");
  /* Pagina intera: i siti mettono 5-8 frasi nello stesso paragrafo. Per cucinare meglio passi da 2-3 frasi. */
  if(ih>12&&byLines)steps=steps.reduce(function(o,x){if(x.length<=300)return o.concat([x]);var cur="";x.replace(/([.!?])\s+/g,"$1\n").split("\n").forEach(function(z){if(cur&&(cur+" "+z).length>260){o.push(cur);cur=z}else cur=cur?cur+" "+z:z});if(cur)o.push(cur);return o},[]);
  steps=stripPhotoRefs(steps).steps;
  steps=cleanSteps(steps);var merged=[];steps.map(function(x){return x.trim()}).filter(function(x){return x&&!/^(buon appetito|buona cena|buon pranzo|enjoy|bon appetit)/i.test(x)}).forEach(function(x){if(!byLines&&merged.length&&x.length<18)merged[merged.length-1]+=" "+x;else merged.push(x)});
  var tsum=0;
  var stepsOut=merged.slice(0,25).map(function(x){
    var m=/(\d+)\s*(?:[-–]\s*\d+\s*)?(minuti|minuto|minutes?|mins?\b|')/i.exec(x),h=/(\d+)\s*(?:or[ae]|hours?|hrs?)\b/i.exec(x),mm=0;
    if(m)mm=Number(m[1]);else if(h)mm=Number(h[1])*60;
    if(mm>0&&mm<=180){tsum+=mm;return x+" | "+mm}return x});
  if(!title)notes.push("Non ho letto il nome del piatto: scrivilo tu.");
  if(!stepsOut.length)notes.push("Non ho trovato i passaggi.");
  var win=(ih>12?lines.slice(Math.max(0,ih-45),(ph>ih?ph:ih)+10):lines).join(" "),dur=function(a){var h=/(\d+)\s*(?:h|ore|ora)\b/i.exec(a),m=/(\d+)\s*(?:min|minuti|minutes|\')/i.exec(a);return(h?Number(h[1])*60:0)+(m?Number(m[1]):0)},tm=null,tmv=0,mt=/(?:totale|total time|pronto in|ready in)\s*:?\s*((?:\d+\s*(?:h|ore|ora)\s*)?(?:\d+\s*(?:min|minuti|minutes|\'))?)/i.exec(win);
  if(mt&&dur(mt[1])>0){tm=1;tmv=dur(mt[1])}else{var mp=/(?:preparazione|prep time)\s*:?\s*((?:\d+\s*(?:h|ore|ora)\s*)?\d*\s*(?:min|minuti|\')?)/i.exec(win),mc=/(?:cottura|cook time)\s*:?\s*((?:\d+\s*(?:h|ore|ora)\s*)?\d*\s*(?:min|minuti|\')?)/i.exec(win);
    if(mp&&mc&&dur(mp[1])>0&&dur(mc[1])>0){tm=1;tmv=dur(mp[1])+dur(mc[1])}else{var mo=/(?:tempo|cook time|prep time|pront[oaie] in|in soli)[^\d]{0,15}(\d+)\s*(?:min|minuti|minutes|\')/i.exec(win);if(mo){tm=1;tmv=Number(mo[1])}}}
  var minuti=tm?tmv:(tsum>0?Math.max(tsum+10,20):30);
  minuti=Math.max(5,Math.min(180,minuti));if(!tm)notes.push("Il tempo totale è una stima.");
  var tipo=guessTipo(title,ings),lc=(title+" "+ings.join(" ")+" "+stepsOut.join(" ")).toLowerCase().replace(/brodo di carne|dado di carne/g,"brodo");
  if(!tm&&tipo==="riso")minuti=Math.max(minuti,30);
  return{notes:notes,d:{nome:title,minuti:minuti,tipo:tipo,costo:null,
    pesce:/pesce|salmon|merluzz|tonno|gamber|baccal|orata|branzin|calamar|cozze|\bfish\b|\bcod\b|\btuna\b|shrimp|prawn|seafood/.test(lc),
    carne:/\bcarne\b|pollo|manzo|maiale|pancett|guancial|salsicc|prosciutt|vitello|tacchino|macinato|speck|bresaol|mortadell|\bmeat\b|chicken|beef|pork|bacon|sausage|\bham\b|turkey|lamb/.test(lc),
    legumi:/legumi|ceci|lenticchi|fagioli|piselli|fave|borlott|chickpea|lentil|\bbeans?\b|\bpeas\b/.test(lc),
    uova:/\buova\b|\buovo\b|frittat|\beggs?\b|omelet/.test(lc),
    ingredienti:ings.join("\n"),passi:stepsOut.join("\n")}}}
/* Descrizione di un video: via link, capitoli, hashtag, inviti a iscriversi e lettere "decorate"; il nome è il titolo del video.
   Risponde null se dentro non ci sono ingredienti con quantità: meglio dirlo che riempire il modulo a caso. */
function videoTitle(t){t=String(t||"").normalize("NFKC").replace(/[#@][^\s#@]+/g," ").replace(/[\u{1F000}-\u{1FFFF}\u{2600}-\u{27BF}\u{FE0F}\u{200D}]/gu," ").replace(/\((?:[^)]*(?:commento|descrizione|ricetta)[^)]*)\)/gi," ").replace(/\s+/g," ").trim();
  var up=(t.match(/[A-ZÀ-Ý]/g)||[]).length,lo=(t.match(/[a-zà-ù]/g)||[]).length;if(t.length>4&&up>lo)t=t.charAt(0).toUpperCase()+t.slice(1).toLowerCase();
  /* "La faccio ogni volta..." è una frase, non un piatto con l'articolo. */
  return(/^(la|lo|li|le) (faccio|fai|prepar|cucin|mangi|adoro|amo)/i.test(t)?t:cleanTitle(t)).replace(/[\s!.,:;–—-]+$/,"").slice(0,70)}
function fromVideo(d){
  var L=String(d.text||"").normalize("NFKC").split(/\r?\n/).map(function(l){
    l=l.replace(/https?:\/\/\S+/g," ").replace(/(^|\s)#[^\s#]+/g," ").replace(/^\s*\(?\d{1,2}:\d{2}(?::\d{2})?\)?.*$/,"");
    /* "I N G R E D I E N T I" */
    l=l.replace(/(?:^|\s)((?:[A-ZÀ-Ý]\s){4,}[A-ZÀ-Ý])(?=\s|:|$)/g,function(m,w){return" "+w.replace(/\s/g,"")});
    return l.replace(/^[^\wÀ-ÿ½¼¾\-–•*#(]+/,"").replace(/\s+/g," ").trim()}).filter(function(l){return l&&!/iscriv(i|e)(ti|tevi)|campanell|\bseguimi\b|\bseguici\b|instagram|facebook|tiktok|newsletter|mi piace|per altri video|video in collaborazione|collaborazion[ie] ?:|subscribe/i.test(l)&&!INVITO.test(l)});
  /* "Ingredienti" può comparire due volte (una è il link al sito): vale quella seguita da più quantità. */
  var i0=-1,top=-1;L.forEach(function(l,i){if(!IH.test(cleanLine(l)))return;var c=0;for(var j=i+1;j<L.length&&j<i+25&&!IH.test(cleanLine(L[j]));j++)if(ING_Q.test(L[j]))c++;if(c>top){top=c;i0=i}});
  if(i0>-1){L=L.slice(i0);
    /* Dopo la ricetta: righe divisorie, saluti, inviti a commentare, altri video. Da lì in poi non serve più niente. */
    for(var k=1;k<L.length;k++)if(/^[_=*~\-–—.]{4,}$/.test(L[k])||/^((cari|ciao)\s+(amici|a tutti)|grazie\b|vota(te|)\b|scriv(i|ete)(mi)? |lascia(te|mi|temi)? un|prova(la|lo|le|li|tela|telo|tele|teli)( anche)? (e |subito|oggi)|(la|lo|le|li) prover|fa(mmi|temi) sapere|buon appetito|alla prossima|ultime? (video)?ricett|altre (video)?ricett|vuoi altre|scopri\b|guarda anche|il mio (libro|sito|canale)|la mia attrezzatura|attrezzatura|contatti\b|per collaborazioni|musica\b|music\b|follow\b|potreste anche)/i.test(L[k])){L=L.slice(0,k);break}
    L=L.filter(function(l){return!/^per (la|il|lo|i|gli|le|l'|[a-zà-ù]+(are|ere|ire))\b[^\d.!?]{0,40}$/i.test(l)})}
  /* In fondo alla descrizione ci sono spesso parole chiave separate da virgole. */
  L=L.filter(function(l){return!((l.match(/,/g)||[]).length>=5&&!/\d/.test(l)&&!/[.!]\s*$/.test(l))});
  var r=parseText((videoTitle(d.name)||"Ricetta")+"\n"+L.join("\n"));r.d.nome=videoTitle(d.name)||r.d.nome;
  var q=r.d.ingredienti.split("\n").filter(function(x){return/^\d/.test(x)}).length;
  if(!r.d.ingredienti||(i0<0&&q<3))return null;
  return r}
/* Scritte lette dai fotogrammi di un video salvato. fr = un elenco di righe per fotogramma: {t testo, c sicurezza, x0,y0,x1,y1}.
   La stessa scritta resta a schermo per più fotogrammi: si tiene la lettura più frequente. Le dosi illeggibili non si inventano. */
var VDOSE=/^(\d+(?:[.,\/]\d+)?|½|¼|¾)\s*(g|gr|kg|ml|cl|l)?$|^q\.?\s?b\.?$/i;
function vDose(t){t=String(t).trim().replace(/^[^\d½¼¾qQ]+/,"").replace(/[^\wà-ù½¼¾.]+$/i,"").replace(/^(\d+)\s*m(?:m[il1]|i|1|\|)$/i,"$1 ml").replace(/^(\d+)\s*(?:9|q)$/,function(m,a){return/0$/.test(a)?a+" g":m}).replace(/^qb\.?$/i,"q.b.");
  /* "708" può essere "70g": senza misura è ambiguo, meglio lasciarla in bianco. */
  if(/^\d+$/.test(t)&&Number(t)>12||!VDOSE.test(t))return"";return t.replace(/^(\d+(?:[.,\/]\d+)?)\s*([a-z]+)$/i,"$1 $2").toLowerCase()}
function vKey(t){return t.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g,"")}
function vNear(a,b){if(a===b)return true;var n=Math.max(a.length,b.length);if(n<5||Math.abs(a.length-b.length)>n*.25)return false;if(a.replace(/\D/g,"")!==b.replace(/\D/g,""))return false;
  var p=[],i,j;for(j=0;j<=b.length;j++)p[j]=j;for(i=1;i<=a.length;i++){var d=p[0];p[0]=i;for(j=1;j<=b.length;j++){var k=p[j];p[j]=Math.min(p[j]+1,p[j-1]+1,d+(a[i-1]===b[j-1]?0:1));d=k}}return p[b.length]<=n*.2}
var VIMP=/^(?:(?:e|poi|ora|adesso|infine|quindi)\s+)?(?:cuoci|sciogli|unisci|aggiungi|mescola|taglia|trita|versa|scola|manteca|inforna|soffriggi|rosola|sfuma|impasta|stendi|lascia|fai|metti|copri|condisci|servi|sbatti|frulla|bolli|lessa|grattugia|spolvera|farcisci|arrotola|griglia|salta|monta|incorpora|disponi|togli|gira|schiaccia|lava|sbuccia|affetta|marina|friggi|decora|guarnisci|completa|riempi|chiudi|piega|prepara|tosta|scalda)\b/i;
function vTop(v){return Object.keys(v).sort(function(a,b){return v[b]-v[a]})[0]||""}
function videoRecipe(fr){var G=[],N=fr.length;
  fr.forEach(function(ls,f){
    var used=[],rows=ls.slice().sort(function(a,b){return a.y0-b.y0}).map(function(l){return{t:l.t.trim(),c:l.c,x0:l.x0,x1:l.x1,y0:l.y0,y1:l.y1,h:l.y1-l.y0,q:""}});
    /* La dose sta da sola in un riquadro sopra o accanto al nome: si riattacca al nome più vicino. */
    rows.forEach(function(d){if(!VDOSE.test(d.t)&&!/^\d{2,}\S{0,3}$/.test(d.t)&&!vDose(d.t))return;d.dose=true;var best=null,bd=9e9;
      rows.forEach(function(r){if(r===d||r.dose||!/[a-zà-ù]{3}/i.test(r.t)||/^\d/.test(r.t))return;var g=r.y0-d.y1,al=Math.abs(r.x0-d.x0),side=Math.abs((r.y0+r.y1)-(d.y0+d.y1))/2<d.h*.6&&(r.x0-d.x1<d.h*2&&d.x0-r.x1<d.h*2);
        if(!side&&(g<-d.h*.4||g>d.h*1.6||(al>d.h*2.5&&Math.abs((r.x0+r.x1)-(d.x0+d.x1))/2>d.h*2)))return;var x=Math.abs(g)+al*.2;if(x<bd){bd=x;best=r}});
      if(best){if(vDose(d.t))best.q=vDose(d.t);else best.bad=true}});
    rows=rows.filter(function(r){return!r.dose});
    var out=[];rows.forEach(function(r){var p=out[out.length-1];
      if(p&&!p.q&&!r.q&&r.y0-p.y1<r.h*.9&&r.y0>p.y0&&r.x0<p.x1&&r.x1>p.x0&&!/^[\d½¼¾]/.test(r.t)&&!/[.!?:]$/.test(p.t)&&(/^[a-zà-ù]/.test(r.t)&&!/^[\d½¼¾]\D*[a-zà-ù]{4,}$/.test(p.t)&&(!/^[a-zà-ù]/.test(p.t)||p.t.split(" ").length>2)||/^(di|del|al|allo|alla|ai|con|per|e|in|nel|nella|da)\b/i.test(r.t))){p.t+=" "+r.t;p.y1=r.y1;p.x1=Math.max(p.x1,r.x1);p.c=Math.min(p.c,r.c);return}
      out.push(r)});
    out.forEach(function(r){var k=vKey(r.t);if(k.length<3)return;
      var g=G.filter(function(g){return used.indexOf(g)<0&&f-g.last<=8&&(vNear(g.k,k)||(Math.min(g.k.length,k.length)>5&&f-g.last<3&&(g.k.indexOf(k)===0||k.indexOf(g.k)===0)))})[0]||G.filter(function(g){return used.indexOf(g)<0&&g.k===k})[0];
      if(!g){g={k:k,v:{},q:{},n:0,c:0,f:f,bad:false};G.push(g)}used.push(g);g.last=f;g.n++;g.v[r.t]=(g.v[r.t]||0)+r.c/100+r.t.length/50;g.c=Math.max(g.c,r.c);if(r.q)g.q[r.q]=(g.q[r.q]||0)+1;if(r.bad)g.bad=true;
      var t=vTop(g.v);g.k=vKey(t)})});
  var name="",ing=[],steps=[],miss=[];
  G=G.filter(function(g){g.t=vTop(g.v).replace(/^[^\wÀ-ÿ½¼¾]+|[\s|_~=«»<>*•\-]+$/g,"");g.dose=vTop(g.q);return(g.n>1&&g.c>=70)||g.c>=85});
  G.forEach(function(g){
    /* Il marchio del canale resta fisso per tutto il video. */
    if(N>5&&g.n>N*.4){if(!name&&g.t.split(/\s+/).length>1&&!/[@]|\.(it|com)/.test(g.t))name=g.t;return}
    if(/^@|\b(www|seguimi|iscriviti|link in bio|follow)\b|\.(it|com)\b/i.test(g.t)||INVITO.test(g.t))return;
    var w=g.t.split(/\s+/).length,act=VERB.test(g.t)||VIMP.test(g.t)||/^(a|lo|la|le|li|poi|ora|adesso|infine|quindi)?\s*[a-zà-ù]+(iamo|ate|ete|ite)\b/i.test(g.t),qty=/^[\d½¼¾]/.test(g.t)||/\bq\.?\s?b\.?$/i.test(g.t);
    if(!name&&!g.dose&&!g.bad&&!qty&&!act&&w>1&&w<9&&g.f<=Math.max(2,N*.2)&&!ing.length){name=g.t;return}
    if(g.dose||g.bad||(qty&&w<9&&!/^\d+\s*(min|or[ae]|gradi|°)/i.test(g.t))){ing.push((g.dose&&g.dose!=="q.b."?g.dose+" ":"")+g.t.toLowerCase()+(g.dose==="q.b."?" q.b.":""));if(!g.dose&&!qty)miss.push(g.t.toLowerCase());return}
    if(act||w>4||/^\d+\s*(min|or[ae]|gradi|°)/i.test(g.t)){steps.push(g.t.charAt(0).toUpperCase()+(g.t===g.t.toUpperCase()?g.t.slice(1).toLowerCase():g.t.slice(1)));return}
    if(g.n>1||g.c>=90){ing.push(g.t.toLowerCase());miss.push(g.t.toLowerCase())}});
  if(!ing.length&&!steps.length)return null;
  var r=parseText("Ricetta dal video\nIngredienti\n"+ing.join("\n")+(steps.length?"\nPreparazione\n"+steps.join("\n"):""));
  r.d.nome=name?cleanTitle(name===name.toUpperCase()?name.charAt(0)+name.slice(1).toLowerCase():name):"";
  r.notes=[miss.length?"Dose da scrivere a mano: "+miss.join(", ")+".":"","Le dosi lette dal video possono essere sbagliate: ricontrollale."].filter(Boolean).concat(steps.length?[]:["Nel video non ho visto scritti i passi: aggiungili tu, o importa la didascalia."]).concat(r.notes);
  return r}
/*PARSER-END*/
function fillFrom(F,d){
  var sv=function(n,v){var el=F.elements[n];if(el&&v!=null)el.value=v};
  sv("n",d.nome);sv("t",d.minuti);sv("b",d.tipo);sv("c",d.costo!=null?String(d.costo).replace(".",","):"");sv("i",d.ingredienti);sv("s",d.passi);
  ["pesce","carne","legumi","uova"].forEach(function(k){F.querySelectorAll('input[name="tg"][value="'+k+'"]').forEach(function(c){c.checked=!!d[k]})})}
function runFree(){
  var st=$("#impst"),txt=($("#imp")||{}).value||"",F=$('form[data-form="recipe"]');
  if(!st||!F)return;
  if(!txt.trim()){st.textContent="Incolla prima il testo della ricetta.";return}
  if(/^https?:\/\/\S+$/i.test(txt.trim())&&window.CSCSync&&CSCSync.active()){importLink(txt.trim());return}
  var r=parseText(txt);
  if(!r.d.ingredienti&&!r.d.passi){impExtra="";st.textContent="Non ho trovato ingredienti né passaggi. Prova a incollare il testo intero"+(SAMPLE?" oppure usa Claude qui sotto.":".");return}
  fillFrom(F,r.d);
  impDone(r.d.nome?"Ricetta letta: "+r.d.nome:"Ricetta letta",r.notes)}
function ingLine(i){return(i.q?i.q+(i.u&&i.u!=="pz"?" "+i.u:"")+" ":"")+i.n}
function buildCustom(fd){
  var name=String(fd.get("n")||"").trim();if(!name)return{err:"Scrivi il nome del piatto."};
  var t=Math.round(num(fd.get("t")));if(t<5||t>180)return{err:"Il tempo deve stare tra 5 e 180 minuti."};
  var ings=parseIngs(String(fd.get("i")||""));if(!ings.length)return{err:"Aggiungi almeno un ingrediente, uno per riga."};
  var steps=parseSteps(String(fd.get("s")||""));if(!steps.length)return{err:"Aggiungi almeno un passo, uno per riga."};
  var tags=fd.getAll("tg");if(tags.indexOf("carne")<0&&tags.indexOf("pesce")<0)tags.unshift("veg");
  var tot=num(fd.get("c")),per=tot>0?Math.round(tot/ings.length*100)/100:.8;
  ings.forEach(function(i){i.p=per});
  return{r:{id:ov.id||"c_"+uid(),name:name,t:t,base:String(fd.get("b")||"altro"),tags:tags,s:false,custom:true,ings:ings,steps:steps}}}
function editHtml(){
  var r=ov.id?recipe(ov.id):null,v=r||{name:"",t:30,base:"altro",tags:[],ings:[],steps:[]};
  var cost=r?Math.round(r.ings.reduce(function(a,i){return a+i.p},0)*100)/100:"";
  var bs=[["pasta","Pasta"],["riso","Riso o risotto"],["zuppa","Zuppa o minestra"],["uova","Uova o frittata"],["altro","Altro"]];
  return'<div class="row sb"><h2 style="margin:0">'+(r?"Modifica ricetta":"Nuova ricetta")+'</h2><button type="button" class="btn sm" data-act="closeov">Annulla</button></div>'+
  '<form data-form="recipe" class="stack">'+(!r?impBox():"")+
  '<label class="f">Nome<input type="text" name="n" required value="'+esc(v.name)+'" placeholder="es. Pasta alla norma"></label>'+
  '<div class="row"><label class="f">Tempo totale (min)<input type="text" name="t" class="n" inputmode="numeric" value="'+esc(v.t)+'"></label><label class="f">Costo per 2 (€, facoltativo)<input type="text" name="c" class="n" inputmode="decimal" value="'+esc(String(cost).replace(".",","))+'"></label></div>'+
  '<label class="f">Tipo di piatto<select name="b">'+bs.map(function(b){return'<option value="'+b[0]+'"'+(v.base===b[0]?" selected":"")+'>'+b[1]+'</option>'}).join("")+'</select></label>'+
  '<div class="row">'+["pesce","carne","legumi","uova"].map(function(t){return'<label class="tgl"><input type="checkbox" name="tg" value="'+t+'"'+(v.tags.indexOf(t)>-1?" checked":"")+'><span>'+TAGL[t]+'</span></label>'}).join("")+'</div>'+
  '<label class="f">Ingredienti per 2, uno per riga<textarea name="i" rows="6" placeholder="200 g pasta&#10;2 uova&#10;1 cipolla">'+esc(v.ings.map(ingLine).join("\n"))+'</textarea></label>'+
  '<label class="f">Passi, uno per riga<textarea name="s" rows="6" placeholder="Taglia la cipolla.&#10;Cuoci la pasta. | 10">'+esc(v.steps.map(function(s){return s.x+(s.m?" | "+s.m:"")}).join("\n"))+'</textarea></label>'+
  '<p class="hint" style="margin:0">Per un timer scrivi la durata dopo una barra verticale, per esempio "Cuoci la pasta. | 10". Olio, sale, pepe e aglio si danno per già in casa.</p>'+
  '<p id="rerr" class="small" style="margin:0;color:var(--warn)" role="alert">'+esc(ov.err||"")+'</p>'+
  '<button class="btn p big" type="submit">Salva ricetta</button></form>'}

/* ---------- Overlay ---------- */
function ingrHtml(r){return'<ul class="list">'+r.ings.map(function(i){return'<li><span class="g">'+esc(cap1(i.n))+(inFridge(i.n)?' <span class="pill mint">in frigo</span>':"")+'</span><span class="mono small muted">'+esc(fmtQ(i.q,i.u))+'</span></li>'}).join("")+'</ul>'}
/* ---------- Copertine: foto grande o illustrazione di ripiego ---------- */
function coverHtml(r,ph){var c=(BASEART[r.base]||BASEART.altro)[0];
  return'<div class="cover'+(ph?" ph":" cv-"+c)+'">'+(ph?'<img class="ph" alt="Foto della ricetta" src="'+ph+'">':'<span class="cvart" aria-hidden="true">'+art(r.base)+'</span><span class="cvdots" aria-hidden="true"></span>')+
    '<button class="btn sm cvx" data-act="closeov">Chiudi</button><div class="cvt"><h2>'+esc(r.name)+'</h2><span>'+r.t+' min · ≈ '+eur(rcost(r))+(r.ro?" · di "+esc(r.owner):"")+'</span></div></div>'}

/* ---------- Stati vuoti con carattere ---------- */
var EMPTYART={
 frigo:'<rect x="20" y="8" width="40" height="64" rx="7"/><path d="M20 30h40M27 17v6M27 38v10"/><path class="a" d="M66 22c4 2 6 6 4 10M71 16c6 4 9 11 6 18"/>',
 spesa:'<path d="M16 26h48l-5 40a6 6 0 0 1-6 5H27a6 6 0 0 1-6-5z"/><path d="M29 26v-6a11 11 0 0 1 22 0v6"/><path class="a" d="M30 48l7 7 13-14"/>',
 cerca:'<circle cx="34" cy="34" r="18"/><path d="M47 47l16 16"/><path class="a" d="M26 36h16a8 7 0 0 1-16 0z"/>',
 ricordi:'<rect x="14" y="16" width="52" height="44" rx="6"/><path d="M14 48l14-12 12 10 8-6 18 14"/><circle class="a" cx="52" cy="29" r="5"/>',
 mese:'<rect x="14" y="16" width="52" height="50" rx="7"/><path d="M14 30h52M28 10v10M52 10v10"/><path class="a" d="M30 46l6 6 14-12"/>',
 raccolta:'<path d="M18 14h34l10 10v42H18z"/><path d="M52 14v10h10"/><path class="a" d="M30 42c4-8 16-8 20 0-4 8-16 8-20 0z"/>'};
function emptyHtml(k,title,text,btn){return'<div class="nada"><svg viewBox="0 0 80 80" aria-hidden="true">'+(EMPTYART[k]||EMPTYART.cerca)+'</svg><b>'+title+'</b><p>'+text+'</p>'+(btn||"")+'</div>'}

/* ---------- Statistiche del mese ---------- */
var DELIV=25;
function monthStats(mk){var ck=state.cooked,days=Object.keys(ck).filter(function(k){return k.slice(0,7)===mk}),cost=0,mins=0,rc={},who={};
  days.forEach(function(k){var e=ck[k],r=recipe(e.r);if(r){cost+=rcost(r);mins+=r.t}rc[e.r]=(rc[e.r]||0)+1;if(e.w)who[e.w]=(who[e.w]||0)+1});
  var dl=state.log.filter(function(e){return e.kind==="delivery"&&e.total>0}),avg=dl.length?dl.reduce(function(a,e){return a+e.total},0)/dl.length:DELIV;
  var fav=Object.keys(rc).sort(function(a,b){return rc[b]-rc[a]})[0],nd=state.log.filter(function(e){return e.date.slice(0,7)===mk&&(e.kind==="delivery"||e.kind==="out")}).length;
  return{n:days.length,mins:mins,saved:Math.max(0,days.length*avg-cost),avg:avg,dishes:Object.keys(rc).length,fav:fav?recipe(fav):null,favN:fav?rc[fav]:0,who:who,outs:nd}}
function prevMonthKey(){var d=new Date();d=new Date(d.getFullYear(),d.getMonth()-1,1);return iso(d).slice(0,7)}
function hrs(m){return m<60?m+" min":(Math.round(m/6)/10+"").replace(".",",")+" ore"}
function monthCard(full){var now=new Date(),mk=iso(now).slice(0,7),M=monthStats(mk),P=monthStats(prevMonthKey()),mn=MONTHS[now.getMonth()];
  if(!M.n)return full?'<section class="card">'+emptyHtml("mese","Il vostro "+mn+" comincia adesso","Ogni cena cucinata a casa finisce qui: quante sere, quanto tempo ai fornelli e quanto avete risparmiato rispetto al delivery.")+'</section>':"";
  var h='<section class="card stack month"><div class="row sb"><span class="lab">Il vostro '+mn+'</span>'+(P.n?'<span class="pill'+(M.n>=P.n?" mint":"")+'">'+(M.n>=P.n?"+":"")+(M.n-P.n)+' rispetto a '+MONTHS[(now.getMonth()+11)%12]+'</span>':"")+'</div>'+
    '<p class="mbig"><b>'+M.n+'</b> '+(M.n===1?"cena cucinata":"cene cucinate")+' a casa</p>'+
    '<p class="msave">Circa <b>'+eur(Math.round(M.saved))+'</b> risparmiati: '+(M.n===1?"una consegna evitata":M.n+" consegne evitate")+'.</p>';
  if(full){h+='<div class="mgrid"><div><b>'+hrs(M.mins)+'</b><span>ai fornelli</span></div><div><b>'+M.dishes+'</b><span>'+(M.dishes===1?"piatto":"piatti diversi")+'</span></div><div><b>'+M.outs+'</b><span>'+(M.outs===1?"sera fuori o delivery":"sere fuori o delivery")+'</span></div></div>';
    if(M.fav&&M.favN>1)h+='<p class="small muted" style="margin:0">Il più cucinato: <b>'+esc(M.fav.name)+'</b> ('+M.favN+' volte).</p>';
    var wk=Object.keys(M.who).sort(function(a,b){return M.who[b]-M.who[a]});if(wk.length&&whoName(wk[0]))h+='<p class="small muted" style="margin:0">Ai fornelli più spesso: <b>'+esc(wk[0]==="both"?"insieme":whoName(wk[0]))+'</b> ('+M.who[wk[0]]+').</p>';
    h+='<p class="hint" style="margin:0">Il risparmio confronta il costo stimato di ogni piatto con '+(state.log.some(function(e){return e.kind==="delivery"&&e.total>0})?"la media dei vostri delivery registrati ("+eur(M.avg)+")":"un delivery per due da "+eur(DELIV))+'.</p>'}
  else h+='<button class="btn sm g" data-act="tab" data-v="livello">Tutti i numeri del mese</button>';
  return h+'</section>'}

/* ---------- Piccola festa quando si segna "cucinato" ---------- */
function reduced(){try{return matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){return false}}
function celebrate(){try{navigator.vibrate&&navigator.vibrate(18)}catch(e){}if(reduced())return;
  var c=document.createElement("div"),cols=["#74d3bd","#f2cd76","#b3a8f2","#ef9a86"];c.className="party";c.setAttribute("aria-hidden","true");
  for(var i=0;i<34;i++){var b=document.createElement("i"),a=Math.random()*Math.PI*2,d=90+Math.random()*170;b.style.setProperty("--x",Math.round(Math.cos(a)*d)+"px");b.style.setProperty("--y",Math.round(Math.sin(a)*d-80)+"px");b.style.setProperty("--r",Math.round(Math.random()*540-270)+"deg");b.style.background=cols[i%4];b.style.animationDelay=Math.round(Math.random()*90)+"ms";if(i%3===0)b.className="o";c.appendChild(b)}
  document.body.appendChild(c);setTimeout(function(){c.remove()},1500)}
function animIn(el){if(!el||reduced())return;el.classList.remove("enter");void el.offsetWidth;el.classList.add("enter")}

/* ---------- Prima apertura ---------- */
var WK="cosasicena.welcomed",wel=null;
var WTASTE=["zucca","funghi","salmone","ceci","spinaci","tonno","peperoni","gorgonzola","melanzane","broccoli","lenticchie","uova","pollo","ricotta"];
function wTaste(){var all=allIngs(),out=[];WTASTE.forEach(function(n){var m=all.indexOf(n)>-1?n:all.filter(function(x){return x.indexOf(n)===0})[0];if(m&&out.indexOf(m)<0)out.push(m)});return out.slice(0,12)}
function welcomeNeeded(){try{return!localStorage.getItem(WK)}catch(e){return false}}
function welcomeHtml(){var st=wel.step,n=3,h='<div class="wel" role="dialog" aria-modal="true" aria-labelledby="welt"><div class="in">';
  if(st===0){h+='<img class="wlogo" src="icons/logo.svg" alt=""><h1 id="welt">Cosa si cena</h1><p class="lead">Il menù della settimana, la spesa e la cena di stasera. In due, senza pensarci ogni sera.</p><ul class="wfeat">'+
    [["Il menù si fa da solo","Cinque cene su misura per i vostri gusti, il tempo che avete e il budget.",'<path d="M4 6h16M4 12h16M4 18h10"/>'],["La spesa è già pronta","Divisa per corsie, senza quello che avete già in frigo.",'<path d="M5 8h14l-1.5 11a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'],["Ai fornelli passo passo","Timer, voce e schermo sempre acceso mentre cucini.",'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M9 2h6"/>']].map(function(f){return'<li><span class="wic"><svg viewBox="0 0 24 24" aria-hidden="true">'+f[2]+'</svg></span><span><b>'+f[0]+'</b><span>'+f[1]+'</span></span></li>'}).join("")+'</ul>'}
  else if(st===1){h+='<h1 id="welt">Cosa vi piace?</h1><p class="lead">Tocca una volta quello che vi piace, due volte quello da evitare. Si cambia quando volete nella scheda Tu.</p><div class="chips">'+
    wTaste().map(function(t){var k=wel.yes.indexOf(t)>-1?"yes":wel.no.indexOf(t)>-1?"no":"n";return'<button type="button" class="chip '+k+'" data-act="wchip" data-n="'+esc(t)+'" aria-pressed="'+(k!=="n")+'">'+(k==="yes"?"♥ ":k==="no"?"✕ ":"")+esc(cap1(t))+'</button>'}).join("")+'</div>'+
    '<div class="stack" style="gap:8px"><b>Carne o pesce: quante sere a settimana?</b>'+seg("wmeat",[[0,"Mai"],[1,"Una"],[2,"Due"],[3,"Tre"]],wel.meat).replace('class="seg"','class="seg wide"')+'</div>'}
  else{var cfg=window.CSCSync&&CSCSync.configured();h+='<span class="wbig" aria-hidden="true"><svg viewBox="0 0 24 24"><circle cx="8" cy="8" r="3.5"/><circle cx="16.5" cy="9" r="3"/><path d="M2 20c.5-4 3-6 6-6s5.5 2 6 6M13 15c1-1.2 2.2-1.8 3.5-1.8 2.6 0 4.6 2 5 5.8"/></svg></span><h1 id="welt">Insieme, sullo stesso menù</h1>'+
    (cfg?'<p class="lead">Con un account il menù, la spesa e il frigo sono gli stessi sul tuo telefono e su quello dell\'altra persona. Le spunte della spesa si aggiornano mentre siete al supermercato.</p><div class="stack" style="gap:10px"><button class="btn p big" data-act="wend" data-v="signup">Crea un account</button><button class="btn big" data-act="wend" data-v="login">Ho già un account</button><button class="btn g" data-act="wend" data-v="local">Prova senza account, solo su questo telefono</button></div><p class="small muted" style="margin:0">Nessuna pubblicità e nessun dato venduto. Leggi la <a href="privacy.html" target="_blank" rel="noopener">privacy</a>.</p>':
     '<p class="lead">Tutto resta su questo telefono, anche senza rete.</p><button class="btn p big" data-act="wend" data-v="local">Inizia</button>')}
  h+='<div class="wfoot"><span class="dots" aria-label="Passo '+(st+1)+' di '+n+'">'+[0,1,2].map(function(i){return'<i'+(i===st?' class="on"':"")+'></i>'}).join("")+'</span>'+(st<2?'<span class="row"><button class="btn g sm" data-act="wskip">Salta</button><button class="btn p" data-act="wnext">'+(st===0?"Cominciamo":"Avanti")+'</button></span>':'<button class="btn g sm" data-act="wback">Indietro</button>')+'</div>';
  return h+'</div></div>'}
function renderWelcome(){var el=$("#welcome");if(!el){el=document.createElement("div");el.id="welcome";document.body.appendChild(el)}
  if(!wel){el.innerHTML="";if(!$("#auth .auth")&&!ov&&!cm)document.body.classList.remove("lock");return}
  document.body.classList.add("lock");el.innerHTML=welcomeHtml();var f=el.querySelector(".in");animIn(f);var t=el.querySelector("h1");if(t){t.setAttribute("tabindex","-1");t.focus({preventScroll:true})}}
function welcomeStart(){wel={step:0,yes:[],no:[],meat:PR().meat==null?1:PR().meat};renderWelcome()}
function welcomeEnd(how){var P=PR(),ch=wel&&(wel.yes.length||wel.no.length||wel.meat!==P.meat);
  if(ch){P.yes=wel.yes.slice();P.no=wel.no.slice();P.meat=wel.meat;state.prefs=clone(P);gen();touch()}
  wel=null;try{localStorage.setItem(WK,"1")}catch(e){}renderWelcome();renderAll();
  var cfg=window.CSCSync&&CSCSync.configured();if(!cfg)return;
  if(how!=="local"&&!$("#auth .auth"))CSCSync.showLogin();
  var b=$('#auth [data-auth="'+(how==="signup"?"tosignup":how==="local"?"local":"tologin")+'"]');if(b)b.click()}

function renderOv(){
  var el=$("#ov");
  if(cm){renderCM();return}
  if(!ov){el.innerHTML="";document.body.classList.remove("lock");return}
  document.body.classList.add("lock");
  var h="";
  if(ov.type==="pick"){
    h='<div class="row sb"><h2 style="margin:0">Scegli '+(ov.k==="l"?"il pranzo di ":"la cena di ")+DAYS[dateOfDinner(ov.i+(ov.k==="l"?1:0)).getDay()]+'</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><input type="text" id="pq" placeholder="Cerca" data-inp="pq" value="'+esc(ov.q||"")+'"><ul class="list" id="pl">'+pickList()+'</ul>'}
  else if(ov.type==="recipe"){
    var r=recipe(ov.rid),rph=photoGet("r:"+r.id);
    h=coverHtml(r,rph)+'<div class="row"><label class="btn sm" style="cursor:pointer">'+(rph?"Cambia foto":"Aggiungi una foto")+'<input type="file" id="rcphoto" data-rid="'+esc(r.id)+'" accept="image/*" style="display:none"></label>'+(rph?'<button class="btn sm g" data-act="rcphotodel" data-rid="'+esc(r.id)+'">Togli foto</button>':"")+'</div><div class="row">'+tagsHtml(r)+'<span class="pill">'+r.t+' min</span><span class="pill">≈ '+eur(rcost(r))+'</span></div>'+recipeMeta(r)+'<h3>Ingredienti per 2</h3>'+ingrHtml(r)+'<p class="hint" style="margin:0">Olio, sale, pepe, aglio e spezie base si danno per già in casa.</p><h3>Passi</h3><ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px">'+r.steps.map(function(s){return'<li>'+esc(s.x)+(s.m?' <span class="pill">'+s.m+' min</span>':"")+'</li>'}).join("")+'</ol><button class="btn p big" data-act="cook" data-rid="'+r.id+'">Cucina ora</button><button class="btn sm" data-act="rshare" data-rid="'+r.id+'">Condividi con un link</button>'+diaryHtml(r)+(r.custom?'<div class="row"><button class="btn sm" data-act="editrecipe" data-rid="'+r.id+'">Modifica</button><button class="btn sm g" data-act="delrecipe" data-rid="'+r.id+'">'+(ov.confirmDel?"Conferma: elimina":"Elimina")+'</button></div>':r.ro?'<p class="hint ro" style="margin:0">Ricetta di '+esc(r.owner)+': la puoi usare nel menù e darle il tuo voto, ma la modifica solo lei.</p><div class="row"><button class="btn sm" data-act="copyrecipe" data-rid="'+r.id+'">Fanne una copia tua da modificare</button></div>':"")}
  else if(ov.type==="edit"){h=editHtml()}
  else if(ov.type==="col"){var oc=ov.id?colById(ov.id):null;
    h='<div class="row sb"><h2 style="margin:0">'+(oc?"Rinomina la raccolta":"Nuova raccolta")+'</h2><button class="btn sm" data-act="closeov">Annulla</button></div><form data-form="col" class="stack"><label class="f">Nome<input type="text" name="n" required maxlength="40" value="'+esc(oc?oc.n:"")+'" placeholder="es. Cene veloci, Per ospiti, Da fare in inverno"></label>'+(ov.rid&&!oc?'<p class="small muted" style="margin:0">Ci metto dentro anche '+esc((recipe(ov.rid)||{}).name||"")+'.</p>':"")+'<button class="btn p big" type="submit">Salva</button></form>'}
  else if(ov.type==="rate"){
    var rr=recipe(ov.rid);
    h='<div class="row sb"><h2 style="margin:0">Com\'è andata?</h2><button class="btn sm" data-act="closeov">'+(ov.back?"Annulla":"Salta")+'</button></div><p class="muted" style="margin:0">'+(rr?esc(rr.name):"")+'</p>'+
      '<div class="stars" role="group" aria-label="Voto">'+[1,2,3,4,5].map(function(n){return'<button type="button" class="star'+(n<=ov.star?" on":"")+'" data-act="rstar" data-v="'+n+'" aria-label="'+n+' su 5" aria-pressed="'+(n===ov.star)+'">'+(n<=ov.star?"★":"☆")+'</button>'}).join("")+'</div>'+
      '<label class="f">Una nota (facoltativa)<input type="text" id="rnote" value="'+esc(ov.note)+'" placeholder="es. meno sale, bene con più limone"></label>'+
      (ov.photo?'<img class="ph" alt="Foto del piatto" src="'+ov.photo+'">':"")+
      '<div class="row"><label class="btn sm" style="cursor:pointer">'+(ov.photo?"Cambia foto":"Aggiungi foto")+'<input type="file" id="rphoto" accept="image/*" style="display:none"></label>'+(ov.photo?'<button class="btn sm g" data-act="rphotodel">Togli foto</button>':"")+'</div>'+
      '<p class="hint" style="margin:0">'+(online()?"Le foto si salvano online: le vede anche chi è in casa con te.":"Le foto restano su questo dispositivo: non finiscono nel backup.")+'</p><button class="btn p big" data-act="rsave">Salva</button>'+(ov.key.split("|")[1].charAt(0)==="x"&&state.memories[ov.key]?'<button class="btn sm g" data-act="rdel">Togli dal diario</button>':"")}
  else if(ov.type==="sharelink"){
    h='<div class="row sb"><h2 style="margin:0">Condividi la ricetta</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><p class="small muted" style="margin:0">Copia questo link e mandalo a chi vuoi: aprendolo vede '+esc(ov.title)+' e può salvarla tra le sue.</p><textarea id="slurl" rows="4" readonly style="font-size:13px">'+esc(ov.url)+'</textarea><button type="button" class="btn p" data-act="slsel">Copia il link</button>'}
  else if(ov.type==="shared"){var sr=ov.r;
    h='<div class="row sb"><h2 style="margin:0">'+esc(sr.name)+'</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><p class="small muted" style="margin:0">Ricetta arrivata con un link. Se ti piace, salvala tra le tue.</p><div class="row"><span class="pill">'+sr.t+' min</span><span class="pill">≈ '+eur(rcost(sr))+'</span></div><h3>Ingredienti per 2</h3>'+ingrHtml(sr)+'<h3>Passi</h3><ol style="margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px">'+sr.steps.map(function(x){return'<li>'+esc(x.x)+(x.m?' <span class="pill">'+x.m+' min</span>':"")+'</li>'}).join("")+'</ol><button class="btn p big" data-act="savshared">Salva tra le mie ricette</button>'}
  else if(ov.type==="anno"){h=yearHtml()}
  else if(ov.type==="rcpt"){var nsel=ov.items.filter(function(x){return x.on}).length;var nprice=ov.items.filter(function(x){return rcUnit(x)>0}).length;
    h='<div class="row sb"><h2 style="margin:0">'+(ov.prod?"Dalle foto":"Dallo scontrino")+'</h2><button class="btn sm" data-act="closeov">Annulla</button></div>'+(ov.note?'<p class="small muted" style="margin:0">'+esc(ov.note)+'</p>':"")+(ov.items.length?'<p class="small muted" style="margin:0">Togli la spunta a quello che non va in frigo e correggi i nomi se serve.</p><ul class="list">'+ov.items.map(function(x,k){return'<li style="flex-wrap:wrap"><input type="checkbox" class="rck" data-chg="rcon" data-i="'+k+'"'+(x.on?" checked":"")+' aria-label="Metti in frigo"><input type="text" value="'+esc(x.n)+'" data-chg="rcname" data-i="'+k+'" aria-label="Nome" style="flex:1;min-width:0">'+
        (x.p>0?'<div class="row nowrap small muted" style="width:100%;padding-left:30px;gap:8px;align-items:center"><span class="mono" style="white-space:nowrap">'+eur(x.p)+'</span>'+(rcKnown(x)?'<input type="text" value="'+esc(x.q||"")+'" data-chg="rcq" data-i="'+k+'" placeholder="quanto?" aria-label="Quanto hai comprato" style="width:96px;padding:4px 8px">':"")+'<span id="rcu'+k+'">'+rcUnitLab(x)+'</span></div>':"")+(x.fq||x.exp?'<div class="small muted" style="width:100%;padding-left:30px">'+esc([x.fq,x.exp?"scade "+prettyDate(x.exp):""].filter(Boolean).join(" · "))+'</div>':"")+'</li>'}).join("")+'</ul>'+(ov.prod?"":'<p class="small muted" id="rcnp" style="margin:0">'+rcNpLab(nprice)+'</p>')+
      '<label class="tgl"><input type="checkbox" data-chg="rcshop"'+(ov.shop?" checked":"")+'><span>Spunta anche queste cose nella lista della spesa</span></label><button class="btn p big" data-act="rcsave"'+(nsel||nprice?"":" disabled")+'>'+rcBtnLab(nsel)+'</button>':'<p class="muted" style="margin:0">Non ho trovato righe con un prodotto e un prezzo. Prova con una foto più vicina e dritta, con lo scontrino ben steso.</p>')+
      (ov.raw?'<details><summary class="small muted" style="cursor:pointer;min-height:36px">Testo letto dalla foto</summary><pre class="ocr">'+esc(ov.raw)+'</pre></details>':"")}
  else if(ov.type==="quick"){h=quickHtml()}
  else if(ov.type==="now"){h=nowHtml()}
  else if(ov.type==="tonight"){h=tonightHtml()}
  else if(ov.type==="plan"){h=planHtml()}
  else if(ov.type==="ingr"){
    var r2=recipe(ov.rid);h='<div class="row sb"><h2 style="margin:0">Ingredienti</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><p class="muted" style="margin:0">'+esc(r2.name)+', per 2</p>'+ingrHtml(r2)}
  else if(ov.type==="log"){
    h='<div class="row sb"><h2 style="margin:0">Registra una spesa</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><form data-form="log" class="stack"><label class="f">Tipo<select name="k"><option value="spesa"'+(ov.kind==="spesa"?" selected":"")+'>Spesa al supermercato</option><option value="delivery"'+(ov.kind==="delivery"?" selected":"")+'>Delivery</option><option value="out"'+(ov.kind==="out"?" selected":"")+'>Cena fuori</option></select></label><label class="f">Nota (facoltativa)<input type="text" name="l" placeholder="es. Esselunga"></label><div class="row"><label class="f">Totale €<input type="text" class="n" name="t" inputmode="decimal" required></label><label class="f">Di cui buoni €<input type="text" class="n" name="b" inputmode="decimal" placeholder="0"></label></div><button class="btn p big" type="submit">Salva</button></form>'}
  var was=!!el.firstChild;el.innerHTML='<div class="ov"'+(ov.type==="edit"||ov.type==="rate"||ov.type==="col"||ov.type==="plan"?"":' data-act="closeov" data-bd="1"')+'><div class="sheet" role="dialog" aria-modal="true">'+h+'</div></div>';if(!was)animIn(el.firstChild)}
function b64u(t){return btoa(unescape(encodeURIComponent(t))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function unb64u(t){t=t.replace(/-/g,"+").replace(/_/g,"/");while(t.length%4)t+="=";return decodeURIComponent(escape(atob(t)))}
function shareUrl(r){var base=appBase();
  if(r.id.indexOf("c_")!==0)return base+"#ricetta="+encodeURIComponent(r.id);
  var o={n:r.name,t:r.t,b:r.base,g:r.tags,i:r.ings.map(function(g){return[g.n,g.q,g.u,g.a,g.p]}),s:r.steps.map(function(x){return x.m?[x.x,x.m]:[x.x]})};
  return base+"#r1="+b64u(JSON.stringify(o))}
function fromShared(t){try{var o=JSON.parse(unb64u(t));if(!o||!o.n||!Array.isArray(o.i)||!Array.isArray(o.s))return null;
  return{id:"c_"+uid(),name:String(o.n).slice(0,120),t:Math.max(5,Math.min(180,Number(o.t)||30)),base:["pasta","riso","zuppa","uova","altro"].indexOf(o.b)>-1?o.b:"altro",tags:(Array.isArray(o.g)?o.g:[]).filter(function(x){return TAGL[x]}),s:false,custom:true,
    ings:o.i.slice(0,60).map(function(g){return{n:String(g[0]||"").slice(0,80),q:Number(g[1])||0,u:String(g[2]||""),a:AISLES[g[3]]?g[3]:"X",p:Number(g[4])||.8,f:g[3]==="V"||g[3]==="C"}}).filter(function(g){return g.n}),
    steps:o.s.slice(0,40).map(function(x){return x[1]?{x:String(x[0]||""),m:Number(x[1])||0}:{x:String(x[0]||"")}}).filter(function(x){return x.x})}}catch(e){return null}}
function openFromHash(){var h="";try{h=location.hash.slice(1)}catch(e){}
  var m=/^ricetta=(.+)$/.exec(h),m1=/^r1=(.+)$/.exec(h);if(!m&&!m1)return false;
  try{history.replaceState(null,"",location.pathname+"#ricette")}catch(e){}
  tab="ricette";
  if(m){var r=recipe(decodeURIComponent(m[1]));if(r)ov={type:"recipe",rid:r.id};else toast("Questa ricetta non c'è più.")}
  else{var sr=fromShared(m1[1]);if(sr){ov={type:"shared",r:sr};document.body.classList.add("arrivo")}else toast("Il link della ricetta non si legge: forse è stato tagliato.")}
  renderMain();renderOv();return true}
function recipeMeta(r){
  var m=rmOf(r.id),st=rStat(r),h='<div class="stack rmeta">';
  h+='<div class="lab">Stato</div>'+seg("rst",[["","Nessuno"]].concat(STATI.map(function(x){return[x[0],(x[0]==="pref"?"♥ ":"")+x[1]]})),st,'data-rid="'+esc(r.id)+'"').replace('class="seg"','class="seg chips-seg"');
  if(ov.det){
    h+='<form data-form="rmeta" class="stack card in" data-rid="'+esc(r.id)+'">'+
      '<div class="row"><label class="f" style="width:110px">Porzioni<input type="text" class="n" name="pz" inputmode="numeric" value="'+esc(m.pz||"")+'" placeholder="2"></label><label class="f" style="flex:1;min-width:150px">Cucina o paese<input type="text" name="cu" value="'+esc(m.cu||"")+'" placeholder="es. Italia, Giappone"></label></div>'+
      '<label class="f">Fonte (link o libro)<input type="text" name="fo" value="'+esc(m.fo||"")+'" placeholder="https://... oppure Il cucchiaio d\'argento, p. 120" autocapitalize="off"></label>'+
      '<label class="f">Etichette, separate da virgole<input type="text" name="tg" value="'+esc(rTags(r).join(", "))+'" placeholder="es. per ospiti, inverno, veloce"></label>'+
      '<div class="lab">Caratteristiche</div><div class="chips">'+ATTR.map(function(a){var on=rAttrs(r).indexOf(a[0])>-1;return'<label class="chip ck"><input type="checkbox" name="at" value="'+a[0]+'"'+(on?" checked":"")+'>'+a[1]+'</label>'}).join("")+'</div>'+
      '<div class="row"><button class="btn p sm" type="submit">Salva dettagli</button><button class="btn sm g" type="button" data-act="rdet">Annulla</button></div></form>';
  }else{
    var pills=(Array.isArray(m.at)?m.at:[]).filter(function(a){return!(a==="veg"&&r.tags.indexOf("veg")>-1)}).map(function(a){return'<span class="pill">'+ATL[a]+'</span>'}).concat(rTags(r).map(function(t){return'<span class="pill own">#'+esc(t)+'</span>'}));
    if(m.cu)pills.push('<span class="pill">'+esc(m.cu)+'</span>');
    if(m.pz)pills.push('<span class="pill">'+esc(m.pz)+' porzioni</span>');
    h+='<div class="row" style="gap:6px">'+pills.join("")+'</div>';
    if(m.fo)h+='<p class="small" style="margin:0">Fonte: '+(/^https?:\/\//i.test(m.fo)?'<a href="'+esc(m.fo)+'" target="_blank" rel="noopener">'+esc(m.fo.replace(/^https?:\/\/(www\.)?/i,"").slice(0,48))+'</a>':esc(m.fo))+'</p>';
    h+='<div class="row"><button class="btn sm" data-act="rdet">Modifica dettagli</button></div>';
    h+='<div class="lab">Raccolte</div><div class="chips">'+state.cols.map(function(c){var on=c.rids.indexOf(r.id)>-1;return'<button type="button" class="chip" data-act="coltog" data-id="'+c.id+'" data-rid="'+esc(r.id)+'" data-s="'+(on?"yes":"n")+'" aria-pressed="'+on+'">'+(on?"✓ ":"")+esc(c.n)+'</button>'}).join("")+'<button type="button" class="chip" data-act="colnew" data-rid="'+esc(r.id)+'">+ Nuova raccolta</button></div>';
  }
  return h+'</div>'}
function diaryHtml(r){
  var d=diaryOf(r.id),av=avgStar(r.id),h='<section class="stack diary"><div class="row sb"><h3 style="margin:0">Diario</h3><button class="btn sm p" data-act="cooked" data-rid="'+esc(r.id)+'">L\'ho cucinata</button></div>';
  if(!d.length)return h+'<p class="small muted" style="margin:0">Quando la cucinate, segnatela qui con un voto e una nota: così vi ricordate com\'è venuta.</p></section>';
  h+='<p class="small muted" style="margin:0">Fatta '+(d.length===1?"una volta":d.length+" volte")+', l\'ultima il '+prettyDate(d[0].date)+(av?' · media ★ '+av.avg.toFixed(1).replace(".",","):"")+'</p><ul class="list">';
  h+=d.slice(0,12).map(function(e){return'<li><div class="g"><div><b>'+prettyDate(e.date)+'</b>'+(e.star?' <span style="color:var(--ticket)">'+stars(e.star)+'</span>':"")+'</div>'+(e.note?'<div class="small">'+esc(e.note)+'</div>':"")+'</div><button class="btn sm g" data-act="memedit" data-key="'+esc(e.key)+'" data-rid="'+esc(r.id)+'">'+(e.star||e.note?"Modifica":"Vota")+'</button></li>'}).join("");
  return h+'</ul></section>'}
function pickList(){
  var q=(ov.q||"").toLowerCase(),i=ov.i,kk=ov.k||"d",d=slotOf(kk,i),used={};
  state.week.dinners.forEach(function(x,j){if(!(kk==="d"&&j===i)&&x.rid)used[x.rid]=1});
  state.week.lunchPlan.forEach(function(x,j){if(!(kk==="l"&&j===i)&&x.mode==="cook"&&x.rid)used[x.rid]=1});
  var l=RECIPES.filter(function(r){return!q||r.name.toLowerCase().indexOf(q)>-1});
  return l.map(function(r){var b=bad(r),ok=r.t<=LIM[d.energy];
    return'<li><button class="link g" style="font-size:17px;flex:1;text-align:left" data-act="pickset" data-rid="'+r.id+'">'+esc(r.name)+'</button><div class="row" style="justify-content:flex-end">'+(r.custom?'<span class="pill tk">Tua</span>':r.ro?'<span class="pill of">di '+esc(r.owner)+'</span>':"")+(b?'<span class="pill warn">Evitata</span>':"")+(used[r.id]?'<span class="pill">Già in settimana</span>':"")+(!ok?'<span class="pill warn">Lunga per questa sera</span>':"")+'<span class="pill">'+r.t+' min</span></div></li>'}).join("")||'<li class="empty" style="display:block">Nessun risultato.</li>'}

/* ---------- Modalità cucina ---------- */
var ac=null,wl=null;
function audio(){try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();if(ac.state==="suspended")ac.resume()}catch(e){}}
function beep(){if(!ac)return;[0,.35,.7].forEach(function(t){try{var o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=.15;o.connect(g);g.connect(ac.destination);o.start(ac.currentTime+t);o.stop(ac.currentTime+t+.2)}catch(e){}});try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}}
function lock(){try{navigator.wakeLock&&navigator.wakeLock.request("screen").then(function(l){wl=l}).catch(function(){})}catch(e){}}
function unlock(){try{wl&&wl.release();wl=null}catch(e){}}
function tleft(t){return t.end?Math.max(0,Math.ceil((t.end-Date.now())/1000)):t.left}
function mmss(s){return pad(Math.floor(s/60))+":"+pad(s%60)}
function startCook(rid,kind){ov=null;var big=false;try{big=localStorage.getItem("cosasicena.cmbig")==="1"}catch(e){}cm={rid:rid,i:0,t:{},kind:kind==="l"?"l":"d",big:big,said:-1};audio();lock();renderOv()}
document.addEventListener("visibilitychange",function(){if(cm&&document.visibilityState==="visible")lock()});
/* Lettura ad alta voce (gratuita, voce del telefono) e comandi a voce dove il browser li offre. */
function canSpeak(){return!!window.speechSynthesis}
function SR(){return window.SpeechRecognition||window.webkitSpeechRecognition||null}
function sayStep(){if(!cm||!cm.voice||!canSpeak())return;var r=recipe(cm.rid);if(!r)return;try{speechSynthesis.cancel();var u=new SpeechSynthesisUtterance("Passo "+(cm.i+1)+". "+r.steps[cm.i].x);u.lang="it-IT";u.rate=.95;speechSynthesis.speak(u)}catch(e){}cm.said=cm.i}
var rec=null;
function listenOn(){var C=SR();if(!C||rec)return;try{rec=new C();rec.lang="it-IT";rec.continuous=true;rec.interimResults=false;
  rec.onresult=function(ev){var t=ev.results[ev.results.length-1][0].transcript.toLowerCase();if(!cm)return;var r=recipe(cm.rid),n=r.steps.length;
    if(/avanti|prossim|dopo|next/.test(t)){cm.i=Math.min(cm.i+1,n-1);renderCM()}else if(/indietro|prima|torna/.test(t)){cm.i=Math.max(0,cm.i-1);renderCM()}
    else if(/ripeti|rileggi|ancora/.test(t)){cm.said=-1;var v0=cm.voice;cm.voice=true;sayStep();cm.voice=v0}
    else if(/timer|via|parti|avvia/.test(t)){var tt=cm.t[cm.i];if(tt&&!tt.end){audio();tt.end=Date.now()+tt.left*1000;renderCM()}}};
  rec.onend=function(){if(cm&&cm.mic&&rec){try{rec.start()}catch(e){}}else rec=null};rec.onerror=function(){};rec.start()}catch(e){rec=null;if(cm)cm.mic=false;toast("I comandi a voce non sono disponibili qui.")}}
function listenOff(){if(rec){var r0=rec;rec=null;try{r0.stop()}catch(e){}}}
function doseHtml(x,r){
  var t=esc(x),used={};
  r.ings.forEach(function(g){var w=g.n.split(" ")[0].toLowerCase();if(w.length<4||used[w])return;
    var re=new RegExp("(^|[^a-zà-ù])("+w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"[a-zà-ù]*)","i");
    if(re.test(t)){used[w]=1;var q=fmtQ(g.q,g.u);t=t.replace(re,function(m,p,word){return p+'<mark>'+word+(q?' <small>'+esc(q)+'</small>':"")+'</mark>'})}});
  return t}
function ringPct(t,tot){return tot?Math.round(tleft(t)/tot*1000)/10:0}
function renderCM(keepAsk){
  var r=recipe(cm.rid),n=r.steps.length,s=r.steps[cm.i],el=$("#ov"),h="",ask=!!cm.ask;if(!keepAsk)cm.ask=false;
  document.body.classList.add("lock");
  var tm=null;if(s.m){tm=cm.t[cm.i]||(cm.t[cm.i]={left:s.m*60,end:null,done:false})}
  var runs=Object.keys(cm.t).filter(function(k){var t=cm.t[k];return Number(k)!==cm.i&&(t.end||t.done||t.left<r.steps[k].m*60)}).map(function(k){var t=cm.t[k],lab="Passo "+(Number(k)+1);
    return t.done?'<button type="button" class="tb done" data-act="cmgo" data-v="'+k+'"><small>'+lab+'</small><b>Scaduto</b></button>':'<button type="button" class="tb'+(t.end?"":" pz")+'" data-act="cmgo" data-v="'+k+'"><small>'+lab+(t.end?"":" · in pausa")+'</small><b data-tm="'+k+'">'+mmss(tleft(t))+'</b></button>'}).join("");
  h='<div class="cm'+(cm.big?" big":"")+'"><div class="in">'+(runs?'<div class="tbar" role="status" aria-label="Altri timer">'+runs+'</div>':"")+'<div class="row sb"><div><div class="lab">Passo '+(cm.i+1)+' di '+n+'</div><h3>'+esc(r.name)+'</h3></div><button class="btn sm'+(ask?" p":"")+'" data-act="cmexit">'+(ask?"Ferma i timer ed esci":"Esci")+'</button></div>'+
   '<div class="prog">'+r.steps.map(function(x,k){return'<i class="'+(k<=cm.i?"on":"")+'"></i>'}).join("")+'</div>'+
   '<div class="row cmtools"><button class="btn sm'+(cm.big?" p":"")+'" data-act="cmbig" aria-pressed="'+!!cm.big+'">Testo grande</button>'+(canSpeak()?'<button class="btn sm'+(cm.voice?" p":"")+'" data-act="cmvoice" aria-pressed="'+!!cm.voice+'">Leggi ad alta voce</button>':"")+(SR()?'<button class="btn sm'+(cm.mic?" p":"")+'" data-act="cmmic" aria-pressed="'+!!cm.mic+'">Comandi a voce</button>':"")+'</div>'+(cm.mic?'<p class="hint" style="margin:0">Di\' "avanti", "indietro", "ripeti" o "via il timer".</p>':"")+
   '<button type="button" class="stepx" data-act="cmtap" style="margin:8px 0">'+doseHtml(s.x,r)+'</button>'+(cm.i<n-1?'<p class="hint" style="margin:-6px 0 0">Tocca il testo per andare avanti.</p>':"");
  if(tm){var done=tm.done;
    h+='<div class="timer'+(done?" done":"")+'"><div class="tring" data-ring="'+cm.i+'" style="--p:'+ringPct(tm,s.m*60)+'%"><i class="big-time" data-tm="'+cm.i+'">'+mmss(tleft(tm))+'</i></div><div class="stack" style="flex:1">'+(done?'<b style="color:var(--warn)">Tempo scaduto</b>':"")+'<button class="btn p" data-act="cmtimer">'+(tm.end?"Pausa":"Avvia timer")+'</button><button class="btn" data-act="cmreset">Da capo</button></div></div>'}
  if(cm.ing)h+='<div class="card">'+ingrHtml(r)+'</div>';
  if(cm.all)h+='<div class="card"><ol class="steps">'+r.steps.map(function(x,k){return'<li><button type="button" class="rowbtn'+(k===cm.i?" on":"")+'" data-act="cmgo" data-v="'+k+'"><span class="pill">'+(k+1)+'</span><span class="g">'+esc(x.x)+'</span></button></li>'}).join("")+'</ol></div>';
  h+='<div style="flex:1"></div><div class="row"><button class="btn" data-act="cming">'+(cm.ing?"Nascondi ingredienti":"Ingredienti")+'</button><button class="btn" data-act="cmall">'+(cm.all?"Nascondi i passi":"Tutti i passi")+'</button></div><div class="row" style="flex-wrap:nowrap"><button class="btn big" style="flex:1" data-act="cmprev"'+(cm.i===0?" disabled":"")+'>Indietro</button>'+(cm.i<n-1?'<button class="btn p big" style="flex:2" data-act="cmnext">Avanti</button>':'<button class="btn p big" style="flex:2" data-act="cmdone">Finito, buon appetito</button>')+'</div></div></div>';
  el.innerHTML=h;if(cm.voice&&cm.said!==cm.i)sayStep()}
setInterval(function(){
  if(!cm)return;var fin=false;
  Object.keys(cm.t).forEach(function(k){var t=cm.t[k];
    if(t.end){var l=tleft(t);if(l<=0){t.end=null;t.left=0;t.done=true;fin=true}
      else{document.querySelectorAll('[data-tm="'+k+'"]').forEach(function(e){e.textContent=mmss(l)});var rr=recipe(cm.rid),rg=document.querySelector('[data-ring="'+k+'"]');if(rg&&rr)rg.style.setProperty("--p",ringPct(t,rr.steps[k].m*60)+"%")}}});
  if(fin){beep();renderCM()}},500);

/* ---------- Comodità: pulsante +, spesa a voce, cosa cucino adesso, piano con anteprima, scorciatoie ---------- */
function quickAisle(n){n=String(n||"");if(/passata|pelati|polpa|pasta|riso|farina|olio|aceto|sale|zucchero|caffè|biscott|ceci|lenticch|fagioli|cereali|marmellat|tè\b|tisan/i.test(n))return"D";for(var i=0;i<AK.length;i++)if(AK[i][1].test(n))return AK[i][0];return"X"}
function splitSay(t){
  t=String(t||"").replace(/^\s*(ehi siri,?\s*)?(aggiungi(mi)?|metti|compra(re)?|prendi|ricordami di comprare|mi serve|mi servono|serve|servono)\s+(alla spesa|nella lista|in lista)?\s*/i,"").replace(/\s+(alla spesa|nella lista( della spesa)?|in lista)\s*$/i,"");
  return t.split(/\s*(?:,|;|\n|\be poi\b|\bpoi\b|\banche\b|\be\b|\bed\b)\s*/i).map(function(x){return x.trim().replace(/[.!?]+$/,"").replace(/^(?:(?:il|lo|la|i|gli|le|un|uno|una|del|dello|della|dei|degli|delle)\s+|(?:l|un|dell)['’]\s*)/i,"")}).filter(function(x){return x.length>1}).slice(0,20)}
function curTrip(){var wd=new Date().getDay();return(wd>=3&&wd<=5)?2:1}
function addShop(t){var w=state.week,added=[];splitSay(t).forEach(function(n){var nl=n.toLowerCase();if(w.extras.some(function(e){return e.name.toLowerCase()===nl})||added.indexOf(nl)>-1)return;w.extras.push({id:uid(),name:cap1(n),price:0,trip:curTrip(),a:quickAisle(nl)});added.push(nl)});if(added.length)touch(true);return added}
function addFridge(t){var added=[];splitSay(t).forEach(function(n){var nl=n.toLowerCase();if(state.fridge.some(function(f){return f.n===nl})||added.indexOf(nl)>-1)return;state.fridge.push({id:uid(),n:nl,q:"",exp:""});added.push(nl)});if(added.length)touch();return added}
function aisleOrder(){var o=Array.isArray(state.aisles)?state.aisles.filter(function(a,i,arr){return AISLES[a]&&arr.indexOf(a)===i}):[];AORDER.forEach(function(a){if(o.indexOf(a)<0)o.push(a)});return o}
function aisleName(a){return a==="X"?"Colazione e altro":AISLES[a]}
var aislOpen=false;
function aisleEditor(){var o=aisleOrder();
  return'<details class="card" id="aisl"'+(aislOpen?" open":"")+'><summary style="cursor:pointer"><b>Ordine delle corsie</b> <span class="muted small">come nel tuo supermercato</span></summary><p class="hint" style="margin:8px 0">Metti i reparti nell\'ordine in cui li trovi entrando: la lista segue il tuo giro, così non torni indietro.</p><ul class="list">'+
    o.map(function(a,i){return'<li><span class="g">'+(i+1)+'. '+esc(aisleName(a))+'</span><button class="btn sm g" data-act="aismv" data-v="'+a+'" data-d="-1" aria-label="Sposta su '+esc(aisleName(a))+'"'+(i?"":" disabled")+'>Su</button><button class="btn sm g" data-act="aismv" data-v="'+a+'" data-d="1" aria-label="Sposta giù '+esc(aisleName(a))+'"'+(i<o.length-1?"":" disabled")+'>Giù</button></li>'}).join("")+'</ul>'+(Array.isArray(state.aisles)&&state.aisles.length?'<button class="btn sm g" data-act="aisreset">Ordine normale</button>':"")+'</details>'}
var MICSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';
function micBtn(id){return SR()?'<button type="button" class="btn mic" data-act="mic" data-v="'+id+'" aria-label="Detta" aria-pressed="false">'+MICSVG+'</button>':""}
var drec=null;
function micUi(on){document.querySelectorAll(".mic").forEach(function(b){b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))})}
function dictate(inp,done){var C=SR();
  if(drec){try{drec.stop()}catch(e){}return}
  if(!C||!inp){toast("Per dettare usa il microfono della tastiera.");if(inp)inp.focus();return}
  try{var r0=new C();drec=r0;r0.lang="it-IT";r0.interimResults=true;r0.continuous=false;
    r0.onresult=function(ev){var t="";for(var i=0;i<ev.results.length;i++)t+=ev.results[i][0].transcript;inp.value=t};
    r0.onend=function(){if(drec===r0)drec=null;micUi(false);if(inp.value.trim())done(inp.value)};
    r0.onerror=function(ev){if(ev&&(ev.error==="not-allowed"||ev.error==="service-not-allowed"))toast("Serve il permesso del microfono. Intanto puoi usare quello della tastiera.")};
    r0.start();micUi(true)}catch(e){drec=null;micUi(false);toast("La dettatura non parte qui: usa il microfono della tastiera.")}}
var QI={
  spesa:'<path d="M5 7h14l-1.5 11a2 2 0 0 1-2 1.7H8.5a2 2 0 0 1-2-1.7L5 7zM9 7a3 3 0 0 1 6 0"/>',
  frigo:'<rect x="6" y="3" width="12" height="18" rx="2.5"/><path d="M6 10h12M9 6v2M9 13v3"/>',
  ricetta:'<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5zM4 19a2 2 0 0 1 2-2h13M12 7v6M9 10h6"/>',
  adesso:'<path d="M3 11h14v3a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 12h4M8 4c-1 1.2 1 2.3 0 3.5M12 4c-1 1.2 1 2.3 0 3.5"/>'};
function qbtn(k,l){return'<button type="button" class="qb'+(ov.sec===k?" on":"")+'" data-act="qsec" data-v="'+k+'" aria-pressed="'+(ov.sec===k)+'"><svg viewBox="0 0 24 24" aria-hidden="true">'+QI[k]+'</svg><span>'+l+'</span></button>'}
function quickHtml(){var s=ov.sec||"",h='<div class="row sb"><h2 style="margin:0">Aggiungi al volo</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><div class="qgrid">'+qbtn("spesa","Alla spesa")+qbtn("frigo","Al frigo")+qbtn("ricetta","Una ricetta")+qbtn("adesso","Cosa cucino adesso?")+'</div>';
  if(s==="spesa")h+='<form data-form="qshop" class="stack"><label class="f" for="qsn">Cosa ti serve</label><div class="row nowrap"><input type="text" name="n" id="qsn" placeholder="es. latte, 2 limoni e pane" autocomplete="off" enterkeyhint="done" style="flex:1;min-width:0">'+micBtn("qsn")+'</div><button class="btn p" type="submit">Aggiungi alla spesa</button><p class="hint" style="margin:0">Anche più cose insieme, separate da virgole o da “e”.'+(SR()?" Col microfono le detti e si aggiungono da sole.":" Per dettare tocca il microfono della tastiera.")+'</p></form>';
  if(s==="frigo")h+='<form data-form="qfridge" class="stack"><label class="f" for="qfn">Cosa hai messo in frigo</label><div class="row nowrap"><input type="text" name="n" id="qfn" placeholder="es. spinaci, mozzarella" autocomplete="off" enterkeyhint="done" style="flex:1;min-width:0">'+micBtn("qfn")+'</div><button class="btn p" type="submit">Metti nel frigo</button></form><div class="row"><button class="btn" style="flex:1" data-act="qphoto" data-v="frrcpt">Foto scontrino</button><button class="btn" style="flex:1" data-act="qphoto" data-v="frprod">Foto prodotto</button></div>';
  if(ov.last)h+='<p class="small okline" role="status" style="margin:0">'+esc(ov.last)+'</p>';
  return h}
/* Cosa cucino adesso: tempo che hai, frigo, gusti, stagione, voti; niente piatti cucinati negli ultimi giorni. */
function nowPicks(lim,skip){var td=todayD(),recent={};
  Object.keys(state.cooked).forEach(function(k){if(dayDiff(k)>=-6){var c=state.cooked[k];if(c&&c.r)recent[c.r]=1}});
  return RECIPES.filter(function(r){return r.t<=lim&&!bad(r)&&!isArch(r)&&skip.indexOf(r.id)<0}).map(function(r){var a=avgStar(r.id);
    return{r:r,s:fridgeScore(r)*2+likes(r)+seasonW(r)+(rStat(r)==="pref"?1:0)+(a?(a.avg-3)*.5:0)-(recent[r.id]?3:0)+(td&&td.mode==="cook"&&td.rid===r.id?2.5:0)+Math.random()*.6}})
    .sort(function(a,b){return b.s-a.s}).slice(0,3).map(function(x){return x.r})}
function nowHtml(){var lim=ov.lim,picks=ov.picks,td=todayD(),wd=new Date().getDay();
  var h='<div class="row sb"><h2 style="margin:0">Cosa cucino adesso?</h2><button class="btn sm" data-act="closeov">Chiudi</button></div><div><span class="lab">Quanto tempo hai</span>'+seg("nowlim",[[15,"15 min"],[25,"25 min"],[45,"45 min"],[999,"Con calma"]],lim)+'</div>';
  if(!picks.length)return h+'<p class="muted" style="margin:0">Non trovo piatti in questo tempo con i vostri gusti. Prova con più tempo.</p>';
  h+='<ul class="list nowl">'+picks.map(function(r){var fr=r.ings.filter(function(i){return inFridge(i.n)}).map(function(i){return i.n}),miss=r.ings.filter(function(i){return(i.f||i.a==="L")&&!inFridge(i.n)}).map(function(i){return i.n});
    return'<li class="stack" style="align-items:stretch"><button type="button" class="rowbtn" data-act="recipe" data-rid="'+r.id+'">'+artOf(r,"sm")+'<span class="g"><span class="nm">'+esc(r.name)+'</span><span class="muted small">'+r.t+' min'+(td&&td.mode==="cook"&&td.rid===r.id?" · è già la cena di stasera":"")+'</span></span></button>'+
      (fr.length?'<span class="small">Dal frigo: '+esc(fr.slice(0,5).join(", "))+'</span>':"")+(miss.length?'<span class="small muted">Da avere: '+esc(miss.slice(0,4).join(", "))+(miss.length>4?"…":"")+'</span>':"")+
      '<div class="row"><button class="btn p sm" data-act="cook" data-rid="'+r.id+'">Cucina ora</button>'+(wd<=4&&!(td.mode==="cook"&&td.rid===r.id)?'<button class="btn sm" data-act="nowset" data-rid="'+r.id+'">Mettila stasera</button>':"")+'</div></li>'}).join("")+'</ul><button class="btn g" data-act="nowmore">Altre idee</button>';
  return h}
function openNow(){var hr=new Date().getHours(),p=state.dinnerTime.split(":").map(Number),left=(p[0]*60+p[1])-(hr*60+new Date().getMinutes());
  var lim=left<=20?15:left<=40?25:45;ov={type:"now",lim:lim,skip:[]};ov.picks=nowPicks(lim,[]);renderOv()}
/* Stasera: la risposta a “Cosa si cena stasera?” (da Siri o dal link #stasera). */
function tonightHtml(){var td=todayD(),r=td&&td.mode==="cook"?recipe(td.rid):null,h='<div class="row sb"><span class="lab">Stasera</span><button class="btn sm" data-act="closeov">Chiudi</button></div>';
  if(r)return h+'<div class="mini">'+artOf(r,"sm")+'<div class="t"><h2 style="margin:0">'+esc(r.name)+'</h2><span class="muted">'+r.t+' min · cena alle '+esc(state.dinnerTime)+(td.who&&whoName(td.who)?" · "+(td.who==="both"?"insieme":td.who===meId()?"cucini tu":"cucina "+esc(whoName(td.who))):"")+'</span></div></div><div><div class="lab">Inizia alle</div><div class="big-time">'+startTime(r)+'</div></div><div class="row"><button class="btn p" data-act="cook" data-rid="'+r.id+'">Cucina ora</button><button class="btn" data-act="ingr" data-rid="'+r.id+'">Ingredienti</button><button class="btn g" data-act="tswap">Cambia piatto</button></div>';
  return h+'<h2 style="margin:0">'+(td&&td.mode!=="cook"?(td.mode==="out"?"Stasera si mangia fuori.":"Stasera si ordina."):"Stasera non c'è una cena in programma.")+'</h2><button class="btn p" data-act="qsec" data-v="adesso">Cosa cucino adesso?</button>'}
/* Piano della settimana con anteprima: si blocca quello che piace, si rimescola il resto, poi si conferma. */
function openPlan(){ov={type:"plan",bk:clone(state.week.dinners),lock:{}};renderOv()}
function planHtml(){var w=state.week,cost=0,meat=0,out=0,cap=weeklyCap(),h='<div class="row sb"><h2 style="margin:0">La settimana da '+esc(dlabel(dateOfDinner(0)).toLowerCase())+'</h2><button class="btn sm" data-act="closeov">Annulla</button></div><p class="small muted" style="margin:0">Blocca col lucchetto i piatti che ti vanno bene e rimescola gli altri. Quando ti piace, conferma: la spesa si prepara da sola.</p><ul class="list plan">';
  w.dinners.forEach(function(d,i){var r=d.mode==="cook"?recipe(d.rid):null,lk=!!ov.lock[i];if(d.mode!=="cook")out++;if(r){cost+=rcost(r);if(isMP(r))meat++}
    h+='<li><span class="pday">'+DAYS[dateOfDinner(i).getDay()].slice(0,3)+'</span><span class="g">'+(d.mode!=="cook"?'<span class="muted">'+(d.mode==="out"?"Fuori":"Delivery")+'</span>':r?'<button type="button" class="link" data-act="recipe" data-rid="'+r.id+'">'+esc(r.name)+'</button><span class="muted small"> '+r.t+' min'+(isMP(r)?" · "+(r.tags.indexOf("pesce")>-1?"pesce":"carne"):"")+'</span>':'<span class="muted">Da scegliere</span>')+'</span>'+
      (d.mode==="cook"?'<button class="btn sm lk'+(lk?" p":"")+'" data-act="planlock" data-i="'+i+'" aria-pressed="'+lk+'" aria-label="'+(lk?"Sblocca":"Blocca")+' '+DAYS[dateOfDinner(i).getDay()]+'"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="'+(lk?"M8 11V8a4 4 0 0 1 8 0v3":"M8 11V8a4 4 0 0 1 7.5-2")+'"/></svg></button><button class="btn sm" data-act="planswap" data-i="'+i+'"'+(lk?" disabled":"")+'>Cambia</button>':'<button class="btn sm g" data-act="planmode" data-i="'+i+'">Cucino</button>')+'</li>'});
  h+='</ul><div class="row"><span class="pill">≈ '+eur(cost)+' su '+eur(cap)+'</span><span class="pill tk">Carne o pesce '+meat+'</span>'+(out?'<span class="pill">Fuori '+out+'</span>':"")+'</div>'+
    '<div class="row"><button class="btn" data-act="planroll" style="flex:1">Rimescola i non bloccati</button></div><button class="btn p big" data-act="planok">Conferma e prepara la spesa</button>';
  return h}
function planRoll(){var w=state.week,idx=[];w.dinners.forEach(function(d,i){if(d.mode==="cook"&&!ov.lock[i]){d.rid=null;idx.push(i)}});idx.forEach(function(i){swapOne(i,"d")})}
/* Scorciatoie per iPhone: Condividi, Siri e Comandi Rapidi aprono l'app con un link. */
/* Nell'app per iPhone/Android l'indirizzo è capacitor://localhost: i link da mandare agli altri devono puntare al sito. */
var PUBLIC_URL="https://neneee12.github.io/cosa-si-cena/";
function isNativeApp(){try{var C=window.Capacitor;return!!(C&&C.isNativePlatform&&C.isNativePlatform())}catch(e){return false}}
function appBase(){return isNativeApp()||!/^https?:$/.test(location.protocol)?PUBLIC_URL:location.origin+location.pathname}
function shareLink(title,url){
  function copy(){if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(function(){toast("Link copiato: incollalo dove vuoi.")},show);else show()}
  function show(){ov={type:"sharelink",title:title,url:url,back:ov&&ov.type==="recipe"?ov.rid:null};renderOv()}
  var C=window.Capacitor,SP=isNativeApp()&&C.Plugins&&C.Plugins.Share;
  if(SP&&SP.share){SP.share({title:title,text:"Ricetta: "+title,url:url,dialogTitle:"Condividi la ricetta"}).catch(function(e){if(!/cancel/i.test(String(e&&e.message||e)))copy()});return}
  if(navigator.share){navigator.share({title:title,text:"Ricetta: "+title,url:url}).catch(function(e){if(!e||e.name!=="AbortError")copy()});return}
  copy()}
function isAndroidApp(){return!!(window.CSCNativo&&CSCNativo.android)}
function viewShortcuts(){var b=appBase();if(isAndroidApp())return viewAndroid();
  function sc(t,say,steps,use){return'<section class="card stack"><h2 style="margin:0">'+t+'</h2>'+(say?'<p class="small muted" style="margin:0">'+say+'</p>':"")+'<ol class="steps">'+steps.map(function(s){return"<li>"+s+"</li>"}).join("")+'</ol>'+(use?'<p class="hint" style="margin:0">'+use+'</p>':"")+'</section>'}
  function cp(u){return'<span class="cpy"><code>'+esc(u)+'</code><button class="btn sm g" data-act="copy" data-v="'+esc(u)+'">Copia</button></span>'}
  return'<section class="card stack"><h2 style="margin:0">Scorciatoie e Siri</h2><p class="small muted" style="margin:0">Con l\'app Comandi Rapidi dell\'iPhone (è già installata) puoi salvare ricette da Safari e Instagram con Condividi, e chiedere a Siri la cena o aggiungere cose alla spesa. Ognuna si prepara una volta sola, in un paio di minuti.</p><p class="hint" style="margin:0">I comandi aprono l\'app in Safari: la prima volta entra con il tuo account anche lì, così vedi gli stessi dati.</p></section>'+
    sc("Salva una ricetta con Condividi","Da Safari, Instagram o qualsiasi app: Condividi → Salva in Cosa si cena.",[
      "Apri <b>Comandi Rapidi</b>, tocca <b>+</b> in alto e chiama il comando <b>Salva in Cosa si cena</b>.",
      "Tocca <b>ⓘ</b> in basso e attiva <b>Mostra nel foglio di condivisione</b>.",
      "Cerca e aggiungi l'azione <b>Codifica URL</b>: come testo scegli <b>Input comando rapido</b>.",
      "Aggiungi l'azione <b>Apri URL</b> e scrivi questo indirizzo, poi subito dopo inserisci la variabile <b>Testo codificato URL</b>:"+cp(b+"#importa=")],
      "Funziona con i link dei siti di ricette e anche con il testo copiato da Instagram.")+
    sc("“Ehi Siri, aggiungi alla spesa”","Detti quello che ti serve e finisce nella lista, nel reparto giusto.",[
      "In <b>Comandi Rapidi</b> tocca <b>+</b> e chiama il comando <b>Aggiungi alla spesa</b>.",
      "Aggiungi l'azione <b>Detta testo</b> (lingua: italiano).",
      "Aggiungi <b>Codifica URL</b> con il testo dettato.",
      "Aggiungi <b>Apri URL</b> con questo indirizzo seguito da <b>Testo codificato URL</b>:"+cp(b+"#aggiungi=")],
      "Poi dici: “Ehi Siri, aggiungi alla spesa”, e dopo: “latte, pane e due limoni”.")+
    sc("“Ehi Siri, cosa si cena stasera?”","Ti mostra il piatto di stasera e a che ora iniziare.",[
      "In <b>Comandi Rapidi</b> tocca <b>+</b> e chiama il comando <b>Cosa si cena stasera</b>.",
      "Aggiungi l'azione <b>Apri URL</b> con questo indirizzo:"+cp(b+"#stasera")],
      "Allo stesso modo: "+cp(b+"#adesso")+" per “Cosa cucino adesso?” e "+cp(b+"#piano")+" per preparare la settimana.")}
/* Nell'app Android: niente Comandi Rapidi, ci sono widget, notifiche, Condividi e le scorciatoie dell'icona. */
function viewAndroid(){var on=CSCNativo.notificheAccese();
  function sc(t,say,steps){return'<section class="card stack"><h2 style="margin:0">'+t+'</h2>'+(say?'<p class="small muted" style="margin:0">'+say+'</p>':"")+(steps?'<ol class="steps">'+steps.map(function(s){return"<li>"+s+"</li>"}).join("")+'</ol>':"")+'</section>'}
  return'<section class="card stack"><h2 style="margin:0">Notifiche</h2><p class="small muted" style="margin:0">'+(on?"Accese. Ti avviso nel pomeriggio con la cena di stasera, quando è ora di cominciare, la mattina se c'è da scongelare e il sabato per il menù nuovo. Seguono il menù da sole.":"Ti avviso nel pomeriggio con la cena di stasera, quando è ora di cominciare, la mattina se c'è da scongelare e il sabato per il menù nuovo.")+'</p><div class="row">'+(on?'<button class="btn sm" data-act="ntfoff">Spegni le notifiche</button>':'<button class="btn p" data-act="ics">Accendi le notifiche</button>')+'</div></section>'+
    sc("Widget sulla Home","La cena di stasera e l'ora per cominciare, sempre sotto gli occhi. Toccalo e si apre l'app su stasera.",[
      "Tieni premuto su uno spazio vuoto della schermata Home.","Tocca <b>Widget</b> e cerca <b>Cosa si cena</b>.","Trascinalo dove vuoi."])+
    sc("Salva una ricetta con Condividi","Da Chrome, Instagram, la Galleria o qualsiasi app: tocca <b>Condividi</b> e scegli <b>Cosa si cena</b>. Un link diventa una ricetta, il testo pure, una foto di un libro viene letta.",null)+
    sc("Scorciatoie dell'icona","Tieni premuta l'icona di Cosa si cena: trovi <b>Stasera</b>, <b>Aggiungi alla spesa</b>, <b>Cosa cucino adesso?</b> e <b>Prepara la settimana</b>. Puoi trascinarle sulla Home come icone a sé.",null)}
/* Link speciali: #importa=, #aggiungi=, #frigo=, #stasera, #adesso, #piano, #aggiungi (e ?url= / ?text= dalla condivisione su Android). */
function dec(s){try{return decodeURIComponent(s.replace(/\+/g," "))}catch(e){return s}}
function routeFromLink(){var h="",q="";try{h=location.hash.slice(1);q=location.search}catch(e){}
  var m=/^(importa|aggiungi|frigo)=([\s\S]*)$/.exec(h),go=null,val="";
  if(m){go=m[1];val=dec(m[2])}
  else if(h==="stasera"||h==="adesso"||h==="piano"||h==="aggiungi")go=h;
  else if(q){var sp=new URLSearchParams(q),su=sp.get("url")||"",stx=sp.get("text")||"";if(su||stx){go="importa";val=su||stx;if(su&&stx&&stx.indexOf(su)<0)val=su}}
  if(!go)return false;
  if(go==="importa"){tab="ricette"}else if(go==="aggiungi"&&val||go==="frigo"){tab="spesa";shopSec=go==="frigo"?"frigo":"lista"}else if(go==="piano"){tab="settimana"}else tab="oggi";
  try{history.replaceState(null,"",location.pathname+"#"+tab)}catch(e){}
  renderMain();
  if(go==="importa"){ov={type:"edit",id:null,err:""};renderOv();var url=/https?:\/\/[^\s"'<>]+/i.exec(val);
    setTimeout(function(){if(url&&!/instagram\.com|tiktok\.com|facebook\.com/i.test(url[0])&&online()){var il=$("#implink");if(il)il.value=url[0];importLink(url[0])}
      else{var tx=$("#imp"),rest=url?val.replace(url[0],""):val;if(tx){if(rest.replace(/\s/g,"").length>40){tx.value=val;runFree()}else{var il2=$("#implink");if(il2&&url)il2.value=url[0];impTab(url&&!online()?"testo":"foto");var st=$("#impst");if(st)st.textContent=url&&!online()?"Per leggere i siti entra con il tuo account (scheda Tu).":"Da Instagram e TikTok arriva solo il link: apri il post, fai uno screenshot della didascalia (anche più di uno, se è lunga) e aprilo qui."}}}},60)}
  else if(go==="aggiungi"&&val){var ad=addShop(val);renderMain();toast(ad.length?"In lista: "+ad.join(", "):"Era già tutto in lista.")}
  else if(go==="frigo"&&val){var af=addFridge(val);shopSec="frigo";renderMain();toast(af.length?"Nel frigo: "+af.join(", "):"Era già tutto nel frigo.")}
  else if(go==="aggiungi"){ov={type:"quick",sec:"spesa"};renderOv();setTimeout(function(){var i=$("#qsn");if(i)i.focus()},80)}
  else if(go==="stasera"){ov={type:"tonight"};renderOv()}
  else if(go==="adesso")openNow();
  else if(go==="piano")openPlan();
  return true}

/* ---------- Eventi ---------- */
function curDinner(i){return state.week.dinners[i]}
document.addEventListener("change",function(e){
  if(e.target&&e.target.id==="rphoto"&&e.target.files&&e.target.files[0]&&ov&&ov.type==="rate"){var ff=e.target.files[0];e.target.value="";ov.note=($("#rnote")||{}).value||ov.note;
    resizeImage(ff,function(d){if(!ov||ov.type!=="rate")return;if(d){ov.photo=d;renderOv()}else toast("Non riesco a leggere questa foto.")});return}
  if(e.target&&e.target.id==="rcphoto"&&e.target.files&&e.target.files[0]&&ov&&ov.type==="recipe"){var fr2=e.target.files[0],prid=e.target.dataset.rid;e.target.value="";
    resizeImage(fr2,function(d){if(!d){toast("Non riesco a leggere questa foto.");return}if(!photoSet("r:"+prid,d))toast("La foto non entra: spazio finito su questo dispositivo.");touch();if(ov&&ov.type==="recipe")renderOv();renderMain()});return}
  if(e.target&&e.target.id==="impvid"&&e.target.files&&e.target.files[0]){var vf=e.target.files[0];e.target.value="";importVideo(vf);return}
  if(e.target&&e.target.id==="impocr"&&e.target.files&&e.target.files[0]){var fo=[].slice.call(e.target.files),over=fo.length>MAXFOTO,run=++ocrRun,lab;fo=fo.slice(0,MAXFOTO);lab=fotoSay("Leggo la foto",fo.length);e.target.value="";
    var isay=function(t){var s1=$("#impst");if(s1&&run===ocrRun)s1.textContent=t};
    isay(ocrReady()?lab(0,0):"Preparo il lettore (la prima volta scarica circa 6 MB, poi resta sul telefono)...");
    ocrMany(fo,function(k,x){if(x||k||ocrReady())isay(lab(k,x))}).then(function(ps){var tx=$("#imp");if(!tx||run!==ocrRun)return;
      var full=ps.filter(function(x){return x.t.replace(/\s/g,"").length>=20}),good=full.filter(function(x){return x.c>=55});
      if(!full.length){impTab("testo");$("#impst").textContent=(fo.length>1?"Nelle foto":"Nella foto")+" non vedo abbastanza testo. "+(nativeOcr()?RETAKE:LIVETXT);return}
      if(!good.length&&nativeOcr()){tx.value=joinPages(full.map(function(x){return x.t}));impTab("testo");$("#impst").textContent=(fo.length>1?"Queste foto si leggono":"Questa foto si legge")+" male. "+RETAKE+" Oppure correggi qui sotto quello che ho letto.";return}
      if(!good.length){tx.value="";impTab("testo");$("#impst").textContent="Non riesco a leggere bene "+(fo.length>1?"queste foto: forse sono scritte":"questa foto: forse è scritta")+" a mano. "+LIVETXT;tx.focus();return}
      impExtra=[fotoSkip(ps.filter(function(x){return good.indexOf(x)<0})),over?"Leggo al massimo "+MAXFOTO+" foto alla volta: le altre non le ho guardate.":""].filter(Boolean).join(" ");
      tx.value=good.length>1?joinPages(good.map(function(x){return x.t})):good[0].t.trim();runFree()}).catch(function(x){try{console.warn("ocr",x)}catch(z){}isay(x&&x.message||"Non riesco a leggere la foto.")});return}
  if(e.target&&e.target.id==="frrcpt"&&e.target.files&&e.target.files[0]){var fr3=[].slice.call(e.target.files),ro=fr3.length>MAXFOTO,rr=++ocrRun,rl;fr3=fr3.slice(0,MAXFOTO);rl=fotoSay(fr3.length>1?"Leggo la foto":"Leggo lo scontrino",fr3.length);e.target.value="";
    frSay(ocrReady()?rl(0,0):"Preparo il lettore (la prima volta scarica circa 6 MB, poi resta sul telefono)...");
    ocrMany(fr3,function(k,x){if(rr===ocrRun&&(x||k||ocrReady()))frSay(rl(k,x))},true).then(function(ps){if(rr!==ocrRun)return;
      /* La riga vuota tra una foto e l'altra evita di attaccare "2 X 0,89" al prodotto sbagliato. */
      var t=ps.map(function(x){return x.t}).join("\n\n"),bad=fr3.length>1?ps.filter(function(x){return!parseReceipt(x.t).length}):[];
      frSay([bad.length<ps.length?fotoSkip(bad):"",ro?"Leggo al massimo "+MAXFOTO+" foto alla volta.":""].filter(Boolean).join(" "));
      ov={type:"rcpt",raw:t,shop:true,note:frMsg,items:parseReceipt(t).map(function(x){return{n:x.n,on:true,p:x.p,q:x.q}})};renderOv()}).catch(function(x){if(rr===ocrRun)frSay(x.message||"Non riesco a leggere la foto.")});return}
  if(e.target&&e.target.id==="frprod"&&e.target.files&&e.target.files.length>1){var fps=[].slice.call(e.target.files,0,MAXFOTO),po=e.target.files.length>MAXFOTO,rp=++ocrRun,found=[],lost=[];e.target.value="";
    fps.reduce(function(pr,f,k){return pr.then(function(){if(rp!==ocrRun)return;frSay("Guardo la foto "+(k+1)+" di "+fps.length+"...");
      return readCode(f).then(function(code){return code?productByCode(code):null}).then(function(pd){if(!pd){lost.push(k+1);return}
        return ocrText(f).then(findExp,function(){return""}).then(function(ex){var same=found.filter(function(x){return x.n===pd.n})[0];if(same){if(!same.exp)same.exp=ex}else found.push({n:pd.n,on:true,p:0,q:"",fq:pd.q,exp:ex})})}).catch(function(){lost.push(k+1)})})},Promise.resolve())
      .then(function(){if(rp!==ocrRun)return;var msg=[lost.length?(lost.length===1?"Nella foto "+lost[0]:"Nelle foto "+lost.join(", "))+" non ho riconosciuto il prodotto: aggiungilo a mano.":"",po?"Guardo al massimo "+MAXFOTO+" foto alla volta.":""].filter(Boolean).join(" ");frSay(msg);
        if(found.length){ov={type:"rcpt",prod:true,raw:"",shop:true,note:msg,items:found};renderOv()}});return}
  if(e.target&&e.target.id==="frprod"&&e.target.files&&e.target.files[0]){var fp=e.target.files[0];e.target.value="";frSay("Cerco il codice a barre...");
    readCode(fp).then(function(code){
      if(!code){frSay("Non vedo il codice a barre. Fotografalo da vicino, dritto e a fuoco, oppure scrivi il nome qui sotto.");return}
      frSay("Codice "+code+": cerco il prodotto...");
      return productByCode(code).catch(function(){return null}).then(function(pr){
        var F=$('form[data-form="fridge"]');if(!F)return;
        if(!pr){frSay("Codice "+code+": il prodotto non è nell'archivio. Scrivi il nome qui sotto.");F.elements.n.focus();return}
        F.elements.n.value=pr.n;if(pr.q)F.elements.q.value=pr.q;
        frSay("Trovato: "+pr.n+(pr.b?" ("+pr.b+")":"")+". Cerco anche la scadenza sulla foto...");
        return ocrText(fp).then(function(t){var ex=findExp(t);if(ex)F.elements.e.value=ex;frSay("Trovato: "+pr.n+(pr.b?" ("+pr.b+")":"")+"."+(ex?" Scadenza letta: "+prettyDate(ex)+".":" La scadenza non si legge: se vuoi scrivila tu.")+" Controlla e premi Aggiungi.")})
          .catch(function(){frSay("Trovato: "+pr.n+". Controlla e premi Aggiungi.")})})
    }).catch(function(x){frSay(x.message||"Non riesco a leggere la foto.")});return}
  if(e.target&&e.target.id==="bkfile"&&e.target.files&&e.target.files[0]){var fr=new FileReader();fr.onload=function(){bkApply(String(fr.result))};fr.readAsText(e.target.files[0]);e.target.value=""}});
document.addEventListener("toggle",function(e){if(e.target&&e.target.id==="plist")priceOpen=e.target.open;if(e.target&&e.target.id==="aisl")aislOpen=e.target.open},true);
document.addEventListener("click",function(e){
  var lb=e.target.closest&&e.target.closest("label");if(lb&&lb.querySelector("#impocr,#impvid,#frrcpt,#frprod"))ocrWarm();
  var el=e.target.closest("[data-act]");if(!el)return;
  if(el.dataset.bd&&e.target!==el)return;
  var a=el.dataset.act,v=el.dataset.v,i=el.dataset.i!=null?Number(el.dataset.i):null,w=state.week;
  switch(a){
    case"tab":wipeAsk=false;goHash(v);if(tab==="oggi")selDay=null;try{location.hash=tab==="tu"?tuSec:v}catch(x){}renderMain();window.scrollTo(0,0);animIn($("#main"));break;
    case"tusec":wipeAsk=false;tuSec=v;try{location.hash=v}catch(x){}renderMain();break;
    case"day":selDay=Number(v);renderMain();window.scrollTo(0,0);break;
    case"trip":shopTrip=Number(v);renderMain();break;
    case"cmall":cm.all=!cm.all;renderCM();break;
    case"cmtap":if(cm){var nn=recipe(cm.rid).steps.length;if(cm.i<nn-1){cm.i++;renderCM()}}break;
    case"cmbig":cm.big=!cm.big;try{localStorage.setItem("cosasicena.cmbig",cm.big?"1":"0")}catch(x){}renderCM();break;
    case"cmvoice":cm.voice=!cm.voice;cm.said=-1;if(!cm.voice&&canSpeak())try{speechSynthesis.cancel()}catch(x){}renderCM();break;
    case"cmmic":cm.mic=!cm.mic;if(cm.mic)listenOn();else listenOff();renderCM();break;
    case"who":var dw=w.dinners[i];dw.who=dw.who===v?"":v;if(!dw.who)delete dw.who;touch();renderMain();break;
    case"ics":if(window.CSCNativo&&CSCNativo.notifiche){CSCNativo.attivaNotifiche();break}var tx0=icsText();if(!tx0){toast("Non ci sono cene da cucinare (da te) nei prossimi giorni.");break}
      var bl=new Blob([tx0],{type:"text/calendar"}),ua0=document.createElement("a");ua0.href=URL.createObjectURL(bl);ua0.download="cene-della-settimana.ics";document.body.appendChild(ua0);ua0.click();setTimeout(function(){URL.revokeObjectURL(ua0.href);ua0.remove()},2000);
      toast("Apri il file e tocca “Aggiungi tutto”: il calendario ti avvisa nel pomeriggio.");break;
    case"rshare":var rs0=recipe(el.dataset.rid);if(!rs0)break;shareLink(rs0.name,shareUrl(rs0));break;
    case"slsel":var sl=$("#slurl");if(sl){sl.focus();sl.select();try{sl.setSelectionRange(0,99999)}catch(z){}try{if(document.execCommand("copy"))toast("Link copiato.")}catch(z){}}break;
    case"savshared":document.body.classList.remove("arrivo");var nr0=clone(ov.r);state.custom.push(nr0);rmW(nr0.id).st="prova";syncCustom(state.custom);ov={type:"recipe",rid:nr0.id};touch();renderOv();renderMain();toast("Salvata tra le tue, come “Da provare”.");break;
    case"anno":ov={type:"anno",y:new Date().getFullYear()};renderOv();break;
    case"quick":ov={type:"quick",sec:""};renderOv();break;
    case"qsec":if(v==="ricetta"){ov={type:"edit",id:null,err:""};renderOv();break}if(v==="adesso"){openNow();break}ov={type:"quick",sec:v,last:""};renderOv();setTimeout(function(){var qi=$(v==="spesa"?"#qsn":"#qfn");if(qi)qi.focus()},60);break;
    case"qphoto":ov=null;renderOv();tab="spesa";shopSec="frigo";try{history.replaceState(null,"","#spesa")}catch(x){}renderMain();window.scrollTo(0,0);var qf=$("#"+v);if(qf)qf.click();break;
    case"mic":var mi=$("#"+v);dictate(mi,function(){var f0=mi&&mi.form;if(!f0)return;if(f0.requestSubmit)f0.requestSubmit();else f0.dispatchEvent(new Event("submit",{cancelable:true,bubbles:true}))});break;
    case"nowlim":ov.lim=Number(v);ov.skip=[];ov.picks=nowPicks(ov.lim,[]);renderOv();break;
    case"nowmore":ov.skip=ov.skip.concat(ov.picks.map(function(r){return r.id}));ov.picks=nowPicks(ov.lim,ov.skip);if(!ov.picks.length){ov.skip=[];ov.picks=nowPicks(ov.lim,[]);toast("Finite le idee: ricomincio dalle migliori.")}renderOv();break;
    case"nowset":var tdn=todayD();if(tdn){tdn.mode="cook";tdn.rid=el.dataset.rid;touch();renderMain();renderOv();toast("È la cena di stasera.")}break;
    case"tswap":var tdw=new Date().getDay();if(tdw<=4){if(!swapOne(tdw,"d"))toast("Non trovo altri piatti adatti.");touch();renderMain();renderOv()}break;
    case"plan":openPlan();break;
    case"planlock":ov.lock[i]=!ov.lock[i];renderOv();break;
    case"planswap":if(!swapOne(i,"d"))toast("Non trovo altri piatti adatti.");renderOv();break;
    case"planmode":w.dinners[i].mode="cook";if(!w.dinners[i].rid)swapOne(i,"d");renderOv();break;
    case"planroll":planRoll();renderOv();break;
    case"planok":if(JSON.stringify(ov.bk)!==JSON.stringify(w.dinners))w.checked={};w.ok=1;ov=null;tab="spesa";shopSec="lista";shopTrip=1;try{history.replaceState(null,"","#spesa")}catch(x){}touch();renderOv();renderMain();window.scrollTo(0,0);toast("Settimana pronta: ecco la spesa.");break;
    case"aismv":var ao=aisleOrder(),ai=ao.indexOf(v),aj=ai+Number(el.dataset.d);if(ai>-1&&aj>=0&&aj<ao.length){ao.splice(ai,1);ao.splice(aj,0,v);state.aisles=ao;touch();renderMain()}break;
    case"aisreset":delete state.aisles;touch();renderMain();break;
    case"ntfoff":if(window.CSCNativo)CSCNativo.spegniNotifiche();break;
    case"copy":if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(v).then(function(){toast("Copiato: incollalo nel comando.")},function(){prompt("Copia",v)});else prompt("Copia",v);break;
    case"scanhint":impTab("testo");if(ANDR){var sh0=$("#impst");if(sh0)sh0.textContent=LIVETXT+" Poi tocca Compila.";var ti0=$("#imp");if(ti0)ti0.scrollIntoView({block:"center"});break}var ti=$("#imp");if(ti){ti.scrollIntoView({block:"center"});ti.focus()}var sh=$("#impst");if(sh)sh.textContent="Ora tocca ancora la casella qui sopra e scegli “Scansiona testo” (l\'icona con le righe dentro un riquadro): inquadra il quaderno e premi Inserisci. Poi tocca Compila.";break;
    case"imptab":impTab(v);break;
    case"impagain":impTab("link");var il0=$("#implink");if(il0){il0.value="";il0.focus()}break;
    case"implink":importLink((($("#implink")||{}).value||"").trim());break;
    case"rcsave":document.querySelectorAll('[data-chg="rcname"]').forEach(function(x){var it=ov.items[Number(x.dataset.i)];if(it)it.n=x.value.trim().toLowerCase()});
      var add=ov.items.filter(function(x){return x.on&&x.n}),nadd=0,nck=0;
      add.forEach(function(x){if(!state.fridge.some(function(f){return f.n===x.n})){state.fridge.push({id:uid(),n:x.n,q:x.fq||"",exp:x.exp||""});nadd++}});
      if(ov.shop){buildList().trips.forEach(function(T){T.items.forEach(function(o){if(o.extra||w.checked[o.key])return;var on=o.n.toLowerCase(),w1=on.split(" ")[0];
        if(add.some(function(x){return x.n===on||(w1.length>=4&&(" "+x.n+" ").indexOf(" "+w1)>-1)})){w.checked[o.key]=meId()||1;nck++}})})}
      var npr=savePrices(ov.items);
      ov=null;touch();renderOv();renderMain();frSay("");toast((nadd||nck||!npr?"Nel frigo: "+nadd+(nadd===1?" cosa nuova":" cose nuove")+(nck?". Spuntate nella spesa: "+nck:"")+". ":"")+(npr?"Prezzi veri salvati: "+npr+".":""));break;
    case"annoy":ov.y=Number(v);renderOv();break;
    case"mode":var kk=el.dataset.k||"d",d=slotOf(kk,i);d.mode=v;if(v==="cook"&&!d.rid)swapOne(i,kk);touch();renderMain();break;
    case"energy":var k2=el.dataset.k||"d",d2=slotOf(k2,i);d2.energy=v;var r=recipe(d2.rid);if(d2.mode==="cook"&&(!r||r.t>LIM[v]))swapOne(i,k2);touch();renderMain();break;
    case"swap":var okS=swapOne(i,el.dataset.k||"d");touch();renderMain();if(!okS)alert_("Non trovo altri piatti adatti con i tuoi gusti.");break;
    case"gen":var okG=gen();w.checked={};touch();renderMain();if(!okG)alert_("Con questi gusti e queste serate non trovo abbastanza piatti. Prova a togliere qualcosa dagli ingredienti evitati.");window.scrollTo(0,0);break;
    case"clear":w.dinners.forEach(function(d){d.rid=null});w.checked={};touch();renderMain();break;
    case"pick":ov={type:"pick",i:i,k:el.dataset.k||"d",q:""};renderOv();break;
    case"pickset":var ps=slotOf(ov.k||"d",ov.i);ps.rid=el.dataset.rid;ps.mode="cook";ov=null;touch();renderOv();renderMain();break;
    case"closeov":document.body.classList.remove("arrivo");if(ov&&ov.type==="plan")w.dinners=ov.bk;if(ov&&ov.back&&(ov.type==="rate"||ov.type==="col"||ov.type==="sharelink")){ov={type:"recipe",rid:ov.back};renderOv();break}ov=null;renderOv();if(pending){var p=pending;pending=null;adopt(p.r);if(p.cb)p.cb()}break;
    case"recipe":ov={type:"recipe",rid:el.dataset.rid};renderOv();break;
    case"ingr":ov={type:"ingr",rid:el.dataset.rid};renderOv();break;
    case"cook":startCook(el.dataset.rid,el.dataset.k);break;
    case"cmnext":cm.i=Math.min(cm.i+1,recipe(cm.rid).steps.length-1);renderCM();break;
    case"cmprev":cm.i=Math.max(0,cm.i-1);renderCM();break;
    case"cmgo":cm.i=Number(v);cm.all=false;renderCM();break;
    case"cming":cm.ing=!cm.ing;renderCM();break;
    case"cmtimer":audio();var t=cm.t[cm.i];if(t.end){t.left=tleft(t);t.end=null}else{if(t.done){t.done=false;t.left=recipe(cm.rid).steps[cm.i].m*60}t.end=Date.now()+t.left*1000}renderCM();break;
    case"cmreset":cm.t[cm.i]={left:recipe(cm.rid).steps[cm.i].m*60,end:null,done:false};renderCM();break;
    case"cmexit":var act=Object.keys(cm.t).some(function(k){var t=cm.t[k];return t.end||t.done});if(act&&!cm.ask){cm.ask=true;renderCM(true);toast("Hai dei timer attivi: se esci si fermano. Premi di nuovo per uscire.");break}cm=null;unlock();listenOff();if(canSpeak())try{speechSynthesis.cancel()}catch(x){}renderOv();renderMain();break;
    case"markdone":var td=todayD();if(td){markCooked(iso(new Date()),td.rid,td.energy);renderMain();openRate(iso(new Date()),"d",td.rid)}break;
    case"lmark":var lw=new Date().getDay();if(lw>=1&&lw<=5)openRate(iso(new Date()),"l",state.week.lunchPlan[lw-1].rid);break;
    case"lgen":var nl=0;state.week.lunchPlan.forEach(function(x,j){if(x.mode==="cook"){swapOne(j,"l");nl++}});if(!nl)alert_("Imposta almeno un pranzo su Cucino, poi riprova.");else{touch();renderMain()}break;
    case"bfroll":var nB=bfRoll();touch();renderMain();if(nB===0)alert_("Hai già scelto tu tutte le colazioni.");break;
    case"shopsec":shopSec=v;renderMain();break;
    case"gofridge":tab="spesa";shopSec="frigo";try{location.hash="spesa"}catch(x){}renderMain();window.scrollTo(0,0);break;
    case"frdel":state.fridge=state.fridge.filter(function(f){return f.id!==el.dataset.id});touch();renderMain();break;
    case"colsel":colSel=v||"";colAsk=false;renderMain();break;
    case"colnew":ov={type:"col",rid:el.dataset.rid||null,back:ov&&ov.type==="recipe"?ov.rid:null};renderOv();setTimeout(function(){var i=$('form[data-form="col"] input');if(i)i.focus()},50);break;
    case"colren":ov={type:"col",id:colSel};renderOv();break;
    case"coldel":if(!colAsk){colAsk=true;renderMain();setTimeout(function(){if(colAsk){colAsk=false;if(tab==="ricette")renderMain()}},7000)}else{state.cols=state.cols.filter(function(c){return c.id!==colSel});colSel="";colAsk=false;touch();renderMain();toast("Raccolta eliminata. Le ricette restano.")}break;
    case"coltog":var tc=colById(el.dataset.id),tr=el.dataset.rid;if(tc){var ix=tc.rids.indexOf(tr);if(ix>-1)tc.rids.splice(ix,1);else tc.rids.push(tr);touch();renderOv();renderMain()}break;
    case"rcphotodel":photoSet("r:"+el.dataset.rid,null);touch();renderOv();renderMain();break;
    case"rsf":rsf=v;renderMain();break;
    case"rtf":rtf=v;renderMain();break;
    case"rst":var rmx=rmW(el.dataset.rid);if(v)rmx.st=v;else delete rmx.st;rmClean(el.dataset.rid);touch();renderOv();renderMain();break;
    case"rdet":ov.det=!ov.det;renderOv();break;
    case"cooked":openRate(iso(new Date()),"x:"+el.dataset.rid,el.dataset.rid);ov.back=el.dataset.rid;break;
    case"rdel":delete state.memories[ov.key];photoSet(ov.key,null);var bk2=ov.back;touch();ov=bk2?{type:"recipe",rid:bk2}:null;renderOv();renderMain();toast("Tolta dal diario.");break;
    case"rstar":ov.note=($("#rnote")||{}).value||"";ov.star=Number(v);renderOv();break;
    case"rphotodel":ov.note=($("#rnote")||{}).value||"";ov.photo="";renderOv();break;
    case"rsave":var rn=(($("#rnote")||{}).value||"").trim();if(ov.star||rn||ov.photo||ov.key.split("|")[1].charAt(0)==="x"){state.memories[ov.key]={r:ov.rid,star:ov.star,note:rn,at:Date.now()}}else delete state.memories[ov.key];
      var phok=photoSet(ov.key,ov.photo),bk=ov.back;touch();ov=bk?{type:"recipe",rid:bk}:null;renderOv();renderMain();toast(phok?"Salvato.":"Voto salvato, ma la foto non entra: spazio finito su questo dispositivo.");break;
    case"memedit":var mk=el.dataset.key,mp=mk.split("|"),cd=state.cooked[mp[0]];openRate(mp[0],mp[1],(state.memories[mk]||{}).r||el.dataset.rid||(cd&&cd.r));if(el.dataset.rid)ov.back=el.dataset.rid;break;
    case"undone":delete state.cooked[iso(new Date())];touch();renderMain();break;
    case"cmdone":var td2=todayD(),kd=cm.kind==="l"?"l":"d",rid0=cm.rid;if(kd==="d")markCooked(iso(new Date()),rid0,td2?td2.energy:"n");cm=null;unlock();listenOff();if(canSpeak())try{speechSynthesis.cancel()}catch(x){}renderMain();openRate(iso(new Date()),kd,rid0);break;
    case"bkcopy":var tx=bkJson(),bx=$("#bk");if(bx){bx.value=tx}var okc=function(){toast("Backup copiato: incollalo in una nota o in un messaggio a te stessa.")},nok=function(){if(bx){bx.focus();bx.select()}toast("Il testo è nella casella: selezionalo e copialo a mano.")};if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(tx).then(okc).catch(nok)}else nok();break;
    case"acc-login":CSCSync.showLogin();break;
    case"acc-logout":CSCSync.logout();break;
    case"acc-del":delAsk=true;renderMain();break;
    case"acc-del-no":delAsk=false;renderMain();break;
    case"acc-del-ok":delAsk=false;toast("Cancello l'account...");CSCSync.deleteAccount().then(function(){try{history.replaceState(null,"",location.pathname)}catch(e){}location.reload()},function(x){toast("Non sono riuscita a cancellare: "+((x&&x.message)||"riprova con la rete"))});break;
    case"aside-restore":var as=CSCSync.aside();if(as&&as.state){var cur=clone(state);state=normalize(clone(as.state));CSCSync.putAside(cur,"versione sostituita dalla copia messa da parte");touch();renderMain();toast("Ho rimesso la copia messa da parte. Quella di prima ora è la nuova copia messa da parte.")}break;
    case"aside-drop":CSCSync.dropAside();renderMain();toast("Copia messa da parte eliminata.");break;
    case"wipe":if(!wipeAsk){wipeAsk=true;renderMain();toast("Premi di nuovo per cancellare tutto. Non si può annullare.");setTimeout(function(){if(wipeAsk){wipeAsk=false;if(tab==="tu")renderMain()}},7000)}else wipeAll();break;
    case"pricereset":state.prices={};touch();renderMain();toast("Prezzi riportati alle stime.");break;
    case"bkrestore":var bt=$("#bk");if(!bt||!bt.value.trim()){toast("Incolla prima il backup nella casella.");break}bkApply(bt.value);break;
    case"importfree":runFree();break;
    case"newrecipe":ov={type:"edit",id:null,err:""};renderOv();break;
    case"editrecipe":if(recipe(el.dataset.rid)&&recipe(el.dataset.rid).ro)break;ov={type:"edit",id:el.dataset.rid,err:""};renderOv();break;
    case"copyrecipe":var src=recipe(el.dataset.rid);if(!src)break;var cp=clone(src);cp.id="c_"+uid();cp.custom=true;delete cp.ro;delete cp.owner;delete cp.ouid;cp.name=src.name+" (mia)";state.custom.push(cp);syncCustom(state.custom);ov={type:"recipe",rid:cp.id};touch();renderOv();renderMain();toast("Copiata tra le tue: questa la puoi modificare.");break;
    case"delrecipe":if(recipe(el.dataset.rid)&&recipe(el.dataset.rid).ro)break;if(!ov.confirmDel){ov.confirmDel=true;renderOv()}else{var did=el.dataset.rid;state.custom=state.custom.filter(function(x){return x.id!==did});delete state.rmeta[did];state.cols.forEach(function(c){c.rids=c.rids.filter(function(x){return x!==did})});photoSet("r:"+did,null);w.dinners.forEach(function(d){if(d.rid===did)d.rid=null});syncCustom(state.custom);ov=null;touch();renderOv();renderMain()}break;
    case"fil":fil=v;renderMain();break;
    case"wnext":if(wel){wel.step=Math.min(2,wel.step+1);renderWelcome()}break;
    case"wback":if(wel){wel.step=Math.max(0,wel.step-1);renderWelcome()}break;
    case"wskip":if(wel){wel.step=2;renderWelcome()}break;
    case"wend":welcomeEnd(v);break;
    case"wmeat":if(wel){wel.meat=Number(v);renderWelcome()}break;
    case"wchip":if(wel){var wn=el.dataset.n,wy=wel.yes.indexOf(wn)>-1,wo=wel.no.indexOf(wn)>-1;wel.yes=wel.yes.filter(function(x){return x!==wn});wel.no=wel.no.filter(function(x){return x!==wn});if(!wy&&!wo)wel.yes.push(wn);else if(wy)wel.no.push(wn);renderWelcome()}break;
    case"tema":if(window.CSCTheme)CSCTheme.set(v);renderMain();break;
    case"chip":var n=el.dataset.n,P=PR(),s=chipState(n);
      P.yes=P.yes.filter(function(x){return x!==n});P.no=P.no.filter(function(x){return x!==n});
      if(s==="n")P.yes.push(n);else if(s==="yes")P.no.push(n);
      touch();renderMain();break;
    case"rmno":PR().no=PR().no.filter(function(x){return x!==el.dataset.n});touch();renderMain();break;
    case"meat":PR().meat=Number(v);touch();renderMain();break;
    case"rmextra":w.extras=w.extras.filter(function(x){return x.id!==el.dataset.id});touch();renderMain();break;
    case"logopen":ov={type:"log",kind:el.dataset.kind};renderOv();break;
    case"logdel":state.log=state.log.filter(function(x){return x.id!==el.dataset.id});touch();renderMain();break;
  }});
function frSay(t){frMsg=t;var el=$("#frst");if(el)el.textContent=t}
function alert_(msg){var m=$("#main"),p=document.createElement("div");p.className="card";p.style.borderColor="var(--warn)";p.setAttribute("role","status");p.textContent=msg;m.insertBefore(p,m.firstChild);setTimeout(function(){p.remove()},6000)}
document.addEventListener("change",function(e){
  var el=e.target.closest("[data-chg]");if(!el)return;var w=state.week,k=el.dataset.chg;
  if(k==="lunch"){w.lunches[Number(el.dataset.i)]=el.value;touch()}
  else if(k==="bf"){var bb=w.breakfasts[Number(el.dataset.i)];bb.o=el.value;bb.m=true;touch();renderMain()}
  else if(k==="bft"){w.breakfasts[Number(el.dataset.i)].t=el.value;touch()}
  else if(k==="price"){var pv=num(el.value),pn=el.dataset.n;if(pv>0)state.prices[pn]=Math.round(pv*100)/100;else delete state.prices[pn];touch();renderMain()}
  else if(k==="ltime"){if(el.value){state.lunchTime=el.value;touch();renderMain()}}
  else if(k==="rcon"&&ov&&ov.type==="rcpt"){ov.items[Number(el.dataset.i)].on=el.checked;rcRefresh(-1)}
  else if((k==="rcname"||k==="rcq")&&ov&&ov.type==="rcpt"){var ri=Number(el.dataset.i),rit=ov.items[ri];if(k==="rcname"){var kn=rcKnown(rit);rit.n=el.value.trim().toLowerCase();if(kn!==rcKnown(rit)){renderOv();return}}else rit.q=el.value.trim();rcRefresh(ri)}
  else if(k==="rcshop"&&ov&&ov.type==="rcpt"){ov.shop=el.checked}
  else if(k==="chk"){if(el.checked)w.checked[el.dataset.k]=meId()||1;else delete w.checked[el.dataset.k];touch(true);renderMain()}
  else if(k==="dbl"){var di=Number(el.dataset.i),lp=w.lunchPlan[di];if(lp){if(el.checked){lp.mode="left"}else if(lp.mode==="left"){lp.mode="free"}}touch();renderMain()}
  else if(k==="dtime"){if(el.value){state.dinnerTime=el.value;touch();renderMain()}}
  else if(k==="bbuoni"){state.budget.buoni=num(el.value);touch();renderMain()}
  else if(k==="bown"){state.budget.own=num(el.value);touch();renderMain()}
});
document.addEventListener("input",function(e){
  var k=e.target.dataset&&e.target.dataset.inp;
  if(k==="rq"){rq=e.target.value;$("#rl").innerHTML=recipeList()}
  else if(k==="pq"){ov.q=e.target.value;$("#pl").innerHTML=pickList()}});
document.addEventListener("submit",function(e){
  var f=e.target.closest("[data-form]");if(!f)return;e.preventDefault();
  var k=f.dataset.form,fd=new FormData(f),w=state.week;
  if(k==="extra"){var n=String(fd.get("n")||"").trim();if(!n)return;w.extras.push({id:uid(),name:n,price:num(fd.get("p")),trip:Number(fd.get("t"))});touch();renderMain()}
  else if(k==="accname"){var an=String(fd.get("n")||"").trim();if(!an)return;CSCSync.setName(an);toast("Nome salvato: le altre persone vedono \"di "+an+"\".")}
  else if(k==="no"){var t=String(fd.get("n")||"").trim().toLowerCase();if(t&&PR().no.indexOf(t)<0){PR().no.push(t);PR().yes=PR().yes.filter(function(x){return x!==t});touch()}renderMain()}
  else if(k==="recipe"){if(ov.id&&recipe(ov.id)&&recipe(ov.id).ro){ov=null;renderOv();return}var res=buildCustom(fd);if(res.err){ov.err=res.err;var ee=$("#rerr");if(ee)ee.textContent=res.err;return}
    var itx=($("#imp")||{}).value||"",isNew=!ov.id;
    if(isNew&&itx.trim()){var mm2=rmW(res.r.id),url=/https?:\/\/[^\s]+/i.exec(itx);mm2.st="prova";if(url)mm2.fo=url[0]}
    var idx=state.custom.findIndex(function(x){return x.id===res.r.id});if(idx>-1)state.custom[idx]=res.r;else state.custom.push(res.r);
    syncCustom(state.custom);ov=null;touch();renderOv();renderMain();toast("Ricetta salvata: "+res.r.name)}
  else if(k==="qshop"||k==="qfridge"){var qa=k==="qshop"?addShop(String(fd.get("n")||"")):addFridge(String(fd.get("n")||""));
    if(ov&&ov.type==="quick"){ov.last=qa.length?(k==="qshop"?"In lista: ":"Nel frigo: ")+qa.join(", "):"C'era già.";renderOv();var q1=$(k==="qshop"?"#qsn":"#qfn");if(q1)q1.focus()}renderMain()}
  else if(k==="fridge"){var fn=String(fd.get("n")||"").trim().toLowerCase();if(!fn)return;
    var ex=state.fridge.filter(function(f){return f.n===fn})[0],fq=String(fd.get("q")||"").trim(),fe=String(fd.get("e")||"");
    if(ex){if(fq)ex.q=fq;if(fe)ex.exp=fe}else state.fridge.push({id:uid(),n:fn,q:fq,exp:fe||""});
    touch();renderMain();toast(ex?"Aggiornato nel frigo.":"Aggiunto al frigo.");var fi=$('form[data-form="fridge"] input[name="n"]');if(fi)fi.focus()}
  else if(k==="col"){var cn=String(fd.get("n")||"").trim();if(!cn)return;
    if(ov.id){var c0=colById(ov.id);if(c0)c0.n=cn;ov=null}
    else{var nc={id:"k"+uid(),n:cn,rids:[]};if(ov.rid)nc.rids.push(ov.rid);state.cols.push(nc);ov=ov.back?{type:"recipe",rid:ov.back}:null;if(!ov)colSel=nc.id}
    touch();renderOv();renderMain()}
  else if(k==="rmeta"){var rid=f.dataset.rid,mm=rmW(rid),pz=Math.round(num(fd.get("pz")));
    if(pz>0)mm.pz=pz;else delete mm.pz;
    ["cu","fo"].forEach(function(x){var v2=String(fd.get(x)||"").trim();if(v2)mm[x]=v2;else delete mm[x]});
    var tg=String(fd.get("tg")||"").split(",").map(function(t){return t.trim().toLowerCase().replace(/^#/,"")}).filter(function(t,i,a){return t&&a.indexOf(t)===i});
    if(tg.length)mm.tg=tg;else delete mm.tg;
    mm.at=fd.getAll("at").map(String);
    rmClean(rid);ov.det=false;touch();renderOv();renderMain();toast("Dettagli salvati.")}
  else if(k==="log"){var kind=fd.get("k"),total=num(fd.get("t")),b=kind==="spesa"?Math.min(num(fd.get("b")),total):0;
    state.log.push({id:uid(),date:iso(new Date()),kind:kind,label:String(fd.get("l")||"").trim(),total:total,buoni:b,own:Math.max(0,total-b)});touch();ov=null;renderOv();renderMain()}
});
document.addEventListener("focusout",function(){setTimeout(function(){if(pending&&!isTyping()&&!ov&&!cm){var p=pending;pending=null;adopt(p.r);if(p.cb)p.cb()}},50)});
window.addEventListener("hashchange",function(){if(openFromHash()||routeFromLink())return;var h=location.hash.slice(1);if(HASHES.indexOf(h)>-1&&!(h===tab||tab==="tu"&&h===tuSec)){goHash(h);renderMain()}});

/* ---------- Avvio ---------- */
var firstRun=!loadLocal();
state=normalize(loadLocal());
saveLocal();
var h0="";try{h0=location.hash.slice(1)}catch(e){}
if(HASHES.indexOf(h0)>-1)goHash(h0);
renderAll();
initDb();
var fromLink=openFromHash();if(!fromLink)routeFromLink();
/* Chi arriva con il link di una ricetta la vede subito: il benvenuto arriva la volta dopo. */
if(welcomeNeeded()&&!(fromLink&&ov)){if(firstRun)welcomeStart();else try{localStorage.setItem(WK,"1")}catch(e){}}
/* Installazione offline: registra il service worker (solo su https o localhost). */
if("serviceWorker" in navigator&&!window.CSCNativo&&(location.protocol==="https:"||location.hostname==="localhost")){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){})});
  /* Versione nuova installata: si ricarica la prossima volta che l'app va in secondo piano, mai mentre la stai usando. */
  var hadCtl=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener("controllerchange",function(){if(!hadCtl){hadCtl=true;return}
    document.addEventListener("visibilitychange",function rl(){if(document.visibilityState==="hidden"&&!cm){document.removeEventListener("visibilitychange",rl);location.reload()}})})}
/* Android (app o browser): il pulsante della scrittura a mano parla di Google Lens. Fuori dalla riga di impBox per non toccarla. */
if(ANDR){var impBox0=impBox;impBox=function(){return impBox0().replace("Scritta a mano? Scansiona con l'iPhone","Scritta a mano? Leggila con Google Lens")}}
/* Ponte con l'app Android (nativo.js): quello che può leggere e fare. Sul sito CSCNativo non c'è. */
if(window.CSCNativo)CSCNativo.collega({
  stato:function(){return state},recipe:recipe,startTime:startTime,dateOfDinner:dateOfDinner,prepTips:prepTips,meId:meId,whoName:whoName,iso:iso,toast:toast,
  ridisegna:function(){renderMain()},
  cucina:function(rid){if(recipe(rid))startCook(rid,"d")},
  importaFoto:function(file){ov=null;cm=null;tab="ricette";try{history.replaceState(null,"","#ricette")}catch(e){}renderMain();ov={type:"edit",id:null,err:""};renderOv();
    var inp=$("#impocr");if(!inp)return;var dt=new DataTransfer();dt.items.add(file);inp.files=dt.files;inp.dispatchEvent(new Event("change",{bubbles:true}))},
  indietro:function(){var b;if(cm){b=$('[data-act="cmexit"]');if(b){b.click();return true}}
    if(ov){b=$('.sheet [data-act="closeov"]');if(b)b.click();else{ov=null;renderOv()}return true}
    if(tab!=="oggi"){tab="oggi";try{history.replaceState(null,"","#oggi")}catch(e){}renderMain();window.scrollTo(0,0);return true}
    return false}
});
})();
