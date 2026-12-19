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
import { ParallaxFrame, RevealBlock } from '../components/SectionMotion.tsx';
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
        {
          icon: Bot,
          title: 'Roboti na Otomatiki',
          detail:
            'Timu zinaweza kubuni mifumo midogo ya roboti au otomatiki inayotatua changamoto za shuleni au nyumbani—kama vile usimamizi wa maji, mwanga, usafi au ulinzi wa mazingira.',
        },
        {
          icon: Code2,
          title: 'Programu na Apps',
          detail:
            'Zana za simu au wavuti zinazorahisisha kujifunza, mazoezi ya marudio, mawasiliano ya walimu na wazazi, au usimamizi mwepesi wa shughuli za darasa.',
        },
        {
          icon: Sparkles,
          title: 'Akili Bandia (AI)',
          detail:
            'Ufumbuzi wa AI unaozingatia maadili na usalama ili kusaidia walimu kuelezea dhana ngumu, kutoa mazoezi yanayolingana na mwanafunzi, au kuimarisha ujifunzaji jumuishi.',
        },
        {
          icon: BookOpenCheck,
          title: 'Rasilimali za Kujifunzia za Kidijitali',
          detail:
            'Maudhui shirikishi, masomo ya picha, miongozo na nyenzo za kujifunzia zilizoundwa kulingana na mtaala na hali halisi ya wanafunzi wa Kenya.',
        },
        {
          icon: Accessibility,
          title: 'Teknolojia Saidizi',
          detail:
            'Ubunifu wenye huruma unaosaidia wanafunzi wenye mahitaji maalum ya kuona, kusikia, kujifunza au kutembea kushiriki kikamilifu darasani.',
        },
        {
          icon: FlaskConical,
          title: 'Sayansi na Uhandisi',
          detail:
            'Miradi ya vitendo inayovuka mipaka ya vitabu na kuunganisha dhana za sayansi, hisabati na uhandisi na suluhu zinazoweza kujaribiwa katika maisha halisi.',
        },
        {
          icon: Gamepad2,
          title: 'Michezo ya Kielimu',
          detail:
            'Michezo ya kidijitali au mseto inayogeza masomo magumu kuwa uzoefu wenye mvuto, ushirikiano, udadisi na kumbukumbu imara.',
        },
        {
          icon: Lightbulb,
          title: 'Mbinu Bunifu za Ufundishaji',
          detail:
            'Mbinu mpya za ufundishaji zinazochanganya uzoefu wa mwalimu na teknolojia nyepesi kufanya kila somo liwe hai na jumuishi zaidi.',
        },
      ]
    : [
        {
          icon: Bot,
          title: 'Robotics',
          detail:
            'Practical robotics and automation prototypes responding to real school or community challenges—from water conservation and smart lighting to simple lab aids.',
        },
        {
          icon: Code2,
          title: 'Software & Apps',
          detail:
            'Thoughtful web or mobile applications built to support revision, reading practice, formative feedback, attendance awareness, or everyday school workflows.',
        },
        {
          icon: Sparkles,
          title: 'Artificial Intelligence',
          detail:
            'Responsible AI-supported ideas that help explain difficult topics, personalise practice for diverse learners, and keep teachers firmly in charge of learning.',
        },
        {
          icon: BookOpenCheck,
          title: 'Digital Learning Resources',
          detail:
            'Interactive lessons, visual study guides, simulations, and curriculum-aligned classroom resources crafted directly for Kenyan learners.',
        },
        {
          icon: Accessibility,
          title: 'Assistive Technology',
          detail:
            'Human-centred innovations making classrooms more accessible and welcoming for learners with visual, hearing, mobility, or learning differences.',
        },
        {
          icon: FlaskConical,
          title: 'Science & Engineering',
          detail:
            'Hands-on prototypes that bridge classroom theory in science, maths, and engineering with practical problem-solving you can test and demonstrate.',
        },
        {
          icon: Gamepad2,
          title: 'Educational Games',
          detail:
            'Playful learning experiences that spark curiosity, reinforce core concepts, and turn peer collaboration into deeper understanding.',
        },
        {
          icon: Lightbulb,
          title: 'Innovative Teaching Solutions',
          detail:
            'Original pedagogical approaches combining thoughtful teaching practice with accessible technology—proving innovation does not require expensive equipment.',
        },
      ];

  const journey = isSw
    ? [
        {
          step: '01',
          title: 'Unda Timu Yako',
          body: 'Mwalimu mmoja mshauri anaungana na wanafunzi wawili wanaopenda kuchunguza, kuuliza maswali na kujaribu mawazo mapya ("Kids with Ideas").',
        },
        {
          step: '02',
          title: 'Chagua Tatizo Halisi',
          body: 'Angalia changamoto ya kweli shuleni, darasani au katika jamii yako inayohitaji suluhu ya kielimu au kiteknolojia iliyo rahisi na yenye manufaa.',
        },
        {
          step: '03',
          title: 'Buni na Jaribu Mfano',
          body: 'Andaa mfano wa awali—iwe ni programu, kifaa, mchezo, somo la kidijitali au mbinu ya ufundishaji—na uboreshe kupitia maoni ya darasani.',
        },
        {
          step: '04',
          title: 'Sajili Shauku Yako',
          body: 'Tuma barua pepe ya kuonesha shauku ili upokee mwongozo rasmi, tarehe, na vigezo vya maonesho mara tu vitakapotangazwa.',
        },
      ]
    : [
        {
          step: '01',
          title: 'Form a Collaborative Team',
          body: 'One teacher mentor pairs with two curious learners ("Kids with Ideas") so experienced teaching insight and youthful imagination work together from day one.',
        },
        {
          step: '02',
          title: 'Spot a Real Challenge',
          body: 'Start with a concrete problem observed in a classroom, school, or community—something worth solving rather than a purely theoretical concept.',
        },
        {
          step: '03',
          title: 'Build & Test a Prototype',
          body: 'Turn the concept into something tangible—an app, prototype, assistive tool, lesson resource, or teaching method—and refine it with real feedback.',
        },
        {
          step: '04',
          title: 'Express Your Interest',
          body: 'Share your contact details with our team so we can send official participation guidelines, confirmed dates, and submission details when released.',
        },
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
              ? 'Kila siku darasani, walimu na wanafunzi hubuni njia bora zaidi za kuelewa dunia. Teachers with Ideas ni jukwaa la maonesho ya ubunifu linalowapa walimu washauri na wanafunzi wabunifu ("Kids with Ideas") nafasi ya kugeuza mawazo hayo kuwa suluhu halisi za kielimu na kiteknolojia.'
              : 'Every day in classrooms, teachers and learners imagine better ways to understand the world. Teachers with Ideas is a collaborative innovation exhibition designed to turn those everyday insights into practical education and technology solutions—pairing experienced teacher mentors with student innovators ("Kids with Ideas").'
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

      {/* Why This Matters */}
      <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {isSw ? 'Kwa Nini Mpango Huu Ni Muhimu' : 'The Idea Behind the Exhibition'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] text-balance">
            {isSw
              ? 'Mwalimu 1 Mshauri + Wanafunzi 2 ("Kids with Ideas")'
              : '1 Teacher Mentor + 2 Learners ("Kids with Ideas")'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {isSw
              ? 'Mara nyingi maonesho ya teknolojia huwajali wataalamu wazima pekee au huwatenganisha wanafunzi na walimu wao. Teachers with Ideas inaamini kuwa uvumbuzi wenye nguvu zaidi hutokea wanapofanya kazi pamoja: mwalimu analeta hekima ya ufundishaji, uelewa wa mtaala na mwelekeo wa kimaadili, huku wanafunzi wakileta udadisi, ujasiri wa kujaribu na mtazamo mpya.'
              : 'Too many technology showcases treat educators as spectators and learners as passive consumers. Teachers with Ideas flips that script. When a teacher mentor and two learners build together, real pedagogy meets bold curiosity: the mentor frames meaningful educational problems and guides safe research, while the learners co-design, prototype, test, and proudly present their work.'}
          </p>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {isSw
              ? 'Si lazima timu iwe na vifaa vya gharama kubwa. Kinachotafutwa zaidi ni ubunifu wenye maana, uelewa wa tatizo na uwezo wa wazo hilo kuboresha kujifunza.'
              : 'Teams do not need expensive laboratories or advanced coding backgrounds to start. What matters most is a clear real-world problem, collaborative spirit, thoughtful iteration, and a practical idea that can genuinely improve how people teach or learn.'}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">1</p>
              <p className="text-sm font-semibold text-[#102B55]">
                {isSw ? 'Mwalimu Mshauri' : 'Teacher Mentor'}
              </p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {isSw
                  ? 'Huongoza utafiti, maadili, na uhusiano wa mradi na mahitaji ya darasa.'
                  : 'Guides concept development, mentoring, ethical practice, and classroom relevance.'}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
              <p className="font-display text-2xl font-bold text-[#2563EB] tabular-nums">2</p>
              <p className="font-display text-sm font-semibold text-[#102B55]">
                {isSw ? 'Wanafunzi Wabunifu' : 'Learner Innovators'}
              </p>
              <p className="text-xs text-[#64748B] leading-relaxed">
                {isSw
                  ? 'Hubuni, kujenga mfano wa awali, na kuwasilisha suluhu yao kama "Kids with Ideas".'
                  : 'Co-create, test prototypes, and present their solution as "Kids with Ideas".'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6">
          <ParallaxFrame
            offset={24}
            className="aspect-[16/10] rounded-2xl border border-slate-200 shadow-lg bg-slate-100"
          >
            <SafeImage
              src={GENERATED_MEDIA.digitalEd}
              alt={
                isSw
                  ? 'Ushirikiano wa walimu na wanafunzi katika miradi ya ubunifu wa teknolojia'
                  : 'Educators and learners working together on digital innovation concepts'
              }
              className="w-full h-full object-cover"
            />
          </ParallaxFrame>
        </div>
      </RevealBlock>

      {/* How a Team Takes Shape */}
      <section className="space-y-6">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {isSw ? 'Hatua kwa Hatua' : 'How It Works'}
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw ? 'Safari ya Timu Kutoka Wazo Hadi Maonesho' : 'From Classroom Idea to Exhibition'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
            {isSw
              ? 'Muhtasari rahisi wa jinsi shule na timu zinavyoweza kujiandaa kushiriki mara tu wito rasmi utakapotangazwa.'
              : 'A straightforward view of how schools and educator-learner teams can prepare ahead of the official showcase announcement.'}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {journey.map((item) => (
            <div
              key={item.step}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-2.5"
            >
              <p className="text-xs font-mono font-bold text-[#2563EB] tabular-nums">{item.step}</p>
              <h3 className="font-display text-lg font-bold text-[#102B55]">{item.title}</h3>
              <p className="text-sm text-[#475569] leading-relaxed">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Eight Tracks */}
      <section className="space-y-6">
        <div className="max-w-3xl space-y-2">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw ? 'Mikondo Nane ya Ubunifu' : 'Eight Innovation Tracks'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
            {isSw
              ? 'Iwe wazo lenu linahusu teknolojia ya kisasa au mbinu rahisi ya darasani, timu zinaweza kuwasilisha mradi katika mojawapo ya maeneo haya manane.'
              : 'Whether your project explores emerging technology or an inventive low-cost classroom approach, teams can choose from eight broad innovation tracks.'}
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
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{track.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Participation Guidelines */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <Users className="w-5 h-5 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
          <div className="space-y-2.5 max-w-3xl">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
              {isSw
                ? 'Miongozo ya Kushiriki, Tarehe na Uwazi'
                : 'Participation Guidelines & Official Schedule'}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Ili kuhakikisha taarifa sahihi kwa shule, wazazi na walimu, hatuchapishi tarehe, kumbi, ada au muda wa mwisho kabla haujathibitishwa rasmi. Maelezo yote ya ushiriki yatatangazwa kupitia ukurasa huu, ukurasa wa Matukio, na barua pepe kwa wale walioonesha shauku.'
                : 'To keep information accurate for schools, parents, and educators, we never publish tentative dates, venues, participation fees, or submission deadlines before they are formally confirmed. All official logistics will be shared here, on the Events page, and directly with everyone who registers interest.'}
            </p>
            <p className="text-sm text-[#475569] leading-relaxed">
              {isSw
                ? 'Shule zinazotaka kuanza mapema zinaweza kutuma ujumbe wa shauku ili timu yao ijulishwe mara tu maombi yatakapofunguliwa.'
                : 'Schools and educator groups that want to stay ready early can send an interest email today—no commitment required, and you will be notified as soon as the participation brief is released.'}
            </p>
          </div>
        </div>
      </section>

      <section className="bg-[#102B55] text-white rounded-2xl p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold">
            {isSw
              ? 'Una wazo la elimu au teknolojia ungependa kuonesha?'
              : 'Ready to bring a team to Teachers with Ideas?'}
          </h2>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
            {isSw
              ? `Bofya kitufe hapa chini kufungua barua pepe iliyoandaliwa tayari kwenda ${OFFICIAL_EMAILS.info}. Weka jina lako, shule au taasisi, nafasi yako, barua pepe, nambari ya simu na eneo la ubunifu unalovutiwa nalo.`
              : `Click below to open a pre-addressed email to ${OFFICIAL_EMAILS.info} with fields for your name, school or organisation, role, contact details, and area of interest—our team will share official updates once confirmed.`}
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
