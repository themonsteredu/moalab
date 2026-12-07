-- A career program is explicitly admitted. Old files, activities and their history stay in place.
alter table moalab.apps add column is_career_webapp boolean not null default false;
alter table moalab.topics add column is_career_role boolean not null default false;
alter table moalab.apps add constraint career_webapp_fields check (
  not is_career_webapp or (work_scope = 'moakit' and delivery_mode = 'webapp' and
  topic_id is not null and url is not null and url ~* '^https?://[^/@[:space:]]+([/?#][^[:space:]]*)?$')
);
create unique index career_webapp_address on moalab.apps (rtrim(url, '/'))
  where is_career_webapp and not archived;

create temp table career_webapp_import (slug text primary key, role_name text, part text, position int) on commit drop;
insert into career_webapp_import values
  ('ai-digital-forensic','디지털포렌식 전문가','수사·보안·데이터',1),
  ('ai-digital-undertaker','디지털 장의사','수사·보안·데이터',2),
  ('ai-data','데이터분석가','수사·보안·데이터',3),
  ('clickon-data-detective','데이터분석가','수사·보안·데이터',3),
  ('ai-nudle','식품개발연구원','식품·뷰티·패션',101),
  ('ai-cosmetic','화장품연구원','식품·뷰티·패션',102),
  ('ai-color','퍼스널컬러 컨설턴트','식품·뷰티·패션',103),
  ('ai-fashion','패션모델·스타일리스트','식품·뷰티·패션',104),
  ('keycap-keyring','상품 기획·굿즈 디자인','경제·마케팅',201),
  ('ai-bakery','친환경 베이커리 운영자','경제·마케팅',202),
  ('ai-music','광고음악 작곡가','경제·마케팅',203),
  ('ai-stock','증권사 애널리스트','경제·마케팅',204),
  ('drone','드론·UAM 운항 전문가','항공·모빌리티',301),
  ('moa-air-control','항공교통관제사','항공·모빌리티',302),
  ('ai-city','스마트팜 도시전문가','환경·도시·건축',401),
  ('gardening','조경전문가/플로리스트','환경·도시·건축',402),
  ('ai-architect','건축가','환경·도시·건축',403),
  ('upcycling','업사이클링 디자이너','환경·도시·건축',404),
  ('ai-culture','문화유산 전문가','문화유산·예술',501),
  ('ai-culture-find','문화유산 연구원','문화유산·예술',502),
  ('ai-culture-ar','문화유산 큐레이터','문화유산·예술',503),
  ('ai-deok-ryeong','문화유산 복원가','문화유산·예술',504),
  ('ai-art','미술품 감정사·경매사','문화유산·예술',505),
  ('ai-drama','배우·연출가','문화유산·예술',506),
  ('ai-doll','AI 동화책 창작자','문화유산·예술',507),
  ('ai-nurse','간호사·응급구조사','의료·상담',601),
  ('ai-psychology','청소년상담사','의료·상담',602),
  ('ai-art-therapist','미술심리상담사','의료·상담',603),
  ('ai-gwangju','지역 문제해결 직무','진로 탐색·프로젝트',701),
  ('ai-game','직업 역할 탐색','진로 탐색·프로젝트',702);
insert into moalab.topics(name,part,sort_order,is_career_role)
  select distinct role_name,part,position,true from career_webapp_import
  on conflict(name) do update set part=excluded.part,is_career_role=true;
insert into moalab.apps(slug,title_ko,url,purpose,topic_id,is_career_webapp)
  select 'ai-game','MOA WORLD · 커리어 퀘스트','https://ai-game-bice-tau.vercel.app',
    '가상 도시에서 여러 직업의 역할을 수행하고 활동 기록을 확인하는 진로 탐색 웹앱.', id,true
  from moalab.topics where name='직업 역할 탐색'
  on conflict(slug) do nothing;
insert into moalab.rounds(app_id,round_no) select id,1 from moalab.apps
  where slug='ai-game' and work_scope='moakit' on conflict(app_id,round_no) do nothing;
update moalab.apps a set topic_id=t.id,is_career_webapp=true
  from career_webapp_import c join moalab.topics t on t.name=c.role_name
  where a.slug=c.slug and a.work_scope='moakit' and not a.archived and a.delivery_mode='webapp'
    and a.url ~* '^https?://';

-- Apply the same visibility to old direct links and clients with a public Supabase key.
create policy career_catalog_read on moalab.apps as restrictive for select to anon,authenticated
  using (is_career_webapp);
create function moalab.require_career_role() returns trigger language plpgsql set search_path='' as $$
begin
  if new.is_career_webapp and not exists(select 1 from moalab.topics where id=new.topic_id and is_career_role)
  then raise exception 'Select a career role' using errcode='23514'; end if;
  return new;
end; $$;
create trigger career_role_guard before insert or update of topic_id,is_career_webapp on moalab.apps
  for each row execute function moalab.require_career_role();

