'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from '@/lib/session';

export default function GuidePage({ params }: { params: { id: string } }) {
  const { session, loading, signOut } = useSession();
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (loading || !session) return;
    if (!session.token) {
      signOut();
      window.location.replace('/login?next=' + encodeURIComponent(window.location.pathname + window.location.search));
      return;
    }
    const controller = new AbortController();
    setError('');
    const pdf = new URLSearchParams(window.location.search).get('view') === 'pdf';
    fetch('/api/program-files?file=' + encodeURIComponent(params.id) + (pdf ? '&view=pdf' : ''), {
      headers: { 'x-session-token': session.token },
      cache: 'no-store',
      signal: controller.signal,
    })
      .then(async (r) => {
        const body = await r.json();
        if (!r.ok) throw Error(body.error);
        if (!controller.signal.aborted) window.location.replace(body.url);
      })
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message || '지도안을 열지 못했어요.');
      });
    return () => controller.abort();
  }, [params.id, session, loading, signOut, attempt]);
  return (
    <div className="mw-page">
      <section className="mw-panel">
        <h1>강사 지도안</h1>
        <p role="status">{error || '원본 파일을 여는 중…'}</p>
        {error && (
          <button className="mw-quiet" onClick={() => setAttempt((v) => v + 1)}>
            다시 열기
          </button>
        )}
        <Link className="mw-text" href="/training">
          강사교육으로
        </Link>
      </section>
    </div>
  );
}
