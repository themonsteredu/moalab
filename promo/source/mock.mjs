/**
 * 녹화용 가짜 데이터 — Supabase REST 응답을 가로채 이 값을 돌려준다.
 * 이름·학교·전화번호는 전부 지어낸 것이다 (실제 개인정보 없음).
 * 구조는 scripts/measure-all.mjs 와 같다.
 */
export const ME = '00000000-0000-0000-0000-000000000001';
const M = (n) => `00000000-0000-0000-0000-00000000000${n}`;
const NOW = new Date();
const d = (day, off = 0) => {
  const x = new Date(NOW.getFullYear(), NOW.getMonth() + off, day);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
};
const TODAY = d(NOW.getDate());
const T = '2026-08-01T00:00:00Z';

export const MEMBERS = [
  { id: ME, name: '김모아', role: 'admin', active: true, sort_order: 0, created_at: T },
  { id: M(2), name: '이하늘', role: 'teacher', active: true, sort_order: 1, created_at: T },
  { id: M(3), name: '박서진', role: 'teacher', active: true, sort_order: 2, created_at: T },
  { id: M(4), name: '최다온', role: 'teacher', active: true, sort_order: 3, created_at: T },
  { id: M(5), name: '정유나', role: 'teacher', active: true, sort_order: 4, created_at: T },
];

const TOPIC_NAMES = ['AI 그림', 'AI 음악', '업사이클링', '드론', '코딩·로봇', '진로 탐색', '환경', '영상 제작'];
const TOPICS = TOPIC_NAMES.map((name, i) => ({ id: `tp${i}`, name, sort_order: i, created_at: T }));

const APP_TITLES = [
  ['AI 그림책 만들기', 0], ['내 얼굴 AI 초상화', 0], ['나만의 AI 작곡가', 1], ['동요 가사 바꾸기', 1],
  ['페트병 업사이클링 화분', 2], ['우유팩 로봇 만들기', 2], ['드론 비행 기초', 3], ['드론 촬영 미션', 3],
  ['엔트리 게임 코딩', 4], ['라인 트레이서 로봇', 4], ['미래 직업 AI 인터뷰', 5], ['나의 꿈 명함 만들기', 5],
  ['탄소발자국 계산기', 6], ['기후 포스터 AI', 6], ['1분 광고 영상', 7], ['스톱모션 애니메이션', 7],
  ['AI 캐릭터 디자인', 0], ['AI 동화 낭독', 1],
];
const STATUSES = ['fixing', 'pending', 'recheck', 'done', 'pending', 'fixing', 'done', 'pending', 'recheck'];
export const APPS = APP_TITLES.map(([title, tp], i) => ({
  id: `app${i}`, slug: `app-${i}`, title_ko: title, url: 'https://example.com',
  purpose: '학생이 AI 도구로 직접 결과물을 만들어 보는 체험 수업', target_grade: ['초등 3~4학년', '초등 5~6학년', '중학생'][i % 3],
  topic_id: `tp${tp}`, topic: null, creator_id: MEMBERS[(i % 4) + 1].id,
  due_date: i % 3 === 0 ? d(Math.min(28, NOW.getDate() + 3 + (i % 9))) : null,
  current_round: i === 0 ? 2 : 1, status: STATUSES[i % STATUSES.length], archived: false, plan_body: null,
  created_at: '2026-07-10T00:00:00Z',
}));

const ROUNDS = APPS.flatMap((a, i) => (i === 0
  ? [{ id: 'r0', app_id: a.id, round_no: 2, change_note: '저장 버튼 위치를 고쳤어요', opened_at: '2026-08-02T00:00:00Z', closed_at: null },
     { id: 'r0a', app_id: a.id, round_no: 1, change_note: null, opened_at: '2026-07-11T00:00:00Z', closed_at: '2026-08-01T00:00:00Z' }]
  : [{ id: `r${i}`, app_id: a.id, round_no: 1, change_note: null, opened_at: '2026-07-11T00:00:00Z', closed_at: null }]));

