-- Ejecutar en SQL Editor tras la migración; no genera datos de clientes.
select
 not has_schema_privilege('anon','tecnico_private','USAGE') as esquema_privado,
 not has_table_privilege('anon','public.solicitudes','SELECT') as sin_lectura,
 not has_table_privilege('anon','public.solicitudes','INSERT') as sin_insercion,
 not has_function_privilege('anon','public.tecnico_crear_solicitud(uuid,text,text,text,text,text,text,text)','EXECUTE') as rpc_privada,
 not has_function_privilege('authenticated','public.tecnico_crear_solicitud(uuid,text,text,text,text,text,text,text)','EXECUTE') as rpc_no_autenticados,
 has_function_privilege('service_role','public.tecnico_crear_solicitud(uuid,text,text,text,text,text,text,text)','EXECUTE') as rpc_servidor;
