"use strict";
const el=id=>document.getElementById(id),base='https://puwdbjejjdhcywbykprf.supabase.co',key='sb_publishable_NNspRPdIOYbbGN8dIo4XVg_TJdjx9o3';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Guayaquil'}).format(new Date());
const money=n=>'$'+Number(n).toFixed(2);
let token='',items=[],posts=[],epoch=0;
async function api(path,data,method,privateCall=false){
 const headers={apikey:key,'Content-Type':'application/json'};
 if(privateCall){if(!token)throw Error('Sesión cerrada');headers.Authorization='Bearer '+token}
 const r=await fetch(base+path,{method:method||(data?'POST':'GET'),headers,body:data?JSON.stringify(data):undefined,cache:'no-store',signal:AbortSignal.timeout(18000)});
 if(!r.ok)throw Error(r.status===409?'Ya hay una cita confirmada a esa hora.':r.status===401?'Inicia sesión de nuevo.':'No se completó la operación. Revisa los datos y la conexión.');
 const v=await r.text();return v?JSON.parse(v):null
}
const rest=(p,d,m)=>api('/rest/v1/frost_'+p,d,m,true);
function node(tag,txt,parent){let a=document.createElement(tag);a.textContent=txt;parent.append(a);return a}
function action(p,label,fn){const b=node('button',label,p);b.type='button';b.onclick=fn;return b}
// La galería pública se dibuja en js/sitio.js; aquí solo se guarda.
const displayPosts=()=>{};
const panel=el('gestion'),F=el('registro'),W=el('contenido'),msg=t=>el('aviso').textContent=t;
function exit(){
 epoch++;token='';factorId='';el('otp').value='';el('otro').click();wipe();F.dataset.id='';W.dataset.id='';for(const k of ['analisis','stock','eventos','totp','estadoFoto'])el(k).replaceChildren();items=[];posts=[];F.reset();W.reset();el('clave').value='';el('zona').hidden=true;el('entrada').hidden=false;
 for(let k of ['filas','listaWeb','resumen','impreso','avisos'])el(k).replaceChildren();el('buscar').value='';msg('')
}
panel.onclose=exit;el('cerrar').onclick=()=>panel.close();
el('abrir').onclick=()=>panel.showModal();
function openPanel(){if(!panel.open)panel.showModal()}
openPanel();addEventListener('hashchange',openPanel);
el('entrada').onsubmit=async ev=>{
 ev.preventDefault();const current=epoch;msg('Verificando…');
 try{const auth=await api('/auth/v1/token?grant_type=password',{email:'dodydurema67@gmail.com',password:el('clave').value});if(current!==epoch)return;
 token=auth.access_token;
 const verified=auth.user?.factors?.find(f=>f.status==='verified'&&f.factor_type==='totp');
 if(verified){if(!el('otp').value){exit();msg('Introduce la contraseña y el código de tu autenticador.');return}const next=await verifyFactor(verified.id,el('otp').value);if(current!==epoch)return;token=next}
 el('otp').value='';await api('/rest/v1/rpc/frost_acceso',{},'POST',true);await refresh();if(current!==epoch)return;resetIdle();el('zona').hidden=false;el('entrada').hidden=true;fresh(F)
 }catch{exit();msg('No se pudo acceder. Revisa contraseña, código de autenticación y conexión.')}finally{el('clave').value=''}
};
async function refresh(){
 const current=epoch;
 const [jobs,web]=await Promise.all([rest('agenda?select=*&order=fecha.desc,hora.desc'),rest('web?select=*')]);
 if(current!==epoch)return;items=jobs;posts=web;draw();await extraLoad(current);if(current!==epoch)return;msg('');
 const box=el('listaWeb');box.replaceChildren();
 for(const c of posts)action(box,(c.visible?'Visible · ':'Borrador · ')+c.titulo,()=>edit(W,c))
}
function fresh(form){form.reset();if(form===F)wipe();form.dataset.id='';if(form===F)form.elements.fecha.value=today();else el('estadoFoto').textContent=''}
function edit(form,obj){fresh(form);form.dataset.id=obj.id;if(form===F)showExtra(obj);
 for(const a of form.elements)if(a.name&&a.type!=='file'){if(a.type==='checkbox')a.checked=!!obj[a.name];else a.value=obj[a.name]??''}
 if(form===W)el('estadoFoto').textContent=obj.foto?'Imagen guardada. Sin archivo nuevo se conserva.':'';
 form.scrollIntoView({block:'center'});form.querySelector('input:not([type=file])').focus({preventScroll:true})
}
function draw(){
 const root=el('filas'),summary=el('resumen'),alerts=el('avisos');root.replaceChildren();summary.replaceChildren();alerts.replaceChildren();
 const period=el('mes').value,q=el('buscar').value.toLowerCase(),visible=items.filter(x=>x.fecha.startsWith(period)),rows=visible.filter(real);metrics(rows);
 const sum=k=>rows.reduce((a,x)=>a+Number(x[k]),0),inc=sum('ingreso'),exp=sumBy(rows,cost);
 for(const [name,value] of [['Cobros',money(inc)],['Gastos',money(exp)],['Saldo',money(inc-exp)],['Pendientes',items.filter(x=>real(x)&&x.estado==='Pendiente').length]]){
 const div=node('div',name,summary);node('h3',value,div)}
 for(const x of items.filter(x=>real(x)&&x.proxima&&x.estado!=='Cancelada').sort((a,b)=>a.proxima.localeCompare(b.proxima))){
 action(alerts,(x.proxima<=today()?'Vencimiento · ':'Próximo · ')+x.proxima+' · '+x.nombre,()=>edit(F,x))}
 for(const x of visible.filter(x=>[x.nombre,x.telefono,x.equipo,x.estado,x.detalle,x.ficha?.serie,x.ficha?.servicio,folio(x)].join(' ').toLowerCase().includes(q))){
 const row=node('article','',root);node('small',(x.prueba?'PRUEBA · ':'')+folio(x)+' · '+x.fecha+' · '+x.hora.slice(0,5)+' · '+x.estado,row);
 node('h3',x.nombre+' · '+x.equipo,row);node('p',x.sector+' '+x.telefono,row);node('p',x.detalle,row);
 node('p','Presupuesto '+money(x.presupuesto)+' · Cobro '+money(x.ingreso)+' · Gasto '+money(cost(x)),row);
 action(row,'Orden PDF',()=>printJob(x,false));action(row,'Garantía PDF',()=>printJob(x,true));if(x.ficha?.serie)action(row,'Historial del equipo',()=>{el('buscar').value=x.ficha.serie;el('mes').value='';draw()});
 action(row,'Editar',()=>edit(F,x));action(row,'Historial',()=>{el('buscar').value=x.telefono||x.nombre;el('mes').value='';draw()});
 action(row,'Presupuesto PDF',()=>printQuote(x));
 const phone=String(x.telefono||'').replace(/\D/g,'').replace(/^0/,'593').replace(/^9(\d{8})$/,'5939$1');
 if(!x.prueba&&/^5939\d{8}$/.test(phone)&&['Pendiente','Confirmada','Presupuesto','Terminada'].includes(x.estado)){
 const box=node('details','',row);node('summary','Preparar WhatsApp',box);
 const hello='Hola, '+x.nombre+'. Soy Dody Dueñas. ',dateText=d=>String(d).slice(0,10).split('-').reverse().join('/'),slot=dateText(x.fecha)+' a las '+x.hora.slice(0,5);
 function draft(label,body){
 const msg=hello+body;node('p',msg,box);
 const a=node('a',label,box);a.target='_blank';a.rel='noopener noreferrer';a.href='https://wa.me/'+phone+'?text='+encodeURIComponent(msg)}
 if(x.estado==='Pendiente')draft('Consultar disponibilidad','Recibí tu solicitud para el '+slot+' en Babahoyo. ¿Te sigue conviniendo ese horario? La visita queda pendiente de confirmación.');
 if(x.estado==='Confirmada')draft('Recordar visita','Te recuerdo la visita acordada para el '+slot+'. Si necesitas cambiar la hora, avísame por aquí.');
 if(x.estado==='Presupuesto')draft('Consultar presupuesto','¿Tienes alguna duda sobre el presupuesto para tu equipo ('+x.equipo+')'+(Number(x.presupuesto)>0?' por '+money(x.presupuesto):'')+'? Puedo explicarte qué incluye antes de que decidas.');
 if(x.estado==='Terminada'){
 draft('Consultar cómo quedó el equipo','¿Cómo está funcionando tu equipo después del servicio? Si notas algún problema, cuéntame qué ocurre.');
 draft('Recordar mantenimiento','¿Te gustaría coordinar el mantenimiento de tu equipo ('+x.equipo+')'+(x.proxima?' con fecha de referencia del '+dateText(x.proxima):'')+'?');
 }
 node('small','Revisa la fecha y el destinatario. Solo envía mensajes autorizados por el cliente.',box)
 }
 }
 if(!root.childElementCount)node('p','Sin registros para este filtro.',root)
}
function printQuote(x){
 const p=el('impreso');p.replaceChildren();
 node('h2','Servicio Técnico Dody Dueñas',p);node('p','Babahoyo, Los Ríos · 099 798 2699',p);
 node('h3','Presupuesto · '+folio(x)+' · '+today(),p);
 for(const v of [x.nombre+' · '+x.telefono,x.sector,x.equipo,x.detalle])node('p',v,p);
 node('h2','Total estimado USD '+money(x.presupuesto),p);node('p','Sujeto a revisión y autorización del cliente. Este presupuesto no es una factura.',p);window.print()
}
async function picture(file){
 const pic=await createImageBitmap(file);let c=document.createElement('canvas'),k=Math.min(1,1250/Math.max(pic.width,pic.height));c.width=pic.width*k;c.height=pic.height*k;c.getContext('2d').drawImage(pic,0,0,c.width,c.height);pic.close();return c.toDataURL('image/jpeg',.81)
}
for(const form of [F,W]){
 form.querySelector('.nuevo').onclick=()=>fresh(form);
 form.onsubmit=async ev=>{
 ev.preventDefault();const id=form.dataset.id, data=Object.fromEntries(new FormData(form)),table=form===F?'agenda':'web',save=form.querySelector('[type=submit]');save.disabled=true;
 try{
 if(form===F){saveExtra(data);
 for(const k of ['ingreso','gasto','presupuesto'])data[k]=Number(data[k]);data.proxima ||= null
 }else{
 data.vence ||= null;data.visible=!!data.visible;
 for(const k of ['foto','despues'])if(data[k].size)data[k]=await picture(data[k]);else delete data[k]
 }
 await rest(table+(id?'?id=eq.'+id:''),data,id?'PATCH':'POST');fresh(form);await refresh();msg('Guardado.');if(form===W)displayPosts()
 }catch(e){msg(e.message)}finally{save.disabled=false}
 }
}
el('buscar').oninput=draw;el('mes').oninput=draw;el('actualizar').onclick=()=>refresh().catch(e=>msg(e.message));
let idle;
function resetIdle(){clearTimeout(idle);if(panel.open)idle=setTimeout(()=>panel.close(),1200000)}
panel.addEventListener('keydown',resetIdle);panel.addEventListener('click',resetIdle);
addEventListener('pagehide',()=>{panel.close();exit()});

