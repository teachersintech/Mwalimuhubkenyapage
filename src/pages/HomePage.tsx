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
} from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import {
  fetchPublishedArticles,
  fetchPublishedCourses,
  fetchPublishedEvents,
} from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { buildTeachersWithIdeasMailto, OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { trackEvent } from '../lib/analytics.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { RevealBlock } from '../components/SectionMotion.tsx';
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
          desc: 'Kampuni mama ya teknolojia iliyo nyuma ya Mwalimu Hub na mwanzilishi wa mpango wa Teachers in Tech.',
          to: '/about',
          cta: 'Kuhusu Hart Technologies',
        },
        {
          icon: Laptop,
          name: 'Mwalimu Hub',
          role: 'Bidhaa Kuu ya Shule',
          desc: 'Mfumo wa kidijitali wa usimamizi wa shule na kujifunza ulioundwa kwa shule, walimu, wanafunzi na wasimamizi nchini Kenya.',
          to: '/platform',
          cta: 'Chunguza Mwalimu Hub',
        },
        {
          icon: Cpu,
          name: 'Teachers in Tech',
          role: 'Mpango wa Maendeleo ya Walimu',
          desc: 'Mpango wa ujuzi wa kidijitali, uelewa wa AI na mbinu za kisasa za ufundishaji unaoendeshwa na Hart Technologies na Sentima Limited.',
          to: '/teachers-in-tech',
          cta: 'Jiunge na Mpango',
        },
        {
          icon: BookOpen,
          name: 'Sharp Minds Skills & Learning',
          role: 'Huduma ya Mafunzo ya Mtandaoni',
          desc: 'Kozi za mtandaoni katika Kiingereza, uandishi, ujuzi wa kidijitali na AI kutoka kwa waelimishaji waliothibitishwa.',
          to: '/learning',
          cta: 'Gundua Kozi',
        },
        {
          icon: Handshake,
          name: 'Sentima Limited',
          role: 'Mshirika wa Teachers in Tech',
          desc: 'Mshirika wa kimkakati katika mpango wa Teachers in Tech. Sentima Limited haimiliki jukwaa la Mwalimu Hub.',
          to: '/partners',
          cta: 'Tazama Ushirikiano',
        },
      ]
    : [
        {
          icon: Building2,
          name: 'Hart Technologies',
          role: 'Parent Technology Company',
          desc: 'The parent technology company behind Mwalimu Hub and founding organisation of the Teachers in Tech programme.',
          to: '/about',
          cta: 'About Hart Technologies',
        },
        {
          icon: Laptop,
          name: 'Mwalimu Hub',
          role: 'Flagship Platform',
          desc: 'Digital school management and learning platform designed for Kenyan schools, teachers, learners, and administrators.',
          to: '/platform',
          cta: 'Explore Mwalimu Hub',
        },
        {
          icon: Cpu,
          name: 'Teachers in Tech',
          role: 'Teacher PD Programme',
          desc: 'Education technology and professional development programme powered by Hart Technologies and Sentima Limited.',
          to: '/teachers-in-tech',
          cta: 'Explore Programme',
        },
        {
          icon: BookOpen,
          name: 'Sharp Minds Skills & Learning',
          role: 'Online-First Learning',
          desc: 'Online courses in English, writing, digital skills, and AI literacy delivered by verified educators.',
          to: '/learning',
          cta: 'Discover Courses',
        },
        {
          icon: Handshake,
          name: 'Sentima Limited',
          role: 'Programme Partner',
          desc: 'Partner in the Teachers in Tech programme. Sentima Limited is a collaborator and does not own Mwalimu Hub.',
          to: '/partners',
          cta: 'View Partnership',
        },
      ];

  const ideaTracks = isSw
    ? [
        { icon: Bot, label: 'Roboti' },
        { icon: Code2, label: 'Programu / Apps' },
        { icon: Sparkles, label: 'Akili Bandia (AI)' },
        { icon: BookOpenCheck, label: 'Rasilimali za Kidijitali' },
        { icon: Accessibility, label: 'Teknolojia Saidizi' },
        { icon: FlaskConical, label: 'Sayansi & Uhandisi' },
        { icon: Gamepad2, label: 'Michezo ya Kielimu' },
        { icon: Lightbulb, label: 'Ufundishaji Bunifu' },
      ]
    : [
        { icon: Bot, label: 'Robotics' },
        { icon: Code2, label: 'Software & Apps' },
        { icon: Sparkles, label: 'Artificial Intelligence' },
        { icon: BookOpenCheck, label: 'Digital Learning Resources' },
        { icon: Accessibility, label: 'Assistive Technology' },
        { icon: FlaskConical, label: 'Science & Engineering' },
        { icon: Gamepad2, label: 'Educational Games' },
        { icon: Lightbulb, label: 'Innovative Teaching' },
      ];

  return (
    <div>
      {/* Section 1: LCP-Optimised Static Priority Hero */}
      <section className="relative w-full min-h-[78vh] lg:min-h-[82vh] flex items-end lg:items-center overflow-hidden bg-[#0A1B36]">
        <SafeImage
          src={GENERATED_MEDIA.heroEducators}
          alt={t.hero.visualCaption}
          priority
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#08152B]/95 via-[#0A1B36]/75 to-[#0A1B36]/35 lg:bg-gradient-to-r lg:from-[#08152B]/95 lg:via-[#0A1B36]/78 lg:to-[#0A1B36]/25"
        />
        <div className="relative z-10 max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-14 sm:py-16 lg:py-24">
          <div className="max-w-3xl space-y-5 sm:space-y-6">
            <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-cyan-300">
              {t.hero.eyebrow}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-[3.6rem] font-bold text-white leading-[1.08] tracking-tight text-balance">
              {t.hero.title}
            </h1>
            <p className="text-base sm:text-lg lg:text-xl text-slate-200 leading-relaxed max-w-2xl">
              {t.hero.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                to={localizedPath('/our-work')}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-[#06B6D4] text-[#0A1B36] text-sm font-bold rounded-lg hover:bg-cyan-300 transition-colors min-h-[48px]"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={localizedPath('/teachers-in-tech')}
                onClick={() => trackEvent('teachers_in_tech_register', { source: 'home_hero' })}
                className="inline-flex items-center gap-2 px-6 py-3.5 bg-white/10 border border-white/30 text-white text-sm font-semibold rounded-lg hover:bg-white/20 backdrop-blur-sm transition-colors min-h-[48px]"
              >
                <span>{t.hero.secondaryCta}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Our Ecosystem (5 Distinct Cards) */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-10">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {isSw ? 'Mfumo Wetu' : 'Our Ecosystem'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Mashirika na mipango inayounganisha teknolojia na elimu'
                : 'A connected ecosystem for education and practical technology'}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-5">
            {ecosystemEntities.map((entity) => {
              const Icon = entity.icon;
              return (
                <RevealBlock key={entity.name} className="h-full">
                  <Link
                    to={localizedPath(entity.to)}
                    className="group h-full bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB] rounded-2xl p-6 flex flex-col gap-3 transition-all"
                  >
                    <div className="w-10 h-10 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center shrink-0">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B]">
                        {entity.role}
                      </p>
                      <h3 className="font-display text-lg font-bold text-[#102B55] group-hover:text-[#2563EB] transition-colors">
                        {entity.name}
                      </h3>
                    </div>
                    <p className="text-sm text-[#475569] leading-relaxed flex-1">{entity.desc}</p>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] pt-1">
                      <span>{entity.cta}</span>
                      <ArrowRight
                        className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </Link>
                </RevealBlock>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Mwalimu Hub Product Showcase */}
      <PlatformShowcase settings={settings} variant="navy" />

      {/* Section 4: Teachers in Tech Programme */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <RevealBlock className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {t.nav.teachersInTech}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Kuwajengea walimu ujuzi wa vitendo wa kidijitali na AI'
                : 'Empowering educators with practical digital skills and AI literacy'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Teachers in Tech ni mpango wa maendeleo ya kitaaluma unaoendeshwa na Hart Technologies kwa ushirikiano na Sentima Limited. Unalenga kuwasaidia walimu kutumia teknolojia na AI kwa uwajibikaji darasani.'
                : 'Powered by Hart Technologies and partner Sentima Limited, Teachers in Tech equips educators and school teams with practical digital fluency, responsible AI literacy, and modern classroom teaching approaches.'}
            </p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-[#1E293B]">
              {(isSw
                ? [
                    'Ujuzi wa vitendo wa darasani',
                    'Uelewa wa AI na usalama wa data',
                    'Warsha na rasilimali za walimu',
                    'Ubunifu wa kielimu shuleni',
                  ]
                : [
                    'Practical classroom technology use',
                    'Responsible AI literacy & ethics',
                    'Hands-on training & shared resources',
                    'Collaborative innovation activities',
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
                <span>{isSw ? 'Jiunge na Mpango' : 'Join the Programme'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.05} className="lg:col-span-6">
            <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-sm">
              <SafeImage
                src={GENERATED_MEDIA.teacherDev}
                alt={
                  isSw
                    ? 'Walimu wakishirikiana katika mafunzo ya teknolojia ya elimu'
                    : 'Teachers collaborating during a practical education technology workshop'
                }
                className="w-full h-full object-cover"
              />
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* Section 5: Teachers with Ideas Exhibition */}
      <section className="py-16 lg:py-20 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                {isSw ? 'Maonesho ya Ubunifu' : 'Innovation Exhibition'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
                {isSw
                  ? 'Teachers with Ideas — Mwalimu 1 + Wanafunzi 2'
                  : 'Teachers with Ideas — 1 Teacher Mentor + 2 Learners'}
              </h2>
              <p className="text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Maonesho ya ushirikiano yanayowaunganisha walimu washauri na wanafunzi wabunifu ("Kids with Ideas") katika mikondo nane ya teknolojia na elimu. Tarehe na miongozo hutangazwa mara tu zinapothibitishwa.'
                  : 'A collaborative exhibition uniting teacher mentors with student innovators ("Kids with Ideas") across eight tracks. Official dates and guidelines are shared once confirmed.'}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <a
                href={mailtoIdeas}
                onClick={() =>
                  trackEvent('teachers_with_ideas_interest', { source: 'home_section' })
                }
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px]"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>{isSw ? 'Ninavutiwa' : "I'm Interested"}</span>
              </a>
              <Link
                to={localizedPath('/teachers-with-ideas')}
                className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-[#102B55] text-sm font-semibold rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors min-h-[46px]"
              >
                <span>{t.common.learnMore}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {ideaTracks.map((track) => {
              const Icon = track.icon;
              return (
                <div
                  key={track.label}
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col items-start gap-2"
                >
                  <Icon className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  <span className="text-xs font-semibold text-[#102B55] leading-snug">
                    {track.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 6: Sharp Minds Skills & Learning */}
      <section className="py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <SectionHeader
            title="Sharp Minds Skills & Learning"
            subtitle={
              isSw
                ? 'Kozi za mtandaoni zinazotolewa na waelimishaji waliothibitishwa. Ratiba hutangazwa hapa tu baada ya kuthibitishwa kwenye CMS.'
                : 'Online-first courses delivered by verified educators. Courses are shown as open only once confirmed in the CMS.'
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
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {(isSw
                ? [
                    'Kiingereza na Mawasiliano',
                    'Uandishi wa Kitaaluma na Kitaalamu',
                    'Ujuzi wa Kidijitali na Uelewa wa AI',
                    'Kiingereza cha Kazi na Uhamiaji',
                  ]
                : [
                    'English & Communication Skills',
                    'Academic & Professional Writing',
                    'Digital Skills & AI Literacy',
                    'Career & Migration-Related English',
                  ]
              ).map((label) => (
                <div
                  key={label}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
                >
                  <h3 className="font-display text-base font-bold text-[#102B55]">{label}</h3>
                  <a
                    href={`mailto:${OFFICIAL_EMAILS.info}?subject=${encodeURIComponent(`Course Enquiry: ${label}`)}`}
                    onClick={() => trackEvent('course_enquiry', { source: 'home_focus_card', area: label })}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>{isSw ? 'Uliza Upatikanaji' : 'Enquire for Availability'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section 7: Events (Full Ticketing, Coupons, QR & PDF Preserved) */}
      <section className="py-16 lg:py-20">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <SectionHeader
            title={t.sections.eventsHeading}
            subtitle={t.sections.eventsSub}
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
                ? 'Hakuna matukio yajayo yaliyochapishwa kwa sasa.'
                : 'No upcoming events are currently published.'}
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
      <section className="py-16 lg:py-20 bg-white border-t border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
          <SectionHeader
            title={t.sections.newsHeading}
            subtitle={t.sections.newsSub}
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
