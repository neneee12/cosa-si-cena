# Brief per Claude Code: Cosa si cena come app autonoma

Dec 13, 2026 · @Agnese

## Obiettivo

Trasformare "Cosa si cena", oggi una pagina che vive su claude.ai, in un'app web tutta mia: un link mio, installabile sull'iPhone, con i dati sincronizzati tra telefono, computer e la mia compagna, senza perdere nulla di quello che c'è già.

Non si riscrive da zero. Il codice attuale (un unico file HTML di circa 970 righe, JavaScript puro, nessuna libreria) funziona e va riusato. Il lavoro è togliere le dipendenze da claude.ai, aggiungere hosting, PWA e sincronizzazione, e mettere ordine nel codice dove serve.

**Come usare questo brief:** apri Claude Code in una cartella vuota, metti dentro il file `cosa-si-cena.html` (vedi Allegati) e un export di questo documento come `BRIEF.md`, poi incolla il prompt qui sotto.

```markdown
Leggi BRIEF.md e cosa-si-cena.html. È un'app web personale per il menù settimanale e la spesa, oggi ospitata su claude.ai.
Voglio renderla autonoma seguendo il piano a fasi del brief.
Regole:
- Rispondimi sempre in italiano, con spiegazioni semplici: non sono una sviluppatrice.
- Prima di scrivere codice, fammi un piano breve per la Fase 1 e chiedimi conferma.
- Non cambiare comportamento, testi o stile dell'app se il brief non lo chiede.
- Quando serve un'azione mia (creare un account, cliccare qualcosa), dammi i passi uno per uno.
- Alla fine di ogni fase dimmi come provarla sul mio iPhone.
```

## Contesto d'uso

L'app serve a due persone che cucinano a casa nei giorni feriali e vogliono spendere poco, mangiare sano e non perdere tempo a decidere. Queste regole sono già nel codice e non vanno cambiate.

| Aspetto | Regola |
| --- | --- |
| Persone | 2, nessuna intolleranza; tutte le ricette sono per 2 |
| Alimentazione | Poca carne e pesce, base vegetariana; frequenza della carne scelta ogni settimana |
| Finestra del piano | Cene da domenica a giovedì (5), pranzi e colazioni da lunedì a venerdì (5); venerdì sera e sabato liberi |
| Cucina | Giorno per giorno, niente avanzi (la compagna non li mangia) |
| Attrezzatura | Solo fornelli: niente forno, niente minipimer, niente freezer |
| Cene fuori | Al massimo 2 su 5 |
| Budget | 40 € di buoni pasto a settimana più fino a 100 € propri al mese |
| Negozi | Lidl, Esselunga, Carrefour con i buoni; il delivery non accetta buoni |
| Spese | Due a settimana: grande la domenica, fresca il mercoledì |
| Dispositivi | Soprattutto iPhone (Safari, aggiunta alla schermata Home), poi computer |

Priorità, in ordine: risparmiare, mangiare più sano, risparmiare tempo, sprecare meno.

## Stato attuale

L'app è un solo file HTML con CSS e JavaScript inline (ES5, tutto in una IIFE, rendering con stringhe HTML e `innerHTML`, eventi delegati con `data-act`, `data-chg`, `data-form`). Funziona già quasi tutta senza claude.ai: solo tre punti ne dipendono.

| Dipendenza | Dove nel codice | Cosa fa oggi | Cosa serve al suo posto |
| --- | --- | --- | --- |
| `window.claude.use("db")` | `initDb()`, `flush()` | Salva lo stato in un documento `app/state`, con `get`, `set` e `onSnapshot` in tempo reale | Un backend di sincronizzazione (vedi Architettura); `localStorage` resta come cache offline |
| `window.claude.use("sample")` | `initSample()`, `runImport()` | Pulsante facoltativo "Compila con Claude" che legge testi confusi o screenshot | Da togliere, oppure sostituire con una chiamata API a pagamento: decisione aperta |
| Hosting e accesso | tutto il file | Link privato su claude.ai, accesso con account Claude | Hosting statico gratuito con un link mio |

Il resto è indipendente: `localStorage` (chiavi `cosasicena.v1` per lo stato e `cosasicena.photos` per le foto), il parser gratuito delle ricette, i timer con Web Audio, vibrazione e Wake Lock, il backup copia-incolla. Il font arriva da Google Fonts (IBM Plex Mono e VT323): va bene tenerlo, o incorporarlo per l'uso offline.

## Funzionalità da mantenere

Tutte le funzioni qui sotto ci sono già e vanno conservate identiche, testi compresi. La navigazione è una barra in basso con sei schede, raggiungibili anche con l'hash dell'URL (`#oggi`, `#settimana`, `#spesa`, `#ricette`, `#gusti`, `#livello`).

