-- Cosa si cena: dati personali di ogni persona (ricette sue, stati, etichette, raccolte, voti, foto).
-- Da eseguire dopo setup.sql e setup-foto.sql.
-- Chi è nella stessa casa li vede (e può usare le ricette dell'altra nel menù), ma ognuna modifica solo i propri.

create table if not exists public.personal (
  user_id uuid primary key references auth.users(id) on delete cascade,
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null default '',
  state jsonb not null default '{}'::jsonb,
  updated_at bigint not null default 0
);
alter table public.personal enable row level security;

create or replace function public.in_household(h uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members m where m.user_id = auth.uid() and m.household_id = h)
$$;
revoke execute on function public.in_household(uuid) from public, anon;
grant execute on function public.in_household(uuid) to authenticated;

drop policy if exists "personal: vedere quelli di casa" on public.personal;
drop policy if exists "personal: creare il proprio" on public.personal;
drop policy if exists "personal: modificare il proprio" on public.personal;
create policy "personal: vedere quelli di casa" on public.personal for select to authenticated
  using (public.in_household(household_id));
create policy "personal: creare il proprio" on public.personal for insert to authenticated
  with check (user_id = auth.uid() and public.in_household(household_id));
create policy "personal: modificare il proprio" on public.personal for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid() and public.in_household(household_id));

do $$ begin
  alter publication supabase_realtime add table public.personal;
exception when duplicate_object then null; end $$;

-- Foto: ora stanno in casa/persona/foto. Tutte quelle di casa si vedono, ma ognuna carica e toglie solo le sue.
drop policy if exists "foto: caricare" on storage.objects;
drop policy if exists "foto: aggiornare" on storage.objects;
drop policy if exists "foto: togliere" on storage.objects;
create policy "foto: caricare" on storage.objects for insert to authenticated
  with check (bucket_id = 'foto' and public.is_home_folder(name) and (storage.foldername(name))[2] = auth.uid()::text);
create policy "foto: aggiornare" on storage.objects for update to authenticated
  using (bucket_id = 'foto' and public.is_home_folder(name) and (storage.foldername(name))[2] = auth.uid()::text)
  with check (bucket_id = 'foto' and public.is_home_folder(name) and (storage.foldername(name))[2] = auth.uid()::text);
create policy "foto: togliere" on storage.objects for delete to authenticated
  using (bucket_id = 'foto' and public.is_home_folder(name) and (storage.foldername(name))[2] = auth.uid()::text);
