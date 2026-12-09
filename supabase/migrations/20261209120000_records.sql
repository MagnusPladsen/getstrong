-- Every synced GetStrong row, one jsonb document per local row.
create table public.records (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  table_name text not null check (char_length(table_name) <= 64),
  record_key text not null check (char_length(record_key) <= 128),
  data jsonb,
  client_updated_at bigint not null,
  deleted boolean not null default false,
  updated_at timestamptz not null default clock_timestamp(),
  primary key (user_id, table_name, record_key)
);

create index records_user_id_updated_at_idx on public.records (user_id, updated_at);

alter table public.records enable row level security;

create policy "Users read their own records" on public.records
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their own records" on public.records
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users change their own records" on public.records
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their own records" on public.records
  for delete to authenticated using (user_id = (select auth.uid()));

create function public.touch_records_updated_at() returns trigger
  language plpgsql set search_path = '' as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger records_touch_updated_at
  before insert or update on public.records
  for each row execute function public.touch_records_updated_at();

-- Upserts rows for the caller; a row only changes when the incoming client time is newer or equal.
create function public.push_records(rows jsonb) returns void
  language sql security invoker set search_path = '' as $$
  insert into public.records (user_id, table_name, record_key, data, client_updated_at, deleted)
  select auth.uid(), row_value->>'table_name', row_value->>'record_key', row_value->'data',
         (row_value->>'client_updated_at')::bigint, coalesce((row_value->>'deleted')::boolean, false)
  from jsonb_array_elements(rows) as row_value
  on conflict (user_id, table_name, record_key) do update
    set data = excluded.data,
        client_updated_at = excluded.client_updated_at,
        deleted = excluded.deleted
    where public.records.client_updated_at <= excluded.client_updated_at;
$$;

create function public.delete_my_data() returns void
  language sql security invoker set search_path = '' as $$
  delete from public.records where user_id = auth.uid();
$$;

revoke execute on function public.push_records(jsonb) from public, anon;
revoke execute on function public.delete_my_data() from public, anon;
grant execute on function public.push_records(jsonb) to authenticated;
grant execute on function public.delete_my_data() to authenticated;