const FIND_BODIES = [
  '다음 버튼을 눌러도 화면이 넘어가지 않아요. 태블릿에서만 그래요.',
  '그림이 완성되기 전에 저장을 누르면 빈 이미지가 저장돼요.',
  '글씨가 너무 작아서 3학년 친구들이 읽기 어려워해요.',
  'AI 응답이 10초 넘게 안 와요. 로딩 표시가 있으면 좋겠어요.',
];
const FINDINGS = Array.from({ length: 12 }, (_, i) => ({
  id: `f${i}`, app_id: `app${i % 6}`, round_id: i % 6 === 0 ? 'r0' : `r${i % 6}`,
  member_id: MEMBERS[(i % 4) + 1].id, body: FIND_BODIES[i % 4],
  status: ['open', 'fixed', 'recheck', 'closed'][i % 4],
  created_at: `2026-08-${String(10 + i).padStart(2, '0')}T01:00:00Z`, updated_at: '2026-08-20T00:00:00Z',
}));
const REPLIES = [
  { id: 'fr1', finding_id: 'f6', member_id: M(3), state: 'fixed', body: '저장 전에 완성 여부를 확인하도록 고쳤어요.', created_at: '2026-08-21T02:00:00Z' },
  { id: 'fr2', finding_id: 'f0', member_id: M(2), state: 'recheck', body: '아이패드 사파리에서 한 번 더 봐주세요.', created_at: '2026-08-21T03:00:00Z' },
];
const IMG = 'https://demo.supabase.co/storage/v1/object/public/moalab-comment-files/';
const FINDING_FILES = [
  { id: 'ff0', finding_id: 'f0', file_url: IMG + 'cap1.png', file_name: 'cap1.png', sort_order: 0, created_at: T },
  { id: 'ff1', finding_id: 'f6', file_url: IMG + 'cap2.png', file_name: 'cap2.png', sort_order: 0, created_at: T },
];
const APP_SAMPLES = [1, 2, 3].map((n, i) => ({ id: `sp${i}`, app_id: 'app0', url: IMG + `art${n}.png`, caption: null, sort_order: i, created_at: T }));
const REVIEWERS = APPS.flatMap((a, i) => [
  { id: `rv${i}a`, app_id: a.id, member_id: M(2) },
  { id: `rv${i}b`, app_id: a.id, member_id: i % 2 ? M(4) : ME },
]);
const SIGNOFFS = [{ round_id: 'r3', member_id: M(2), signed_at: T }, { round_id: 'r3', member_id: M(4), signed_at: T },
  { round_id: 'r6', member_id: M(2), signed_at: T }, { round_id: 'r6', member_id: ME, signed_at: T }];

const TASKS = [
  ['한빛초 제안서 보내기', ME, TODAY, 'doing'],
  ['9월 출강 재료 주문', M(3), d(Math.min(28, NOW.getDate() + 2)), 'todo'],
  ['강사 계약서 준비', M(2), TODAY, 'todo'],
  ['드론 배터리 충전 확인', M(4), d(Math.min(28, NOW.getDate() + 4)), 'doing'],
  ['블로그 수업 후기 올리기', M(5), null, 'todo'],
  ['AI 그림책 교육안 정리', ME, d(Math.min(28, NOW.getDate() + 5)), 'todo'],
  ['학부모 만족도 설문 정리', null, null, 'todo'],
  ['8월 지출 정리', ME, d(Math.max(1, NOW.getDate() - 3)), 'done'],
].map(([title, a, due, st], i) => ({
  id: `t${i}`, title, detail: null, assignee_id: a, due_date: due, state: st, app_id: null,
  batch_id: null, batch_title: null, created_by: ME, sort_order: i, reminded_on: null,
  done_at: st === 'done' ? T : null, created_at: T, updated_at: T,
}));

