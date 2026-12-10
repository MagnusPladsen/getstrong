begin;
create extension if not exists pgtap with schema extensions;
select plan(6);

insert into auth.users (id, email) values
  ('51111111-1111-1111-1111-111111111111', 'nr-one@example.test'),
  ('52222222-2222-2222-2222-222222222222', 'nr-two@example.test');

set local role authenticated;
set local request.jwt.claims to '{"sub":"51111111-1111-1111-1111-111111111111"}';
select is(public.notifications_seen_at(), 0::bigint, 'should start at zero');
select is(public.mark_notifications_seen(1000), 1000::bigint, 'should store the seen time');
select is(public.mark_notifications_seen(500), 1000::bigint, 'should never move backwards');

set local request.jwt.claims to '{"sub":"52222222-2222-2222-2222-222222222222"}';
select is(public.notifications_seen_at(), 0::bigint, 'should keep each person separate');
select throws_ok($$select * from public.notification_reads$$, '42501', null, 'should not expose the table directly');

set local role anon;
select throws_ok($$select public.notifications_seen_at()$$, '42501', null, 'should refuse signed-out people');

select * from finish();
rollback;
