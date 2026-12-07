import { NextResponse } from 'next/server';
import { actorFromToken, tokenOf } from '@/lib/chatServer';
import { getAdminClient } from '@/lib/supabaseAdmin';
import { loadWorkspace } from '@/lib/internalWorkspaceServer';
import { deliveryLabels, safeWebUrl, stages, type Stage } from '@/lib/internalWorkspace';

export const dynamic = 'force-dynamic';
const uuid = (v: unknown): v is string =>
  typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(v);
const str = (v: unknown) => (typeof v === 'string' ? v.trim() : '');
const fail = (error: string, status = 400) =>
  NextResponse.json({ error }, { status, headers: { 'Cache-Control': 'private, no-store' } });
const ok = (data: unknown) =>
  NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } });
async function access(req: Request) {
  const db = getAdminClient();
  if (!db) return { error: fail('모아랩 연결 설정을 확인해주세요.', 503) } as const;
  const actor = await actorFromToken(db, tokenOf(req));
  return actor ? ({ db, actor } as const) : ({ error: fail('다시 로그인해주세요.', 401) } as const);
}
export async function GET(req: Request) {
  try {
    const auth = await access(req);
    if (auth.error) return auth.error;
    return ok(await loadWorkspace(auth.db, auth.actor));
  } catch {
    return fail('업무 기록을 불러오지 못했어요. 다시 시도해주세요.', 503);
  }
}
export async function POST(req: Request) {
  try {
    const auth = await access(req);
    if (auth.error) return auth.error;
    const { db, actor } = auth;
    const b = await req.json().catch(() => null);
    if (!b || !uuid(b.id)) return fail('입력한 내용을 확인해주세요.');
    if (
      ['training', 'instructor', 'instructor-edit', 'link-file'].includes(b.action) &&
      actor.role !== 'admin'
    )
      return fail('관리자만 기록할 수 있어요.', 403);
    const title = str(b.title),
      note = str(b.note),
      url = str(b.url);
    if (title.length > 180 || note.length > 5000 || url.length > 2048)
      return fail('입력한 내용이 너무 길어요.');
    if (b.action === 'program' || b.action === 'program-edit') {
      if (!title || (url && !safeWebUrl(url))) return fail('프로그램명과 웹 주소를 확인해주세요.');
      const mode = b.mode || 'webapp';
      if (!Object.hasOwn(deliveryLabels, mode) || (b.topicId != null && !uuid(b.topicId)))
        return fail('파트와 주제를 확인해주세요.');
      if (b.topicId) {
        const topic = await db.from('topics').select('id').eq('id', b.topicId).maybeSingle();
        if (topic.error) throw topic.error;
        if (!topic.data) return fail('선택한 주제를 찾을 수 없어요.');
      }
      if (b.action === 'program') {
        const { error } = await db.rpc('register_classified_program', {
          p_id: b.id,
          p_title: title,
          p_url: url || null,
          p_topic: b.topicId || null,
          p_mode: mode,
          p_purpose: note || null,
          p_member: actor.memberId,
        });
        if (error) throw error;
      } else {
        const { data, error } = await db
          .from('apps')
          .update({
            title_ko: title,
            url: url || null,
            purpose: note || null,
            ...(b.topicId !== undefined ? { topic_id: b.topicId } : {}),
            ...(b.mode ? { delivery_mode: mode } : {}),
          })
          .eq('id', b.id)
          .eq('work_scope', 'moakit')
          .eq('archived', false)
          .select('id')
          .maybeSingle();
        if (error) throw error;
        if (!data) return fail('프로그램을 찾을 수 없어요.', 404);
      }
    } else if (b.action === 'revision') {
      if (!uuid(b.appId) || !stages.includes(b.stage as Stage)) return fail('개발 단계를 골라주세요.');
      const { data, error: appError } = await db
        .from('apps')
        .select('id')
        .eq('id', b.appId)
        .eq('work_scope', 'moakit')
        .eq('archived', false)
        .maybeSingle();
      if (appError) throw appError;
      if (!data) return fail('프로그램을 찾을 수 없어요.', 404);
      const { error } = await db
        .from('program_revisions')
        .upsert(
          { id: b.id, app_id: b.appId, stage: b.stage, note, created_by: actor.memberId },
          { onConflict: 'id', ignoreDuplicates: true },
        );
      if (error) throw error;
    } else if (b.action === 'link-file') {
      if (b.appId !== null && !uuid(b.appId)) return fail('연결할 프로그램을 선택해주세요.');
      if (b.appId) {
        const app = await db
          .from('apps')
          .select('id')
          .eq('id', b.appId)
          .eq('work_scope', 'moakit')
          .eq('archived', false)
          .maybeSingle();
        if (app.error) throw app.error;
        if (!app.data) return fail('프로그램을 찾을 수 없어요.', 404);
      }
      const { data: allowed, error: sourceError } = await db
        .from('duties')
        .select('id')
        .in('record_kind', ['program-ideas', 'program-features', 'program-photos']);
      if (sourceError) throw sourceError;
      const { data: updated, error } = await db
        .from('duty_files')
        .update({ program_id: b.appId })
        .eq('id', b.id)
        .in(
          'duty_id',
          (allowed || []).map((d) => d.id),
        )
        .select('id')
        .maybeSingle();
      if (error) throw error;
      if (!updated) return fail('연결할 원본 파일을 찾을 수 없어요.', 404);
    } else if (b.action === 'training') {
      const people = Array.isArray(b.instructors) ? Array.from(new Set(b.instructors)) : [];
      if (
        !uuid(b.appId) ||
        (b.guideId && !uuid(b.guideId)) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(str(b.date)) ||
        !people.length ||
        !people.every(uuid)
      )
        return fail('프로그램·교육일·참여 강사를 확인해주세요.');
      const { error } = await db.rpc('record_program_training', {
        p_id: b.id,
        p_app: b.appId,
        p_guide: b.guideId || null,
        p_date: b.date,
        p_instructors: people,
      });
      if (error)
        return fail('교육 기록을 저장하지 못했어요. 교육일, 지도안과 참여 강사를 다시 확인해주세요.');
    } else if (b.action === 'instructor' || b.action === 'instructor-edit') {
      if (!title || note.length > 400) return fail('강사 이름과 출강 분야를 확인해주세요.');
      const { data: person, error: readError } = await db
        .from('workspace_instructors')
        .select('id,name,has_account')
        .eq('id', b.id)
        .maybeSingle();
      if (readError) throw readError;
      if (b.action === 'instructor-edit' && !person) return fail('강사를 찾을 수 없어요.', 404);
      if (b.action === 'instructor' && person && (person.has_account || person.name !== title))
        return fail('이미 등록된 강사예요.', 409);
      const { error } = await db.from('field_profiles').upsert(
        {
          id: b.id,
          member_id: person?.has_account ? b.id : null,
          name: person?.has_account ? person.name : title,
          fields: note,
          active: b.active !== false,
        },
        { onConflict: 'id' },
      );
      if (error) throw error;
    } else return fail('지원하지 않는 요청이에요.');
    return ok({ id: b.id });
  } catch {
    return fail('저장하지 못했어요. 연결을 확인하고 같은 화면에서 다시 저장해주세요.', 503);
  }
}
