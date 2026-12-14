-- Cosa si cena: database per sincronizzare i dati tra i vostri telefoni e computer.
-- Incolla tutto questo testo in Supabase → SQL Editor → New query, poi premi Run.

-- Lo "spazio di casa": un solo record con tutti i dati dell'app.
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  invite_code text unique not null default upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6)),
  state jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0,
  created_at timestamptz not null default now()
);

-- Chi fa parte di ogni spazio di casa (tu e la tua compagna).
create table if not exists public.members (
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (household_id, user_id)
);

-- Regole di accesso: ognuno vede e modifica solo il proprio spazio di casa.
alter table public.households enable row level security;
alter table public.members enable row level security;

drop policy if exists "vedo il mio spazio" on public.households;
create policy "vedo il mio spazio" on public.households for select to authenticated
  using (exists (select 1 from public.members m where m.household_id = households.id and m.user_id = auth.uid()));

drop policy if exists "modifico il mio spazio" on public.households;
create policy "modifico il mio spazio" on public.households for update to authenticated
  using (exists (select 1 from public.members m where m.household_id = households.id and m.user_id = auth.uid()))
  with check (exists (select 1 from public.members m where m.household_id = households.id and m.user_id = auth.uid()));

drop policy if exists "vedo le mie iscrizioni" on public.members;
create policy "vedo le mie iscrizioni" on public.members for select to authenticated
  using (user_id = auth.uid());

-- Crea lo spazio di casa (se l'hai già, ti restituisce quello).
create or replace function public.create_household() returns public.households
language plpgsql security definer set search_path = public as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'Serve accedere'; end if;
  select x.* into h from public.households x join public.members m on m.household_id = x.id where m.user_id = auth.uid() limit 1;
  if found then return h; end if;
  insert into public.households default values returning * into h;
  insert into public.members (household_id, user_id) values (h.id, auth.uid());
  return h;
end $$;

-- Entra nello spazio di casa di un'altra persona con il suo codice di 6 caratteri.
create or replace function public.join_household(code text) returns public.households
language plpgsql security definer set search_path = public as $$
declare h public.households;
begin
  if auth.uid() is null then raise exception 'Serve accedere'; end if;
  select * into h from public.households where invite_code = upper(trim(code));
  if not found then raise exception 'Codice non trovato'; end if;
  insert into public.members (household_id, user_id) values (h.id, auth.uid()) on conflict do nothing;
  return h;
end $$;

revoke all on function public.create_household() from public, anon;
revoke all on function public.join_household(text) from public, anon;
grant execute on function public.create_household() to authenticated;
grant execute on function public.join_household(text) to authenticated;

-- Aggiornamenti in tempo reale: una modifica sul telefono arriva subito sul computer.
do $$ begin
  alter publication supabase_realtime add table public.households;
exception when duplicate_object then null; end $$;
