// Copia i file della web app (cartella sopra) in www/, che Capacitor mette dentro l'app Android.
// Niente test, niente SQL, niente service worker: nell'app i file sono già sul telefono.
const fs = require('fs'), path = require('path');
const src = path.resolve(__dirname, '..', '..'), dst = path.resolve(__dirname, '..', 'www');
const FILES = ['index.html', 'app.js', 'sync.js', 'styles.css', 'config.js', 'tema.js', 'nativo.js', 'manifest.webmanifest', 'privacy.html'];
const DIRS = ['icons', 'vendor'];
fs.rmSync(dst, { recursive: true, force: true }); fs.mkdirSync(dst, { recursive: true });
FILES.forEach(f => fs.copyFileSync(path.join(src, f), path.join(dst, f)));
DIRS.forEach(d => fs.cpSync(path.join(src, d), path.join(dst, d), { recursive: true }));
console.log('Web app copiata in www/');
