begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

insert into auth.users (id, email) values
  ('91111111-1111-1111-1111-111111111111', 'fs-me@example.test'),
  ('92222222-2222-2222-2222-222222222222', 'fs-anna@example.test'),
  ('93333333-3333-3333-3333-333333333333', 'fs-annabel@example.test'),
  ('94444444-4444-4444-4444-444444444444', 'fs-anders@example.test'),
  ('95555555-5555-5555-5555-555555555555', 'fs-private@example.test'),
  ('96666666-6666-6666-6666-666666666666', 'fs-blocked@example.test'),
  ('97777777-7777-7777-7777-777777777777', 'fs-blocker@example.test'),
  ('98888888-8888-8888-8888-888888888888', 'fs-nameless@example.test'),
  ('99999999-9999-9999-9999-999999999999', 'fs-odd@example.test');
insert into public.public_profiles (user_id, username, is_public, snapshot) values
  ('91111111-1111-1111-1111-111111111111', 'fs_me', true, '{"level":3}'),
  ('92222222-2222-2222-2222-222222222222', 'fs_anna', true, '{"level":5,"workouts":40}'),
  ('93333333-3333-3333-3333-333333333333', 'fs_annabel', true, '{"level":7}'),
  ('94444444-4444-4444-4444-444444444444', 'fs_anders', true, '{}'),
  ('95555555-5555-5555-5555-555555555555', 'fs_anne', false, '{"level":9}'),
  ('96666666-6666-6666-6666-666666666666', 'fs_annika', true, '{"level":2}'),
  ('97777777-7777-7777-7777-777777777777', 'fs_annette', true, '{"level":2}'),
  ('99999999-9999-9999-9999-999999999999', 'fs_oddlevel', true, '{"level":"<script>"}');
insert into public.blocks (blocker, blocked) values
  ('91111111-1111-1111-1111-111111111111', '96666666-6666-6666-6666-666666666666'),
  ('97777777-7777-7777-7777-777777777777', '91111111-1111-1111-1111-111111111111');

-- Twelve lookalikes, to hit the row limit.
with crowd as (
  insert into auth.users (id, email)
  select gen_random_uuid(), 'fs-crowd-' || n || '@example.test' from generate_series(1, 12) n
  returning id
)
insert into public.public_profiles (user_id, username, is_public)
select id, 'fs_crowd_' || row_number() over (), true from crowd;

set local role anon;
select throws_ok($$select * from public.search_profiles('fs_anna')$$, '42501', null, 'should not let signed-out people search');

set local role authenticated;
set local request.jwt.claims to '{"sub":"98888888-8888-8888-8888-888888888888"}';
select throws_ok($$select * from public.search_profiles('fs_anna')$$, '22023', 'Pick a username first', 'should need a username to search');

set local request.jwt.claims to '{"sub":"91111111-1111-1111-1111-111111111111"}';
select is_empty($$select * from public.search_profiles('f')$$, 'should not search for one letter');
select is_empty($$select * from public.search_profiles(' @ ')$$, 'should not search for nothing');
select is_empty($$select * from public.search_profiles(null)$$, 'should not search for a missing query');
select throws_ok($$select * from private.profile_search_usage$$, '42501', null, 'should not let anyone read the search counters');
reset role;
select is((select count(*) from private.profile_search_usage where user_id = '91111111-1111-1111-1111-111111111111')::int, 0,
  'should not count a search that was too short');

set local role authenticated;
select results_eq($$select * from public.search_profiles('fs_anna') limit 2$$,
  $$values ('fs_anna'::text, 5), ('fs_annabel'::text, 7)$$,
  'should put the exact username first, then names that start with it, with only the username and level');
select results_eq($$select username from public.search_profiles('  @FS_Anna ') limit 1$$, $$values ('fs_anna'::text)$$,
  'should ignore case, spaces and a leading @');
select results_eq($$select username from public.search_profiles('fs_annabell') limit 1$$, $$values ('fs_annabel'::text)$$,
  'should find a name from a close spelling');
select ok('fs_anders' in (select username from public.search_profiles('andres')), 'should find a name with two letters swapped');
select ok('fs_annabel' in (select username from public.search_profiles('abel')), 'should find a name from a part of it');
select is((select level from public.search_profiles('anders') where username = 'fs_anders'), null, 'should leave the level empty when the profile has none');
select is((select level from public.search_profiles('fs_oddlevel') where username = 'fs_oddlevel'), null, 'should not trust a level that is not a number');

select is((select count(*) from public.search_profiles('fs_anne') where username = 'fs_anne')::int, 0, 'should not find a private profile, even by its exact username');
select is((select count(*) from public.search_profiles('fs_me') where username = 'fs_me')::int, 0, 'should not find yourself');
select is((select count(*) from public.search_profiles('fs_annika') where username = 'fs_annika')::int, 0, 'should not find someone you blocked');
select is((select count(*) from public.search_profiles('fs_annette') where username = 'fs_annette')::int, 0, 'should not find someone who blocked you');

select is_empty($$select * from public.search_profiles('%%')$$, 'should treat % as a plain character');
select is_empty($$select * from public.search_profiles('__')$$, 'should treat _ as a plain character');
select is((select count(*) from public.search_profiles('fs_crowd'))::int, 10, 'should return at most 10 people');

-- Caps: 30 searches a minute, 600 a day.
reset role;
delete from private.profile_search_usage where user_id = '91111111-1111-1111-1111-111111111111';
set local role authenticated;
select lives_ok($$select count(*) from generate_series(1, 30) n, lateral public.search_profiles('fs_anna' || repeat(' ', n))$$,
  'should allow 30 searches in a minute');
select throws_ok($$select * from public.search_profiles('fs_anna')$$, '54000', null, 'should stop after 30 searches in a minute');
reset role;
update private.profile_search_usage set minute_start = now() - interval '2 minutes' where user_id = '91111111-1111-1111-1111-111111111111';
set local role authenticated;
select lives_ok($$select * from public.search_profiles('fs_anna')$$, 'should allow searching again a minute later');
reset role;
update private.profile_search_usage set day_total = 600 where user_id = '91111111-1111-1111-1111-111111111111';
set local role authenticated;
select throws_ok($$select * from public.search_profiles('fs_anna')$$, '54000', null, 'should stop after 600 searches in a day');
reset role;
update private.profile_search_usage set day = current_date - 1 where user_id = '91111111-1111-1111-1111-111111111111';
set local role authenticated;
select lives_ok($$select * from public.search_profiles('fs_anna')$$, 'should allow searching again the next day');

select * from finish();
rollback;
