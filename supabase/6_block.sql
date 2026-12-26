-- STEP 6. Lets people block each other from the chat. Run after 5_chat_extras.sql. Safe to run more than once.
begin;

create table if not exists public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

-- You can see who you blocked. Nobody can see who blocked them.
alter table public.blocks enable row level security;
drop policy if exists "See the people you blocked" on public.blocks;
create policy "See the people you blocked" on public.blocks for select to authenticated using (blocker_id = (select auth.uid()));
revoke all on public.blocks from anon, authenticated;
grant select on public.blocks to authenticated;

-- Every new message, offer and application passes this check, whichever way it was sent.
create or replace function public.cg_stop_blocked()
returns trigger language plpgsql security definer set search_path = '' as $$
declare a uuid; b uuid;
begin
  if tg_table_name = 'messages' then
    select client_id, freelancer_id into a, b from public.inquiries where id = new.booking_id;
  else
    a := new.client_id; b := new.freelancer_id;
  end if;
  if exists (select 1 from public.blocks where blocker_id = new.sender_id and blocked_id in (a, b)) then
    raise exception 'You blocked this person. Unblock them in your messages first.';
  end if;
  if exists (select 1 from public.blocks where blocked_id = new.sender_id and blocker_id in (a, b)) then
    raise exception '%', case when tg_table_name = 'messages' then 'You cannot message this person.' else 'This person cannot be booked right now.' end;
  end if;
  return new;
end $$;
revoke execute on function public.cg_stop_blocked() from public, anon, authenticated;
drop trigger if exists cg_stop_blocked on public.messages;
create trigger cg_stop_blocked before insert on public.messages for each row execute function public.cg_stop_blocked();
drop trigger if exists cg_stop_blocked on public.inquiries;
create trigger cg_stop_blocked before insert on public.inquiries for each row execute function public.cg_stop_blocked();

-- Blocks or unblocks the other person in a booking.
create or replace function public.set_block(p_booking uuid, p_on boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); b public.inquiries; them uuid; waiting record;
begin
  select * into b from public.inquiries where id = p_booking;
  if me is null or b.id is null or not coalesce(me = b.client_id or me = b.freelancer_id, false) then raise exception 'Booking not found.'; end if;
  them := case when me = b.client_id then b.freelancer_id else b.client_id end;
  if them is null then raise exception 'This person no longer has an account.'; end if;
  if not coalesce(p_on, false) then
    delete from public.blocks where blocker_id = me and blocked_id = them;
    return;
  end if;
  insert into public.blocks (blocker_id, blocked_id) values (me, them) on conflict do nothing;
  -- Offers and applications still waiting between the two are closed. Accepted work stays, so it can be finished.
  for waiting in
    update public.inquiries set status = 'rejected'
    where coalesce(status, 'pending') = 'pending' and ((client_id = me and freelancer_id = them) or (client_id = them and freelancer_id = me))
    returning id
  loop
    perform public.cg_notify(them, waiting.id, 'An offer was closed', 'It is no longer open. You can look for someone else or try another job.');
  end loop;
end $$;
revoke execute on function public.set_block(uuid, boolean) from public, anon;
grant execute on function public.set_block(uuid, boolean) to authenticated;

notify pgrst, 'reload schema';
commit;
