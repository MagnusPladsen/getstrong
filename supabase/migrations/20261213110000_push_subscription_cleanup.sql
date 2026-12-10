-- Drops phones the push services report as gone. The worker answers each friend push with
-- {"gone": [endpoints]}; pg_net keeps those answers for a few hours, and this job reads them.
create function private.remove_gone_push_subscriptions() returns integer
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_removed integer;
begin
  with gone as (
    select jsonb_array_elements_text(r.content::jsonb -> 'gone') as endpoint
    from net._http_response r
    where r.status_code = 200 and r.content like '{"gone":[%' and r.created > now() - interval '2 hours'
  )
  delete from public.push_subscriptions s using gone where s.endpoint = gone.endpoint;
  get diagnostics v_removed = row_count;
  return v_removed;
end;
$$;

revoke all on function private.remove_gone_push_subscriptions() from public, anon, authenticated;

select cron.schedule('remove-gone-push-subscriptions', '7 * * * *', 'select private.remove_gone_push_subscriptions()');
