import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Calendar,
  ChevronDown,
  CreditCard,
  ExternalLink,
  FileText,
  Globe,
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
  const [openMenu, setOpenMenu] = useState<'about' | 'explore' | 'account' | null>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const isOwnerUser = Boolean(user && (isCmsOwner || isCmsOwnerEmail(user.email)));

  const subPath = location.pathname.replace(/^\/(en|sw)(?=\/|$)/, '') || '/';
  const isRouteActive = (target: string) =>
    subPath === target || (target !== '/' && subPath.startsWith(`${target}/`));
  const isAboutActive = ['/about', '/leadership', '/partners', '/contact'].some(isRouteActive);
  const isExploreActive = ['/news', '/opportunities', '/resources', '/community'].some(
    isRouteActive,
  );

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

  const handleSignOut = async () => {
    setOpenMenu(null);
    setMobileOpen(false);
    await signOut();
    navigate(localizedPath('/'), { replace: true });
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200 transition-colors">
      <div
        ref={navRef}
        className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6"
      >
        {/* Zone 1: Brand Wordmark */}
        <Link
          to={localizedPath('/')}
          aria-current={subPath === '/' ? 'page' : undefined}
          className="focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-md whitespace-nowrap shrink-0"
          aria-label={t.brandName}
        >
          <BrandMark logoUrl={settings.logoUrl} compact />
        </Link>

        {/* Zone 2: Unified Primary Navigation (Same public website for everyone, plus Admin quick links when signed in as Admin) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-5 text-sm font-medium text-[#172033]"
        >
          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'about' ? null : 'about')}
              aria-expanded={openMenu === 'about'}
              className={`inline-flex items-center gap-1 py-2 transition-colors whitespace-nowrap shrink-0 ${
                isAboutActive
                  ? 'text-[#2563EB] font-semibold'
                  : 'text-[#172033] hover:text-[#2563EB]'
              }`}
            >
              <span>{t.nav.about}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${openMenu === 'about' ? 'rotate-180' : ''}`}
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
                    { to: '/contact', label: t.nav.contact },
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
            to={localizedPath('/our-work')}
            aria-current={isRouteActive('/our-work') ? 'page' : undefined}
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isRouteActive('/our-work')
                ? 'text-[#2563EB] font-semibold underline underline-offset-4'
                : 'hover:text-[#2563EB] hover:underline underline-offset-4'
            }`}
          >
            {t.nav.ourWork}
          </Link>

          <Link
            to={localizedPath('/platform')}
            aria-current={isRouteActive('/platform') ? 'page' : undefined}
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isRouteActive('/platform')
                ? 'text-[#2563EB] font-semibold underline underline-offset-4'
                : 'hover:text-[#2563EB] hover:underline underline-offset-4'
            }`}
          >
            {t.nav.platform}
          </Link>

          <Link
            to={localizedPath('/events')}
            aria-current={isRouteActive('/events') ? 'page' : undefined}
            className={`py-2 transition-colors whitespace-nowrap shrink-0 ${
              isRouteActive('/events')
                ? 'text-[#2563EB] font-semibold underline underline-offset-4'
                : 'hover:text-[#2563EB] hover:underline underline-offset-4'
            }`}
          >
            {t.nav.events}
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setOpenMenu(openMenu === 'explore' ? null : 'explore')}
              aria-expanded={openMenu === 'explore'}
              className={`inline-flex items-center gap-1 py-2 transition-colors whitespace-nowrap shrink-0 ${
                isExploreActive
                  ? 'text-[#2563EB] font-semibold'
                  : 'text-[#172033] hover:text-[#2563EB]'
              }`}
            >
              <span>{t.nav.news}</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform duration-150 ${openMenu === 'explore' ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            <AnimatePresence>
              {openMenu === 'explore' && (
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

          {isOwnerUser && (
            <div className="flex items-center gap-1.5 pl-3 border-l border-slate-200">
              <Link
                to="/admin?section=pages"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#102B55] hover:bg-[#F4F7FB] hover:text-[#2563EB] whitespace-nowrap"
              >
                CMS
              </Link>
              <Link
                to="/admin?section=coupons"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#102B55] hover:bg-[#F4F7FB] hover:text-[#2563EB] whitespace-nowrap"
              >
                Coupons
              </Link>
              <Link
                to="/admin?section=events"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#102B55] hover:bg-[#F4F7FB] hover:text-[#2563EB] whitespace-nowrap"
              >
                Events Admin
              </Link>
              <Link
                to="/admin?section=payments"
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-[#102B55] hover:bg-[#F4F7FB] hover:text-[#2563EB] whitespace-nowrap"
              >
                Payments
              </Link>
            </div>
          )}
        </nav>

        {/* Zone 3: Language Toggle + Single Auth Entry / Account Menu + Mobile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleLocale}
            aria-label={locale === 'en' ? 'Switch language to Kiswahili' : 'Badilisha lugha kuwa Kiingereza'}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-3 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-200 rounded-lg hover:bg-[#F4F7FB] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
          >
            <Globe className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
            <span className="sm:hidden">{locale === 'en' ? 'SW' : 'EN'}</span>
            <span className="hidden sm:inline">{locale === 'en' ? 'EN · SW' : 'SW · EN'}</span>
          </button>

          {!user ? (
            <Link
              to={accountHref}
              aria-current={accountActive ? 'page' : undefined}
              className="inline-flex items-center justify-center px-3 sm:px-4 py-2 text-xs font-semibold text-white bg-[#2563EB] rounded-lg hover:bg-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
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
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 bg-white border border-[#2563EB]/30 rounded-lg hover:border-[#2563EB] transition-colors min-h-[40px] shrink-0"
              >
                <span className="w-6 h-6 rounded-md bg-[#102B55] text-white font-display text-[11px] font-bold flex items-center justify-center shrink-0">
                  {userInitials || 'MH'}
                </span>
                <span className="hidden sm:inline text-xs font-semibold text-[#102B55] max-w-[110px] truncate">
                  {displayName}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-[#2563EB] transition-transform duration-150 ${
                    openMenu === 'account' ? 'rotate-180' : ''
                  }`}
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
                        className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg font-semibold text-rose-700 hover:bg-rose-50"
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
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white border border-slate-200 text-[#102B55] hover:bg-[#F4F7FB] shrink-0"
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
            className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-4 max-h-[80vh] overflow-y-auto"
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
                        to="/admin?section=coupons"
                        className="px-3 py-2 text-xs font-semibold text-[#102B55] bg-white rounded-lg"
                      >
                        Coupons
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
                { label: t.nav.about, to: '/about' },
                { label: t.nav.leadership, to: '/leadership' },
                { label: t.nav.ourWork, to: '/our-work' },
                { label: t.nav.platform, to: '/platform' },
                { label: t.nav.events, to: '/events' },
                { label: t.nav.news, to: '/news' },
                { label: t.nav.opportunities, to: '/opportunities' },
                { label: t.nav.resources, to: '/resources' },
                { label: t.nav.partners, to: '/partners' },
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
