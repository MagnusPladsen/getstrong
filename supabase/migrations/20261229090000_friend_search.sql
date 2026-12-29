-- Finding people by a close-enough username, so adding a friend doesn't need the exact spelling.
-- Only people who turned their public profile on can be found; private usernames never show up here.
create extension if not exists pg_trgm with schema extensions;

-- Serves the prefix, contains and trigram matches in search_profiles.
create index public_profiles_username_trgm_idx on public.public_profiles
  using gin (username extensions.gin_trgm_ops) where is_public;

-- One row per person: how many searches in the current minute and day.
create table private.profile_search_usage (
  user_id uuid primary key references auth.users (id) on delete cascade,
  minute_start timestamptz not null default now(),
  minute_total integer not null default 1,
  day date not null default current_date,
  day_total integer not null default 1
);

create function private.profile_search_minute_cap() returns integer
  language sql immutable set search_path = '' as $$ select 30; $$;

create function private.profile_search_daily_cap() returns integer
  language sql immutable set search_path = '' as $$ select 600; $$;

-- Counts one search and says whether it is still within the caps.
create function private.count_profile_search(p_user uuid) returns boolean
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_usage private.profile_search_usage;
begin
  insert into private.profile_search_usage as u (user_id) values (p_user)
  on conflict (user_id) do update set
    minute_start = case when u.minute_start <= now() - interval '1 minute' then now() else u.minute_start end,
    minute_total = case when u.minute_start <= now() - interval '1 minute' then 1 else u.minute_total + 1 end,
    day = current_date,
    day_total = case when u.day < current_date then 1 else u.day_total + 1 end
  returning * into v_usage;
  return v_usage.minute_total <= private.profile_search_minute_cap()
    and v_usage.day_total <= private.profile_search_daily_cap();
end;
$$;

-- Up to 10 public profiles whose username is close to the query: the exact name first, then names
-- that start with it, then the closest spellings. Returns the username and public level, nothing else.
-- Never returns the caller, anyone they blocked or anyone who blocked them.
create function public.search_profiles(p_query text)
  returns table (username text, level integer)
  language plpgsql volatile security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  v_query text := left(ltrim(lower(btrim(coalesce(p_query, ''), E' \t\n\r')), '@'), 30);
  v_like text;
  v_threshold text := coalesce(current_setting('pg_trgm.word_similarity_threshold', true), '0.6');
begin
  if me is null then raise exception 'Sign in first' using errcode = '42501'; end if;
  if not exists (select 1 from public.public_profiles mine where mine.user_id = me) then
    raise exception 'Pick a username first' using errcode = '22023';
  end if;
  if char_length(v_query) < 2 then return; end if;
  if not private.count_profile_search(me) then
    raise exception 'Too many searches. Wait a minute.' using errcode = '54000';
  end if;

  -- The query is only ever a value, and % and _ in it mean themselves.
  v_like := replace(replace(replace(v_query, '\', '\\'), '%', '\%'), '_', '\_');

  -- How close a spelling the <% operator accepts, for this search only: 0.35 lets two swapped
  -- letters through ("andres" finds "anders"). Put back below.
  perform set_config('pg_trgm.word_similarity_threshold', '0.35', true);

  return query
  select p.username,
    case
      when jsonb_typeof(p.snapshot -> 'level') = 'number' and (p.snapshot -> 'level')::numeric between 1 and 9999
        then floor((p.snapshot -> 'level')::numeric)::integer
    end
  from public.public_profiles p
  where p.is_public
    and p.user_id <> me
    and not exists (
      select 1 from public.blocks b
      where (b.blocker = me and b.blocked = p.user_id) or (b.blocker = p.user_id and b.blocked = me)
    )
    and (
      p.username like v_like || '%'
      or (char_length(v_query) >= 3 and p.username like '%' || v_like || '%')
      or v_query operator(extensions.<%) p.username
    )
  order by
    (p.username = v_query) desc,
    (p.username like v_like || '%') desc,
    greatest(extensions.word_similarity(v_query, p.username), extensions.similarity(v_query, p.username)) desc,
    extensions.similarity(v_query, p.username) desc,
    p.username
  limit 10;

  perform set_config('pg_trgm.word_similarity_threshold', v_threshold, true);
end;
$$;

revoke all on table private.profile_search_usage from public, anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
revoke execute on function public.search_profiles(text) from public, anon;
grant execute on function public.search_profiles(text) to authenticated;
