-- Nursing CBT schema
-- Apply in the Supabase SQL editor or with a database connection string.
-- RLS is enabled on every public table. Users can only access their own rows.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (select 1 from pg_type where typname = 'question_difficulty') then
    create type public.question_difficulty as enum ('easy', 'medium', 'hard');
  end if;

  if not exists (select 1 from pg_type where typname = 'question_visibility') then
    create type public.question_visibility as enum ('private', 'public');
  end if;

  if not exists (select 1 from pg_type where typname = 'question_review_status') then
    create type public.question_review_status as enum ('pending', 'approved', 'rejected');
  end if;

  if not exists (select 1 from pg_type where typname = 'exam_session_status') then
    create type public.exam_session_status as enum ('in_progress', 'completed', 'abandoned');
  end if;

  if not exists (select 1 from pg_type where typname = 'answer_mode') then
    create type public.answer_mode as enum ('exam', 'practice', 'wrong_review');
  end if;

  if not exists (select 1 from pg_type where typname = 'extraction_status') then
    create type public.extraction_status as enum ('uploaded', 'analyzing', 'review', 'registered', 'failed');
  end if;
end
$$;

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nickname', split_part(new.email, '@', 1), '학습자')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname text not null default '학습자',
  default_practice_count integer not null default 10
    check (default_practice_count between 1 and 100),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
before update on public.profiles
for each row
execute function public.set_updated_at();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- subjects / chapters
-- Shared catalog. Authenticated users can read. Writes stay on the server.
-- ---------------------------------------------------------------------------

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  exam_track text not null default 'common'
    check (exam_track in ('nurse', 'assistant', 'common')),
  created_at timestamptz not null default timezone('utc', now())
);

create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects (id) on delete cascade,
  name text not null,
  order_number integer not null default 1 check (order_number > 0),
  created_at timestamptz not null default timezone('utc', now()),
  unique (subject_id, name),
  unique (subject_id, order_number)
);

create index if not exists chapters_subject_id_idx
  on public.chapters (subject_id, order_number);

-- ---------------------------------------------------------------------------
-- questions
-- AI extraction stays pending until the owner reviews and approves it.
-- ---------------------------------------------------------------------------

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.subjects (id),
  chapter_id uuid references public.chapters (id) on delete set null,
  question_number integer,
  question_text text not null,
  options jsonb not null default '[]'::jsonb,
  correct_answer integer check (correct_answer between 1 and 5),
  explanation text,
  difficulty public.question_difficulty not null default 'medium',
  confidence numeric(4, 3) check (confidence is null or (confidence >= 0 and confidence <= 1)),
  source_name text,
  source_page integer check (source_page is null or source_page > 0),
  source_image_path text,
  visibility public.question_visibility not null default 'private',
  review_status public.question_review_status not null default 'pending',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  constraint questions_options_is_array check (jsonb_typeof(options) = 'array'),
  constraint questions_approved_requires_answer check (
    review_status <> 'approved' or correct_answer is not null
  )
);

drop trigger if exists questions_set_updated_at on public.questions;
create trigger questions_set_updated_at
before update on public.questions
for each row
execute function public.set_updated_at();

create index if not exists questions_user_id_idx
  on public.questions (user_id, created_at desc);
create index if not exists questions_subject_chapter_idx
  on public.questions (subject_id, chapter_id);
create index if not exists questions_review_status_idx
  on public.questions (user_id, review_status);
create index if not exists questions_difficulty_idx
  on public.questions (user_id, difficulty);
create index if not exists questions_question_text_idx
  on public.questions using gin (to_tsvector('simple', question_text));

-- ---------------------------------------------------------------------------
-- extraction_batches
-- Uploaded images and AI results wait here until review is finished.
-- ---------------------------------------------------------------------------

create table if not exists public.extraction_batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  image_path text not null,
  original_filename text,
  mime_type text check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  file_size_bytes integer check (file_size_bytes is null or file_size_bytes > 0),
  status public.extraction_status not null default 'uploaded',
  raw_result jsonb,
  error_message text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists extraction_batches_set_updated_at on public.extraction_batches;
create trigger extraction_batches_set_updated_at
before update on public.extraction_batches
for each row
execute function public.set_updated_at();

create index if not exists extraction_batches_user_id_idx
  on public.extraction_batches (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- exam_sessions / user_answers / bookmarks
-- ---------------------------------------------------------------------------

create table if not exists public.exam_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid references public.subjects (id) on delete set null,
  total_questions integer not null check (total_questions > 0),
  correct_count integer not null default 0 check (correct_count >= 0),
  score numeric(5, 2) check (score is null or (score >= 0 and score <= 100)),
  time_limit_seconds integer check (time_limit_seconds is null or time_limit_seconds > 0),
  shuffle_options boolean not null default false,
  status public.exam_session_status not null default 'in_progress',
  started_at timestamptz not null default timezone('utc', now()),
  completed_at timestamptz,
  constraint exam_sessions_correct_count_lte_total check (correct_count <= total_questions)
);

create index if not exists exam_sessions_user_id_idx
  on public.exam_sessions (user_id, started_at desc);
