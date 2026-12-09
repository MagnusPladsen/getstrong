-- Supabase grants new functions to anon directly, so revoking from public was not enough.
revoke execute on function public.send_friend_request(text), public.accept_friend_request(uuid), public.list_friends() from anon;