-- Folder and file identifiers are private installation data, supplied from Drive.
create table moalab.instructor_guide_source (
  singleton boolean primary key default true check(singleton),
  folder_id text not null unique check(folder_id ~ '^[A-Za-z0-9_-]+$'),
  name text not null
);
alter table moalab.instructor_guide_source enable row level security;
revoke all on moalab.instructor_guide_source from public,anon,authenticated;
grant select,insert,update,delete on moalab.instructor_guide_source to service_role;
alter table moalab.plan_files add column drive_folder_id text references moalab.instructor_guide_source(folder_id),
  add column drive_file_id text,
  add column drive_sha256 text check(drive_sha256 is null or drive_sha256 ~ '^[0-9a-f]{64}$'),
  add constraint drive_guide_original check (
    (drive_folder_id is null and drive_file_id is null) or
    (drive_folder_id is not null and drive_file_id is not null and kind='guide' and drive_file_id ~ '^[A-Za-z0-9_-]+$')
  );
create unique index instructor_guide_drive_file on moalab.plan_files(app_id,drive_file_id) where drive_file_id is not null;
-- Only the authenticated workspace API hands out original guide links. Other attachments keep their upload flow.
create policy instructor_guides_via_workspace on moalab.plan_files as restrictive for all to anon,authenticated
  using (kind is distinct from 'guide') with check (kind is distinct from 'guide');

create or replace function moalab.register_classified_program(
  p_id uuid, p_title text, p_url text, p_purpose text, p_member uuid, p_topic uuid, p_mode text
) returns uuid language plpgsql set search_path='' as $$
begin
  if p_mode is distinct from 'webapp' or nullif(trim(p_title),'') is null then raise exception 'Invalid career web app'; end if;
  insert into moalab.apps(id,slug,title_ko,url,purpose,creator_id,topic_id,delivery_mode,is_career_webapp)
    values(p_id,'program-'||p_id,p_title,p_url,p_purpose,p_member,p_topic,'webapp',true)
    on conflict(id) do nothing;
  if not found and not exists(select 1 from moalab.apps where id=p_id and creator_id=p_member and title_ko=p_title
    and is_career_webapp and not archived and url=p_url and topic_id=p_topic)
  then raise exception 'program conflict'; end if;
  insert into moalab.rounds(app_id,round_no) values(p_id,1) on conflict(app_id,round_no) do nothing;
  return p_id;
end; $$;

-- Resolve a newly entered occupation and save its program in the same transaction.
create function moalab.save_career_webapp(p_id uuid,p_create boolean,p_title text,p_url text,p_purpose text,
  p_member uuid,p_topic uuid,p_new_role text,p_part text) returns uuid language plpgsql set search_path='' as $$
declare role_id uuid := p_topic;
begin
  if role_id is null then
    if nullif(trim(p_new_role),'') is null or length(p_new_role)>80 or
       not exists(select 1 from moalab.topics where part=p_part and is_career_role)
    then raise exception 'Invalid career field' using errcode='23514'; end if;
    insert into moalab.topics(name,part,is_career_role)
      values(trim(p_new_role),p_part,true) on conflict(name) do nothing;
    select id into strict role_id from moalab.topics where name=trim(p_new_role) and part=p_part and is_career_role;
  end if;
  if p_create then
    return moalab.register_classified_program(p_id,p_title,p_url,p_purpose,p_member,role_id,'webapp');
  end if;
  update moalab.apps set title_ko=p_title,url=p_url,purpose=p_purpose,topic_id=role_id
    where id=p_id and work_scope='moakit' and is_career_webapp and not archived;
  if not found then raise no_data_found; end if;
  return p_id;
end; $$;
revoke all on function moalab.save_career_webapp(uuid,boolean,text,text,text,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function moalab.save_career_webapp(uuid,boolean,text,text,text,uuid,uuid,text,text) to service_role;

create or replace function moalab.record_program_training(
  p_id uuid, p_app uuid, p_guide uuid, p_date date, p_instructors uuid[]
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_title text;
  v_guide moalab.plan_files%rowtype;
  v_count int;
begin
  if p_id is null or p_date is null or p_date > (now() at time zone 'Asia/Seoul')::date
     or coalesce(cardinality(p_instructors),0) = 0 then raise exception 'invalid training'; end if;
  select title_ko into strict v_title from moalab.apps where id=p_app and work_scope='moakit' and is_career_webapp and not archived;
  if p_guide is not null then
    select * into strict v_guide from moalab.plan_files where id=p_guide and app_id=p_app and kind='guide' and drive_folder_id is not null;
  end if;
  insert into moalab.training_courses(id,title,app_id,held_on,guide_id,guide_version,guide_name)
  values(p_id,v_title,p_app,p_date,p_guide,v_guide.version,v_guide.file_name)
  on conflict(id) do nothing;
  if not found then
    if exists(select 1 from moalab.training_courses where id=p_id and app_id=p_app and held_on=p_date and guide_id is not distinct from p_guide)
       and (select array_agg(instructor_id order by instructor_id) from moalab.course_attendees where course_id=p_id)
         = (select array_agg(i order by i) from unnest(p_instructors) i)
    then return p_id; end if;
    raise exception 'training conflict';
  end if;
  insert into moalab.course_attendees(course_id,instructor_id,instructor_name)
  select p_id,id,name from moalab.workspace_instructors where active and id=any(p_instructors);
  get diagnostics v_count = row_count;
  if v_count<>cardinality(p_instructors) then raise exception 'invalid instructor'; end if;
  return p_id;
end; $$;

notify pgrst,'reload schema';
