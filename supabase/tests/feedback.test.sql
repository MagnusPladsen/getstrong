begin;
create extension if not exists pgtap with schema extensions;
select plan(3);

set local role anon;
select throws_ok(
  $$insert into public.feedback (kind, message) values ('bug', 'hi')$$,
  '42501', null, 'should not let anyone add feedback through the API'
);
reset role;

set local role authenticated;
select is_empty($$select * from public.feedback$$, 'should not let a signed-in user read feedback');
reset role;

select throws_ok(
  $$insert into public.feedback (kind, message) values ('praise', 'hi')$$,
  '23514', null, 'should reject an unknown kind'
);

select * from finish();
rollback;
