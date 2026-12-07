import { getAdminClient } from './supabaseAdmin';
import { hasVerifiedGuidePdf, instructorGuideFolder } from './instructorGuidesServer';
import type { Actor } from './chatServer';
import type {
  Attendance,
  Guide,
  Instructor,
  LegacyFile,
  Proposal,
  Revision,
  Training,
  Topic,
  Workspace,
} from './internalWorkspace';
import { CLOSED_STATES } from './sales';
import { workspaceRecords } from './workspaceRecords';

type Db = NonNullable<ReturnType<typeof getAdminClient>>;
type Result = { data: unknown[] | null; error: { message: string } | null };
async function all<T>(query: (lo: number, hi: number) => PromiseLike<Result>): Promise<T[]> {
  const values: T[] = [];
  const size = 500;
  for (let lo = 0; ; lo += size) {
    const { data, error } = await query(lo, lo + size - 1);
    if (error) throw new Error(error.message);
    values.push(...((data ?? []) as T[]));
    if (!data || data.length < size) return values;
  }
}
type App = {
  topic_id: string | null;
  id: string;
  slug: string;
  title_ko: string;
  url: string | null;
  purpose: string | null;
};
type GuideRow = Omit<Guide, 'pdf_available'> & Parameters<typeof hasVerifiedGuidePdf>[0];
type Column = { id: string; duty_id: string; name: string; kind: string };
type Row = { id: string; duty_id: string; cells: Record<string, string | number | boolean | null> };
export async function loadWorkspace(db: Db, actor: Actor): Promise<Workspace> {
  const admin = actor.role === 'admin';
  const [
    apps,
    topics,
    guides,
    revisions,
    instructors,
    training,
    attendees,
    records,
    samples,
    rounds,
    legacyRecords,
    guideFolder,
  ] = await Promise.all([
    all<App>((l, h) =>
      db
        .from('apps')
        .select('id,slug,title_ko,url,purpose,topic_id')
        .eq('work_scope', 'moakit')
        .eq('is_career_webapp', true)
        .eq('archived', false)
        .order('created_at', { ascending: false })
        .order('id')
        .range(l, h),
    ),
    all<Topic>((l, h) =>
      db.from('topics').select('id,name,part').eq('is_career_role', true).order('sort_order').order('name').range(l, h),
    ),
    all<GuideRow>((l, h) =>
      db
        .from('plan_files')
        .select('id,app_id,group_id,version,file_name,file_url,drive_file_id,created_at,drive_sha256,source_sha256,storage_path')
        .eq('kind', 'guide')
        .not('drive_folder_id', 'is', null)
        .order('created_at', { ascending: false })
        .order('id')
        .range(l, h),
    ),
    all<Revision>((l, h) =>
      db
        .from('program_revisions')
        .select('id,app_id,stage,note,created_at')
        .order('created_at', { ascending: false })
        .order('id')
        .range(l, h),
    ),
    all<Instructor>((l, h) =>
      db
        .from('workspace_instructors')
        .select('id,name,fields,active,has_account')
        .order('name')
        .order('id')
        .range(l, h),
    ),
    all<Training>((l, h) =>
      db
        .from('training_courses')
        .select('id,app_id,title,held_on,guide_id,guide_name,guide_version')
        .order('held_on', { ascending: false, nullsFirst: false })
        .order('id')
        .range(l, h),
    ),
    all<Attendance>((l, h) =>
      db
        .from('course_attendees')
        .select('course_id,instructor_id,instructor_name')
        .order('course_id')
        .order('instructor_id')
        .range(l, h),
    ),
    workspaceRecords(db, actor),
    all<{ app_id: string; url: string }>((l, h) =>
      db.from('app_samples').select('app_id,url').order('sort_order').order('id').range(l, h),
    ),
    all<{ app_id: string; change_note: string }>((l, h) =>
      db
        .from('rounds')
        .select('app_id,change_note')
        .gt('round_no', 1)
        .not('change_note', 'is', null)
        .order('round_no', { ascending: false })
        .order('id')
        .range(l, h),
    ),
    all<{ member_id: string; course_id: string }>((l, h) =>
      db
        .from('training_records')
        .select('member_id,course_id')
        .eq('state', 'done')
        .order('id')
        .range(l, h),
    ),
    instructorGuideFolder(db),
  ]);
  const ids = new Set(apps.map((a) => a.id));
  const classes = training.filter((t) => !t.app_id || ids.has(t.app_id));
  const courseApp = new Map(classes.map((c) => [c.id, c.app_id]));
  const history = attendees.filter((a) => courseApp.has(a.course_id));
  const completed = new Set(history.map((a) => a.course_id + '/' + a.instructor_id));
  for (const row of legacyRecords) {
    if (!courseApp.has(row.course_id) || completed.has(row.course_id + '/' + row.member_id)) continue;
    const person = instructors.find((i) => i.id === row.member_id);
    if (person)
      history.push({
        course_id: row.course_id,
        instructor_id: person.id,
        instructor_name: person.name,
      });
  }
  const byApp = new Map<string, Set<string>>();
  for (const a of history) {
    const app = courseApp.get(a.course_id);
    if (app) {
      if (!byApp.has(app)) byApp.set(app, new Set());
      byApp.get(app)!.add(a.instructor_id);
    }
  }
  const proposalIds = records.filter((r) => r.record_kind === 'agency-proposals').map((r) => r.id);
  const sourceIds = records.filter((r) => r.record_kind.startsWith('program-')).map((r) => r.id);
  const [cols, rows, archive, legacyFiles] = await Promise.all([
    proposalIds.length
      ? all<Column>((l, h) =>
          db
            .from('duty_columns')
            .select('id,duty_id,name,kind')
            .in('duty_id', proposalIds)
            .order('sort_order')
            .order('id')
            .range(l, h),
        )
      : [],
    proposalIds.length
      ? all<Row>((l, h) =>
          db
            .from('duty_rows')
            .select('id,duty_id,cells')
            .in('duty_id', proposalIds)
            .order('updated_at', { ascending: false })
            .order('id')
            .range(l, h),
        )
      : [],
    admin
      ? all<{ id: string; title: string; state: string }>((l, h) =>
          db
            .from('tasks')
            .select('id,title,state')
            .order('created_at', { ascending: false })
            .order('id')
            .range(l, h),
        )
      : [],
    sourceIds.length
      ? all<LegacyFile>((l, h) =>
          db
            .from('duty_files')
            .select('id,duty_id,program_id,file_name,file_url')
            .in('duty_id', sourceIds)
            .order('created_at')
            .order('id')
            .range(l, h),
        )
      : [],
  ]);
  const proposals: Proposal[] = rows.map((r) => {
    const schema = cols.filter((c) => c.duty_id === r.duty_id);
    const title = schema.find((c) => c.name === '제안 프로그램');
    const name = schema.find((c) => c.kind === 'text');
    const status = schema.find((c) => c.kind === 'select');
    const state = String((status && r.cells[status.id]) || '미입력');
    const label = [name && r.cells[name.id], title && r.cells[title.id]].filter(Boolean).join(' · ');
    return {
      id: r.id,
      dutyId: r.duty_id,
      title: label || '이름 미입력',
      status: state,
      open: ![...CLOSED_STATES, '성사', '거절', '실주'].includes(state),
    };
  });
  const visibleHistory = admin ? history : history.filter((a) => a.instructor_id === actor.memberId);
  return {
    admin,
    topics,
    programs: apps.map((a) => ({
      id: a.id,
      slug: a.slug,
      title: a.title_ko,
      purpose: a.purpose,
      url: a.url,
      topicId: a.topic_id,
      cover: samples.find((s) => s.app_id === a.id)?.url ?? null,
      legacyChange: rounds.find((r) => r.app_id === a.id)?.change_note ?? null,
    })),
    guideFolder,
    guides: guides.filter((g) => ids.has(g.app_id)).map((g) => {
      const { storage_path, source_sha256, drive_sha256, ...guide } = g;
      return { ...guide, pdf_available: hasVerifiedGuidePdf({ storage_path, source_sha256, drive_sha256 }) };
    }),
    revisions: revisions.filter((r) => ids.has(r.app_id)),
    instructorCount: instructors.filter((i) => i.active).length,
    instructors: admin ? instructors : instructors.filter((i) => i.id === actor.memberId),
    training: admin ? classes : classes.filter((c) => visibleHistory.some((a) => a.course_id === c.id)),
    attendees: visibleHistory,
    programCompletions: Object.fromEntries(Array.from(byApp, ([k, v]) => [k, v.size])),
    records,
    proposals,
    archive,
    legacyFiles: legacyFiles.filter((f) => !f.program_id || ids.has(f.program_id)),
  };
}
