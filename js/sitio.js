"use strict";
{
const $ = id => document.getElementById(id), qa = (s, b = document) => [...b.querySelectorAll(s)];
const NUM = "593997982699", cfg = window.SITIO || {};
const API = "https://puwdbjejjdhcywbykprf.supabase.co", KEY = "sb_publishable_NNspRPdIOYbbGN8dIo4XVg_TJdjx9o3";
const wa = t => "https://wa.me/" + NUM + "?text=" + encodeURIComponent(t);
async function api(path, data) {
  const r = await fetch(API + path, {method: data ? "POST" : "GET", headers: {apikey: KEY, "Content-Type": "application/json"}, body: data ? JSON.stringify(data) : undefined, cache: "no-store", signal: AbortSignal.timeout(18000)});
  if (!r.ok) throw Error(r.status);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

/* Portada: equipo, falla y dibujo */
const hero = document.querySelector(".hero"), tabs = qa(".eq button"), chips = document.querySelector(".chips"), arts = qa(".fa article"), photos = qa(".pic img");
const VIEW = {aire: "16 -34 384 330", compu: "20 204 416 366", refri: "372 96 272 474"};
const led1 = document.querySelector(".t1"), led2 = document.querySelector(".t2");
function showFault(a) {
  arts.forEach(x => x.classList.toggle("v", x === a));
  qa("button", chips).forEach(b => b.setAttribute("aria-pressed", b.dataset.f === a.dataset.f));
  hero.dataset.f = a.dataset.f;
  photos.forEach(i => { i.hidden = i.dataset.f !== a.dataset.f; if (!i.hidden) $("pie").textContent = i.dataset.c; });
  led1.textContent = {"no-enfria": "31°", quemado: "--"}[a.dataset.f] || "22°";
  led2.textContent = {"refri-no": "19°", hielo: "9°"}[a.dataset.f] || "4°";
}
function showType(t) {
  hero.dataset.t = t;
  tabs.forEach(b => b.setAttribute("aria-pressed", b.dataset.t === t));
  document.querySelector(".scene").setAttribute("viewBox", VIEW[t]);
  const list = arts.filter(a => a.dataset.t === t);
  chips.replaceChildren(...list.map(a => {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = a.dataset.n; b.dataset.f = a.dataset.f;
    b.onclick = () => showFault(a);
    return b;
  }));
  showFault(list[0]);
}
tabs.forEach(b => b.onclick = () => showType(b.dataset.t));
document.querySelector(".eq").hidden = chips.hidden = false;
document.querySelector(".fa").setAttribute("aria-live", "polite");
const from = new URLSearchParams(location.search).get("equipo");
showType(VIEW[from] ? from : "aire");

/* Antes y después */
const cmp = document.querySelector(".cmp");
const cmpIn = cmp.querySelector("input");
function syncCmp() {
  cmp.style.setProperty("--x", cmpIn.value + "%");
  cmpIn.setAttribute("aria-valuetext", cmpIn.value + " % con hielo, " + (100 - cmpIn.value) + " % sin hielo");
}
cmpIn.oninput = syncCmp;
syncCmp();

/* Precios que se suman */
const boxes = qa(".pl input"), HOLA = "Hola Dody, quisiera agendar un servicio técnico.";
const picked = () => boxes.filter(b => b.checked);
const label = b => +b.dataset.p ? (+b.dataset.de ? "desde $" : "$") + b.dataset.p : "según revisión";
function total() {
  const l = picked(), sum = l.reduce((a, b) => a + +b.dataset.p, 0), from = l.some(b => +b.dataset.de), open = l.some(b => !+b.dataset.p);
  const text = !l.length ? "Nada marcado todavía" : !sum ? "Según revisión" : (from ? "Desde $" : "$") + sum + (open ? " + revisión" : "");
  $("total").textContent = text;
  $("lista").textContent = l.length ? l.map(b => b.dataset.n).join(", ") + (sum ? ". Mano de obra, sin repuestos." : ". Te digo el precio antes de empezar.") : "Marca uno o varios servicios para ver la mano de obra.";
  const msg = l.length ? "Hola Dody, quisiera cotizar en Babahoyo:\n" + l.map(b => "- " + b.dataset.n + " (" + label(b) + ")").join("\n") + (sum ? "\nMano de obra estimada: " + text.replace("Desde", "desde") + "." : "") : "Hola Dody, quisiera cotizar un servicio en Babahoyo.";
  $("enviar").href = wa(msg);
  $("mbw").href = l.length ? wa(msg) : wa(HOLA);
  $("mbt").textContent = l.length ? "Enviar: " + (sum ? text.toLowerCase() : "revisión") : "099 798 2699";
  document.querySelector(".bar").classList.toggle("has", l.length > 0);
}
boxes.forEach(b => b.onchange = total);
total();
$("visita").onclick = () => {
  const l = picked();
  if (!l.length) return;
  const kinds = new Set(l.map(b => b.dataset.e));
  $("equipo").value = kinds.size === 1 ? [...kinds][0] : "Otro";
  $("mensaje").value = l.map(b => b.dataset.n).join(", ") + ".";
};
qa("[data-equipo]").forEach(a => a.addEventListener("click", () => {
  $("equipo").value = a.dataset.equipo;
  if (a.dataset.mensaje) $("mensaje").value = a.dataset.mensaje;
}));

/* Videos */
qa(".rl video").forEach(v => {
  const d = document.createElement("div"), b = document.createElement("button");
  d.className = "vp"; v.before(d); d.append(v); v.controls = false;
  b.type = "button"; b.setAttribute("aria-label", "Reproducir " + v.getAttribute("aria-label"));
  b.onclick = () => { b.remove(); v.controls = true; v.play().catch(() => {}); v.focus(); };
  d.append(b);
  v.addEventListener("play", () => qa("video").forEach(o => o !== v && o.pause()));
});
const reel = document.querySelector(".rl"), arrows = document.querySelector(".ar");
arrows.hidden = false;
const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
qa("button", arrows).forEach((b, i) => b.onclick = () => reel.scrollBy({left: (i ? 1 : -1) * reel.clientWidth * .7, behavior: quieto ? "auto" : "smooth"}));

/* Publicaciones que se crean en Gestión privada */
api("/rest/v1/frost_web?select=*&visible=eq.true").then(cards => {
  const add = (tag, txt, p) => { const n = document.createElement(tag); n.textContent = txt; p.append(n); return n; };
  for (const c of cards || []) {
    const a = add("article", "", $("casos"));
    add("small", c.categoria, a); add("h3", c.titulo, a); add("p", c.nota, a);
    [c.foto, c.despues].forEach((src, i) => {
      if (!src?.startsWith("data:image/jpeg;base64,")) return;
      const im = add("img", "", a);
      im.src = src; im.alt = (c.despues ? (i ? "Después: " : "Antes: ") : "") + c.titulo;
    });
    if (c.vence) add("small", "Vigente hasta " + c.vence, a);
  }
  $("publicaciones").hidden = !cards?.length;
}).catch(() => {});

/* Solicitud de visita */
const form = $("form"), send = $("submit"), date = $("fecha"), hour = $("hora"), clean = s => s.replace(/[\u0000-\u001f\u007f]/g, " ").trim();
if (/^https:\/\/[^\s]+\/webhook\/[^\s]+\/chat$/.test(cfg.chat || "")) { $("chat").href = cfg.chat; $("chat").hidden = false; }
if (cfg.llamadas === true) $("llamada-caja").hidden = false;
date.min = new Intl.DateTimeFormat("sv-SE", {timeZone: "America/Guayaquil"}).format(new Date());
function dated() {
  hour.disabled = !date.value;
  send.textContent = date.value ? "Pedir visita" : "Preparar mensaje de WhatsApp";
  date.setCustomValidity(date.value && new Date(date.value + "T12:00").getDay() === 0 ? "Elige un día de lunes a sábado." : "");
}
date.onchange = dated;
dated();
if (VIEW[from]) $("equipo").value = {aire: "Aire acondicionado split", refri: "Refrigeradora o congelador", compu: "PC o laptop"}[from];
function say(text, msg) {
  const p = document.createElement("p");
  p.textContent = text;
  $("result").replaceChildren(p);
  if (!msg) return;
  const a = document.createElement("a");
  a.className = "b g"; a.target = "_blank"; a.rel = "noopener"; a.href = wa(msg); a.textContent = "Abrir WhatsApp";
  $("result").append(a);
}
let busy = false;
form.addEventListener("submit", async e => {
  e.preventDefault();
  if (busy || !form.reportValidity()) return;
  if ($("website").value) return say("No se pudo preparar la solicitud.");
  const n = clean($("nombre").value), t = clean($("telefono").value), s = clean($("sector").value), q = $("equipo").value;
  const d = [clean($("mensaje").value), $("llamada").checked ? "Acepta llamada del asistente de voz." : ""].filter(Boolean).join(" ");
  if (n.length < 2 || s.length < 2) return say("Escribe tu nombre y tu sector.");
  if (!/^\+?[0-9 ()-]{7,20}$/.test(t) || t.replace(/\D/g, "").length < 7) return say("Revisa el número de teléfono.");
  const msg = "Hola Dody, soy " + n + ". Necesito servicio para " + q + ". Sector: " + s + ". Teléfono: " + t + (d ? ". Detalles: " + d : "");
  if (!date.value) return say("Tu mensaje está listo. Ábrelo y envíalo para coordinar el servicio.", msg);
  const f = date.value, h = hour.value, full = msg + " Visita solicitada: " + f + " " + h;
  if (f + "T" + h <= new Date(Date.now() - 18e6).toISOString().slice(0, 16)) return say("Elige una fecha y hora futuras.");
  busy = send.disabled = true;
  say("Enviando...");
  try {
    await api("/rest/v1/rpc/frost_visita", {n, t: t.replace(/[^0-9+]/g, ""), s, e: q, d, f, h, acepto: $("consent").checked});
    form.reset(); dated();
    say("Recibí tu solicitud para el " + f.split("-").reverse().join("/") + " a las " + h + ". Queda pendiente hasta que te confirme.", full);
  } catch {
    say("No se registró la solicitud. Revisa el teléfono y el horario, o envíamela por WhatsApp.", full);
  } finally { busy = send.disabled = false; }
});

/* Barra del celular: aparece cuando no hay otro botón de contacto a la vista */
const bar = document.querySelector(".mb"), seen = new Map();
const io = new IntersectionObserver(es => {
  es.forEach(e => seen.set(e.target, e.isIntersecting));
  bar.classList.toggle("v", ![...seen.values()].some(Boolean));
});
[document.querySelector(".hero"), document.querySelector(".bar"), $("contacto")].forEach(x => io.observe(x));
}
