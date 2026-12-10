begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'one@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'three@example.test');

insert into public.public_profiles (user_id, username, is_public, snapshot) values
  ('11111111-1111-1111-1111-111111111111', 'pf_anna', true, '{"level":5}'),
  ('22222222-2222-2222-2222-222222222222', 'pf_bodil', true, '{"level":9}'),
  ('33333333-3333-3333-3333-333333333333', 'pf_cleo', false, '{"level":2}');

select throws_ok($$insert into public.public_profiles (user_id, username) values (gen_random_uuid(), 'Bad Name!')$$,
  '23514', null, 'should reject usernames outside a-z, 0-9 and _');

set local role anon;
select results_eq($$select username from public.get_public_profile('PF_ANNA')$$, $$values ('pf_anna'::text)$$,
  'should show a public profile to anyone, ignoring case');
select is_empty($$select * from public.get_public_profile('pf_cleo')$$, 'should hide a private profile');
select is_empty($$select * from public.public_profiles$$, 'should not let anyone read the table directly');
select throws_ok($$select public.send_friend_request('pf_bodil')$$, '42501', null, 'should not let signed-out people send requests');
select throws_ok($$select * from public.list_friends()$$, '42501', null, 'should not let signed-out people list friends');

set local role authenticated;
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111"}';
select is(public.send_friend_request('pf_bodil'), 'pending', 'should create a pending request');
select is(public.send_friend_request('pf_bodil'), 'pending', 'should not duplicate a request');
select is_empty($$select * from public.list_friends() where snapshot is not null$$, 'should hide snapshots until accepted');
select is_empty($$select * from public.public_profiles where username = 'pf_bodil'$$, 'should not read someone else''s profile row');
select throws_ok($$insert into public.friendships (requester, addressee) values ('11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333')$$,
  '42501', null, 'should not insert friendships directly');

set local request.jwt.claims to '{"sub":"22222222-2222-2222-2222-222222222222"}';
select is(public.send_friend_request('pf_anna'), 'accepted', 'should accept when the other person already asked');
select results_eq($$select username, snapshot->>'level' from public.list_friends()$$, $$values ('pf_anna'::text, '5'::text)$$,
  'should show an accepted friend''s snapshot');

select * from finish();
rollback;
