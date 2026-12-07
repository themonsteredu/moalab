'use client';

import { useEffect, useState } from 'react';
import { supabase, friendlyError } from '@/lib/supabase';
import { useSession } from '@/lib/session';
import { useMembers } from '@/lib/useMembers';
import { useTopics } from '@/lib/useTopics';
import { logActivity } from '@/lib/log';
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
  /** 폼 안에서 바로 새 주제를 만들 때 */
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

  /** 폼을 벗어나지 않고 새 주제를 만들고 바로 고른다 */
  const addTopic = async () => {
    const name = newTopic.trim();
    setError('');
    if (!name) {
      setError('새 주제 이름을 적어주세요.');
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
      .insert({ name, sort_order: topics.length })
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
    if (url.trim() && !/^https?:\/\//i.test(url.trim()))
      return setError('배포 링크는 http:// 또는 https:// 로 시작해야 해요.');

    setBusy(true);
    try {
      const payload = {
        slug: s,
        title_ko: titleKo.trim(),
        url: url.trim() || null,
        purpose: purpose.trim() || null,
        target_grade: grade.trim() || null,
        topic_id: topicId || null,
        creator_id: creatorId || null,
      };

      const { error: updateError } = await supabase.from('apps').update(payload).eq('id', editing.id).eq('work_scope', 'moakit');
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
            주제
          </label>
          {addingTopic ? (
            <div className="flex gap-2">
              <input
                value={newTopic}
                onChange={(e) => setNewTopic(e.target.value)}
                placeholder="새 주제 이름"
                aria-label="새 주제 이름"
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
                <option value="">주제 없음</option>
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
                새 주제
              </button>
            </div>
          )}
          <p className="mt-1 text-[11.5px] text-neutral-400">
            주제는 <b>프로그램계획 &gt; 주제 관리</b> 에서 한 번 만들면 여기서 고르기만 해요.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="f-url">
            배포 링크
          </label>
          <input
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
