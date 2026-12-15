// Cosa si cena: legge con Claude la foto di una ricetta, anche scritta a mano.
// Riceve { image: base64 senza intestazione, media: "image/jpeg" }, risponde { ok, text } con la ricetta
// in un testo semplice che l'app sa già leggere (nome, "Ingredienti:", "Preparazione:").
// Solo per chi ha fatto l'accesso (Supabase controlla il token). La chiave sta nel segreto ANTHROPIC_API_KEY.
import Anthropic from "npm:@anthropic-ai/sdk";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const MEDIA = ["image/jpeg", "image/png", "image/webp"];
const MAX_B64 = 6_000_000;
const MODEL = Deno.env.get("CLAUDE_MODEL") || "claude-opus-5-5";

const SYSTEM = `Trascrivi la ricetta che vedi nella foto: può essere stampata, su uno schermo o scritta a mano.
Rispondi solo con la ricetta, in italiano, in questo formato e nient'altro:

Nome della ricetta
Per N persone (solo se è indicato)
Tempo totale: N minuti (solo se è indicato)
Ingredienti:
una riga per ingrediente, con quantità e unità prima del nome se ci sono (es. "200 g farina")
Preparazione:
1. un passo per riga, numerati

Copia fedelmente quello che è scritto, senza aggiungere ingredienti o passi che non ci sono.
Se una parola non si legge, scrivi la tua ipotesi migliore seguita da (?).
Se nella foto non c'è una ricetta, rispondi solo: NESSUNA RICETTA`;

function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return reply({ error: "Usa POST" }, 405);
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return reply({ error: "La lettura con Claude non è ancora attiva: manca la chiave." }, 503);

  let image = "", media = "image/jpeg";
  try {
    const b = await req.json();
    image = String(b.image || "").replace(/^data:[^,]+,/, "");
    media = String(b.media || media);
  } catch { return reply({ error: "Richiesta non valida" }, 400) }
  if (!image || image.length > MAX_B64 || !MEDIA.includes(media)) return reply({ error: "Foto non valida o troppo grande" }, 400);

  const client = new Anthropic({ apiKey: key });
  try {
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 8000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: SYSTEM,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: media as "image/jpeg" | "image/png" | "image/webp", data: image } },
          { type: "text", text: "Ecco la foto della ricetta." },
        ],
      }],
    });
    if (res.stop_reason === "refusal") return reply({ error: "Claude non ha voluto leggere questa foto." }, 422);
    let text = "";
    for (const b of res.content as Array<{ type: string; text?: string }>) if (b.type === "text" && b.text) text += b.text + "\n";
    text = text.trim();
    if (!text || /^NESSUNA RICETTA/i.test(text)) return reply({ error: "Nella foto non vedo una ricetta." }, 422);
    return reply({ ok: true, text });
  } catch (e) {
    if (e instanceof Anthropic.AuthenticationError) return reply({ error: "La chiave di Claude non funziona: controllala." }, 502);
    if (e instanceof Anthropic.PermissionDeniedError) return reply({ error: "La chiave di Claude non ha i permessi giusti." }, 502);
    if (e instanceof Anthropic.RateLimitError) return reply({ error: "Troppe foto di fila: riprova tra un minuto." }, 429);
    if (e instanceof Anthropic.BadRequestError && /credit/i.test(String(e.message))) return reply({ error: "Il credito di Claude è finito: ricaricalo." }, 402);
    if (e instanceof Anthropic.APIError) return reply({ error: "Claude non risponde, riprova tra poco." }, 502);
    return reply({ error: "Non riesco a leggere la foto." }, 500);
  }
});
