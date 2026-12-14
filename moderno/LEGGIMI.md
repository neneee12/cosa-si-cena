# Cosa si cena

App web personale per il menù settimanale e la spesa. Nessuna libreria, nessun passaggio di build: i file di questa cartella sono già il sito.

| File | Cosa contiene |
| --- | --- |
| `index.html` | La pagina: intestazione, contenitore delle schede, barra in basso |
| `styles.css` | Tutto lo stile (tema terminale verde, tema chiaro automatico) |
| `app.js` | Tutta la logica: ricette, menù, spesa, punti, parser, modalità cucina |
| `.nojekyll` | Dice a GitHub Pages di pubblicare i file così come sono |

## Fase 1 (questa versione)

- Il codice è quello della versione su claude.ai dell'8 novembre 2026, diviso in tre file.
- Tolte le chiamate a `window.claude`: i dati stanno solo nel browser (`localStorage`, chiavi `cosasicena.v1` e `cosasicena.photos`). In alto si legge "Salvato solo su questo dispositivo".
- Tolto il codice di "Compila con Claude": fuori da claude.ai il pulsante non compariva comunque. Resta "Compila (gratis)".
- Il backup copiato dalla scheda Livello della versione su claude.ai si incolla in Livello → "Ripristina da testo".

## Provarla sul computer

Basta aprire `index.html` con un doppio clic.

## Pubblicarla con GitHub Pages

1. Su github.com, in alto a destra, "+" → "New repository". Nome: `cosa-si-cena`. Visibilità: Public (sul piano gratuito Pages richiede un repository pubblico; dentro c'è solo il codice, nessun dato tuo).
2. Nella pagina del repository: "Add file" → "Upload files". Trascina dentro `index.html`, `styles.css`, `app.js` e `.nojekyll`, poi "Commit changes".
3. "Settings" → "Pages" → in "Branch" scegli `main` e cartella `/ (root)` → "Save".
4. Dopo un minuto circa in alto compare il link, del tipo `https://<tuo-nome>.github.io/cosa-si-cena/`.
