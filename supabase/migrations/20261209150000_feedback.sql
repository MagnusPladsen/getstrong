-- Bug reports and feature requests sent from the app. Only the send-feedback
-- edge function writes here (with the service role); nobody reads it through the API.
create table public.feedback (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('bug', 'feature', 'other')),
  message text not null check (char_length(message) between 1 and 4000),
  contact_email text check (char_length(contact_email) <= 320),
  user_id uuid references auth.users (id) on delete set null,
  page text check (char_length(page) <= 200),
  user_agent text check (char_length(user_agent) <= 500),
  sender_hash text check (char_length(sender_hash) <= 64)
);

create index feedback_sender_hash_created_at_idx on public.feedback (sender_hash, created_at);

alter table public.feedback enable row level security;
