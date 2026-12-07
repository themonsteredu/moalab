import { deptsOfMember, type Actor } from './chatServer';
import { getAdminClient } from './supabaseAdmin';
import type { RecordLink } from './internalWorkspace';

export async function workspaceRecords(
  db: NonNullable<ReturnType<typeof getAdminClient>>,
  actor: Actor,
): Promise<RecordLink[]> {
  const [records, depts] = await Promise.all([
    db
      .from('duties')
      .select('id,name,record_kind,duty_groups(dept_id)')
      .not('record_kind', 'is', null)
      .order('sort_order')
      .order('id'),
    actor.role === 'admin' ? Promise.resolve([]) : deptsOfMember(db, actor.memberId),
  ]);
  if (records.error) throw records.error;
  return (records.data || [])
    .filter((r) => {
      if (
        actor.role === 'admin' ||
        !['instructor-contracts', 'instructor-roster', 'instructor-applications'].includes(r.record_kind)
      )
        return true;
      const g = Array.isArray(r.duty_groups) ? r.duty_groups[0] : r.duty_groups;
      return !!g && depts.includes(g.dept_id);
    })
    .map(({ id, name, record_kind }) => ({ id, name, record_kind }));
}
