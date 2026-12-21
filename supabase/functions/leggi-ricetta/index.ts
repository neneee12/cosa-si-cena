// Cosa si cena: legge una pagina di ricette al posto dell'app (il browser non può leggere pagine di altri siti).
// Riceve { url }, risponde con nome, ingredienti, passi e tempo presi dai dati "Recipe" che quasi tutti i siti di ricette
// mettono nella pagina (schema.org, JSON-LD). Se mancano, risponde con il testo della pagina: l'app prova a leggerlo da sola.
// Per i video di YouTube chiede titolo e descrizione al servizio ufficiale di Google (segreto YOUTUBE_API_KEY, gratis);
// se nella descrizione c'è il link alla ricetta scritta, legge quella.
// Solo per chi ha fatto l'accesso (Supabase controlla il token prima di chiamare questa funzione).
import { recipeLinks, videoId } from "./youtube.ts";

// Solo l'app può chiamarla dal browser: il sito su GitHub Pages, l'app iPhone (Capacitor) e le prove in locale.
const ORIGINS = ["https://neneee12.github.io", "capacitor://localhost", "http://localhost", "https://localhost"];
function corsFor(req: Request) {
  const o = req.headers.get("origin") || "";
  const ok = ORIGINS.some((x) => o === x || o.startsWith(x + ":"));
  return { ...CORS, "Access-Control-Allow-Origin": ok ? o : ORIGINS[0], "Vary": "Origin" };
}
const CORS = {
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MAX = 3_000_000;
let HEAD: Record<string, string> = CORS;

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...HEAD, "Content-Type": "application/json" } });
}

// Niente indirizzi interni: solo siti pubblici su http o https.
function allowed(u: URL) {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":") || h.includes("[")) return false;
  if (u.username || u.password) return false;
  if (u.port && u.port !== "80" && u.port !== "443") return false;
  return true;
}

// Un nome come "127.0.0.1.nip.io" sembra pubblico ma porta dentro: si controlla anche l'indirizzo vero.
function privateIp(ip: string): boolean {
  if (ip.includes(":")) {
    const x = ip.toLowerCase();
    if (x === "::1" || x === "::" || x.startsWith("fc") || x.startsWith("fd") || x.startsWith("fe80")) return true;
    const m = /::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(x); return m ? privateIp(m[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 0 || a === 10 || a === 127 || a >= 224 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || (a === 198 && (b === 18 || b === 19));
}
async function publicHost(h: string) {
  if (typeof Deno.resolveDns !== "function") return true;
  const all: string[] = [];
  for (const t of ["A", "AAAA"] as const) { try { all.push(...await Deno.resolveDns(h, t)) } catch { /* nessun record di questo tipo */ } }
  // Se un indirizzo è interno si blocca; se la ricerca non trova nulla decide fetch (un nome inesistente fallisce lì).
  return !all.some(privateIp);
}

// Segue i reindirizzamenti a mano (al massimo 5), controllando ogni indirizzo; legge al massimo MAX byte.
async function fetchPage(start: URL) {
  let url = start;
  for (let hop = 0; hop < 6; hop++) {
    if (!allowed(url) || !(await publicHost(url.hostname))) throw new Error("blocked");
    const res = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CosaSiCena/1.0)", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "it-IT,it;q=0.9" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      await res.body?.cancel(); url = new URL(res.headers.get("location")!, url); continue;
    }
    if (!res.ok) { await res.body?.cancel(); return { status: res.status, url, html: "" } }
    const type = res.headers.get("content-type") || "";
    if (type && !/html|xml|text\/plain/i.test(type)) { await res.body?.cancel(); throw new Error("blocked") }
    const reader = res.body!.getReader(); const parts: Uint8Array[] = []; let got = 0;
    while (got < MAX) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got += value.length }
    await reader.cancel().catch(() => {});
    const buf = new Uint8Array(Math.min(got, MAX)); let o = 0;
    for (const p of parts) { const n = Math.min(p.length, buf.length - o); buf.set(p.subarray(0, n), o); o += n; if (o >= buf.length) break }
    return { status: 200, url, html: new TextDecoder().decode(buf) };
  }
  throw new Error("blocked");
}