const NOTICES = [
  { id: 'n1', title: '9월 정기 회의 안내', body: '다음 주 월요일 오전 10시, 새 학기 출강 일정을 함께 정해요.', pinned: true, member_id: ME, created_at: `${d(Math.max(1, NOW.getDate() - 1))}T00:00:00Z` },
  { id: 'n2', title: '드론 수업 안전 수칙 업데이트', body: '프로펠러 가드를 꼭 끼우고 시작해 주세요.', pinned: false, member_id: ME, created_at: '2026-08-20T00:00:00Z' },
];
const NOTICE_READS = [{ notice_id: 'n1', member_id: M(2), read_at: T }, { notice_id: 'n1', member_id: M(3), read_at: T }, { notice_id: 'n2', member_id: ME, read_at: T }];

const nd = (n) => d(Math.min(28, Math.max(1, NOW.getDate() + n)));
const SCHEDULES = [
  ['meeting', '팀 정기 회의', d(29), '10:00:00', null, null, null, null, '회의실'],
  ['class', '햇살초등학교 · AI 그림책 만들기', d(3), '09:00:00', 'app0', '햇살초등학교', 24, 3, '3층 과학실'],
  ['class', '푸른중학교 · 드론 비행 기초', d(10), '13:00:00', 'app6', '푸른중학교', 18, 2, null],
  ['class', '새싹초등학교 · 엔트리 게임 코딩', d(17), '10:00:00', 'app8', '새싹초등학교', 20, 2, null],
  ['class', '바다초등학교 · 나만의 AI 작곡가', d(24), '09:30:00', 'app2', '바다초등학교', 22, 3, null],
  ['etc', '교구 정리의 날', d(23), null, null, null, null, null, null],
  ['class', '하늘중학교 · 1분 광고 영상', d(15), '13:00:00', 'app14', '하늘중학교', 25, 4, null],
  ['class', '별빛초등학교 · 페트병 화분', d(8), '10:00:00', 'app4', '별빛초등학교', 20, 2, null],
  ['meeting', '새 학기 출강 회의', d(1), '10:00:00', null, null, null, null, '회의실'],
  ['class', '햇살초등학교 · AI 그림책 만들기', d(30), '09:00:00', 'app0', '햇살초등학교', 24, 3, null],
  ['class', '구름초등학교 · 우유팩 로봇 만들기', d(21), '10:00:00', 'app5', '구름초등학교', 20, 2, null],
].map(([kind, title, date, st, app, school, hc, per, place], i) => ({
  id: `s${i}`, kind, title, date, start_time: st, end_time: null, place, memo: null,
  app_id: app, school, headcount: hc, periods: per, created_at: T,
}));
const SCHEDULE_MEMBERS = [
  ['s0', ME], ['s0', M(2)], ['s0', M(3)], ['s1', M(2)], ['s1', M(3)], ['s2', M(4)], ['s3', M(5)],
  ['s4', M(2)], ['s5', ME], ['s6', M(3)], ['s7', M(5)], ['s8', ME], ['s9', ME], ['s10', M(4)],
].map(([schedule_id, member_id]) => ({ schedule_id, member_id }));

const DEPTS = [['영업마케팅부', M(2), 1, false], ['기획개발부', ME, 2, false], ['생산운영부', M(3), 3, false],
  ['인사관리부', M(4), 4, false], ['경영지원부', M(5), null, true]]
  .map(([name, head, flow, sup], i) => ({ id: `d${i}`, name, head_id: head, sort_order: i, flow_order: flow, is_support: sup, created_at: T }));
const GROUPS = [['기관 영업', 0], ['홍보', 0], ['프로그램 기획', 1], ['웹앱 제작', 1], ['출강 준비', 2], ['교구 관리', 2],
  ['강사 채용', 3], ['강사 교육', 3], ['회계', 4]].map(([name, dep], i) => ({ id: `g${i}`, dept_id: `d${dep}`, name, sort_order: i, created_at: T }));
