// Riconosce i link di YouTube e trova, nella descrizione di un video, il link alla ricetta scritta.
// Qui non c'è rete: così si prova con node test/test-youtube.js.

// Il codice del video da youtube.com/watch?v=, /shorts/, /live/, /embed/ e youtu.be; "" se il link non è di YouTube, null se lo è ma non porta a un video.
export function videoId(u: URL): string | null {
  const h = u.hostname.toLowerCase().replace(/^(www|m|music)\./, "");
  let id = "";
  if (h === "youtu.be") id = u.pathname.split("/")[1] || "";
  else if (h === "youtube.com" || h === "youtube-nocookie.com") id = u.searchParams.get("v") || (/^\/(?:shorts|live|embed|v)\/([^/]+)/.exec(u.pathname) || [])[1] || "";
  else return "";
  return /^[\w-]{11}$/.test(id) ? id : null;
}

// Social, negozi e simili: non portano mai alla ricetta.
const NOT_RECIPE = /(^|\.)(youtube\.com|youtu\.be|instagram\.com|facebook\.com|fb\.com|tiktok\.com|twitter\.com|x\.com|pinterest\.[a-z.]+|threads\.net|t\.me|telegram\.me|whatsapp\.com|wa\.me|amazon\.[a-z.]+|amzn\.to|amzn\.eu|apple\.co|apple\.com|google\.com|linktr\.ee|patreon\.com|spotify\.com|twitch\.tv)$/i;

// I link sulla stessa riga (o su quella dopo) di parole come "ricetta", "ingredienti", "dosi", "procedimento". Al massimo 2.
export function recipeLinks(text: string): string[] {
  const out: string[] = [], lines = text.split(/\r?\n/), key = /\bricett[ae]\b|ingredient|\bdosi\b|procediment|preparazione|\brecipe\b/i;
  lines.forEach((l, i) => {
    for (const m of l.matchAll(/https?:\/\/[^\s<>"')\]]+/g)) {
      const before = l.replace(/https?:\/\/\S+/g, " "), prev = before.replace(/[^a-zà-ù]/gi, "") ? "" : lines[i - 1] || "";
      if (!key.test(before) && !key.test(prev.replace(/https?:\/\/\S+/g, " "))) continue;
      let u: URL; try { u = new URL(m[0].replace(/[.,;:!]+$/, "")) } catch { continue }
      if (NOT_RECIPE.test(u.hostname) || u.pathname.length < 2 || out.includes(u.href)) continue;
      out.push(u.href);
    }
  });
  return out.slice(0, 2);
}
