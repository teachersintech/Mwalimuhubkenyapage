import React, { useEffect } from 'react';
import { MotionConfig, motion, useReducedMotion } from 'motion/react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { Header } from './Header.tsx';
import { Footer } from './Footer.tsx';
import { ScrollProgressRail } from './ScrollProgressRail.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

interface LayoutProps {
  settings: SiteSettingsPublic;
  children: React.ReactNode;
}

export function Layout({ settings, children }: LayoutProps) {
  const location = useLocation();
  const { user, isPasswordRecovery } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const isAdminWorkspace =
    location.pathname === '/admin' || location.pathname.startsWith('/admin/');
  const isMemberWorkspace =
    Boolean(user) &&
    !isPasswordRecovery &&
    /^\/((en|sw)\/)?dashboard(\/|$)/.test(location.pathname);
  const hidePublicHeader = isAdminWorkspace;
  const hidePublicFooter = isAdminWorkspace || isMemberWorkspace;

  useEffect(() => {
    if (!location.hash) {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [location.pathname, location.search, location.hash]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-[#172033] overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-4 focus:py-2 focus:bg-[#102B55] focus:text-white focus:rounded-lg"
        >
          Skip to main content
        </a>

        {!hidePublicHeader && <ScrollProgressRail />}
        {!hidePublicHeader && <Header settings={settings} />}

        <motion.main
          id="main-content"
          key={isAdminWorkspace ? '/admin' : isMemberWorkspace ? '/dashboard' : location.pathname}
          initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          className="flex-1 w-full min-w-0"
        >
          {children}
        </motion.main>

        {!hidePublicFooter && <Footer settings={settings} />}
      </div>
    </MotionConfig>
  );
}
