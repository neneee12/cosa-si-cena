# App Android di Cosa si cena

È la stessa app del sito, impacchettata con Capacitor in un'app vera per Android.
Si compila sui server di GitHub (gratis, perché il repository è pubblico): non serve Android Studio.

## Cosa c'è
- Progetto Android in `android/` (nome "Cosa si cena", identificativo `com.neneee12.cosasicena`, Android 8 o più recente).
- Icona adattiva (anche a tema, Android 13+) e schermata d'avvio con i colori dell'app.
- **Notifiche** per la cena, programmate dal telefono (niente server): la mattina se c'è da scongelare,
  la sera prima per i legumi in ammollo, alle 16 con la cena di stasera, all'ora di cominciare
  (toccandola parte la modalità cucina) e il sabato alle 10 per il menù nuovo. Si accendono in Tu → Scorciatoie
  o dal riquadro "Promemoria per stasera". Seguono il menù da sole. Niente sveglie esatte: possono arrivare
  con qualche minuto di ritardo, ma Google Play non chiede permessi speciali.
- **Widget "Stasera"** sulla Home: piatto, ora per cominciare, chi cucina, cosa c'è domani, e un pulsante "+ Spesa".
- **Condividi → Cosa si cena** da qualsiasi app: un link o un testo diventa una ricetta, una foto viene letta.
- **Scorciatoie dell'icona** (tieni premuta l'icona): Stasera, Spesa, Cucino adesso, Settimana.
- **Tasto Indietro**: chiude quello che è aperto, poi torna a Oggi, poi mette l'app in secondo piano.
- Condividere una ricetta apre il foglio di condivisione di Android, con il link al sito pubblico.
- `nativo.js` (cartella sopra) è il pezzo di codice che parla con Android; sul sito non fa nulla.
- `npm run sync` copia la web app dentro l'app. `.github/workflows/android.yml` compila a ogni modifica.

## Provarla sul telefono (gratis, senza Google Play)
1. GitHub → Actions → **App Android** → l'ultima esecuzione verde → in fondo, "Artifacts" → **cosa-si-cena-apk-prova**.
2. Si scarica uno zip: dentro c'è `app-debug.apk`. Mandalo al telefono Android e aprilo.
3. Il telefono chiede di permettere l'installazione "da origini sconosciute": sì, solo per questa volta.

## Pubblicarla su Google Play (una volta sola)
1. Account Google Play Console (25 $ una volta sola) con verifica dell'identità.
2. **Chiave di caricamento**: un file `.jks` con una password. Si crea una volta e va conservato
   (se si perde, Google la può sostituire, ma ci vogliono giorni). Su GitHub, Settings → Secrets and variables → Actions,
   quattro segreti: `ANDROID_KEYSTORE_B64` (il file in base64), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`.
   Da lì in poi l'AAB (artifact **cosa-si-cena-aab-google-play**) esce firmato e si carica su Play Console.
3. Play Console → Crea app → carica l'AAB nel **test chiuso** con almeno 12 tester per 14 giorni (obbligatorio per gli account personali nuovi).
4. Scheda dello store: testi e immagini in `play-store/`.
5. Poi "Richiedi l'accesso alla produzione" e la revisione di Google (di solito qualche giorno).

## Differenze rispetto al sito
- I dati sono gli stessi (stesso account Supabase): basta entrare con la propria email.
- Al posto di Siri e Comandi Rapidi ci sono widget, scorciatoie dell'icona e Condividi.
- La spesa a voce del sito non c'è (il motore di Android per le pagine non la supporta):
  si usa il microfono della tastiera.
