'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useSession } from '@/lib/session';
import { BottomNav, SideNav, ProfileMenu } from '@/components/BottomNav';
import './workspace.css';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (!loading && !session) router.replace('/login');
  }, [loading, session, router]);
  if (loading || !session)
    return <div className="grid min-h-dvh place-items-center font-bold text-brand">모아랩</div>;
  return (
    <div className="mw-shell">
      <SideNav />
      <header className="mw-mobile-head">
        <Link href="/home">
          모아랩 <small>MOAKIT</small>
        </Link>
        <ProfileMenu />
      </header>
      <main className="mw-main">{children}</main>
      <BottomNav />
    </div>
  );
}
