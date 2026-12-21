# Cosa si cena

App web personale per il menù settimanale, la spesa e la modalità cucina. Nessuna libreria e nessun passaggio di build: i file di questa cartella sono già il sito, pubblicato con GitHub Pages.

| File | Cosa contiene |
| --- | --- |
| `index.html` | La pagina: intestazione, contenuto, barra in basso |
| `styles.css` | Stile Pop sera (viola scuro, menta, giallo, lilla) |
| `fonts.css`, `fonts/` | Nunito e Fredoka incorporati, così funzionano anche senza rete |
| `app.js` | Tutta la logica: ricette, menù, spesa, punti, parser, modalità cucina |
| `manifest.webmanifest`, `icons/` | Installazione sulla schermata Home |
| `sw.js` | Copia dell'app sul dispositivo per usarla offline. Quando cambi un file, aumenta `VERSION` |
| `test/` | Prove automatiche con Playwright |

I dati restano nel browser (`localStorage`, chiavi `cosasicena.v1` e `cosasicena.photos`) e sono compatibili con i backup della versione su claude.ai.

## Storia

1. Fase 1: codice della versione su claude.ai, senza chiamate a `window.claude`.
2. Fase 2: installabile sulla Home e utilizzabile offline.
3. Nuova interfaccia: stile Pop sera, cinque schede (Gusti e Livello sono nella scheda Tu), settimana per giorno, spesa a linguette, ricette a griglia, modalità cucina con dose nel passo e timer ad anello.
5. App unica (dalla vecchia recipe app): stato, etichette, caratteristiche, porzioni, cucina e fonte delle ricette; diario "l'ho cucinata"; raccolte; frigo legato a menù, spesa e Oggi; foto delle ricette e dei piatti online (Supabase Storage, `supabase/setup-foto.sql`); import da testo che salva il link come fonte. Prove: `test/test-ricette.js`, `test/test-unica.js`, `test/test-foto.js`.

## Ricette dai video di YouTube

Il servizio `supabase/functions/leggi-ricetta` chiede titolo e descrizione del video al servizio ufficiale di Google (YouTube Data API v3, gratis) e, se la descrizione collega la ricetta scritta, legge quella. Serve il segreto `YOUTUBE_API_KEY` nelle Edge Function di Supabase: la chiave non va mai scritta nel codice né nella pagina. Prove: `node test/test-youtube.js` (senza rete).

## Ricette da un video salvato

In "Foto o video" si può scegliere un video dal telefono (al massimo 5 minuti). L'app guarda un fermo immagine ogni secondo e mezzo circa (al massimo 80 in tutto), legge le scritte sullo schermo con lo stesso lettore delle foto e compila la ricetta. Il video non viene caricato da nessuna parte. La voce non viene letta. Quando una dose non è sicura resta in bianco e l'app lo dice. Prova: `node test/test-video-salvato.js`.
