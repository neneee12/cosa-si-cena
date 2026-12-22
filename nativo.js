/* Funzioni da app vera, solo dentro l'app Android (Capacitor): notifiche per la cena, widget sulla Home,
   "Condividi → Cosa si cena", tasto Indietro, barra di stato, condivisione nativa.
   Sul sito e nella PWA non fa nulla: window.CSCNativo resta indefinito. */
(function () {
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
  var P = C.Plugins || {}, N = P.LocalNotifications, A = P.App, W = P.CosaSiCena, SB = P.SystemBars, SH = P.Share;
  var LS_ON = "cosasicena.notifiche", CH = "cene";
  var X = null; // funzioni che app.js presta con CSCNativo.collega()

  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v) } catch (e) { return null } }
  function ready() { var s = X && X.stato(); return !!(s && s.week) }
  function say(t) { if (X) X.toast(t) }
  function at(d, h, m) { return new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0, 0) }
  function key(d) { return (d.getFullYear() % 100) * 10000 + (d.getMonth() + 1) * 100 + d.getDate() }

  /* ---------- Le cene della settimana, come le vede chi usa questo telefono ---------- */
  function cene() {
    if (!ready()) return [];
    var me = X.meId(), out = [];
    X.stato().week.dinners.forEach(function (d, i) {
      var r = d.mode === "cook" ? X.recipe(d.rid) : null, dt = X.dateOfDinner(i);
      out.push({ i: i, d: d, r: r, dt: dt, mia: !!r && !(me && d.who && d.who !== "both" && d.who !== me) });
    });
    return out;
  }

  /* ---------- Notifiche locali: niente server, le programma il telefono ---------- */
  function avvisi() {
    var list = [], now = Date.now() + 60000;
    cene().forEach(function (c) {
      if (!c.r || !c.mia) return;
      var r = c.r, st = X.startTime(r).split(":").map(Number), k = key(c.dt), link = { link: "stasera" };
      var tips = X.prepTips(r, c.i), frozen = r.ings.filter(function (g) { return g.a === "C" }).map(function (g) { return g.n });
      if (frozen.length) list.push({ id: k * 10 + 1, at: at(c.dt, 9, 0), title: "Stasera: " + r.name, body: "Togli " + frozen.join(" e ") + " dal freezer e mettilo in frigo.", extra: link });
      if (r.ings.some(function (g) { return /secch/i.test(g.n) })) {
        var ieri = new Date(c.dt); ieri.setDate(ieri.getDate() - 1);
        list.push({ id: k * 10 + 2, at: at(ieri, 21, 0), title: "Domani: " + r.name, body: "Metti in ammollo i legumi secchi stasera.", extra: link });
      }
      var start = at(c.dt, st[0], st[1]), noon = at(c.dt, 16, 0);
      if (start - noon > 30 * 60000) list.push({ id: k * 10 + 3, at: noon, title: "Stasera: " + r.name, body: tips.filter(function (t) { return !/freezer|ammollo/.test(t) }).join(" "), extra: link });
      list.push({ id: k * 10 + 4, at: start, title: "È ora di cominciare", body: r.name + ": " + r.t + " minuti, a tavola alle " + X.stato().dinnerTime + ".", extra: { link: "cucina", rid: r.id } });
    });
    var sab = new Date(); sab.setDate(sab.getDate() + ((6 - sab.getDay() + 7) % 7));
    var s10 = at(sab, 10, 0); if (s10 < now) s10.setDate(s10.getDate() + 7);
    list.push({ id: 1, at: s10, title: "Il menù della settimana nuova", body: "È pronto: guardalo, cambia quello che non ti va e conferma. Poi c'è la spesa.", extra: { link: "piano" } });
    return list.filter(function (n) { return n.at.getTime() > now }).map(function (n) {
      return { id: n.id, title: n.title, body: n.body, schedule: { at: n.at, allowWhileIdle: true }, channelId: CH, smallIcon: "ic_stat_cena", iconColor: "#74d3bd", extra: n.extra, isExactNotification: false };
    });
  }
  var lastSig = "";
  function programma(force) {
    if (!N || ls(LS_ON) !== "1" || !ready()) return Promise.resolve();
    var list = avvisi(), sig = JSON.stringify(list);
    if (!force && sig === lastSig) return Promise.resolve();
    lastSig = sig;
    return N.getPending().then(function (p) {
      var ids = (p && p.notifications || []).map(function (n) { return { id: n.id } });
      return ids.length ? N.cancel({ notifications: ids }) : null;
    }).then(function () { return list.length ? N.schedule({ notifications: list }) : null }).catch(function () { lastSig = "" });
  }
  function attivaNotifiche() {
    if (!N) return;
    N.requestPermissions().then(function (p) {
      if (!p || p.display !== "granted") { say("Le notifiche sono spente: le puoi accendere da Impostazioni → App → Cosa si cena → Notifiche."); return }
      ls(LS_ON, "1");
      return N.createChannel({ id: CH, name: "Cene", description: "Promemoria per la cena di stasera", importance: 4, visibility: 1 }).catch(function () {})
        .then(function () { return programma(true) })
        .then(function () { say("Fatto: ti avviso nel pomeriggio e quando è ora di cominciare. Le notifiche seguono il menù da sole."); if (X) X.ridisegna() });
    }).catch(function () { say("Non riesco ad accendere le notifiche su questo telefono.") });
  }
  function spegniNotifiche() {
    ls(LS_ON, "0"); lastSig = "";
    if (N) N.getPending().then(function (p) { var ids = (p && p.notifications || []).map(function (n) { return { id: n.id } }); if (ids.length) return N.cancel({ notifications: ids }) }).catch(function () {});
    say("Notifiche spente."); if (X) X.ridisegna();
  }

  /* ---------- Widget sulla Home: il telefono lo ridisegna con questi dati ---------- */
  var lastW = "";
  function widget() {
    if (!W || !ready()) return;
    var giorni = cene().map(function (c) {
      return { data: X.iso(c.dt), piatto: c.r ? c.r.name : "", inizio: c.r ? X.startTime(c.r) : "", min: c.r ? c.r.t : 0, fuori: c.d.mode !== "cook", chi: c.d.who ? X.whoName(c.d.who) : "" };
    });
    var dati = JSON.stringify({ cena: X.stato().dinnerTime, giorni: giorni });
    if (dati === lastW) return; lastW = dati;
    W.aggiornaWidget({ dati: dati }).catch(function () { lastW = "" });
  }

  var t = null;
  function aggiorna() { clearTimeout(t); t = setTimeout(function () { widget(); programma(false) }, 1200) }

  /* ---------- Link dall'esterno: Condividi, scorciatoie dell'icona, widget, notifiche ---------- */
  function apri(link) {
    if (!link) return;
    if (link.immagine) { importaFoto(link.immagine, link.nome || "foto.jpg"); return }
    var h = link.hash || ""; if (!h) return;
    if (location.hash === "#" + h) try { history.replaceState(null, "", "#") } catch (e) {}
    location.hash = h;
  }
  function importaFoto(dataUrl, nome) {
    if (!X) return;
    fetch(dataUrl).then(function (r) { return r.blob() }).then(function (b) {
      X.importaFoto(new File([b], nome, { type: b.type || "image/jpeg" }));
    }).catch(function () { say("Non riesco a leggere questa foto.") });
  }
  function daNotifica(e) {
    var x = e && e.notification && e.notification.extra || {};
    if (x.link === "cucina" && x.rid && X && X.recipe(x.rid)) { X.cucina(x.rid); return }
    if (x.link) apri({ hash: x.link === "cucina" ? "stasera" : x.link });
  }

  /* ---------- Tasto Indietro di Android: chiude quello che è aperto, poi torna a Oggi, poi esce ---------- */
  function indietro() { if (!(X && X.indietro()) && A) A.minimizeApp() }

  /* ---------- Barra di stato chiara o scura come il tema dell'app ---------- */
  function barra() {
    if (!SB) return;
    var dark = document.documentElement.getAttribute("data-theme") !== "light";
    SB.setStyle({ style: dark ? "DARK" : "LIGHT" }).catch(function () {});
  }

  /* ---------- Condividi nativo (il WebView di Android non ha navigator.share) ---------- */
  if (SH && !navigator.share) {
    navigator.share = function (d) {
      d = d || {};
      if (d.files && d.files.length) return Promise.reject(new Error("files"));
      return SH.share({ title: d.title || "", text: d.text || "", url: d.url || "", dialogTitle: "Condividi" });
    };
  }

  window.CSCNativo = {
    android: C.getPlatform() === "android",
    notifiche: !!N,
    notificheAccese: function () { return ls(LS_ON) === "1" },
    attivaNotifiche: attivaNotifiche,
    spegniNotifiche: spegniNotifiche,
    aggiorna: aggiorna,
    collega: function (api) { X = api; aggiorna() }
  };

  function avvio() {
    aggiorna(); barra();
    new MutationObserver(barra).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    if (A) {
      A.addListener("backButton", indietro);
      A.addListener("appStateChange", function (s) { if (s && s.isActive) { lastSig = ""; lastW = ""; aggiorna() } });
    }
    if (N) N.addListener("localNotificationActionPerformed", daNotifica);
    if (W) {
      W.addListener("link", apri);
      W.prendiLink().then(apri).catch(function () {});
    }
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvio); else avvio();
})();
