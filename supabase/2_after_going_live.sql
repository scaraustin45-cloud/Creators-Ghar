-- STEP 2. Run this only AFTER the new site is live, because the old site stops working with it.
-- Hides email addresses from visitors and removes older, looser rules on profiles and jobs.
begin;
do $$ declare p record; begin
  for p in select tablename, policyname from pg_policies
           where schemaname = 'public' and tablename in ('profiles', 'gigs') and policyname not like 'cg %' loop
    execute format('drop policy %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

revoke all on public.profiles, public.gigs from anon, authenticated;
grant select (id, created_at, user_id, account_type, full_name, primary_role, city, rate, available_from, available_to, avatar_url, portfolio_urls)
  on public.profiles to anon, authenticated;
grant insert (user_id, account_type, full_name, primary_role, city, rate, available_from, available_to, avatar_url, portfolio_urls),
      update (full_name, primary_role, city, rate, available_from, available_to, avatar_url, portfolio_urls)
  on public.profiles to authenticated;
grant select on public.gigs to anon, authenticated;
grant insert (user_id, title, creator_name, category_tag, shoot_date, budget, cover_url),
      update (title, creator_name, category_tag, shoot_date, budget, cover_url) on public.gigs to authenticated;
notify pgrst, 'reload schema';
commit;

-- Photos: uploading needs a login, and nobody can replace someone else's photo.
begin;
drop policy if exists "Public Upload Access" on storage.objects;
drop policy if exists "Authenticated Update Access" on storage.objects;
commit;