create index if not exists exam_sessions_completed_idx
  on public.exam_sessions (user_id, completed_at desc);

create table if not exists public.user_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  session_id uuid references public.exam_sessions (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  selected_answer integer check (selected_answer between 1 and 5),
  is_correct boolean,
  mode public.answer_mode not null default 'practice',
  answered_at timestamptz not null default timezone('utc', now()),
  constraint user_answers_exam_requires_session check (
    mode <> 'exam' or session_id is not null
  )
);

create index if not exists user_answers_user_id_idx
  on public.user_answers (user_id, answered_at desc);
create index if not exists user_answers_session_id_idx
  on public.user_answers (session_id);
create index if not exists user_answers_question_id_idx
  on public.user_answers (user_id, question_id);
create unique index if not exists user_answers_exam_unique_idx
  on public.user_answers (session_id, question_id)
  where session_id is not null;

create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  unique (user_id, question_id)
);

create index if not exists bookmarks_user_id_idx
  on public.bookmarks (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- Views used by exam mode and the wrong-answer notebook.
-- Exam questions hide correct_answer and explanation.
-- ---------------------------------------------------------------------------

create or replace view public.exam_questions
with (security_invoker = true) as
select
  q.id,
  q.user_id,
  q.subject_id,
  q.chapter_id,
  q.question_number,
  q.question_text,
  q.options,
  q.difficulty,
  q.created_at
from public.questions q
where q.review_status = 'approved'
  and q.visibility = 'private';

create or replace view public.wrong_answer_stats
with (security_invoker = true) as
select
  ua.user_id,
  ua.question_id,
  count(*) filter (where ua.is_correct is false) as wrong_count,
  count(*) filter (where ua.is_correct is true) as retry_correct_count,
  count(*) as attempt_count,
  max(ua.answered_at) filter (where ua.is_correct is false) as last_wrong_at,
  max(ua.answered_at) as last_answered_at
from public.user_answers ua
group by ua.user_id, ua.question_id
having count(*) filter (where ua.is_correct is false) > 0;

-- ---------------------------------------------------------------------------
-- Seed subjects
-- ---------------------------------------------------------------------------

insert into public.subjects (name, description, exam_track)
values
  ('기본간호학', '간호사 국가시험 기본간호학', 'nurse'),
  ('성인간호학', '간호사 국가시험 성인간호학', 'nurse'),
  ('모성간호학', '간호사 국가시험 모성간호학', 'nurse'),
  ('아동간호학', '간호사 국가시험 아동간호학', 'nurse'),
  ('지역사회간호학', '간호사 국가시험 지역사회간호학', 'nurse'),
  ('정신간호학', '간호사 국가시험 정신간호학', 'nurse'),
  ('간호관리학', '간호사 국가시험 간호관리학', 'nurse'),
  ('보건의약관계법규', '간호사 국가시험 보건의약관계법규', 'nurse'),
  ('기초간호학', '간호조무사 시험 기초간호학', 'assistant'),
  ('보건간호학', '간호조무사 시험 보건간호학', 'assistant'),
  ('공중보건학', '간호조무사 시험 공중보건학', 'assistant'),
  ('간호관리', '직업윤리와 태도 등 간호관리 영역', 'assistant')
on conflict (name) do nothing;

insert into public.chapters (subject_id, name, order_number)
select s.id, c.name, c.order_number
from public.subjects s
join (
  values
    ('간호관리', '직업윤리와 태도', 1),
    ('간호관리', '간호업무와 감염관리', 2),
    ('기초간호학', '기초간호 개요', 1),
    ('보건간호학', '보건간호 개요', 1),
    ('공중보건학', '공중보건 개요', 1)
) as c(subject_name, name, order_number)
  on s.name = c.subject_name
on conflict (subject_id, name) do nothing;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.subjects enable row level security;
alter table public.chapters enable row level security;
alter table public.questions enable row level security;
alter table public.extraction_batches enable row level security;
alter table public.exam_sessions enable row level security;
alter table public.user_answers enable row level security;
alter table public.bookmarks enable row level security;

alter table public.profiles force row level security;
alter table public.subjects force row level security;
alter table public.chapters force row level security;
alter table public.questions force row level security;
alter table public.extraction_batches force row level security;
alter table public.exam_sessions force row level security;
alter table public.user_answers force row level security;
alter table public.bookmarks force row level security;

drop policy if exists profiles_select_own on public.profiles;
create policy profiles_select_own
on public.profiles for select
to authenticated
using (id = auth.uid());

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists subjects_select_authenticated on public.subjects;
create policy subjects_select_authenticated
on public.subjects for select
to authenticated
using (true);

drop policy if exists chapters_select_authenticated on public.chapters;
create policy chapters_select_authenticated
on public.chapters for select
to authenticated
using (true);

drop policy if exists questions_select_own on public.questions;
create policy questions_select_own
on public.questions for select
to authenticated
using (user_id = auth.uid());

drop policy if exists questions_insert_own on public.questions;
create policy questions_insert_own
on public.questions for insert
to authenticated
with check (user_id = auth.uid() and visibility = 'private');

drop policy if exists questions_update_own on public.questions;
create policy questions_update_own
on public.questions for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and visibility = 'private');

