begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('71111111-1111-1111-1111-111111111111', 'pl-one@example.test'),
  ('72222222-2222-2222-2222-222222222222', 'pl-two@example.test');
insert into public.public_profiles (user_id, username, is_public) values
  ('71111111-1111-1111-1111-111111111111', 'pl_anna', true),
  ('72222222-2222-2222-2222-222222222222', 'pl_bodil', true);
select vault.create_secret('https://push.example.test/social', 'social_push_url');
select vault.create_secret(repeat('s', 40), 'social_push_secret');

set local role authenticated;
set local request.jwt.claims to '{"sub":"71111111-1111-1111-1111-111111111111"}';
select public.save_push_subscription('https://web.push.apple.com/anna-nb', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa', 'nb');
select public.save_push_subscription('https://web.push.apple.com/anna-old', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa');
select public.save_push_subscription('https://web.push.apple.com/anna-xx', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa', 'xx');
reset role;

select is((select locale from public.push_subscriptions where endpoint like '%anna-nb'), 'nb', 'should store the device language');
select is((select locale from public.push_subscriptions where endpoint like '%anna-old'), 'en', 'should default older clients to English');
select is((select locale from public.push_subscriptions where endpoint like '%anna-xx'), 'en', 'should turn unknown languages into English');

set local role authenticated;
set local request.jwt.claims to '{"sub":"72222222-2222-2222-2222-222222222222"}';
select public.send_friend_request('pl_anna');
reset role;

select is(
  (select convert_from(body, 'utf8')::jsonb #>> '{message,username}' from net.http_request_queue),
  'pl_bodil',
  'should tell the worker who sent it'
);
select is(
  (select convert_from(body, 'utf8')::jsonb #>> '{message,kind}' from net.http_request_queue),
  'friend-request',
  'should tell the worker what happened'
);
select ok(
  (select convert_from(body, 'utf8')::jsonb -> 'subscriptions' @> '[{"locale": "nb"}]' from net.http_request_queue),
  'should send each device language'
);

select * from finish();
rollback;
