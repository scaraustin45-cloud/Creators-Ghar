-- STEP 8. Emails people about news they have not seen on the site. Run after 7_stars_and_contact.sql. Safe to run more than once.
-- The last line shows a password. Copy it into Vercel as EMAIL_SECRET, and show it to nobody.
create extension if not exists pg_net with schema extensions;
create extension if not exists pg_cron with schema pg_catalog;

begin;

-- Where to send, and the password that proves it is us. Nobody can read this from the website.
create table if not exists public.email_config (
  only_row boolean primary key default true check (only_row),
  url text not null default 'https://creators-ghar.vercel.app/api/email',
  secret text not null default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  started_at timestamptz not null default now()
);
alter table public.email_config enable row level security;
revoke all on public.email_config from anon, authenticated;
insert into public.email_config default values on conflict do nothing;

-- Each person can turn emails off, and gets them in the language they use on the site.
create table if not exists public.email_settings (
  user_id uuid primary key references auth.users (id) on delete cascade,
  wanted boolean not null default true,
  lang text not null default 'en' check (lang in ('en', 'ne'))
);
alter table public.email_settings enable row level security;
drop policy if exists "See your own email settings" on public.email_settings;
create policy "See your own email settings" on public.email_settings for select to authenticated using (user_id = (select auth.uid()));
revoke all on public.email_settings from anon, authenticated;
grant select on public.email_settings to authenticated;

create or replace function public.set_email_settings(p_wanted boolean, p_lang text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Please log in first.'; end if;
  insert into public.email_settings (user_id, wanted, lang)
  values (auth.uid(), coalesce(p_wanted, true), case when p_lang = 'ne' then 'ne' else 'en' end)
  on conflict (user_id) do update set wanted = excluded.wanted, lang = excluded.lang;
end $$;
revoke execute on function public.set_email_settings(boolean, text) from public, anon;
grant execute on function public.set_email_settings(boolean, text) to authenticated;

-- What was sent to whom, so nobody is told twice.
create table if not exists public.email_sends (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notes uuid[] not null,
  chats uuid[] not null default '{}',
  request_id bigint,
  status text not null default 'waiting' check (status in ('waiting', 'sent', 'failed'))
);
create index if not exists email_sends_user_idx on public.email_sends (user_id, created_at desc);
create index if not exists email_sends_time_idx on public.email_sends (created_at);
alter table public.email_sends enable row level security;
revoke all on public.email_sends from anon, authenticated;

-- Runs every minute. News waits three minutes first, so people who are on the site are not emailed.
create or replace function public.cg_send_emails()
returns int language plpgsql security definer set search_path = '' as $$
declare config public.email_config; person record; request bigint; done int := 0; room int;
begin
  if not pg_try_advisory_xact_lock(hashtext('cg_send_emails')) then return 0; end if;
  select * into config from public.email_config;
  if config.url is null then return 0; end if;

  -- How did the earlier ones go?
  update public.email_sends s set status = case when r.status_code = 200 then 'sent' else 'failed' end
  from net._http_response r where s.status = 'waiting' and r.id = s.request_id;
  update public.email_sends set status = 'failed' where status = 'waiting' and created_at < now() - interval '10 minutes';
  delete from public.email_sends where created_at < now() - interval '30 days';

  -- Gmail stops an account at about 500 emails a day, so stay below that.
  select least(20, 400 - count(*)) into room from public.email_sends where created_at > now() - interval '1 day';
  if room <= 0 then return 0; end if;

  for person in
    select u.id, u.email, coalesce(e.lang, 'en') as lang, array_agg(n.id) as notes,
      coalesce(array_agg(distinct n.booking_id) filter (where n.title like 'New message from %' and n.booking_id is not null), '{}') as chats,
      jsonb_agg(jsonb_build_object('title', n.title, 'body', case when n.title like 'New message from %' then '' else n.body end) order by n.created_at desc) as news
    from public.notifications n
    join auth.users u on u.id = n.user_id and u.email is not null and u.email_confirmed_at is not null
    left join public.email_settings e on e.user_id = u.id
    where n.read_at is null and coalesce(e.wanted, true)
      and n.created_at < now() - interval '3 minutes' and n.created_at > greatest(now() - interval '1 day', config.started_at)
      -- Notes about what the person did themselves are not news.
      and n.title not like 'Offer sent to %' and n.title not like 'You accepted %' and n.title not like 'You turned down %'
      and n.title not in ('Application sent', 'Marked as delivered', 'Booking completed')
      -- Told already, or tried three times.
      and not exists (select 1 from public.email_sends s where s.user_id = u.id and n.id = any (s.notes) and s.status <> 'failed')
      and (select count(*) from public.email_sends s where s.user_id = u.id and n.id = any (s.notes)) < 3
      -- One email per chat until they have looked at it, or half a day has passed.
      and not (n.title like 'New message from %' and exists (
        select 1 from public.email_sends s where s.user_id = u.id and n.booking_id = any (s.chats) and s.status <> 'failed' and s.created_at > now() - interval '12 hours'
          and not exists (select 1 from public.messages m where m.booking_id = n.booking_id and m.sender_id is distinct from u.id and m.read_at > s.created_at)))
      -- At most one email every 15 minutes and eight a day for each person.
      and not exists (select 1 from public.email_sends s where s.user_id = u.id and s.created_at > now() - interval '15 minutes')
      and (select count(*) from public.email_sends s where s.user_id = u.id and s.created_at > now() - interval '1 day') < 8
    group by u.id, u.email, e.lang
    order by min(n.created_at)
    limit room
  loop
    select net.http_post(
      url := config.url,
      body := jsonb_build_object('to', person.email, 'lang', person.lang, 'news', person.news),
      headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || config.secret),
      timeout_milliseconds := 20000
    ) into request;
    insert into public.email_sends (user_id, notes, chats, request_id) values (person.id, person.notes, person.chats, request);
    done := done + 1;
  end loop;
  return done;
end $$;
revoke execute on function public.cg_send_emails() from public, anon, authenticated;

notify pgrst, 'reload schema';
commit;

select cron.schedule('cg-send-emails', '* * * * *', 'select public.cg_send_emails()');
select cron.schedule('cg-tidy-cron-log', '15 3 * * *', $$delete from cron.job_run_details where end_time < now() - interval '3 days'$$);

select secret as "Copy this into Vercel as EMAIL_SECRET" from public.email_config;
