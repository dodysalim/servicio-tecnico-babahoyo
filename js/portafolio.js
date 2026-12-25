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
setTimeout(() => devs[0].setAttribute("aria-pressed", "true"), 700);

/* Visor de trabajos */
const thumbs = qa("[data-c]"), cases = qa(".cv article");
function pick(id) {
  cases.forEach(a => { a.hidden = a.id !== id; });
  thumbs.forEach(b => b.setAttribute("aria-pressed", b.dataset.c === id));
}
thumbs.forEach(b => { b.onclick = () => pick(b.dataset.c); });
document.querySelector(".th").hidden = false;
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
cmp.querySelector("input").oninput = e => cmp.style.setProperty("--x", e.target.value + "%");
}
