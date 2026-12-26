"use strict";
(() => {
 const URL_IA="https://puwdbjejjdhcywbykprf.supabase.co/functions/v1/asistente",CLAVE="sb_publishable_NNspRPdIOYbbGN8dIo4XVg_TJdjx9o3";
 const WA="https://wa.me/593997982699?text="+encodeURIComponent("Hola Dody, vengo del asistente de la web.");
 const $=id=>document.getElementById(id),panel=$("ia"),lista=$("iaMs"),form=$("iaForm"),caja=$("iaTexto"),boton=$("iaEnviar"),abrir=$("iaAbrir"),motor=$("iaMotor");
 const nombres={claude:"Claude",chatgpt:"ChatGPT"};
 let turnos=[],ocupado=false;
 const link=(padre,texto)=>{const partes=texto.split(/(https:\/\/(?:wa\.me\/593997982699|dodysalim\.github\.io\/servicio-tecnico-babahoyo\/)[^\s)]*)/);partes.forEach((p,i)=>{if(i%2){const a=document.createElement("a");a.href=p.replace(/[.,;:!?]+$/,"");a.textContent=p;a.target="_blank";a.rel="noopener";padre.append(a)}else padre.append(p)})};
 const burbuja=(quien,texto,nota)=>{const d=document.createElement("div");d.className="m "+quien;if(quien==="b")link(d,texto);else d.textContent=texto;if(nota){const s=document.createElement("small");s.textContent=nota;d.append(s)}lista.append(d);lista.scrollTop=lista.scrollHeight;return d};
 const mostrar=()=>{panel.hidden=false;abrir.setAttribute("aria-expanded","true");if(!lista.children.length)burbuja("b","Hola, soy el asistente virtual de Servicio Técnico Dody Dueñas. ¿Qué le pasa a tu equipo?");caja.focus()};
 const ocultar=()=>{panel.hidden=true;abrir.setAttribute("aria-expanded","false");abrir.focus()};
 abrir.addEventListener("click",()=>panel.hidden?mostrar():ocultar());
 $("iaCerrar").addEventListener("click",ocultar);
 panel.addEventListener("keydown",e=>{if(e.key==="Escape")ocultar()});
 caja.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();form.requestSubmit()}});
 form.addEventListener("submit",async e=>{
  e.preventDefault();const texto=caja.value.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,600);
  if(!texto||ocupado)return;
  ocupado=true;boton.disabled=true;caja.value="";burbuja("c",texto);turnos.push({role:"user",content:texto});
  const espera=burbuja("b","Escribiendo…");
  let enviar=turnos.slice(-11);while(enviar.length&&enviar[0].role!=="user")enviar=enviar.slice(1);
  try{
   const r=await fetch(URL_IA,{method:"POST",headers:{"Content-Type":"application/json",apikey:CLAVE},body:JSON.stringify({mensajes:enviar,proveedor:motor.value})});
   const datos=await r.json().catch(()=>({}));espera.remove();
   if(r.ok&&typeof datos.respuesta==="string"){turnos.push({role:"assistant",content:datos.respuesta.slice(0,1200)});burbuja("b",datos.respuesta,nombres[datos.proveedor]?"Respondió "+nombres[datos.proveedor]+" (IA)":"")}
   else{turnos.pop();burbuja("b",r.status===429?"Recibí muchas preguntas seguidas. Escríbele a Dody por WhatsApp: https://wa.me/593997982699":"No pude responder ahora. Escríbele a Dody por WhatsApp: https://wa.me/593997982699")}
  }catch{espera.remove();turnos.pop();burbuja("b","No hay conexión con el asistente. Escríbele a Dody por WhatsApp: https://wa.me/593997982699")}
  finally{ocupado=false;boton.disabled=false;caja.focus()}
 });
 $("iaWa").href=WA;
 // El chat aparece solo si la función del asistente responde y tiene al menos una IA con clave.
 fetch(URL_IA,{headers:{apikey:CLAVE}}).then(r=>r.ok?r.json():null).then(d=>{
  const hay=Array.isArray(d&&d.proveedores)?d.proveedores.filter(p=>nombres[p]):[];if(!hay.length)return;
  [...motor.options].forEach(o=>{if(o.value&&!hay.includes(o.value))o.remove()});if(hay.length<2)motor.hidden=true;
  abrir.hidden=false;const h=$("chat");if(h){h.href="#asistente";h.removeAttribute("target");h.hidden=false;h.addEventListener("click",ev=>{ev.preventDefault();mostrar()})}
 }).catch(()=>{});
})();
