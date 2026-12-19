import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink, Check, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isAdminRole } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { trackEvent } from '../lib/analytics.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

export function PlatformPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, localizedPath } = useLanguage();
  const { roles } = useAuth();
  const isAdmin = isAdminRole(roles);
  const isSw = locale === 'sw';

  const softwareJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Mwalimu Hub',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      description: t.sections.platformSub,
      creator: {
        '@type': 'Organization',
        name: 'Hart Technologies',
      },
      url: settings.externalPlatformUrl?.trim() || undefined,
    }),
    [t.sections.platformSub, settings.externalPlatformUrl],
  );

  usePageSeo(t.meta.platformTitle, t.sections.platformSub, softwareJsonLd, {
    ogImage: GENERATED_MEDIA.academicPlatform,
  });

  const externalUrl = settings.externalPlatformUrl?.trim();
  const openNewTab = settings.externalPlatformOpenNewTab !== false;

  const capabilities = isSw
    ? [
        {
          title: 'Usimamizi wa Wanafunzi',
          desc: 'Weka taarifa za uandikishaji, madarasa, na historia ya mwanafunzi katika mfumo mmoja uliopangwa badala ya mafaili yaliyotawanyika.',
        },
        {
          title: 'Tathmini za CBC/CBE na Alama',
          desc: 'Rekodi alama za tathmini na matokeo ya muhula kwa usahihi, ukipunguza makosa ya kukokotoa kwa mkono.',
        },
        {
          title: 'Kadi za Ripoti na Uchambuzi',
          desc: 'Tengeneza ripoti zilizo wazi zinazosaidia walimu, wakuu wa shule na wazazi kuelewa maendeleo ya kila mwanafunzi.',
        },
        {
          title: 'Orodha za Ubora (Merit Lists)',
          desc: 'Pata muhtasari wa utendaji wa madarasa, masomo na shule nzima kwa haraka kwa ajili ya maamuzi bora ya kitaaluma.',
        },
        {
          title: 'Usimamizi wa Walimu na Shule',
          desc: 'Panga majukumu ya walimu, madarasa na shughuli za kila siku za utawala katika nafasi moja salama.',
        },
        {
          title: 'Ratiba na Kalenda za Kitaaluma',
          desc: 'Ratiba za vipindi na kalenda za muhula zinazowasaidia wafanyakazi na wanafunzi kufuatilia shughuli za shule kwa urahisi.',
        },
        {
          title: 'Mawasiliano na Rasilimali',
          desc: 'Unganisha matangazo ya shule na nyenzo za kujifunzia katika sehemu moja inayofikiwa kwa urahisi.',
        },
        {
          title: 'Mageuzi ya Kidijitali Shuleni',
          desc: 'Punguza muda wa kazi za makaratasi ili walimu na wasimamizi wapate nafasi zaidi ya kuwahudumia wanafunzi.',
        },
      ]
    : [
        {
          title: 'Learner Management',
          desc: 'Keep admissions, class placements, and learner profiles organised in one reliable record instead of scattered paper registers and spreadsheets.',
        },
        {
          title: 'CBC/CBE Assessment & Marks',
          desc: 'Capture competency-based assessments and subject marks consistently while eliminating repetitive manual calculation errors.',
        },
        {
          title: 'Report Cards & Performance Analysis',
          desc: 'Generate clear, readable report cards and spot learning trends early so teachers and school leaders can act with confidence.',
        },
        {
          title: 'Merit Lists & School Summaries',
          desc: 'Compile class, subject, and whole-school performance summaries quickly to guide academic reviews and term planning.',
        },
        {
          title: 'Teacher & School Administration',
          desc: 'Coordinate staff records, class allocations, and everyday operational workflows from one structured workspace.',
        },
        {
          title: 'Timetables & Academic Calendars',
          desc: 'Keep lesson schedules, exam windows, and term dates aligned so the entire school community stays on the same page.',
        },
        {
          title: 'School Communication & Resources',
          desc: 'Centralise institutional updates and shared digital learning resources for smoother coordination.',
        },
        {
          title: 'Everyday Digital Transformation',
          desc: 'Spend less time chasing paperwork and more time mentoring learners, supporting teachers, and strengthening school outcomes.',
        },
      ];

  const audiences = isSw
    ? [
        {
          title: 'Wakuu wa Shule & Wasimamizi',
          desc: 'Pata picha kamili ya maendeleo ya kitaaluma, rekodi za wanafunzi na shughuli za muhula kwa haraka.',
        },
        {
          title: 'Walimu & Wakuu wa Idara',
          desc: 'Punguza muda wa kuandaa ripoti, kuhesabu alama na kutafuta taarifa za darasa.',
        },
        {
          title: 'Wanafunzi & Wazazi',
          desc: 'Nufaika na ripoti zilizo wazi, mawasiliano bora na ufuatiliaji thabiti wa safari ya kujifunza.',
        },
      ]
    : [
        {
          title: 'Headteachers & Administrators',
          desc: 'Gain clear oversight of school records, academic performance summaries, and term operations without waiting weeks for manual compilation.',
        },
        {
          title: 'Teachers & Academic Heads',
          desc: 'Save hours during mark entry, CBC/CBE assessment tracking, merit list preparation, and end-of-term reporting.',
        },
        {
          title: 'Learners & School Communities',
          desc: 'Benefit from more accurate academic records, timely feedback, and smoother communication between school and home.',
        },
      ];

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {isSw ? 'Bidhaa Kuu ya Hart Technologies' : 'Flagship Product of Hart Technologies'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55] text-balance">
              {t.sections.platformHeading}
            </h1>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Shule nyingi bado hutumia muda mrefu kuandika alama kwa mikono, kulinganisha majedwali tofauti, na kuandaa kadi za ripoti mwisho wa muhula. Mwalimu Hub—bidhaa kuu ya Hart Technologies—imejengwa mahususi kwa ajili ya mahitaji ya shule za Kenya ili kuunganisha taaluma na utawala katika sehemu moja.'
                : 'Across Kenya, schools lose valuable teaching hours every term to disconnected spreadsheets, handwritten registers, and slow report compilation. Mwalimu Hub—a flagship product of Hart Technologies—brings learner records, CBC/CBE assessment, reporting, and daily school administration together in one purposeful platform.'}
            </p>
            <p className="text-sm text-[#64748B] leading-relaxed">
              {isSw
                ? 'Kumbuka: Tovuti hii inakutambulisha kwa bidhaa na kazi zetu. Jukwaa halisi la Mwalimu Hub linafikiwa kando kupitia kiungo chake rasmi cha kuingia.'
                : 'Note: This public website introduces Mwalimu Hub and its ecosystem. Schools access the live Mwalimu Hub platform separately through its configured platform URL.'}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              {externalUrl ? (
                <a
                  href={externalUrl}
                  target={openNewTab ? '_blank' : '_self'}
                  rel={openNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'platform_page' })}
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
                    {isSw
                      ? 'Omba Kiungo au Onyesho la Taasisi'
                      : 'Request Mwalimu Hub Access'}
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
            <div className="aspect-[16/9] rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-lg">
              <SafeImage
                src={GENERATED_MEDIA.academicPlatform}
                alt={t.sections.platformHeading}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Who It Serves */}
        <section className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Mwalimu Hub Inamhudumia Nani?' : 'Who Mwalimu Hub Serves'}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B]">
              {isSw
                ? 'Imeundwa kuzingatia majukumu halisi ya kila siku shuleni.'
                : 'Built around the distinct roles that keep a school running smoothly every term.'}
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {audiences.map((aud) => (
              <div
                key={aud.title}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-2"
              >
                <h3 className="font-display text-lg font-bold text-[#102B55]">{aud.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{aud.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="space-y-6">
          <div className="max-w-3xl space-y-2">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Uwezo Mkuu wa Jukwaa' : 'Core Capabilities'}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B]">
              {isSw
                ? 'Zana zinazoungana pamoja kupunguza kazi za kurudia na kuleta uwazi wa kitaaluma.'
                : 'Practical modules designed to work together across the academic calendar.'}
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {capabilities.map((item) => (
              <div
                key={item.title}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-[#102B55]">{item.title}</h3>
                </div>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
