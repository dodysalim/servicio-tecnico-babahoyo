-- Cuotas del asistente de IA (web y Messenger). Reutiliza tecnico_private.limites.
-- Las claves son HMAC (IP, conversación o contador global), nunca datos personales en claro.
create or replace function public.tecnico_cuota_asistente(p_claves text[], p_limites integer[], p_ventanas text[])
returns boolean language plpgsql security invoker set search_path='' as $$
declare v_i integer; v_count integer; v_ok boolean := true; v_bucket timestamptz;
begin
 if p_claves is null or p_limites is null or p_ventanas is null
    or cardinality(p_claves) not between 1 and 4
    or cardinality(p_claves) <> cardinality(p_limites) or cardinality(p_claves) <> cardinality(p_ventanas) then
   raise exception 'invalid_key';
 end if;
 -- Orden fijo por clave para evitar bloqueos cruzados entre peticiones simultáneas.
 for v_i in select i from generate_subscripts(p_claves,1) i order by p_claves[i] loop
   if p_claves[v_i] !~ '^[a-f0-9]{64}$' or p_ventanas[v_i] not in ('hora','dia') or p_limites[v_i] not between 1 and 100000 then
     raise exception 'invalid_key';
   end if;
   v_bucket := case p_ventanas[v_i] when 'hora' then date_trunc('hour',now()) else date_trunc('day',now() at time zone 'America/Guayaquil') at time zone 'America/Guayaquil' end;
   insert into tecnico_private.limites(clave,ventana,cantidad) values(p_claves[v_i],v_bucket,1)
   on conflict(clave,ventana) do update set cantidad=tecnico_private.limites.cantidad+1
   returning cantidad into v_count;
   if v_count > p_limites[v_i] then v_ok := false; end if;
 end loop;
 return v_ok;
end $$;
revoke all on function public.tecnico_cuota_asistente(text[],integer[],text[]) from public,anon,authenticated;
grant execute on function public.tecnico_cuota_asistente(text[],integer[],text[]) to service_role;

-- Pausa del bot de Messenger en una conversación mientras Dody responde a mano.
-- p_marcar=true registra la pausa ahora; devuelve si hay una pausa vigente en las últimas p_horas.
create or replace function public.tecnico_pausa_asistente(p_clave text, p_marcar boolean, p_horas integer)
returns boolean language plpgsql security invoker set search_path='' as $$
begin
 if p_clave is null or p_clave !~ '^[a-f0-9]{64}$' or p_horas is null or p_horas not between 1 and 48 then raise exception 'invalid_key'; end if;
 if p_marcar then
   insert into tecnico_private.limites(clave,ventana,cantidad) values(p_clave,date_trunc('minute',now()),1)
   on conflict(clave,ventana) do nothing;
 end if;
 return exists(select 1 from tecnico_private.limites where clave=p_clave and ventana > now() - make_interval(hours => p_horas));
end $$;
revoke all on function public.tecnico_pausa_asistente(text,boolean,integer) from public,anon,authenticated;
grant execute on function public.tecnico_pausa_asistente(text,boolean,integer) to service_role;
