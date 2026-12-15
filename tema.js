/* Tema chiaro o scuro, prima di disegnare la pagina (così non lampeggia): "auto" segue l'iPhone. */
(function () {
  var t = "auto"; try { t = localStorage.getItem("cosasicena.tema") || "auto" } catch (e) {}
  var d = document.documentElement;
  function apply() {
    var dark = t === "dark" || (t === "auto" && !(window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches));
    d.setAttribute("data-theme", dark ? "dark" : "light");
    var m = document.querySelectorAll('meta[name="theme-color"]');
    for (var i = 0; i < m.length; i++) { m[i].setAttribute("content", dark ? "#231e33" : "#f6f4fa"); m[i].removeAttribute("media") }
    var sb = document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]'); if (sb) sb.setAttribute("content", dark ? "black-translucent" : "default");
  }
  window.CSCTheme = { get: function () { return t }, set: function (v) { t = v; try { localStorage.setItem("cosasicena.tema", v) } catch (e) {} apply() } };
  apply();
  if (window.matchMedia) { var q = matchMedia("(prefers-color-scheme: light)"); if (q.addEventListener) q.addEventListener("change", apply); else if (q.addListener) q.addListener(apply) }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", apply);
})();
