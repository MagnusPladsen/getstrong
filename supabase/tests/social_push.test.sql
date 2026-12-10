begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email) values
  ('61111111-1111-1111-1111-111111111111', 'sp-one@example.test'),
  ('62222222-2222-2222-2222-222222222222', 'sp-two@example.test');
insert into public.public_profiles (user_id, username, is_public) values
  ('61111111-1111-1111-1111-111111111111', 'sp_anna', true),
  ('62222222-2222-2222-2222-222222222222', 'sp_bodil', true);

-- Before Vault holds the worker address nothing is sent, even with a subscription.
set local role authenticated;
set local request.jwt.claims to '{"sub":"61111111-1111-1111-1111-111111111111"}';
select lives_ok($$select public.save_push_subscription('https://web.push.apple.com/anna', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa')$$, 'should save my subscription');
select throws_ok($$select public.save_push_subscription('http://evil.example/x', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa')$$, '23514', null, 'should refuse endpoints that are not https');
select throws_ok($$select * from public.push_subscriptions$$, '42501', null, 'should not expose subscriptions directly');

set local request.jwt.claims to '{"sub":"62222222-2222-2222-2222-222222222222"}';
select public.send_friend_request('sp_anna');
reset role;
select is((select count(*) from net.http_request_queue)::int, 0, 'should send nothing until the worker address is set');

select vault.create_secret('https://push.example.test/social', 'social_push_url');
select vault.create_secret(repeat('s', 40), 'social_push_secret');
delete from public.friendships;

set local role authenticated;
set local request.jwt.claims to '{"sub":"62222222-2222-2222-2222-222222222222"}';
select public.send_friend_request('sp_anna');
reset role;
select is((select count(*) from net.http_request_queue)::int, 1, 'should push a friend request to the person asked');
select ok(
  (select convert_from(body, 'utf8')::jsonb #>> '{message,body}' from net.http_request_queue) = '@sp_bodil wants to be friends',
  'should name who asked'
);

set local role authenticated;
set local request.jwt.claims to '{"sub":"61111111-1111-1111-1111-111111111111"}';
select public.accept_friend_request((select id from public.friendships));
reset role;
select is((select count(*) from net.http_request_queue)::int, 1, 'should not push an accept to someone without a subscription');

set local role authenticated;
set local request.jwt.claims to '{"sub":"62222222-2222-2222-2222-222222222222"}';
select public.give_high_five((select id from public.friendships), 'workout', 1000);
select public.take_back_high_five((select id from public.friendships), 'workout', 1000);
select public.give_high_five((select id from public.friendships), 'workout', 1000);
reset role;
select is((select count(*) from net.http_request_queue)::int, 2, 'should push one high-five, not one per toggle');
select ok(
  (select convert_from(body, 'utf8')::jsonb #>> '{message,body}' from net.http_request_queue order by id desc limit 1) = '@sp_bodil high-fived your workout',
  'should say what was high-fived'
);

set local role authenticated;
set local request.jwt.claims to '{"sub":"62222222-2222-2222-2222-222222222222"}';
select public.remove_push_subscription('https://web.push.apple.com/anna');
reset role;
select is((select count(*) from public.push_subscriptions)::int, 1, 'should only let the owner remove a subscription');

select * from finish();
rollback;