function text(x: unknown): string {
  if (x == null) return "";
  if (typeof x === "string") return x;
  if (typeof x === "number") return String(x);
  if (Array.isArray(x)) return x.map(text).filter(Boolean).join(" ");
  if (typeof x === "object") {
    const o = x as Record<string, unknown>;
    return text(o.text ?? o.name ?? o["@value"] ?? "");
  }
  return "";
}
function clean(s: string) {
  return s.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/\s+/g, " ").trim();
}
function steps(x: unknown): string[] {
  if (!x) return [];
  if (typeof x === "string") return x.split(/\n+|(?<=\.)\s+(?=[A-ZÀ-Ý])/).map(clean).filter(Boolean);
  if (Array.isArray(x)) return x.flatMap(steps);
  if (typeof x === "object") {
    const o = x as Record<string, unknown>;
    if (o.itemListElement) return steps(o.itemListElement);
    return [clean(text(o))].filter(Boolean);
  }
  return [];
}
function minutes(iso: unknown): number {
  const m = /P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/i.exec(String(iso || ""));
  if (!m) return 0;
  return (Number(m[1] || 0) * 24 + Number(m[2] || 0)) * 60 + Number(m[3] || 0);
}
function findRecipe(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) { for (const n of node) { const r = findRecipe(n); if (r) return r } return null }
  const o = node as Record<string, unknown>;
  const t = o["@type"];
  if (t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"))) return o;
  for (const k of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement"]) {
    const r = findRecipe(o[k]); if (r) return r;
  }
  return null;
}

function pageTitle(html: string) {
  return clean((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || "");
}
// La ricetta dai dati "Recipe" della pagina, oppure null.
function recipeFrom(html: string, url: URL) {
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try { data = JSON.parse(m[1].trim()) } catch { continue }
    const r = findRecipe(data);
    if (!r) continue;
    const ings = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : Array.isArray(r.ingredients) ? r.ingredients : []).map((x) => clean(text(x))).filter(Boolean);
    const st = steps(r.recipeInstructions);
    if (!ings.length && !st.length) continue;
    return {
      ok: true, kind: "recipe", url: url.href,
      name: clean(text(r.name)) || pageTitle(html),
      ingredients: ings.slice(0, 60),
      steps: st.slice(0, 40),
      minutes: minutes(r.totalTime) || minutes(r.cookTime) + minutes(r.prepTime),
      yield: clean(text(r.recipeYield)),
    };
  }
  return null;
}

// Un video di YouTube: titolo e descrizione, o la ricetta scritta se la descrizione la collega. La chiave non esce mai da qui.
async function readVideo(id: string) {
  const key = Deno.env.get("YOUTUBE_API_KEY");
  if (!key) return reply({ error: "La lettura dei video di YouTube non è ancora attiva" }, 503);
  let sn: { title?: string; description?: string } | undefined;
  try {
    const res = await fetch("https://www.googleapis.com/youtube/v3/videos?part=snippet&id=" + id, { headers: { "X-Goog-Api-Key": key }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) { console.error("youtube", res.status); await res.body?.cancel(); return reply({ error: res.status === 403 || res.status === 429 ? "YouTube per ora non risponde, riprova più tardi" : "Non riesco a leggere questo video" }, 502) }
    sn = (await res.json()).items?.[0]?.snippet;
  } catch { return reply({ error: "Non riesco a leggere questo video" }, 502) }
  if (!sn) return reply({ error: "Questo video non c'è o è privato" }, 404);
  const video = "https://www.youtube.com/watch?v=" + id, desc = String(sn.description || "").slice(0, 20_000);
  for (const l of recipeLinks(desc)) {
    try {
      const page = await fetchPage(new URL(l)), r = page.status === 200 ? recipeFrom(page.html, page.url) : null;
      if (r && r.ingredients.length && r.steps.length) return reply({ ...r, video });
    } catch { /* il sito non si apre: resta la descrizione */ }
  }
  return reply({ ok: true, kind: "video", url: video, name: String(sn.title || ""), text: desc });
}

Deno.serve(async (req) => {
  HEAD = corsFor(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: HEAD });
  if (req.method !== "POST") return reply({ error: "Usa POST" }, 405);
  let url: URL;
  try { const u = String((await req.json()).url || "").trim(); if (u.length > 2000) throw 0; url = new URL(u) } catch { return reply({ error: "Link non valido" }, 400) }
  if (!allowed(url)) return reply({ error: "Link non valido" }, 400);

  const vid = videoId(url);
  if (vid === null) return reply({ error: "Questo link di YouTube non porta a un video" }, 400);
  if (vid) return await readVideo(vid);

  let html = "";
  try {
    const page = await fetchPage(url);
    if (page.status !== 200) return reply({ error: "Il sito ha risposto " + page.status }, 502);
    html = page.html; url = page.url;
  } catch (e) {
    if (e instanceof Error && e.message === "blocked") return reply({ error: "Link non valido" }, 400);
    return reply({ error: "Non riesco ad aprire il sito" }, 502);
  }

  const r = recipeFrom(html, url);
  if (r) return reply(r);
  // Nessun dato "Recipe": si manda il testo della pagina, l'app prova con il suo import da testo.
  const body = html.replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|p|li|h\d|div|tr)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  const lines = body.split("\n").map(clean).filter((l) => l.length > 1);
  return reply({ ok: true, kind: "text", url: url.href, name: pageTitle(html), text: lines.join("\n").slice(0, 20_000) });
});
