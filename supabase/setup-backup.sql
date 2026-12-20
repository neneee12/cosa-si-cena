-- Cosa si cena: backup automatico ogni notte (dicembre 2026).
-- Ogni notte alle 3:30 (ora italiana) il database copia tutti i dati di casa e personali
-- nello schema "backup", che l'app e l'API non vedono. Si tengono 30 giorni di copie automatiche;
-- le copie fatte a mano o prima di un ripristino restano finché non si cancellano.
-- Ripristino (solo da chi amministra il database, es. dal pannello SQL di Supabase):
--   select id, taken_at, kind from backup.snapshots order by id desc;   -- scegli la copia
--   select backup.restore(<id copia>, '<id casa>');                     -- rimette quella copia
-- Prima di ripristinare, backup.restore fa da sola una copia "prima-del-ripristino".

create extension if not exists pg_cron;

create schema if not exists backup;
revoke all on schema backup from public, anon, authenticated;

create table if not exists backup.snapshots (
  id bigint generated always as identity primary key,
  taken_at timestamptz not null default now(),
  kind text not null default 'auto',
  households jsonb not null,
  personal jsonb not null,
  members jsonb not null
);
revoke all on backup.snapshots from public, anon, authenticated;

create or replace function backup.take(p_kind text default 'auto')
returns bigint language plpgsql security definer set search_path = '' as $$
declare v bigint;
begin
  insert into backup.snapshots (kind, households, personal, members)
  select p_kind,
    coalesce((select jsonb_agg(to_jsonb(h)) from public.households h), '[]'::jsonb),
    coalesce((select jsonb_agg(to_jsonb(p)) from public.personal p), '[]'::jsonb),
    coalesce((select jsonb_agg(to_jsonb(m)) from public.members m), '[]'::jsonb)
  returning id into v;
  delete from backup.snapshots where kind = 'auto' and taken_at < now() - interval '30 days';
  return v;
end $$;

-- Rimette i dati di una casa come erano nella copia scelta: il pacchetto di casa
-- e le parti personali delle persone che sono ancora in quella casa.
-- La data di modifica diventa "adesso", così le app aperte vedono il cambio e si aggiornano
-- (se avevano modifiche non salvate, le mettono da parte in Tu → Backup).
create or replace function backup.restore(p_snapshot bigint, p_household uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare
  s backup.snapshots%rowtype;
  h jsonb;
  now_ms bigint := (extract(epoch from clock_timestamp()) * 1000)::bigint;
  n_p int := 0;
  r jsonb;
begin
  select * into s from backup.snapshots where id = p_snapshot;
  if not found then raise exception 'copia % non trovata', p_snapshot; end if;
  select x into h from jsonb_array_elements(s.households) x where (x->>'id')::uuid = p_household;
  if h is null then raise exception 'la casa % non è nella copia %', p_household, p_snapshot; end if;
  perform backup.take('prima-del-ripristino');
  update public.households
     set state = h->'state', updated_at = greatest(updated_at + 1, now_ms)
   where id = p_household;
  if not found then raise exception 'la casa % non esiste più', p_household; end if;
  for r in select x from jsonb_array_elements(s.personal) x where (x->>'household_id')::uuid = p_household loop
    if exists (select 1 from public.members m where m.household_id = p_household and m.user_id = (r->>'user_id')::uuid) then
      insert into public.personal (user_id, household_id, name, state, updated_at)
      values ((r->>'user_id')::uuid, p_household, r->>'name', r->'state', now_ms)
      on conflict (user_id) do update
        set state = excluded.state, name = excluded.name,
            updated_at = greatest(public.personal.updated_at + 1, excluded.updated_at);
      n_p := n_p + 1;
    end if;
  end loop;
  return format('ripristinata la casa dalla copia %s del %s (%s parti personali)', p_snapshot, to_char(s.taken_at at time zone 'Europe/Rome', 'DD/MM/YYYY HH24:MI'), n_p);
end $$;

revoke all on function backup.take(text) from public, anon, authenticated;
revoke all on function backup.restore(bigint, uuid) from public, anon, authenticated;

-- 02:30 UTC = 03:30 in Italia d'inverno, 04:30 d'estate.
select cron.schedule('backup-notturno', '30 2 * * *', $$select backup.take('auto')$$);

-- Prima copia subito.
select backup.take('prima-copia');
