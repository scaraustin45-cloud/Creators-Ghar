-- STEP 1. Links bookings and jobs to real accounts, makes bookings private,
-- and notifies both the creator and the freelancer. Safe to run more than once.
begin;

-- ---------- who owns what ----------
alter table public.gigs add column if not exists user_id uuid default auth.uid() references auth.users (id) on delete cascade;

alter table public.inquiries
  add column if not exists client_id uuid references auth.users (id) on delete set null,
  add column if not exists freelancer_id uuid references auth.users (id) on delete set null,
  add column if not exists sender_id uuid references auth.users (id) on delete set null,
  add column if not exists gig_id uuid references public.gigs (id) on delete set null,
  add column if not exists freelancer_contact text;

create index if not exists inquiries_client_idx on public.inquiries (client_id);
create index if not exists inquiries_freelancer_idx on public.inquiries (freelancer_id);
create unique index if not exists profiles_one_per_account on public.profiles (user_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id) on delete cascade,
  booking_id uuid references public.inquiries (id) on delete cascade,
  title text not null,
  body text not null default '',
  read_at timestamptz
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

-- ---------- privacy: bookings and notifications ----------
alter table public.inquiries enable row level security;
alter table public.notifications enable row level security;
alter table public.gigs enable row level security;
alter table public.profiles enable row level security;

-- Bookings hold phone numbers, so every older rule on them is replaced.
do $$ declare p record; begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = 'inquiries' loop
    execute format('drop policy %I on public.inquiries', p.policyname);
  end loop;
end $$;
create policy "Only the two people in a booking can see it" on public.inquiries
  for select to authenticated using ((select auth.uid()) in (client_id, freelancer_id));
-- Bookings change only through the functions below.
revoke all on public.inquiries from anon, authenticated;
grant select on public.inquiries to authenticated;

drop policy if exists "See your own notifications" on public.notifications;
create policy "See your own notifications" on public.notifications
  for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "Mark your own notifications read" on public.notifications;
create policy "Mark your own notifications read" on public.notifications
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
revoke all on public.notifications from anon, authenticated;
grant select on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

-- ---------- profiles and jobs: everyone can look, owners can change ----------
drop policy if exists "cg anyone can view profiles" on public.profiles;
create policy "cg anyone can view profiles" on public.profiles for select using (true);
drop policy if exists "cg add your own profile" on public.profiles;
create policy "cg add your own profile" on public.profiles for insert to authenticated with check (user_id = (select auth.uid()));
drop policy if exists "cg change your own profile" on public.profiles;
create policy "cg change your own profile" on public.profiles for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "cg anyone can view jobs" on public.gigs;
create policy "cg anyone can view jobs" on public.gigs for select using (true);
drop policy if exists "cg post your own jobs" on public.gigs;
create policy "cg post your own jobs" on public.gigs for insert to authenticated with check (user_id = (select auth.uid()));

-- ---------- helpers, not callable from the website ----------
create or replace function public.cg_notify(p_user uuid, p_booking uuid, p_title text, p_body text)
returns void language sql security definer set search_path = '' as $$
  insert into public.notifications (user_id, booking_id, title, body)
  select p_user, p_booking, p_title, coalesce(p_body, '') where p_user is not null;
$$;

