-- STEP 7. Shows people's stars on their profile, and receives the contact form. Run after 6_block.sql. Safe to run more than once.
begin;

-- Anyone can see a freelancer's average and how many jobs it comes from. Who gave which rating stays private.
create or replace function public.profile_stars()
returns table (user_id uuid, stars numeric, jobs int) language sql stable security definer set search_path = '' as $$
  select freelancer_id, round(avg(rating), 1), count(*)::int
  from public.inquiries
  where status = 'completed' and rating between 1 and 5 and freelancer_id is not null and client_id is distinct from freelancer_id
  group by freelancer_id
$$;
revoke execute on function public.profile_stars() from public;
grant execute on function public.profile_stars() to anon, authenticated;

-- Messages from the contact page. Only you can read them, in Supabase under Table Editor.
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  email text not null,
  message text not null
);
create index if not exists contact_messages_time_idx on public.contact_messages (created_at);
alter table public.contact_messages enable row level security;
revoke all on public.contact_messages from anon, authenticated;

create or replace function public.send_contact(p_name text, p_email text, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
declare mail text := lower(trim(coalesce(p_email, '')));
begin
  if length(trim(coalesce(p_name, ''))) not between 1 and 100 then raise exception 'Please enter your name.'; end if;
  if length(mail) > 200 or mail !~ '^[^@[:space:]]+@[^@[:space:]]+[.][^@[:space:]]+$' then raise exception 'Please enter an email we can answer.'; end if;
  if length(trim(coalesce(p_message, ''))) not between 1 and 2000 then raise exception 'Please write a message (up to 2000 letters).'; end if;
  -- Keeps one person, or a robot, from filling the table.
  if (select count(*) from public.contact_messages where email = mail and created_at > now() - interval '1 day') >= 5
    or (select count(*) from public.contact_messages where created_at > now() - interval '1 hour') >= 60
  then raise exception 'We have received a lot of messages. Please try again later.'; end if;
  insert into public.contact_messages (user_id, name, email, message) values (auth.uid(), trim(p_name), mail, trim(p_message));
end $$;
revoke execute on function public.send_contact(text, text, text) from public;
grant execute on function public.send_contact(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
commit;
