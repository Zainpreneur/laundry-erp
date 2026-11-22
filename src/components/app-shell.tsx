'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from './auth-provider';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: '📊', end: true },
  { href: '/orders', label: 'Orders', icon: '🧾' },
  { href: '/customers', label: 'Customers', icon: '👥' },
  { href: '/services', label: 'Services & Pricing', icon: '🧺' },
  { href: '/staff', label: 'Staff', icon: '🧑‍💼', adminOnly: true },
];

export function AppShell({ children }: { children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) router.replace('/login');
  }, [loading, user, router]);

  useEffect(() => { setMobileOpen(false); }, [pathname]);

  if (loading || !user) {
    return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading...</div>;
  }

  const visible = NAV_ITEMS.filter((i) => !i.adminOnly || user.role === 'ADMIN');
  const isActive = (href: string, end?: boolean) => end ? pathname === href : pathname === href || pathname.startsWith(href + '/');

  return (
    <div className="flex min-h-screen">
      <aside className="hidden w-64 flex-col border-r border-slate-200 bg-white p-4 sm:flex">
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="text-2xl">🧺</span>
          <div>
            <p className="text-sm font-semibold leading-tight">LaundryBiz</p>
            <p className="text-xs text-slate-500 leading-tight">Business Manager</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1">
          {visible.map((item) => (
            <Link key={item.href} href={item.href} className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${isActive(item.href, item.end) ? 'bg-sky-600 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
              <span>{item.icon}</span>{item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-slate-200 pt-3">
          <p className="truncate px-2 text-sm font-medium">{user.name}</p>
          <p className="truncate px-2 text-xs text-slate-500">{user.role}</p>
          <button onClick={() => void logout()} className="btn-secondary mt-2 w-full">Log out</button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:hidden">
          <div className="flex items-center gap-2"><span className="text-xl">🧺</span><span className="font-semibold">LaundryBiz</span></div>
          <button onClick={() => void logout()} className="btn-secondary text-xs">Log out</button>
        </header>
        <nav className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white px-2 py-2 sm:hidden">
          {visible.map((item) => (
            <Link key={item.href} href={item.href} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium ${isActive(item.href, item.end) ? 'bg-sky-600 text-white' : 'text-slate-600'}`}>
              {item.icon} {item.label}
            </Link>
          ))}
        </nav>
        <main className="flex-1 bg-slate-50 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