const DUTY_LIST = [
  ['신규 기관 발굴', 0], ['제안서 작성·발송', 0], ['재출강·재계약', 0], ['SNS 수업 후기', 1], ['브로셔 만들기', 1],
  ['주제 발굴', 2], ['학년·차시 설계', 2], ['웹앱 제작', 3], ['검증 지적 대응', 3], ['준비물 체크', 4],
  ['현장 세팅', 4], ['재료·교구 재고', 5], ['강사 모집', 6], ['강사 교육안', 7], ['지출결의서 확인', 8],
];
const DUTIES = DUTY_LIST.map(([name, g], i) => ({ id: `u${i}`, group_id: `g${g}`, name, note: null, owner_id: null,
  link: null, sort_order: i, created_at: T }));

const DUTY_COLUMNS = [
  ['기관 이름', 'text', null], ['기관 갈래', 'select', ['초등학교', '중학교', '청소년문화의집', '지역아동센터', '도서관']],
  ['진행 상태', 'select', ['연락 전', '연락함', '제안서 보냄', '미팅', '계약', '보류']],
  ['지역', 'text', null], ['담당자', 'text', null], ['연락처', 'text', null], ['다음 연락일', 'date', null],
].map(([name, kind, options], i) => ({ id: `dc${i}`, duty_id: 'u0', name, kind, options, sort_order: i + 1, created_at: T }));
const ORGS = [
  ['햇살초등학교', '초등학교', '계약'], ['푸른중학교', '중학교', '미팅'], ['새싹초등학교', '초등학교', '제안서 보냄'],
  ['별빛청소년문화의집', '청소년문화의집', '연락함'], ['꿈나무지역아동센터', '지역아동센터', '연락 전'],
  ['하늘중학교', '중학교', '계약'], ['바다초등학교', '초등학교', '제안서 보냄'], ['모아시립도서관', '도서관', '연락함'],
  ['구름초등학교', '초등학교', '연락 전'], ['달빛지역아동센터', '지역아동센터', '미팅'],
];
const DUTY_ROWS = ORGS.map(([n, k, s], i) => ({
  id: `dr${i}`, duty_id: 'u0', sort_order: i, updated_by: ME, created_at: T, updated_at: '2026-08-20T00:00:00Z',
  cells: { dc0: n, dc1: k, dc2: s, dc3: ['동구', '서구', '남구', '북구'][i % 4], dc4: `${['김', '이', '박', '최'][i % 4]}선생님`,
    dc5: `010-0000-00${String(i).padStart(2, '0')}`, dc6: i % 3 === 0 ? nd(-1) : i % 3 === 1 ? TODAY : nd(7) },
}));

const COLLABS = [
  { id: 'cr1', from_dept_id: 'd0', to_dept_id: 'd1', project: '푸른중 2학년 4차시', body: '계약이 확정됐어요. 다음 주까지 교안이 필요합니다.', due_date: nd(6), priority: 'high', status: 'requested' },
  { id: 'cr2', from_dept_id: 'd1', to_dept_id: 'd2', project: '드론 교구 확인', body: '드론 배터리 수량 확인 부탁드려요.', due_date: nd(3), priority: 'normal', status: 'doing' },
].map((r) => ({ ...r, created_by: ME, accepted_by: null, done_at: null, created_at: T, updated_at: T }));

const COST_SHEETS = APPS.slice(0, 8).map((a, i) => ({ id: `cs${i}`, title: `${a.title_ko} 원가표`, app_id: a.id,
  headcount: 20, sale_price: 15000, created_at: T, updated_at: T }));
