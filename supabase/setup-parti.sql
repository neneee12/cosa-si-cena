-- Cosa si cena: dati di casa divisi in parti (dicembre 2026), dopo setup-sicurezza.sql e setup-backup.sql.
-- Prima tutto lo stato di casa era un unico pacchetto (households.state): se una persona cambiava il menù
-- e l'altra spuntava la spesa nello stesso momento, una delle due modifiche finiva "messa da parte".
-- Ora ogni parte ha una riga sua, con la sua data, e si salva da sola:
--   menu  = la settimana (cene, pranzi, colazioni, gusti della settimana)  -> {"week": {...senza extras/checked}}
--   spesa = cose aggiunte alla spesa e spunte                               -> {"start", "extras", "checked"}
--   frigo = cosa c'è in casa                                               -> {"fridge": [...]}
--   casa  = tutto il resto (gusti, budget, orari, prezzi, diario, corsie)  -> {...}
-- Compatibilità: households.state resta, sempre uguale all'unione delle parti (lo tiene aggiornato il database).
-- Un'app vecchia che salva ancora households.state funziona: il database divide il pacchetto nelle parti.

create table if not exists public.household_parts (
  household_id uuid not null references public.households (id) on delete cascade,
  part text not null check (part in ('menu', 'spesa', 'frigo', 'casa')),
  state jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0,
  primary key (household_id, part)
);
alter table public.household_parts enable row level security;
revoke all on public.household_parts from anon, authenticated;
grant select on public.household_parts to authenticated;
grant update (state, updated_at) on public.household_parts to authenticated;

drop policy if exists "parti: vedo la mia casa" on public.household_parts;
create policy "parti: vedo la mia casa" on public.household_parts for select to authenticated
  using (public.in_household(household_id));
drop policy if exists "parti: modifico la mia casa" on public.household_parts;
create policy "parti: modifico la mia casa" on public.household_parts for update to authenticated
  using (public.in_household(household_id)) with check (public.in_household(household_id));

-- Come si divide un pacchetto di casa nelle 4 parti (lo stesso fa l'app, in sync.js).
create or replace function public.parts_of(s jsonb)
returns table (part text, state jsonb)
language sql immutable set search_path = '' as $$
  with x as (
    select coalesce(s, '{}'::jsonb) - 'custom' - 'rmeta' - 'cols' - 'memories' - 'photos' - 'updatedAt' as s
  )
  select 'menu', case when jsonb_typeof(x.s->'week') = 'object'
                      then jsonb_build_object('week', (x.s->'week') - 'extras' - 'checked') else '{}'::jsonb end from x
  union all
  select 'spesa', case when jsonb_typeof(x.s->'week') = 'object'
                       then (select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
                               from jsonb_each(x.s->'week') e where e.key in ('start', 'extras', 'checked'))
                       else '{}'::jsonb end from x
  union all
  select 'frigo', case when x.s ? 'fridge' then jsonb_build_object('fridge', x.s->'fridge') else '{}'::jsonb end from x
  union all
  select 'casa', x.s - 'week' - 'fridge' from x
$$;

-- Il pacchetto di casa rimesso insieme dalle parti.
create or replace function public.state_from_parts(hid uuid)
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare m jsonb; sp jsonb; f jsonb; c jsonb; o jsonb;
begin
  select coalesce(max(p.state::text) filter (where p.part = 'menu'), '{}')::jsonb,
         coalesce(max(p.state::text) filter (where p.part = 'spesa'), '{}')::jsonb,
         coalesce(max(p.state::text) filter (where p.part = 'frigo'), '{}')::jsonb,
         coalesce(max(p.state::text) filter (where p.part = 'casa'), '{}')::jsonb
    into m, sp, f, c
    from public.household_parts p where p.household_id = hid;
  o := c || f;
  if jsonb_typeof(m->'week') = 'object' then
    o := o || jsonb_build_object('week', (m->'week') || (sp - 'start'));
  end if;
  return o;
end $$;

-- App vecchia (o ripristino da backup) che scrive households.state: il pacchetto si divide nelle parti.
-- Si aggiornano solo le parti davvero cambiate. pg_trigger_depth() evita il giro infinito con l'altro trigger.
create or replace function public.households_to_parts()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;
  if tg_op = 'INSERT' or new.state is distinct from old.state then
    insert into public.household_parts (household_id, part, state, updated_at)
    select new.id, p.part, p.state, coalesce(new.updated_at, 0) from public.parts_of(new.state) p
    on conflict (household_id, part) do update
      set state = excluded.state,
          updated_at = greatest(public.household_parts.updated_at + 1, excluded.updated_at)
      where public.household_parts.state is distinct from excluded.state;
  end if;
  return null;
end $$;
drop trigger if exists households_to_parts on public.households;
create trigger households_to_parts after insert or update on public.households
  for each row execute function public.households_to_parts();

-- App nuova che scrive una parte: il pacchetto households.state si rimette insieme,
-- e la sua data avanza, così anche le app vecchie si accorgono del cambio.
create or replace function public.parts_to_household()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;
  update public.households
     set state = public.state_from_parts(new.household_id),
         updated_at = greatest(coalesce(updated_at, 0) + 1, new.updated_at)
   where id = new.household_id;
  return null;
end $$;
drop trigger if exists parts_to_household on public.household_parts;
create trigger parts_to_household after update on public.household_parts
  for each row execute function public.parts_to_household();

revoke all on function public.parts_of(jsonb), public.state_from_parts(uuid),
  public.households_to_parts(), public.parts_to_household() from public, anon, authenticated;

-- Le parti delle case che esistono già: copiate dal pacchetto attuale, con la sua data.
insert into public.household_parts (household_id, part, state, updated_at)
select h.id, p.part, p.state, coalesce(h.updated_at, 0)
  from public.households h cross join lateral public.parts_of(h.state) p
on conflict (household_id, part) do nothing;

-- Tempo reale: le app ascoltano le singole parti.
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'household_parts') then
    alter publication supabase_realtime add table public.household_parts;
  end if;
end $$;
