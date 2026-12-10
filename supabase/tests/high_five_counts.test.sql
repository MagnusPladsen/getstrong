begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'one@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'three@example.test'),
  ('44444444-4444-4444-4444-444444444444', 'four@example.test');

insert into public.public_profiles (user_id, username, is_public) values
  ('11111111-1111-1111-1111-111111111111', 'hc_anna', true),
  ('22222222-2222-2222-2222-222222222222', 'hc_bodil', true),
  ('33333333-3333-3333-3333-333333333333', 'hc_cleo', true),
  ('44444444-4444-4444-4444-444444444444', 'hc_dina', true);

-- Anna and Cleo are both friends with Bodil, but not with each other.
insert into public.friendships (id, requester, addressee, status) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', 'accepted'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 'accepted');

set local role authenticated;
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111"}';
select public.give_high_five('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'workout', 1000);
set local request.jwt.claims to '{"sub":"33333333-3333-3333-3333-333333333333"}';
select public.give_high_five('cccccccc-cccc-cccc-cccc-cccccccccccc', 'workout', 1000);

set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111"}';
select results_eq($$select friendship_id, target_kind, target_at, total from public.high_five_counts()$$,
  $$values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid, 'workout'::text, 1000::bigint, 2)$$,
  'should count everyone''s high-fives on a friend''s workout');

set local request.jwt.claims to '{"sub":"33333333-3333-3333-3333-333333333333"}';
select results_eq($$select friendship_id, total from public.high_five_counts()$$,
  $$values ('cccccccc-cccc-cccc-cccc-cccccccccccc'::uuid, 2)$$, 'should give the same count to another friend');

set local request.jwt.claims to '{"sub":"22222222-2222-2222-2222-222222222222"}';
select is_empty($$select * from public.high_five_counts()$$, 'should not count high-fives someone gave, only ones their friends got');

set local request.jwt.claims to '{"sub":"44444444-4444-4444-4444-444444444444"}';
select is_empty($$select * from public.high_five_counts()$$, 'should show nothing to people outside the friendships');

reset role;
update public.public_profiles set is_public = false where username = 'hc_bodil';
set local role authenticated;
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111"}';
select is_empty($$select * from public.high_five_counts()$$, 'should hide counts once the friend makes their profile private');

set local role anon;
select throws_ok($$select * from public.high_five_counts()$$, '42501', null, 'should not let signed-out people read counts');

select * from finish();
rollback;
