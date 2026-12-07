import { NextResponse } from 'next/server';
import { actorFromToken, tokenOf } from '@/lib/chatServer';
import { getAdminClient } from '@/lib/supabaseAdmin';
import { workspaceRecords } from '@/lib/workspaceRecords';
export const dynamic = 'force-dynamic';
export async function GET(req: Request, { params }: { params: { dutyId: string } }) {
  const db = getAdminClient();
  if (!db) return NextResponse.json({}, { status: 503 });
  try {
    const actor = await actorFromToken(db, tokenOf(req));
    if (!actor) return NextResponse.json({}, { status: 401 });
    const list = await workspaceRecords(db, actor),
      item = list.find((r) => r.id === params.dutyId);
    return item
      ? NextResponse.json(item, { headers: { 'Cache-Control': 'private, no-store' } })
      : NextResponse.json({}, { status: 404 });
  } catch {
    return NextResponse.json({}, { status: 503 });
  }
}
