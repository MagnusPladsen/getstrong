-- Hardens the nightly community stats job against client-written data:
-- malformed values are skipped instead of aborting the job, ids must look like
-- built-in ids, and sessions must also have reached the server recently.
create or replace function public.refresh_community_stats() returns void
  language plpgsql security definer set search_path = '' as $$
declare
  since_ms bigint := (extract(epoch from now() - interval '30 days') * 1000)::bigint;
  since_at timestamptz := now() - interval '30 days';
  id_pattern text := '^[A-Za-z0-9_()./-]{1,128}$';
  active_users int;
  min_people int;
  show_people boolean;
begin
  create temp table recent_sessions on commit drop as
  select r.user_id, r.record_key as session_id, r.data->>'templateId' as template_id
  from public.records r
  where r.table_name = 'sessions'
    and not r.deleted
    and r.updated_at >= since_at
    and jsonb_typeof(r.data->'startedAt') = 'number'
    and (r.data->>'startedAt')::numeric between since_ms and since_ms + 40::numeric * 86400000
    and not exists (
      select 1 from public.records s
      where s.user_id = r.user_id and s.table_name = 'settings' and s.record_key = 'shareCommunityStats'
        and not s.deleted and s.data->>'value' = 'false'
    );

  select count(distinct user_id) into active_users from recent_sessions;
  min_people := greatest(2, ceil(active_users * 0.05));
  show_people := active_users >= 50;

  delete from public.community_stats where true;

  insert into public.community_stats (kind, item_id, rank, people)
  select 'exercise', item_id, row_number() over (order by people desc, item_id), case when show_people then people end
  from (
    select e.data->>'exerciseId' as item_id, count(distinct e.user_id)::int as people
    from public.records e
    join recent_sessions rs on rs.user_id = e.user_id and rs.session_id = e.data->>'sessionId'
    where e.table_name = 'sessionExercises' and not e.deleted
      and jsonb_typeof(e.data->'exerciseId') = 'string'
      and e.data->>'exerciseId' ~ id_pattern
      and not exists (select 1 from public.records c where c.table_name = 'exercises' and c.record_key = e.data->>'exerciseId')
    group by 1
    having count(distinct e.user_id) >= min_people
    order by people desc, item_id
    limit 20
  ) ranked;

  insert into public.community_stats (kind, item_id, rank, people)
  select 'template', item_id, row_number() over (order by people desc, item_id), case when show_people then people end
  from (
    select template_id as item_id, count(distinct user_id)::int as people
    from recent_sessions
    where template_id ~ '^default-[a-z0-9-]{1,100}$'
    group by 1
    having count(distinct user_id) >= min_people
    order by people desc, item_id
    limit 20
  ) ranked;
end;
$$;

revoke execute on function public.refresh_community_stats() from public, anon, authenticated;
