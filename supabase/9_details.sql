-- STEP 9. Jobs get a description and example links. Profiles get "about me" and skills.
-- Run after 3_edit_jobs.sql, and again if you ever run step 2 or 3 again. Safe to run more than once.
begin;

alter table public.gigs
  add column if not exists description text,
  add column if not exists example_urls text[] not null default '{}';
alter table public.profiles
  add column if not exists about text,
  add column if not exists skills text[] not null default '{}';

-- Sensible sizes, and only real web links, whoever is asking.
alter table public.gigs drop constraint if exists cg_job_description, drop constraint if exists cg_job_examples;
alter table public.gigs
  add constraint cg_job_description check (length(description) <= 3000),
  add constraint cg_job_examples check (
    cardinality(example_urls) <= 5 and array_position(example_urls, null) is null
    and length(array_to_string(example_urls, ' ')) <= 2500
    and array_to_string(example_urls, ' ') ~ '^(https?://[^\s<>"]+( https?://[^\s<>"]+)*)?$');
alter table public.profiles drop constraint if exists cg_about, drop constraint if exists cg_skills;
alter table public.profiles
  add constraint cg_about check (length(about) <= 1000),
  add constraint cg_skills check (cardinality(skills) <= 12 and array_position(skills, null) is null and length(array_to_string(skills, ',')) <= 500);

-- Everyone can read them. Only the owner can write them (the rules from step 1 and 3 still decide who the owner is).
grant select (about, skills) on public.profiles to anon, authenticated;
grant insert (about, skills), update (about, skills) on public.profiles to authenticated;
grant select (description, example_urls) on public.gigs to anon, authenticated;
grant insert (description, example_urls), update (description, example_urls) on public.gigs to authenticated;

notify pgrst, 'reload schema';
commit;

select 'Step 9 is done' as result;
