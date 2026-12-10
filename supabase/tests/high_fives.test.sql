begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'one@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'three@example.test');

insert into public.public_profiles (user_id, username, is_public) values
  ('11111111-1111-1111-1111-111111111111', 'hf_anna', true),
  ('22222222-2222-2222-2222-222222222222', 'hf_bodil', true),
  ('33333333-3333-3333-3333-333333333333', 'hf_cleo', true);

insert into public.friendships (id, requester, addressee, status) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'accepted'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 'pending');

set local role anon;
select throws_ok($$select public.give_high_five('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workout', 1000)$$,
  '42501', null, 'should not let signed-out people high-five');

set local role authenticated;
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111"}';
select lives_ok($$select public.give_high_five('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workout', 1000)$$, 'should high-five a friend');
select lives_ok($$select public.give_high_five('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workout', 1000)$$, 'should ignore a repeat high-five');
select throws_ok($$select public.give_high_five('cccccccc-cccc-cccc-cccc-cccccccccccc', 'workout', 1000)$$,
  '42501', null, 'should not high-five someone who has not accepted');
select throws_ok($$select public.give_high_five('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'hack', 1000)$$,
  '23514', null, 'should reject unknown targets');
select is_empty($$select * from public.high_fives$$, 'should not let anyone read the table directly');

set local request.jwt.claims to '{"sub":"22222222-2222-2222-2222-222222222222"}';
select results_eq($$select is_mine, username, target_kind, target_at from public.list_high_fives()$$,
  $$values (false, 'hf_anna'::text, 'workout'::text, 1000::bigint)$$, 'should show the receiver who high-fived what');

set local request.jwt.claims to '{"sub":"33333333-3333-3333-3333-333333333333"}';
select is_empty($$select * from public.list_high_fives()$$, 'should hide high-fives from people outside the friendship');

set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111"}';
select public.take_back_high_five('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workout', 1000);
select is_empty($$select * from public.list_high_fives()$$, 'should let the sender take a high-five back');

select * from finish();
rollback;
