// Webhook de Messenger para la página de Facebook "Servicio Técnico Dody Dueñas".
// Meta llama aquí; la función responde con Claude o ChatGPT usando el mismo núcleo que la web.
// Secretos: META_APP_SECRET, MESSENGER_VERIFY_TOKEN, MESSENGER_PAGE_TOKEN (y las claves de IA).
import { claveServicio, limpio, dentroDeCuota, enPausa, env, hmac, hoyEcuador, numero, proveedoresConfigurados, responder, RESPUESTA_SEGURA, type Turno, WHATSAPP } from "../_shared/asistente.ts";

const GRAPH = () => `https://graph.facebook.com/${env("META_GRAPH_VERSION") || "v27.0"}`;
const HORAS_PAUSA = () => Math.min(numero("MESSENGER_PAUSA_HORAS", 12), 48);
const BIENVENIDA = "Hola, soy el asistente virtual (una IA) de Servicio Técnico Dody Dueñas. Te ayudo con precios y fallas; Dody confirma las visitas por WhatsApp. Escribe \"Dody\" si prefieres que te responda Dody directamente.";
const A_DODY = `Listo, le aviso a Dody para que te responda él. Si es urgente, escríbele por WhatsApp al 099 798 2699 (${WHATSAPP}).`;
const ADJUNTO = `Recibí tu archivo, pero todavía no puedo ver fotos ni audios. Cuéntame en texto qué le pasa al equipo, o mándale la foto a Dody por WhatsApp (${WHATSAPP}).`;

// Memoria corta por conversación dentro de esta instancia (se pierde si la función se reinicia).
const historial = new Map<string, { turnos: Turno[]; hasta: number }>();
const vistos = new Map<string, number>();

const igualSeguro = (a: string, b: string) => {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
};

async function firmaValida(cuerpo: Uint8Array<ArrayBuffer>, cabecera: string | null): Promise<boolean> {
  const secreto = env("META_APP_SECRET");
  if (!secreto || !cabecera?.startsWith("sha256=")) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secreto), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const firma = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, cuerpo)), (b) => b.toString(16).padStart(2, "0")).join("");
  return igualSeguro(firma, cabecera.slice(7).toLowerCase());
}

