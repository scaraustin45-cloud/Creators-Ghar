-- STEP 3. Lets people edit and delete their own jobs. Run after 1_bookings.sql. Safe to run more than once.
begin;

drop policy if exists "cg change your own jobs" on public.gigs;
create policy "cg change your own jobs" on public.gigs
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke update, delete on public.gigs from anon, authenticated;
grant update (title, creator_name, category_tag, shoot_date, budget, cover_url) on public.gigs to authenticated;

-- Deleting goes through here, so people still waiting for an answer are told.
create or replace function public.delete_job(p_gig uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); job public.gigs; b record;
begin
  select * into job from public.gigs where id = p_gig for update;
  if me is null or job.id is null or job.user_id is distinct from me then raise exception 'Job not found.'; end if;
  for b in update public.inquiries set status = 'rejected' where gig_id = job.id and coalesce(status, 'pending') = 'pending' returning id, freelancer_id loop
    perform public.cg_notify(b.freelancer_id, b.id, 'A job you applied for was removed', job.title || '. You can apply for another one.');
  end loop;
  delete from public.gigs where id = job.id;
end $$;
revoke execute on function public.delete_job(uuid) from public, anon;
grant execute on function public.delete_job(uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
