-- 기초간호학 단원: 기초 약리
insert into public.chapters (subject_id, name, order_number)
select s.id, '기초 약리', 2
from public.subjects s
where s.name = '기초간호학'
on conflict (subject_id, name) do nothing;
