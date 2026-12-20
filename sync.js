/* Cosa si cena: accesso e sincronizzazione con Supabase.
   - Pagina di accesso con email e password, poi "spazio di casa" condiviso con un codice di 6 caratteri.
   - Lo stato dell'app è diviso in due: la parte di casa (tabella households: menù, spesa, frigo, gusti...)
     e la parte personale di ognuna (tabella personal: ricette, stati, raccolte, voti, foto).
     Il telefono resta la copia di lavoro: l'app parte e si usa senza rete, e sincronizza quando torna.
   - Scrittura ritardata di 700 ms e condizionata: si salva solo se il record online è ancora quello che conosciamo.
     Se nel frattempo qualcuno ha salvato, si tiene la sua versione e la nostra viene messa da parte
     (Tu → Livello e ricordi → Backup), così nessuna modifica sparisce in silenzio. */
(function () {
  "use strict";
  var C = window.CSC_CONFIG || {};
  var META = "cosasicena.sync", SAFE = "cosasicena.messa-da-parte", BUCKET = "foto";
  function phPath(key, owner) { return hid + "/" + (owner || user.id) + "/" + String(key).replace(/[^A-Za-z0-9_-]/g, "_") + ".jpg" }
  var sb = null, api = null, user = null, hid = null, code = "", remoteAt = 0, pRemoteAt = 0, pHave = false, myName = "";
  var timer = null, busy = false, again = false, chan = null, mode = "login", msg = "";

  function $(s) { return document.querySelector(s) }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  function meta() { try { return JSON.parse(localStorage.getItem(META) || "{}") || {} } catch (e) { return {} } }
  function setMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)) } catch (e) {} }
  function clone(o) { return JSON.parse(JSON.stringify(o)) }
  function putAside(st, why) { try { localStorage.setItem(SAFE, JSON.stringify({ at: Date.now(), why: why, state: st })) } catch (e) {} }
  function aside() { try { return JSON.parse(localStorage.getItem(SAFE) || "null") } catch (e) { return null } }
  function online() { return navigator.onLine !== false }

  function errText(e) {
    var m = String((e && (e.message || e.error_description || e.msg)) || e || "");
    if (/invalid login credentials/i.test(m)) return "Email o password sbagliate.";
    if (/email not confirmed/i.test(m)) return "Devi prima confermare l'email: apri il messaggio di Supabase nella posta, poi torna qui ed entra.";
    if (/already registered|already exists/i.test(m)) return "Esiste già un account con questa email: entra con la tua password.";
    if (/password.*(6|characters|short)/i.test(m)) return "La password deve avere almeno 6 caratteri.";
    if (/codice non trovato/i.test(m)) return "Codice non trovato: controlla le 6 lettere e numeri.";
    if (/signups? not allowed|signup.*disabled/i.test(m)) return "Le iscrizioni sono chiuse: chiedi a chi ha creato l'app di riaprirle.";
    if (/token.*(expired|invalid)|otp.*(expired|invalid)|invalid.*(token|otp)|expired/i.test(m)) return "Codice sbagliato o scaduto: controlla l'ultima mail arrivata, oppure tocca “Rimanda il codice”.";
    if (/troppi tentativi/i.test(m)) return "Troppi codici sbagliati: per sicurezza riprova tra un'ora.";
    if (/password.*(8|weak|debole)|weak password/i.test(m)) return "Password troppo semplice: usa almeno 8 caratteri, meglio con lettere e numeri.";
    if (/same.*password|different from the old/i.test(m)) return "La nuova password deve essere diversa da quella di prima.";
    if (/rate limit|too many/i.test(m)) return "Troppi tentativi in poco tempo: aspetta qualche minuto e riprova.";
    if (/fetch|network|failed to fetch|load failed/i.test(m) || !online()) return "Non c'è rete: riprova quando sei online.";
    return "Qualcosa è andato storto (" + m + "). Riprova.";
  }

  /* ---------- pagina di accesso ---------- */
  function showAuth(m, text) {
    mode = m || "login"; msg = text || "";
    var el = $("#auth"); if (!el) return;
    document.body.classList.add("lock");
    var h = '<div class="auth" role="dialog" aria-modal="true" aria-labelledby="authttl"><div class="in">' +
      '<div class="logo img" aria-hidden="true"><img src="icons/logo.svg" alt=""></div>';
    if (mode === "reset") {
      h += '<h1 id="authttl">Password dimenticata</h1><p class="muted">Scrivi la tua email: ti mando una mail per sceglierne una nuova.</p>' +
        '<form data-auth="reset" class="stack"><label class="f">Email<input type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="off" value="' + esc(resetEmail) + '" required></label>' +
        '<button class="btn p big" type="submit">Mandami la mail</button></form>' +
        (resetEmail ? '<button type="button" class="btn g" data-auth="tocode">Ho già la mail</button>' : '') +
        '<button type="button" class="btn g" data-auth="tologin">Torna all\'accesso</button>';
    } else if (mode === "code") {
      h += '<h1 id="authttl">Guarda la posta</h1><p class="muted">Ti ho mandato una mail a <b>' + esc(resetEmail) + '</b>. Tocca il link nella mail: si apre una pagina dove scegli la nuova password. Poi torna qui ed entra con la password nuova. Se non arriva, guarda nella posta indesiderata.</p>' +
        '<p class="small muted">Se nella mail trovi invece un codice di cifre, scrivilo qui sotto.</p>' +
        '<form data-auth="code" class="stack"><label class="f">Codice dalla mail<input type="text" name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,12}" maxlength="12" placeholder="123456" required></label>' +
        '<label class="f">Nuova password (almeno 8 caratteri)<input type="password" name="password" minlength="8" autocomplete="new-password" required></label>' +
        '<button class="btn p big" type="submit">Cambia password ed entra</button></form>' +
        '<button type="button" class="btn g" data-auth="resend">Rimanda la mail</button><button type="button" class="btn g" data-auth="tologin">Torna all\'accesso</button>';
    } else if (mode === "newpass") {
      h += '<h1 id="authttl">Nuova password</h1><p class="muted">Scegli la nuova password per entrare.</p>' +
        '<form data-auth="newpass" class="stack"><label class="f">Nuova password (almeno 8 caratteri)<input type="password" name="password" minlength="8" autocomplete="new-password" required></label>' +
        '<button class="btn p big" type="submit">Salva e entra</button></form>';
    } else if (mode === "home") {
      h += '<h1 id="authttl">Lo spazio di casa</h1><p class="muted">I dati dell\'app stanno in uno spazio condiviso. Chi lo crea riceve un codice di 6 caratteri da dare all\'altra persona.</p>' +
        '<button type="button" class="btn p big" data-auth="create">Crea lo spazio di casa</button>' +
        '<form data-auth="join" class="stack"><label class="f">Hai già un codice?<input type="text" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="Es. 4F7A2C" required></label><button class="btn big" type="submit">Entra nello spazio</button></form>' +
        '<button type="button" class="btn g" data-auth="logout">Esci dall\'account</button>';
    } else {
      var su = mode === "signup";
      h += '<h1 id="authttl">' + (su ? "Crea il tuo account" : "Cosa si cena") + '</h1><p class="muted">' + (su ? "Ognuna ha il suo account. Poi vi collegate allo stesso spazio di casa con un codice." : "Accedi per avere gli stessi dati su telefono e computer, e condividerli con chi cucina con te.") + '</p>' +
        '<form data-auth="' + (su ? "signup" : "login") + '" class="stack">' +
        '<label class="f">Email<input type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="off" required></label>' +
        '<label class="f">Password' + (su ? " (almeno 8 caratteri)" : "") + '<input type="password" name="password" minlength="' + (su ? 8 : 6) + '" autocomplete="' + (su ? "new-password" : "current-password") + '" required></label>' +
        '<button class="btn p big" type="submit">' + (su ? "Crea account" : "Entra") + '</button></form>' +
        (su ? '<p class="small muted">Creando l\'account accetti la <a href="privacy.html" target="_blank" rel="noopener">privacy</a>: i tuoi dati servono solo a far funzionare l\'app e puoi cancellarli quando vuoi.</p>' : '<button type="button" class="btn g small" data-auth="toreset">Password dimenticata?</button>') +
        '<button type="button" class="btn g" data-auth="' + (su ? "tologin" : "tosignup") + '">' + (su ? "Hai già un account? Entra" : "Non hai un account? Creane uno") + '</button>' +
        '<button type="button" class="btn g small" data-auth="local">Usa senza account, solo su questo dispositivo</button>'+
        '<p class="small muted" style="text-align:center">Prima volta qui? <a href="presentazione.html">Scopri cosa fa l\'app</a> · <a href="privacy.html">Privacy</a></p>';
    }
    h += '<p class="small" id="authmsg" role="status" aria-live="polite">' + esc(msg) + '</p></div></div>';
    el.innerHTML = h;
  }
  function hideAuth() { var el = $("#auth"); if (el) el.innerHTML = ""; if (!document.querySelector(".ov,.cm")) document.body.classList.remove("lock") }
  function say(t) { msg = t; var p = $("#authmsg"); if (p) p.textContent = t }
  function busyBtn(on) { document.querySelectorAll("#auth button").forEach(function (b) { b.disabled = on }) }

  var resetEmail = "";
  /* Il link della mail deve aprire il sito (nell'app installata l'indirizzo è capacitor://, che Supabase non accetta). */
  var PUBLIC_URL = "https://neneee12.github.io/cosa-si-cena/";
  function webBase() { return /^https?:$/.test(location.protocol) && !/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || window.CSC_FAKE_SUPABASE ? location.origin + location.pathname : PUBLIC_URL }
  /* Arrivo dal link "cambia password": va mostrata la pagina della nuova password, non l'app. */
  var recovering = /type=recovery/.test(location.hash + location.search);
  function sendReset() {
    return sb.auth.resetPasswordForEmail(resetEmail, { redirectTo: webBase() }).then(function (r) { if (r && r.error) throw r.error });
  }
  function onAuthSubmit(e) {
    var f = e.target.closest("[data-auth]"); if (!f) return; e.preventDefault();
    var k = f.dataset.auth, fd = new FormData(f);
    busyBtn(true);
    var done = function () { busyBtn(false) };
    if (k === "login") {
      say("Sto entrando...");
      sb.auth.signInWithPassword({ email: String(fd.get("email")).trim(), password: String(fd.get("password")) }).then(function (r) {
        if (r.error) throw r.error; user = r.data.user; return afterLogin();
      }).catch(function (x) { say(errText(x)) }).then(done);
    } else if (k === "signup") {
      say("Creo l'account...");
      sb.auth.signUp({ email: String(fd.get("email")).trim(), password: String(fd.get("password")), options: { emailRedirectTo: location.origin + location.pathname } }).then(function (r) {
        if (r.error) throw r.error;
        if (r.data.session) { user = r.data.user; return afterLogin() }
        showAuth("login", "Ti ho mandato una mail: apri il link per confermare l'indirizzo, poi torna qui ed entra con email e password.");
      }).catch(function (x) { say(errText(x)) }).then(done);
    } else if (k === "reset") {
      say("Mando la mail...");
      resetEmail = String(fd.get("email")).trim();
      sendReset().then(function () { showAuth("code") }).catch(function (x) { say(errText(x)) }).then(done);
    } else if (k === "code") {
      say("Controllo il codice...");
      sb.auth.verifyOtp({ email: resetEmail, token: String(fd.get("code")).replace(/\s/g, ""), type: "recovery" }).then(function (r) {
        if (r.error) throw r.error;
        return sb.auth.updateUser({ password: String(fd.get("password")) });
      }).then(function (r) {
        if (r.error) throw r.error; user = r.data.user; resetEmail = ""; api.toast("Password cambiata."); return afterLogin();
      }).catch(function (x) { say(errText(x)) }).then(done);
    } else if (k === "newpass") {
      say("Salvo la password...");
      sb.auth.updateUser({ password: String(fd.get("password")) }).then(function (r) {
        if (r.error) throw r.error; user = r.data.user; recovering = false; api.toast("Password cambiata. Ora puoi entrare anche nell'app con la password nuova."); return afterLogin();
      }).catch(function (x) { say(errText(x)) }).then(done);
    } else if (k === "join") {
      say("Cerco lo spazio...");
      sb.rpc("join_household", { code: String(fd.get("code") || "") }).then(function (r) {
        if (r.error) throw r.error; var d = Array.isArray(r.data) ? r.data[0] : r.data; if (!d || !d.id) throw new Error("Codice non trovato"); return useHome(r.data, true);
      }).catch(function (x) { say(errText(x)) }).then(done);
    }
  }
  function onAuthClick(e) {
    var b = e.target.closest("button[data-auth]"); if (!b || b.type === "submit") return;
    var k = b.dataset.auth;
    if (k === "tosignup") showAuth("signup");
    else if (k === "tologin") showAuth("login");
    else if (k === "toreset") showAuth("reset");
    else if (k === "tocode") showAuth("code");
    else if (k === "resend") { busyBtn(true); say("Rimando la mail..."); sendReset().then(function () { say("Fatto: guarda l'ultima mail arrivata.") }).catch(function (x) { say(errText(x)) }).then(function () { busyBtn(false) }) }
    else if (k === "local") { var m = meta(); m.local = true; setMeta(m); hideAuth(); api.status("local") }
    else if (k === "logout") logout();
    else if (k === "create") {
      busyBtn(true); say("Creo lo spazio di casa...");
      sb.rpc("create_household").then(function (r) { if (r.error) throw r.error; return useHome(r.data, false) })
        .catch(function (x) { say(errText(x)) }).then(function () { busyBtn(false) });
    }
  }

  /* ---------- due parti: quella di casa e quella personale ----------
     Di casa (tabella households): settimana, menù, spesa, frigo, gusti, budget, prezzi, cotture.
     Personale (tabella personal, una riga per persona): ricette sue, stati, etichette, raccolte, voti e ricordi, foto.
     Le persone di casa vedono le righe personali delle altre (e usano le loro ricette nel menù),
     ma il database lascia modificare a ognuna solo la propria. */
  var MINE = ["custom", "rmeta", "cols", "memories", "photos"];
  function partS(st) { var o = {}; Object.keys(st || {}).forEach(function (k) { if (MINE.indexOf(k) < 0) o[k] = st[k] }); return o }
  function partP(st) { var o = {}; MINE.forEach(function (k) { if (st && st[k] != null) o[k] = st[k] }); return o }
  function merge(s, p) { var o = clone(s || {}); MINE.forEach(function (k) { delete o[k]; if (p && p[k] != null) o[k] = clone(p[k]) }); return o }
  function stable(v) {
    if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
    if (v && typeof v === "object") return "{" + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined }).map(function (k) { return JSON.stringify(k) + ":" + stable(v[k]) }).join(",") + "}";
    return JSON.stringify(v);
  }
  function H(o, extra) { var x = clone(o || {}); delete x.updatedAt; var s = stable(x) + "|" + (extra || ""), h = 5381; for (var i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0; return h.toString(36) + "." + s.length }
  function hS(st) { return H(partS(st)) }
  function hP(st) { return H(partP(st), myName) }
  function emptyP(p) { return MINE.every(function (k) { var v = p[k]; return v == null || (Array.isArray(v) ? !v.length : typeof v === "object" ? !Object.keys(v).length : !v) }) }
  function hasData(o) { return o && typeof o === "object" && Object.keys(o).length > 0 }
  function othersOf(rows) {
    return (rows || []).filter(function (r) { return !user || r.user_id !== user.id }).map(function (r) {
      var s = r.state || {}; return { uid: r.user_id, name: r.name || "", custom: Array.isArray(s.custom) ? s.custom : [], photos: s.photos && typeof s.photos === "object" ? s.photos : {} };
    });
  }

  /* ---------- dopo l'accesso ---------- */
  function afterLogin() {
    var m = meta(); delete m.local; setMeta(m);
    return sb.from("members").select("household_id").limit(1).then(function (r) {
      if (r.error) throw r.error;
      if (!r.data || !r.data.length) { showAuth("home"); return }
      return sb.from("households").select("id,invite_code,state,updated_at").eq("id", r.data[0].household_id).single().then(function (q) {
        if (q.error) throw q.error; return useHome(q.data, false);
      });
    });
  }
  function first(x) { return Array.isArray(x) ? x[0] : x }
  function fetchPersonal() {
    return sb.from("personal").select("user_id,name,state,updated_at").eq("household_id", hid).then(function (r) { if (r.error) throw r.error; return r.data || [] });
  }
  function useHome(row, joined) {
    row = first(row); hid = row.id; code = row.invite_code || "";
    var m = meta(), isNew = m.hid !== hid;
    myName = (m.uid === user.id && m.name) || "";
    return fetchPersonal().then(function (rows) {
      hideAuth();
      reconcile(row, rows, true);
      if (isNew) api.toast(hasData(row.state) && Number(row.updated_at) ? (joined ? "Sei entrata nello spazio di casa: vedi lo stesso menù e la stessa spesa. Le tue ricette restano tue." : "Ho caricato i dati dello spazio di casa.") : "Spazio di casa pronto: i dati di questo dispositivo ora sono salvati online.");
      listen(); api.status(online() ? "cloud" : "offline"); api.render();
    });
  }
  /* Mette insieme quello che c'è online e quello che c'è sul dispositivo, parte per parte.
     Online più recente e qui nessuna modifica non salvata: si prende quello online.
     Online più recente e qui modifiche non salvate: si prende quello online e il nostro va messo da parte.
     Qui modifiche non salvate e online niente di nuovo: si salva online. */
  function reconcile(hrow, prows, force) {
    var m = meta(), loc = clone(api.get()), me = user.id;
    var mine = null; (prows || []).forEach(function (r) { if (r.user_id === me) mine = r });
    api.others(othersOf(prows));
    pHave = !!mine;
    if (!myName) myName = (mine && mine.name) || String(user.email || "").split("@")[0];
    var rat = Number(hrow.updated_at) || 0, rS = rat && hasData(hrow.state) ? partS(hrow.state) : null;
    var pat = mine ? Number(mine.updated_at) || 0 : 0, rP = mine && pat && hasData(mine.state) ? partP(mine.state) : null;
    var curS = hS(loc), curP = hP(loc);
    var firstS = m.hid !== hid || m.sh == null, firstP = firstS || m.uid !== me || m.ph == null;
    var takeS = null, takeP = null, aside = false, why = "", mergedS = false;
    if (!rS) remoteAt = rat;
    else if (firstS) { if (H(rS) !== curS) aside = true; takeS = rS; why = "i dati che c'erano su questo dispositivo prima di collegarti allo spazio di casa" }
    else if (rat !== remoteAt) {
      takeS = rS;
      if (curS !== m.sh) {
        var mg = api.mergeShared && api.mergeShared(rS, partS(loc));
        if (mg) { takeS = mg; mergedS = true }
        else { aside = true; why = "modifiche fatte mentre anche l'altra persona salvava" }
      }
    }
    if (!rP) {
      pRemoteAt = pat;
      if (firstP && m.uid && m.uid !== me && !emptyP(partP(loc))) { aside = true; why = "le ricette di chi usava prima questo dispositivo"; takeP = {} }
    }
    else if (firstP) { if (H(rP, myName) !== curP && !emptyP(partP(loc))) { aside = true; why = why || "le ricette che c'erano su questo dispositivo prima di entrare" } takeP = rP }
    else if (pat !== pRemoteAt) { if (curP !== m.ph) { aside = true; why = why || "modifiche alle tue ricette fatte da un altro tuo dispositivo nello stesso momento" } takeP = rP }
    m.hid = hid; m.code = code; m.email = user.email; m.uid = me; m.name = myName;
    if (firstS && !takeS) delete m.sh;
    if (firstP && !takeP) delete m.ph;
    setMeta(m);
    if (!takeS && !takeP) { push(); return }
    if (aside) putAside(loc, why);
    var nx = merge(takeS || partS(loc), takeP || partP(loc));
    nx.updatedAt = Math.max(Number(loc.updatedAt) || 0, rat, pat);
    if (aside && !firstS && !firstP) api.toast("Avete modificato insieme: tengo la versione più recente. La tua è messa da parte in Tu → Livello e ricordi → Backup.");
    api.adopt(nx, force, function () {
      var g = api.get(), q = meta();
      if (takeS) { remoteAt = rat; q.at = rat; q.sh = mergedS ? "unito" : hS(g) } // unito: le nostre spunte vanno ancora salvate
      if (takeP) { pRemoteAt = pat; q.pat = pat; q.ph = takeP === rP ? hP(g) : undefined; if (q.ph === undefined) delete q.ph }
      setMeta(q); push();
    });
  }

  /* ---------- scrittura ---------- */
  /* fast: per le spunte della spesa, che l'altra persona deve vedere subito. */
  function changed(fast) { if (!hid) return; clearTimeout(timer); timer = setTimeout(function () { timer = null; push() }, fast ? 120 : 700) }
  function push() {
    if (!hid || !user) return;
    if (busy) { again = true; return }
    if (!online()) { api.status("offline"); return }
    var st = clone(api.get()), m = meta(), s = partS(st), p = partP(st), hs = H(s), hp = H(p, myName);
    if (hs === m.sh && hp === m.ph) { api.status("cloud"); return }
    busy = true;
    var job = hs !== m.sh ? pushS(s, hs, st) : Promise.resolve(true);
    job.then(function (go) { return go && hp !== meta().ph ? pushP(p, hp, st) : null }).then(function () {
      api.status("cloud");
    }).catch(function (x) {
      api.status(online() ? "err" : "offline");
      if (online()) setTimeout(function () { if (!timer) push() }, 15000);
    }).then(function () {
      busy = false;
      if (again) { again = false; push() }
    });
  }
  function pushS(s, hs, st) {
    var nu = Math.max(Date.now(), remoteAt + 1); s.updatedAt = nu;
    return sb.from("households").update({ state: s, updated_at: nu }).eq("id", hid).eq("updated_at", remoteAt).select("updated_at").then(function (r) {
      if (r.error) throw r.error;
      if (r.data && r.data.length) { remoteAt = nu; var m = meta(); m.at = nu; m.sh = hs; setMeta(m); return true }
      return conflict(st).then(function () { return false });
    });
  }
  function pushP(p, hp, st) {
    var nu = Math.max(Date.now(), pRemoteAt + 1), q;
    var done = function (r) {
      if (r.error && !/duplicate|unique|already exists/i.test(r.error.message || "")) throw r.error;
      if (!r.error && r.data && r.data.length) { pRemoteAt = nu; pHave = true; var m = meta(); m.pat = nu; m.ph = hp; setMeta(m); return true }
      return conflict(st).then(function () { return false });
    };
    if (!pHave) q = sb.from("personal").insert({ user_id: user.id, household_id: hid, name: myName, state: p, updated_at: nu }).select("updated_at");
    else q = sb.from("personal").update({ state: p, name: myName, updated_at: nu }).eq("user_id", user.id).eq("updated_at", pRemoteAt).select("updated_at");
    return q.then(done);
  }
  /* Qualcun altro ha salvato mentre noi modificavamo: si rilegge tutto e si decide parte per parte. */
  function conflict() {
    return Promise.all([fetchRemote(), fetchPersonal()]).then(function (x) { reconcile(x[0], x[1], true); api.status("cloud") });
  }
  function fetchRemote() {
    return sb.from("households").select("state,updated_at").eq("id", hid).single().then(function (r) { if (r.error) throw r.error; return r.data });
  }
  /* Rilegge i dati online: dopo un avviso in tempo reale, quando l'app torna in primo piano o torna la rete. */
  function refresh() {
    if (!hid || !user || !online()) return;
    if (timer || busy) return; // c'è una nostra modifica in partenza: se qualcuno ha salvato, la scrittura lo scopre
    Promise.all([fetchRemote(), fetchPersonal()]).then(function (x) {
      if (timer || busy) return;
      reconcile(x[0], x[1], false); api.status("cloud");
    }).catch(function () { api.status(online() ? "err" : "offline") });
  }
  function listen() {
    if (chan || !sb.channel) return;
    chan = sb.channel("casa-" + hid).on("postgres_changes", { event: "UPDATE", schema: "public", table: "households", filter: "id=eq." + hid }, function (p) {
      var rat = p && p.new && Number(p.new.updated_at);
      if (rat && rat === remoteAt) return; // è la nostra scrittura
      refresh();
    }).on("postgres_changes", { event: "*", schema: "public", table: "personal", filter: "household_id=eq." + hid }, function (p) {
      var n = p && p.new;
      if (n && user && n.user_id === user.id && Number(n.updated_at) === pRemoteAt) return;
      refresh();
    }).subscribe();
  }
  function logout() {
    var done = function () {
      hid = null; code = ""; remoteAt = 0; pRemoteAt = 0; pHave = false; user = null; myName = "";
      if (chan && sb.removeChannel) { sb.removeChannel(chan) } chan = null;
      var m = meta(); delete m.hid; delete m.at; delete m.code; delete m.email; delete m.sh; delete m.ph; delete m.pat; setMeta(m);
      api.others([]);
      api.status("local"); api.render(); showAuth("login", "Sei uscita. I dati restano su questo dispositivo.");
    };
    sb.auth.signOut().then(done, done);
  }

  /* Cancellare l'account (richiesto dall'App Store): foto personali, poi dati online e account; infine i dati su questo telefono. */
  function listAll(dir) {
    return sb.storage.from(BUCKET).list(dir, { limit: 1000 }).then(function (r) { if (r.error) throw r.error; return (r.data || []).map(function (f) { return dir + "/" + f.name }) });
  }
  function deleteAccount() {
    if (!user) return Promise.reject(new Error("Serve l'accesso"));
    var mine = hid ? listAll(hid + "/" + user.id).then(function (paths) {
      var batches = []; for (var i = 0; i < paths.length; i += 100) batches.push(paths.slice(i, i + 100));
      return batches.reduce(function (p, b) { return p.then(function () { return sb.storage.from(BUCKET).remove(b) }) }, Promise.resolve());
    }) : Promise.resolve();
    return mine.then(function () { return sb.rpc("delete_my_account") }).then(function (r) {
      if (r && r.error) throw r.error;
      if (chan && sb.removeChannel) sb.removeChannel(chan); chan = null;
      return sb.auth.signOut({ scope: "local" }).catch(function () {});
    }).then(function () {
      try { Object.keys(localStorage).filter(function (k) { return k.indexOf("cosasicena") === 0 }).forEach(function (k) { localStorage.removeItem(k) }) } catch (e) {}
      hid = null; user = null;
    });
  }

  /* ---------- per l'app ---------- */
  window.CSCSync = {
    configured: function () { return !!(window.CSC_FAKE_SUPABASE || (C.url && C.key && window.supabase && window.supabase.createClient)) },
    start: function (a) {
      api = a;
      sb = window.CSC_FAKE_SUPABASE || window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "cosasicena.auth" } });
      if (sb.auth.onAuthStateChange) sb.auth.onAuthStateChange(function (ev, ses) { if (ev === "PASSWORD_RECOVERY") { recovering = true; user = ses && ses.user; setTimeout(function () { showAuth("newpass") }, 0) } });
      var a1 = $("#auth"); if (a1) { a1.addEventListener("submit", onAuthSubmit); a1.addEventListener("click", onAuthClick) }
      window.addEventListener("online", function () { if (hid) { api.status("cloud"); refresh() } });
      window.addEventListener("offline", function () { if (hid) api.status("offline") });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") refresh() });
      var m = meta();
      if (m.hid) { hid = m.hid; remoteAt = m.at || 0; pRemoteAt = m.pat || 0; code = m.code || ""; myName = m.name || ""; api.status(online() ? "cloud" : "offline") }
      sb.auth.getSession().then(function (r) {
        var s = r && r.data && r.data.session;
        if (s) { user = s.user; if (recovering) { showAuth("newpass"); return } return afterLogin() }
        hid = null; if (m.local) { api.status("local"); return } showAuth("login");
      }).catch(function () {
        if (hid) { api.status("offline"); return } if (!m.local) showAuth("login");
      });
    },
    changed: changed,
    active: function () { return !!hid },
    showLogin: function () { var m = meta(); delete m.local; setMeta(m); if (user) afterLogin().catch(function (x) { api.toast(errText(x)) }); else showAuth("login") },
    logout: logout,
    deleteAccount: deleteAccount,
    info: function () { var m = meta(); return { hid: hid, uid: (user && user.id) || m.uid || "", name: myName || m.name || "", linked: !!hid, email: (user && user.email) || m.email || "", code: code, local: !!m.local, aside: aside() } },
    /* Il nome con cui l'altra persona vede le tue ricette ("di Agnese"). */
    setName: function (n) { myName = String(n || "").trim().slice(0, 30); var m = meta(); m.name = myName; setMeta(m); changed() },
    putAside: putAside,
    /* Foto nello spazio privato della casa (Supabase Storage, contenitore "foto", cartella casa/persona). */
    photoUp: function (key, dataUrl) {
      if (!hid || !user) return Promise.reject(new Error("non collegata"));
      var b = dataUrl.split(","), bin = atob(b[1]), u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      var blob = new Blob([u], { type: "image/jpeg" });
      return sb.storage.from(BUCKET).upload(phPath(key), blob, { upsert: true, contentType: "image/jpeg" }).then(function (r) { if (r.error) throw r.error });
    },
    photoDown: function (key, owner) {
      if (!hid || !user) return Promise.reject(new Error("non collegata"));
      return sb.storage.from(BUCKET).download(phPath(key, owner)).then(function (r) {
        if (r.error) throw r.error;
        return new Promise(function (ok, ko) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result)) }; fr.onerror = ko; fr.readAsDataURL(r.data) });
      });
    },
    photoDel: function (key) {
      if (!hid || !user) return Promise.reject(new Error("non collegata"));
      return sb.storage.from(BUCKET).remove([phPath(key)]).then(function (r) { if (r.error) throw r.error });
    },
    /* Chiama un servizio dello spazio Supabase (es. "leggi-ricetta"). Serve l'accesso. */
    callFn: function (name, body) {
      if (!hid || !user) return Promise.reject(new Error("Serve l'accesso"));
      return sb.functions.invoke(name, { body: body }).then(function (r) {
        if (r.error) {
          var c = r.error.context;
          if (c && c.json) return c.json().then(function (j) { throw new Error((j && j.error) || "Il servizio non risponde") }, function () { throw new Error("Il servizio non risponde") });
          throw new Error(/fetch|network/i.test(r.error.message || "") ? "Non c'è rete" : "Il servizio non risponde");
        }
        return r.data;
      });
    },
    dropAside: function () { try { localStorage.removeItem(SAFE) } catch (e) {} },
    aside: aside
  };
})();
