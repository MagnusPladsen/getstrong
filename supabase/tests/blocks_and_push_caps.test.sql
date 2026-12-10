begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email) values
  ('81111111-1111-1111-1111-111111111111', 'bk-anna@example.test'),
  ('82222222-2222-2222-2222-222222222222', 'bk-bodil@example.test'),
  ('83333333-3333-3333-3333-333333333333', 'bk-nameless@example.test');
insert into public.public_profiles (user_id, username, is_public) values
  ('81111111-1111-1111-1111-111111111111', 'bk_anna', true),
  ('82222222-2222-2222-2222-222222222222', 'bk_bodil', true);
insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values
  ('https://web.push.apple.com/anna', '81111111-1111-1111-1111-111111111111', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa');
select vault.create_secret('https://push.example.test/social', 'social_push_url');
select vault.create_secret(repeat('s', 40), 'social_push_secret');

set local role authenticated;
set local request.jwt.claims to '{"sub":"83333333-3333-3333-3333-333333333333"}';
select throws_ok($$select public.send_friend_request('bk_anna')$$, '22023', 'Pick a username first', 'should need a username to ask');

set local request.jwt.claims to '{"sub":"82222222-2222-2222-2222-222222222222"}';
select is(public.send_friend_request('bk_anna'), 'pending', 'should send a request');

set local request.jwt.claims to '{"sub":"81111111-1111-1111-1111-111111111111"}';
select lives_ok($$select public.block_friendship((select id from public.friendships))$$, 'should block from a request');
select is_empty($$select * from public.list_friends()$$, 'should end the request when blocking');
select results_eq($$select username from public.list_blocked()$$, $$values ('bk_bodil')$$, 'should list who I blocked');
select throws_ok($$select public.send_friend_request('bk_bodil')$$, '22023', null, 'should not let me ask someone I blocked');

set local request.jwt.claims to '{"sub":"82222222-2222-2222-2222-222222222222"}';
select is(public.send_friend_request('bk_anna'), 'pending', 'should look sent to the blocked person');
reset role;
select is((select count(*) from public.friendships where '81111111-1111-1111-1111-111111111111' in (requester, addressee))::int, 0, 'should not create a request to someone who blocked you');
select is((select count(*) from net.http_request_queue)::int, 1, 'should push only the request from before the block');

-- Daily cap: five friend-request pushes, then quiet, whoever sends them.
delete from private.social_push_sent;
select private.send_social_push('81111111-1111-1111-1111-111111111111', gen_random_uuid(), 'friend-request', 'Friend request', 'x', '/notifications')
from generate_series(1, 7);
select is((select count(*) from net.http_request_queue)::int, 5, 'should cap friend-request pushes at five a day');

set local role authenticated;
set local request.jwt.claims to '{"sub":"81111111-1111-1111-1111-111111111111"}';
select public.unblock_user('bk_bodil');
select is_empty($$select * from public.list_blocked()$$, 'should unblock');

select * from finish();
rollback;
