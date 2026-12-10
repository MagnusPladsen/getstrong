-- Push notifications for friend requests, accepted requests and high-fives.
-- Inactive until the Vault holds `social_push_url` and `social_push_secret`.
create extension if not exists pg_net with schema extensions;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

create table public.push_subscriptions (
  endpoint text primary key check (char_length(endpoint) <= 1000 and endpoint like 'https://%'),
  user_id uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (p256dh ~ '^[A-Za-z0-9_-]{16,120}$'),
  auth text not null check (auth ~ '^[A-Za-z0-9_-]{16,120}$'),
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id, created_at desc);

-- Reached only through the functions below.
alter table public.push_subscriptions enable row level security;
revoke all on table public.push_subscriptions from public, anon, authenticated;

-- One device per endpoint: signing in as someone else on that device moves it to them.
create function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text) returns void
  language plpgsql volatile security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  insert into public.push_subscriptions (endpoint, user_id, p256dh, auth)
  values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, created_at = now();
  delete from public.push_subscriptions
  where user_id = auth.uid()
    and endpoint not in (select endpoint from public.push_subscriptions where user_id = auth.uid() order by created_at desc limit 10);
end;
$$;

create function public.remove_push_subscription(p_endpoint text) returns void
  language sql volatile security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint and user_id = auth.uid();
$$;

revoke execute on function public.save_push_subscription(text, text, text) from public, anon;
revoke execute on function public.remove_push_subscription(text) from public, anon;
grant execute on function public.save_push_subscription(text, text, text) to authenticated;
grant execute on function public.remove_push_subscription(text) to authenticated;

-- Last push per sender, recipient and kind, so taking a high-five back and giving it again doesn't spam.
create table private.social_push_sent (
  recipient uuid not null,
  sender uuid not null,
  kind text not null,
  sent_at timestamptz not null default now(),
  primary key (recipient, sender, kind)
);

create function private.send_social_push(p_recipient uuid, p_sender uuid, p_kind text, p_title text, p_body text, p_url text)
  returns void language plpgsql volatile security definer set search_path = '' as $$
declare
  v_url text;
  v_secret text;
  v_subscriptions jsonb;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'social_push_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'social_push_secret';
  if v_url is null or v_secret is null then return; end if;

  if exists (
    select 1 from private.social_push_sent
    where recipient = p_recipient and sender = p_sender and kind = p_kind and sent_at > now() - interval '10 minutes'
  ) then return; end if;

  select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) into v_subscriptions
  from (select * from public.push_subscriptions where user_id = p_recipient order by created_at desc limit 10) s;
  if v_subscriptions is null then return; end if;

  insert into private.social_push_sent (recipient, sender, kind) values (p_recipient, p_sender, p_kind)
  on conflict (recipient, sender, kind) do update set sent_at = now();

  perform net.http_post(
    url := v_url,
    body := jsonb_build_object(
      'subscriptions', v_subscriptions,
      'message', jsonb_build_object('title', p_title, 'body', p_body, 'url', p_url, 'tag', p_kind || '-' || p_sender)
    ),
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || v_secret),
    timeout_milliseconds := 5000
  );
exception when others then
  -- A notification must never block the high-five or request that caused it.
  raise warning 'social push skipped: %', sqlerrm;
end;
$$;

create function private.username_of(p_user uuid) returns text
  language sql stable security definer set search_path = '' as $$
  select username from public.public_profiles where user_id = p_user;
$$;

create function private.notify_high_five() returns trigger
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
    '/notifications'
  );
  return null;
end;
$$;

create function private.notify_friendship() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform private.send_social_push(
      new.addressee, new.requester, 'friend-request', 'Friend request',
      '@' || coalesce(private.username_of(new.requester), 'someone') || ' wants to be friends', '/notifications'
    );
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' then
    perform private.send_social_push(
      new.requester, new.addressee, 'friend-accepted', 'New friend',
      '@' || coalesce(private.username_of(new.addressee), 'someone') || ' accepted your friend request',
      coalesce('/friends/' || private.username_of(new.addressee), '/friends')
    );
  end if;
  return null;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

create trigger high_fives_notify after insert on public.high_fives
  for each row execute function private.notify_high_five();
create trigger friendships_notify after insert or update of status on public.friendships
  for each row execute function private.notify_friendship();
