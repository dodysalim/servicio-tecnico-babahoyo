-- Follow-up migration already applied in production.
grant insert on public.solicitudes to anon;
create or replace function privado.normalizar_solicitud() returns trigger language plpgsql security invoker set search_path='' as $$ begin if current_user='anon' then new.id=gen_random_uuid(); new.creado=now(); new.estado='nuevo'; end if; return new; end $$;
revoke all on function privado.normalizar_solicitud() from public;
create trigger a_normalizar_solicitud before insert on public.solicitudes for each row execute function privado.normalizar_solicitud();
-- Initial schema includes the intake policy; recreate only if absent.
do $$ begin if not exists(select 1 from pg_policies where schemaname='public' and tablename='solicitudes' and policyname='recibe_solicitud') then create policy recibe_solicitud on public.solicitudes for insert to anon with check (estado='nuevo' and consentimiento=true); end if; end $$;
