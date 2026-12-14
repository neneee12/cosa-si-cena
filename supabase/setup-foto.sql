-- Cosa si cena: spazio privato per le foto (da eseguire una volta, dopo setup.sql).
-- Le foto stanno nel contenitore "foto", in una cartella per ogni spazio di casa (il nome della cartella è l'id della casa).
-- Solo chi fa parte di quella casa può vederle, caricarle o toglierle.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('foto', 'foto', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;

create or replace function public.is_home_folder(path text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.members m
    where m.user_id = auth.uid() and m.household_id::text = (storage.foldername(path))[1]
  )
$$;
revoke execute on function public.is_home_folder(text) from public, anon;
grant execute on function public.is_home_folder(text) to authenticated;

drop policy if exists "foto: leggere" on storage.objects;
drop policy if exists "foto: caricare" on storage.objects;
drop policy if exists "foto: aggiornare" on storage.objects;
drop policy if exists "foto: togliere" on storage.objects;
create policy "foto: leggere" on storage.objects for select to authenticated using (bucket_id = 'foto' and public.is_home_folder(name));
create policy "foto: caricare" on storage.objects for insert to authenticated with check (bucket_id = 'foto' and public.is_home_folder(name));
create policy "foto: aggiornare" on storage.objects for update to authenticated using (bucket_id = 'foto' and public.is_home_folder(name)) with check (bucket_id = 'foto' and public.is_home_folder(name));
create policy "foto: togliere" on storage.objects for delete to authenticated using (bucket_id = 'foto' and public.is_home_folder(name));
