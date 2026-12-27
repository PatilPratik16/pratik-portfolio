-- Private inbox: tables, indexes and security rules.
-- Run once in Supabase: SQL Editor > New query > paste everything > Run.
-- To use another login email, change it in is_inbox_owner() below AND in the INBOX_OWNER_EMAIL variable.

begin;

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null check (char_length(name) between 2 and 100),
  email       text not null check (char_length(email) between 3 and 254),
  subject     text not null check (char_length(subject) between 1 and 100),
  message     text not null check (char_length(message) between 1 and 10000),
  read_at     timestamptz,
  replied_at  timestamptz,
  archived_at timestamptz,
  search_text text generated always as (lower(name || ' ' || email || ' ' || subject || ' ' || message)) stored
);
create index messages_newest_idx on public.messages (created_at desc, id desc);
create index messages_unread_idx on public.messages (created_at) where read_at is null and archived_at is null;

create table public.replies (
  id         uuid primary key default gen_random_uuid(),
  message_id uuid not null references public.messages (id) on delete cascade,
  created_at timestamptz not null default now(),
  body       text not null check (char_length(body) between 1 and 10000)
);
create index replies_message_idx on public.replies (message_id, created_at);

-- Rate limiting: one row per form submission, kept for a day at most. Holds hashes, never real IP addresses.
create table public.contact_attempts (
  ip_hash    text not null,
  created_at timestamptz not null default now()
);
create index contact_attempts_idx on public.contact_attempts (ip_hash, created_at);

-- Is the logged-in user the owner of the inbox?
create function public.is_inbox_owner() returns boolean
language sql stable set search_path = ''
as $$
  select coalesce(lower(auth.jwt() ->> 'email') = 'pratikpatil886652@gmail.com', false)
$$;

-- Records an attempt and says whether it is allowed.
create function public.register_contact_attempt(p_ip_hash text, p_limit int, p_window_seconds int) returns boolean
language plpgsql set search_path = ''
as $$
begin
  -- One at a time per visitor, so simultaneous requests cannot slip past the limit
  perform pg_advisory_xact_lock(hashtextextended(p_ip_hash, 0));
  delete from public.contact_attempts where created_at < now() - interval '1 day';
  if (select count(*) from public.contact_attempts
      where ip_hash = p_ip_hash and created_at > now() - make_interval(secs => p_window_seconds)) >= p_limit then
    return false;
  end if;
  insert into public.contact_attempts (ip_hash) values (p_ip_hash);
  return true;
end
$$;

-- Stores a sent reply and marks its message as replied.
create function public.save_reply(p_message_id uuid, p_body text) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.replies (message_id, body) values (p_message_id, p_body);
  update public.messages set replied_at = now(), read_at = coalesce(read_at, now()) where id = p_message_id;
end
$$;

-- Security: nobody gets anything by default. "anon" is every visitor, "authenticated" any logged-in user,
-- "service_role" the Netlify Functions.
alter table public.messages enable row level security;
alter table public.replies enable row level security;
alter table public.contact_attempts enable row level security;

revoke all on public.messages, public.replies, public.contact_attempts from public, anon, authenticated;
grant select, delete on public.messages to authenticated;
grant update (read_at, archived_at) on public.messages to authenticated;
grant select on public.replies to authenticated;
grant all on public.messages, public.replies, public.contact_attempts to service_role;

create policy "Owner reads messages" on public.messages for select to authenticated
  using ((select public.is_inbox_owner()));
create policy "Owner updates messages" on public.messages for update to authenticated
  using ((select public.is_inbox_owner())) with check ((select public.is_inbox_owner()));
create policy "Owner deletes messages" on public.messages for delete to authenticated
  using ((select public.is_inbox_owner()));
create policy "Owner reads replies" on public.replies for select to authenticated
  using ((select public.is_inbox_owner()));

revoke execute on function public.is_inbox_owner() from public, anon;
revoke execute on function public.register_contact_attempt(text, int, int) from public, anon, authenticated;
revoke execute on function public.save_reply(uuid, text) from public, anon, authenticated;
grant execute on function public.is_inbox_owner() to authenticated;
grant execute on function public.register_contact_attempt(text, int, int) to service_role;
grant execute on function public.save_reply(uuid, text) to service_role;

-- Live updates in the inbox (they follow the same rules)
alter publication supabase_realtime add table public.messages;

commit;
