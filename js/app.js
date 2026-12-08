"use strict";
{
  const cfg = window.SITIO || {};
  const $ = id => document.getElementById(id);

  // ---------- Tabla de precios ----------
  const precios = [
    ["Mantenimiento preventivo de computadora o laptop", "pc", 25, 1],
    ["Eliminación de virus y optimización", "pc", 15, 1],
    ["Formateo con instalación de Windows y programas", "pc", 20, 1],
    ["Cambio a disco SSD o memoria RAM (mano de obra)", "pc", 10, 1],
    ["Mantenimiento de aire acondicionado split", "ac", 25, 1],
    ["Instalación de aire acondicionado split hasta 12.000 BTU", "ac", 60, 0],
    ["Carga de gas refrigerante", "ac", 35, 0],
    ["Diagnóstico a domicilio (gratis si haces la reparación)", "all", 10, 1]
  ];
  const nombres = { pc: "Computadoras", ac: "Refrigeración", all: "Todos los equipos" };
  const tbody = $("tabla");
  for (const [servicio, cat, precio, fijo] of precios) {
    const tr = document.createElement("tr");
    const td1 = document.createElement("td"); td1.textContent = servicio;
    const td2 = document.createElement("td");
    const sp = document.createElement("span"); sp.className = "cat " + cat; sp.textContent = nombres[cat];
    td2.appendChild(sp);
    const td3 = document.createElement("td"); td3.className = "p"; td3.textContent = (fijo ? "" : "desde ") + "$" + precio;
    tr.append(td1, td2, td3);
    tbody.appendChild(tr);
  }

  // ---------- Galería: oculta las fotos que aún no subiste ----------
  const figuras = [...document.querySelectorAll(".galeria figure")];
  let faltan = 0;
  const revisar = () => { if (faltan === figuras.length) $("trabajos").hidden = true; };
  for (const fig of figuras) {
    const img = fig.querySelector("img");
    const marcar = () => { if (!fig.classList.contains("falta")) { fig.classList.add("falta"); faltan++; revisar(); } };
    img.addEventListener("error", marcar);
    if (img.complete && img.naturalWidth === 0) marcar();
  }

  // ---------- Formulario ----------
  const form = $("f"), out = $("out"), boton = $("enviar");
  const abierto = Date.now();
  const limpiar = t => t.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();

  const mostrar = (clase, texto, waTexto) => {
    out.className = "out on";
    out.replaceChildren();
    const p = document.createElement("p");
    if (clase) p.className = clase;
    p.textContent = texto;
    out.appendChild(p);
    if (waTexto) {
      const a = document.createElement("a");
      a.href = "https://wa.me/" + cfg.whatsapp + "?text=" + encodeURIComponent(waTexto);
      a.target = "_blank"; a.rel = "noopener";
      a.textContent = "Enviar por WhatsApp";
      const b = document.createElement("button");
      b.type = "button"; b.className = "linkbtn"; b.textContent = "Copiar mensaje";
      b.addEventListener("click", async () => {
        try { await navigator.clipboard.writeText(waTexto); b.textContent = "Copiado"; }
        catch { b.textContent = "Selecciona el texto y cópialo"; }
      });
      out.append(a, document.createTextNode(" · "), b);
    }
  };

  const guardar = async datos => {
    if (!cfg.supabaseUrl || !cfg.supabaseAnonKey) return false;
    const r = await fetch(cfg.supabaseUrl.replace(/\/$/, "") + "/rest/v1/solicitudes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: cfg.supabaseAnonKey,
        
        Prefer: "return=minimal"
      },
      body: JSON.stringify(datos)
    });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return true;
  };

  let ultimoEnvio = 0;
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const nom = limpiar($("nom").value).slice(0, 80);
    const tel = limpiar($("tel").value).replace(/[^0-9 +()-]/g, "").slice(0, 20);
    const sec = limpiar($("sec").value).slice(0, 80);
    const tipo = $("tipo").value;
    const msg = limpiar($("msg").value).slice(0, 600);

    // Anti-spam: campo trampa lleno, envío demasiado rápido o repetido
    if ($("web").value || false) { mostrar("err", "No se pudo preparar la solicitud."); return; }
    if (Date.now() - ultimoEnvio < 30000) { mostrar("err", "Ya enviaste una solicitud. Espera un momento antes de enviar otra."); return; }

    if (nom.length < 2) { $("nom").focus(); mostrar("err", "Escribe tu nombre."); return; }
    if (tel.replace(/\D/g, "").length < 7) { $("tel").focus(); mostrar("err", "Revisa tu número de teléfono."); return; }

    if (sec.length < 2 || !$("consent").checked) { mostrar("err", "Indica tu sector y acepta el uso de tus datos."); return; }
    const waTexto = `Hola Dody, estoy en Babahoyo y soy ${nom}${sec ? " del sector " + sec : ""}. Necesito servicio técnico para: ${tipo}.${msg ? " " + msg : ""}`;
    boton.disabled = true; boton.textContent = "Enviando…";
    try {
      const ok = await guardar({ nombre: nom, telefono: tel, sector: sec, equipo: tipo, mensaje: msg || null, consentimiento: true });
      ultimoEnvio = Date.now();
      if (ok) { form.reset(); mostrar("ok", "¡Listo! Recibí tu solicitud y te contacto pronto. Si es urgente, escríbeme también por WhatsApp:", waTexto); }
      else mostrar("", "Tu mensaje está listo. Envíamelo por WhatsApp:", waTexto);
    } catch {
      mostrar("err", "No se pudo enviar desde la página. Envíamelo por WhatsApp, por favor:", waTexto);
    } finally {
      boton.disabled = false; boton.textContent = "Enviar solicitud";
    }
  });
}
