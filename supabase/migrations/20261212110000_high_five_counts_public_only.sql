-- Only count high-fives for friends who still share a public profile, so making a profile
-- private also hides when its workouts and milestones happened.
create or replace function public.high_five_counts()
  returns table (friendship_id uuid, target_kind text, target_at bigint, total integer)
  language sql stable security definer set search_path = '' as $$
  with my_friends as (
    select f.id as friendship_id, case when f.requester = auth.uid() then f.addressee else f.requester end as friend
    from public.friendships f
    where f.status = 'accepted' and auth.uid() in (f.requester, f.addressee)
  )
  select m.friendship_id, h.target_kind, h.target_at, count(*)::integer
  from my_friends m
  join public.public_profiles shared on shared.user_id = m.friend and shared.is_public
  join public.friendships theirs on theirs.status = 'accepted' and m.friend in (theirs.requester, theirs.addressee)
  join public.high_fives h on h.friendship_id = theirs.id and h.sender <> m.friend
  where h.created_at > now() - interval '30 days'
  group by m.friendship_id, h.target_kind, h.target_at
  limit 500;
$$;
