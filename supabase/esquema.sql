-- Production bootstrap / inicialización. Dedicated project only.
begin;
create table public.clientes (
 id uuid primary key default gen_random_uuid(), nombre text not null check(length(nombre) between 2 and 80),
 telefono text not null unique check(telefono ~ '^[0-9 +()-]{7,20}$'), sector text check(length(sector)<=80),
 creado timestamptz not null default now()
);
create table public.servicios (
 id bigint generated always as identity primary key, nombre text not null unique, precio numeric(10,2) not null check(precio>=0)
);
insert into public.servicios(nombre,precio) values ('Mantenimiento PC/laptop',25),('Optimización y virus',15),('Formateo',20),('SSD/RAM mano de obra',10),('Mantenimiento split',25),('Instalación split',60),('Carga refrigerante',35),('Diagnóstico',10);
create table public.solicitudes (
 id uuid primary key default gen_random_uuid(), creado timestamptz not null default now(),
 nombre text not null check(length(trim(nombre)) between 2 and 80),
 telefono text not null check(telefono ~ '^[0-9 +()-]{7,20}$'),
 sector text not null check(length(trim(sector)) between 2 and 80),
 equipo text not null check(equipo in ('Computadora de escritorio','Laptop','Aire acondicionado split','Refrigeradora o congelador','Equipo comercial de frío','Otro')),
 mensaje text check(length(mensaje)<=600), estado text not null default 'nuevo' check(estado in ('nuevo','contactado','agendado','terminado','descartado')),
 consentimiento boolean not null check(consentimiento)
);
create table public.ordenes (
 id uuid primary key default gen_random_uuid(), cliente_id uuid not null references public.clientes(id),
 servicio_id bigint not null references public.servicios(id), solicitud_id uuid unique references public.solicitudes(id),
 creado timestamptz not null default now(), estado text not null default 'pendiente' check(estado in ('pendiente','en_proceso','terminado','cancelado')),
 importe numeric(10,2) not null default 0 check(importe>=0), cobrado numeric(10,2) not null default 0 check(cobrado>=0 and cobrado<=importe)
);
create index solicitudes_fecha_idx on public.solicitudes(creado desc);
create index solicitudes_estado_idx on public.solicitudes(estado,creado desc);
create index ordenes_cliente_idx on public.ordenes(cliente_id);
create index ordenes_servicio_idx on public.ordenes(servicio_id);
create index ordenes_fecha_idx on public.ordenes(creado desc);
-- Authorization uses a server-controlled allowlist of Auth user UUIDs.
create schema privado;
revoke all on schema privado from public,anon,authenticated;
create table privado.administradores(id uuid primary key references auth.users(id) on delete cascade);
alter table privado.administradores enable row level security;
create function privado.es_admin() returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from privado.administradores where id=(select auth.uid()))
$$;
revoke all on function privado.es_admin() from public;
grant usage on schema privado to authenticated;
grant execute on function privado.es_admin() to authenticated;
do $$ declare t text; begin
 foreach t in array array['clientes','servicios','solicitudes','ordenes'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from anon,authenticated',t);
 execute format('grant select,insert,update on public.%I to authenticated',t);
 execute format('create policy admin_read on public.%I for select to authenticated using ((select privado.es_admin()))',t);
 execute format('create policy admin_insert on public.%I for insert to authenticated with check ((select privado.es_admin()))',t);
 execute format('create policy admin_update on public.%I for update to authenticated using ((select privado.es_admin())) with check ((select privado.es_admin()))',t);
 end loop;
end $$;
grant insert(nombre,telefono,sector,equipo,mensaje,consentimiento) on public.solicitudes to anon;
create policy recibe_solicitud on public.solicitudes for insert to anon with check(estado='nuevo' and consentimiento);
-- No global quota: per-phone quota prevents accidental repeated submissions.
create function privado.limite_solicitudes() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.telefono,0));
 if (select count(*) from public.solicitudes where telefono=new.telefono and creado>now()-interval '1 hour')>=4 then
  raise exception 'Límite de solicitudes alcanzado';
 end if;
 return new;
end $$;
revoke all on function privado.limite_solicitudes() from public;
create trigger limite_solicitudes before insert on public.solicitudes for each row execute function privado.limite_solicitudes();
create index solicitudes_tel_fecha_idx on public.solicitudes(telefono,creado desc);
create view public.metricas_negocio with (security_invoker=true) as
select (select count(*) from public.solicitudes) solicitudes,
(select count(*) from public.solicitudes where estado='nuevo') pendientes,
(select count(*) from public.clientes) clientes,
(select count(*) from public.ordenes where estado='terminado') terminadas,
(select coalesce(sum(cobrado),0) from public.ordenes where estado<>'cancelado') ingresos
where (select privado.es_admin());
revoke all on public.metricas_negocio from anon,authenticated;
grant select on public.metricas_negocio to authenticated;
commit;
