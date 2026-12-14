-- Friend notifications in each device's language (English, Norwegian bokmål, Polish).
-- The database still sends English text as a fallback; the push worker rewrites it per device
-- from the event kind, the sender's username and the high-five target.

alter table public.push_subscriptions
  add column locale text not null default 'en' check (locale in ('en', 'nb', 'pl'));

drop function public.save_push_subscription(text, text, text);

-- One device per endpoint: signing in as someone else on that device moves it to them.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_locale text default 'en') returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if p_locale not in ('en', 'nb', 'pl') then p_locale := 'en'; end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth, locale)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth, p_locale)
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, locale = excluded.locale, created_at = now();
  delete from public.push_subscriptions
  where user_id = auth.uid()
    and endpoint not in (select endpoint from public.push_subscriptions where user_id = auth.uid() order by created_at desc limit 10);
end;
$$;

revoke execute on function public.save_push_subscription(text, text, text, text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text, text) to authenticated;

drop function private.send_social_push(uuid, uuid, text, text, text, text);

create function private.send_social_push(
  p_recipient uuid, p_sender uuid, p_kind text, p_title text, p_body text, p_url text, p_target text default null
)
  returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
  v_subscriptions jsonb;
  v_sent_today integer;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'social_push_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'social_push_secret';
  if v_url is null or v_secret is null then return; end if;

  if exists (
    select 1 from private.social_push_sent
    where recipient = p_recipient and sender = p_sender and kind = p_kind and sent_at > now() - interval '10 minutes'
  ) then return; end if;

  select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth, 'locale', s.locale)) into v_subscriptions
  from (select * from public.push_subscriptions where user_id = p_recipient order by created_at desc limit 10) s;
  if v_subscriptions is null then return; end if;

  delete from private.social_push_daily where recipient = p_recipient and day < current_date;
  insert into private.social_push_daily (recipient, kind, day, total) values (p_recipient, p_kind, current_date, 1)
  on conflict (recipient, kind, day) do update set total = private.social_push_daily.total + 1
  returning total into v_sent_today;
  if v_sent_today > private.daily_push_cap(p_kind) then return; end if;

  insert into private.social_push_sent (recipient, sender, kind) values (p_recipient, p_sender, p_kind)
  on conflict (recipient, sender, kind) do update set sent_at = now();

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object(
      'subscriptions', v_subscriptions,
      'message', jsonb_build_object(
        'title', p_title, 'body', p_body, 'url', p_url, 'tag', p_kind || '-' || p_sender,
        'kind', p_kind, 'username', private.username_of(p_sender), 'target', p_target
      )
    ),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 5000
  );
exception when others then
  -- A notification must never block the high-five or request that caused it.
  raise warning 'social push skipped: %', sqlerrm;
end;
$$;

create or replace function private.notify_high_five() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_recipient uuid;
  v_username text := private.username_of(new.sender);
begin
  select case when f.requester = new.sender then f.addressee else f.requester end into v_recipient
  from public.friendships f where f.id = new.friendship_id;
  if v_recipient is null or v_username is null then return null; end if;
  perform private.send_social_push(
    v_recipient, new.sender, 'high-five', 'High-five!',
    '@' || v_username || ' high-fived your ' || case new.target_kind
      when 'workout' then 'workout' when 'level' then 'level-up' when 'achievement' then 'achievement' else 'record workout' end,
    '/notifications',
    case new.target_kind when 'records' then 'record' else new.target_kind end
  );
  return null;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