| Schermata | Cosa contiene |
| --- | --- |
| Oggi | Riquadro livello (XP, energia = soldi propri rimasti, serie); cena di stasera con modalità Cucino / Fuori / Delivery, ora di inizio calcolata all'indietro dall'ora di cena, "Cucina ora", "Segna come cucinata", cambia o scegli piatto, livello di fatica (Normale 45 min, Corta 25, Zero voglia 15); pranzo e colazione del giorno; prossime cene. Venerdì e sabato mostrano un messaggio di fine piano o di pianificazione |
| Settimana | Contatori (cene fuori su 2, carne o pesce, costo cene); "Proponi menù" e "Svuota"; 5 cene, 5 pranzi (Libero, Cucino, Fuori, Delivery) e 5 colazioni (6 opzioni a rotazione, salta, scrivo io) |
| Spesa | Stima settimanale con quota buoni e quota propria; lista divisa in spesa grande (domenica) e fresca (mercoledì) per reparto, con spunta; listino prezzi modificabile per ingrediente; voci extra; registro delle spese del mese (spesa, delivery, cena fuori) con buoni e soldi propri |
| Ricette | 26 ricette di base più quelle proprie; ricerca per nome o ingrediente; filtri (Tutte, Veloci, Vegetariane, Carne e pesce, Di stagione); scheda con ingredienti, passi e voto medio; nuova ricetta, modifica, elimina con conferma; importazione da testo o didascalia Instagram |
| Gusti | Ingredienti da preferire (un tocco) o evitare (due tocchi), validi per la settimana e ereditati dalla successiva; altri ingredienti da evitare; carne e pesce (Mai, 1, 2, A sentimento); budget e ora di cena |
| Livello | Obiettivo del mese (12 cene), medaglie, regole dei punti, ricordi (voti, note, foto), backup copia-incolla o da file, "Azzera tutti i dati" con doppia conferma |

**Modalità cucina** (schermo intero): un passo alla volta con barra di avanzamento, timer per passo con avvio, pausa e riavvio, barra fissa in alto con gli altri timer attivi, beep e vibrazione a fine timer, schermo che resta acceso, ingredienti a scomparsa, avviso se si esce con timer attivi. A fine ricetta si apre la valutazione: stelle da 1 a 5, nota, foto ridimensionata a 560 px e salvata solo sul dispositivo (massimo 40).

## Regole e logica

Queste regole sono nel codice attuale e sono il cuore dell'app: vanno portate così come sono e coperte da test.

**Generatore del menù** (`gen()`, `swapOne()`)

- 80 tentativi casuali, vince quello con il punteggio più alto.
- Una ricetta entra solo se il tempo sta nel limite della serata (45, 25 o 15 minuti), non contiene ingredienti evitati e non è già nella settimana.
- Piatti con carne o pesce fino al massimo scelto nei Gusti.
- Due cene di fila non hanno la stessa base (pasta, riso, zuppa, uova); "altro" fa eccezione.
- Peso di ogni ricetta: 1 + 2 per ogni ingrediente preferito + 0,6 se di stagione; nel cambio singolo conta anche il voto medio, (media − 3) × 0,6.
- Penalità se il costo supera il tetto settimanale meno 8 €. Tetto = buoni + soldi propri del mese / 4,33.
- La settimana comincia la domenica (il sabato punta già alla domenica dopo). A settimana nuova il menù si rigenera da solo e i gusti passano alla settimana successiva.

**Lista della spesa** (`buildList()`)

- Somma gli ingredienti di cene, pranzi e colazioni impostati su "cucino".
- Freschi (verdura e carne o pesce) dei giorni da mercoledì in poi vanno nella spesa del mercoledì, il resto nella spesa della domenica.
- Olio, sale, pepe, aglio e spezie base si considerano sempre in casa.
- Costo di un ingrediente: prezzo del listino (per kg, litro o pezzo) × quantità, altrimenti la stima della ricetta. Limite noto: il totale conta la quantità usata, non la confezione intera.

**Punti e livelli** (`stats()`)

| Evento | XP |
| --- | --- |
| Cena cucinata | 100 |
| Cena cucinata con "zero voglia" | +30 |
| Settimana con 5 cene su 5 | 150 |
| Settimana chiusa sotto il tetto (con almeno una spesa registrata) | 100 |
| Obiettivo del mese (12 cene) | 200 |

Un livello ogni 300 XP, sei titoli da "Novellino dei fornelli" a "Leggenda della pentola". La serie conta solo le sere da domenica a giovedì. Otto medaglie, elencate in `stats()`.

