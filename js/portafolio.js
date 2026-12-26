// Portafolio: equipos que se abren, visor de trabajos y puntos explicados.
"use strict";
{
const qa = s => [...document.querySelectorAll(s)];

/* Equipos de la portada */
const devs = qa("[data-o]");
function caption(t) { qa("[data-d]").forEach(p => { p.hidden = p.dataset.d !== t; }); }
devs.forEach(b => {
  b.onclick = () => {
    const open = b.getAttribute("aria-pressed") !== "true";
    b.setAttribute("aria-pressed", open);
    if (open) caption(b.dataset.o);
  };
});
caption("refri");
if (!matchMedia("(prefers-reduced-motion: reduce)").matches) setTimeout(() => devs[0].setAttribute("aria-pressed", "true"), 700);
else devs[0].setAttribute("aria-pressed", "true");

/* Visor de trabajos */
const thumbs = qa("[data-c]"), cases = qa(".cv article");
let now = 0;
function pick(id) {
  cases.forEach(a => { a.hidden = a.id !== id; });
  thumbs.forEach(b => b.setAttribute("aria-pressed", b.dataset.c === id));
  now = cases.findIndex(a => a.id === id);
  document.getElementById("num").textContent = (now + 1) + " de " + cases.length;
  const strip = document.querySelector(".th"), t = thumbs[now];
  strip.scrollTo({left: t.offsetLeft - (strip.clientWidth - t.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"});
}
thumbs.forEach(b => { b.onclick = () => pick(b.dataset.c); });
const step = d => pick(cases[(now + d + cases.length) % cases.length].id);
document.getElementById("ant").onclick = () => step(-1);
document.getElementById("sig").onclick = () => step(1);
document.querySelector(".th").hidden = document.querySelector(".ctl").hidden = false;
const area = document.getElementById("trabajos");
area.addEventListener("keydown", e => { if (e.key === "ArrowLeft") step(-1); if (e.key === "ArrowRight") step(1); });
let x0 = null, y0 = 0;
const cv = document.querySelector(".cv");
cv.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, {passive: true});
cv.addEventListener("touchend", e => {
  if (x0 === null) return;
  const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
  if (Math.abs(dx) > 55 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  x0 = null;
});
function fromHash() {
  const id = location.hash.slice(1), ok = cases.some(a => a.id === id);
  pick(ok ? id : cases[0].id);
  if (ok) document.getElementById("trabajos").scrollIntoView();
}
qa(".cap2 a").forEach(a => { a.onclick = e => { e.preventDefault(); pick(a.hash.slice(1)); document.getElementById("trabajos").scrollIntoView(); }; });
fromHash();

/* Puntos sobre la foto */
const pts = qa("[data-p]"), items = qa("[data-l]");
function show(id) {
  const group = id.replace(/-\d+$/, "-");
  pts.forEach(b => { if (b.dataset.p.startsWith(group)) b.setAttribute("aria-pressed", b.dataset.p === id); });
  items.forEach(l => { if (l.dataset.l.startsWith(group)) l.classList.toggle("on", l.dataset.l === id); });
}
pts.forEach(b => { b.onclick = b.onmouseenter = b.onfocus = () => show(b.dataset.p); });
items.forEach(l => { l.onclick = l.onmouseenter = () => show(l.dataset.l); });
qa(".ft").forEach(f => show(f.querySelector("[data-p]").dataset.p));

/* Con hielo y sin hielo */
const cmp = document.querySelector(".cmp");
const cmpIn = cmp.querySelector("input");
function syncCmp() {
  cmp.style.setProperty("--x", cmpIn.value + "%");
  cmpIn.setAttribute("aria-valuetext", cmpIn.value + " % con hielo, " + (100 - cmpIn.value) + " % sin hielo");
}
cmpIn.oninput = syncCmp;
syncCmp();
}
