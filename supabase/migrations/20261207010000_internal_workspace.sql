-- Add purpose-specific links to the existing records. Original IDs, files and ACLs stay in place.
alter table moalab.apps add column if not exists work_scope text not null default 'moakit'
  check (work_scope in ('moakit','academy'));
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='moalab' and tablename='apps' and policyname='internal_program_scope') then
    create policy internal_program_scope on moalab.apps as restrictive for select to anon,authenticated using (work_scope='moakit');
  end if;
end $$;
alter table moalab.duty_files add column if not exists program_id uuid references moalab.apps(id) on delete set null;
create index if not exists duty_files_program_idx on moalab.duty_files(program_id) where program_id is not null;
alter table moalab.duties add column if not exists record_kind text;
update moalab.duties d set record_kind = mapping.kind
from (values
  ('신규 주제 발굴 및 기획안 작성', 'program-ideas'),
  ('핵심 기능 정의', 'program-features'),
  ('수업 사진 정리', 'program-photos'),
  ('강사 리스트관리', 'instructor-roster'),
  ('강사 모집·면접', 'instructor-applications'),
  ('강사 계약서', 'instructor-contracts'),
  ('강사관리메뉴얼 작성', 'instructor-manual'),
  ('신규 기관 발굴', 'agency-contacts'),
  ('제안서 작성·발송', 'agency-proposals')
) as mapping(label, kind) where d.name=mapping.label and d.record_kind is null;

create table if not exists moalab.program_revisions (
  id uuid primary key,
  app_id uuid not null references moalab.apps(id) on delete cascade,
  stage text not null check (stage in ('기획 중','개발 중','보완 중','개발 완료')),
  note text not null default '',
  created_by uuid references moalab.members(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists program_revisions_app_time on moalab.program_revisions(app_id,created_at desc);
alter table moalab.training_courses add column if not exists app_id uuid references moalab.apps(id) on delete restrict;
alter table moalab.training_courses add column if not exists held_on date;
alter table moalab.training_courses add column if not exists guide_id uuid references moalab.plan_files(id) on delete set null;
alter table moalab.training_courses add column if not exists guide_version int;
alter table moalab.training_courses add column if not exists guide_name text;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='moalab' and tablename='training_courses' and policyname='legacy_courses_only') then
    create policy legacy_courses_only on moalab.training_courses as restrictive for all to anon,authenticated using (app_id is null) with check (app_id is null);
  end if;
end $$;
create index if not exists training_courses_app_date on moalab.training_courses(app_id,held_on desc);

-- Staff accounts and external instructors share a directory without issuing logins to guests.
create table if not exists moalab.field_profiles (
  id uuid primary key,
  member_id uuid unique references moalab.members(id) on delete cascade,
  name text not null check (btrim(name)<>''),
  fields text not null default '',
  active boolean not null default true
);
alter table moalab.field_profiles enable row level security;
revoke all on moalab.field_profiles from public,anon,authenticated;
grant select,insert,update,delete on moalab.field_profiles to service_role;
create or replace view moalab.workspace_instructors with (security_invoker=true) as
  select m.id,m.name,coalesce(p.fields,'') as fields,m.active and coalesce(p.active,true) as active,true as has_account
    from moalab.members m left join moalab.field_profiles p on p.member_id=m.id where m.role='teacher'
  union all
  select p.id,p.name,p.fields,p.active,false from moalab.field_profiles p where p.member_id is null;
revoke all on moalab.workspace_instructors from public,anon,authenticated;
grant select on moalab.workspace_instructors to service_role;

create table if not exists moalab.course_attendees (
  course_id uuid not null references moalab.training_courses(id) on delete cascade,
  instructor_id uuid not null,
  instructor_name text not null,
  primary key (course_id,instructor_id)
);
create index if not exists course_attendees_instructor on moalab.course_attendees(instructor_id);
alter table moalab.program_revisions enable row level security;
alter table moalab.course_attendees enable row level security;
revoke all on moalab.program_revisions,moalab.course_attendees from public, anon, authenticated;
grant select,insert,update,delete on moalab.program_revisions,moalab.course_attendees to service_role;

-- One immutable attendance list per training session. Capture the guide used on that day.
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
  select title_ko into strict v_title from moalab.apps where id=p_app and work_scope='moakit' and not archived;
  if p_guide is not null then
    select * into strict v_guide from moalab.plan_files where id=p_guide and app_id=p_app and kind='guide';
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
revoke all on function moalab.record_program_training(uuid,uuid,uuid,date,uuid[]) from public,anon,authenticated;
grant execute on function moalab.record_program_training(uuid,uuid,uuid,date,uuid[]) to service_role;
notify pgrst,'reload schema';

create or replace function moalab.register_workspace_program(
  p_id uuid, p_title text, p_url text, p_purpose text, p_member uuid
) returns uuid language plpgsql set search_path='' as $$
begin
  insert into moalab.apps(id,slug,title_ko,url,purpose,creator_id)
    values(p_id,'program-'||p_id,p_title,p_url,p_purpose,p_member)
    on conflict(id) do nothing;
  if not found and not exists(select 1 from moalab.apps where id=p_id and creator_id=p_member and title_ko=p_title and work_scope='moakit') then
    raise exception 'program conflict';
  end if;
  insert into moalab.rounds(app_id,round_no) values(p_id,1) on conflict(app_id,round_no) do nothing;
  return p_id;
end; $$;
revoke all on function moalab.register_workspace_program(uuid,text,text,text,uuid) from public,anon,authenticated;
grant execute on function moalab.register_workspace_program(uuid,text,text,text,uuid) to service_role;

-- A confirmed MOAKIT program from its own project, without example guide or attendance records.
with new_program as (
  insert into moalab.apps(slug,title_ko,purpose,target_grade)
  select 'keycap-keyring','딸깍 키캡 키링','자기소개 페이지를 꾸미고 키캡 키링의 NFC 태그로 연결하는 프로그램','중학생'
  where not exists (select 1 from moalab.apps where slug='keycap-keyring' or replace(title_ko,' ','') like '%키캡키링%')
  on conflict(slug) do nothing returning id
)
insert into moalab.rounds(app_id,round_no) select id,1 from new_program on conflict(app_id,round_no) do nothing;
