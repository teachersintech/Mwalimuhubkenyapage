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
  const isSw = locale === 'sw';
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

  const values = isSw
    ? [
        {
          title: 'Ubunifu wa Vitendo',
          desc: 'Tunabuni teknolojia inayotatua changamoto halisi za darasani na usimamizi wa shule—sio mitindo ya muda mfupi.',
        },
        {
          title: 'Uadilifu na Uwazi',
          desc: 'Tunaweka wazi majukumu ya kila shirika, ulinzi wa data za wanachama, na taarifa zetu za programu na kozi.',
        },
        {
          title: 'Ushirikishwaji wa Jamii',
          desc: 'Tunawaunganisha walimu, shule, wanafunzi na washirika kutoka mazingira tofauti nchini Kenya na kwingineko.',
        },
        {
          title: 'Ubora Endelevu',
          desc: 'Tunaamini mafunzo ya walimu na mageuzi ya elimu ni safari ya kudumu inayokua pamoja na mahitaji ya mtaala.',
        },
      ]
    : [
        {
          title: 'Practical Innovation',
          desc: 'Every product and programme is grounded in real classroom workflows and everyday school realities rather than passing trends.',
        },
        {
          title: 'Institutional Trust & Clarity',
          desc: 'We communicate transparently about organisational ownership, data protection, course availability, and verified collaborations.',
        },
        {
          title: 'Collaborative Reach',
          desc: 'Stronger education happens when teachers, school leaders, learners, and strategic partners work together across regions.',
        },
        {
          title: 'Continuous Growth',
          desc: 'Sustained educator development and evolving curriculum support create far deeper impact than one-off workshops.',
        },
      ];

  const objectives = isSw
    ? [
        'Kupanua upatikanaji wa mafunzo ya vitendo ya kidijitali na uelewa wa AI kwa waelimishaji kote Kenya.',
        'Kusaidia shule kupitisha mifumo rahisi ya kidijitali inayorahisisha usimamizi wa taaluma na kadi za ripoti.',
        'Kuandaa makongamano, warsha, na maonesho ya ubunifu kama Teachers with Ideas yanayowaunganisha walimu na wanafunzi.',
        'Kujenga ushirikiano rasmi unaofungua fursa halisi za kujifunza kupitia Sharp Minds Skills & Learning na wadau waliothibitishwa.',
      ]
    : [
        'Expand access to practical digital fluency and responsible AI literacy for educators across Kenya.',
        'Help learning institutions replace fragmented manual records with focused digital academic management through Mwalimu Hub.',
        'Convene workshops, events, and innovation exhibitions like Teachers with Ideas where mentors and learners build together.',
        'Grow online-first learning pathways and verified partnerships that widen opportunity for educators and learners alike.',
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
        <header className="space-y-4 max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Hart Technologies · Teachers in Tech · Mwalimu Hub
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55] text-balance">
            {aboutPage ? pickText(aboutPage.titleEn, aboutPage.titleSw) : t.nav.about}
          </h1>
          <p className="text-base sm:text-lg text-[#475569] leading-relaxed">
            {isSw
              ? 'Tunawaleta pamoja watengenezaji wa teknolojia, walimu, viongozi wa shule, wanafunzi na washirika wa kimkakati ili kuboresha jinsi shule zinavyoendeshwa na jinsi watu wanavyojifunza.'
              : 'We bring technologists, educators, school leaders, learners, and strategic partners together to strengthen how schools run, how teachers teach, and how people build lasting skills.'}
          </p>
        </header>

        {/* Organisational Background & Journey */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
            {isSw ? 'Hadithi na Safari Yetu' : 'Our Story & Why This Ecosystem Exists'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed whitespace-pre-line">
            {aboutPage
              ? pickText(aboutPage.bodyEn, aboutPage.bodySw)
              : isSw
                ? 'Safari yetu ilianza na swali rahisi: kwa nini shule na walimu wengi bado wanahangaika na zana za teknolojia ambazo hazikujengwa kwa ajili ya mazingira yao halisi? Hart Technologies ilibuni Mwalimu Hub kujibu hitaji hilo la usimamizi wa shule na tathmini za CBC/CBE. Hapo hapo ikazaliwa Teachers in Tech—kwa ushirikiano na Sentima Limited—ili kuwawezesha walimu kwa ujuzi wa vitendo, pamoja na Sharp Minds Skills & Learning inayofungua fursa za kujifunza mtandaoni.'
                : 'Our story started with a simple observation: too many schools and teachers are handed tools that were never built around their daily realities. Hart Technologies developed Mwalimu Hub to streamline everyday school administration and CBC/CBE assessments. Alongside it grew Teachers in Tech—powered in partnership with Sentima Limited—to equip educators with practical digital and AI skills, complemented by Sharp Minds Skills & Learning for online-first courses taught by verified educators.'}
          </p>
        </section>

        {/* Ecosystem Roles & Ownership Clarity */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            {isSw ? 'Majukumu Katika Mfumo Wetu' : 'Ecosystem Entities & Ownership Clarity'}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              {
                title: 'Hart Technologies',
                body: isSw
                  ? 'Kampuni mama ya teknolojia iliyo nyuma ya Mwalimu Hub na mwanzilishi wa mpango wa Teachers in Tech. Inabuni bidhaa na suluhu za kidijitali kwa ajili ya elimu.'
                  : 'The parent technology company behind Mwalimu Hub and a founding organisation of the Teachers in Tech programme, working at the intersection of technology, education, and practical innovation.',
              },
              {
                title: 'Mwalimu Hub',
                body: isSw
                  ? 'Bidhaa kuu ya Hart Technologies: mfumo wa kidijitali wa usimamizi wa shule na kujifunza unaopatikana kupitia jukwaa lake mahususi.'
                  : 'The flagship product of Hart Technologies: a digital school management and learning platform designed for Kenyan schools, accessed separately via its configured URL.',
              },
              {
                title: 'Teachers in Tech',
                body: isSw
                  ? 'Mpango wa teknolojia ya elimu na maendeleo ya walimu unaoendeshwa na Hart Technologies na Sentima Limited, ukilenga ujuzi wa kidijitali, uelewa wa AI na ubunifu darasani.'
                  : 'A major education technology and teacher professional development programme powered by Hart Technologies and Sentima Limited, advancing digital skills, AI literacy, and classroom innovation.',
              },
              {
                title: 'Sentima Limited',
                body: isSw
                  ? 'Mshirika katika mpango wa Teachers in Tech. Ili kudumisha uwazi, Sentima Limited inashirikiana katika programu hii na haimiliki Mwalimu Hub.'
                  : 'A strategic partner in the Teachers in Tech programme. For clarity, Sentima Limited collaborates on the programme and does not own Mwalimu Hub.',
              },
              {
                title: 'Sharp Minds Skills & Learning',
                body: isSw
                  ? 'Huduma ya kujifunza mtandaoni inayotoa kozi na fursa kutoka kwa waelimishaji waliothibitishwa zinazosasishwa kupitia CMS.'
                  : 'An online-first learning service offering courses in English, writing, digital skills, AI literacy, and career communication—published only when confirmed in the CMS.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-2"
              >
                <h3 className="font-display text-lg font-bold text-[#102B55]">{item.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Mission & Vision */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-3">
            <h2 className="font-display text-xl font-bold text-[#102B55]">
              {t.sections.missionTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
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
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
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
            {isSw ? 'Maadili ya Msingi' : 'Core Values'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {values.map((v, idx) => (
              <div key={v.title} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <p className="text-xs font-mono text-[#2563EB] tabular-nums">0{idx + 1}</p>
                <h3 className="font-display text-lg font-bold text-[#102B55]">{v.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{v.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Strategic Objectives */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5">
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            {isSw ? 'Malengo ya Kimkakati' : 'Strategic Objectives'}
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
