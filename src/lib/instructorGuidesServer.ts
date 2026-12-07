import { getAdminClient } from './supabaseAdmin';
import type { GuideFolder } from './internalWorkspace';

export async function instructorGuideFolder(db: NonNullable<ReturnType<typeof getAdminClient>>): Promise<GuideFolder | null> {
  const { data, error } = await db.from('instructor_guide_source').select('name,folder_id').maybeSingle();
  if (error) throw error;
  return data ? { name: data.name, url: 'https://drive.google.com/drive/folders/' + data.folder_id } : null;
}

export function hasVerifiedGuidePdf(row: {
  storage_path: string | null; drive_sha256: string | null; source_sha256: string | null;
}) {
  return Boolean(row.storage_path && row.drive_sha256 && row.drive_sha256 === row.source_sha256);
}
