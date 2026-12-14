-- =====================================================================
-- ONE-TIME migration: old roles -> the 3 new roles
--   Admin (old, full control)  -> SuperAdmin   (only if no SuperAdmin exists yet)
--   Editor / Journalist        -> Admin        (news: text, photo, video)
--   Reader                     -> User         (view only)
-- Run in Supabase SQL Editor AFTER schema.sql. Safe to re-run.
-- =====================================================================
alter table public.users drop constraint if exists users_role_check;

update public.users set role = 'SuperAdmin'
 where role = 'Admin' and not exists (select 1 from public.users where role = 'SuperAdmin');
update public.users set role = 'Admin' where role in ('Editor', 'Journalist');
update public.users set role = 'User'  where role = 'Reader';

alter table public.users alter column role set default 'User';
alter table public.users add constraint users_role_check check (role in ('SuperAdmin','Admin','User'));

-- Add the video column / bucket if you did not re-run schema.sql
alter table public.articles add column if not exists video_url text default '';
