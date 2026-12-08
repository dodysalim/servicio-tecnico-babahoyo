"use strict";
const $=id=>document.getElementById(id),cfg=window.SITIO;
let token=null;
const status=t=>$("status").textContent=t;
async function api(path,method="GET",body){
 const headers={apikey:cfg.supabaseAnonKey,"Content-Type":"application/json"};
 if(token) headers.Authorization="Bearer "+token;
 if(method!=="GET") headers.Prefer="return=representation";
 const r=await fetch(cfg.supabaseUrl+path,{method,headers,...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok) throw Error("Operación no autorizada o inválida ("+r.status+")");
 return r.status===204?null:await r.json();
}
function el(tag,txt){const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;return n}
function cell(row,value){const c=el("td");if(value instanceof Node)c.append(value);else c.textContent=value??"";row.append(c)}
function select(values,current){const s=el("select");for(const v of values){const o=el("option",v);o.value=v;s.append(o)}s.value=current;return s}
function options(node,rows,label){node.replaceChildren();for(const r of rows){const o=el("option",label(r));o.value=r.id;node.append(o)}}
async function refresh(){
 const m=await api("/rest/v1/metricas_negocio?select=*");
 if(!m.length) throw Error("Cuenta sin autorización administrativa");
 const [req,customers,services,orders]=await Promise.all([
 api("/rest/v1/solicitudes?select=*&order=creado.desc&limit=100"),
 api("/rest/v1/clientes?select=id,nombre,telefono&order=nombre&limit=1000"),
 api("/rest/v1/servicios?select=id,nombre,precio&order=nombre"),
 api("/rest/v1/ordenes?select=*,clientes(nombre),servicios(nombre)&order=creado.desc&limit=100")]);
 $("metrics").replaceChildren();
 for(const [k,v] of Object.entries(m[0])){const d=el("div");d.className="metric";d.append(el("span",k),el("strong",k==="ingresos"?"$"+Number(v).toFixed(2):v));$("metrics").append(d)}
 $("requests").replaceChildren();for(const r of req){const tr=el("tr");for(const v of [r.nombre,r.telefono,r.sector,r.equipo,r.mensaje])cell(tr,v);const s=select(["nuevo","contactado","agendado","terminado","descartado"],r.estado);s.addEventListener("change",()=>run(async()=>{await api("/rest/v1/solicitudes?id=eq."+r.id,"PATCH",{estado:s.value});await refresh()}));cell(tr,s);$("requests").append(tr)}
 options($("customerId"),customers,r=>r.nombre+" · "+r.telefono);options($("serviceId"),services,r=>r.nombre+" · $"+r.precio);
 $("order").querySelector("button").disabled=!customers.length||!services.length;
 $("orders").replaceChildren();for(const r of orders){const tr=el("tr");for(const v of [r.clientes?.nombre,r.servicios?.nombre,"$"+r.importe])cell(tr,v);const pay=el("input");pay.type="number";pay.min="0";pay.max=r.importe;pay.step=".01";pay.value=r.cobrado;pay.setAttribute("aria-label","Monto cobrado");const s=select(["pendiente","en_proceso","terminado","cancelado"],r.estado);const b=el("button","Guardar");b.addEventListener("click",()=>run(async()=>{if(!pay.checkValidity())throw Error("Monto inválido");await api("/rest/v1/ordenes?id=eq."+r.id,"PATCH",{cobrado:Number(pay.value),estado:s.value});await refresh()}));cell(tr,pay);cell(tr,s);cell(tr,b);$("orders").append(tr)}
}
async function run(fn){try{status("");await fn();status("Actualizado correctamente.")}catch(e){status(e.message)}}
$("auth").addEventListener("submit",e=>{e.preventDefault();run(async()=>{try{const r=await api("/auth/v1/token?grant_type=password","POST",{email:$("email").value,password:$("pass").value});token=r.access_token;$("pass").value="";await refresh();$("login").hidden=true;$("panel").hidden=false}catch(e){token=null;throw e}})});
$("refresh").addEventListener("click",()=>run(refresh));$("logout").addEventListener("click",()=>run(async()=>{try{await api("/auth/v1/logout","POST")}finally{token=null;$("panel").hidden=true;$("login").hidden=false;for(const id of ["metrics","requests","orders","customerId","serviceId"])$(id).replaceChildren()}}));
$("customer").addEventListener("submit",e=>{e.preventDefault();run(async()=>{await api("/rest/v1/clientes","POST",{nombre:$("customerName").value.trim(),telefono:$("customerPhone").value.trim(),sector:$("customerSector").value.trim()||null});e.target.reset();await refresh()})});
$("order").addEventListener("submit",e=>{e.preventDefault();run(async()=>{await api("/rest/v1/ordenes","POST",{cliente_id:$("customerId").value,servicio_id:Number($("serviceId").value),importe:Number($("amount").value)});e.target.reset();await refresh()})});
