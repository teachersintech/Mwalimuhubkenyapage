import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, ExternalLink, Settings } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.tsx';
import { isAdminRole } from '../../lib/supabase/auth.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../../lib/supabase/config.ts';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import { trackEvent } from '../../lib/analytics.ts';
import type { SiteSettingsPublic } from '../../types/database.ts';

interface MwalimuHubToolCardProps {
  settings: SiteSettingsPublic;
}

export function MwalimuHubToolCard({ settings }: MwalimuHubToolCardProps) {
  const { locale, t, localizedPath } = useLanguage();
  const { roles } = useAuth();
  const isAdmin = isAdminRole(roles);
  const isSw = locale === 'sw';
  const toolUrl = settings.externalPlatformUrl?.trim() || DEFAULT_MWALIMU_HUB_TOOL_URL;
  const openNewTab = settings.externalPlatformOpenNewTab !== false;

  const features = isSw
    ? [
        'Rekodi za wanafunzi, uandikishaji na walimu',
        'Daftari la mahudhurio na ratiba za shule',
        'Alama za tathmini za CBC na kadi za ripoti',
        'Usimamizi wa rekodi za taasisi na mengineyo',
      ]
    : [
        'Learner admission & staff records',
        'Attendance registers & term timetables',
        'CBC assessments & report cards',
        'Institutional administration & more',
      ];

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
      <div className="space-y-3 max-w-2xl">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          <ClipboardList className="w-4 h-4" aria-hidden="true" />
          <span>{t.nav.platform}</span>
        </div>

        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
          {isSw
            ? 'Mwalimu Hub Tool — Programu ya Kusimamia Rekodi za Shule'
            : 'Mwalimu Hub Tool — School Records & Academic Management App'}
        </h3>

        <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
          {isSw
            ? 'Zana maalum ya kidijitali kwa shule zinazosimamia rekodi za wanafunzi na walimu, mahudhurio ya kila siku, tathmini za kitaaluma, ratiba, na shughuli za kiutawala katika sehemu moja salama.'
            : 'A dedicated school operations application built to manage student and staff records, daily attendance, academic assessments, timetables, fee tracking, and institutional reporting—all through its own secure sign-in workspace.'}
        </p>

        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 pt-1 text-xs font-medium text-[#172033]">
          {features.map((feat) => (
            <li key={feat} className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] shrink-0" aria-hidden="true" />
              <span>{feat}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
        {toolUrl ? (
          <a
            href={toolUrl}
            target={openNewTab ? '_blank' : '_self'}
            rel={openNewTab ? 'noopener noreferrer' : undefined}
            onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'tool_card' })}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors whitespace-nowrap"
          >
            <span>
              {isSw ? 'Ingia / Fungua Mwalimu Hub Tool' : 'Open Mwalimu Hub Tool (Sign In)'}
            </span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        ) : (
          <Link
            to={localizedPath('/platform')}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors whitespace-nowrap"
          >
            <span>
              {isSw ? 'Fungua Mwalimu Hub Tool' : 'Open Mwalimu Hub Tool'}
            </span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        )}

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <Link
            to={localizedPath('/platform')}
            className="font-semibold text-[#2563EB] hover:underline"
          >
            {isSw ? 'Maelezo zaidi kuhusu programu' : 'View tool details'}
          </Link>
          {isAdmin && (
            <Link
              to="/admin?section=settings"
              className="inline-flex items-center gap-1 font-semibold text-[#64748B] hover:text-[#102B55]"
            >
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{toolUrl ? 'Update Tool Link' : 'Link Sign-In URL'}</span>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
