alter table moalab.topics add column if not exists part text not null default '진로 탐색·프로젝트';
alter table moalab.apps add column if not exists delivery_mode text not null default 'webapp' check (delivery_mode in ('webapp','tools','kit'));
alter table moalab.plan_files add column if not exists storage_path text;
alter table moalab.plan_files add column if not exists source_sha256 text;
create unique index if not exists plan_files_source_idx on moalab.plan_files(app_id, source_sha256);

insert into storage.buckets (id,name,public) values ('moalab-instructor-guides','moalab-instructor-guides',false) on conflict(id) do nothing;

insert into moalab.topics (name,part,sort_order) values
  ('디지털포렌식 전문가', '수사·보안·데이터', 1),
  ('범죄전문가', '수사·보안·데이터', 2),
  ('데이터분석가', '수사·보안·데이터', 3),
  ('디지털 장의사', '수사·보안·데이터', 4),
  ('식품개발연구원', '식품·뷰티·패션', 101),
  ('화장품연구원', '식품·뷰티·패션', 102),
  ('퍼스널컬러 컨설턴트', '식품·뷰티·패션', 103),
  ('패션전문가', '식품·뷰티·패션', 104),
  ('상품 기획·굿즈 디자인', '경제·마케팅', 201),
  ('베이킹', '경제·마케팅', 202),
  ('광고음악 작곡가', '경제·마케팅', 203),
  ('증권사 애널리스트', '경제·마케팅', 204),
  ('미래항공모빌리티', '항공·모빌리티', 301),
  ('항공교통관제사', '항공·모빌리티', 302),
  ('스마트팜 도시전문가', '환경·도시·건축', 401),
  ('조경전문가/플로리스트', '환경·도시·건축', 402),
  ('건축가', '환경·도시·건축', 403),
  ('업사이클링', '환경·도시·건축', 404),
  ('환경전문가', '환경·도시·건축', 405),
  ('문화전문가', '문화유산·예술', 501),
  ('미술감정가/미술경매전문가', '문화유산·예술', 502),
  ('연극', '문화유산·예술', 503),
  ('그림책 창작', '문화유산·예술', 504),
  ('공예', '문화유산·예술', 505),
  ('간호사·응급구조사', '의료·상담', 601),
  ('심리상담가', '의료·상담', 602),
  ('심리공예', '의료·상담', 603),
  ('미술심리상담사', '의료·상담', 604),
  ('지역 문제해결', '진로 탐색·프로젝트', 701),
  ('앱전문가', '진로 탐색·프로젝트', 702),
  ('윤리전문가', '진로 탐색·프로젝트', 703),
  ('AI 활용', '진로 탐색·프로젝트', 704),
  ('로봇·메이커', '진로 탐색·프로젝트', 705)
on conflict(name) do update set part=excluded.part;

update moalab.apps a set topic_id=t.id
from (values ('ai-art-therapist','미술심리상담사'),
 ('ai-city','스마트팜 도시전문가'),
 ('ai-color','퍼스널컬러 컨설턴트'),
 ('ai-disital-forensic','디지털포렌식 전문가'),
 ('ai-gwangju','지역 문제해결'),
 ('ai-nudle','식품개발연구원'),
 ('ai-nurse','간호사·응급구조사'),
 ('ai-prompt-practice','AI 활용'),
 ('earth-saver','환경전문가'),
 ('keycap-keyring','상품 기획·굿즈 디자인'),
 ('ai-music','광고음악 작곡가')) as v(slug,topic)
join moalab.topics t on t.name=v.topic
where a.slug=v.slug and a.work_scope='moakit' and not a.archived and (a.topic_id is null or
 (a.slug='ai-music' and a.topic_id=(select id from moalab.topics where name='베이킹')));

create or replace function moalab.register_classified_program(
  p_id uuid, p_title text, p_url text, p_purpose text, p_member uuid, p_topic uuid, p_mode text
) returns uuid language plpgsql set search_path='' as $$
begin
  insert into moalab.apps(id,slug,title_ko,url,purpose,creator_id,topic_id,delivery_mode)
    values(p_id,'program-'||p_id,p_title,p_url,p_purpose,p_member,p_topic,p_mode) on conflict(id) do nothing;
  if not found and not exists(select 1 from moalab.apps where id=p_id and creator_id=p_member and title_ko=p_title and work_scope='moakit') then
    raise exception 'program conflict';
  end if;
  insert into moalab.rounds(app_id,round_no) values(p_id,1) on conflict(app_id,round_no) do nothing;
  return p_id;
end; $$;
revoke all on function moalab.register_classified_program(uuid,text,text,text,uuid,uuid,text) from public,anon,authenticated;
grant execute on function moalab.register_classified_program(uuid,text,text,text,uuid,uuid,text) to service_role;
notify pgrst, 'reload schema';
