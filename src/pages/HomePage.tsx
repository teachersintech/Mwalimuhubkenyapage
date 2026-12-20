import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Accessibility,
  ArrowRight,
  BookOpen,
  BookOpenCheck,
  Bot,
  Building2,
  Code2,
  Cpu,
  FlaskConical,
  Gamepad2,
  Handshake,
  Laptop,
  Lightbulb,
  Mail,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import {
  fetchPublishedArticles,
  fetchPublishedCourses,
  fetchPublishedEvents,
} from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SHARP_MINDS_DEPARTMENTS } from '../data/sharpMindsCatalogue.ts';
import { buildTeachersWithIdeasMailto, OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { trackEvent } from '../lib/analytics.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { HeroShowcase } from '../components/HeroMotionReel.tsx';
import {
  BookmarkZoomOverlay,
  ChapterRail,
  ParallaxFrame,
  RevealBlock,
} from '../components/SectionMotion.tsx';
import { EventCard } from '../components/cards/EventCard.tsx';
import { SectionHeader } from '../components/sections/SectionHeader.tsx';
import { PlatformShowcase } from '../components/sections/PlatformShowcase.tsx';
import { SkeletonCard } from '../components/ui/index.ts';
import type {
  ArticleRecord,
  CourseRecord,
  EventRecord,
  SiteSettingsPublic,
} from '../types/database.ts';

interface HomePageProps {
  settings: SiteSettingsPublic;
}

export function HomePage({ settings }: HomePageProps) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const isSw = locale === 'sw';
  const mailtoIdeas = buildTeachersWithIdeasMailto();

  usePageSeo(t.meta.homeTitle, t.meta.homeDesc, undefined, {
    ogImage: GENERATED_MEDIA.heroEducators,
  });

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState('hero');

  useEffect(() => {
    let active = true;
    async function load() {
      const [courseRes, evtRes, artRes] = await Promise.all([
        fetchPublishedCourses(),
        fetchPublishedEvents(),
        fetchPublishedArticles(),
      ]);
      if (!active) return;
      setCourses(courseRes.items.slice(0, 3));
      setEvents(
        evtRes.items
          .filter((e) => new Date(e.startAt).getTime() >= Date.now() - 86400000)
          .slice(0, 3),
      );
      setArticles(artRes.items.slice(0, 3));
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const ecosystemEntities = isSw
    ? [
        {
          icon: Building2,
          name: 'Hart Technologies',
          role: 'Kampuni Mama ya Teknolojia',
          desc: 'Inabuni mifumo ya kidijitali na kuongoza Mwalimu Hub na Teachers in Tech.',
          to: '/about#who-powers-us',
          cta: 'Kuhusu Hart Technologies',
          image: GENERATED_MEDIA.codingWorkshop,
          imageAlt: 'Wasanidi programu na walimu wakishirikiana katika warsha ya teknolojia',
          objectPos: 'object-center',
        },
        {
          icon: Laptop,
          name: 'Mwalimu Hub',
          role: 'Bidhaa Kuu ya Shule',
          desc: 'Usimamizi wa wanafunzi, alama za CBC/CBE, kadi za ripoti na ratiba za shule.',
          to: '/products/mwalimu-hub',
          cta: 'Chunguza Mwalimu Hub',
          image: GENERATED_MEDIA.academicPlatform,
          imageAlt: 'Mazingira ya kidijitali ya usimamizi wa shule ya Mwalimu Hub',
          objectPos: 'object-center',
        },
        {
          icon: Cpu,
          name: 'Teachers in Tech',
          role: 'Mpango wa Maendeleo ya Walimu',
          desc: 'Ujuzi wa kidijitali na uelewa wa AI kwa walimu—na Hart Technologies na Sentima.',
          to: '/teachers-in-tech',
          cta: 'Jiunge na Mpango',
          image: GENERATED_MEDIA.aiClassroomIntro,
          imageAlt: 'Mwalimu wa Kenya akifundisha misingi ya AI darasani',
          objectPos: 'object-top',
        },
        {
          icon: BookOpen,
          name: 'Sharp Minds Skills & Learning',
          role: 'Huduma ya Mafunzo ya Mtandaoni',
          desc: 'Kiingereza, uandishi, ujuzi wa kidijitali na AI mtandaoni kupitia Google Meet.',
          to: '/learning',
          cta: 'Gundua Kozi',
          image: GENERATED_MEDIA.sharpMindsOnline,
          imageAlt: 'Mwanafunzi akihudhuria kipindi cha mtandaoni cha Sharp Minds',
          objectPos: 'object-top',
        },
        {
          icon: Handshake,
          name: 'Sentima Limited',
          role: 'Mshirika wa Teachers in Tech',
          desc: 'Mshirika wa mpango wa Teachers in Tech; haimiliki jukwaa la Mwalimu Hub.',
          to: '/partners',
          cta: 'Tazama Ushirikiano',
          image: GENERATED_MEDIA.summitNairobi,
          imageAlt: 'Kongamano la ushirikiano wa elimu jijini Nairobi',
          objectPos: 'object-center',
        },
      ]
    : [
        {
          icon: Building2,
          name: 'Hart Technologies',
          role: 'Parent Technology Company',
          desc: 'Parent company behind Mwalimu Hub, building practical software for Kenyan schools.',
          to: '/about#who-powers-us',
          cta: 'About Hart Technologies',
          image: GENERATED_MEDIA.codingWorkshop,
          imageAlt: 'Kenyan technologists collaborating in a digital workshop',
          objectPos: 'object-center',
        },
        {
          icon: Laptop,
          name: 'Mwalimu Hub',
          role: 'Flagship School Platform',
          desc: 'Learner records, CBC/CBE marks, report cards, merit lists, and school operations.',
          to: '/products/mwalimu-hub',
          cta: 'Explore Mwalimu Hub',
          image: GENERATED_MEDIA.academicPlatform,
          imageAlt: 'Mwalimu Hub digital school management preview',
          objectPos: 'object-center',
        },
        {
          icon: Cpu,
          name: 'Teachers in Tech',
          role: 'Teacher PD Programme',
          desc: 'Practical digital skills and AI literacy powered with Sentima Limited.',
          to: '/teachers-in-tech',
          cta: 'Explore Programme',
          image: GENERATED_MEDIA.aiClassroomIntro,
          imageAlt: 'Kenyan educator introducing AI concepts in class',
          objectPos: 'object-top',
        },
        {
          icon: BookOpen,
          name: 'Sharp Minds Skills & Learning',
          role: 'Online-First Learning',
          desc: 'English, writing, digital skills, and AI coaching delivered via Google Meet.',
          to: '/learning',
          cta: 'Discover Courses',
          image: GENERATED_MEDIA.sharpMindsOnline,
          imageAlt: 'Kenyan student in an online Sharp Minds tutoring session',
          objectPos: 'object-top',
        },
        {
          icon: Handshake,
          name: 'Sentima Limited',
          role: 'Programme Partner',
          desc: 'Strategic partner for Teachers in Tech. Does not own Mwalimu Hub.',
          to: '/partners',
          cta: 'View Partnership',
          image: GENERATED_MEDIA.summitNairobi,
          imageAlt: 'Kenyan education partners convening in Nairobi',
          objectPos: 'object-center',
        },
      ];

  const ideaTracks = isSw
    ? [
        {
          icon: Bot,
          label: 'Roboti',
          desc: 'Mifumo ya otomatiki kwa changamoto za shule na jamii.',
          image: GENERATED_MEDIA.teachersRobotics,
          objectPos: 'object-top',
        },
        {
          icon: Code2,
          label: 'Programu & Apps',
          desc: 'Zana za simu au wavuti za kurahisisha kujifunza.',
          image: GENERATED_MEDIA.codingWorkshop,
          objectPos: 'object-center',
        },
        {
          icon: Sparkles,
          label: 'Akili Bandia (AI)',
          desc: 'Suluhu za AI zinazowajibika kusaidia darasa na mwalimu.',
          image: GENERATED_MEDIA.aiClassroomIntro,
          objectPos: 'object-top',
        },
        {
          icon: BookOpenCheck,
          label: 'Rasilimali za Kidijitali',
          desc: 'Masomo shirikishi na miongozo inayoendana na mtaala.',
          image: GENERATED_MEDIA.grade9EnglishStudy,
          objectPos: 'object-top',
        },
        {
          icon: Accessibility,
          label: 'Teknolojia Saidizi',
          desc: 'Zana jumuishi kwa wanafunzi wenye mahitaji maalum.',
          image: GENERATED_MEDIA.parentTeacherMeeting,
          objectPos: 'object-top',
        },
        {
          icon: FlaskConical,
          label: 'Sayansi & Uhandisi',
          desc: 'Miradi ya vitendo inayounganisha nadharia na maisha halisi.',
          image: GENERATED_MEDIA.schoolScienceLab,
          objectPos: 'object-center',
        },
        {
          icon: Gamepad2,
          label: 'Michezo ya Kielimu',
          desc: 'Michezo bunifu inayoongeza udadisi na ushiriki.',
          image: GENERATED_MEDIA.digitalEd,
          objectPos: 'object-center',
        },
        {
          icon: Lightbulb,
          label: 'Ufundishaji Bunifu',
          desc: 'Mbinu mpya zinazochanganya ualimu na teknolojia rahisi.',
          image: GENERATED_MEDIA.teacherDev,
          objectPos: 'object-top',
        },
      ]
    : [
        {
          icon: Bot,
          label: 'Robotics',
          desc: 'Automation builds solving everyday school or community needs.',
          image: GENERATED_MEDIA.teachersRobotics,
          objectPos: 'object-top',
        },
        {
          icon: Code2,
          label: 'Software & Apps',
          desc: 'Web or mobile tools for revision and school workflows.',
          image: GENERATED_MEDIA.codingWorkshop,
          objectPos: 'object-center',
        },
        {
          icon: Sparkles,
          label: 'Artificial Intelligence',
          desc: 'Responsible AI supporting lessons, feedback, and inclusion.',
          image: GENERATED_MEDIA.aiClassroomIntro,
          objectPos: 'object-top',
        },
        {
          icon: BookOpenCheck,
          label: 'Digital Learning Resources',
          desc: 'Interactive lessons and curriculum-aligned study guides.',
          image: GENERATED_MEDIA.grade9EnglishStudy,
          objectPos: 'object-top',
        },
        {
          icon: Accessibility,
          label: 'Assistive Technology',
          desc: 'Inclusive tools built for diverse accessibility needs.',
          image: GENERATED_MEDIA.parentTeacherMeeting,
          objectPos: 'object-top',
        },
        {
          icon: FlaskConical,
          label: 'Science & Engineering',
          desc: 'Hands-on prototypes turning theory into real solutions.',
          image: GENERATED_MEDIA.schoolScienceLab,
          objectPos: 'object-center',
        },
        {
          icon: Gamepad2,
          label: 'Educational Games',
          desc: 'Playful experiences sparking curiosity and retention.',
          image: GENERATED_MEDIA.digitalEd,
          objectPos: 'object-center',
        },
        {
          icon: Lightbulb,
          label: 'Innovative Teaching',
          desc: 'Creative methods pairing pedagogy with accessible tech.',
          image: GENERATED_MEDIA.teacherDev,
          objectPos: 'object-top',
        },
      ];

  const sharpMindsDeptMedia: Record<string, { image: string; objectPos: string }> = {
    'academic-learning': { image: GENERATED_MEDIA.grade9EnglishStudy, objectPos: 'object-top' },
    'language-communication': { image: GENERATED_MEDIA.youthPresentation, objectPos: 'object-top' },
    'digital-ai-skills': { image: GENERATED_MEDIA.aiClassroomIntro, objectPos: 'object-top' },
    'document-studio': { image: GENERATED_MEDIA.documentStudio, objectPos: 'object-center' },
    'educator-development': { image: GENERATED_MEDIA.teacherDev, objectPos: 'object-top' },
  };

  const chapters = isSw
    ? [
        {
          id: 'hero',
          letter: 'M',
          label: 'Mwanzo',
          description: 'Muhtasari wa juu na maono ya teknolojia na elimu.',
        },
        {
          id: 'ecosystem',
          letter: 'F',
          label: 'Mfumo Wetu',
          description: 'Hart Technologies, Mwalimu Hub, Teachers in Tech, Sentima na Sharp Minds.',
        },
        {
          id: 'mwalimu-hub',
          letter: 'H',
          label: 'Mwalimu Hub',
          description: 'Mfumo wa kidijitali wa usimamizi wa shule na tathmini za CBC/CBE.',
        },
        {
          id: 'teachers-in-tech',
          letter: 'T',
          label: 'Teachers in Tech',
          description: 'Ujuzi wa vitendo wa kidijitali na matumizi sahihi ya AI kwa walimu.',
        },
        {
          id: 'teachers-with-ideas',
          letter: 'I',
          label: 'Teachers with Ideas',
          description: 'Maonesho ya ubunifu: mwalimu 1 mshauri na wanafunzi 2.',
        },
        {
          id: 'learning',
          letter: 'L',
          label: 'Sharp Minds Learning',
          description: 'Mafunzo ya mtandaoni katika lugha, uandishi, teknolojia na AI.',
        },
        {
          id: 'events',
          letter: 'K',
          label: 'Matukio na Warsha',
          description: 'Ratiba ya warsha za ana kwa ana, mtandaoni na mseto.',
        },
        {
          id: 'news',
          letter: 'N',
          label: 'Habari na Maarifa',
          description: 'Matangazo rasmi, uchambuzi wa elimu na hadithi za jamii.',
        },
      ]
    : [
        {
          id: 'hero',
          letter: 'S',
          label: 'Start',
          description: 'Top showcase and our vision for technology and education.',
        },
        {
          id: 'ecosystem',
          letter: 'E',
          label: 'Ecosystem',
          description: 'Hart Technologies, Mwalimu Hub, Teachers in Tech, Sentima & Sharp Minds.',
        },
        {
          id: 'mwalimu-hub',
          letter: 'M',
          label: 'Mwalimu Hub',
          description: 'Digital school management, CBC/CBE marks, reports and timetables.',
        },
        {
          id: 'teachers-in-tech',
          letter: 'T',
          label: 'Teachers in Tech',
          description: 'Practical digital skills and responsible AI for educators.',
        },
        {
          id: 'teachers-with-ideas',
          letter: 'I',
          label: 'Teachers with Ideas',
          description: 'Innovation exhibition pairing 1 teacher mentor with 2 learners.',
        },
        {
          id: 'learning',
          letter: 'L',
          label: 'Learning',
          description: 'Sharp Minds online-first courses and educator discovery.',
        },
        {
          id: 'events',
          letter: 'C',
          label: 'Events & Calendar',
          description: 'Upcoming workshops, forums, ticketing and QR check-in.',
        },
        {
          id: 'news',
          letter: 'N',
          label: 'News & Insights',
          description: 'Official announcements, EdTech reflections and community stories.',
        },
      ];

  const handleOpenBookmarks = () => {
    const midpoint = window.innerHeight * 0.42;
    let current = chapters[0]?.id ?? 'hero';
    for (const ch of chapters) {
      const el = document.getElementById(ch.id);
      if (!el) continue;
      if (el.getBoundingClientRect().top <= midpoint) {
        current = ch.id;
      }
    }
    setActiveChapterId(current);
    setBookmarksOpen(true);
  };

  const handleJumpBookmark = (id: string) => {
    setBookmarksOpen(false);
    setActiveChapterId(id);
    window.setTimeout(() => {
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 120);
  };

  return (
    <div>
      <ChapterRail chapters={chapters} onOpenBookmarks={handleOpenBookmarks} />
      <BookmarkZoomOverlay
        open={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        chapters={chapters}
        activeId={activeChapterId}
        onSelect={handleJumpBookmark}
        locale={locale}
      />

      {/* Section 1: Autoplay Full-Bleed Hero with Multi-Depth Scroll Parallax */}
      <HeroShowcase
        locale={locale}
        eyebrow={t.hero.eyebrow}
        headline={t.hero.title}
        subtitle={t.hero.subtitle}
        primaryCtaLabel={t.hero.primaryCta}
        primaryCtaTo={localizedPath('/our-work')}
        secondaryCtaLabel={t.hero.secondaryCta}
        secondaryCtaTo={localizedPath('/teachers-in-tech')}
        onSecondaryClick={() => trackEvent('teachers_in_tech_register', { source: 'home_hero' })}
        primaryCaption={t.hero.visualCaption}
        nextSectionId="ecosystem"
        onOpenBookmarks={handleOpenBookmarks}
      />

      {/* Section 2: Our Ecosystem (5 Distinct Cards + Connecting Narrative) */}
      <section id="ecosystem" className="scroll-mt-16 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                {isSw ? 'Mfumo Wetu' : 'Our Ecosystem'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
                {isSw
                  ? 'Mashirika na mipango inayounganisha teknolojia na elimu kwa pamoja'
                  : 'One connected ecosystem bringing technology, schools, and educators together'}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Elimu bora inahitaji zaidi ya programu moja. Ndiyo maana kazi yetu inaunganisha kampuni mama ya teknolojia (Hart Technologies), mfumo wa usimamizi wa shule (Mwalimu Hub), mafunzo ya walimu (Teachers in Tech), mshirika wake (Sentima Limited), na kozi za mtandaoni (Sharp Minds Skills & Learning).'
                : 'Lasting change in education takes more than a single app. Our ecosystem connects technology development (Hart Technologies), school management software (Mwalimu Hub), practical teacher training (Teachers in Tech), strategic programme partnership (Sentima Limited), and online-first learning (Sharp Minds Skills & Learning)—each with a clear role.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5">
            {ecosystemEntities.map((entity) => {
              const Icon = entity.icon;
              return (
                <RevealBlock key={entity.name} className="h-full">
                  <Link
                    to={localizedPath(entity.to)}
                    className="group h-full bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB] rounded-2xl overflow-hidden flex flex-col transition-all"
                  >
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-200/70">
                      <SafeImage
                        src={entity.image}
                        alt={entity.imageAlt}
                        className={`w-full h-full object-cover ${entity.objectPos} transition-transform duration-300 group-hover:scale-[1.03]`}
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col gap-2.5">
                      <div className="flex items-center gap-2 text-[#2563EB]">
                        <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">
                          {entity.role}
                        </p>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#102B55] group-hover:text-[#2563EB] transition-colors leading-snug">
                        {entity.name}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed flex-1 line-clamp-2">
                        {entity.desc}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] pt-1">
                        <span>{entity.cta}</span>
                        <ArrowRight
                          className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                          aria-hidden="true"
                        />
                      </span>
                    </div>
                  </Link>
                </RevealBlock>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Mwalimu Hub Product Showcase */}
      <div id="mwalimu-hub" className="scroll-mt-16">
        <PlatformShowcase settings={settings} variant="navy" />
      </div>

      {/* Section 4: Teachers in Tech Programme */}
      <section id="teachers-in-tech" className="scroll-mt-16 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <RevealBlock className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {t.nav.teachersInTech}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Kuwajengea walimu ujuzi wa vitendo wa kidijitali na uelewa wa AI'
                : 'Helping educators build practical digital skills and responsible AI literacy'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Teknolojia inabadilisha kila sekta, lakini walimu wengi bado wanapewa zana mpya bila mafunzo ya vitendo yanayoendana na hali halisi ya darasa. Teachers in Tech—ikiendeshwa na Hart Technologies kwa ushirikiano na Sentima Limited—inaziba pengo hilo kupitia warsha zinazoeleweka, mifano halisi ya masomo na mazungumzo ya wazi kuhusu matumizi salama ya AI.'
                : 'Classrooms are changing rapidly, yet many educators are handed new digital tools without practical guidance shaped around everyday teaching. Powered by Hart Technologies in partnership with Sentima Limited, Teachers in Tech bridges that gap—translating digital tools and AI into realistic lesson workflows, stronger classroom engagement, and safer digital habits.'}
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Badala ya nadharia ngumu, programu hii inamweka mwalimu katikati ya mchakato wa kujifunza: jinsi ya kuandaa somo kwa haraka zaidi, kusaidia wanafunzi wenye uwezo tofauti, na kulinda taarifa za wanafunzi.'
                : 'Rather than abstract theory, every session focuses on practical confidence: planning lessons more thoughtfully, supporting diverse learners, saving routine administrative time, and understanding ethical boundaries around learner data and AI.'}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-sm text-[#1E293B]">
              {(isSw
                ? [
                    'Ujuzi wa vitendo wa teknolojia darasani',
                    'Uelewa wa AI na maadili ya matumizi',
                    'Warsha shirikishi na rasilimali za walimu',
                    'Njia za ubunifu wa pamoja shuleni',
                  ]
                : [
                    'Practical classroom technology integration',
                    'Responsible AI literacy & learner safety',
                    'Hands-on training & educator resources',
                    'Collaborative school innovation activities',
                  ]
              ).map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="pt-2">
              <Link
                to={localizedPath('/teachers-in-tech')}
                onClick={() =>
                  trackEvent('teachers_in_tech_register', { source: 'home_teachers_in_tech' })
                }
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px]"
              >
                <span>{isSw ? 'Soma Zaidi & Jiunge na Mpango' : 'Join the Programme'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.05} className="lg:col-span-6">
            <ParallaxFrame
              offset={28}
              className="aspect-[16/10] rounded-2xl border border-slate-200 bg-slate-100 shadow-lg"
            >
              <SafeImage
                src={GENERATED_MEDIA.teacherDev}
                alt={
                  isSw
                    ? 'Walimu wakishirikiana katika mafunzo ya teknolojia ya elimu'
                    : 'Teachers collaborating during a practical education technology workshop'
                }
                className="w-full h-full object-cover"
              />
            </ParallaxFrame>
          </RevealBlock>
        </div>
      </section>

      {/* Section 5: Teachers with Ideas Exhibition (Expanded Story & Track Descriptions) */}
      <section id="teachers-with-ideas" className="scroll-mt-16 py-16 lg:py-24 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                {isSw ? 'Maonesho ya Ubunifu wa Elimu' : 'Education Innovation Exhibition'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
                {isSw
                  ? 'Teachers with Ideas — Pale uzoefu wa mwalimu unapokutana na ubunifu wa wanafunzi'
                  : 'Teachers with Ideas — Where educator mentorship meets student creativity'}
              </h2>
              <p className="text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Shule zimejaa mawazo mazuri ambayo mara nyingi hayapati jukwaa la kujaribiwa na kushirikiwa. Teachers with Ideas inabadilisha hali hiyo kwa kuleta pamoja timu zinazoundwa na mwalimu mmoja mshauri na wanafunzi wawili wabunifu ("Kids with Ideas"). Badala ya kukariri nadharia, timu huchunguza changamoto halisi katika masomo au jamii yao, hubuni mfano wa awali wa suluhu, na kuwasilisha kazi yao.'
                  : 'Across schools, remarkable ideas surface every term—from simpler ways to explain tough science concepts to low-cost assistive tools—yet rarely find a platform to be built and shared. Teachers with Ideas exists to turn those sparks into real prototypes. Every participating team pairs one teacher mentor with two learner innovators ("Kids with Ideas") so experienced guidance and fresh youthful curiosity grow side by side.'}
              </p>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Mwalimu husaidia timu kuchanganua tatizo, kupanga malengo ya kielimu na kuongoza majaribio, huku wanafunzi wakibuni, kujenga na kuwasilisha suluhu yao. Tarehe rasmi, kumbi, ada (kama zipo) na muda wa mwisho hutangazwa mara tu zinapothibitishwa.'
                  : 'The mentor keeps the project grounded in real learning value, ethics, and teamwork, while the learners take active ownership of designing, testing, and presenting their solution. Official exhibition dates, venues, fees (if any), and deadlines are announced only once formally confirmed—express interest today to receive updates first.'}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5 shadow-xs">
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-bold text-[#102B55]">
                    {isSw ? 'Muundo wa Timu' : 'How Every Team Is Formed'}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">
                    {isSw
                      ? 'Mwalimu 1 Mshauri + Wanafunzi 2 ("Kids with Ideas") wakifanya kazi kwa pamoja katika mradi mmoja wa vitendo.'
                      : '1 Teacher Mentor + 2 Learners ("Kids with Ideas") collaborating on one practical idea from concept to showcase.'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 p-4">
                  <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">1</p>
                  <p className="text-xs font-semibold text-[#475569]">
                    {isSw ? 'Mwalimu Mshauri' : 'Teacher Mentor'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#EFF6FF] border border-blue-200 p-4">
                  <p className="font-display text-2xl font-bold text-[#2563EB] tabular-nums">2</p>
                  <p className="text-xs font-semibold text-[#1E3A8A]">
                    {isSw ? 'Wanafunzi Wabunifu' : 'Learner Innovators'}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href={mailtoIdeas}
                  onClick={() =>
                    trackEvent('teachers_with_ideas_interest', { source: 'home_section' })
                  }
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px] flex-1"
                >
                  <Mail className="w-4 h-4" aria-hidden="true" />
                  <span>{isSw ? 'Ninavutiwa' : "I'm Interested"}</span>
                </a>
                <Link
                  to={localizedPath('/teachers-with-ideas')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 bg-white border border-slate-300 text-[#102B55] text-sm font-semibold rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Soma Mwongozo Kamili' : 'Read Full Story'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {ideaTracks.map((track) => {
              const Icon = track.icon;
              return (
                <div
                  key={track.label}
                  className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-100">
                    <SafeImage
                      src={track.image}
                      alt={track.label}
                      className={`w-full h-full object-cover ${track.objectPos} transition-transform duration-300 group-hover:scale-[1.03]`}
                    />
                  </div>
                  <div className="p-4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <Icon className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                      <h3 className="font-display text-sm font-bold text-[#102B55]">{track.label}</h3>
                    </div>
                    <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed line-clamp-2">
                      {track.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 6: Sharp Minds Skills & Learning */}
      <section id="learning" className="scroll-mt-16 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <SectionHeader
            title="Sharp Minds Skills & Learning"
            subtitle={
              isSw
                ? 'Huduma ya mafunzo ya mtandaoni inayowaleta wanafunzi, walimu na wataalamu pamoja na waelimishaji waliothibitishwa. Tunaorodhesha kozi kama wazi tu baada ya ratiba yake kuthibitishwa katika CMS.'
                : 'An online-first learning space connecting learners, educators, and professionals with verified instructors. We never advertise unconfirmed cohorts—courses appear as open only once scheduled in the CMS.'
            }
            actionLabel={isSw ? 'Gundua Mafunzo' : 'Explore Learning'}
            actionTo="/learning"
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <SkeletonCard heightClass="h-44" />
              <SkeletonCard heightClass="h-44" />
              <SkeletonCard heightClass="h-44" />
            </div>
          ) : courses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {courses.map((course) => (
                <Link
                  key={course.id}
                  to={localizedPath('/learning')}
                  className="bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl p-6 space-y-3 transition-colors"
                >
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                    {course.availability === 'open'
                      ? isSw
                        ? 'Wazi'
                        : 'Open'
                      : isSw
                        ? 'Uliza Ratiba'
                        : 'Enquire for Schedule'}
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#102B55]">
                    {pickText(course.titleEn, course.titleSw)}
                  </h3>
                  <p className="text-sm text-[#475569] line-clamp-3 leading-relaxed">
                    {pickText(course.summaryEn, course.summarySw)}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
              {SHARP_MINDS_DEPARTMENTS.map((dept) => {
                const media = sharpMindsDeptMedia[dept.id] ?? {
                  image: GENERATED_MEDIA.sharpMindsOnline,
                  objectPos: 'object-center',
                };
                return (
                  <Link
                    key={dept.id}
                    to={localizedPath('/learning')}
                    className="group bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB] rounded-2xl overflow-hidden flex flex-col transition-colors"
                  >
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-200/70">
                      <SafeImage
                        src={media.image}
                        alt={isSw ? dept.titleSw : dept.titleEn}
                        className={`w-full h-full object-cover ${media.objectPos} transition-transform duration-300 group-hover:scale-[1.03]`}
                      />
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <p className="font-mono text-[11px] font-bold text-[#2563EB]">
                          {dept.code} · {dept.items.length}{' '}
                          {dept.isServiceStudio
                            ? isSw
                              ? 'huduma'
                              : 'services'
                            : isSw
                              ? 'programu'
                              : 'programmes'}
                        </p>
                        <h3 className="font-display text-base font-bold text-[#102B55] group-hover:text-[#2563EB] transition-colors leading-snug">
                          {isSw ? dept.titleSw : dept.titleEn}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed line-clamp-2">
                          {isSw ? dept.descriptionSw : dept.descriptionEn}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB]">
                        <span>{isSw ? 'Chunguza' : 'Explore'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Section 7: Events (Full Ticketing, Coupons, QR & PDF Preserved) */}
      <section id="events" className="scroll-mt-16 py-16 lg:py-24">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <SectionHeader
            title={t.sections.eventsHeading}
            subtitle={
              isSw
                ? 'Shiriki warsha za ana kwa ana, vipindi vya mtandaoni na makongamano mseto yanayoleta walimu, viongozi wa shule na wabunifu pamoja. Unaweza kuvinjari matukio yote kwa uhuru na kuingia tu unapohifadhi tiketi.'
                : 'Join in-person workshops, virtual clinics, and hybrid symposia where educators and school leaders learn directly from practice. Browse freely and sign in only when reserving or purchasing your ticket.'
            }
            actionLabel={t.common.viewAll}
            actionTo="/events"
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <SkeletonCard heightClass="h-80" />
              <SkeletonCard heightClass="h-80" />
              <SkeletonCard heightClass="h-80" />
            </div>
          ) : events.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-[#64748B]">
              {isSw
                ? 'Hakuna matukio yajayo yaliyochapishwa kwa sasa. Jiandikishe kupitia jarida letu hapo chini ili kupata taarifa za mapema.'
                : 'No upcoming events are currently published. Subscribe to the newsletter below to hear first when the next session opens.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((evt) => (
                <EventCard key={evt.id} event={evt} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 8: News & Insights */}
      <section id="news" className="scroll-mt-16 py-16 lg:py-24 bg-white border-t border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <SectionHeader
            title={t.sections.newsHeading}
            subtitle={
              isSw
                ? 'Soma matangazo rasmi, uchambuzi wa teknolojia ya elimu, miongozo ya CBC/CBE na hadithi kutoka kwa waelimishaji wanaobadilisha shule zao.'
                : 'Explore official announcements, practical commentary on classroom technology and AI, CBC/CBE reflections, and stories shared across the network.'
            }
            actionLabel={t.common.viewAll}
            actionTo="/news"
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <SkeletonCard heightClass="h-72" />
              <SkeletonCard heightClass="h-72" />
              <SkeletonCard heightClass="h-72" />
            </div>
          ) : articles.length === 0 ? (
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-8 text-center text-sm text-[#64748B]">
              {isSw
                ? 'Hakuna makala zilizochapishwa kwa sasa.'
                : 'No published articles yet.'}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {articles.map((art) => (
                <article
                  key={art.id}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                >
                  {art.imageUrl && (
                    <Link
                      to={localizedPath(`/news/${art.slug}`)}
                      className="block aspect-[16/9] bg-slate-100 overflow-hidden"
                    >
                      <SafeImage
                        src={art.imageUrl}
                        alt={pickText(art.titleEn, art.titleSw)}
                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                      />
                    </Link>
                  )}
                  <div className="p-5 flex-1 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span className="capitalize font-medium text-[#2563EB]">{art.category}</span>
                      {art.authorName && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{art.authorName}</span>
                        </>
                      )}
                      {art.publishedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{art.publishedAt}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#102B55]">
                      <Link
                        to={localizedPath(`/news/${art.slug}`)}
                        className="hover:text-[#2563EB] transition-colors"
                      >
                        {pickText(art.titleEn, art.titleSw)}
                      </Link>
                    </h3>
                    <p className="text-sm text-[#475569] leading-relaxed flex-1 line-clamp-3">
                      {pickText(art.excerptEn, art.excerptSw)}
                    </p>
                    <Link
                      to={localizedPath(`/news/${art.slug}`)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline pt-1"
                    >
                      <span>{t.common.readArticle}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
