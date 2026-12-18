import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  BookOpenCheck,
  Bot,
  Code2,
  FlaskConical,
  Gamepad2,
  Lightbulb,
  Mail,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { trackEvent } from '../lib/analytics.ts';
import { buildTeachersWithIdeasMailto, OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { RevealBlock } from '../components/SectionMotion.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { PageContainer } from '../components/ui/index.ts';

export function TeachersWithIdeasPage() {
  const { locale, t, localizedPath } = useLanguage();
  const isSw = locale === 'sw';
  const mailtoHref = buildTeachersWithIdeasMailto();

  usePageSeo(
    t.meta.teachersWithIdeasTitle,
    t.meta.teachersWithIdeasDesc,
    undefined,
    { ogImage: GENERATED_MEDIA.digitalEd },
  );

  const tracks = isSw
    ? [
        { icon: Bot, title: 'Roboti na Otomatiki', detail: 'Mifumo ya roboti na otomatiki inayotatua changamoto za shule au jamii.' },
        { icon: Code2, title: 'Programu na Apps', detail: 'Zana za simu au wavuti zinazorahisisha kujifunza, tathmini, au usimamizi.' },
        { icon: Sparkles, title: 'Akili Bandia (AI)', detail: 'Ufumbuzi wa AI unaowajibika kwa ajili ya walimu, wanafunzi, na ujifunzaji jumuishi.' },
        { icon: BookOpenCheck, title: 'Rasilimali za Kujifunzia za Kidijitali', detail: 'Maudhui shirikishi, miongozo, na nyenzo zinazoendana na mtaala.' },
        { icon: Accessibility, title: 'Teknolojia Saidizi', detail: 'Ubunifu unaosaidia wanafunzi wenye mahitaji maalum kushiriki kikamilifu.' },
        { icon: FlaskConical, title: 'Sayansi na Uhandisi', detail: 'Miradi ya vitendo inayounganisha dhana za sayansi na suluhu za maisha halisi.' },
        { icon: Gamepad2, title: 'Michezo ya Kielimu', detail: 'Michezo ya kujifunzia inayoongeza ushiriki na uelewa wa masomo.' },
        { icon: Lightbulb, title: 'Mbinu Bunifu za Ufundishaji', detail: 'Njia mpya za darasani zinazochanganya ufundishaji bora na teknolojia.' },
      ]
    : [
        { icon: Bot, title: 'Robotics', detail: 'Practical robotics and automation prototypes responding to real school or community needs.' },
        { icon: Code2, title: 'Software & Apps', detail: 'Web or mobile applications designed to improve learning, assessment, or everyday school workflows.' },
        { icon: Sparkles, title: 'Artificial Intelligence', detail: 'Responsible AI-supported ideas that strengthen teaching, feedback, and inclusive learning.' },
        { icon: BookOpenCheck, title: 'Digital Learning Resources', detail: 'Interactive lessons, visual guides, and curriculum-aligned classroom resources.' },
        { icon: Accessibility, title: 'Assistive Technology', detail: 'Inclusive innovations supporting learners with diverse accessibility and learning needs.' },
        { icon: FlaskConical, title: 'Science & Engineering', detail: 'Hands-on prototypes bridging classroom science, engineering thinking, and real-world impact.' },
        { icon: Gamepad2, title: 'Educational Games', detail: 'Playful learning experiences that deepen curiosity, retention, and collaboration.' },
        { icon: Lightbulb, title: 'Innovative Teaching Solutions', detail: 'Creative pedagogical approaches combining thoughtful teaching practice with accessible technology.' },
      ];

  const handleInterestClick = () => {
    trackEvent('teachers_with_ideas_interest', { source: 'teachers_with_ideas_page' });
  };

  return (
    <PageContainer maxWidth="6xl" className="space-y-12 lg:space-y-16">
      <div className="space-y-5">
        <PageHeader
          eyebrow={isSw ? 'Maonesho ya Ubunifu wa Elimu' : 'Education Innovation Exhibition'}
          title={isSw ? 'Teachers with Ideas' : 'Teachers with Ideas'}
          description={
            isSw
              ? 'Mpango wa maonesho ya ubunifu unaowaunganisha walimu washauri na wanafunzi wabunifu ("Kids with Ideas") kuwasilisha suluhu halisi za kielimu na kiteknolojia.'
              : 'A collaborative innovation exhibition pairing teacher mentors with student innovators ("Kids with Ideas") to showcase practical solutions for education and learning.'
          }
        />
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={mailtoHref}
            onClick={handleInterestClick}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px]"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>{isSw ? 'Ninavutiwa — Tuma Barua Pepe' : "I'm Interested"}</span>
          </a>
          <Link
            to={localizedPath('/teachers-in-tech')}
            className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-[#102B55] text-sm font-semibold rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors min-h-[46px]"
          >
            <span>{t.nav.teachersInTech}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {isSw ? 'Muundo wa Timu' : 'Exhibition Team Model'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw
              ? 'Mwalimu 1 Mshauri + Wanafunzi 2 ("Kids with Ideas")'
              : '1 Teacher Mentor + 2 Learners ("Kids with Ideas")'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {isSw
              ? 'Kila timu huleta pamoja uzoefu wa ufundishaji na ubunifu wa wanafunzi. Mwalimu huongoza mchakato wa kutatua tatizo, huku wanafunzi wakishiriki kikamilifu katika kubuni, kujaribu, na kuwasilisha wazo lao.'
              : 'Every participating team brings educator mentorship together with learner creativity. The teacher mentor guides problem framing and pedagogical relevance while two learners co-design, prototype, and present their idea.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">1</p>
              <p className="text-sm font-semibold text-[#102B55]">
                {isSw ? 'Mwalimu Mshauri' : 'Teacher Mentor'}
              </p>
              <p className="text-xs text-[#64748B]">
                {isSw
                  ? 'Huongoza utafiti, maadili, na uhusiano wa mradi na elimu.'
                  : 'Guides concept development, mentoring, and classroom relevance.'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="font-display text-2xl font-bold text-[#2563EB] tabular-nums">2</p>
              <p className="font-display text-sm font-semibold text-[#102B55]">
                {isSw ? 'Wanafunzi Wabunifu' : 'Learner Innovators'}
              </p>
              <p className="text-xs text-[#64748B]">
                {isSw
                  ? 'Hubuni, kujenga mfano wa awali, na kuwasilisha suluhu yao.'
                  : 'Co-create, test prototypes, and present their solution as "Kids with Ideas".'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100">
            <SafeImage
              src={GENERATED_MEDIA.digitalEd}
              alt={
                isSw
                  ? 'Ushirikiano wa walimu na wanafunzi katika miradi ya ubunifu wa teknolojia'
                  : 'Educators and learners working together on digital innovation concepts'
              }
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </RevealBlock>

      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw ? 'Mikondo Nane ya Ubunifu' : 'Eight Innovation Tracks'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B]">
            {isSw
              ? 'Timu zinaweza kuwasilisha mawazo katika mojawapo ya maeneo haya manane ya teknolojia na elimu.'
              : 'Teams can explore and present practical ideas across any of these eight focus areas.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {tracks.map((track) => {
            const Icon = track.icon;
            return (
              <div
                key={track.title}
                className="bg-white border border-slate-200 rounded-xl p-5 space-y-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-bold text-[#102B55]">{track.title}</h3>
                <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">{track.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
          <div className="space-y-2 max-w-3xl">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
              {isSw ? 'Miongozo ya Kushiriki na Ratiba' : 'Participation Guidelines & Schedule'}
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {isSw
                ? 'Tarehe rasmi, kumbi, ada (kama zipo), na muda wa mwisho wa maombi vitatangazwa kupitia ukurasa huu, ukurasa wa Matukio, na barua pepe mara tu vitakapothibitishwa. Sajili shauku yako mapema ili upokee taarifa rasmi.'
                : 'Official exhibition dates, venues, participation fees (if any), and submission deadlines are published here and on the Events page once formally confirmed. Register your interest today to receive updates directly when details are released.'}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#102B55] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isSw
              ? 'Una wazo la elimu au teknolojia ungependa kuonesha?'
              : 'Interested in bringing a team to Teachers with Ideas?'}
          </h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            {isSw
              ? `Bofya kitufe hapa chini kufungua barua pepe iliyoandaliwa tayari kwenda ${OFFICIAL_EMAILS.info} ukiweka jina lako, shule, nafasi, mawasiliano na eneo la ubunifu.`
              : `Click below to open a pre-addressed email to ${OFFICIAL_EMAILS.info} so our team can share participation updates when confirmed.`}
          </p>
        </div>
        <a
          href={mailtoHref}
          onClick={handleInterestClick}
          className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-[#D4A017] text-[#0A1B36] text-sm font-bold rounded-lg hover:bg-amber-400 transition-colors min-h-[48px] shrink-0"
        >
          <Mail className="w-4 h-4" aria-hidden="true" />
          <span>{isSw ? 'Ninavutiwa' : "I'm Interested"}</span>
        </a>
      </section>
    </PageContainer>
  );
}
