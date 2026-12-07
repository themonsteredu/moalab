'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Icon } from './Icon';
import { ProgramTree } from './ProgramTree';
import { ScheduleCalendar } from './ScheduleCalendar';
import { LessonPlan } from './LessonPlan';
import {
  History,
  LegacyFileLinks,
  InstructorPanels,
  ProgramDetail,
  Proposals,
  RecordLinks,
} from './WorkspacePanels';
import { WorkspaceEditor, type Edit } from './WorkspaceEditor';
import { latestGuides, type Workspace } from '@/lib/internalWorkspace';
import { useSession } from '@/lib/session';

type View = 'home' | 'apps' | 'training' | 'instructors' | 'operations' | 'archive';
const titles: Record<View, string> = {
  home: '운영 대시보드',
  apps: '개발 프로그램',
  training: '강사교육',
  instructors: '강사관리',
  operations: '기관·운영',
  archive: '이전 업무 기록',
};
function Screen({ view }: { view: View }) {
  const { session, signOut } = useSession(),
    router = useRouter(),
    path = usePathname(),
    params = useSearchParams();
  const [data, setData] = useState<Workspace | null>(null),
    [error, setError] = useState(''),
    [expired, setExpired] = useState(false);
  const [edit, setEdit] = useState<Edit | null>(null),
    [search, setSearch] = useState(''),
    [activeSearch, setActiveSearch] = useState(false);
  const [message, setMessage] = useState('');
  const detail = useRef<HTMLDivElement>(null),
    mobileSelection = useRef(false),
    request = useRef<AbortController | null>(null);
  const cancelLoad = useCallback(() => request.current?.abort(), []);
  const load = useCallback(async () => {
    cancelLoad();
    const controller = new AbortController();
    request.current = controller;
    setError('');
    try {
      const response = await fetch('/api/workspace', {
        headers: { 'x-session-token': session?.token || '' },
        cache: 'no-store',
        signal: controller.signal,
      });
      const body = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) {
        setExpired(response.status === 401);
        throw Error(body.error || '기록을 불러오지 못했어요.');
      }
      setData(body);
      setExpired(false);
    } catch (e) {
      if (!controller.signal.aborted)
        setError(e instanceof Error ? e.message : '기록을 불러오지 못했어요.');
    }
  }, [session?.token, cancelLoad]);
  useEffect(() => {
    void load();
    return cancelLoad;
  }, [load, cancelLoad]);
  useEffect(() => {
    if (view === 'apps' && params.get('new') === '1') {
      setEdit({ kind: 'program' });
      router.replace('/apps', { scroll: false });
    }
  }, [view, params, router]);
  const programParam = params.get('program'),
    memberParam = params.get('member');
  const program =
    data?.programs.find((p) => p.id === programParam) ||
    data?.programs.find((p) => p.slug === 'keycap-keyring') ||
    data?.programs[0];
  const member =
    data?.instructors.find((p) => p.id === memberParam) ||
    data?.instructors.find((p) => p.active) ||
    data?.instructors[0];
  const tab = params.get('tab') === 'history' ? 'history' : 'guides';
  const trainingProgram = data?.programs.find((p) => p.id === programParam);
  const firstWithGuides = data?.programs.find((p) => data.guides.some((g) => g.app_id === p.id));
  const trainingSelection =
    trainingProgram || (!programParam && tab === 'guides' ? firstWithGuides || program : undefined);
  useEffect(() => {
    if (mobileSelection.current) {
      mobileSelection.current = false;
      (detail.current || document.getElementById('mw-person-detail'))?.scrollIntoView({
        block: 'start',
        behavior: 'auto',
      });
    }
  }, [programParam, memberParam]);
  function select(key: 'program' | 'member', value: string) {
    setSearch('');
    setActiveSearch(false);
    mobileSelection.current = window.matchMedia('(max-width: 860px)').matches;
    router.replace(path + '?' + key + '=' + encodeURIComponent(value), { scroll: false });
    if (params.get(key) === value && mobileSelection.current)
      (detail.current || document.getElementById('mw-person-detail'))?.scrollIntoView({
        block: 'start',
        behavior: 'auto',
      });
  }
  function onSave(id: string) {
    const mode = edit?.kind;
    setEdit(null);
    setMessage('저장했어요.');
    void load();
    if (mode === 'program') router.push('/apps?program=' + id);
    if (mode === 'instructor') router.replace('/instructors?member=' + id, { scroll: false });
  }
  if (!data)
    return (
      <div className="mw-page">
        <h1>{titles[view]}</h1>
        {error ? (
          <div className="mw-panel" role="alert">
            <p>{error}</p>
            <button
              className="mw-quiet"
              onClick={() => {
                if (expired) {
                  signOut();
                  router.replace('/login');
                } else void load();
              }}
            >
              {expired ? '다시 로그인' : '다시 불러오기'}
            </button>
          </div>
        ) : (
          <p className="mw-empty" role="status">
            업무 기록을 불러오는 중…
          </p>
        )}
      </div>
    );
  const q = search.trim().toLowerCase();
  const matchedPrograms = q
    ? data.programs.filter((p) => (p.title + ' ' + p.slug).toLowerCase().includes(q))
    : [];
  const matchedMembers = q
    ? data.instructors.filter((i) => (i.name + ' ' + i.fields).toLowerCase().includes(q))
    : [];
  const stats = [
    { name: '개발 프로그램', n: data.programs.length, unit: '개', href: '/apps' },
    {
      name: '강사교육 지도안',
      n: new Set(latestGuides(data.guides).map((g) => g.source_sha256 || g.id)).size,
      unit: '건',
      href: '/training',
    },
    { name: '출강 강사', n: data.instructorCount, unit: '명', href: '/instructors' },
    {
      name: '진행 중인 제안',
      n: data.proposals.filter((r) => r.open).length,
      unit: '건',
      href: '/operations',
    },
  ];
  return (
    <div className="mw-page">
      <div className="mw-head">
        <h1>{titles[view]}</h1>
        {(view === 'home' || view === 'apps') && (
          <div className="mw-head-actions">
            <div
              className="mw-search"
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget)) setActiveSearch(false);
              }}
            >
              <Icon name="search" size={19} />
              <input
                aria-label="프로그램·강사 검색"
                placeholder="프로그램·강사 검색"
                value={search}
                onFocus={() => setActiveSearch(true)}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActiveSearch(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setActiveSearch(false);
                }}
              />
              {activeSearch && q && (
                <div className="mw-results">
                  {matchedPrograms.slice(0, 7).map((p) => (
                    <Link
                      key={p.id}
                      href={'/apps?program=' + p.id}
                      onClick={() => {
                        setSearch('');
                        setActiveSearch(false);
                      }}
                    >
                      <span>{p.title}</span>
                      <small>프로그램</small>
                    </Link>
                  ))}
                  {matchedMembers.slice(0, 6).map((m) => (
                    <Link
                      key={m.id}
                      href={'/instructors?member=' + m.id}
                      onClick={() => {
                        setSearch('');
                        setActiveSearch(false);
                      }}
                    >
                      <span>{m.name}</span>
                      <small>강사</small>
                    </Link>
                  ))}
                  {!matchedPrograms.length && !matchedMembers.length && <p>검색 결과가 없어요.</p>}
                </div>
              )}
            </div>
            <button className="mw-primary" onClick={() => setEdit({ kind: 'program' })}>
              <Icon name="plus" size={17} />
              프로그램 등록
            </button>
          </div>
        )}
        {view === 'training' && data.admin && (
          <button
            className="mw-primary"
            onClick={() => setEdit({ kind: 'training', target: trainingSelection?.id })}
          >
            <Icon name="plus" size={17} />
            교육 이력 기록
          </button>
        )}
        {view === 'instructors' && data.admin && (
          <button className="mw-primary" onClick={() => setEdit({ kind: 'instructor' })}>
            <Icon name="plus" size={17} />
            강사 등록
          </button>
        )}
      </div>
      {message && (
        <div className="mw-message" role="status">
          {message}
          <button onClick={() => setMessage('')} aria-label="안내 닫기">
            ×
          </button>
        </div>
      )}
      {error && (
        <div role="alert" className="mw-error">
          {error} <button onClick={() => void load()}>다시 불러오기</button>
        </div>
      )}
      {view === 'home' && (
        <>
          <ScheduleCalendar home />
          <div className="mw-stats">
            {stats.map((s) => (
              <Link href={s.href} key={s.name}>
                <span>{s.name}</span>
                <strong>
                  {s.n}
                  <small>{s.unit}</small>
                </strong>
              </Link>
            ))}
          </div>
        </>
      )}
      {(view === 'home' || view === 'apps') && (
        <div className="mw-columns mw-program-layout">
          <div className="mw-program-list">
            <ProgramTree
              data={data}
              program={program}
              select={(v) => select('program', v)}
              dashboard={view === 'home'}
            />
          </div>
          <div className="mw-program-detail" ref={detail}>
            <ProgramDetail data={data} program={program} open={setEdit} full={view === 'apps'} />
          </div>
          <div className="mw-program-extra">
            {view === 'home' ? (
              <Proposals data={data} />
            ) : (
              <section className="mw-panel">
                <h2>기획·개발 자료</h2>
                <RecordLinks area="program" data={data} />
                {data.admin && <LegacyFileLinks data={data} onSaved={load} />}
              </section>
            )}
          </div>
        </div>
      )}
      {view === 'training' && (
        <>
          <div className="mw-tabs">
            <Link
              aria-current={tab === 'guides' ? 'page' : undefined}
              href={
                '/training?tab=guides' + (trainingSelection ? '&program=' + trainingSelection.id : '')
              }
            >
              강사교육 지도안
            </Link>
            <Link
              aria-current={tab === 'history' ? 'page' : undefined}
              href={'/training?tab=history' + (trainingProgram ? '&program=' + trainingProgram.id : '')}
            >
              {data.admin ? '교육 이력' : '내 교육 이력'}
            </Link>
          </div>
          <section className="mw-panel">
            <label className="mw-pick">
              프로그램
              <select
                value={trainingSelection?.id || ''}
                onChange={(e) =>
                  router.replace(
                    '/training?tab=' + tab + (e.target.value ? '&program=' + e.target.value : ''),
                    { scroll: false },
                  )
                }
              >
                {tab === 'history' && <option value="">전체 프로그램</option>}
                {data.programs.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                    {tab === 'guides' && data.guides.some((g) => g.app_id === p.id)
                      ? ' · 지도안 ' +
                        latestGuides(data.guides.filter((g) => g.app_id === p.id)).length +
                        '개'
                      : ''}
                  </option>
                ))}
              </select>
            </label>
            {tab === 'history' ? (
              <History data={data} appId={trainingProgram?.id} />
            ) : trainingSelection ? (
              <div>
                <h2>{trainingSelection.title}</h2>
                <LessonPlan
                  key={trainingSelection.id}
                  appId={trainingSelection.id}
                  appSlug={trainingSelection.slug}
                  appTitle={trainingSelection.title}
                  guideOnly
                  onFilesChanged={load}
                  nameOf={(id) =>
                    data.instructors.find((i) => i.id === id)?.name ||
                    (session?.id === id ? session.name : '등록자')
                  }
                />
              </div>
            ) : (
              <p className="mw-empty">프로그램을 먼저 등록해주세요.</p>
            )}
          </section>
        </>
      )}
      {view === 'instructors' && (
        <InstructorPanels
          data={data}
          member={member}
          open={setEdit}
          select={(v) => select('member', v)}
        />
      )}
      {view === 'operations' && (
        <div className="mw-columns">
          <div className="mw-stack">
            <Proposals data={data} full />
            <section className="mw-panel">
              <h2>기관 연락·제안</h2>
              <RecordLinks area="agency" data={data} />
              <div className="mw-links">
                <Link href="/proposal">
                  <Icon name="present" size={18} />
                  제안서 만들기<b>›</b>
                </Link>
              </div>
            </section>
          </div>
          <section className="mw-panel">
            <h2>운영 자료</h2>
            <div className="mw-links">
              <Link href="/grants">
                <Icon name="briefcase" size={18} />
                지원사업<b>›</b>
              </Link>
              <Link href="/money">
                <Icon name="won" size={18} />
                원가·수익·회계<b>›</b>
              </Link>
              <Link href="/notice">
                <Icon name="megaphone" size={18} />
                내부 공지<b>›</b>
              </Link>
              <Link href="/chat">
                <Icon name="comment" size={18} />
                내부 대화<b>›</b>
              </Link>
              {data.admin && (
                <Link href="/archive">
                  <Icon name="doc" size={18} />
                  이전 업무 기록<b>›</b>
                </Link>
              )}
            </div>
          </section>
        </div>
      )}
      {view === 'archive' && (
        <section className="mw-panel">
          <h2>이전 할 일</h2>
          {data.admin ? (
            data.archive.map((a) => (
              <div className="mw-line" key={a.id}>
                <strong>{a.title}</strong>
                <span>{{ todo: '미완료', doing: '진행 중', done: '완료' }[a.state] || a.state}</span>
              </div>
            ))
          ) : (
            <p className="mw-empty">관리자만 볼 수 있어요.</p>
          )}
        </section>
      )}
      {edit && <WorkspaceEditor edit={edit} data={data} close={() => setEdit(null)} saved={onSave} />}
    </div>
  );
}
export function WorkspacePage({ view }: { view: View }) {
  return (
    <Suspense fallback={<div className="mw-page">불러오는 중…</div>}>
      <Screen view={view} />
    </Suspense>
  );
}
