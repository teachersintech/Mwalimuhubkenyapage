import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isStaffRole } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedPageBySlug } from '../lib/public-data.ts';
import { MwalimuHubToolCard } from '../components/sections/MwalimuHubToolCard.tsx';
import type { PageRecord, SiteSettingsPublic } from '../types/database.ts';

export function AboutPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const [searchParams] = useSearchParams();
  const { roles } = useAuth();
  const allowStaffPreview = searchParams.get('preview') === 'true' && isStaffRole(roles);
  usePageSeo(t.meta.aboutTitle, t.meta.aboutDesc);
  const [aboutPage, setAboutPage] = useState<PageRecord | null>(null);

  useEffect(() => {
    let active = true;
    fetchPublishedPageBySlug('about-us', { includeDrafts: allowStaffPreview }).then((page) => {
      if (active) setAboutPage(page);
    });
    return () => {
      active = false;
    };
  }, [allowStaffPreview]);

  const values =
    locale === 'sw'
      ? [
          { title: 'Ubunifu wa Vitendo', desc: 'Teknolojia inayotatua changamoto halisi za ufundishaji na usimamizi wa shule.' },
          { title: 'Uadilifu wa Kitaasisi', desc: 'Uwazi, ulinzi wa data za wanachama, na ushirikiano uliothibitishwa.' },
          { title: 'Ushirikishwaji wa Jamii', desc: 'Kujenga mtandao unaowakutanisha walimu wa kaunti zote za Kenya.' },
          { title: 'Ubora Endelevu', desc: 'Mafunzo ya kitaaluma yanayokua pamoja na mabadiliko ya mitaala.' },
        ]
      : [
          { title: 'Practical Innovation', desc: 'Technology choices grounded in everyday classroom and institutional workflows.' },
          { title: 'Institutional Trust', desc: 'Transparent governance, member data protection, and verified collaborations.' },
          { title: 'Collaborative Reach', desc: 'Connecting educators and schools across Kenyan regions and learning tiers.' },
          { title: 'Continuous Growth', desc: 'Sustained professional development aligned with evolving curriculum priorities.' },
        ];

  const objectives =
    locale === 'sw'
      ? [
          'Kupanua upatikanaji wa mafunzo ya kitaaluma kwa waelimishaji kote Kenya.',
          'Kuunganisha taasisi na mifumo ya kidijitali inayorahisisha usimamizi wa taaluma.',
          'Kuandaa makongamano, warsha, na majukwaa ya kubadilishana maarifa.',
          'Kujenga ushirikiano rasmi unaofungua fursa za masomo, utafiti, na miradi.',
        ]
      : [
          'Expand access to structured professional development for Kenyan educators.',
          'Support learning institutions in adopting focused digital academic management tools.',
          'Convene physical, virtual, and hybrid symposia, workshops, and practitioner clinics.',
          'Foster verified multi-sector partnerships that create measurable opportunities.',
        ];

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-12">
        {allowStaffPreview && aboutPage && aboutPage.status !== 'published' && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
            <span>
              Staff Preview Mode ({aboutPage.status}) — Unpublished changes are visible only to authorised staff.
            </span>
            <Link to="/admin" className="font-semibold text-[#102B55] underline">
              Return to Admin Dashboard
            </Link>
          </div>
        )}
        <header className="space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {settings.organisationName}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55] text-balance">
            {aboutPage ? pickText(aboutPage.titleEn, aboutPage.titleSw) : t.nav.about}
          </h1>
          <p className="text-base sm:text-lg text-[#64748B] leading-relaxed max-w-3xl">
            {t.sections.introBody}
          </p>
        </header>

        {/* Organisational Background & Journey */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-3">
          <h2 className="font-display text-xl font-bold text-[#102B55]">
            {locale === 'sw' ? 'Historia na Safari Yetu' : 'Organisational Story & Background'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed whitespace-pre-line">
            {aboutPage
              ? pickText(aboutPage.bodyEn, aboutPage.bodySw)
              : locale === 'sw'
                ? 'Mwalimu Hub Kenya ilianzishwa kuziba pengo kati ya mafunzo ya vitendo kwa walimu, mabadiliko ya mitaala ya CBC, na zana nyepesi za kidijitali kwa shule kote nchini. Kutoka vikundi vya mwanzo vya ushauri wa walimu katika kaunti hadi mikutano ya kikanda na jukwaa la usimamizi wa taaluma, tunawaunganisha waelimishaji na rasilimali, washirika, na fursa za kukua.'
                : 'Mwalimu Hub Kenya was established to bridge practical educator professional development, competency-based curriculum delivery, and lightweight academic tooling for Kenyan schools. What began as county-level peer mentoring circles has grown into a national ecosystem connecting classroom practitioners, school principals, and educational partners through workshops, bilingual resources, and dedicated institutional software.'}
          </p>
        </section>

        {/* Ecosystem Roles & Ownership Clarity */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            {
              title: 'Hart Technologies',
              body:
                locale === 'sw'
                  ? 'Kampuni mama ya teknolojia iliyo nyuma ya Mwalimu Hub na mwanzilishi wa mpango wa Teachers in Tech.'
                  : 'The parent technology company behind Mwalimu Hub and a founding organisation of the Teachers in Tech programme.',
            },
            {
              title: 'Mwalimu Hub',
              body:
                locale === 'sw'
                  ? 'Bidhaa kuu ya Hart Technologies: mfumo wa kidijitali wa usimamizi wa shule na kujifunza unaopatikana kupitia jukwaa lake mahususi.'
                  : 'Flagship product of Hart Technologies: a digital school management and learning platform accessed separately via its configured URL.',
            },
            {
              title: 'Teachers in Tech',
              body:
                locale === 'sw'
                  ? 'Mpango wa teknolojia ya elimu na maendeleo ya walimu unaoendeshwa na Hart Technologies na Sentima Limited.'
                  : 'A major education technology and teacher professional development programme powered by Hart Technologies and Sentima Limited.',
            },
            {
              title: 'Sentima Limited',
              body:
                locale === 'sw'
                  ? 'Mshirika katika mpango wa Teachers in Tech. Sentima Limited inashirikiana katika programu hii na haimiliki Mwalimu Hub.'
                  : 'Partner in the Teachers in Tech programme. Sentima Limited collaborates on the programme and does not own Mwalimu Hub.',
            },
            {
              title: 'Sharp Minds Skills & Learning',
              body:
                locale === 'sw'
                  ? 'Huduma ya kujifunza mtandaoni inayotoa kozi na fursa kutoka kwa waelimishaji waliothibitishwa zinazosasishwa kupitia CMS.'
                  : 'An online-first learning service offering courses delivered by verified educators, published only when confirmed in the CMS.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-2"
            >
              <h3 className="font-display text-lg font-bold text-[#102B55]">{item.title}</h3>
              <p className="text-sm text-[#64748B] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </section>

        {/* Mission & Vision */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#102B55]">
              {t.sections.missionTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              {pickText(
                settings.missionEn || t.sections.missionBody,
                settings.missionSw || t.sections.missionBody,
              )}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#102B55]">
              {t.sections.visionTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              {pickText(
                settings.visionEn || t.sections.visionBody,
                settings.visionSw || t.sections.visionBody,
              )}
            </p>
          </div>
        </section>

        {/* Mwalimu Hub Tool Information */}
        <section>
          <MwalimuHubToolCard settings={settings} />
        </section>

        {/* Core Values */}
        <section className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            {locale === 'sw' ? 'Maadili ya Msingi' : 'Core Values'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {values.map((v, idx) => (
              <div key={v.title} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <p className="text-xs font-mono text-[#2563EB] tabular-nums">0{idx + 1}</p>
                <h3 className="font-display text-lg font-bold text-[#102B55]">{v.title}</h3>
                <p className="text-sm text-[#64748B] leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Strategic Objectives */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            {locale === 'sw' ? 'Malengo ya Kimkakati' : 'Strategic Objectives'}
          </h2>
          <ul className="space-y-3 divide-y divide-slate-100">
            {objectives.map((obj, idx) => (
              <li key={obj} className="pt-3 first:pt-0 flex items-start gap-3 text-sm sm:text-base text-[#172033]">
                <span className="font-mono text-xs text-[#2563EB] pt-1 tabular-nums">0{idx + 1}.</span>
                <span>{obj}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2">
            <Link
              to={localizedPath('/leadership')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
            >
              <span>{t.nav.leadership}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
