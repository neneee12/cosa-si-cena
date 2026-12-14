/* Cosa si cena: accesso e sincronizzazione con Supabase.
   - Pagina di accesso con email e password, poi "spazio di casa" condiviso con un codice di 6 caratteri.
   - Tutto lo stato dell'app è un solo record JSON (tabella households). Il telefono resta la copia di lavoro:
     l'app parte e si usa senza rete, e sincronizza quando torna.
   - Scrittura ritardata di 700 ms e condizionata: si salva solo se il record online è ancora quello che conosciamo.
     Se nel frattempo l'altra persona ha salvato, si tiene la sua versione e la nostra viene messa da parte
     (Tu → Livello e ricordi → Backup), così nessuna modifica sparisce in silenzio. */
(function () {
  "use strict";
  var C = window.CSC_CONFIG || {};
  var META = "cosasicena.sync", SAFE = "cosasicena.messa-da-parte", BUCKET = "foto";
  function phPath(key) { return hid + "/" + String(key).replace(/[^A-Za-z0-9_-]/g, "_") + ".jpg" }
  var sb = null, api = null, user = null, hid = null, code = "", remoteAt = 0;
  var timer = null, busy = false, again = false, chan = null, mode = "login", msg = "";

  function $(s) { return document.querySelector(s) }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] }) }
  function meta() { try { return JSON.parse(localStorage.getItem(META) || "{}") || {} } catch (e) { return {} } }
  function setMeta(m) { try { localStorage.setItem(META, JSON.stringify(m)) } catch (e) {} }
  function clone(o) { return JSON.parse(JSON.stringify(o)) }
  /* Prima di sostituire i dati di questo dispositivo con quelli dello spazio di casa, li mettiamo da parte se sono diversi. */
  function differs(a, b) { if (!a) return false; var x = clone(a), y = clone(b || {}); delete x.updatedAt; delete y.updatedAt; return JSON.stringify(x) !== JSON.stringify(y) }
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
      '<div class="logo" aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M4 15h24a12 10 0 0 1-24 0z"/><path class="st" d="M12 5c-2 2 2 3 0 6M18 5c-2 2 2 3 0 6"/></svg></div>';
    if (mode === "home") {
      h += '<h1 id="authttl">Lo spazio di casa</h1><p class="muted">I dati dell\'app stanno in uno spazio condiviso. Chi lo crea riceve un codice di 6 caratteri da dare all\'altra persona.</p>' +
        '<button type="button" class="btn p big" data-auth="create">Crea lo spazio di casa</button>' +
        '<form data-auth="join" class="stack"><label class="f">Hai già un codice?<input type="text" name="code" maxlength="6" autocapitalize="characters" autocomplete="off" placeholder="Es. 4F7A2C" required></label><button class="btn big" type="submit">Entra nello spazio</button></form>' +
        '<button type="button" class="btn g" data-auth="logout">Esci dall\'account</button>';
    } else {
      var su = mode === "signup";
      h += '<h1 id="authttl">' + (su ? "Crea il tuo account" : "Cosa si cena") + '</h1><p class="muted">' + (su ? "Ognuna ha il suo account. Poi vi collegate allo stesso spazio di casa con un codice." : "Accedi per avere gli stessi dati su telefono e computer, e condividerli con chi cucina con te.") + '</p>' +
        '<form data-auth="' + (su ? "signup" : "login") + '" class="stack">' +
        '<label class="f">Email<input type="email" name="email" autocomplete="email" inputmode="email" autocapitalize="off" required></label>' +
        '<label class="f">Password' + (su ? " (almeno 6 caratteri)" : "") + '<input type="password" name="password" minlength="6" autocomplete="' + (su ? "new-password" : "current-password") + '" required></label>' +
        '<button class="btn p big" type="submit">' + (su ? "Crea account" : "Entra") + '</button></form>' +
        '<button type="button" class="btn g" data-auth="' + (su ? "tologin" : "tosignup") + '">' + (su ? "Hai già un account? Entra" : "Non hai un account? Creane uno") + '</button>' +
        '<button type="button" class="btn g small" data-auth="local">Usa senza account, solo su questo dispositivo</button>';
    }
    h += '<p class="small" id="authmsg" role="status" aria-live="polite">' + esc(msg) + '</p></div></div>';
    el.innerHTML = h;
  }
  function hideAuth() { var el = $("#auth"); if (el) el.innerHTML = ""; if (!document.querySelector(".ov,.cm")) document.body.classList.remove("lock") }
  function say(t) { msg = t; var p = $("#authmsg"); if (p) p.textContent = t }
  function busyBtn(on) { document.querySelectorAll("#auth button").forEach(function (b) { b.disabled = on }) }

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
    } else if (k === "join") {
      say("Cerco lo spazio...");
      sb.rpc("join_household", { code: String(fd.get("code") || "") }).then(function (r) {
        if (r.error) throw r.error; return useHome(r.data, true);
      }).catch(function (x) { say(errText(x)) }).then(done);
    }
  }
  function onAuthClick(e) {
    var b = e.target.closest("button[data-auth]"); if (!b || b.type === "submit") return;
    var k = b.dataset.auth;
    if (k === "tosignup") showAuth("signup");
    else if (k === "tologin") showAuth("login");
    else if (k === "local") { var m = meta(); m.local = true; setMeta(m); hideAuth(); api.status("local") }
    else if (k === "logout") logout();
    else if (k === "create") {
      busyBtn(true); say("Creo lo spazio di casa...");
      sb.rpc("create_household").then(function (r) { if (r.error) throw r.error; return useHome(r.data, false) })
        .catch(function (x) { say(errText(x)) }).then(function () { busyBtn(false) });
    }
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
  function useHome(row, joined) {
    row = first(row); hid = row.id; code = row.invite_code || "";
    var m = meta(), isNew = m.hid !== hid, local = api.get();
    var rat = Number(row.updated_at) || 0, remote = row.state && Object.keys(row.state).length ? row.state : null;
    hideAuth();
    if (!remote || rat === 0) {
      remoteAt = 0; save(m, isNew); push();
      api.toast("Spazio di casa pronto: i dati di questo dispositivo ora sono salvati online.");
    } else if (isNew) {
      if (differs(local, remote)) putAside(clone(local), "i dati che c'erano su questo dispositivo prima di collegarti allo spazio di casa");
      remoteAt = rat; save(m, isNew); api.adopt(remote, true);
      api.toast(joined ? "Sei entrata nello spazio di casa: vedi gli stessi dati." : "Ho caricato i dati dello spazio di casa.");
    } else {
      remoteAt = rat; save(m, isNew);
      if (rat > (local.updatedAt || 0)) api.adopt(remote, true); else if ((local.updatedAt || 0) > rat) push();
    }
    listen(); api.status(online() ? "cloud" : "offline"); api.render();
  }
  function save(m) { m.hid = hid; m.at = remoteAt; m.code = code; m.email = user && user.email; setMeta(m) }

  /* ---------- scrittura ---------- */
  function changed() { if (!hid) return; clearTimeout(timer); timer = setTimeout(function () { timer = null; push() }, 700) }
  function push() {
    if (!hid) return;
    if (busy) { again = true; return }
    if (!online()) { api.status("offline"); return }
    var st = clone(api.get()), nu = Math.max(Number(st.updatedAt) || 0, remoteAt + 1);
    st.updatedAt = nu; busy = true;
    sb.from("households").update({ state: st, updated_at: nu }).eq("id", hid).eq("updated_at", remoteAt).select("updated_at").then(function (r) {
      if (r.error) throw r.error;
      if (r.data && r.data.length) { remoteAt = nu; var m = meta(); m.at = remoteAt; setMeta(m); api.status("cloud"); return }
      return conflict(st);
    }).catch(function (x) {
      api.status(online() ? "err" : "offline");
      if (online()) setTimeout(function () { if (!timer) push() }, 15000);
    }).then(function () {
      busy = false;
      if (again) { again = false; push() }
    });
  }
  /* L'altra persona ha salvato mentre noi modificavamo: teniamo la sua versione e mettiamo da parte la nostra. */
  function conflict(mine) {
    return fetchRemote().then(function (row) {
      if (!row) return;
      putAside(mine, "modifiche fatte mentre anche l'altra persona salvava");
      remoteAt = Number(row.updated_at) || 0; var m = meta(); m.at = remoteAt; setMeta(m);
      api.adopt(row.state, true); api.status("cloud");
      api.toast("Avete modificato insieme: tengo la versione più recente. La tua è messa da parte in Tu → Livello e ricordi → Backup.");
    });
  }
  function fetchRemote() {
    return sb.from("households").select("state,updated_at").eq("id", hid).single().then(function (r) { if (r.error) throw r.error; return r.data });
  }
  /* Rilegge il record online: dopo un avviso in tempo reale, quando l'app torna in primo piano o torna la rete. */
  function refresh() {
    if (!hid || !online()) return;
    if (timer || busy) return; // c'è una nostra modifica in partenza: se l'altra persona ha salvato, la scrittura lo scopre
    fetchRemote().then(function (row) {
      var rat = Number(row.updated_at) || 0;
      if (rat > remoteAt) { remoteAt = rat; var m = meta(); m.at = rat; setMeta(m); api.adopt(row.state, false) }
      else if ((api.get().updatedAt || 0) > remoteAt) push();
      api.status("cloud");
    }).catch(function () { api.status(online() ? "err" : "offline") });
  }
  function listen() {
    if (chan || !sb.channel) return;
    chan = sb.channel("casa-" + hid).on("postgres_changes", { event: "UPDATE", schema: "public", table: "households", filter: "id=eq." + hid }, function (p) {
      var rat = p && p.new && Number(p.new.updated_at);
      if (rat && rat === remoteAt) return; // è la nostra scrittura
      refresh();
    }).subscribe();
  }
  function logout() {
    var done = function () {
      hid = null; code = ""; remoteAt = 0; user = null;
      if (chan && sb.removeChannel) { sb.removeChannel(chan) } chan = null;
      var m = meta(); delete m.hid; delete m.at; delete m.code; delete m.email; setMeta(m);
      api.status("local"); api.render(); showAuth("login", "Sei uscita. I dati restano su questo dispositivo.");
    };
    sb.auth.signOut().then(done, done);
  }

  /* ---------- per l'app ---------- */
  window.CSCSync = {
    configured: function () { return !!(window.CSC_FAKE_SUPABASE || (C.url && C.key && window.supabase && window.supabase.createClient)) },
    start: function (a) {
      api = a;
      sb = window.CSC_FAKE_SUPABASE || window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "cosasicena.auth" } });
      var a1 = $("#auth"); if (a1) { a1.addEventListener("submit", onAuthSubmit); a1.addEventListener("click", onAuthClick) }
      window.addEventListener("online", function () { if (hid) { api.status("cloud"); refresh(); if ((api.get().updatedAt || 0) > remoteAt) push() } });
      window.addEventListener("offline", function () { if (hid) api.status("offline") });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") refresh() });
      var m = meta();
      if (m.hid) { hid = m.hid; remoteAt = m.at || 0; code = m.code || ""; api.status(online() ? "cloud" : "offline") }
      sb.auth.getSession().then(function (r) {
        var s = r && r.data && r.data.session;
        if (s) { user = s.user; return afterLogin() }
        hid = null; if (m.local) { api.status("local"); return } showAuth("login");
      }).catch(function () {
        if (hid) { api.status("offline"); return } if (!m.local) showAuth("login");
      });
    },
    changed: changed,
    active: function () { return !!hid },
    showLogin: function () { var m = meta(); delete m.local; setMeta(m); if (user) afterLogin().catch(function (x) { api.toast(errText(x)) }); else showAuth("login") },
    logout: logout,
    info: function () { var m = meta(); return { hid: hid, linked: !!hid, email: (user && user.email) || m.email || "", code: code, local: !!m.local, aside: aside() } },
    putAside: putAside,
    /* Foto nello spazio privato della casa (Supabase Storage, contenitore "foto", cartella = id della casa). */
    photoUp: function (key, dataUrl) {
      if (!hid) return Promise.reject(new Error("non collegata"));
      var b = dataUrl.split(","), bin = atob(b[1]), u = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      var blob = new Blob([u], { type: "image/jpeg" });
      return sb.storage.from(BUCKET).upload(phPath(key), blob, { upsert: true, contentType: "image/jpeg" }).then(function (r) { if (r.error) throw r.error });
    },
    photoDown: function (key) {
      if (!hid) return Promise.reject(new Error("non collegata"));
      return sb.storage.from(BUCKET).download(phPath(key)).then(function (r) {
        if (r.error) throw r.error;
        return new Promise(function (ok, ko) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result)) }; fr.onerror = ko; fr.readAsDataURL(r.data) });
      });
    },
    photoDel: function (key) {
      if (!hid) return Promise.reject(new Error("non collegata"));
      return sb.storage.from(BUCKET).remove([phPath(key)]).then(function (r) { if (r.error) throw r.error });
    },
    dropAside: function () { try { localStorage.removeItem(SAFE) } catch (e) {} },
    aside: aside
  };
})();
