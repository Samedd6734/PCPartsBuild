'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { translations } from '@/lib/translations';
import { useStoredValue } from '@/lib/useStoredValue';

export default function MobileNav() {
  const pathname = usePathname();
  const lang = useStoredValue('lang', 'tr');
  const user = useStoredValue('loggedInUser', '') || null;

  const t = translations[lang] || translations['tr'];

  const items = [
    { href: '/', label: t['nav-home'], icon: 'home' },
    { href: '/pts', label: t['nav-build'], icon: 'build' },
    { href: '/puk', label: t['nav-check'], icon: 'fact_check' },
    { href: '/pbg', label: t['nav-guide'], icon: 'menu_book' },
    {
      href: user ? '/hesabim' : '/giris',
      label: user ? t['nav-profile'] : t['nav-login-short'],
      icon: user ? 'account_circle' : 'login'
    }
  ];

  const isActive = (href) => (href === '/' ? pathname === '/' : pathname.startsWith(href));

  return (
    <nav
      className="fixed bottom-0 inset-x-0 z-[95] lg:hidden border-t border-white/10 bg-[#0d1117]/95 backdrop-blur-xl shadow-[0_-10px_30px_-10px_rgba(0,0,0,0.8)]"
      aria-label={t['nav-menu']}
    >
      <div className="grid grid-cols-5 px-1 pb-[env(safe-area-inset-bottom)]">
        {items.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 h-16 rounded-xl transition-colors active:scale-95 ${active ? 'text-primary' : 'text-white/40'}`}
            >
              <span className={`flex items-center justify-center w-11 h-7 rounded-full transition-colors ${active ? 'bg-primary/15' : ''}`}>
                <span className="material-symbols-outlined text-[22px]">{item.icon}</span>
              </span>
              <span className="text-[10px] font-bold leading-none">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
