"use strict";
(() => {
 const cfg=window.SITIO, by=id=>document.getElementById(id), form=by("form"), output=by("result"), button=by("submit");
 const clean=s=>s.replace(/[\u0000-\u001f\u007f]/g," ").trim();
 const render=(message,wa)=>{output.replaceChildren();const p=document.createElement("p");p.textContent=message;output.append(p);if(wa){const link=document.createElement("a");link.href="https://wa.me/"+cfg.whatsapp+"?text="+encodeURIComponent(wa);link.textContent="Abrir WhatsApp y confirmar envío →";output.append(link);}};
 document.querySelectorAll("[data-equipo]").forEach(a=>a.addEventListener("click",()=>{by("equipo").value=a.dataset.equipo;if(a.dataset.mensaje)by("mensaje").value=a.dataset.mensaje;}));
 if(/^https:\/\/[^\s]+\/webhook\/[^\s]+\/chat$/.test(cfg.chat||"")){by("chat").href=cfg.chat;by("chat").hidden=false;}
 if(cfg.llamadas===true)by("llamada-caja").hidden=false;
 let pending=false,last=0,requestId=null,fingerprint="";
 button.textContent=cfg.endpoint?"Enviar solicitud →":"Preparar mensaje de WhatsApp →";
 form.addEventListener("submit",async e=>{
 e.preventDefault();if(pending||Date.now()-last<1500)return;
 if(!form.reportValidity())return;
 if(by("website").value){render("No se pudo preparar la solicitud.");return;}
 const nombre=clean(by("nombre").value),telefono=clean(by("telefono").value),sector=clean(by("sector").value),equipo=by("equipo").value,mensaje=clean(by("mensaje").value);
 if(nombre.length<2||sector.length<2||!/^\+?[0-9 ()-]{7,20}$/.test(telefono)||telefono.replace(/\D/g,"").length<7){render("Revisa nombre, sector y teléfono.");return;}
 const wa="Hola Dody, soy "+nombre+". Necesito servicio para "+equipo+". Sector: "+sector+". Teléfono: "+telefono+(mensaje?". Detalles: "+mensaje:"");
 if(!cfg.endpoint){render("Tu solicitud está preparada. Envíala por WhatsApp para coordinar el servicio.",wa);last=Date.now();return;}
 if(!/^https:\/\/[a-z0-9-]+\.supabase\.co\/functions\/v1\/solicitud$/.test(cfg.endpoint)){render("Registro web no disponible. Envíame tu solicitud por WhatsApp.",wa);return;}
 const esDatos=equipo==="Servicios de datos y BI";
 const marca=cfg.llamadas===true&&by("llamada").checked?"[Acepta llamada automática] ":"";
 const descripcion=marca+(esDatos?"Servicios de datos y BI: "+mensaje:mensaje);
 if(descripcion.length>600){render("Reduce la descripción a 540 caracteres como máximo.");return;}
 const data={nombre,telefono,sector,equipo:esDatos?"Otro":equipo,mensaje:descripcion,consent:true}; const fp=JSON.stringify(data);if(fp!==fingerprint||!requestId){requestId=crypto.randomUUID();fingerprint=fp;}
 pending=true;button.disabled=true;button.textContent="Enviando…";
 try{const res=await fetch(cfg.endpoint,{method:"POST",headers:{"Content-Type":"application/json",apikey:cfg.publishableKey},body:JSON.stringify({...data,request_id:requestId}),signal:AbortSignal.timeout(12000)});if(!res.ok)throw Error("request");render("Solicitud registrada correctamente. También puedes comunicarte por WhatsApp.",wa);form.reset();requestId=null;fingerprint="";last=Date.now();}
 catch{render("No fue posible confirmar el registro. Puedes reintentar o contactar por WhatsApp.",wa);}
 finally{pending=false;button.disabled=false;button.textContent="Enviar solicitud →";}
 });
})();
