-- How many high-fives each of your friends' workouts and milestones got in the last 30 days, from anyone.
-- Only counts leave the database, never who gave them, except through list_high_fives for your own.
create function public.high_five_counts()
  returns table (friendship_id uuid, target_kind text, target_at bigint, total integer)
  language sql stable security definer set search_path = '' as $$
  with my_friends as (
    select f.id as friendship_id, case when f.requester = auth.uid() then f.addressee else f.requester end as friend
    from public.friendships f
    where f.status = 'accepted' and auth.uid() in (f.requester, f.addressee)
  )
  select m.friendship_id, h.target_kind, h.target_at, count(*)::integer
  from my_friends m
  join public.friendships theirs on theirs.status = 'accepted' and m.friend in (theirs.requester, theirs.addressee)
  join public.high_fives h on h.friendship_id = theirs.id and h.sender <> m.friend
  where h.created_at > now() - interval '30 days'
  group by m.friendship_id, h.target_kind, h.target_at
  limit 500;
$$;

revoke execute on function public.high_five_counts() from public, anon;
grant execute on function public.high_five_counts() to authenticated;
