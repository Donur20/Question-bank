-- Persist the questions and option order chosen for each exam session.
-- Answers can be changed while the session is in progress. Grading stays on the server.

create table if not exists public.exam_session_items (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.exam_sessions (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  question_id uuid not null references public.questions (id) on delete cascade,
  position integer not null check (position > 0),
  option_order integer[] not null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (session_id, question_id),
  unique (session_id, position),
  constraint exam_session_items_option_order_not_empty check (cardinality(option_order) > 0)
);

create index if not exists exam_session_items_session_id_idx
  on public.exam_session_items (session_id, position);

alter table public.exam_session_items enable row level security;
alter table public.exam_session_items force row level security;

drop policy if exists exam_session_items_select_own on public.exam_session_items;
create policy exam_session_items_select_own
on public.exam_session_items for select
to authenticated
using (user_id = auth.uid());

drop policy if exists exam_session_items_insert_own on public.exam_session_items;
create policy exam_session_items_insert_own
on public.exam_session_items for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1
    from public.exam_sessions s
    where s.id = session_id
      and s.user_id = auth.uid()
      and s.status = 'in_progress'
  )
  and exists (
    select 1
    from public.questions q
    where q.id = question_id
      and q.user_id = auth.uid()
      and q.review_status = 'approved'
  )
);

drop policy if exists user_answers_update_own on public.user_answers;
create policy user_answers_update_own
on public.user_answers for update
to authenticated
using (
  user_id = auth.uid()
  and (
    session_id is null
    or exists (
      select 1
      from public.exam_sessions s
      where s.id = session_id
        and s.user_id = auth.uid()
        and s.status = 'in_progress'
    )
  )
)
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
        and s.status = 'in_progress'
    )
  )
);

grant select, insert on public.exam_session_items to authenticated;
grant update on public.user_answers to authenticated;
grant all on public.exam_session_items to service_role;

revoke all on public.exam_session_items from anon;
revoke truncate, trigger, references on public.exam_session_items from authenticated;
revoke truncate, trigger, references on public.user_answers from authenticated;
