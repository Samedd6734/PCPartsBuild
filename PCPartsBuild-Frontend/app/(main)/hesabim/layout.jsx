'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';

const MENU_ITEMS = [
    { href: '/hesabim', icon: 'person', label: 'Profil Bilgileri' },
    { href: '/hesabim/sistemlerim', icon: 'computer', label: 'Kayıtlı Sistemlerim' },
    { href: '/hesabim/favoriler', icon: 'favorite', label: 'Favoriler' },
    { href: '/hesabim/ayarlar', icon: 'lock', label: 'Şifre Değiştir' }
];

export default function AccountLayout({ children }) {
    const pathname = usePathname();
    const router = useRouter();
    const [displayName, setDisplayName] = useState('');

    useEffect(() => {
        const readUser = () => setDisplayName(localStorage.getItem('loggedInUser') || '');
        readUser();
        window.addEventListener('storage', readUser);
        return () => window.removeEventListener('storage', readUser);
    }, []);

    // Account pages require a logged-in user
    useEffect(() => {
        if (!localStorage.getItem('userId') || !localStorage.getItem('loggedInUser')) {
            router.replace('/giris');
        }
    }, [router]);

    const initials = displayName
        ? displayName.trim().split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
        : 'PC';

    return (
        <main className="w-full min-h-screen bg-[#0d1117] pt-24 lg:pt-28 pb-24 px-4 sm:px-6 lg:px-16 xl:px-24">
            <div className="w-full">

                {/* BAŞLIK KISMI */}
                <div className="mb-6 lg:mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-5 lg:pb-6">
                    <div>
                        <h1 className="text-2xl lg:text-3xl font-bold uppercase text-white tracking-tight">Hesap Ayarları</h1>
                        <p className="text-white/60 mt-1.5 text-xs lg:text-sm">Profil bilgilerinizi ve kayıtlı sistemlerinizi yönetin.</p>
                    </div>
                    <button onClick={() => { localStorage.clear(); window.location.href = '/'; }} className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 bg-red-500/10 text-red-500 hover:bg-red-500/20 border border-red-500/20 rounded-lg font-bold text-sm transition-all flex items-center justify-center gap-2 active:scale-95">
                        <span className="material-symbols-outlined text-lg">logout</span>
                        Çıkış Yap
                    </button>
                </div>

                {/* YAN YANA DURAN İKİ ANA SÜTUN (MENÜ VE İÇERİK) */}
                <div className="flex flex-col lg:flex-row items-start gap-6 lg:gap-12 w-full">

                    {/* SOL MENÜ */}
                    <aside className="w-full lg:w-[300px] flex-shrink-0 lg:sticky lg:top-28">

                        <div className="bg-[#111c22]/80 border border-white/5 rounded-2xl p-4 lg:p-6 flex items-center lg:flex-col text-left lg:text-center shadow-xl mb-4 lg:mb-6">
                            <div className="w-14 h-14 lg:w-24 lg:h-24 shrink-0 bg-gradient-to-br from-[#16a3b2] to-cyan-700 rounded-full flex items-center justify-center shadow-lg shadow-cyan-900/50 lg:mb-4">
                                <span className="text-lg lg:text-3xl font-bold text-white">{initials}</span>
                            </div>
                            <div className="flex-1 min-w-0 ml-4 lg:ml-0 lg:mt-0">
                                <h2 className="text-base lg:text-xl font-bold text-white w-full truncate">{displayName || 'PCPartsBuild'}</h2>
                                <div className="mt-2 inline-flex bg-green-500/10 border border-green-500/20 text-green-400 px-3 py-1 rounded-full text-[10px] lg:text-xs font-bold">
                                    Aktif Üye
                                </div>
                            </div>
                        </div>

                        <nav className="bg-[#111c22]/80 border border-white/5 rounded-2xl p-2 shadow-xl grid grid-cols-2 lg:grid-cols-1 gap-1">
                            {MENU_ITEMS.map((item) => {
                                const isActive = pathname === item.href;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        className={`flex items-center gap-2 lg:gap-3 px-2.5 lg:px-4 py-3 rounded-xl text-[11px] lg:text-sm font-bold transition-all ${isActive ? 'bg-[#16a3b2]/20 text-[#16a3b2]' : 'text-white/60 hover:bg-white/5 hover:text-white'}`}
                                    >
                                        <span className="material-symbols-outlined text-xl">{item.icon}</span>
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>
                    </aside>

                    {/* SAĞ İÇERİK */}
                    <div className="flex-1 w-full min-w-0">
                        {children}
                    </div>

                </div>
            </div>
        </main>
    );
}
