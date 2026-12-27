-- Files in inbox replies. Run after schema.sql: SQL Editor > New query > paste everything > Run.
-- Safe to run more than once, and it keeps all existing messages and replies.

begin;

-- What was attached: [{ "path": …, "name": …, "size": … }]
alter table public.replies add column if not exists attachments jsonb not null default '[]'
  check (jsonb_typeof(attachments) = 'array');

-- Same as before, plus the attachments
drop function if exists public.save_reply(uuid, text);
create or replace function public.save_reply(p_message_id uuid, p_body text, p_attachments jsonb default '[]') returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.replies (message_id, body, attachments) values (p_message_id, p_body, p_attachments);
  update public.messages set replied_at = now(), read_at = coalesce(read_at, now()) where id = p_message_id;
end
$$;
revoke execute on function public.save_reply(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.save_reply(uuid, text, jsonb) to service_role;

-- Private storage, 10 MB per file. Visitors only get the expiring links in the email.
insert into storage.buckets (id, name, public, file_size_limit)
values ('reply-files', 'reply-files', false, 10485760)
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit;

drop policy if exists "Owner adds reply files" on storage.objects;
drop policy if exists "Owner reads reply files" on storage.objects;
drop policy if exists "Owner deletes reply files" on storage.objects;
create policy "Owner adds reply files" on storage.objects for insert to authenticated
  with check (bucket_id = 'reply-files' and (select public.is_inbox_owner()));
create policy "Owner reads reply files" on storage.objects for select to authenticated
  using (bucket_id = 'reply-files' and (select public.is_inbox_owner()));
create policy "Owner deletes reply files" on storage.objects for delete to authenticated
  using (bucket_id = 'reply-files' and (select public.is_inbox_owner()));

commit;
