-- Ranked built-in exercises and templates across everyone who syncs, rebuilt nightly.
-- Only totals land here; clients can read it but never the records behind it.
create table public.community_stats (
  kind text not null check (kind in ('exercise', 'template')),
  item_id text not null check (char_length(item_id) <= 128),
  rank int not null,
  people int,
  refreshed_at timestamptz not null default now(),
  primary key (kind, item_id)
);

alter table public.community_stats enable row level security;

create policy "Anyone reads community stats" on public.community_stats
  for select to anon, authenticated using (true);

create function public.refresh_community_stats() returns void
  language plpgsql security definer set search_path = '' as $$
declare
  since_ms bigint := (extract(epoch from now() - interval '30 days') * 1000)::bigint;
  active_users int;
  min_people int;
  show_people boolean;
begin
  create temp table recent_sessions on commit drop as
  select r.user_id, r.record_key as session_id, r.data->>'templateId' as template_id
  from public.records r
  where r.table_name = 'sessions'
    and not r.deleted
    and (r.data->>'startedAt')::bigint >= since_ms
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
    where template_id like 'default-%'
    group by 1
    having count(distinct user_id) >= min_people
    order by people desc, item_id
    limit 20
  ) ranked;
end;
$$;

revoke execute on function public.refresh_community_stats() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.schedule('refresh-community-stats', '15 3 * * *', 'select public.refresh_community_stats()');
select public.refresh_community_stats();
