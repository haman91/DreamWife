// backend/worker.js (Cloudflare Worker + Workers AI)
const ALLOWED_ORIGINS = new Set([
  "https://haman91.github.io"
]);

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 8;
const buckets = new Map();

function corsHeaders(origin) {
  const allowOrigin = ALLOWED_ORIGINS.has(origin)
    ? origin
    : "https://haman91.github.io";

  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Vary": "Origin"
  };
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = buckets.get(ip) || { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + RATE_LIMIT_WINDOW_MS;
  }
  entry.count += 1;
  buckets.set(ip, entry);
  return entry.count <= RATE_LIMIT_MAX;
}

function sanitizeText(val, maxLen = 180) {
  return String(val ?? "")
    .replace(/[\r\n]+/g, " ")
    .replace(/[<>]/g, "")
    .trim()
    .slice(0, maxLen);
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const headers = corsHeaders(origin);

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers });
    }

    const url = new URL(request.url);
    if (request.method !== "POST" || url.pathname !== "/api/generate") {
      return new Response(JSON.stringify({ error: "Not found" }), {
        status: 404,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    if (!env.AI) {
      return new Response(JSON.stringify({ error: "اربط Workers AI باسم AI من إعدادات الـ Worker أولًا." }), {
        status: 500,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    const ip = request.headers.get("CF-Connecting-IP") || "unknown";
    if (!checkRateLimit(ip)) {
      return new Response(JSON.stringify({ error: "تجاوزت الحد المسموح، جرّب بعد دقيقة." }), {
        status: 429,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "JSON غير صالح" }), {
        status: 400,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }

    const ageRange = sanitizeText(body.ageRange, 40);
    const skinTone = sanitizeText(body.skinTone, 80);
    const hairStyle = sanitizeText(body.hairStyle, 100);
    const eyes = sanitizeText(body.eyes, 100);
    const expression = sanitizeText(body.expression, 80);
    const extraNotes = sanitizeText(body.extraNotes, 220);

    const prompt = [
      `Candid natural editorial portrait photograph of a ${ageRange} woman,`,
      `${skinTone}, ${hairStyle}, ${eyes}, ${expression}.`,
      extraNotes ? `${extraNotes}.` : "",
      "Shot on 85mm lens, soft natural daylight, authentic skin texture, pores, fine hairs,",
      "subtle film grain, unretouched, realistic proportions, neutral soft background."
    ].filter(Boolean).join(" ");

    try {
      const result = await env.AI.run("@cf/black-forest-labs/flux-1-schnell", {
        prompt,
        num_steps: 4
      });

      if (!result || !result.image) {
        return new Response(JSON.stringify({ error: "لم يرجع النموذج صورة" }), {
          status: 502,
          headers: { ...headers, "Content-Type": "application/json" }
        });
      }

      const imageUrl = `data:image/jpeg;base64,${result.image}`;

      return new Response(JSON.stringify({ imageUrl }), {
        status: 200,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "فشل توليد الصورة", details: String(err?.message || err).slice(0, 200) }), {
        status: 500,
        headers: { ...headers, "Content-Type": "application/json" }
      });
    }
  }
};
