begin;
create schema if not exists tecnico_private;
revoke all on schema tecnico_private from public, anon, authenticated;
grant usage on schema tecnico_private to service_role;

-- Extends the existing dedicated project, preserving its CRM data and catalog.
alter table public.solicitudes add column if not exists actualizado timestamptz not null default now();
alter table public.solicitudes add column if not exists version_privacidad text not null default '2026-12-08';
alter table public.solicitudes add constraint solicitud_telefono_digitos check (length(regexp_replace(telefono,'[^0-9]','','g')) between 7 and 15);
drop policy if exists recibe_solicitud on public.solicitudes;
revoke insert on public.solicitudes from anon;
revoke insert (nombre,telefono,sector,equipo,mensaje,consentimiento) on public.solicitudes from anon;
create index if not exists solicitudes_estado_fecha on public.solicitudes(estado,creado desc);
create index if not exists solicitudes_equipo_fecha on public.solicitudes(equipo,creado desc);

create table tecnico_private.limites (
  clave text not null check (clave ~ '^[a-f0-9]{64}$'),
  ventana timestamptz not null,
  cantidad integer not null check(cantidad>0),
  primary key(clave,ventana)
);
create index limites_ventana on tecnico_private.limites(ventana);

create table tecnico_private.historial_estado (
  id bigint generated always as identity primary key,
  solicitud uuid not null references public.solicitudes(id) on delete cascade,
  fecha timestamptz not null default now(),
  anterior text,
  nuevo text not null
);
create index historial_solicitud on tecnico_private.historial_estado(solicitud,fecha);
alter table public.solicitudes enable row level security;
alter table tecnico_private.limites enable row level security;
alter table tecnico_private.historial_estado enable row level security;
revoke all on all tables in schema tecnico_private from public,anon,authenticated;
grant select,insert,update on tecnico_private.limites to service_role;
grant select on tecnico_private.historial_estado to service_role;

create function tecnico_private.auditar_estado() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if tg_op='INSERT' then
   insert into tecnico_private.historial_estado(solicitud,nuevo) values(new.id,new.estado);
 elsif new.estado is distinct from old.estado then
   new.actualizado=now();
   insert into tecnico_private.historial_estado(solicitud,anterior,nuevo) values(new.id,old.estado,new.estado);
 end if;
 return new;
end $$;
revoke all on function tecnico_private.auditar_estado() from public,anon,authenticated;
create trigger auditar_estado before update on public.solicitudes
 for each row execute function tecnico_private.auditar_estado();
create trigger auditar_alta after insert on public.solicitudes
 for each row execute function tecnico_private.auditar_estado();

-- Atomic idempotent ingestion and per-key hourly quotas, inaccessible to browsers.
create function public.tecnico_crear_solicitud(
 p_id uuid,p_nombre text,p_telefono text,p_sector text,p_equipo text,p_mensaje text,p_ip_hash text,p_tel_hash text
) returns boolean language plpgsql security invoker set search_path='' as $$
declare v_count integer; v_key text; v_bucket timestamptz := date_trunc('hour',now());
begin
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 if exists(select 1 from public.solicitudes where id=p_id) then
   if not exists(select 1 from public.solicitudes where id=p_id and nombre=p_nombre and telefono=p_telefono and sector=p_sector and equipo=p_equipo and coalesce(mensaje,'')=p_mensaje) then
     raise exception 'idempotency_conflict';
   end if;
   return true;
 end if;
 if p_ip_hash is null or p_tel_hash is null or p_ip_hash !~ '^[a-f0-9]{64}$' or p_tel_hash !~ '^[a-f0-9]{64}$' then raise exception 'invalid_key'; end if;
 -- A unique bucket is updated atomically. Sorted keys avoid deadlocks.
 for v_key in select unnest(array[p_ip_hash,p_tel_hash]) order by 1 loop
   insert into tecnico_private.limites(clave,ventana,cantidad) values(v_key,v_bucket,1)
   on conflict(clave,ventana) do update set cantidad=tecnico_private.limites.cantidad+1
   returning cantidad into v_count;
   if v_count>(case when v_key=p_tel_hash then 4 else 12 end) then raise exception 'rate_limited'; end if;
 end loop;
 insert into public.solicitudes(id,nombre,telefono,sector,equipo,mensaje,consentimiento)
 values(p_id,p_nombre,p_telefono,p_sector,p_equipo,p_mensaje,true);
 return true;
end $$;
revoke all on function public.tecnico_crear_solicitud(uuid,text,text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.tecnico_crear_solicitud(uuid,text,text,text,text,text,text,text) to service_role;

-- Reporting layer: operational metrics without identity or phone details.
create view tecnico_private.bi_diario with (security_invoker=true) as
select (s.creado at time zone 'America/Guayaquil')::date as fecha,case when s.equipo in ('Computadora de escritorio','Laptop') then 'computacion' when s.equipo='Aire acondicionado split' then 'climatizacion' when s.equipo in ('Refrigeradora o congelador','Equipo comercial de frío') then 'refrigeracion' else 'otros' end as categoria,
 count(*) as solicitudes,
 count(*) filter(where s.estado='terminado') as terminadas,
 count(*) filter(where s.estado='agendado') as agendadas
from public.solicitudes s
group by 1,2;
revoke all on tecnico_private.bi_diario from public,anon,authenticated;
grant select on tecnico_private.bi_diario to service_role;
commit;