**Parser delle ricette** (tra `/*PARSER-START*/` e `/*PARSER-END*/`): gratuito e a regole. Riconosce le sezioni ingredienti e preparazione in italiano e inglese, toglie emoji, hashtag e frasi da social, riporta le dosi a 2 persone, converte cup, oz, lb, tbsp e tsp, traduce gli ingredienti inglesi più comuni, scarta quelli da dispensa, ricava i minuti dei timer dai passi e stima tempo totale, tipo di piatto ed etichette. È la parte più delicata: va estratta in un modulo a parte con test su ricette vere.

## Modello dati

Tutto lo stato è un unico oggetto JSON (`state`), salvato intero: il nuovo backend deve accettarlo così, e un backup fatto oggi deve potersi ripristinare nella nuova app senza modifiche.

| Campo | Contenuto |
| --- | --- |
| `v`, `updatedAt` | Versione dello schema (1) e ora dell'ultima modifica in ms; vince sempre il più recente |
| `prefs` | Gusti di base: `no` (evitati), `yes` (preferiti), `meat` (0, 1, 2 o 9 = a sentimento) |
| `budget` | `buoni` a settimana (40), `own` al mese (100) |
| `dinnerTime`, `lunchTime` | "20:30" e "13:00" |
| `week` | Settimana in corso: `start` (data della domenica), `dinners[5]` e `lunchPlan[5]` (`mode`, `rid`, `energy`), `lunches[5]` (testo libero), `breakfasts[5]` (`o`, `t`, `m`), `checked` (voci spuntate), `extras`, `prefs` della settimana |
| `custom` | Ricette proprie, stesso formato di quelle di base con `custom: true` |
| `log` | Spese registrate: `id`, `date`, `kind` (spesa, delivery, out), `label`, `total`, `buoni`, `own` |
| `cooked` | Cene cucinate per data: `{ r: idRicetta, e: fatica }` |
| `memories` | Voti per "data\|d" o "data\|l": `r`, `star`, `note`, `at` |
| `prices` | Listino personale: nome ingrediente → prezzo per kg, litro o pezzo |

**Ricetta:** `id`, `name`, `t` (minuti), `base`, `tags` (veg, pesce, carne, legumi, uova), `s` (di stagione), `ings` (`n` nome, `q` quantità, `u` unità, `a` reparto V/L/C/B/D/X, `p` prezzo stimato, `f` fresco), `steps` (`x` testo, `m` minuti del timer). Le 26 ricette di base e le 6 colazioni sono scritte nel codice.

**Backup:** `{ "app": "cosasicena", "v": 1, "exported": "<data ISO>", "state": { ... } }`. Le foto stanno a parte nel `localStorage` del dispositivo e non entrano nel backup.

## Stile e interfaccia

Lo stile è scelto e piace: terminale retrò con fosforo verde su sfondo scuro e un tocco di gioco (XP, livelli, medaglie). Va lasciato com'è.

- **Colori:** verde accento `#5fc487` su fondo `#08110b`; ambra `#c9a24d` per buoni e punti; azzurro `#7ea6bd` per i soldi propri; rosso `#d08272` per avvisi. C'è anche un tema chiaro automatico (`prefers-color-scheme`).
- **Caratteri:** VT323 per titoli e numeri grandi, IBM Plex Mono per il resto.
- **Dettagli:** titolo con ` $  ` davanti e cursore lampeggiante, sezioni con ` >  `, barre ASCII `█░` per XP ed energia, angoli squadrati, righe da scanner leggere sopra tutto.
- **Telefono prima di tutto:** colonna unica fino a 680 px, pulsanti alti almeno 44 px, margini per notch e barra in basso (`safe-area-inset`), testi in italiano con il "tu".
- **Accessibilità:** rispetta `prefers-reduced-motion`, usa `aria-pressed`, `aria-live` e `role="dialog"`, focus visibile.

## Architettura da costruire

La proposta è un sito statico gratuito, installabile come PWA, con un database gratuito per sincronizzare: costo zero a questa scala e nessun server da gestire.

| Pezzo | Proposta | Note |
| --- | --- | --- |
| Hosting | GitHub Pages, Netlify o Cloudflare Pages | Gratuiti; deploy automatico da un repository GitHub |
| Installazione | Manifest PWA + service worker | Icona sulla schermata Home, apertura a schermo intero, funziona anche offline |
| Sincronizzazione | Supabase (o Firebase), piano gratuito | Un solo record JSON per famiglia, aggiornamenti in tempo reale come oggi con `onSnapshot` |
| Accesso | Login con link via email (magic link) | Due account, il mio e quello della mia compagna, sullo stesso "nucleo" di dati |
| Dati offline | `localStorage` come oggi, o IndexedDB | L'app parte e si usa senza rete; sincronizza quando torna |
| Foto | Restano sul dispositivo | In futuro, se si vuole, in uno storage del backend |

