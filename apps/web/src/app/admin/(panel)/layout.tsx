'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { api } from '@/lib/admin-api';

type Me = { user: { id: string; name?: string; email: string } };

const NAV = [
  { href: '/admin/pages', label: 'Trang' },
  { href: '/admin/projects', label: 'Dự án' },
  { href: '/admin/services', label: 'Dịch vụ' },
  { href: '/admin/news', label: 'Tin tức' },
  { href: '/admin/jobs', label: 'Tuyển dụng' },
  { href: '/admin/inquiries', label: 'Liên hệ' },
  { href: '/admin/media', label: 'Thư viện media' },
  { href: '/admin/menus', label: 'Menu' },
  { href: '/admin/settings', label: 'Cài đặt' },
];

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [me, setMe] = useState<Me['user'] | null>(null);

  // Chưa đăng nhập: api() tự chuyển về /admin/login khi gặp 401
  useEffect(() => {
    api<Me>('/auth/me').then((data) => setMe(data.user)).catch(() => undefined);
  }, []);

  function toggleTheme() {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('htc-admin-theme', next); } catch { /* bỏ qua */ }
  }

  async function logout() {
    await api('/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.href = '/admin/login';
  }

  if (!me) return <p className="muted" style={{ padding: 24 }}>Đang tải…</p>;

  return (
    <div className="shell">
      <aside className="side">
        <div className="brand">HTC<small>Admin CMS</small></div>
        <nav className="nav" aria-label="Điều hướng chính">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href}
              aria-current={pathname.startsWith(item.href) ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="side-foot">
          <span style={{ opacity: .7, overflow: 'hidden', textOverflow: 'ellipsis' }}>{me.email}</span>
          <button className="btn sm" onClick={toggleTheme}>Sáng / Tối</button>
          <button className="btn sm" onClick={logout}>Đăng xuất</button>
        </div>
      </aside>
      <div className="main">{children}</div>
    </div>
  );
}
