import { Link } from 'react-router-dom';
import { ExternalLink, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../lib/supabase/config.ts';
import { trackEvent } from '../lib/analytics.ts';
import { NewsletterForm } from './NewsletterForm.tsx';
import { BrandMark } from './BrandMark.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

interface FooterProps {
  settings: SiteSettingsPublic;
}

export function Footer({ settings }: FooterProps) {
  const { locale, t, toggleLocale, localizedPath, pickText } = useLanguage();
  const { user, isCmsOwner } = useAuth();
  const currentYear = new Date().getFullYear();
  const infoEmail = OFFICIAL_EMAILS.info;
  const supportEmail = OFFICIAL_EMAILS.support;
  const locationText = pickText(settings.locationEn || '', settings.locationSw || '');
  const toolUrl = settings.externalPlatformUrl?.trim() || DEFAULT_MWALIMU_HUB_TOOL_URL;
  const openToolInNewTab = settings.externalPlatformOpenNewTab !== false;

  return (
    <footer className="bg-[#102B55] text-white border-t border-[#173A72]">
      <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-12 lg:py-16">
        {/* 5-Column Professional Footer */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 pb-10 border-b border-white/15">
          {/* Column 1: Brand */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-4">
            <BrandMark logoUrl={settings.logoUrl} tone="dark" />
            <p className="text-sm text-slate-200 leading-relaxed max-w-xs">
              {t.footer.summary}
            </p>
            {locationText && <p className="text-xs text-slate-300">{locationText}</p>}
          </div>

          {/* Column 2: Explore */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {t.footer.exploreHeading}
            </h3>
            <ul className="space-y-2 text-sm text-slate-200">
              <li>
                <Link to={localizedPath('/')} className="hover:text-white hover:underline">
                  {t.nav.home}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/about')} className="hover:text-white hover:underline">
                  {locale === 'sw' ? 'Kuhusu' : 'About'}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/platform')} className="hover:text-white hover:underline">
                  {locale === 'sw' ? 'Kuhusu Mwalimu Hub' : 'About Mwalimu Hub'}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/teachers-in-tech')} className="hover:text-white hover:underline">
                  {t.nav.teachersInTech}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/teachers-with-ideas')} className="hover:text-white hover:underline">
                  {t.nav.teachersWithIdeas}
                </Link>
              </li>
              <li>
                <a
                  href={toolUrl}
                  target={openToolInNewTab ? '_blank' : '_self'}
                  rel={openToolInNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'footer' })}
                  className="inline-flex items-center gap-1.5 text-cyan-300 hover:text-white hover:underline font-medium"
                >
                  <span>{locale === 'sw' ? 'Fungua Mwalimu Hub Tool' : 'Mwalimu Hub Tool'}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Learning & Resources */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {t.footer.learningHeading}
            </h3>
            <ul className="space-y-2 text-sm text-slate-200">
              <li>
                <Link to={localizedPath('/learning')} className="hover:text-white hover:underline">
                  {locale === 'sw' ? 'Kozi' : 'Courses'}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/events')} className="hover:text-white hover:underline">
                  {t.nav.events}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/news')} className="hover:text-white hover:underline">
                  {t.nav.news}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/resources')} className="hover:text-white hover:underline">
                  {locale === 'sw' ? 'Rasilimali za kujifunzia' : 'Learning resources'}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Contact */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {t.footer.contactHeading}
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-200 break-words">
              <li>
                <a
                  href={`mailto:${infoEmail}`}
                  onClick={() => trackEvent('contact_click', { source: 'footer_info_email' })}
                  className="inline-flex items-start gap-2 hover:text-white hover:underline text-xs sm:text-[13px]"
                >
                  <Mail className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="break-all">{infoEmail}</span>
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${supportEmail}`}
                  onClick={() => trackEvent('contact_click', { source: 'footer_support_email' })}
                  className="inline-flex items-start gap-2 hover:text-white hover:underline text-xs sm:text-[13px]"
                >
                  <Mail className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                  <span className="break-all">{supportEmail}</span>
                </a>
              </li>
              {settings.contactPhone && (
                <li className="text-xs text-slate-300 tabular-nums pt-1">
                  {settings.contactPhone}
                </li>
              )}
              <li>
                <Link
                  to={localizedPath('/contact')}
                  className="text-xs font-semibold text-cyan-300 hover:text-white hover:underline"
                >
                  {t.nav.contact}
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Newsletter */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-bold text-white">
              {t.footer.newsletterHeading}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">{t.footer.newsletterSub}</p>
            <NewsletterForm compact />
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>
              &copy; {currentYear} {t.footer.copyright}
            </span>
            <Link to={localizedPath('/legal/privacy')} className="hover:text-white underline-offset-2 hover:underline">
              {t.footer.legalLinks.privacy}
            </Link>
            <Link to={localizedPath('/legal/terms')} className="hover:text-white underline-offset-2 hover:underline">
              {t.footer.legalLinks.terms}
            </Link>
            <Link to={localizedPath('/legal/events-terms')} className="hover:text-white underline-offset-2 hover:underline">
              {t.footer.legalLinks.eventTerms}
            </Link>
            <Link to={localizedPath('/legal/refund-policy')} className="hover:text-white underline-offset-2 hover:underline">
              {t.footer.legalLinks.refunds}
            </Link>
            <Link to={localizedPath('/legal/cookies')} className="hover:text-white underline-offset-2 hover:underline">
              {t.footer.legalLinks.cookies}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Link
              to={localizedPath(user ? '/dashboard' : '/account')}
              className="hover:text-white hover:underline"
            >
              {user ? (locale === 'sw' ? 'Dashibodi' : 'Dashboard') : t.nav.account}
            </Link>
            {isCmsOwner && (
              <Link to="/verify-tickets" className="hover:text-white hover:underline">
                {locale === 'sw' ? 'Uhakiki wa Tiketi' : 'Ticket Check-In'}
              </Link>
            )}
            {(!user || isCmsOwner) && (
              <Link to="/admin" className="hover:text-white hover:underline">
                {t.nav.admin}
              </Link>
            )}
            <button
              type="button"
              onClick={toggleLocale}
              aria-label={locale === 'en' ? 'Switch language to Kiswahili' : 'Badilisha lugha kuwa Kiingereza'}
              className="px-2 py-1 border border-white/25 rounded text-[11px] font-bold uppercase tracking-wide text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              {locale === 'en' ? 'EN' : 'SW'}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
