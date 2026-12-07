'use client';
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useSession } from '@/lib/session';
export function WorkspaceRecordGate({ children }: { children: ReactNode }) {
  const { session } = useSession(),
    { dutyId } = useParams<{ dutyId: string }>();
  const [status, setStatus] = useState(0),
    [key, setKey] = useState(0);
  useEffect(() => {
    let valid = true;
    setStatus(0);
    fetch('/api/workspace/records/' + encodeURIComponent(dutyId), {
      headers: { 'x-session-token': session?.token || '' },
      cache: 'no-store',
    })
      .then((r) => {
        if (valid) setStatus(r.status);
      })
      .catch(() => {
        if (valid) setStatus(503);
      });
    return () => {
      valid = false;
    };
  }, [session?.token, dutyId, key]);
  if (status === 200) return <>{children}</>;
  return (
    <div className="mw-page">
      <h1>업무 자료</h1>
      <p className="mw-empty">
        {!status
          ? '자료를 불러오는 중…'
          : status === 503
            ? '연결을 확인해주세요.'
            : '이 자료를 열 수 없어요.'}
      </p>
      {status === 503 && (
        <button className="mw-quiet" onClick={() => setKey((k) => k + 1)}>
          다시 불러오기
        </button>
      )}
      {status > 0 && (
        <Link className="mw-quiet" href="/home">
          대시보드로
        </Link>
      )}
    </div>
  );
}