drop policy if exists questions_delete_own on public.questions;
create policy questions_delete_own
on public.questions for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists extraction_batches_select_own on public.extraction_batches;
create policy extraction_batches_select_own
on public.extraction_batches for select
to authenticated
using (user_id = auth.uid());

drop policy if exists extraction_batches_insert_own on public.extraction_batches;
create policy extraction_batches_insert_own
on public.extraction_batches for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists extraction_batches_update_own on public.extraction_batches;
create policy extraction_batches_update_own
on public.extraction_batches for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists extraction_batches_delete_own on public.extraction_batches;
create policy extraction_batches_delete_own
on public.extraction_batches for delete
to authenticated
using (user_id = auth.uid());

drop policy if exists exam_sessions_select_own on public.exam_sessions;
create policy exam_sessions_select_own
on public.exam_sessions for select
to authenticated
using (user_id = auth.uid());

drop policy if exists exam_sessions_insert_own on public.exam_sessions;
create policy exam_sessions_insert_own
on public.exam_sessions for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists exam_sessions_update_own on public.exam_sessions;
create policy exam_sessions_update_own
on public.exam_sessions for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists user_answers_select_own on public.user_answers;
create policy user_answers_select_own
on public.user_answers for select
to authenticated
using (user_id = auth.uid());

drop policy if exists user_answers_insert_own on public.user_answers;
create policy user_answers_insert_own
on public.user_answers for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.questions q
    where q.id = question_id
      and q.user_id = auth.uid()
  )
  and (
    session_id is null
    or exists (
      select 1
      from public.exam_sessions s
      where s.id = session_id
        and s.user_id = auth.uid()
    )
  )
);

drop policy if exists bookmarks_select_own on public.bookmarks;
create policy bookmarks_select_own
on public.bookmarks for select
to authenticated
using (user_id = auth.uid());

drop policy if exists bookmarks_insert_own on public.bookmarks;
create policy bookmarks_insert_own
on public.bookmarks for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.questions q
    where q.id = question_id
      and q.user_id = auth.uid()
  )
);

drop policy if exists bookmarks_delete_own on public.bookmarks;
create policy bookmarks_delete_own
on public.bookmarks for delete
to authenticated
using (user_id = auth.uid());

revoke all on public.exam_questions from anon, public;
revoke all on public.wrong_answer_stats from anon, public;
grant select on public.exam_questions to authenticated;
grant select on public.wrong_answer_stats to authenticated;

-- API access is limited to signed-in users. Anonymous clients cannot read tables.
grant usage on schema public to authenticated, service_role;

grant select on public.subjects to authenticated;
grant select on public.chapters to authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
grant select, insert, update, delete on public.extraction_batches to authenticated;
grant select, insert, update on public.exam_sessions to authenticated;
grant select, insert on public.user_answers to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

grant all on public.profiles to service_role;
grant all on public.subjects to service_role;
grant all on public.chapters to service_role;
grant all on public.questions to service_role;
grant all on public.extraction_batches to service_role;
grant all on public.exam_sessions to service_role;
grant all on public.user_answers to service_role;
grant all on public.bookmarks to service_role;
grant select on public.exam_questions to service_role;
grant select on public.wrong_answer_stats to service_role;

revoke all on public.profiles from anon;
revoke all on public.subjects from anon;
revoke all on public.chapters from anon;
revoke all on public.questions from anon;
revoke all on public.extraction_batches from anon;
revoke all on public.exam_sessions from anon;
revoke all on public.user_answers from anon;
revoke all on public.bookmarks from anon;

revoke truncate, trigger, references on public.profiles from authenticated;
revoke truncate, trigger, references on public.subjects from authenticated;
revoke truncate, trigger, references on public.chapters from authenticated;
revoke truncate, trigger, references on public.questions from authenticated;
revoke truncate, trigger, references on public.extraction_batches from authenticated;
revoke truncate, trigger, references on public.exam_sessions from authenticated;
revoke truncate, trigger, references on public.user_answers from authenticated;
revoke truncate, trigger, references on public.bookmarks from authenticated;
revoke truncate, trigger, references on public.exam_questions from authenticated;
revoke truncate, trigger, references on public.wrong_answer_stats from authenticated;

-- ---------------------------------------------------------------------------
-- Private storage bucket for uploaded question images
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'question-images',
  'question-images',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists question_images_select_own on storage.objects;
create policy question_images_select_own
on storage.objects for select
to authenticated
using (
  bucket_id = 'question-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists question_images_insert_own on storage.objects;
create policy question_images_insert_own
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'question-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists question_images_update_own on storage.objects;
create policy question_images_update_own
on storage.objects for update
to authenticated
using (
  bucket_id = 'question-images'
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id = 'question-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists question_images_delete_own on storage.objects;
create policy question_images_delete_own
on storage.objects for delete
to authenticated
using (
  bucket_id = 'question-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
