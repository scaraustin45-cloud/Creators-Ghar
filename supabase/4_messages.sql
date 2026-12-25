-- STEP 4. Private chat between the two people in a booking. Run after 1_bookings.sql. Safe to run more than once.
begin;

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  booking_id uuid not null references public.inquiries (id) on delete cascade,
  sender_id uuid references auth.users (id) on delete set null,
  body text not null,
  read_at timestamptz
);
create index if not exists messages_booking_idx on public.messages (booking_id, created_at desc);
create index if not exists messages_sender_idx on public.messages (sender_id, created_at desc);

alter table public.messages enable row level security;
drop policy if exists "Only the two people in a booking can read its messages" on public.messages;
create policy "Only the two people in a booking can read its messages" on public.messages
  for select to authenticated using (exists (
    select 1 from public.inquiries b where b.id = booking_id and (select auth.uid()) in (b.client_id, b.freelancer_id)
  ));
-- Messages are written only through the functions below.
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;

create or replace function public.send_message(p_booking uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b public.inquiries; said text := trim(both E' \n\r\t' from coalesce(p_body, '')); my_name text; them uuid; message uuid;
begin
  select * into b from public.inquiries where id = p_booking;
  if me is null or b.id is null or not coalesce(me = b.client_id or me = b.freelancer_id, false) then raise exception 'Booking not found.'; end if;
  if b.status = 'rejected' then raise exception 'This booking was turned down, so the chat is closed.'; end if;
  if length(said) not between 1 and 2000 then raise exception 'Please write a message (up to 2000 letters).'; end if;
  if me = b.client_id then my_name := b.client_name; them := b.freelancer_id; else my_name := b.freelancer_name; them := b.client_id; end if;
  if them is null then raise exception 'This person no longer has an account.'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from public.messages where sender_id = me and created_at > now() - interval '1 hour') >= 200 then
    raise exception 'You have sent a lot of messages. Please wait a little.';
  end if;
  insert into public.messages (booking_id, sender_id, body) values (b.id, me, said) returning id into message;
  -- One notification per chat, not one per message.
  delete from public.notifications where user_id = them and booking_id = b.id and read_at is null and title like 'New message from %';
  perform public.cg_notify(them, b.id, 'New message from ' || my_name, case when length(said) > 120 then left(said, 117) || '...' else said end);
  return message;
end $$;

create or replace function public.read_messages(p_booking uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if not exists (select 1 from public.inquiries where id = p_booking and me in (client_id, freelancer_id)) then raise exception 'Booking not found.'; end if;
  update public.messages set read_at = now() where booking_id = p_booking and sender_id is distinct from me and read_at is null;
  update public.notifications set read_at = now() where user_id = me and booking_id = p_booking and read_at is null and title like 'New message from %';
end $$;

revoke execute on function public.send_message(uuid, text), public.read_messages(uuid) from public, anon;
grant execute on function public.send_message(uuid, text), public.read_messages(uuid) to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages') then
    alter publication supabase_realtime add table public.messages;
  end if;
end $$;

notify pgrst, 'reload schema';
commit;