const COST_ITEMS = [
  ['material', '색연필 24색', 12000, 10, 0.1, false, null], ['material', '도화지 A4', 5000, 100, 3, false, null],
  ['api', '이미지 생성 크레딧', 30000, 1000, 20, false, null], ['instructor', '강사비', 200000, 1, 1, true, 1],
  ['transport', '교통비', 20000, 1, 1, true, 1], ['material', '태블릿 거치대', 90000, 10, 1, true, 30],
].map(([category, name, pack_price, pack_qty, qty_per_person, reusable, reuse_count], i) => ({
  id: `ci${i}`, sheet_id: 'cs0', category, name, vendor: '모아문구', buy_url: null, spec: null, pack_qty, pack_price,
  qty_per_person, reusable, reuse_count, memo: null, sort_order: i }));

const LESSON_PLANS = [{ app_id: 'app0', category: 'AI', goal: '학생이 AI로 그림을 만들어 나만의 그림책을 완성한다',
  intro: null, dev_title: '', work_title: '', closing: null, tools: '태블릿, 색연필', etc: null, logo_url: null,
  updated_by: ME, updated_at: T, created_at: T }];
const SETTINGS = [{ key: 'org', value: { name: '모아킷', ceo: '김모아', tel: '010-0000-0000', email: 'hello@example.com',
  address: '모아시 모아구', bizNo: '' }, updated_by: ME, updated_at: T }];

const MAP = {
  members: MEMBERS, members_public: MEMBERS, apps: APPS, topics: TOPICS, rounds: ROUNDS, findings: FINDINGS,
  finding_replies: REPLIES, finding_files: FINDING_FILES, app_samples: APP_SAMPLES, app_reviewers: REVIEWERS, round_signoffs: SIGNOFFS, tasks: TASKS, notices: NOTICES,
  notice_reads: NOTICE_READS, schedules: SCHEDULES, schedule_members: SCHEDULE_MEMBERS, cost_sheets: COST_SHEETS,
  cost_items: COST_ITEMS, departments: DEPTS, duty_groups: GROUPS, duties: DUTIES, duty_helpers: [],
  duty_columns: DUTY_COLUMNS, duty_rows: DUTY_ROWS, collab_requests: COLLABS, lesson_plans: LESSON_PLANS,
  settings: SETTINGS,
};

export function rowsFor(url) {
  const table = (url.match(/\/rest\/v1\/([a-z_]+)/) ?? [])[1] ?? '';
  let rows = MAP[table] ?? [];
  for (const [, key, val] of url.matchAll(/[?&]([a-z_]+)=eq\.([^&]+)/g)) {
    rows = rows.filter((r) => !(key in r) || String(r[key]) === decodeURIComponent(val));
  }
  for (const [, key, val] of url.matchAll(/[?&]([a-z_]+)=in\.\(([^&)]*)\)/g)) {
    const set = decodeURIComponent(val).split(',').map((s) => s.replace(/"/g, ''));
    rows = rows.filter((r) => !(key in r) || set.includes(String(r[key])));
  }
  return rows;
}

/** 브라우저 컨텍스트에 세션을 심고 REST 를 가로챈다 */
export async function mockContext(ctx, role = 'admin') {
  await ctx.addInitScript((s) => {
    window.localStorage.setItem('moalab.session.v1', JSON.stringify(s));
  }, { id: ME, name: '김모아', role, expiresAt: Date.now() + 30 * 864e5 });
  await ctx.route('**/rest/v1/**', (route) => {
    const req = route.request();
    if (req.method() !== 'GET' && req.method() !== 'HEAD') {
      return route.fulfill({ status: 201, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: '[]' });
    }
    const rows = rowsFor(req.url());
    const one = (req.headers()['accept'] ?? '').includes('vnd.pgrst.object');
    return route.fulfill({
      status: 200,
      headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' },
      body: JSON.stringify(one ? rows[0] ?? null : rows),
    });
  });
  await ctx.route('**/storage/v1/object/public/**', (route) => {
    const name = route.request().url().split('/').pop().split('?')[0];
    return route.fulfill({ path: new URL(`./img/${name}`, import.meta.url).pathname });
  });
  await ctx.route('**/realtime/**', (r) => r.abort());
  await ctx.route('**/cdn.jsdelivr.net/**', (r) => r.abort());
}
