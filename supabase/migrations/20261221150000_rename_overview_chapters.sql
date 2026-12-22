-- 기초간호학 개요 단원명을 교재 단원명으로 맞춘다.
update public.chapters c
set order_number = c.order_number + 100
from public.subjects s
where c.subject_id = s.id
  and s.name = '기초간호학 개요';

update public.chapters c
set
  name = v.new_name,
  order_number = v.order_number
from public.subjects s
join (
  values
    ('간호관리', '간호 관리', 1),
    ('모성간호', '모성 간호', 2),
    ('아동간호', '아동 간호', 3),
    ('노인간호', '노인 간호', 4),
    ('응급간호', '응급 간호', 5),
    ('기초약리', '기초 약리', 6),
    ('기초영양', '기초 영양', 7),
    ('기초치과', '기초 치과', 8),
    ('기초한방', '기초 한방', 9),
    ('기초해부생리', '인체 구조와 기능', 10)
) as v(old_name, new_name, order_number)
  on true
where c.subject_id = s.id
  and s.name = '기초간호학 개요'
  and c.name = v.old_name;
