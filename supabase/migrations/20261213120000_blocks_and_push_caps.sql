-- Blocking, and daily caps on friend notifications, so friend requests can't be used to spam someone's phone.

create table public.blocks (
  blocker uuid not null references auth.users (id) on delete cascade,
  blocked uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create index blocks_blocked_idx on public.blocks (blocked);

-- Reached only through the functions below.
alter table public.blocks enable row level security;
revoke all on table public.blocks from public, anon, authenticated;

-- Blocks the other person in a request or friendship and ends it.
create function public.block_friendship(p_id uuid) returns void
  language plpgsql volatile security definer set search_path = '' as $$
declare
  other uuid;
begin
  select case when f.requester = auth.uid() then f.addressee else f.requester end into other
  from public.friendships f where f.id = p_id and auth.uid() in (f.requester, f.addressee);
  if other is null then raise exception 'No such request' using errcode = 'P0002'; end if;
  insert into public.blocks (blocker, blocked) values (auth.uid(), other) on conflict do nothing;
  delete from public.friendships where id = p_id;
end;
$$;

create function public.unblock_user(p_username text) returns void
  language sql volatile security definer set search_path = '' as $$
  delete from public.blocks b
  using public.public_profiles p
  where b.blocker = auth.uid() and b.blocked = p.user_id and p.username = lower(p_username);
$$;

create function public.list_blocked() returns table (username text, blocked_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select p.username, b.created_at
  from public.blocks b join public.public_profiles p on p.user_id = b.blocked
  where b.blocker = auth.uid()
  order by b.created_at desc;
$$;

revoke execute on function public.block_friendship(uuid), public.unblock_user(text), public.list_blocked() from public, anon;
grant execute on function public.block_friendship(uuid), public.unblock_user(text), public.list_blocked() to authenticated;

-- Same as before, plus: a username is needed to ask, you can't ask someone you blocked, and asking
-- someone who blocked you looks sent but does nothing.
create or replace function public.send_friend_request(p_username text) returns text
  language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  target uuid;
  existing public.friendships;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.public_profiles where user_id = me) then
    raise exception 'Pick a username first' using errcode = '22023';
  end if;
  select user_id into target from public.public_profiles where username = lower(p_username);
  if target is null then raise exception 'No one has that username' using errcode = 'P0002'; end if;
  if target = me then raise exception 'That is you' using errcode = '22023'; end if;
  if exists (select 1 from public.blocks where blocker = me and blocked = target) then
    raise exception 'You blocked them. Unblock them in Friends first.' using errcode = '22023';
  end if;
  if exists (select 1 from public.blocks where blocker = target and blocked = me) then return 'pending'; end if;

  select * into existing from public.friendships f
  where least(f.requester, f.addressee) = least(me, target) and greatest(f.requester, f.addressee) = greatest(me, target);
  if found then
    if existing.status = 'pending' and existing.addressee = me then
      update public.friendships set status = 'accepted' where id = existing.id;
      return 'accepted';
    end if;
    return existing.status;
  end if;

  if (select count(*) from public.friendships where requester = me and status = 'pending') >= 50 then
    raise exception 'Too many open requests' using errcode = '54000';
  end if;
  insert into public.friendships (requester, addressee) values (me, target);
  return 'pending';
end;
$$;

create table private.social_push_daily (
  recipient uuid not null,
  kind text not null,
  day date not null,
  total integer not null,
  primary key (recipient, kind, day)
);

create function private.daily_push_cap(p_kind text) returns integer
  language sql immutable set search_path = '' as $$
  select case p_kind when 'friend-request' then 5 when 'friend-accepted' then 10 else 30 end;
$$;

-- Same as before, plus a daily cap per recipient and kind.
create or replace function private.send_social_push(p_recipient uuid, p_sender uuid, p_kind text, p_title text, p_body text, p_url text)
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

  select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) into v_subscriptions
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

-- Same as before, but never pushes on behalf of someone without a username.
create or replace function private.notify_friendship() returns trigger
  language plpgsql security definer set search_path = '' as $$
declare
  v_requester text := private.username_of(new.requester);
  v_addressee text := private.username_of(new.addressee);
begin
  if tg_op = 'INSERT' and new.status = 'pending' and v_requester is not null then
    perform private.send_social_push(
      new.addressee, new.requester, 'friend-request', 'Friend request', '@' || v_requester || ' wants to be friends', '/notifications'
    );
  elsif tg_op = 'UPDATE' and old.status = 'pending' and new.status = 'accepted' and v_addressee is not null then
    perform private.send_social_push(
      new.requester, new.addressee, 'friend-accepted', 'New friend', '@' || v_addressee || ' accepted your friend request', '/friends/' || v_addressee
    );
  end if;
  return null;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;
