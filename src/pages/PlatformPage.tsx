import { Link } from 'react-router-dom';
import { ExternalLink, Check, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isAdminRole } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

export function PlatformPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, localizedPath } = useLanguage();
  const { roles } = useAuth();
  const isAdmin = isAdminRole(roles);
  usePageSeo(t.meta.platformTitle, t.sections.platformSub);

  const externalUrl = settings.externalPlatformUrl?.trim();
  const openNewTab = settings.externalPlatformOpenNewTab !== false;

  const capabilities =
    locale === 'sw'
      ? [
          'Rekodi kamili za wanafunzi, usajili na maelezo ya walimu',
          'Ufuatiliaji wa mahudhurio ya kila siku na ratiba za masomo',
          'Rekodi za tathmini za CBC, alama na ripoti za matokeo ya kitaaluma',
          'Usimamizi wa rekodi za taasisi na mawasiliano salama ya shule',
        ]
      : [
          'Comprehensive student, enrolment, and staff records management',
          'Daily learner and faculty attendance tracking with term timetables',
          'CBC assessment recording, grading, and institutional report cards',
          'Dedicated sign-in workspace for school administrators, teachers, and bursars',
        ];

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {t.nav.platform}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55] text-balance">
              {t.sections.platformHeading}
            </h1>
            <p className="text-base text-[#64748B] leading-relaxed">{t.sections.platformSub}</p>

            <ul className="space-y-3 pt-2">
              {capabilities.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-sm text-[#172033]">
                  <Check className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="pt-4 flex flex-wrap items-center gap-4">
              {externalUrl ? (
                <a
                  href={externalUrl}
                  target={openNewTab ? '_blank' : '_self'}
                  rel={openNewTab ? 'noopener noreferrer' : undefined}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors min-h-[44px]"
                >
                  <span>{t.sections.platformCta}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <Link
                  to={localizedPath('/contact')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors min-h-[44px]"
                >
                  <span>
                    {locale === 'sw'
                      ? 'Omba Kiungo au Onyesho la Taasisi'
                      : 'Request Mwalimu Hub Tool Access'}
                  </span>
                </Link>
              )}
              {isAdmin && (
                <Link
                  to="/admin?section=settings"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border border-slate-300 text-xs font-semibold text-[#102B55] rounded-lg hover:bg-white min-h-[44px]"
                >
                  <Settings className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>{externalUrl ? 'Edit Tool Sign-In URL' : 'Link Tool Sign-In URL in Admin'}</span>
                </Link>
              )}
            </div>
            <p className="text-xs text-[#64748B]">{t.sections.platformUrlNote}</p>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <SafeImage
                src={GENERATED_MEDIA.academicPlatform}
                alt={t.sections.platformHeading}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
