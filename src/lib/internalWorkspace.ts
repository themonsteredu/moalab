export const stages = ['기획 중', '개발 중', '보완 중', '개발 완료'] as const;
export type Stage = (typeof stages)[number];
export type Area = 'program' | 'instructor' | 'agency';

export const programParts = [
  '수사·보안·데이터',
  '식품·뷰티·패션',
  '경제·마케팅',
  '항공·모빌리티',
  '환경·도시·건축',
  '문화유산·예술',
  '의료·상담',
  '진로 탐색·프로젝트',
] as const;
export interface Topic {
  id: string;
  name: string;
  part: string;
}
export interface Program {
  id: string;
  slug: string;
  title: string;
  purpose: string | null;
  url: string | null;
  cover: string | null;
  legacyChange: string | null;
  topicId: string | null;
}
export interface GuideFolder {
  name: string;
  url: string;
}
export interface Guide {
  drive_file_id: string;
  pdf_available: boolean;
  id: string;
  app_id: string;
  group_id: string;
  version: number;
  file_name: string;
  file_url: string;
  created_at: string;
}
export interface Revision {
  id: string;
  app_id: string;
  stage: Stage;
  note: string;
  created_at: string;
}
export interface Instructor {
  id: string;
  name: string;
  fields: string;
  active: boolean;
  has_account: boolean;
}
export interface Training {
  id: string;
  app_id: string | null;
  title: string;
  held_on: string | null;
  guide_version: number | null;
  guide_name: string | null;
  guide_id: string | null;
}
export interface Attendance {
  course_id: string;
  instructor_id: string;
  instructor_name: string;
}
export interface RecordLink {
  id: string;
  name: string;
  record_kind: string;
}
export interface Proposal {
  id: string;
  dutyId: string;
  title: string;
  status: string;
  open: boolean;
}
export interface LegacyFile {
  id: string;
  duty_id: string;
  program_id: string | null;
  file_name: string;
  file_url: string;
}
export interface Workspace {
  topics: Topic[];
  legacyFiles: LegacyFile[];
  programs: Program[];
  guides: Guide[];
  guideFolder: GuideFolder | null;
  revisions: Revision[];
  instructors: Instructor[];
  training: Training[];
  attendees: Attendance[];
  records: RecordLink[];
  proposals: Proposal[];
  archive: { id: string; title: string; state: string }[];
  admin: boolean;
  instructorCount: number;
  programCompletions: Record<string, number>;
}
export function guidesFor(data: Workspace, appId: string) {
  return data.guides.filter((g) => g.app_id === appId);
}
export function latestGuides(guides: Guide[]) {
  const groups = new Map<string, Guide>();
  for (const g of guides) {
    const key = g.group_id || g.id;
    if (!groups.has(key) || groups.get(key)!.version < g.version) groups.set(key, g);
  }
  return Array.from(groups.values()).sort((a, b) => b.created_at.localeCompare(a.created_at));
}
export const recordLabels: Record<string, string> = {
  'program-ideas': '프로그램 기획 기록',
  'program-features': '핵심 기능 정의',
  'program-photos': '프로그램 사례 자료',
  'instructor-roster': '기존 강사 명단',
  'instructor-applications': '강사 모집·면접',
  'instructor-contracts': '강사 계약서',
  'instructor-manual': '강사관리 매뉴얼',
  'agency-contacts': '기관 연락처',
  'agency-proposals': '기관 제안 기록',
};
export function recordPath(kind: string) {
  if (kind.startsWith('program-')) return '/apps';
  if (kind.startsWith('instructor-')) return '/instructors';
  return '/operations';
}
export function safeWebUrl(value: string | null | undefined) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : null;
  } catch {
    return null;
  }
}

export function careerWebUrl(value: string) {
  const web = safeWebUrl(value.trim());
  if (!web) return null;
  const url = new URL(web);
  if (url.username || url.password || !url.hostname.includes('.')) return null;
  if (['hub.moakit.ai', 'moalab.vercel.app', 'drive.google.com', 'docs.google.com'].includes(url.hostname)) return null;
  if (url.hostname === 'job.moakit.ai' && /^\/(?:class|info)?\/?$/.test(url.pathname)) return null;
  return web;
}

export async function readProgramDocuments(appId: string, token: string) {
  const response = await fetch('/api/program-files?program=' + encodeURIComponent(appId), {
    headers: { 'x-session-token': token }, cache: 'no-store',
  });
  const result = await response.json();
  if (!response.ok) throw Error(result.error || '자료를 불러오지 못했어요.');
  return result as { files: import('./types').PlanFile[]; folder: GuideFolder | null };
}
