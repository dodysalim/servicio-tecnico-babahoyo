// Chat público de la web. El navegador solo conoce esta URL y la clave publicable;
// las claves de Anthropic y OpenAI quedan en los secretos de Supabase.
import { clavePublica, claveServicio, dentroDeCuota, env, hmac, hoyEcuador, numero, proveedoresConfigurados, responder, validarHistorial } from "../_shared/asistente.ts";

Deno.serve(async (req) => {
  const origin = req.headers.get("origin") ?? "";
  const allowed = (env("ALLOWED_ORIGINS") || "https://dodysalim.github.io").split(",").map((x) => x.trim()).filter(Boolean);
  const cors: Record<string, string> = allowed.includes(origin)
    ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Headers": "content-type, apikey", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Max-Age": "600", "Vary": "Origin" }
    : {};
  const json = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });

  if (!allowed.includes(origin)) return json(403, { code: "origin_not_allowed" });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const pub = clavePublica();
  if (!pub || req.headers.get("apikey") !== pub) return json(401, { code: "invalid_api_key" });

  // La web pregunta esto al cargar: el botón del chat aparece solo si hay al menos un proveedor con clave.
  if (req.method === "GET") return json(200, { proveedores: proveedoresConfigurados() });
  if (req.method !== "POST") return json(405, { code: "method_not_allowed" });
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json") || !req.body) return json(415, { code: "content_type" });

  const secret = env("RATE_LIMIT_SECRET") || claveServicio();
  if (secret.length < 32 || proveedoresConfigurados().length === 0) return json(503, { code: "not_configured" });

  try {
    const reader = req.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      length += part.value.length;
      if (length > 16384) { await reader.cancel(); return json(413, { code: "payload_too_large" }); }
      chunks.push(part.value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const c of chunks) { bytes.set(c, offset); offset += c.length; }
    let body: Record<string, unknown>;
    try { body = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)); } catch { return json(400, { code: "invalid_json" }); }
    if (!body || typeof body !== "object" || Array.isArray(body)) return json(400, { code: "invalid_data" });
    const turnos = validarHistorial(body.mensajes);
    if (!turnos) return json(422, { code: "invalid_data" });

    // La IP del proxy es un control complementario, no una identidad.
    const ip = (req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ?? "unknown").slice(0, 128);
    const [porIp, global] = await Promise.all([hmac(secret, "chat-ip:" + ip), hmac(secret, "chat-global:" + hoyEcuador())]);
    const ok = await dentroDeCuota([
      { clave: porIp, limite: numero("ASISTENTE_LIMITE_HORA", 30), ventana: "hora" },
      { clave: global, limite: numero("ASISTENTE_LIMITE_DIARIO", 300), ventana: "dia" },
    ]);
    if (ok === null) return json(503, { code: "quota_unavailable" });
    if (!ok) return json(429, { code: "rate_limited" });

    const { texto, proveedor } = await responder(turnos, body.proveedor);
    return json(200, { respuesta: texto, proveedor });
  } catch {
    return json(500, { code: "internal_error" });
  }
});