;(()=>{
const owner='dodydurema67@gmail.com',origin='https://dodytecnico.pages.dev/',send=el('recupera'),change=el('cambio');
let session='';
function clear(){session='';change.reset();change.hidden=true}
panel.addEventListener('close',clear)
send.onclick=async()=>{
 send.disabled=true;msg('Solicitando enlace…')
 try{await api('/auth/v1/recover?redirect_to='+encodeURIComponent(origin),{email:owner});msg('Revisa el correo del propietario y la carpeta de spam. Abre el enlace más reciente.')}
 catch{msg('No se pudo solicitar el enlace. Espera unos minutos antes de reintentar.')}
 finally{send.disabled=false}
}
const params=new URLSearchParams(location.hash.slice(1))
if(location.origin!==new URL(origin).origin||(!params.has('access_token')&&!params.has('error')))return;
history.replaceState(null,'',location.pathname+'#panel');openPanel();resetIdle();
if(params.get('type')!=='recovery'||!params.get('access_token')){msg('Enlace no válido o vencido. Solicita otro.');return}
session=params.get('access_token');
const authHeaders=()=>({apikey:key,Authorization:'Bearer '+session,'Content-Type':'application/json'});
const user=base+'/auth/v1/user';
msg('Validando el enlace…')
fetch(user,{headers:authHeaders(),cache:'no-store',redirect:'error'}).then(async r=>{
 if(!r.ok||(await r.json()).email?.toLowerCase()!==owner)throw Error()
 if(!session)return;
 el('entrada').hidden=true;change.hidden=false;msg('Elige una contraseña exclusiva para Frost.');el('nueva').focus()
}).catch(()=>{clear();msg('No se pudo validar el enlace. Solicita otro.')})
change.onsubmit=async ev=>{
 ev.preventDefault()
 if(el('nueva').value!==el('repite').value){msg('Las contraseñas no coinciden.');return}
 const button=change.querySelector('button');button.disabled=true
 try{
 const r=await fetch(user,{method:'PUT',headers:authHeaders(),body:JSON.stringify({password:el('nueva').value}),redirect:'error',cache:'no-store'})
 if(!r.ok){msg(r.status===422?'Elige una contraseña diferente y más segura.':'No se guardó la contraseña. Vuelve a solicitar el enlace.');return}
 fetch(base+'/auth/v1/logout?scope=local',{method:'POST',headers:authHeaders(),redirect:'error'}).catch(()=>{})
 clear();el('entrada').hidden=false;msg('Contraseña actualizada. Ya puedes entrar a Frost y usar Solo_Python.cmd.')
 }catch{msg('Comprueba la conexión y prueba iniciar sesión.')}finally{button.disabled=false}
}
})();

