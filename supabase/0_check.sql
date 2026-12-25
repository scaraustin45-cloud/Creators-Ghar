-- STEP 0. Only looks, changes nothing. Shows the privacy rules you have today.
select 'rule' as what, schemaname || '.' || tablename as place, policyname as name,
       cmd || ' for ' || array_to_string(roles, ', ') as applies_to,
       coalesce('can see: ' || qual, '') || coalesce('  can write: ' || with_check, '') as detail
from pg_policies
where (schemaname = 'public' and tablename in ('profiles', 'gigs', 'inquiries'))
   or (schemaname = 'storage' and tablename = 'objects')
union all
select 'table', 'public.' || relname, case when relrowsecurity then 'protected' else 'NOT PROTECTED' end, '', ''
from pg_class where relnamespace = 'public'::regnamespace and relname in ('profiles', 'gigs', 'inquiries')
union all
select 'trigger', event_object_schema || '.' || event_object_table, trigger_name, event_manipulation, action_statement
from information_schema.triggers where event_object_schema = 'public' or event_object_table = 'users'
union all
select 'limit', conrelid::regclass::text, conname, '', pg_get_constraintdef(oid)
from pg_constraint where conrelid in ('public.profiles'::regclass, 'public.gigs'::regclass, 'public.inquiries'::regclass)
union all
select 'count', 'public.profiles', 'accounts with more than one profile', '', count(*)::text
from (select user_id from public.profiles where user_id is not null group by user_id having count(*) > 1) d
order by 1, 2, 3;
