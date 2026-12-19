import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Calendar,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Tag,
  Ticket,
  UserCheck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useAuth } from '../context/AuthContext.tsx';
import { isCmsOwnerEmail } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { trackEvent } from '../lib/analytics.ts';
import { BrandMark } from './BrandMark.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

interface HeaderProps {
  settings: SiteSettingsPublic;
}

export function Header({ settings }: HeaderProps) {
  const { locale, t, toggleLocale, localizedPath } = useLanguage();
  const { user, profile, isCmsOwner, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const shouldReduceMotion = useReducedMotion();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openMenu, setOpenMenu] = useState<'about' | 'teachers' | 'news' | 'account' | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const isOwnerUser = Boolean(user && (isCmsOwner || isCmsOwnerEmail(user.email)));

  const subPath = location.pathname.replace(/^\/(en|sw)(?=\/|$)/, '') || '/';
  const isHome = subPath === '/';
  const isOverlay = isHome && !scrolled;
  const isRouteActive = (target: string) =>
    subPath === target || (target !== '/' && subPath.startsWith(`${target}/`));

  const isAboutActive = ['/about', '/leadership', '/partners', '/our-work'].some(isRouteActive);
  const isTeachersActive = ['/teachers-in-tech', '/teachers-with-ideas'].some(isRouteActive);
  const isNewsActive = ['/news', '/opportunities', '/resources', '/community'].some(isRouteActive);

  const accountHref = localizedPath(
    user ? (isOwnerUser ? '/admin' : '/dashboard') : '/account',
  );
  const accountActive = isRouteActive('/account') || isRouteActive('/dashboard');
  const toolUrl = settings.externalPlatformUrl?.trim();
  const openToolInNewTab = settings.externalPlatformOpenNewTab !== false;
  const isSw = locale === 'sw';

  const displayName =
    profile?.fullName || user?.email?.split('@')[0] || (isSw ? 'Mwanachama' : 'Member');
  const userInitials = (profile?.fullName || user?.email || 'MH')
    .split(/\s+|@/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  useEffect(() => {
    setMobileOpen(false);
    setOpenMenu(null);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleSignOut = async () => {
    setOpenMenu(null);
    setMobileOpen(false);
    await signOut();
    navigate(localizedPath('/'), { replace: true });
  };

  const navLinkClass = (active: boolean) =>
    `py-2 transition-colors whitespace-nowrap shrink-0 ${
      isOverlay
        ? active
          ? 'text-cyan-300 font-semibold underline underline-offset-4'
          : 'text-white/92 hover:text-cyan-300 hover:underline underline-offset-4'
        : active
          ? 'text-[#2563EB] font-semibold underline underline-offset-4'
          : 'text-[#172033] hover:text-[#2563EB] hover:underline underline-offset-4'
    }`;

  const dropdownTriggerClass = (active: boolean) =>
    `inline-flex items-center gap-1 py-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      isOverlay
        ? active
          ? 'text-cyan-300 font-semibold'
          : 'text-white/92 hover:text-cyan-300'
        : active
          ? 'text-[#2563EB] font-semibold'
          : 'text-[#172033] hover:text-[#2563EB]'
    }`;

  return (
    <header
      className={`${isHome ? 'fixed' : 'sticky'} top-0 inset-x-0 z-40 transition-all duration-300 ${
        isOverlay
          ? 'bg-[#07152B]/26 backdrop-blur-md border-b border-white/10'
          : 'bg-white/76 backdrop-blur-xl border-b border-slate-200/70 shadow-xs'
      }`}
    >
      <div
        ref={navRef}
        className="max-w-[1620px] w-full mx-auto px-4 sm:px-8 lg:px-8 xl:px-14 2xl:px-16 h-16 lg:h-[70px] flex items-center justify-between gap-3 lg:gap-6 xl:gap-10"
      >
        {/* Zone 1: Brand Wordmark */}
        <Link
          to={localizedPath('/')}
          aria-current={subPath === '/' ? 'page' : undefined}
          className="focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-md whitespace-nowrap shrink-0"
          aria-label={t.brandName}
        >
          <BrandMark logoUrl={settings.logoUrl} compact tone={isOverlay ? 'dark' : 'light'} />
        </Link>

        {/* Zone 2: Primary Navigation */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center lg:pl-4 xl:pl-10 gap-3.5 xl:gap-6 text-[13px] xl:text-sm font-medium"
        >
          <Link
            to={localizedPath('/')}
            aria-current={subPath === '/' ? 'page' : undefined}
            className={navLinkClass(subPath === '/')}
          >
            {t.nav.home}
          </Link>

          {/* About Us dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'about' ? null : 'about')}
              aria-expanded={openMenu === 'about'}
              className={dropdownTriggerClass(isAboutActive)}
            >
              <span>{t.nav.about}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${openMenu === 'about' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {openMenu === 'about' && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50"
                >
                  {[
                    { to: '/about', label: t.nav.about },
                    { to: '/leadership', label: t.nav.leadership },
                    { to: '/partners', label: t.nav.partners },
                    { to: '/our-work', label: t.nav.ourWork },
                  ].map((item) => {
                    const active = isRouteActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={localizedPath(item.to)}
                        aria-current={active ? 'page' : undefined}
                        className={`block px-4 py-2.5 text-sm transition-colors ${
                          active
                            ? 'bg-[#F4F7FB] text-[#2563EB] font-semibold'
                            : 'text-[#172033] hover:bg-[#F4F7FB] hover:text-[#2563EB]'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            to={localizedPath('/platform')}
            aria-current={isRouteActive('/platform') ? 'page' : undefined}
            className={navLinkClass(isRouteActive('/platform'))}
          >
            {t.nav.products}
          </Link>

          {/* Teachers in Tech dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'teachers' ? null : 'teachers')}
              aria-expanded={openMenu === 'teachers'}
              className={dropdownTriggerClass(isTeachersActive)}
            >
              <span>{t.nav.teachersInTech}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${openMenu === 'teachers' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {openMenu === 'teachers' && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute left-0 top-full mt-2 w-60 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50"
                >
                  {[
                    { to: '/teachers-in-tech', label: t.nav.teachersInTech },
                    { to: '/teachers-with-ideas', label: t.nav.teachersWithIdeas },
                  ].map((item) => {
                    const active = isRouteActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={localizedPath(item.to)}
                        aria-current={active ? 'page' : undefined}
                        className={`block px-4 py-2.5 text-sm transition-colors ${
                          active
                            ? 'bg-[#F4F7FB] text-[#2563EB] font-semibold'
                            : 'text-[#172033] hover:bg-[#F4F7FB] hover:text-[#2563EB]'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            to={localizedPath('/learning')}
            aria-current={isRouteActive('/learning') ? 'page' : undefined}
            className={navLinkClass(isRouteActive('/learning'))}
          >
            {t.nav.learning}
          </Link>

          <Link
            to={localizedPath('/events')}
            aria-current={isRouteActive('/events') ? 'page' : undefined}
            className={navLinkClass(isRouteActive('/events'))}
          >
            {t.nav.events}
          </Link>

          {/* News & Insights dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'news' ? null : 'news')}
              aria-expanded={openMenu === 'news'}
              className={dropdownTriggerClass(isNewsActive)}
            >
              <span>{t.nav.news}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${openMenu === 'news' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {openMenu === 'news' && (
                <motion.div
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-2 w-56 bg-white border border-slate-200 rounded-xl shadow-lg py-2 z-50"
                >
                  {[
                    { to: '/news', label: t.nav.news },
                    { to: '/opportunities', label: t.nav.opportunities },
                    { to: '/resources', label: t.nav.resources },
                    { to: '/community', label: t.nav.community },
                  ].map((item) => {
                    const active = isRouteActive(item.to);
                    return (
                      <Link
                        key={item.to}
                        to={localizedPath(item.to)}
                        aria-current={active ? 'page' : undefined}
                        className={`block px-4 py-2.5 text-sm transition-colors ${
                          active
                            ? 'bg-[#F4F7FB] text-[#2563EB] font-semibold'
                            : 'text-[#172033] hover:bg-[#F4F7FB] hover:text-[#2563EB]'
                        }`}
                      >
                        {item.label}
                      </Link>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Link
            to={localizedPath('/contact')}
            aria-current={isRouteActive('/contact') ? 'page' : undefined}
            className={navLinkClass(isRouteActive('/contact'))}
          >
            {t.nav.contact}
          </Link>
        </nav>

        {/* Zone 3: Language Toggle + Auth Entry / Account Menu + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === 'en' ? 'Switch language to Kiswahili' : 'Badilisha lugha kuwa Kiingereza'}
            title={locale === 'en' ? 'Translate to Kiswahili (SW)' : 'Translate to English (EN)'}
            className={`inline-flex items-center justify-center px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-transparent border rounded-md transition-colors whitespace-nowrap shrink-0 h-8 min-w-[38px] cursor-pointer ${
              isOverlay
                ? 'text-white border-white/35 hover:border-cyan-300 hover:text-cyan-300'
                : 'text-[#102B55] border-slate-300 hover:border-[#2563EB] hover:text-[#2563EB]'
            }`}
          >
            {locale === 'en' ? 'EN' : 'SW'}
          </button>

          {!user ? (
            <Link
              to={accountHref}
              aria-current={accountActive ? 'page' : undefined}
              className={`inline-flex items-center justify-center px-3 sm:px-3.5 py-2 text-xs rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[38px] ${
                isOverlay
                  ? 'font-bold text-[#07152B] bg-[#06B6D4] hover:bg-cyan-300'
                  : 'font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8]'
              }`}
            >
              {t.nav.account}
            </Link>
          ) : (
            <div className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === 'account' ? null : 'account')}
                aria-expanded={openMenu === 'account'}
                aria-label={isSw ? 'Menyu ya akaunti' : 'Account workspace menu'}
                className={`inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 border rounded-lg transition-colors min-h-[38px] shrink-0 cursor-pointer ${
                  isOverlay
                    ? 'bg-white/15 border-white/30 text-white hover:bg-white/25'
                    : 'bg-white/90 border-[#2563EB]/30 hover:border-[#2563EB]'
                }`}
              >
                <span className="w-6 h-6 rounded-md bg-[#102B55] text-white font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                  {userInitials || 'MH'}
                </span>
                <span
                  className={`hidden 2xl:inline text-xs font-semibold max-w-[110px] truncate ${
                    isOverlay ? 'text-white' : 'text-[#102B55]'
                  }`}
                >
                  {displayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-150 ${
                    isOverlay ? 'text-cyan-300' : 'text-[#2563EB]'
                  } ${openMenu === 'account' ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {openMenu === 'account' && (
                  <motion.div
                    initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-lg p-3 space-y-2 z-50 text-xs"
                  >
                    <div className="px-2 py-1.5 border-b border-slate-100 space-y-0.5">
                      <p className="font-semibold text-[#102B55] truncate">{displayName}</p>
                      <p className="text-[#64748B] truncate">{user.email}</p>
                      <p className="text-[11px] font-semibold text-[#2563EB]">
                        {isOwnerUser
                          ? isSw
                            ? 'Msimamizi Mkuu (Admin)'
                            : 'Administrator'
                          : isSw
                            ? 'Mwanachama (Member)'
                            : 'Member'}
                      </p>
                    </div>

                    {isOwnerUser ? (
                      <>
                        <Link
                          to="/admin"
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-semibold text-white bg-[#102B55] hover:bg-[#173A72]"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" aria-hidden="true" />
                          <span>{isSw ? 'Dashibodi ya Utawala' : 'Admin Dashboard'}</span>
                        </Link>
                        <Link
                          to="/admin?section=pages"
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>CMS Content</span>
                        </Link>
                        <Link
                          to="/admin?section=courses"
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <BookOpen className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>Sharp Minds Courses</span>
                        </Link>
                        <Link
                          to="/admin?section=events"
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <Calendar className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>Events & Ticketing</span>
                        </Link>
                        <Link
                          to="/admin?section=coupons"
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <Tag className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>Coupons</span>
                        </Link>
                        <Link
                          to="/admin?section=payments"
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>Payments</span>
                        </Link>
                      </>
                    ) : (
                      <>
                        <Link
                          to={localizedPath('/dashboard')}
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-semibold text-[#102B55] hover:bg-[#F4F7FB]"
                        >
                          <LayoutDashboard className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>{isSw ? 'Dashibodi Yangu' : 'My Dashboard'}</span>
                        </Link>
                        <Link
                          to={localizedPath('/events')}
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <Calendar className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                          <span>{isSw ? 'Nunua Tiketi za Matukio' : 'Buy Event Tickets'}</span>
                        </Link>
                        <Link
                          to={localizedPath('/dashboard/tickets')}
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <Ticket className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>{isSw ? 'Tiketi Zangu' : 'My Tickets'}</span>
                        </Link>
                        <Link
                          to={localizedPath('/dashboard/profile')}
                          className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                        >
                          <UserCheck className="w-3.5 h-3.5 text-[#64748B]" aria-hidden="true" />
                          <span>{isSw ? 'Wasifu na Usalama' : 'Profile & Security'}</span>
                        </Link>
                      </>
                    )}

                    {toolUrl ? (
                      <a
                        href={toolUrl}
                        target={openToolInNewTab ? '_blank' : undefined}
                        rel={openToolInNewTab ? 'noopener noreferrer' : undefined}
                        onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'header_menu' })}
                        className="flex items-center justify-between gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#102B55] bg-[#F4F7FB] hover:bg-blue-50"
                      >
                        <span>{t.nav.platform}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        to={localizedPath('/platform')}
                        className="flex items-center gap-2 w-full px-2.5 py-2 rounded-lg font-medium text-[#172033] hover:bg-[#F4F7FB]"
                      >
                        <span>{t.nav.platform}</span>
                      </Link>
                    )}

                    <div className="pt-1 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() => void handleSignOut()}
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg font-semibold text-rose-700 hover:bg-rose-50 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{isSw ? 'Toka' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className={`lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 transition-colors ${
              isOverlay
                ? 'bg-white/12 border-white/25 text-white hover:bg-white/22'
                : 'bg-white border-slate-200 text-[#102B55] hover:bg-[#F4F7FB]'
            }`}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            aria-label="Mobile Navigation"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-4 max-h-[82vh] overflow-y-auto"
          >
            {user && (
              <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-3 space-y-1.5">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                  {isOwnerUser ? 'Admin' : isSw ? 'Mwanachama' : 'Member'} · {displayName}
                </p>
                {isOwnerUser ? (
                  <>
                    <Link
                      to="/admin"
                      className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-white bg-[#102B55] rounded-lg min-h-[44px]"
                    >
                      <ShieldCheck className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                      <span>Admin Dashboard</span>
                    </Link>
                    <div className="grid grid-cols-2 gap-1.5">
                      <Link
                        to="/admin?section=pages"
                        className="px-3 py-2 text-xs font-semibold text-[#102B55] bg-white rounded-lg"
                      >
                        CMS Content
                      </Link>
                      <Link
                        to="/admin?section=courses"
                        className="px-3 py-2 text-xs font-semibold text-[#102B55] bg-white rounded-lg"
                      >
                        Courses
                      </Link>
                      <Link
                        to="/admin?section=events"
                        className="px-3 py-2 text-xs font-semibold text-[#102B55] bg-white rounded-lg"
                      >
                        Events
                      </Link>
                      <Link
                        to="/admin?section=payments"
                        className="px-3 py-2 text-xs font-semibold text-[#102B55] bg-white rounded-lg"
                      >
                        Payments
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <Link
                      to={localizedPath('/dashboard')}
                      className="flex items-center gap-2 px-3 py-2.5 text-sm font-semibold text-[#102B55] bg-white rounded-lg min-h-[44px]"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                      <span>{isSw ? 'Dashibodi Yangu' : 'My Dashboard'}</span>
                    </Link>
                    <Link
                      to={localizedPath('/dashboard/tickets')}
                      className="flex items-center gap-2 px-3 py-2.5 text-sm font-medium text-[#172033] hover:bg-white rounded-lg min-h-[44px]"
                    >
                      <Ticket className="w-4 h-4 text-[#64748B]" aria-hidden="true" />
                      <span>{isSw ? 'Tiketi Zangu' : 'My Tickets'}</span>
                    </Link>
                  </>
                )}
              </div>
            )}

            <div className="space-y-1">
              {[
                { label: t.nav.home, to: '/' },
                { label: t.nav.about, to: '/about' },
                { label: t.nav.leadership, to: '/leadership' },
                { label: t.nav.partners, to: '/partners' },
                { label: `${t.nav.products} (${t.nav.platform})`, to: '/platform' },
                { label: t.nav.teachersInTech, to: '/teachers-in-tech' },
                { label: t.nav.teachersWithIdeas, to: '/teachers-with-ideas' },
                { label: t.nav.learning, to: '/learning' },
                { label: t.nav.events, to: '/events' },
                { label: t.nav.news, to: '/news' },
                { label: t.nav.opportunities, to: '/opportunities' },
                { label: t.nav.resources, to: '/resources' },
                { label: t.nav.community, to: '/community' },
                { label: t.nav.contact, to: '/contact' },
              ].map((item) => {
                const active = isRouteActive(item.to);
                return (
                  <Link
                    key={item.to}
                    to={localizedPath(item.to)}
                    aria-current={active ? 'page' : undefined}
                    className={`block px-3 py-2.5 text-sm rounded-lg min-h-[44px] transition-colors ${
                      active
                        ? 'bg-[#F4F7FB] text-[#2563EB] font-semibold'
                        : 'font-medium text-[#172033] hover:bg-[#F4F7FB] hover:text-[#2563EB]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            {!user ? (
              <Link
                to={localizedPath('/account')}
                className="block w-full text-center px-4 py-3 text-sm font-semibold text-white bg-[#2563EB] rounded-lg min-h-[44px]"
              >
                {t.nav.account}
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg min-h-[44px]"
              >
                <LogOut className="w-4 h-4" aria-hidden="true" />
                <span>{isSw ? 'Toka' : 'Sign Out'}</span>
              </button>
            )}
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
