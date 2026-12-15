-- Cosa si cena: revisione di sicurezza (dicembre 2026), da eseguire dopo setup.sql, setup-foto.sql e setup-personale.sql.
-- 1. Permessi minimi: chi non ha fatto l'accesso non tocca nessuna tabella; chi ha fatto l'accesso può cambiare solo le colonne che l'app usa.
-- 2. Regole (RLS) scritte nella forma veloce consigliata da Supabase: auth.uid() calcolato una volta per richiesta.
-- 3. Indici sulle chiavi esterne.
-- 4. Codice di casa: al massimo 10 tentativi sbagliati all'ora per persona, così non si può indovinare a forza di prove.
-- 5. Cancellazione dell'account dall'app (obbligatoria per l'App Store): toglie dati personali, iscrizione e, se era l'ultima persona, lo spazio di casa.
--    Le foto si tolgono prima dall'app, con le regole già esistenti sullo spazio foto.

-- 1. permessi
revoke all on public.households, public.members, public.personal from anon;
revoke all on public.households, public.members, public.personal from authenticated;
grant select on public.households, public.members, public.personal to authenticated;
grant update (state, updated_at) on public.households to authenticated;
grant insert (user_id, household_id, name, state, updated_at) on public.personal to authenticated;
grant update (name, state, updated_at) on public.personal to authenticated;

-- 2. regole veloci
alter policy "vedo il mio spazio" on public.households
  using (exists (select 1 from public.members m where m.household_id = households.id and m.user_id = (select auth.uid())));
alter policy "modifico il mio spazio" on public.households
  using (exists (select 1 from public.members m where m.household_id = households.id and m.user_id = (select auth.uid())))
  with check (exists (select 1 from public.members m where m.household_id = households.id and m.user_id = (select auth.uid())));
alter policy "vedo le mie iscrizioni" on public.members using (user_id = (select auth.uid()));
alter policy "personal: creare il proprio" on public.personal
  with check (user_id = (select auth.uid()) and public.in_household(household_id));
alter policy "personal: modificare il proprio" on public.personal
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and public.in_household(household_id));

-- 3. indici
create index if not exists members_user_id_idx on public.members (user_id);
create index if not exists personal_household_id_idx on public.personal (household_id);

-- 4. tentativi sul codice di casa
create table if not exists public.join_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists join_attempts_user_at_idx on public.join_attempts (user_id, at);
alter table public.join_attempts enable row level security;
revoke all on public.join_attempts from anon, authenticated;

-- Se il codice non esiste risponde con una riga vuota (id nullo) invece di un errore: così il tentativo sbagliato resta registrato.
create or replace function public.join_household(code text)
returns public.households
language plpgsql security definer set search_path = public
as $$
declare h public.households; u uuid := auth.uid();
begin
  if u is null then raise exception 'Serve accedere'; end if;
  if (select count(*) from public.join_attempts a where a.user_id = u and a.at > now() - interval '1 hour') >= 10 then
    raise exception 'Troppi tentativi: riprova tra un''ora';
  end if;
  select * into h from public.households where invite_code = upper(trim(code));
  if not found then
    insert into public.join_attempts (user_id) values (u);
    delete from public.join_attempts where at < now() - interval '1 day';
    return null;
  end if;
  insert into public.members (household_id, user_id) values (h.id, u) on conflict do nothing;
  return h;
end $$;

-- 5. cancellare il proprio account
create or replace function public.delete_my_account()
returns void
language plpgsql security definer set search_path = public
as $$
declare u uuid := auth.uid(); hs uuid[];
begin
  if u is null then raise exception 'Serve accedere'; end if;
  delete from public.personal where user_id = u;
  select coalesce(array_agg(household_id), '{}') into hs from public.members where user_id = u;
  delete from public.members where user_id = u;
  delete from public.households h
    where h.id = any (hs) and not exists (select 1 from public.members m where m.household_id = h.id);
  delete from auth.users where id = u;
end $$;

revoke all on function public.join_household(text), public.create_household(), public.delete_my_account() from public, anon;
grant execute on function public.join_household(text), public.create_household(), public.delete_my_account() to authenticated;
-- in_household e is_home_folder servono alle regole (che girano con i permessi di chi chiede), quindi restano eseguibili
-- da chi ha fatto l'accesso: dicono solo "sei di questa casa?" per la persona stessa, nessun dato di altri.
revoke all on function public.in_household(uuid), public.is_home_folder(text) from public, anon;
grant execute on function public.in_household(uuid), public.is_home_folder(text) to authenticated;
