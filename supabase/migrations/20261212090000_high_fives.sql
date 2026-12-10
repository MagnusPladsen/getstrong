-- High-fives between accepted friends, on a workout or milestone from the friend's shared snapshot.
-- Nobody reads or writes the table directly; the functions below check the friendship.
create table public.high_fives (
  id uuid primary key default gen_random_uuid(),
  friendship_id uuid not null references public.friendships (id) on delete cascade,
  sender uuid not null references auth.users (id) on delete cascade,
  target_kind text not null check (target_kind in ('workout', 'level', 'achievement', 'records')),
  target_at bigint not null check (target_at > 0),
  created_at timestamptz not null default now()
);

create unique index high_fives_target_idx on public.high_fives (friendship_id, sender, target_kind, target_at);
create index high_fives_sender_day_idx on public.high_fives (sender, created_at);

alter table public.high_fives enable row level security;

create function public.give_high_five(p_friendship uuid, p_kind text, p_at bigint) returns void
  language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (
    select 1 from public.friendships f
    where f.id = p_friendship and f.status = 'accepted' and me in (f.requester, f.addressee)
  ) then
    raise exception 'Not your friend' using errcode = '42501';
  end if;
  if (select count(*) from public.high_fives where sender = me and created_at > now() - interval '1 day') >= 200 then
    raise exception 'Too many high-fives today' using errcode = '54000';
  end if;
  insert into public.high_fives (friendship_id, sender, target_kind, target_at)
  values (p_friendship, me, p_kind, p_at)
  on conflict (friendship_id, sender, target_kind, target_at) do nothing;
end;
$$;

create function public.take_back_high_five(p_friendship uuid, p_kind text, p_at bigint) returns void
  language sql security definer set search_path = '' as $$
  delete from public.high_fives
  where friendship_id = p_friendship and sender = auth.uid() and target_kind = p_kind and target_at = p_at;
$$;

-- The last 30 days of high-fives you gave or got, with the friend's username.
create function public.list_high_fives()
  returns table (friendship_id uuid, is_mine boolean, username text, target_kind text, target_at bigint, created_at timestamptz)
  language sql stable security definer set search_path = '' as $$
  select h.friendship_id, h.sender = auth.uid(), p.username, h.target_kind, h.target_at, h.created_at
  from public.high_fives h
  join public.friendships f on f.id = h.friendship_id and f.status = 'accepted' and auth.uid() in (f.requester, f.addressee)
  join public.public_profiles p on p.user_id = case when f.requester = auth.uid() then f.addressee else f.requester end
  where h.created_at > now() - interval '30 days'
  order by h.created_at desc
  limit 200;
$$;

revoke execute on function public.give_high_five(uuid, text, bigint), public.take_back_high_five(uuid, text, bigint),
  public.list_high_fives() from public, anon;
grant execute on function public.give_high_five(uuid, text, bigint), public.take_back_high_five(uuid, text, bigint),
  public.list_high_fives() to authenticated;
