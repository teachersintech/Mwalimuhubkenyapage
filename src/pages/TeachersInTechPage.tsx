import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Compass,
  Cpu,
  Lightbulb,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { trackEvent } from '../lib/analytics.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { ParallaxFrame, RevealBlock } from '../components/SectionMotion.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { PageContainer } from '../components/ui/index.ts';

export function TeachersInTechPage() {
  const { locale, t, localizedPath } = useLanguage();
  const isSw = locale === 'sw';

  const faqs = useMemo(
    () =>
      isSw
        ? [
            {
              q: 'Teachers in Tech ni nani na inaendeshwa na nani?',
              a: 'Teachers in Tech ni mpango wa teknolojia ya elimu na maendeleo ya kitaaluma ya walimu unaoendeshwa na Hart Technologies kwa ushirikiano na Sentima Limited. Sentima Limited ni mshirika wa mpango huu na haimiliki jukwaa la Mwalimu Hub.',
            },
            {
              q: 'Ni nani wanaweza kushiriki katika mpango huu?',
              a: 'Walimu wa shule za msingi, shule za sekondari za awali na juu, vyuo, viongozi wa shule, na wakufunzi wanaotaka kujenga ujuzi wa vitendo wa kidijitali na matumizi sahihi ya teknolojia na AI darasani.',
            },
            {
              q: 'Je, ninahitaji kuwa mtaalamu wa kompyuta ili nijiunge?',
              a: 'Hapana. Vipindi vimejengwa kwa lugha rahisi na mifano ya vitendo inayomsaidia mwalimu kuanzia pale alipo—kutoka misingi ya kidijitali hadi matumizi ya kisasa ya AI darasani.',
            },
            {
              q: 'Je, mpango huu unatoa vyeti au ithibati rasmi?',
              a: 'Teachers in Tech inalenga mafunzo ya vitendo, ushiriki wa ubunifu, na uendelezaji wa ujuzi wa kitaaluma. Hatuweki madai ya ithibati rasmi au vyeti vinavyotambulika na mamlaka isipokuwa pale ambapo imethibitishwa wazi kwa tukio maalum.',
            },
            {
              q: 'Ninawezaje kushiriki au kupata taarifa za mafunzo yajayo?',
              a: 'Unaweza kujiunga kupitia ukurasa wa akaunti, kuvinjari matukio yajayo, au kuwasiliana na timu yetu kupitia info@mwalimuhubafrica.org.',
            },
          ]
        : [
            {
              q: 'What is Teachers in Tech and who powers it?',
              a: 'Teachers in Tech is an education technology and teacher professional development programme powered by Hart Technologies in partnership with Sentima Limited. Sentima Limited is a programme partner and does not own the Mwalimu Hub platform.',
            },
            {
              q: 'Who is the programme designed for?',
              a: 'Primary, junior school, secondary, and tertiary educators, school leaders, and academic teams seeking practical digital skills, responsible AI literacy, and modern classroom teaching approaches.',
            },
            {
              q: 'Do I need a technical background to participate?',
              a: 'Not at all. Sessions meet educators where they are—using clear, jargon-free examples focused on real classroom workflows rather than abstract computer science.',
            },
            {
              q: 'Does Teachers in Tech promise formal accreditation?',
              a: 'Teachers in Tech focuses on practical digital capability, responsible classroom technology use, and collaborative innovation. We do not make unsupported claims of formal accreditation or official certification.',
            },
            {
              q: 'How can teachers join or hear about upcoming sessions?',
              a: 'Create a member account to access upcoming programme updates and event bookings, check the Events calendar, or write to info@mwalimuhubafrica.org.',
            },
          ],
    [isSw],
  );

  const structuredData = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    }),
    [faqs],
  );

  usePageSeo(
    t.meta.teachersInTechTitle,
    t.meta.teachersInTechDesc,
    structuredData,
    { ogImage: GENERATED_MEDIA.teacherDev },
  );

  const pillars = isSw
    ? [
        {
          icon: Compass,
          title: 'Kwa Nini Walimu Wanahitaji Ujuzi wa Teknolojia',
          body: 'Wanafunzi wa leo wanakua katika ulimwengu wa kidijitali. Walimu wenye ujuzi wa vitendo wanaweza kuandaa masomo yanayovutia zaidi, kupunguza mzigo wa kazi za kurudia, na kuwaongoza wanafunzi kutumia teknolojia kwa busara.',
        },
        {
          icon: Sparkles,
          title: 'Jinsi AI Inavyoweza Kusaidia Ufundishaji',
          body: 'Akili bandia haipo kuchukua nafasi ya mwalimu—ipo kama msaidizi. Tunachunguza njia za uwajibikaji za kutumia AI kupanga masomo, kutoa mazoezi tofauti kwa wanafunzi, na kuimarisha tathmini huku mwalimu akibaki mwamuzi mkuu.',
        },
        {
          icon: ShieldCheck,
          title: 'Ujuzi wa Kidijitali na Matumizi Salama',
          body: 'Kila zana ya kidijitali inapaswa kutumika kwa usalama. Tunajadili faragha ya data ya wanafunzi, uraia wa kidijitali, na jinsi ya kuchagua zana zinazoendana na mazingira halisi ya shule za Kenya.',
        },
        {
          icon: Cpu,
          title: 'Mafunzo ya Vitendo kwa Walimu',
          body: 'Warsha zetu zinajikita kwenye mazoezi ya moja kwa moja unayoweza kuyatumia darasani kesho—kuanzia uandaaji wa maudhui ya kidijitali hadi ushirikishaji wa wanafunzi katika majadiliano.',
        },
        {
          icon: BookOpen,
          title: 'Rasilimali na Maendeleo Endelevu',
          body: 'Ujuzi hukua kupitia ushirikiano. Tunatoa ufikiaji wa miongozo, makala za kielimu, na majukwaa ya rika yanayowasaidia walimu kuendelea kujifunza pamoja hata baada ya warsha kumalizika.',
        },
        {
          icon: Lightbulb,
          title: 'Shughuli za Ubunifu',
          body: 'Kupitia miradi kama Teachers with Ideas, walimu wanapata fursa ya kuwashauri wanafunzi na kuonesha jinsi teknolojia inavyoweza kutatua changamoto halisi za shule.',
        },
      ]
    : [
        {
          icon: Compass,
          title: 'Why Teachers Need Technology Skills',
          body: 'Learners are growing up in a digital world. Practical digital fluency empowers educators to design engaging lessons, reduce repetitive administrative friction, and model thoughtful technology use every day.',
        },
        {
          icon: Sparkles,
          title: 'How AI Can Support Teaching & Learning',
          body: 'AI works best as a supportive assistant, never a replacement for human teaching. We explore grounded, ethical ways to use AI for lesson planning, differentiated practice, and formative feedback—keeping educator judgement at the centre.',
        },
        {
          icon: ShieldCheck,
          title: 'Digital Literacy & Classroom Integration',
          body: 'Effective tech adoption starts with safety and context. Sessions cover learner data protection, digital citizenship, and choosing simple tools that genuinely fit real Kenyan school environments.',
        },
        {
          icon: Cpu,
          title: 'Practical Teacher Training',
          body: 'Rather than long theory lectures, workshops focus on hands-on exercises educators can apply in class right away—building confidence through practical experimentation and peer collaboration.',
        },
        {
          icon: BookOpen,
          title: 'Resources & Ongoing Growth',
          body: 'Real professional growth continues after a workshop ends. Members can explore shared guides, articles, and insights that support steady, practical learning throughout the school year.',
        },
        {
          icon: Lightbulb,
          title: 'Innovation Activities',
          body: 'Through initiatives such as Teachers with Ideas, educators step forward as mentors—guiding learners to design practical solutions to real classroom and community challenges.',
        },
      ];

  return (
    <PageContainer maxWidth="6xl" className="space-y-12 lg:space-y-16">
      <div className="space-y-5">
        <PageHeader
          eyebrow={isSw ? 'Mpango wa Elimu na Teknolojia' : 'Education Technology & PD Programme'}
          title={isSw ? 'Teachers in Tech' : 'Teachers in Tech'}
          description={
            isSw
              ? 'Teknolojia inapounganishwa na mwalimu aliyefundishwa vizuri, darasa zima linanufaika. Teachers in Tech ni mpango wa vitendo unaowawezesha walimu kwa ujuzi wa kidijitali, uelewa wa AI, matumizi salama ya teknolojia na mbinu za kisasa za ufundishaji—ukiendeshwa na Hart Technologies na Sentima Limited.'
              : 'When technology is paired with confident, well-supported educators, entire classrooms benefit. Teachers in Tech is a practical education technology and professional development programme equipping teachers with digital fluency, responsible AI literacy, and modern teaching approaches—powered by Hart Technologies and Sentima Limited.'
          }
        />
        <div className="flex flex-wrap items-center gap-3">
          <Link
            to={localizedPath('/account?mode=signup')}
            onClick={() =>
              trackEvent('teachers_in_tech_register', { source: 'teachers_in_tech_hero' })
            }
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px]"
          >
            <span>{isSw ? 'Jiunge na Mpango' : 'Join the Programme'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to={localizedPath('/teachers-with-ideas')}
            className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-[#102B55] text-sm font-semibold rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors min-h-[46px]"
          >
            <span>{t.nav.teachersWithIdeas}</span>
          </Link>
        </div>
      </div>

      <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {isSw ? 'Ushirikiano na Uwazi' : 'Why We Built This & Partnership Clarity'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] text-balance">
            {isSw
              ? 'Ushirikiano wa kuwajengea walimu ujasiri wa vitendo darasani'
              : 'Built by educators and technologists around real classroom needs'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {isSw
              ? 'Walimu wengi wanatarajiwa kuongoza mageuzi ya kidijitali shuleni hata bila mafunzo yanayoeleweka na yanayozingatia muktadha wao. Teachers in Tech inabadilisha hali hiyo kwa kutoa nafasi ya kujifunza kwa utulivu, kuuliza maswali halisi, na kujaribu zana mpya kwa ushirikiano.'
              : 'Educators are frequently asked to champion digital learning without practical guidance shaped around crowded timetables and real school constraints. Teachers in Tech provides a supportive space to ask honest questions, experiment with accessible tools, and learn alongside peers who share the same classroom realities.'}
          </p>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {isSw
              ? 'Mpango huu unaendeshwa na Hart Technologies (kampuni mama ya teknolojia iliyo nyuma ya Mwalimu Hub na mwanzilishi wa Teachers in Tech) kwa ushirikiano na Sentima Limited. Sentima Limited ni mshirika wa mpango huu na haimiliki jukwaa la Mwalimu Hub.'
              : 'Teachers in Tech is powered by Hart Technologies—parent technology company behind Mwalimu Hub and founding organisation of the programme—in partnership with Sentima Limited. Sentima Limited serves as a strategic programme partner and does not own the Mwalimu Hub platform.'}
          </p>
          <div className="flex items-start gap-3 p-4 rounded-xl bg-[#F4F7FB] border border-slate-200 text-xs sm:text-sm text-[#334155]">
            <Users className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="leading-relaxed">
              {isSw
                ? 'Ushiriki unazingatia ujuzi wa vitendo na maendeleo ya kitaaluma. Hatuweki madai ya ithibati rasmi au vyeti vinavyotambulika isipokuwa pale ambapo imethibitishwa wazi kwa tukio maalum.'
                : 'Our focus is practical capability building and responsible classroom practice. We do not make unsupported claims regarding accreditation or formal certification.'}
            </p>
          </div>
        </div>

        <div className="lg:col-span-6">
          <ParallaxFrame
            offset={24}
            className="aspect-[16/10] rounded-2xl border border-slate-200 shadow-lg bg-slate-100"
          >
            <SafeImage
              src={GENERATED_MEDIA.teacherDev}
              alt={
                isSw
                  ? 'Walimu wakishiriki katika mafunzo ya vitendo ya teknolojia'
                  : 'Educators collaborating during a practical digital skills session'
              }
              className="w-full h-full object-cover"
            />
          </ParallaxFrame>
        </div>
      </RevealBlock>

      <section className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw ? 'Maeneo Sita ya Uzingatiaji' : 'Six Core Focus Areas'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
            {isSw
              ? 'Kila kipindi kimejengwa kujibu maswali halisi wanayouliza walimu wanapotaka kutumia teknolojia na AI kwa uhalisia, usalama na ufanisi.'
              : 'Each pillar answers the everyday questions educators ask when bringing digital tools and AI into real school life.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-lg font-bold text-[#102B55]">{item.title}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2">
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            {isSw ? 'Maswali Yanayoulizwa Mara kwa Mara' : 'Frequently Asked Questions'}
          </h2>
          <p className="text-sm text-[#64748B]">
            {isSw
              ? 'Majibu wazi kuhusu muundo wa mpango, ushirikiano na jinsi ya kushiriki.'
              : 'Clear, honest answers about how the programme operates and how educators can take part.'}
          </p>
        </div>

        <div className="divide-y divide-slate-200">
          {faqs.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-4 font-display text-base font-semibold text-[#102B55]">
                <span>{item.q}</span>
                <span
                  aria-hidden="true"
                  className="text-[#2563EB] text-lg font-bold transition-transform group-open:rotate-45 shrink-0"
                >
                  +
                </span>
              </summary>
              <p className="pt-2.5 text-sm text-[#475569] leading-relaxed max-w-3xl">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="bg-[#102B55] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isSw
              ? 'Uko tayari kukuza ujuzi wako wa ufundishaji wa kidijitali?'
              : 'Ready to build practical digital teaching skills?'}
          </h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            {isSw
              ? 'Jiunge na mtandao wa Teachers in Tech, vinjari matukio yajayo, au wasiliana nasi kupanga kipindi cha pamoja na shule yako.'
              : 'Join the Teachers in Tech community, browse upcoming workshops, or reach out to discuss practical sessions for your school team.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <Link
            to={localizedPath('/account?mode=signup')}
            onClick={() =>
              trackEvent('teachers_in_tech_register', { source: 'teachers_in_tech_cta' })
            }
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#06B6D4] text-[#0A1B36] text-sm font-bold rounded-lg hover:bg-cyan-300 transition-colors min-h-[46px]"
          >
            <span>{isSw ? 'Jiunge Sasa' : 'Join the Programme'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
          <Link
            to={localizedPath('/events')}
            className="inline-flex items-center gap-2 px-5 py-3 border border-white/25 text-white text-sm font-semibold rounded-lg hover:bg-white/10 transition-colors min-h-[46px]"
          >
            <span>{t.nav.events}</span>
          </Link>
        </div>
      </section>
    </PageContainer>
  );
}
