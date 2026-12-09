-- Opt-in public profiles and mutual friendships.
-- Other people only ever read profiles through the functions below, which check is_public.
create table public.public_profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  is_public boolean not null default false,
  snapshot jsonb not null default '{}'::jsonb
    check (jsonb_typeof(snapshot) = 'object' and pg_column_size(snapshot) <= 16384),
  updated_at timestamptz not null default now()
);

alter table public.public_profiles enable row level security;

create policy "Users read their own profile" on public.public_profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Users add their own profile" on public.public_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Users change their own profile" on public.public_profiles
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Users delete their own profile" on public.public_profiles
  for delete to authenticated using (user_id = (select auth.uid()));

create table public.friendships (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references auth.users (id) on delete cascade,
  addressee uuid not null references auth.users (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);

create unique index friendships_pair_idx on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee_idx on public.friendships (addressee);

alter table public.friendships enable row level security;

create policy "Both people see their friendship" on public.friendships
  for select to authenticated using ((select auth.uid()) in (requester, addressee));
create policy "Either person ends the friendship" on public.friendships
  for delete to authenticated using ((select auth.uid()) in (requester, addressee));

create function public.get_public_profile(p_username text)
  returns table (username text, snapshot jsonb, updated_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select p.username, p.snapshot, p.updated_at
  from public.public_profiles p
  where p.username = lower(p_username) and p.is_public;
$$;

create function public.send_friend_request(p_username text) returns text
  language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  target uuid;
  existing public.friendships;
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  select user_id into target from public.public_profiles where username = lower(p_username);
  if target is null then raise exception 'No one has that username' using errcode = 'P0002'; end if;
  if target = me then raise exception 'That is you' using errcode = '22023'; end if;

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

create function public.accept_friend_request(p_id uuid) returns void
  language plpgsql security definer set search_path = '' as $$
begin
  update public.friendships set status = 'accepted'
  where id = p_id and addressee = auth.uid() and status = 'pending';
  if not found then raise exception 'No such request' using errcode = 'P0002'; end if;
end;
$$;

create function public.list_friends()
  returns table (id uuid, username text, status text, is_incoming boolean, snapshot jsonb, updated_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select f.id, p.username, f.status, f.addressee = auth.uid(),
    case when f.status = 'accepted' and p.is_public then p.snapshot end,
    case when f.status = 'accepted' and p.is_public then p.updated_at end
  from public.friendships f
  join public.public_profiles p on p.user_id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where auth.uid() in (f.requester, f.addressee);
$$;

revoke execute on function public.get_public_profile(text), public.send_friend_request(text),
  public.accept_friend_request(uuid), public.list_friends() from public;
grant execute on function public.get_public_profile(text) to anon, authenticated;
grant execute on function public.send_friend_request(text), public.accept_friend_request(uuid), public.list_friends() to authenticated;
