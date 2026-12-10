-- When each person last opened Notifications, so the unseen count matches on every device.
create table public.notification_reads (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at bigint not null check (seen_at >= 0)
);

-- Reached only through the functions below.
alter table public.notification_reads enable row level security;

-- Only ever moves forward, so an older device can't bring back seen high-fives.
create function public.mark_notifications_seen(p_at bigint) returns bigint
  language sql volatile security definer set search_path = '' as $$
  insert into public.notification_reads (user_id, seen_at)
  values (auth.uid(), least(p_at, (extract(epoch from now()) * 1000)::bigint + 60000))
  on conflict (user_id) do update set seen_at = greatest(public.notification_reads.seen_at, excluded.seen_at)
  returning seen_at;
$$;

create function public.notifications_seen_at() returns bigint
  language sql stable security definer set search_path = '' as $$
  select coalesce((select seen_at from public.notification_reads where user_id = auth.uid()), 0);
$$;

revoke all on table public.notification_reads from public, anon, authenticated;
revoke execute on function public.mark_notifications_seen(bigint) from public, anon;
revoke execute on function public.notifications_seen_at() from public, anon;
grant execute on function public.mark_notifications_seen(bigint) to authenticated;
grant execute on function public.notifications_seen_at() to authenticated;
