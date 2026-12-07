'use client';

import { useState, type FormEvent } from 'react';
import { Sheet } from './ui';
import {
  careerWebUrl,
  programParts,
  guidesFor,
  stages,
  type Workspace,
} from '@/lib/internalWorkspace';
import { useSession } from '@/lib/session';

export type EditKind =
  'program' | 'program-edit' | 'revision' | 'training' | 'instructor' | 'instructor-edit';
export interface Edit {
  kind: EditKind;
  target?: string;
}
const headings: Record<EditKind, string> = {
  program: '프로그램 등록',
  'program-edit': '프로그램 정보 수정',
  revision: '개발 기록 추가',
  training: '강사교육 이력 기록',
  instructor: '출강 강사 등록',
  'instructor-edit': '강사 정보 수정',
};
function today() {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
}
export function WorkspaceEditor({
  edit,
  data,
  close,
  saved,
}: {
  edit: Edit;
  data: Workspace;
  close: () => void;
  saved: (id: string) => void;
}) {
  const { session } = useSession();
  const { kind, target } = edit;
  const program = data.programs.find((p) => p.id === target),
    person = data.instructors.find((p) => p.id === target);
  const [id] = useState(() => (kind.endsWith('-edit') ? target! : crypto.randomUUID()));
  const [title, setTitle] = useState(
    kind === 'program-edit'
      ? program?.title || ''
      : kind === 'instructor-edit'
        ? person?.name || ''
        : '',
  );
  const [note, setNote] = useState(
    kind === 'program-edit'
      ? program?.purpose || ''
      : kind === 'instructor-edit'
        ? person?.fields || ''
        : '',
  );
  const [url, setUrl] = useState(kind === 'program-edit' ? program?.url || '' : '');
  const [topicId, setTopicId] = useState(program?.topicId || '');
  const [part, setPart] = useState(data.topics.find((t) => t.id === topicId)?.part || '');
  const [newRole, setNewRole] = useState('');
  const [stage, setStage] = useState(
    data.revisions.find((r) => r.app_id === target)?.stage || '개발 중',
  );
  const [appId, setAppId] = useState(program?.id || '');
  const [guide, setGuide] = useState(''),
    [date, setDate] = useState(today);
  const [people, setPeople] = useState<string[]>([]),
    [active, setActive] = useState(person?.active ?? true);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const isProgram = kind === 'program' || kind === 'program-edit',
    isPerson = kind === 'instructor' || kind === 'instructor-edit';
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (isProgram && !careerWebUrl(url)) {
      setError('프로그램을 실행할 수 있는 웹앱 주소를 입력해주세요.');
      return;
    }
    if (kind === 'training' && !people.length) {
      setError('참여 강사를 한 명 이상 골라주세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const res = await fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-token': session?.token || '' },
        body: JSON.stringify({
          action: kind,
          id,
          title,
          note,
          url,
          topicId: topicId === 'new' ? null : topicId || null,
          newRole: topicId === 'new' ? newRole : '',
          part,
          stage,
          appId,
          guideId: guide,
          date,
          instructors: people,
          active,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw Error(body.error || '저장하지 못했어요.');
      saved(body.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : '다시 저장해주세요.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <Sheet
      open
      onClose={() => {
        if (!busy) close();
      }}
      title={headings[kind]}
    >
      <form onSubmit={save} className="mw-form">
        {(isProgram || isPerson) && (
          <label>
            {isProgram ? '프로그램명' : '강사 이름'}
            <input
              autoFocus
              required
              maxLength={180}
              value={title}
              readOnly={kind === 'instructor-edit' && person?.has_account}
              onChange={(e) => setTitle(e.target.value)}
            />
          </label>
        )}
        {kind === 'revision' && (
          <>
            <strong>{program?.title}</strong>
            <label>
              개발 상태
              <select value={stage} onChange={(e) => setStage(e.target.value as typeof stage)}>
                {stages.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
            </label>
          </>
        )}
        {(isProgram || isPerson || kind === 'revision') && (
          <label>
            {isProgram ? '프로그램 소개' : isPerson ? '출강 분야' : '변경 내용·보완점'}
            <textarea
              rows={3}
              maxLength={isPerson ? 400 : 5000}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </label>
        )}
        {isProgram && (
          <>
            <label>
              파트
              <select
                required
                value={part}
                onChange={(e) => {
                  setPart(e.target.value);
                  setTopicId('');
                }}
              >
                <option value="">파트 선택</option>
                {programParts.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            <label>
              직업군
              <select
                required
                disabled={!part}
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
              >
                <option value="">직업군 선택</option>
                {data.topics
                  .filter((t) => t.part === part)
                  .map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                <option value="new">새 직업군 입력…</option>
              </select>
            </label>
            {topicId === 'new' && <label>
              새 직업군 이름
              <input required maxLength={80} value={newRole} onChange={(e) => setNewRole(e.target.value)} />
            </label>}
            <label>
              실제 진로 체험 웹앱 주소
              <input
                required
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://"
              />
            </label>
          </>
        )}
        {kind === 'instructor-edit' && (
          <label className="mw-check">
            <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
            출강 강사로 활동 중
          </label>
        )}
        {kind === 'training' && (
          <>
            <label>
              프로그램
              <select
                required
                value={appId}
                onChange={(e) => {
                  setAppId(e.target.value);
                  setGuide('');
                }}
              >
                <option value="">프로그램 선택</option>
                {data.programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <label>
              교육일
              <input
                type="date"
                required
                value={date}
                max={today()}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <label>
              사용한 지도안
              <select value={guide} onChange={(e) => setGuide(e.target.value)}>
                <option value="">지도안 없이 기록</option>
                {guidesFor(data, appId).map((g) => (
                  <option value={g.id} key={g.id}>
                    {g.file_name} · v{g.version}
                  </option>
                ))}
              </select>
            </label>
            <fieldset>
              <legend>참여 강사</legend>
              {data.instructors.filter((p) => p.active).length === 0 && (
                <p>강사관리에서 출강 강사를 먼저 등록해주세요.</p>
              )}
              {data.instructors
                .filter((p) => p.active)
                .map((p) => (
                  <label className="mw-check" key={p.id}>
                    <input
                      type="checkbox"
                      checked={people.includes(p.id)}
                      onChange={(e) =>
                        setPeople(
                          e.target.checked ? [...people, p.id] : people.filter((v) => v !== p.id),
                        )
                      }
                    />
                    {p.name}
                  </label>
                ))}
            </fieldset>
          </>
        )}
        {error && (
          <p role="alert" className="mw-error">
            {error}
          </p>
        )}
        <button disabled={busy} className="mw-primary" type="submit">
          {busy ? '저장 중…' : '저장'}
        </button>
      </form>
    </Sheet>
  );
}
