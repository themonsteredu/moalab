'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  guidesFor,
  latestGuides,
  programParts,
  type Program,
  type Workspace,
} from '@/lib/internalWorkspace';

export function ProgramTree({
  data,
  program,
  select,
  dashboard = false,
}: {
  dashboard?: boolean;
  data: Workspace;
  program?: Program;
  select: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const topics = new Map(data.topics.map((t) => [t.id, t]));
  const current = topics.get(program?.topicId || '');
  const currentPart = current?.part || '미분류',
    currentTopic = current?.name || '주제 미지정';
  const branchKey = (part: string, topic: string) => part + ' / ' + topic;
  const [expanded, setExpanded] = useState<string[]>([
    currentPart,
    branchKey(currentPart, currentTopic),
  ]);
  useEffect(() => {
    setExpanded((previous) =>
      Array.from(new Set([...previous, currentPart, branchKey(currentPart, currentTopic)])),
    );
  }, [currentPart, currentTopic]);
  const q = query.trim().toLocaleLowerCase();
  const groups = new Map<string, Map<string, Program[]>>();
  for (const p of data.programs) {
    const topic = topics.get(p.topicId || ''),
      part = topic?.part || '미분류',
      name = topic?.name || '주제 미지정';
    if (q && ![part, name, p.title, p.slug, p.url || ''].join(' ').toLocaleLowerCase().includes(q))
      continue;
    if (!groups.has(part)) groups.set(part, new Map());
    const children = groups.get(part)!;
    if (!children.has(name)) children.set(name, []);
    children.get(name)!.push(p);
  }
  const order: string[] = [...programParts];
  const parts = [...groups.keys()].sort(
    (a, b) =>
      (order.indexOf(a) < 0 ? 99 : order.indexOf(a)) - (order.indexOf(b) < 0 ? 99 : order.indexOf(b)),
  );
  const toggle = (key: string) =>
    setExpanded((previous) =>
      previous.includes(key) ? previous.filter((v) => v !== key) : [...previous, key],
    );
  const [closedSearch, setClosedSearch] = useState<string[]>([]);
  const isOpen = (key: string) => (q ? !closedSearch.includes(key) : expanded.includes(key));
  const change = (key: string) =>
    q
      ? setClosedSearch((old) => (old.includes(key) ? old.filter((s) => s !== key) : [...old, key]))
      : toggle(key);
  return (
    <section className="mw-panel mw-tree" aria-label="프로그램 분류">
      <div className="mw-panel-head">
        <h2>{dashboard ? '개발 프로그램' : '프로그램 목록'}</h2>
        {dashboard && (
          <Link className="mw-text" href="/apps">
            프로그램 전체 ›
          </Link>
        )}
        <span className="mw-muted">{data.programs.length}개</span>
      </div>
      <input
        className="mw-filter"
        type="search"
        aria-label="프로그램 목록 검색"
        placeholder="파트 · 직업 · 프로그램 검색"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setClosedSearch([]);
        }}
      />
      {!parts.length && (
        <p className="mw-empty">{q ? '검색 결과가 없어요.' : '등록된 프로그램이 없어요.'}</p>
      )}
      {parts.map((part) => {
        const children = groups.get(part)!;
        const count = [...children.values()].reduce((sum, rows) => sum + rows.length, 0);
        return (
          <div key={part} className="mw-tree-part">
            <button
              type="button"
              className="mw-branch"
              aria-expanded={isOpen(part)}
              onClick={() => change(part)}
            >
              <span aria-hidden>{isOpen(part) ? '▾' : '▸'}</span>
              <strong>{part}</strong>
              <small>{count}</small>
            </button>
            {isOpen(part) && (
              <ul>
                {[...children.entries()]
                  .sort(([a], [b]) => a.localeCompare(b, 'ko'))
                  .map(([topic, rows]) => {
                    const key = branchKey(part, topic);
                    return (
                      <li key={key}>
                        <button
                          type="button"
                          className="mw-branch mw-subbranch"
                          aria-expanded={isOpen(key)}
                          onClick={() => change(key)}
                        >
                          <span aria-hidden>{isOpen(key) ? '▾' : '▸'}</span>
                          {topic}
                          <small>{rows.length}</small>
                        </button>
                        {isOpen(key) && (
                          <ul>
                            {rows
                              .sort((a, b) => a.title.localeCompare(b.title, 'ko'))
                              .map((p) => {
                                const n = latestGuides(guidesFor(data, p.id)).length;
                                const stage = data.revisions.find((r) => r.app_id === p.id)?.stage;
                                return (
                                  <li key={p.id}>
                                    <button
                                      className="mw-leaf"
                                      aria-pressed={p.id === program?.id}
                                      onClick={() => select(p.id)}
                                    >
                                      <span>{p.title}</span>
                                      {(stage || n > 0) && (
                                        <small>
                                          {[stage, n > 0 ? '지도안 ' + n : '']
                                            .filter(Boolean)
                                            .join(' · ')}
                                        </small>
                                      )}
                                    </button>
                                  </li>
                                );
                              })}
                          </ul>
                        )}
                      </li>
                    );
                  })}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}
