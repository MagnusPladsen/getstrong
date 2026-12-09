begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'one@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'three@example.test');

-- now-ish start time so sessions count as recent
create temp table t as select (extract(epoch from now()) * 1000)::bigint as now_ms;

insert into public.records (user_id, table_name, record_key, data, client_updated_at)
select u, 'sessions', 's-' || u, jsonb_build_object('startedAt', (select now_ms from t), 'templateId', 'default-push-day'), 1
from unnest(array['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333']::uuid[]) u;

-- everyone squats; only user one benches; user two also logs a custom exercise others share an id with
insert into public.records (user_id, table_name, record_key, data, client_updated_at)
select u, 'sessionExercises', 'se-sq-' || u, jsonb_build_object('sessionId', 's-' || u, 'exerciseId', 'Barbell_Squat'), 1
from unnest(array['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333']::uuid[]) u;
insert into public.records (user_id, table_name, record_key, data, client_updated_at) values
  ('11111111-1111-1111-1111-111111111111', 'sessionExercises', 'se-bench', '{"sessionId":"s-11111111-1111-1111-1111-111111111111","exerciseId":"Barbell_Bench_Press"}', 1),
  ('11111111-1111-1111-1111-111111111111', 'sessionExercises', 'se-mine1', '{"sessionId":"s-11111111-1111-1111-1111-111111111111","exerciseId":"my-secret"}', 1),
  ('22222222-2222-2222-2222-222222222222', 'sessionExercises', 'se-mine2', '{"sessionId":"s-22222222-2222-2222-2222-222222222222","exerciseId":"my-secret"}', 1),
  ('22222222-2222-2222-2222-222222222222', 'exercises', 'my-secret', '{"name":"Secret move","isCustom":true}', 1),
  -- user three opted out
  ('33333333-3333-3333-3333-333333333333', 'settings', 'shareCommunityStats', '{"key":"shareCommunityStats","value":false}', 1);

-- junk a client could push: must be skipped, not abort the job
insert into public.records (user_id, table_name, record_key, data, client_updated_at) values
  ('11111111-1111-1111-1111-111111111111', 'sessions', 'junk1', '{"startedAt":"not a number","templateId":"default-push-day"}', 1),
  ('11111111-1111-1111-1111-111111111111', 'sessionExercises', 'junk2', jsonb_build_object('sessionId', 's-11111111-1111-1111-1111-111111111111', 'exerciseId', repeat('x', 300)), 1),
  ('22222222-2222-2222-2222-222222222222', 'sessionExercises', 'junk3', '{"sessionId":"s-22222222-2222-2222-2222-222222222222","exerciseId":{"no":"string"}}', 1);

select lives_ok($$select public.refresh_community_stats()$$, 'should skip malformed client data instead of failing');

select results_eq(
  $$select item_id, people from public.community_stats where kind = 'exercise' order by rank$$,
  $$values ('Barbell_Squat'::text, null::int)$$,
  'should rank exercises used by enough people, without counts while users are few'
);
select is(
  (select count(*)::int from public.community_stats where item_id = 'Barbell_Bench_Press'), 0,
  'should hide an exercise only one person used'
);
select is(
  (select count(*)::int from public.community_stats where item_id = 'my-secret'), 0,
  'should never include custom exercises'
);
select results_eq(
  $$select item_id from public.community_stats where kind = 'template'$$,
  $$values ('default-push-day'::text)$$,
  'should rank built-in templates'
);

set local role anon;
select is((select count(*)::int from public.community_stats), 2, 'should let anyone read the stats');
select throws_ok($$select public.refresh_community_stats()$$, '42501', null, 'should not let clients rebuild the stats');
select throws_ok($$insert into public.community_stats (kind, item_id, rank) values ('exercise', 'x', 1)$$, '42501', null, 'should not let clients write stats');
reset role;

select * from finish();
rollback;
