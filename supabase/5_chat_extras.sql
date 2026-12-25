-- STEP 5. Photos and voice messages in chat, and "Report this person". Run after 4_messages.sql. Safe to run more than once.
begin;

-- ---------- photos and voice messages ----------
alter table public.messages
  add column if not exists attachment_path text,
  add column if not exists attachment_kind text,
  add column if not exists attachment_seconds int;
create unique index if not exists messages_attachment_idx on public.messages (attachment_path);

-- A private folder: files open only through short-lived links, for the two people in the booking.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('chat', 'chat', false, 5242880, array['image/jpeg', 'audio/mp4', 'audio/webm', 'audio/ogg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "cg open files from your own chats" on storage.objects;
create policy "cg open files from your own chats" on storage.objects for select to authenticated
  using (bucket_id = 'chat' and exists (
    select 1 from public.inquiries b where b.id::text = split_part(objects.name, '/', 1) and (select auth.uid()) in (b.client_id, b.freelancer_id)
  ));
drop policy if exists "cg add files to your own chats" on storage.objects;
create policy "cg add files to your own chats" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat' and exists (
    select 1 from public.inquiries b where b.id::text = split_part(objects.name, '/', 1) and (select auth.uid()) in (b.client_id, b.freelancer_id)
      and coalesce(b.status, 'pending') <> 'rejected'
  ));

create or replace function public.send_attachment(p_booking uuid, p_path text, p_kind text, p_seconds int default null)
returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b public.inquiries; my_name text; them uuid; message uuid;
begin
  select * into b from public.inquiries where id = p_booking;
  if me is null or b.id is null or not coalesce(me = b.client_id or me = b.freelancer_id, false) then raise exception 'Booking not found.'; end if;
  if b.status = 'rejected' then raise exception 'This booking was turned down, so the chat is closed.'; end if;
  if p_kind is null or p_kind not in ('photo', 'voice') then raise exception 'Only photos and voice messages can be sent.'; end if;
  if split_part(coalesce(p_path, ''), '/', 1) <> b.id::text or not exists (select 1 from storage.objects o where o.bucket_id = 'chat' and o.name = p_path) then
    raise exception 'The file did not upload. Please try again.';
  end if;
  if me = b.client_id then my_name := b.client_name; them := b.freelancer_id; else my_name := b.freelancer_name; them := b.client_id; end if;
  if them is null then raise exception 'This person no longer has an account.'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from public.messages where sender_id = me and created_at > now() - interval '1 hour') >= 200
     or (select count(*) from public.messages where sender_id = me and attachment_path is not null and created_at > now() - interval '1 day') >= 100 then
    raise exception 'You have sent a lot of messages. Please wait a little.';
  end if;
  insert into public.messages (booking_id, sender_id, body, attachment_path, attachment_kind, attachment_seconds)
  values (b.id, me, '', p_path, p_kind, case when p_kind = 'voice' then least(greatest(coalesce(p_seconds, 1), 1), 600) end) returning id into message;
  delete from public.notifications where user_id = them and booking_id = b.id and read_at is null and title like 'New message from %';
  perform public.cg_notify(them, b.id, 'New message from ' || my_name, case when p_kind = 'photo' then 'Sent a photo' else 'Sent a voice message' end);
  return message;
end $$;

-- ---------- reports: read them in Supabase, Table Editor, "reports" ----------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'new',
  reason text not null,
  details text not null default '',
  reported_name text,
  reporter_name text,
  reported_id uuid references auth.users (id) on delete set null,
  reporter_id uuid references auth.users (id) on delete set null,
  booking_id uuid references public.inquiries (id) on delete set null
);
-- Nobody can read reports from the website, not even the person who sent one.
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

create or replace function public.report_person(p_booking uuid, p_reason text, p_details text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b public.inquiries; hiring boolean;
begin
  select * into b from public.inquiries where id = p_booking;
  if me is null or b.id is null or not coalesce(me = b.client_id or me = b.freelancer_id, false) then raise exception 'Booking not found.'; end if;
  if length(trim(coalesce(p_reason, ''))) not between 1 and 80 then raise exception 'Please choose a reason.'; end if;
  if length(coalesce(p_details, '')) > 2000 then raise exception 'Please keep it under 2000 letters.'; end if;
  perform pg_advisory_xact_lock(hashtext(me::text));
  if (select count(*) from public.reports where reporter_id = me and created_at > now() - interval '1 day') >= 10 then
    raise exception 'You have sent a lot of reports today. Please try again tomorrow.';
  end if;
  hiring := me = b.client_id;
  insert into public.reports (reason, details, reported_name, reporter_name, reported_id, reporter_id, booking_id)
  values (trim(p_reason), trim(coalesce(p_details, '')),
          case when hiring then b.freelancer_name else b.client_name end, case when hiring then b.client_name else b.freelancer_name end,
          case when hiring then b.freelancer_id else b.client_id end, me, b.id);
end $$;

revoke execute on function public.send_attachment(uuid, text, text, int), public.report_person(uuid, text, text) from public, anon;
grant execute on function public.send_attachment(uuid, text, text, int), public.report_person(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';
commit;