async function enviar(psid: string, cuerpo: Record<string, unknown>) {
  const r = await fetch(`${GRAPH()}/me/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + env("MESSENGER_PAGE_TOKEN") },
    body: JSON.stringify({ recipient: { id: psid }, ...cuerpo }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!r?.ok) console.error("messenger_send", r?.status ?? "red");
}
const texto = (psid: string, t: string) => enviar(psid, { messaging_type: "RESPONSE", message: { text: t.slice(0, 1900) } });

// deno-lint-ignore no-explicit-any
async function atender(ev: any, secreto: string) {
  const psid = String(ev?.sender?.id ?? ""), mensaje = ev?.message;
  if (!mensaje) return;

  // Eco: un mensaje que la página envió. Si no lo mandó esta app, lo escribió Dody: el bot se pausa.
  if (mensaje.is_echo) {
    const cliente = String(ev?.recipient?.id ?? "");
    const app = env("META_APP_ID");
    if (app && /^\d{5,32}$/.test(cliente) && String(mensaje.app_id ?? "") !== app) {
      await enPausa(await hmac(secreto, "msn-pausa:" + cliente), true, HORAS_PAUSA());
      historial.delete(cliente);
    }
    return;
  }
  if (!/^\d{5,32}$/.test(psid)) return;

  const mid = String(mensaje.mid ?? "");
  if (mid) { if (vistos.has(mid)) return; vistos.set(mid, Date.now()); }
  if (vistos.size > 2000) for (const [k, t] of vistos) if (Date.now() - t > 3600_000) vistos.delete(k);

  const clavePausa = await hmac(secreto, "msn-pausa:" + psid);
  const t = (limpio(mensaje.text, 4000) ?? "").slice(0, 600);

  if (/^(quiero |puedo )?(hablar|chatear) con (dody|un humano|una persona|un asesor|el t[eé]cnico)[\s.!?]*$|^(dody|humano|asesor)[\s.!?]*$/i.test(t)) {
    await enPausa(clavePausa, true, HORAS_PAUSA());
    historial.delete(psid);
    return texto(psid, A_DODY);
  }
  const pausa = await enPausa(clavePausa, false, HORAS_PAUSA());
  if (pausa !== false) return; // En pausa o sin base: deja la conversación a Dody.
  if (!t) return mensaje.attachments ? texto(psid, ADJUNTO) : undefined;

  const ok = await dentroDeCuota([
    { clave: await hmac(secreto, "msn-psid:" + psid), limite: numero("MESSENGER_LIMITE_HORA", 30), ventana: "hora" },
    { clave: await hmac(secreto, "chat-global:" + hoyEcuador()), limite: numero("ASISTENTE_LIMITE_DIARIO", 300), ventana: "dia" },
  ]);
  if (ok !== true) return texto(psid, RESPUESTA_SEGURA);

  const previo = historial.get(psid);
  const nuevo = !previo || previo.hasta < Date.now();
  const turnos: Turno[] = [...(nuevo ? [] : previo.turnos), { role: "user", content: t } as Turno].slice(-9);
  while (turnos[0]?.role !== "user") turnos.shift();

  await enviar(psid, { sender_action: "typing_on" });
  const { texto: respuesta } = await responder(turnos);
  const final = nuevo ? BIENVENIDA + "\n\n" + respuesta : respuesta;
  historial.set(psid, { turnos: [...turnos, { role: "assistant", content: respuesta } as Turno].slice(-8), hasta: Date.now() + 30 * 60_000 });
  if (historial.size > 500) for (const [k, v] of historial) if (v.hasta < Date.now()) historial.delete(k);
  await texto(psid, final);
}

Deno.serve(async (req) => {
  const url = new URL(req.url);

  // Verificación del webhook al configurarlo en Meta.
  if (req.method === "GET") {
    const token = env("MESSENGER_VERIFY_TOKEN");
    const challenge = url.searchParams.get("hub.challenge") ?? "";
    if (token.length >= 16 && url.searchParams.get("hub.mode") === "subscribe" && igualSeguro(url.searchParams.get("hub.verify_token") ?? "", token) && /^[\w-]{1,128}$/.test(challenge)) {
      return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
    }
    return new Response("forbidden", { status: 403 });
  }
  if (req.method !== "POST" || !req.body) return new Response("method_not_allowed", { status: 405 });

  const crudo = new Uint8Array(await req.arrayBuffer());
  if (crudo.length > 262144) return new Response("payload_too_large", { status: 413 });
  if (!(await firmaValida(crudo, req.headers.get("x-hub-signature-256")))) return new Response("invalid_signature", { status: 401 });

  const secreto = env("RATE_LIMIT_SECRET") || claveServicio();
  if (secreto.length < 32 || !env("MESSENGER_PAGE_TOKEN") || proveedoresConfigurados().length === 0) return new Response("not_configured", { status: 503 });

  // deno-lint-ignore no-explicit-any
  let datos: any;
  try { datos = JSON.parse(new TextDecoder().decode(crudo)); } catch { return new Response("invalid_json", { status: 400 }); }
  if (datos?.object !== "page" || !Array.isArray(datos.entry)) return new Response("ignored", { status: 200 });

  const pagina = env("MESSENGER_PAGE_ID");
  const eventos = datos.entry
    .filter((e: { id?: unknown }) => !pagina || String(e?.id) === pagina)
    .flatMap((e: { messaging?: unknown }) => (Array.isArray(e?.messaging) ? e.messaging : []))
    .slice(0, 20);

  // Meta pide responder 200 en menos de 5 segundos: el trabajo sigue en segundo plano.
  const trabajo = (async () => { for (const ev of eventos) { try { await atender(ev, secreto); } catch { console.error("messenger_evento"); } } })();
  // deno-lint-ignore no-explicit-any
  const er = (globalThis as any).EdgeRuntime;
  if (er?.waitUntil) er.waitUntil(trabajo); else await trabajo;
  return new Response("EVENT_RECEIVED", { status: 200 });
});
