'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useSession } from '@/lib/session';
import { BrandLogo } from './Brand';
import { Icon, type IconName } from './Icon';

const items: { href: string; label: string; short: string; icon: IconName }[] = [
  { href: '/home', label: '대시보드', short: '대시보드', icon: 'grid' },
  { href: '/apps', label: '개발 프로그램', short: '프로그램', icon: 'board' },
  { href: '/training', label: '강사교육', short: '강사교육', icon: 'cap' },
  { href: '/instructors', label: '강사관리', short: '강사관리', icon: 'users' },
  { href: '/operations', label: '기관·운영', short: '기관·운영', icon: 'briefcase' },
];
function current(path: string, href: string) {
  if (href === '/home' && path === '/schedule') return true;
  if (path === href || path.startsWith(href + '/')) return true;
  return (
    href === '/operations' &&
    ['/money', '/proposal', '/grants', '/cost', '/revenue', '/expense', '/archive'].some(
      (p) => path === p || path.startsWith(p + '/'),
    )
  );
}
export function ProfileMenu() {
  const { session, isAdmin, signOut } = useSession();
  const router = useRouter(),
    path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  return (
    <div className="mw-profile">
      <button
        type="button"
        className="mw-profile-button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        <span className="mw-avatar">
          <Icon name="user" size={20} />
        </span>
        <span>{session?.name}</span>
        <Icon name="chevronDown" size={14} />
      </button>
      {open && (
        <div className="mw-profile-popup">
          {isAdmin && <Link href="/admin">관리 설정</Link>}
          <button
            onClick={() => {
              signOut();
              router.replace('/login');
            }}
          >
            로그아웃
          </button>
        </div>
      )}
    </div>
  );
}
export function SideNav() {
  const path = usePathname();
  return (
    <aside className="mw-sidebar">
      <Link className="mw-brand" href="/home">
        <BrandLogo width={132} />
        <span>모아랩 업무</span>
      </Link>
      <nav aria-label="주 메뉴">
        {items.map((i) => (
          <Link key={i.href} href={i.href} aria-current={current(path, i.href) ? 'page' : undefined}>
            <Icon name={i.icon} size={22} />
            {i.label}
          </Link>
        ))}
      </nav>
      <ProfileMenu />
    </aside>
  );
}
export function BottomNav() {
  const path = usePathname();
  return (
    <nav className="mw-bottom" aria-label="모바일 주 메뉴">
      {items.map((i) => (
        <Link key={i.href} href={i.href} aria-current={current(path, i.href) ? 'page' : undefined}>
          <Icon name={i.icon} size={20} />
          <span>{i.short}</span>
        </Link>
      ))}
    </nav>
  );
}
