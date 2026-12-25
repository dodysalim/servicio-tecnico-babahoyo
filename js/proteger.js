// Dificulta guardar las fotos y los videos: sin menú de guardar, sin arrastrar y sin botón de descarga.
"use strict";
{
const media = "img, video, .vp, .cmp, .pic";
for (const type of ["contextmenu", "dragstart"]) document.addEventListener(type, e => { if (e.target.closest?.(media)) e.preventDefault(); });
document.querySelectorAll("video").forEach(v => { v.setAttribute("controlslist", "nodownload noremoteplayback"); v.disablePictureInPicture = true; });
}