const ui=(where,html)=>where.insertAdjacentHTML('beforeend',html);
const extra={serie:'Código único del equipo o serie',servicio:'Servicio realizado',precio:'Total acordado USD',transporte:'Transporte USD',materiales:'Materiales USD',gas:'Refrigerante',gramos:'Carga en gramos',baja:'Presión baja PSI',alta:'Presión alta PSI',entradaC:'Entrada °C',salidaC:'Salida °C',diagnostico:'Diagnóstico',garantia:'Garantía y condiciones',hasta:'Garantía hasta'};
const numeric=['precio','transporte','materiales','gramos','baja','alta','entradaC','salidaC'];
const fieldset=node('details','',F);fieldset.className='ancho';F.insertBefore(fieldset,F.querySelector('.ancho:not(details)'));
ui(fieldset,'<summary>Ficha técnica, costos, garantía y firma</summary><p>Registra transporte y materiales aparte. El campo Gasto es para otros costos.</p><div class="matrix" id="campos"></div>');
for(const [k,t] of Object.entries(extra))ui(el('campos'),'<label>'+t+'<input id="f_'+k+'" '+(numeric.includes(k)?'type="number" step="0.01" '+(k.endsWith('C')||k==='baja'?'':'min="0"'):k==='hasta'?'type="date"':'maxlength="500"')+'></label>');
ui(fieldset,'<label><input type="checkbox" id="prueba"> Registro de prueba · excluir de informes</label><p>Firma de recepción opcional. Guarda la firma solo con permiso del cliente. Se incluirá en su orden y garantía.</p><canvas width="600" height="165" id="firma" aria-label="Firma de recepción"></canvas><button type="button" id="limpia">Borrar firma</button><label><input type="checkbox" id="autoriza"> Autorizó guardar la firma</label>');
const paper=el('firma'),ctx=paper.getContext('2d');let sign='',pen=false;
function wipe(){ctx.clearRect(0,0,600,165);sign='';el('autoriza').checked=false}
el('limpia').onclick=wipe;
function point(ev){const r=paper.getBoundingClientRect();return [(ev.clientX-r.x)*600/r.width,(ev.clientY-r.y)*165/r.height]}
paper.onpointerdown=e=>{paper.setPointerCapture(e.pointerId);pen=true;ctx.beginPath();ctx.moveTo(...point(e));ctx.lineWidth=2.2};
paper.onpointermove=e=>{if(pen){ctx.lineTo(...point(e));ctx.stroke();sign='new'}};
paper.onpointerup=paper.onpointercancel=()=>pen=false;
function showExtra(x){
 const f=x.ficha||{};el('prueba').checked=!!x.prueba;
 for(const k in extra)el('f_'+k).value=f[k]??'';
 if(f.firma?.startsWith('data:image/png;base64,')){sign=f.firma;el('autoriza').checked=true;const i=new Image();i.onload=()=>{if(sign===f.firma)ctx.drawImage(i,0,0)};i.src=f.firma}
}
function saveExtra(data){
 if(sign&&!el('autoriza').checked)throw Error('Confirma la autorización o borra la firma.');
 data.prueba=el('prueba').checked;data.ficha={};
 for(const k in extra)data.ficha[k]=el('f_'+k).value;
 data.ficha.firma=sign==='new'?paper.toDataURL():sign;
}
const real=x=>!x.prueba,folio=x=>'OT-'+String(x.folio||0).padStart(5,'0'),cost=x=>+x.gasto+(+x.ficha?.transporte||0)+(+x.ficha?.materiales||0);
const debt=x=>['Confirmada','Terminada'].includes(x.estado)?Math.max(0,(Number(x.ficha?.precio||0)-Number(x.ingreso)).toFixed(2)):0;
const sumBy=(a,fn)=>a.reduce((s,x)=>s+(Number(fn(x))||0),0);
function printJob(x,gar){
 const f=x.ficha||{};if(gar&&(!f.garantia||!f.hasta||x.estado!=='Terminada'))return msg('Completa garantía, vencimiento y estado Terminada antes de imprimir.');
 const p=el('impreso');p.replaceChildren();node('h2',gar?'Certificado de garantía':'Orden de trabajo',p);
 node('p','Servicio Técnico Dody Dueñas · Babahoyo · 099 798 2699',p);
 node('h3',folio(x)+' · '+x.fecha,p);
 node('p',[x.nombre,x.telefono,x.sector,x.equipo].join(' · '),p);node('p',x.detalle,p);
 for(const k in extra)if(f[k]&&!['transporte','materiales'].includes(k))node('p',extra[k]+' · '+f[k],p);
 if(f.firma?.startsWith('data:image/png;base64,')){node('p','Firma de recepción',p);node('img','',p).src=f.firma}
 window.print()
}
el('resumen').insertAdjacentHTML('afterend','<div id="analisis"></div>');
function metrics(rows){
 const box=el('analisis');box.replaceChildren();const all=items.filter(real),day=today(),month=day.slice(0,7);
 const card=node('div','',box);card.className='matrix';
 const metric=(name,v)=>{const c=node('article',name,card);node('h3',v,c)};
 for(const date of [day,month,day.slice(0,4)])metric('Cobros · '+date,money(sumBy(all.filter(x=>x.fecha.startsWith(date)),x=>x.ingreso)));
 const done=rows.filter(x=>x.estado==='Terminada'),customers=new Map(),stats=new Map();
 for(const x of done){let tel=x.telefono.replace(/\D/g,'').replace(/^593/,'0');if(tel)customers.set(tel,(customers.get(tel)||0)+1)}
 const quotes=rows.filter(x=>+x.presupuesto>0&&x.estado!=='Cliente'&&x.estado!=='Gasto');
 metric('Clientes con dos o más trabajos · filtro',[...customers.values()].filter(n=>n>1).length);
 metric('Presupuestos confirmados o terminados',quotes.length?Math.round(100*quotes.filter(x=>['Terminada','Confirmada'].includes(x.estado)).length/quotes.length)+'%':'Sin cotizaciones');
 metric('Transporte · filtro',money(sumBy(rows,x=>x.ficha?.transporte)));metric('Materiales · filtro',money(sumBy(rows,x=>x.ficha?.materiales)));
 metric('Por cobrar · filtro',money(sumBy(rows,debt)));
 const elapsed=Number(day.slice(-2)),days=new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).getUTCDate();
 const m=all.filter(x=>x.fecha.startsWith(month)&&x.fecha<=day);
 metric('Proyección mensual · ritmo diario',elapsed>=7&&m.some(x=>+x.ingreso)?money(sumBy(m,x=>x.ingreso)*days/elapsed):'Datos insuficientes');
 node('p','Los cobros usan la fecha del trabajo. El saldo descuenta gastos registrados, transporte y materiales. La proyección extrapola el promedio diario del mes.',box);
 for(const x of rows.filter(x=>!['Cliente','Gasto','Cancelada'].includes(x.estado))){
 const k=x.ficha?.servicio||x.equipo;const a=stats.get(k)||[0,0];a[0]++;a[1]+=+x.ingreso-cost(x);stats.set(k,a)}
 if(stats.size)node('h3','Solicitudes y saldo por servicio',box);
 const ordered=[...stats].sort((a,b)=>b[1][0]-a[1][0]);
 for(const [k,[n,v]] of ordered){node('p',k+' · '+n+' · '+money(v),box);const bar=node('progress','',box);bar.max=ordered[0][1][0];bar.value=n}
 for(const x of rows.filter(x=>debt(x)>0||x.estado==='Presupuesto'))action(box,folio(x)+' · '+x.nombre+' · '+(debt(x)?money(debt(x))+' por cobrar':'Revisar presupuesto'),()=>edit(F,x))
}
const invent=node('details','',el('zona'));ui(invent,'<summary>Inventario de herramientas y repuestos</summary><form id="inv"><label>Descripción<input name="nombre" required maxlength="120"></label><label>Tipo<select name="tipo"><option>Herramienta</option><option>Repuesto</option><option>Refrigerante</option><option>Insumo</option></select></label><label>Unidad<input name="unidad" value="unidad" required></label><label>Existencias<input type="number" name="cantidad" min="0" step=".01" required></label><label>Mínimo<input type="number" name="minimo" min="0" step=".01" value="0" required></label><label>Costo unitario USD<input name="costo" type="number" min="0" step=".01" value="0" required></label><button type="submit">Guardar artículo</button><button type="button" id="otro">Nuevo artículo</button></form><div id="stock"></div>');
const inv=el('inv');el('otro').onclick=()=>{inv.reset();inv.dataset.id=''};
inv.onsubmit=async e=>{e.preventDefault();const b=inv.querySelector('button');b.disabled=true;try{const id=inv.dataset.id;await rest('stock'+(id?'?id=eq.'+id:''),Object.fromEntries(new FormData(inv)),id?'PATCH':'POST');el('otro').click();await refresh();msg('Inventario actualizado.')}catch(e){msg(e.message)}finally{b.disabled=false}};
async function extraLoad(current){
 const [stock,events]=await Promise.all([rest('stock?order=nombre'),rest('bitacora?order=id.desc&limit=40')]);if(epoch!==current)return;
 const root=el('stock');root.replaceChildren();node('h3','Valor del inventario · '+money(sumBy(stock,x=>x.costo*x.cantidad)),root);
 for(const a of stock)action(root,(+a.cantidad<=+a.minimo?'Reponer · ':'')+a.nombre+' · '+a.cantidad+' '+a.unidad,()=>{for(const k of ['nombre','tipo','cantidad','minimo','costo','unidad'])inv.elements[k].value=a[k];inv.dataset.id=a.id;inv.scrollIntoView()});
 const log=el('eventos');log.replaceChildren();for(const r of events)node('p',new Date(r.fecha).toLocaleString('es-EC',{timeZone:'America/Guayaquil'})+' · '+r.evento,log)
}
ui(el('zona'),'<details><summary>Seguridad y últimos 40 eventos</summary><p>Usa una aplicación de autenticación. Al activarla deberás introducir también el código al iniciar Frost en la PC. Guarda una copia de recuperación de tu aplicación.</p><button id="activar">Configurar doble factor</button><div id="totp"></div><div id="eventos"></div></details>');
const authPath='/auth/v1/factors';
let factorId='',verifying=false;
async function verifyFactor(id,code){
 const path=authPath+'/'+id,challenge=await api(path+'/challenge',{},'POST',true);
 const v=await api(path+'/verify',{challenge_id:challenge.id,code},'POST',true);return v.access_token
}
el('activar').onclick=async()=>{
 if(verifying)return;verifying=true;
 const div=el('totp');div.replaceChildren();
 try{
 const user=await api('/auth/v1/user',null,'GET',true);
 if(user.factors?.some(f=>f.status==='verified')){node('p','Doble factor activo.',div);return}
 const v=await api(authPath,{factor_type:'totp',friendly_name:'Frost '+Date.now()},'POST',true);factorId=v.id;
 node('p','Añade esta clave manualmente a tu autenticador TOTP. No la compartas.',div);
 node('code',v.totp.secret,div);const input=node('input','',div);input.placeholder='Código de 6 dígitos';input.autocomplete='one-time-code';
 action(div,'Validar código',async()=>{const cur=epoch;try{const next=await verifyFactor(factorId,input.value.trim());if(epoch!==cur)return;token=next;div.replaceChildren();node('p','Doble factor activo. Reinicia Frost en Windows para validar tu código.',div)}catch{msg('Revisa el código y la hora de tu dispositivo.')}})
 }catch{msg('No se pudo iniciar la configuración.')}finally{verifying=false}
};