**Sincronizzazione:** tenere la regola attuale, "vince il salvataggio più recente" per `updatedAt`, con scrittura ritardata di 700 ms e nessun aggiornamento a schermo mentre si sta scrivendo in un campo. Due persone che modificano insieme sono un caso raro: basta non perdere dati in modo silenzioso.

**Migrazione dei dati:** al primo avvio la nuova app offre "Importa backup". Io copio il backup dalla scheda Livello della versione su claude.ai e lo incollo lì.

**Struttura del codice consigliata:** pochi file senza framework pesanti, per esempio `index.html`, `styles.css`, `app.js`, `recipes.js` (ricette di base e colazioni), `parser.js`, `sync.js`, `manifest.webmanifest`, `sw.js`. Un bundler leggero come Vite va bene solo se semplifica davvero.

## Piano di lavoro

Quattro fasi, ognuna provabile sull'iPhone prima di passare alla successiva.

1. **Fase 1: l'app gira fuori da claude.ai.** Tolte le chiamate a `window.claude`, dati solo in `localStorage`, online su un hosting gratuito.
   - Si apre dal mio link in Safari e tutte e sei le schede funzionano come oggi.
   - Un backup fatto sulla versione di claude.ai si ripristina senza errori.
2. **Fase 2: PWA installabile.** Manifest, icona, service worker, font disponibili offline.
   - Si aggiunge alla schermata Home e si apre a schermo intero.
   - In modalità aereo l'app si apre e la modalità cucina funziona.
3. **Fase 3: sincronizzazione.** Login con email, dati condivisi tra i miei dispositivi e quelli della mia compagna.
   - Una modifica sul telefono compare sul computer entro pochi secondi.
   - Due modifiche quasi insieme non fanno sparire dati senza avviso.
4. **Fase 4: ordine e test.** Codice diviso in moduli; test automatici su generatore del menù, lista della spesa, punti e parser.
   - Con 5 cene "zero voglia" il menù propone solo piatti da 15 minuti al massimo.
   - Le ricette di prova (italiane, inglesi, didascalie Instagram) vengono lette come oggi.

**Da controllare in ogni fase sull'iPhone:** timer con suono e vibrazione, schermo che resta acceso in cucina, pulsanti comodi con le mani sporche, niente testo tagliato dal notch.

## Decisioni aperte

Queste scelte spettano a me; Claude Code deve chiedermele prima della fase in cui servono.

- [ ] **Importazione con Claude:** togliere il pulsante "Compila con Claude" e tenere solo il parser gratuito, oppure collegarlo all'API di Anthropic con una mia chiave (a pagamento, e la chiave non va mai messa nel codice della pagina: servirebbe una piccola funzione server).
- [ ] **Hosting:** GitHub Pages, Netlify o Cloudflare Pages. Mi serve comunque un account GitHub gratuito.
- [ ] **Backend di sincronizzazione:** Supabase o Firebase.
- [ ] **Indirizzo:** quello gratuito del servizio o un dominio mio (circa 10–15 € l'anno).
- [ ] **Foto:** restano solo sul telefono, o si sincronizzano anche loro.
- [ ] **Migliorie già emerse:** costo della spesa calcolato sulle confezioni intere invece che sulle quantità usate; dispensa con scadenze, prevista nello studio funzionale.

**Cosa preparo io:** account GitHub, account sul backend scelto, il backup dell'app attuale copiato dalla scheda Livello, e un paio di ricette vere da Instagram per provare l'importazione.

## Allegati

| Materiale | Dove si trova | Cosa farne |
| --- | --- | --- |
| Codice attuale, `cosa-si-cena.html` | [App "Cosa si cena" su claude.ai](https://claude.ai/artifact/2WJp2qz4JqyyKhL9xCNa1P), versione dell'8 novembre 2026; Claude può esportarlo come file dalla chat del progetto "Menù settimanale" | Metterlo nella cartella di Claude Code: è il punto di partenza |
| Studio funzionale | [Studio funzionale: menù settimanale e spesa](https://claude.ai/artifact/DiVfjcz4f7LoVxQYQKSF4v) | Esportarlo in Markdown come `STUDIO.md` per le funzioni future (dispensa, bilancio, suggerimenti) |
| Questo brief | Questo documento | Esportarlo in Markdown come `BRIEF.md` |
| I miei dati | Scheda Livello → "Copia backup" nell'app attuale | Incollarli nella nuova app dopo la Fase 1 |
