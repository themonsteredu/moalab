import { NextResponse } from 'next/server';
import { actorFromToken, tokenOf } from '@/lib/chatServer';
import { getAdminClient } from '@/lib/supabaseAdmin';
import { safeWebUrl } from '@/lib/internalWorkspace';

export const dynamic = 'force-dynamic';
const reply = (body: unknown, status = 200) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });

export async function GET(req: Request) {
  const db = getAdminClient();
  if (!db) return reply({ error: '자료 저장소에 연결하지 못했어요.' }, 503);
  try {
    if (!(await actorFromToken(db, tokenOf(req)))) return reply({ error: '다시 로그인해주세요.' }, 401);
    const params = new URL(req.url).searchParams;
    const file = params.get('file'),
      program = params.get('program');
    if (!/^[0-9a-f-]{36}$/i.test(file || program || ''))
      return reply({ error: '자료를 선택해주세요.' }, 400);
    let query = db
      .from('plan_files')
      .select('*,apps!inner(work_scope,archived)')
      .eq('apps.work_scope', 'moakit')
      .eq('apps.archived', false);
    query = file ? query.eq('id', file) : query.eq('app_id', program!);
    if (params.get('kind') === 'guide') query = query.eq('kind', 'guide');
    const { data, error } = await query.order('created_at');
    if (error) throw error;
    if (file && !data?.length) return reply({ error: '자료를 찾을 수 없어요.' }, 404);
    const paths = [
      ...new Set(
        (data || []).map((r) => r.storage_path as string | null).filter((v): v is string => !!v),
      ),
    ];
    const signed = new Map<string, string>();
    if (paths.length) {
      const result = await db.storage.from('moalab-instructor-guides').createSignedUrls(paths, 3600);
      if (result.error) throw result.error;
      for (const item of result.data || []) {
        if (!item.path || !item.signedUrl || item.error) throw Error('파일 열기 실패');
        signed.set(item.path, item.signedUrl);
      }
    }
    const files = (data || []).map(({ storage_path, apps, source_sha256, ...row }) => {
      const url = storage_path ? signed.get(storage_path) : safeWebUrl(row.file_url);
      if (!url) throw Error('파일 주소 누락');
      return { ...row, file_url: url };
    });
    return reply(file ? { url: files[0].file_url } : { files });
  } catch {
    return reply({ error: '파일을 열 수 없어요. 잠시 후 다시 시도해주세요.' }, 503);
  }
}