create or replace function public.cg_check_offer(p_me uuid, p_name text, p_contact text, p_date date, p_budget text, p_details text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_me is null then raise exception 'Please log in first.'; end if;
  if length(trim(coalesce(p_name, ''))) not between 1 and 80 then raise exception 'Please enter your name.'; end if;
  if length(trim(coalesce(p_contact, ''))) not between 5 and 120 then raise exception 'Please enter a phone number or email.'; end if;
  if length(trim(coalesce(p_budget, ''))) not between 1 and 60 then raise exception 'Please enter a budget.'; end if;
  if length(trim(coalesce(p_details, ''))) not between 1 and 2000 then raise exception 'Please write some details (up to 2000 letters).'; end if;
  if p_date < current_date - 1 then raise exception 'That date has already passed.'; end if;
  perform pg_advisory_xact_lock(hashtext(p_me::text));
  if (select count(*) from public.inquiries where sender_id = p_me and created_at > now() - interval '1 day') >= 30 then
    raise exception 'You have sent a lot of offers today. Please try again tomorrow.';
  end if;
end $$;

-- ---------- a creator books a freelancer ----------
create or replace function public.send_offer(p_profile uuid, p_name text, p_contact text, p_date date, p_budget text, p_details text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); person public.profiles; booking uuid;
begin
  perform public.cg_check_offer(me, p_name, p_contact, p_date, p_budget, p_details);
  select * into person from public.profiles where id = p_profile;
  if person.id is null or person.user_id is null then raise exception 'This person has not linked an account yet, so they cannot be booked.'; end if;
  if person.user_id = me then raise exception 'You cannot book yourself.'; end if;
  if exists (select 1 from public.inquiries where sender_id = me and freelancer_id = person.user_id and gig_id is null and status = 'pending') then
    raise exception 'You already have an offer waiting for %.', person.full_name;
  end if;
  insert into public.inquiries (client_id, freelancer_id, sender_id, client_name, freelancer_name, client_contact, proposed_date, offered_budget, project_details, status)
  values (me, person.user_id, me, trim(p_name), person.full_name, trim(p_contact), p_date, trim(p_budget), trim(p_details), 'pending')
  returning id into booking;
  perform public.cg_notify(person.user_id, booking, 'New offer from ' || trim(p_name), 'Budget: ' || trim(p_budget) || '. Open it to accept or reject.');
  perform public.cg_notify(me, booking, 'Offer sent to ' || person.full_name, 'We will tell you when they answer.');
  return booking;
end $$;

-- ---------- a freelancer applies for a job ----------
create or replace function public.apply_to_job(p_gig uuid, p_name text, p_contact text, p_date date, p_budget text, p_details text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); job public.gigs; booking uuid;
begin
  perform public.cg_check_offer(me, p_name, p_contact, p_date, p_budget, p_details);
  select * into job from public.gigs where id = p_gig;
  if job.id is null or job.user_id is null then raise exception 'This job is not linked to an account, so it cannot take applications.'; end if;
  if job.user_id = me then raise exception 'You cannot apply for your own job.'; end if;
  if exists (select 1 from public.inquiries where sender_id = me and gig_id = job.id and status <> 'rejected') then
    raise exception 'You have already applied for this job.';
  end if;
  insert into public.inquiries (client_id, freelancer_id, sender_id, gig_id, client_name, freelancer_name, client_contact, freelancer_contact, proposed_date, offered_budget, project_details, status)
  values (job.user_id, me, me, job.id, coalesce(job.creator_name, 'Creator'), trim(p_name), '', trim(p_contact), p_date, trim(p_budget), trim(p_details), 'pending')
  returning id into booking;
  perform public.cg_notify(job.user_id, booking, trim(p_name) || ' applied for your job', job.title || '. Rate: ' || trim(p_budget) || '.');
  perform public.cg_notify(me, booking, 'Application sent', job.title || '. We will tell you when they answer.');
  return booking;
end $$;

-- ---------- accept, reject, deliver, complete ----------
create or replace function public.set_booking_status(p_booking uuid, p_status text, p_rating int default null)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b public.inquiries; now_is text; my_name text; their_name text; them uuid;
begin
  select * into b from public.inquiries where id = p_booking for update;
  if me is null or b.id is null or not coalesce(me = b.client_id or me = b.freelancer_id, false) then raise exception 'Booking not found.'; end if;
  now_is := coalesce(b.status, 'pending');
  if me = b.client_id then my_name := b.client_name; their_name := b.freelancer_name; them := b.freelancer_id;
  else my_name := b.freelancer_name; their_name := b.client_name; them := b.client_id; end if;

  if p_status in ('accepted', 'rejected') and now_is = 'pending' and b.sender_id is distinct from me then null;
  elsif p_status = 'delivered' and now_is = 'accepted' and me = b.freelancer_id then null;
  elsif p_status = 'completed' and now_is = 'delivered' and me = b.client_id then
    if p_rating is null or p_rating not between 1 and 5 then raise exception 'Please choose 1 to 5 stars.'; end if;
  else raise exception 'This booking cannot be changed like that. Refresh to see where it stands.';
  end if;

  update public.inquiries set status = p_status, rating = case when p_status = 'completed' then p_rating else rating end where id = b.id;

  if p_status = 'accepted' then
    perform public.cg_notify(them, b.id, my_name || ' accepted', 'Your booking is confirmed. Get in touch to plan the work.');
    perform public.cg_notify(me, b.id, 'You accepted ' || their_name, 'The booking is confirmed. They have been told.');
  elsif p_status = 'rejected' then
    perform public.cg_notify(them, b.id, my_name || ' said no this time', 'You can look for someone else or try another job.');
    perform public.cg_notify(me, b.id, 'You turned down ' || their_name, 'They have been told.');
  elsif p_status = 'delivered' then
    perform public.cg_notify(them, b.id, my_name || ' delivered the work', 'Check it, then complete the booking and leave a rating.');
    perform public.cg_notify(me, b.id, 'Marked as delivered', their_name || ' has been asked to check the work.');
  else
    perform public.cg_notify(them, b.id, my_name || ' completed the booking', 'You got ' || p_rating || ' out of 5 stars.');
    perform public.cg_notify(me, b.id, 'Booking completed', 'You gave ' || their_name || ' ' || p_rating || ' out of 5 stars.');
  end if;
end $$;

revoke execute on function public.cg_notify(uuid, uuid, text, text), public.cg_check_offer(uuid, text, text, date, text, text) from public, anon, authenticated;
revoke execute on function public.send_offer(uuid, text, text, date, text, text), public.apply_to_job(uuid, text, text, date, text, text), public.set_booking_status(uuid, text, int) from public, anon;
grant execute on function public.send_offer(uuid, text, text, date, text, text), public.apply_to_job(uuid, text, text, date, text, text), public.set_booking_status(uuid, text, int) to authenticated;

-- ---------- live updates for the notification bell ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications') then
    alter publication supabase_realtime add table public.notifications;
  end if;
end $$;

notify pgrst, 'reload schema';
commit;
