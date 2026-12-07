'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { ProgramTree } from './ProgramTree';
import { Icon } from './Icon';
import {
  guidesFor,
  deliveryLabels,
  latestGuides,
  recordLabels,
  safeWebUrl,
  type Area,
  type Instructor,
  type Program,
  type Workspace,
} from '@/lib/internalWorkspace';
import type { Edit } from './WorkspaceEditor';
import { useSession } from '@/lib/session';
type Open = (edit: Edit) => void;
export function RecordLinks({ data, area }: { data: Workspace; area: Area }) {
  const links = data.records.filter((r) => r.record_kind.startsWith(area + '-'));
  return (
    <div className="mw-links">
      {links.map((r) => (
        <Link href={'/records/' + r.id} key={r.id}>
          <Icon name="doc" size={18} />
          <span>{recordLabels[r.record_kind] || r.name}</span>
          <b aria-hidden>›</b>
        </Link>
      ))}
    </div>
  );
}
export function ProgramList({
  data,
  program,
  select,
  full = false,
}: {
  data: Workspace;
  program?: Program;
  select: (id: string) => void;
  full?: boolean;
}) {
  if (full) return <ProgramTree data={data} program={program} select={select} />;
  let rows = data.programs.slice(0, 5);
  if (program && !rows.some((p) => p.id === program.id)) rows = [program, ...rows.slice(0, 4)];
  return (
    <section className="mw-panel">
      <div className="mw-panel-head">
        <h2>{full ? '프로그램 목록' : '프로그램 개발 현황'}</h2>
        {!full && (
          <Link className="mw-text" href="/apps">
            전체 보기 ›
          </Link>
        )}
      </div>
      <div className="mw-program-table">
        <div className="mw-program-cols mw-table-head" aria-hidden>
          <span>프로그램명</span>
          <span>개발 상태</span>
          <span>지도안</span>
        </div>
        {rows.map((p) => {
          const s = data.revisions.find((r) => r.app_id === p.id)?.stage,
            g = latestGuides(guidesFor(data, p.id))[0];
          return (
            <button
              key={p.id}
              type="button"
              className="mw-program-cols mw-program-row"
              aria-pressed={p.id === program?.id}
              onClick={() => select(p.id)}
            >
              <strong>{p.title}</strong>
              <span>
                <span className={'mw-chip ' + (s === '개발 완료' ? 'mw-green' : s ? 'mw-amber' : '')}>
                  {s || '미입력'}
                </span>
              </span>
              <span className="mw-version">{g ? 'v' + g.version : '미등록'}</span>
            </button>
          );
        })}
      </div>
      {!rows.length && <p className="mw-empty">등록된 프로그램이 없어요.</p>}
    </section>
  );
}
export function ProgramDetail({
  data,
  program: p,
  open,
  full = false,
}: {
  data: Workspace;
  program?: Program;
  open: Open;
  full?: boolean;
}) {
  const [copyState, setCopyState] = useState({ id: '', message: '' });
  if (!p)
    return (
      <section className="mw-panel">
        <h2>프로그램 상세</h2>
        <p className="mw-empty">프로그램을 등록하면 개발 기록과 교육 자료를 이곳에서 볼 수 있어요.</p>
      </section>
    );
  const history = data.revisions.filter((r) => r.app_id === p.id),
    rev = history[0];
  const files = latestGuides(guidesFor(data, p.id));
  const topic = data.topics.find((t) => t.id === p.topicId);
  const url = safeWebUrl(p.url);
  const cover =
    safeWebUrl(p.cover) || (p.slug === 'keycap-keyring' ? '/programs/keycap-keyring.webp' : null);
  const count = data.programCompletions[p.id] || 0,
    manageGuide = '/training?program=' + p.id + '&tab=guides';
  return (
    <section className="mw-panel mw-selected" aria-label="선택한 프로그램">
      <div className="mw-panel-head">
        <h2>{p.title}</h2>
        <Link className="mw-text" href={'/apps/' + p.id}>
          자료 전체 ›
        </Link>
      </div>
      {topic && (
        <p className="mw-path">
          {topic.part} <span aria-hidden>›</span> {topic.name}
        </p>
      )}
      {cover ? (
        <figure className="mw-cover">
          <Image
            width={1152}
            height={576}
            unoptimized={Boolean(p.cover)}
            src={cover}
            alt={p.title + (p.cover ? ' 프로그램 이미지' : ' 교구 예시 이미지')}
          />
        </figure>
      ) : (
        <div className="mw-description">
          <Icon name="board" size={27} />
          <p>{p.purpose || '프로그램 소개 미등록'}</p>
        </div>
      )}
      <div className="mw-address">
        <strong>
          {p.deliveryMode === 'webapp' ? '실제 웹앱 주소' : deliveryLabels[p.deliveryMode]}
        </strong>
        {url ? (
          <>
            <a href={url} target="_blank" rel="noreferrer">
              {url} <span aria-hidden>↗</span>
            </a>
            <button
              className="mw-text"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(url);
                  setCopyState({ id: p.id, message: '주소를 복사했어요.' });
                } catch {
                  setCopyState({ id: p.id, message: '위 주소를 선택해 복사해주세요.' });
                }
              }}
            >
              주소 복사
            </button>
          </>
        ) : (
          <span>
            {p.deliveryMode === 'kit'
              ? '실물 교구로 진행해요.'
              : p.deliveryMode === 'tools'
                ? '지도안에서 사용 도구를 확인할 수 있어요.'
                : '웹앱 주소 미등록'}
          </span>
        )}
        <button className="mw-text" onClick={() => open({ kind: 'program-edit', target: p.id })}>
          {url ? '주소 수정' : '주소 입력'}
        </button>
        {copyState.id === p.id && <small role="status">{copyState.message}</small>}
      </div>
      <dl className="mw-details">
        <div>
          <dt>최근 변경</dt>
          <dd>{rev?.note || rev?.stage || p.legacyChange || '기록 없음'}</dd>
          <dd>
            <button onClick={() => open({ kind: 'revision', target: p.id })}>기록 추가 ›</button>
          </dd>
        </div>
        <div>
          <dt>강사교육 지도안</dt>
          <dd>{files.length ? files.length + '개' : '미등록'}</dd>
          <dd>
            <Link href={manageGuide}>지도안 관리 ›</Link>
          </dd>
        </div>
        <div>
          <dt>교육 이수 강사</dt>
          <dd>{count}명</dd>
          <dd>
            <Link href={'/training?program=' + p.id + '&tab=history'}>
              {data.admin ? '이력 보기' : '내 이력'} ›
            </Link>
          </dd>
        </div>
      </dl>
      {files.length > 0 && (
        <div className="mw-guide-links" aria-label="강사 지도안 원본">
          {files.slice(0, 3).map((f) => (
            <a key={f.id} href={safeWebUrl(f.file_url) || undefined} target="_blank" rel="noreferrer">
              <Icon name="doc" size={17} />
              <span>{f.file_name}</span>
              <span aria-hidden>↗</span>
            </a>
          ))}
          {files.length > 3 && (
            <Link className="mw-text" href={manageGuide}>
              지도안 {files.length}개 모두 보기 ›
            </Link>
          )}
        </div>
      )}
      {full && data.legacyFiles.some((f) => f.program_id === p.id) && (
        <>
          <h3>연결한 기존 자료</h3>
          <div className="mw-links">
            {data.legacyFiles
              .filter((f) => f.program_id === p.id)
              .map((f) => (
                <a
                  key={f.id}
                  href={safeWebUrl(f.file_url) || undefined}
                  target="_blank"
                  rel="noreferrer"
                >
                  {f.file_name}
                  <b>↗</b>
                </a>
              ))}
          </div>
        </>
      )}
      {full && (
        <>
          <div className="mw-actions">
            <button className="mw-quiet" onClick={() => open({ kind: 'program-edit', target: p.id })}>
              프로그램 정보 수정
            </button>
          </div>
          <h3>개발 기록</h3>
          {history.length ? (
            history.map((r) => (
              <div key={r.id} className="mw-entry">
                <strong>{r.stage}</strong>
                <p>{r.note}</p>
                <small>{r.created_at.slice(0, 10)}</small>
              </div>
            ))
          ) : (
            <p className="mw-empty">아직 개발 기록이 없어요.</p>
          )}
        </>
      )}
    </section>
  );
}
export function Proposals({ data, full = false }: { data: Workspace; full?: boolean }) {
  const rows = full ? data.proposals : data.proposals.slice(0, 3);
  return (
    <section className="mw-panel">
      <div className="mw-panel-head">
        <h2>기관 제안 현황</h2>
        {!full && (
          <Link className="mw-text" href="/operations">
            전체 보기 ›
          </Link>
        )}
      </div>
      {rows.length ? (
        rows.map((r) => (
          <Link key={r.id} href={'/records/' + r.dutyId + '?row=' + r.id} className="mw-line">
            <strong>{r.title}</strong>
            <span className="mw-chip mw-green">{r.status}</span>
          </Link>
        ))
      ) : (
        <p className="mw-empty">등록된 기관 제안이 없어요.</p>
      )}
    </section>
  );
}
export function History({
  data,
  appId,
  personId,
}: {
  data: Workspace;
  appId?: string;
  personId?: string;
}) {
  const rows = data.training.filter(
    (t) =>
      (!appId || t.app_id === appId) &&
      (!personId || data.attendees.some((a) => a.course_id === t.id && a.instructor_id === personId)),
  );
  return (
    <div>
      {rows.length ? (
        rows.map((t) => (
          <div className="mw-entry" key={t.id}>
            <strong>{data.programs.find((p) => p.id === t.app_id)?.title || t.title}</strong>
            <small>{t.held_on || '교육일 미입력'}</small>
            <p>{t.guide_name ? t.guide_name + ' · v' + t.guide_version : '사용 지도안 미등록'}</p>
            <p>
              {data.attendees
                .filter((a) => a.course_id === t.id)
                .map((a) => a.instructor_name)
                .join(' · ') || '이수자 미등록'}
            </p>
          </div>
        ))
      ) : (
        <p className="mw-empty">기록된 교육 이력이 없어요.</p>
      )}
    </div>
  );
}
export function InstructorPanels({
  data,
  member,
  open,
  select,
}: {
  data: Workspace;
  member?: Instructor;
  open: Open;
  select: (id: string) => void;
}) {
  const [find, setFind] = useState('');
  return (
    <div className="mw-columns">
      <div className="mw-stack">
        <section className="mw-panel">
          <h2>{data.admin ? '출강 강사 명단' : '내 강사 정보'}</h2>
          {data.admin && (
            <input
              className="mw-filter"
              aria-label="강사 목록 검색"
              placeholder="이름·출강 분야 검색"
              value={find}
              onChange={(e) => setFind(e.target.value)}
            />
          )}
          {data.instructors
            .filter((p) => (p.name + ' ' + p.fields).includes(find.trim()))
            .map((p) => (
              <button
                className="mw-line mw-person"
                aria-pressed={p.id === member?.id}
                key={p.id}
                onClick={() => select(p.id)}
              >
                <strong>{p.name}</strong>
                <span>{p.active ? p.fields || '분야 미입력' : '활동 중지'}</span>
              </button>
            ))}
          {!data.instructors.some((p) => (p.name + ' ' + p.fields).includes(find.trim())) && (
            <p className="mw-empty">표시할 강사가 없어요.</p>
          )}
        </section>
        <section className="mw-panel">
          <h2>강사 자료</h2>
          <RecordLinks area="instructor" data={data} />
        </section>
      </div>
      <section className="mw-panel" id="mw-person-detail">
        <div className="mw-panel-head">
          <h2>{member?.name || '강사 상세'}</h2>
          {member && data.admin && (
            <button
              className="mw-text"
              onClick={() => open({ kind: 'instructor-edit', target: member.id })}
            >
              정보 수정 ›
            </button>
          )}
        </div>
        {member && (
          <>
            <p className="mw-empty">출강 분야　{member.fields || '미입력'}</p>
            <h3>교육 이력</h3>
            <History data={data} personId={member.id} />
          </>
        )}
      </section>
    </div>
  );
}

