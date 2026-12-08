"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { translations } from '@/lib/translations';
import { useStoredValue } from '@/lib/useStoredValue';
import Swal from 'sweetalert2';

const NAV_ITEMS = [
  { href: '/pts', labelKey: 'nav-wizard', descKey: 'nav-wizard-desc', icon: 'build' },
  { href: '/puk', labelKey: 'nav-compatibility', descKey: 'nav-compatibility-desc', icon: 'fact_check' },
  { href: '/pbg', labelKey: 'nav-info', descKey: 'nav-info-desc', icon: 'menu_book' }
];

export default function Navbar() {
  const pathname = usePathname();
  const lang = useStoredValue('lang', 'tr');
  const user = useStoredValue('loggedInUser', '') || null;
  const [scrollY, setScrollY] = useState(0);
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const [isLangDropdownOpen, setIsLangDropdownOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrollY(window.scrollY);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Keep the mobile bar at a constant height so sticky page toolbars align under it
  useEffect(() => {
    const mediaQuery = window.matchMedia('(max-width: 1023px)');
    const updateViewport = () => setIsMobileViewport(mediaQuery.matches);
    updateViewport();
    mediaQuery.addEventListener('change', updateViewport);

    const desktopQuery = window.matchMedia('(min-width: 1024px)');
    const closeOnDesktop = () => {
      if (desktopQuery.matches) setIsMobileMenuOpen(false);
    };
    desktopQuery.addEventListener('change', closeOnDesktop);

    return () => {
      mediaQuery.removeEventListener('change', updateViewport);
      desktopQuery.removeEventListener('change', closeOnDesktop);
    };
  }, []);

  // Lock page scroll while the mobile drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isMobileMenuOpen]);

  // Close dropdowns when clicking outside of them
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!event.target.closest('.navbar-dropdown')) {
        setIsProfileDropdownOpen(false);
        setIsLangDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Calculate dynamic styles based on scroll depth (0 to 200px)
  const scrollProgress = Math.min(scrollY / 200, 1);
  const navOpacity = 0.3 + (scrollProgress * 0.65); // 0.3 to 0.95
  const navBlur = 4 + (scrollProgress * 12); // backdrop-blur-sm (4px) to backdrop-blur-lg (16px)
  const navPadding = isMobileViewport ? 12 : 20 - (scrollProgress * 8); // 20px (py-5) to 12px (py-3)
  const navBorderColor = `rgba(255, 255, 255, ${0.02 + (scrollProgress * 0.08)})`; // thin to 0.1 opacity
  const navShadowOpacity = scrollProgress * 0.4; // subtle shadow fade in

  const navStyle = {
    backgroundColor: `rgba(13, 17, 23, ${navOpacity})`,
    backdropFilter: `blur(${navBlur}px)`,
    WebkitBackdropFilter: `blur(${navBlur}px)`,
    paddingTop: `${navPadding}px`,
    paddingBottom: `${navPadding}px`,
    borderColor: navBorderColor,
    boxShadow: `0 10px 30px -10px rgba(0, 0, 0, ${navShadowOpacity})`,
    transition: 'background-color 0.3s ease, padding 0.3s ease, backdrop-filter 0.3s ease'
  };

  const toggleLang = (targetLang) => {
    localStorage.setItem('lang', targetLang);
    setIsLangDropdownOpen(false);
    window.dispatchEvent(new Event('storage'));
    window.location.reload();
  };

  const handleLogout = (e) => {
    e.preventDefault();
    setIsMobileMenuOpen(false);
    Swal.fire({
      title: lang === 'tr' ? 'Oturum Kapatılıyor' : 'Logging Out',
      text: lang === 'tr' ? 'Güvenli bir şekilde çıkış yapılıyor...' : 'Logging out securely...',
      icon: 'info',
      background: '#0d1117',
      color: '#fff',
      showConfirmButton: false,
      timer: 1000
    }).then(() => {
      localStorage.removeItem('token');
      localStorage.removeItem('loggedInUser');
      localStorage.removeItem('userId');
      window.location.reload();
    });
  };

  const t = translations[lang];

  return (
    <>
      <nav className="fixed top-0 left-0 right-0 z-[100] border-b" style={navStyle}>
        <div className="container mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-3">

          {/* Logo */}
          <div className="flex items-center shrink-0">
            <Link href="/" className="flex items-center gap-2 group transition-opacity hover:opacity-90">
              <img
                src="/Images/logo.webp"
                alt="PCPartsBuild"
                className="h-9 lg:h-10 w-auto object-contain"
              />
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex items-center gap-10">
            {NAV_ITEMS.map((link) => {
              const isActive = pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`relative text-xs font-bold transition-all hover:text-primary group ${isActive ? 'text-primary' : 'text-white/50'}`}
                >
                  {t[link.labelKey]}
                  <span className={`absolute -bottom-2 left-0 h-0.5 bg-primary transition-all group-hover:w-full ${isActive ? 'w-full' : 'w-0'}`}></span>
                </Link>
              );
            })}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 sm:gap-4">

            {/* Lang Selector */}
            <div className="relative navbar-dropdown">
              <button
                onClick={() => setIsLangDropdownOpen(!isLangDropdownOpen)}
                className="w-10 h-10 flex items-center justify-center rounded-lg border border-white/5 text-white/40 hover:text-white hover:bg-white/5 transition-all text-xs font-bold"
                aria-label="Change language"
              >
                {lang.toUpperCase()}
              </button>
              <AnimatePresence>
                {isLangDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 5 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 5 }}
                    transition={{ duration: 0.2 }}
                    className="absolute right-0 top-full mt-3 w-32 bg-card-darker border border-white/10 rounded-lg shadow-2xl overflow-hidden z-[110]"
                  >
                    <button onClick={() => toggleLang('tr')} className={`w-full px-4 py-3 text-left text-xs font-bold hover:bg-primary hover:text-white transition-colors ${lang === 'tr' ? 'text-primary' : 'text-white/60'}`}>Türkçe</button>
                    <button onClick={() => toggleLang('en')} className={`w-full px-4 py-3 text-left text-xs font-bold hover:bg-primary hover:text-white transition-colors ${lang === 'en' ? 'text-primary' : 'text-white/60'}`}>English</button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Desktop User Status */}
            {!user ? (
              <div className="hidden md:flex items-center gap-4">
                <Link href="/giris" className="text-xs font-bold text-white/40 hover:text-white transition-colors">
                  {t["auth-login"]}
                </Link>
                <Link href="/kaydol" className="h-10 px-6 flex items-center justify-center bg-primary text-white text-xs font-bold rounded-md transition-all hover:brightness-110 active:scale-95 shadow-lg shadow-primary/10">
                  {t["auth-signup"]}
                </Link>
              </div>
            ) : (
              <div className="relative hidden md:block navbar-dropdown">
                <button
                  onClick={() => setIsProfileDropdownOpen(!isProfileDropdownOpen)}
                  className="flex items-center gap-3 h-10 px-4 rounded-md border border-white/10 text-white hover:bg-white/5 transition-all active:scale-95"
                >
                  <span className="material-symbols-outlined text-xl">account_circle</span>
                  <span className="hidden lg:block text-xs font-bold max-w-[80px] truncate">{user}</span>
                  <span className="material-symbols-outlined text-xs opacity-40">expand_more</span>
                </button>

                <AnimatePresence>
                  {isProfileDropdownOpen && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.95, y: 5 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.95, y: 5 }}
                      transition={{ duration: 0.2 }}
                      className="absolute right-0 top-full mt-3 w-56 bg-card-darker border border-white/10 rounded-lg shadow-2xl overflow-hidden"
                    >
                      <div className="px-5 py-4 border-b border-white/5 bg-white/2">
                        <p className="text-[10px] font-bold text-primary mb-1 opacity-60">{t["auth-welcome"]}</p>
                        <p className="text-xs font-bold text-white truncate">{user}</p>
                      </div>
                      <div className="p-1">
                        <Link href="/hesabim" onClick={() => setIsProfileDropdownOpen(false)} className="flex items-center gap-4 px-4 py-3 text-xs font-bold text-white/60 hover:text-white hover:bg-white/5 transition-all">
                          <span className="material-symbols-outlined text-lg">settings</span>
                          {t["nav-profile"]}
                        </Link>
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-4 w-full px-4 py-3 text-xs font-bold text-red-500/60 hover:text-white hover:bg-red-500 transition-all"
                        >
                          <span className="material-symbols-outlined text-lg">logout</span>
                          {t["auth-logout"]}
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}

            {/* Mobile Menu Btn */}
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden w-10 h-10 flex items-center justify-center rounded-lg border border-white/10 text-white transition-all active:scale-95"
              aria-label={t["nav-menu"]}
              aria-expanded={isMobileMenuOpen}
            >
              <span className="material-symbols-outlined text-2xl">menu</span>
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <>
            <motion.button
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsMobileMenuOpen(false)}
              aria-label={t["action-close"]}
              className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="fixed top-0 right-0 bottom-0 z-[130] w-[86%] max-w-sm bg-[#0b1117] border-l border-white/10 shadow-2xl flex flex-col lg:hidden"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-white/5">
                <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="flex items-center gap-2">
                  <img src="/Images/logo.webp" alt="PCPartsBuild" className="h-9 w-auto object-contain" />
                </Link>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-10 h-10 flex items-center justify-center rounded-lg border border-white/10 text-white active:scale-95 transition-all"
                  aria-label={t["action-close"]}
                >
                  <span className="material-symbols-outlined text-xl">close</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto custom-scrollbar px-4 py-5">
                <p className="px-2 mb-3 text-[10px] font-bold text-white/30">{t["nav-menu"]}</p>
                <div className="flex flex-col gap-2">
                  <Link
                    href="/"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className={`flex items-center gap-4 p-3.5 rounded-2xl border transition-all active:scale-[0.98] ${pathname === '/' ? 'bg-primary/15 border-primary/30 text-primary' : 'bg-white/[0.03] border-white/5 text-white hover:bg-white/[0.06]'}`}
                  >
                    <span className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined">home</span>
                    </span>
                    <span className="flex-grow min-w-0">
                      <span className="block text-sm font-bold">{t["nav-home"]}</span>
                      <span className="block text-[10px] font-medium text-white/40 truncate">PCPartsBuild</span>
                    </span>
                    <span className="material-symbols-outlined text-white/20">chevron_right</span>
                  </Link>

                  {NAV_ITEMS.map((link) => {
                    const isActive = pathname.startsWith(link.href);
                    return (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setIsMobileMenuOpen(false)}
                        className={`flex items-center gap-4 p-3.5 rounded-2xl border transition-all active:scale-[0.98] ${isActive ? 'bg-primary/15 border-primary/30 text-primary' : 'bg-white/[0.03] border-white/5 text-white hover:bg-white/[0.06]'}`}
                      >
                        <span className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <span className="material-symbols-outlined">{link.icon}</span>
                        </span>
                        <span className="flex-grow min-w-0">
                          <span className="block text-sm font-bold">{t[link.labelKey]}</span>
                          <span className="block text-[10px] font-medium text-white/40 leading-snug">{t[link.descKey]}</span>
                        </span>
                        <span className="material-symbols-outlined text-white/20">chevron_right</span>
                      </Link>
                    );
                  })}
                </div>

                <p className="px-2 mt-7 mb-3 text-[10px] font-bold text-white/30">{lang === 'tr' ? 'Dil' : 'Language'}</p>
                <div className="grid grid-cols-2 gap-2">
                  <button onClick={() => toggleLang('tr')} className={`py-3 rounded-xl font-bold text-xs border transition-all ${lang === 'tr' ? 'bg-primary border-primary text-white' : 'border-white/10 text-white/40'}`}>Türkçe</button>
                  <button onClick={() => toggleLang('en')} className={`py-3 rounded-xl font-bold text-xs border transition-all ${lang === 'en' ? 'bg-primary border-primary text-white' : 'border-white/10 text-white/40'}`}>English</button>
                </div>
              </div>

              <div className="p-4 border-t border-white/5 bg-white/[0.02] pb-[calc(1rem+env(safe-area-inset-bottom))]">
                {!user ? (
                  <div className="grid grid-cols-2 gap-2">
                    <Link href="/giris" onClick={() => setIsMobileMenuOpen(false)} className="h-12 flex items-center justify-center rounded-xl border border-white/10 text-white text-xs font-bold active:scale-95 transition-all">
                      {t["auth-login"]}
                    </Link>
                    <Link href="/kaydol" onClick={() => setIsMobileMenuOpen(false)} className="h-12 flex items-center justify-center rounded-xl bg-primary text-white text-xs font-bold active:scale-95 transition-all">
                      {t["auth-signup"]}
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="flex items-center gap-3 px-2 py-2">
                      <span className="w-10 h-10 rounded-full bg-primary/15 text-primary flex items-center justify-center">
                        <span className="material-symbols-outlined">account_circle</span>
                      </span>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold text-primary opacity-70">{t["auth-welcome"]}</p>
                        <p className="text-sm font-bold text-white truncate">{user}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Link href="/hesabim" onClick={() => setIsMobileMenuOpen(false)} className="h-12 flex items-center justify-center gap-2 rounded-xl border border-white/10 text-white text-xs font-bold active:scale-95 transition-all">
                        <span className="material-symbols-outlined text-lg">settings</span>
                        {t["nav-profile"]}
                      </Link>
                      <button onClick={handleLogout} className="h-12 flex items-center justify-center gap-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs font-bold active:scale-95 transition-all">
                        <span className="material-symbols-outlined text-lg">logout</span>
                        {t["auth-logout"]}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
