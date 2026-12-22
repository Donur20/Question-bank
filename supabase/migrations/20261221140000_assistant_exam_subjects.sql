-- 간호조무사 문제은행 과목을 교재 기준 4과목으로 맞춘다.
-- 적용 전 기존 문제는 새 과목과 단원으로 옮긴 뒤 이전 과목을 삭제한다.

insert into public.subjects (name, description, exam_track)
values
  ('기초간호학 개요', '간호조무사 기초간호학 개요', 'assistant'),
  ('기초간호 임상실무', '간호조무사 기초간호 임상실무', 'assistant'),
  ('보건간호학 개요', '간호조무사 보건간호학 개요', 'assistant'),
  ('공중보건학 개론', '간호조무사 공중보건학 개론', 'assistant')
on conflict (name) do update
set
  description = excluded.description,
  exam_track = excluded.exam_track;

insert into public.chapters (subject_id, name, order_number)
select s.id, c.name, c.order_number
from public.subjects s
join (
  values
    ('기초간호학 개요', '간호관리', 1),
    ('기초간호학 개요', '기초해부생리', 2),
    ('기초간호학 개요', '기초약리', 3),
    ('기초간호학 개요', '기초영양', 4),
    ('기초간호학 개요', '기초치과', 5),
    ('기초간호학 개요', '기초한방', 6),
    ('기초간호학 개요', '모성간호', 7),
    ('기초간호학 개요', '아동간호', 8),
    ('기초간호학 개요', '노인간호', 9),
    ('기초간호학 개요', '응급간호', 10),
    ('기초간호 임상실무', '기본간호', 1),
    ('기초간호 임상실무', '성인간호', 2),
    ('보건간호학 개요', '보건교육', 1),
    ('보건간호학 개요', '보건행정', 2),
    ('보건간호학 개요', '환경보건', 3),
    ('보건간호학 개요', '산업보건', 4),
    ('공중보건학 개론', '질병관리사업', 1),
    ('공중보건학 개론', '인구와 출산', 2),
    ('공중보건학 개론', '모자보건', 3),
    ('공중보건학 개론', '지역사회보건', 4),
    ('공중보건학 개론', '의료관계법규', 5)
) as c(subject_name, name, order_number)
  on s.name = c.subject_name
on conflict (subject_id, name) do nothing;

update public.questions q
set
  subject_id = new_subject.id,
  chapter_id = new_chapter.id
from public.subjects old_subject
join public.subjects new_subject
  on new_subject.name = '기초간호학 개요'
join public.chapters new_chapter
  on new_chapter.subject_id = new_subject.id
 and new_chapter.name = '기초약리'
where q.subject_id = old_subject.id
  and old_subject.name = '기초간호학';

update public.questions q
set
  subject_id = new_subject.id,
  chapter_id = new_chapter.id
from public.subjects old_subject
join public.subjects new_subject
  on new_subject.name = '기초간호학 개요'
join public.chapters new_chapter
  on new_chapter.subject_id = new_subject.id
 and new_chapter.name = '간호관리'
where q.subject_id = old_subject.id
  and old_subject.name = '간호관리';

delete from public.subjects
where name not in (
  '기초간호학 개요',
  '기초간호 임상실무',
  '보건간호학 개요',
  '공중보건학 개론'
)
and not exists (
  select 1
  from public.questions q
  where q.subject_id = subjects.id
);
