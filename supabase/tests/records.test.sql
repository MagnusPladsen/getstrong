begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'one@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'two@example.test');

create temp table first_change (at timestamptz);
grant all on first_change to authenticated;

-- user one pushes a session
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
set local role authenticated;
select push_records('[{"table_name":"sessions","record_key":"s1","data":{"name":"Push"},"client_updated_at":100,"deleted":false}]'::jsonb);
select is((select count(*)::int from records), 1, 'should store a pushed row for its owner');

select push_records('[{"table_name":"sessions","record_key":"s1","data":{"name":"Old"},"client_updated_at":50,"deleted":false}]'::jsonb);
select is((select data->>'name' from records where record_key = 's1'), 'Push', 'should ignore a push older than the stored row');

insert into first_change select updated_at from records where record_key = 's1';
select push_records('[{"table_name":"sessions","record_key":"s1","data":null,"client_updated_at":200,"deleted":true}]'::jsonb);
select is((select deleted from records where record_key = 's1'), true, 'should apply a newer delete');
select ok((select updated_at from records where record_key = 's1') > (select at from first_change), 'should bump updated_at on change');

-- user two
reset role;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
set local role authenticated;
select is((select count(*)::int from records), 0, 'should hide other users rows');
select push_records('[{"table_name":"sessions","record_key":"s1","data":{"name":"Mine"},"client_updated_at":300,"deleted":false}]'::jsonb);
select delete_my_data();
reset role;
select is((select count(*)::int from records where user_id = '11111111-1111-1111-1111-111111111111'), 1, 'should keep other users rows on delete_my_data');
select is((select count(*)::int from records where user_id = '22222222-2222-2222-2222-222222222222'), 0, 'should delete the callers rows');

select * from finish();
rollback;