export function LegacyFileLinks({ data, onSaved }: { data: Workspace; onSaved: () => void }) {
  const { session } = useSession();
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(''),
    [notice, setNotice] = useState('');
  async function save(id: string) {
    if (busy) return;
    setBusy(id);
    setNotice('');
    try {
      const res = await fetch('/api/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-session-token': session?.token || '' },
        body: JSON.stringify({ action: 'link-file', id, appId: selected[id] || null }),
      });
      const body = await res.json();
      if (!res.ok) throw Error(body.error || '저장하지 못했어요.');
      setSelected((prev) => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      setNotice('프로그램 연결을 저장했어요.');
      onSaved();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : '다시 저장해주세요.');
    } finally {
      setBusy('');
    }
  }
  if (!data.legacyFiles.length) return null;
  return (
    <details className="mw-legacy">
      <summary>기존 파일을 프로그램에 연결 ({data.legacyFiles.length})</summary>
      {data.legacyFiles.map((f) => (
        <div className="mw-entry" key={f.id}>
          <a
            className="mw-text"
            href={safeWebUrl(f.file_url) || undefined}
            target="_blank"
            rel="noreferrer"
          >
            {f.file_name} ↗
          </a>
          <div className="mw-file-match">
            <select
              aria-label={f.file_name + ' 연결 프로그램'}
              value={selected[f.id] ?? f.program_id ?? ''}
              onChange={(e) => setSelected({ ...selected, [f.id]: e.target.value })}
            >
              <option value="">프로그램 미연결</option>
              {data.programs.map((p) => (
                <option value={p.id} key={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
            <button
              className="mw-quiet"
              disabled={
                !!busy || selected[f.id] === undefined || selected[f.id] === (f.program_id || '')
              }
              onClick={() => void save(f.id)}
            >
              저장
            </button>
          </div>
        </div>
      ))}
      {notice && (
        <p role="status" className="mw-empty">
          {notice}
        </p>
      )}
    </details>
  );
}
