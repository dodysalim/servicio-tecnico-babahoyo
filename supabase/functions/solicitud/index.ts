// Public endpoint. All private credentials remain server-side; no auth token in browser.
const env=(k:string)=>Deno.env.get(k)??"";
const equipos=new Set(["Computadora de escritorio","Laptop","Aire acondicionado split","Refrigeradora o congelador","Equipo comercial de frío","Otro"]);
const clean=(x:unknown,max:number)=>typeof x==="string" && x.length<=max ? x.replace(/[\u0000-\u001f\u007f]/g," ").trim():null;
const digest=async (secret:string,value:string)=>{
 const encoder=new TextEncoder();
 const key=await crypto.subtle.importKey("raw",encoder.encode(secret),{name:"HMAC",hash:"SHA-256"},false,["sign"]);
 return Array.from(new Uint8Array(await crypto.subtle.sign("HMAC",key,encoder.encode(value))),b=>b.toString(16).padStart(2,"0")).join("");
};
Deno.serve(async req=>{
 const origin=req.headers.get("origin")??"";
 const allowed=(env("ALLOWED_ORIGINS")||"https://dodysalim.github.io").split(",").map(x=>x.trim()).filter(Boolean);
 const cors=allowed.includes(origin)?{"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"content-type, apikey","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"}:{};
 const response=(status:number,code:string)=>new Response(JSON.stringify({code}),{status,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 if(!allowed.includes(origin))return response(403,"origin_not_allowed");
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return response(405,"method_not_allowed");
 if(!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return response(415,"content_type");
 if(!req.body)return response(400,"missing_body");
 const getDefault=(key:string)=>{try{return JSON.parse(env(key)).default??"";}catch{return "";}};
 const pubKey=getDefault("SUPABASE_PUBLISHABLE_KEYS")||env("SUPABASE_ANON_KEY");
 if(!pubKey||req.headers.get("apikey")!==pubKey)return response(401,"invalid_api_key");
 const url=env("SUPABASE_URL"),serviceKey=getDefault("SUPABASE_SECRET_KEYS")||env("SUPABASE_SERVICE_ROLE_KEY");
 const secret=env("RATE_LIMIT_SECRET")||serviceKey;
 if(secret.length<32||!url||!serviceKey)return response(503,"not_configured");
 try{
   const reader=req.body.getReader();let length=0;const chunks:Uint8Array[]=[];
   while(true){const part=await reader.read();if(part.done)break;length+=part.value.length;if(length>4096){await reader.cancel();return response(413,"payload_too_large");}chunks.push(part.value);}
   const bytes=new Uint8Array(length);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
   let body;try{body=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(bytes));}catch{return response(400,"invalid_json");}
   if(!body||typeof body!=="object"||Array.isArray(body))return response(400,"invalid_data");
   const nombre=clean(body.nombre,80),telefono=clean(body.telefono,20),sector=clean(body.sector,80),mensaje=clean(body.mensaje,600),equipo=body.equipo,id=body.request_id;
   if(!nombre||nombre.length<2||!sector||sector.length<2||!telefono||!/^[+]?[0-9 ()-]{7,20}$/.test(telefono)||telefono.replace(/\D/g,"").length<7||telefono.replace(/\D/g,"").length>15||mensaje===null||!equipos.has(equipo)||body.consent!==true||typeof id!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id))return response(422,"invalid_data");
   // Proxy IP is a supplementary control, not proof of identity. Confirm trusted gateway behavior before production.
   const ip=(req.headers.get("cf-connecting-ip")??req.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim()??"unknown").slice(0,128);
   const [ipHash,telHash]=await Promise.all([digest(secret,"ip:"+ip),digest(secret,"tel:"+telefono.replace(/\D/g,""))]);
   const result=await fetch(url+"/rest/v1/rpc/tecnico_crear_solicitud",{method:"POST",headers:{"Content-Type":"application/json",apikey:serviceKey,...(serviceKey.startsWith("sb_secret_")?{}:{Authorization:"Bearer "+serviceKey})},body:JSON.stringify({p_id:id,p_nombre:nombre,p_telefono:telefono,p_sector:sector,p_equipo:equipo,p_mensaje:mensaje,p_ip_hash:ipHash,p_tel_hash:telHash}),signal:AbortSignal.timeout(10000)});
   if(!result.ok){const err=await result.json().catch(()=>({}));if(err.message==="rate_limited")return response(429,"rate_limited");if(err.message==="idempotency_conflict")return response(409,"conflict");return response(502,"storage_error");}
   return response(201,"registered");
 }catch{return response(500,"internal_error");}
});
