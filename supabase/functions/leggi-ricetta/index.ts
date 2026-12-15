// Cosa si cena: legge una pagina di ricette al posto dell'app (il browser non può leggere pagine di altri siti).
// Riceve { url }, risponde con nome, ingredienti, passi e tempo presi dai dati "Recipe" che quasi tutti i siti di ricette
// mettono nella pagina (schema.org, JSON-LD). Se mancano, risponde con il testo della pagina: l'app prova a leggerlo da sola.
// Solo per chi ha fatto l'accesso (Supabase controlla il token prima di chiamare questa funzione).

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MAX = 3_000_000;

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

// Niente indirizzi interni: solo siti pubblici su http o https.
function allowed(u: URL) {
  if (u.protocol !== "https:" && u.protocol !== "http:") return false;
  const h = u.hostname.toLowerCase();
  if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || !h.includes(".")) return false;
  if (/^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(":")) return false;
  return true;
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

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "Usa POST" }, 405);
  let url: URL;
  try { url = new URL(String((await req.json()).url || "").trim()) } catch { return reply({ error: "Link non valido" }, 400) }
  if (!allowed(url)) return reply({ error: "Link non valido" }, 400);

  let html = "";
  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(10_000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; CosaSiCena/1.0)", "Accept": "text/html,application/xhtml+xml", "Accept-Language": "it-IT,it;q=0.9" },
    });
    if (!res.ok) return reply({ error: "Il sito ha risposto " + res.status }, 502);
    if (!allowed(new URL(res.url))) return reply({ error: "Link non valido" }, 400);
    const buf = new Uint8Array(await res.arrayBuffer());
    html = new TextDecoder().decode(buf.slice(0, MAX));
  } catch {
    return reply({ error: "Non riesco ad aprire il sito" }, 502);
  }

  const title = clean((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(html) || [])[1] || "");
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try { data = JSON.parse(m[1].trim()) } catch { continue }
    const r = findRecipe(data);
    if (!r) continue;
    const ings = (Array.isArray(r.recipeIngredient) ? r.recipeIngredient : Array.isArray(r.ingredients) ? r.ingredients : []).map((x) => clean(text(x))).filter(Boolean);
    const st = steps(r.recipeInstructions);
    if (!ings.length && !st.length) continue;
    return reply({
      ok: true, kind: "recipe", url: url.href,
      name: clean(text(r.name)) || title,
      ingredients: ings.slice(0, 60),
      steps: st.slice(0, 40),
      minutes: minutes(r.totalTime) || minutes(r.cookTime) + minutes(r.prepTime),
      yield: clean(text(r.recipeYield)),
    });
  }
  // Nessun dato "Recipe": si manda il testo della pagina, l'app prova con il suo import da testo.
  const body = html.replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<(br|p|li|h\d|div|tr)[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ");
  const lines = body.split("\n").map(clean).filter((l) => l.length > 1);
  return reply({ ok: true, kind: "text", url: url.href, name: title, text: lines.join("\n").slice(0, 20_000) });
});
