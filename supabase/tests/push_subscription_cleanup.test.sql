begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

insert into auth.users (id, email) values ('71111111-1111-1111-1111-111111111111', 'pc-one@example.test');
insert into public.push_subscriptions (endpoint, user_id, p256dh, auth) values
  ('https://web.push.apple.com/gone', '71111111-1111-1111-1111-111111111111', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa'),
  ('https://web.push.apple.com/alive', '71111111-1111-1111-1111-111111111111', 'BBBBBBBBBBBBBBBBBBBBBBBBBB', 'aaaaaaaaaaaaaaaaaaaaaa');

insert into net._http_response (id, status_code, content, created) values
  (9000001, 200, '{"gone":["https://web.push.apple.com/gone"]}', now()),
  (9000002, 200, '{"gone":["https://web.push.apple.com/alive"]}', now() - interval '1 day'),
  (9000003, 200, '{"other":["https://web.push.apple.com/alive"]}', now());

select is(private.remove_gone_push_subscriptions(), 1, 'should remove only recently reported endpoints');
select is((select array_agg(endpoint) from public.push_subscriptions), array['https://web.push.apple.com/alive'], 'should keep phones still taking pushes');
select ok(exists (select 1 from cron.job where jobname = 'remove-gone-push-subscriptions'), 'should run every hour');

select * from finish();
rollback;
