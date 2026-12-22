-- 나머지 과목의 단원명을 교재 단원명으로 맞춘다.
update public.chapters c
set name = v.new_name
from public.subjects s
join (
  values
    ('기초간호 임상실무', '기본간호', '기본 간호'),
    ('기초간호 임상실무', '성인간호', '성인 간호'),
    ('보건간호학 개요', '보건교육', '보건 간호의 이해 및 보건 교육'),
    ('보건간호학 개요', '보건행정', '보건 행정'),
    ('공중보건학 개론', '질병관리사업', '공중 보건의 이해 및 질병관리사업')
) as v(subject_name, old_name, new_name)
  on true
where c.subject_id = s.id
  and s.name = v.subject_name
  and c.name = v.old_name;
