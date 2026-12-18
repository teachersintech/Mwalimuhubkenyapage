import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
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
  const toolUrl = settings.externalPlatformUrl?.trim();
  const openToolNewTab = settings.externalPlatformOpenNewTab !== false;

  return (
    <footer className="bg-[#102B55] text-white border-t border-[#173A72]">
      <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-12 lg:py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-10 pb-10 border-b border-white/15">
          <div className="sm:col-span-2 lg:col-span-4 space-y-4">
            <BrandMark logoUrl={settings.logoUrl} tone="dark" />
            <p className="text-sm text-slate-200 leading-relaxed max-w-sm">
              {pickText(
                settings.supportMessageEn || t.footer.summary,
                settings.supportMessageSw || t.footer.summary,
              )}
            </p>
            <div className="pt-2 space-y-1 text-xs text-slate-300 break-words">
              <p>{pickText(settings.locationEn || '', settings.locationSw || '')}</p>
              <p>{settings.contactEmail}</p>
              <p className="tabular-nums">{settings.contactPhone}</p>
            </div>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {t.footer.exploreHeading}
            </h3>
            <ul className="space-y-2 text-sm text-slate-200">
              <li>
                <Link to={localizedPath('/about')} className="hover:text-white hover:underline">
                  {t.nav.about}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/leadership')} className="hover:text-white hover:underline">
                  {t.nav.leadership}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/our-work')} className="hover:text-white hover:underline">
                  {t.nav.ourWork}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/platform')} className="hover:text-white hover:underline">
                  {t.nav.platform}
                </Link>
              </li>
              {toolUrl && (
                <li>
                  <a
                    href={toolUrl}
                    target={openToolNewTab ? '_blank' : '_self'}
                    rel={openToolNewTab ? 'noopener noreferrer' : undefined}
                    className="text-cyan-300 hover:text-white hover:underline"
                  >
                    {t.sections.platformCta}
                  </a>
                </li>
              )}
              <li>
                <Link to={localizedPath('/partners')} className="hover:text-white hover:underline">
                  {t.nav.partners}
                </Link>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {t.footer.ecosystemHeading}
            </h3>
            <ul className="space-y-2 text-sm text-slate-200">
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
                <Link to={localizedPath('/opportunities')} className="hover:text-white hover:underline">
                  {t.nav.opportunities}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/resources')} className="hover:text-white hover:underline">
                  {t.nav.resources}
                </Link>
              </li>
              <li>
                <Link to={localizedPath('/community')} className="hover:text-white hover:underline">
                  {t.nav.community}
                </Link>
              </li>
            </ul>
          </div>

          <div className="sm:col-span-2 lg:col-span-4 space-y-4">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
              {t.sections.newsletterHeading}
            </h3>
            <NewsletterForm compact />
          </div>
        </div>

        <div className="pt-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 text-xs text-slate-300">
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
            <Link to={localizedPath('/contact')} className="hover:text-white hover:underline">
              {t.nav.contact}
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
