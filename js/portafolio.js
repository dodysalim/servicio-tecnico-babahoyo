// Une cada punto de la foto con su explicación.
"use strict";
{
const pts = [...document.querySelectorAll("[data-p]")];
function show(id) {
  const group = id.replace(/-\d+$/, "-");
  pts.forEach(b => { if (b.dataset.p.startsWith(group)) b.setAttribute("aria-pressed", b.dataset.p === id); });
  document.querySelectorAll("[data-l]").forEach(l => { if (l.dataset.l.startsWith(group)) l.classList.toggle("on", l.dataset.l === id); });
}
pts.forEach(b => { b.onclick = b.onmouseenter = b.onfocus = () => show(b.dataset.p); });
document.querySelectorAll("[data-l]").forEach(l => { l.onclick = l.onmouseenter = () => show(l.dataset.l); });
document.querySelectorAll(".ft").forEach(f => show(f.querySelector("[data-p]").dataset.p));
const cmp = document.querySelector(".cmp");
cmp.querySelector("input").oninput = e => cmp.style.setProperty("--x", e.target.value + "%");
}
