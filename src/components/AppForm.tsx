'use client';

import { useEffect, useState } from 'react';
import { supabase, friendlyError } from '@/lib/supabase';
import { useSession } from '@/lib/session';
import { useMembers } from '@/lib/useMembers';
import { useTopics } from '@/lib/useTopics';
import { logActivity } from '@/lib/log';
import { careerWebUrl } from '@/lib/internalWorkspace';
import { ErrorBanner, Sheet } from '@/components/ui';
import { Icon } from '@/components/Icon';
import type { AppRow } from '@/lib/types';

interface Props {
  open: boolean;
  onClose: () => void;
  onSaved: (appId: string) => void;
  editing: AppRow;
}

export function AppForm({ open, onClose, onSaved, editing }: Props) {
  const { session } = useSession();
  const { members } = useMembers();

  const [slug, setSlug] = useState('');
  const [titleKo, setTitleKo] = useState('');
  const [url, setUrl] = useState('');
  const [purpose, setPurpose] = useState('');
  const [grade, setGrade] = useState('');
  const [topicId, setTopicId] = useState('');
  /** 폼 안에서 바로 새 직업군를 만들 때 */
  const [newTopic, setNewTopic] = useState('');
  const [addingTopic, setAddingTopic] = useState(false);
  const [creatorId, setCreatorId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // 주제는 '주제 관리' 에서 만든 목록에서 고른다 (매번 타이핑하지 않는다)
  const { topics, reload: reloadTopics } = useTopics();

  useEffect(() => {
    if (!open) return;
    setError('');
    setSlug(editing.slug);
    setTitleKo(editing.title_ko);
    setUrl(editing.url ?? '');
    setPurpose(editing.purpose ?? '');
    setGrade(editing.target_grade ?? '');
    setTopicId(editing.topic_id ?? '');
    setCreatorId(editing.creator_id ?? '');
  }, [open, editing]);

  /** 폼을 벗어나지 않고 새 직업군를 만들고 바로 고른다 */
  const addTopic = async () => {
    const name = newTopic.trim();
    setError('');
    if (!name || name.length > 80) {
      setError('새 직업군 이름을 적어주세요.');
      return;
    }
    const existing = topics.find((t) => t.name === name);
    if (existing) {
      setTopicId(existing.id);
      setAddingTopic(false);
      setNewTopic('');
      return;
    }
    const { data, error: e } = await supabase
      .from('topics')
      .insert({ name, sort_order: topics.length, part: topics.find(t => t.id === topicId)?.part || topics.find(t => t.id === editing.topic_id)?.part || '진로 탐색·프로젝트', is_career_role: true })
      .select()
      .single();
    if (e) {
      setError(friendlyError(e));
      return;
    }
    await reloadTopics();
    setTopicId(data.id as string);
    setAddingTopic(false);
    setNewTopic('');
  };

  const save = async () => {
    setError('');
    const s = slug.trim().toLowerCase();
    if (!s) return setError('앱 이름(영문)을 입력해주세요.');
    if (!/^[a-z0-9-]+$/.test(s)) return setError('앱 이름은 영문 소문자·숫자·하이픈만 쓸 수 있어요.');
    if (!titleKo.trim()) return setError('한글 표시명을 입력해주세요.');
    const address = careerWebUrl(url);
    if (!address || !topicId) return setError('직업군과 실제 진로 체험 웹앱 주소를 입력해주세요.');

    setBusy(true);
    try {
      const payload = {
        slug: s,
        title_ko: titleKo.trim(),
        url: address,
        purpose: purpose.trim() || null,
        target_grade: grade.trim() || null,
        topic_id: topicId || null,
        creator_id: creatorId || null,
      };

      const { error: updateError } = await supabase.from('apps').update(payload).eq('id', editing.id).eq('work_scope', 'moakit').eq('is_career_webapp', true).select('id').single();
      if (updateError) throw updateError;
      logActivity(session?.id, s + ' 프로그램 정보 수정', 'app:' + editing.id);
      onSaved(editing.id);
      onClose();
    } catch (e) {
      setError(friendlyError(e, '저장이 안 됐어요. 다시 눌러주세요.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="프로그램 정보 수정"
      footer={
        <button onClick={save} disabled={busy} className="btn-primary w-full">
          {busy ? '저장 중…' : '수정 저장'}
        </button>
      }
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}

        <div>
          <label className="label" htmlFor="f-slug">
            앱 이름 (영문)
          </label>
          <input
            id="f-slug"
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
            placeholder="ai-bakery"
            className="field"
            autoCapitalize="none"
            autoCorrect="off"
          />
        </div>

        <div>
          <label className="label" htmlFor="f-title">
            한글 표시명
          </label>
          <input
            id="f-title"
            value={titleKo}
            onChange={(e) => setTitleKo(e.target.value)}
            placeholder="제과제빵"
            className="field"
          />
        </div>

        <div>
          <label className="label" htmlFor="f-topic">
            직업군
          </label>
          {addingTopic ? (
            <div className="flex gap-2">
              <input
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="새 직업군 이름"
                aria-label="새 직업군 이름"
                autoFocus
                className="field flex-1"
              />
              <button
                type="button"
                onClick={() => void addTopic()}
                className="btn-primary shrink-0 px-3 text-[13.5px]"
              >
                만들기
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingTopic(false);
                  setNewTopic('');
                }}
                className="shrink-0 px-2 text-[13px] text-neutral-400"
              >
                취소
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <select
                id="f-topic"
                value={topicId}
                onChange={(e) => setTopicId(e.target.value)}
                className="field flex-1"
              >
                <option value="">직업군 선택</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setAddingTopic(true)}
                className="btn-ghost shrink-0 gap-1 px-3 text-[13.5px]"
              >
                <Icon name="plus" size={14} />
                새 직업군
              </button>
            </div>
          )}
          <p className="mt-1 text-[11.5px] text-neutral-400">
            진로 체험에서 다루는 직업을 선택하세요.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="f-url">
            진로 체험 웹앱 주소
          </label>
          <input
            type="url" required
            id="f-url"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
            inputMode="url"
            className="field"
            autoCapitalize="none"
          />
        </div>

        <div>
          <label className="label" htmlFor="f-purpose">
            제작 목적
          </label>
          <textarea
            id="f-purpose"
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            rows={4}
            placeholder="이 앱으로 학생들이 무엇을 하게 되나요?"
            className="field resize-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="f-grade">
              대상 학년
            </label>
            <input
              id="f-grade"
              value={grade}
              onChange={(e) => setGrade(e.target.value)}
              placeholder="초3~4"
              className="field"
            />
          </div>

        </div>

        <div>
          <span className="label">제작자 (1명)</span>
          <div className="flex flex-wrap gap-2">
            {members.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setCreatorId(m.id === creatorId ? '' : m.id)}
                className={`tap rounded-full border px-3.5 text-[14px] font-semibold transition ${
                  creatorId === m.id
                    ? 'pick-on'
                    : 'border-neutral-300 bg-surface text-neutral-600'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>
        </div>


      </div>
    </Sheet>
  );
}
