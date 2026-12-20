import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Check,
  FileText,
  Globe2,
  GraduationCap,
  Laptop,
  Mail,
  MessageCircle,
  Sparkles,
  Users,
  Video,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isCmsOwnerEmail } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedCourses, fetchPublishedPageBySlug } from '../lib/public-data.ts';
import { trackEvent } from '../lib/analytics.ts';
import { OFFICIAL_EMAILS, SITE_CANONICAL_ORIGIN } from '../lib/ecosystem.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import {
  formatSharpMindsPrice,
  SHARP_MINDS_BRAND,
  SHARP_MINDS_DEPARTMENTS,
  SHARP_MINDS_FLAGSHIP,
  SHARP_MINDS_PACKAGES,
  type SharpMindsAvailability,
  type SharpMindsDepartmentId,
} from '../data/sharpMindsCatalogue.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { PhotoStoryReel, type StoryFrame } from '../components/VideoFeatureCard.tsx';
import { SharpMindsEnquiryForm } from '../components/SharpMindsEnquiryForm.tsx';
import { SkeletonCard } from '../components/ui/index.ts';
import type { CourseAvailability, CourseCategory, CourseRecord, PageRecord } from '../types/database.ts';

const DEPARTMENT_ICONS: Record<SharpMindsDepartmentId, typeof BookOpen> = {
  'academic-learning': BookOpen,
  'language-communication': Globe2,
  'digital-ai-skills': Laptop,
  'document-studio': FileText,
  'educator-development': GraduationCap,
};

const DEPARTMENT_MEDIA: Record<SharpMindsDepartmentId, { src: string; objectPos: string }> = {
  'academic-learning': { src: GENERATED_MEDIA.grade9EnglishStudy, objectPos: 'object-top' },
  'language-communication': { src: GENERATED_MEDIA.youthPresentation, objectPos: 'object-top' },
  'digital-ai-skills': { src: GENERATED_MEDIA.aiClassroomIntro, objectPos: 'object-top' },
  'document-studio': { src: GENERATED_MEDIA.documentStudio, objectPos: 'object-center' },
  'educator-development': { src: GENERATED_MEDIA.teacherDev, objectPos: 'object-top' },
};

const CATEGORY_OPTIONS: { value: 'all' | CourseCategory; en: string; sw: string }[] = [
  { value: 'all', en: 'All Categories', sw: 'Makundi Yote' },
  { value: 'english-communication', en: 'English & Communication', sw: 'Kiingereza na Mawasiliano' },
  { value: 'academic-writing', en: 'Academic & Professional Writing', sw: 'Uandishi wa Kitaaluma' },
  { value: 'digital-ai-skills', en: 'Digital Skills & AI Literacy', sw: 'Ujuzi wa Kidijitali na AI' },
  { value: 'career-migration-english', en: 'Career & Migration English', sw: 'Kiingereza cha Kazi na Uhamiaji' },
  { value: 'other', en: 'Other Courses', sw: 'Kozi Nyingine' },
];

function getCmsAvailabilityBadge(availability: CourseAvailability, isSw: boolean) {
  switch (availability) {
    case 'open':
      return {
        label: isSw ? 'Usajili Umefunguliwa' : 'Open for Enrolment',
        className: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
      };
    case 'coming-soon':
      return {
        label: isSw ? 'Inakuja Hivi Karibuni' : 'Coming Soon',
        className: 'bg-amber-50 text-amber-800 border border-amber-200',
      };
    case 'closed':
      return {
        label: isSw ? 'Imefungwa' : 'Closed',
        className: 'bg-slate-100 text-slate-600 border border-slate-200',
      };
    case 'enquire':
    default:
      return {
        label: isSw ? 'Uliza Ratiba' : 'Enquire for Schedule',
        className: 'bg-[#EFF6FF] text-[#1D4ED8] border border-blue-200',
      };
  }
}

function getCatalogueBadge(availability: SharpMindsAvailability, isSw: boolean) {
  switch (availability) {
    case 'open':
      return {
        label: isSw ? 'Wazi' : 'Available',
        className: 'text-emerald-700 bg-emerald-50 border border-emerald-200',
      };
    case 'coming-soon':
      return {
        label: isSw ? 'Inakuja' : 'Coming Soon',
        className: 'text-amber-800 bg-amber-50 border border-amber-200',
      };
    case 'unavailable':
      return {
        label: isSw ? 'Haipatikani kwa sasa' : 'Temporarily Unavailable',
        className: 'text-slate-600 bg-slate-100 border border-slate-200',
      };
    case 'enquire':
    default:
      return {
        label: isSw ? 'Uliza Upatikanaji' : 'Enquire',
        className: 'text-[#1D4ED8] bg-[#EFF6FF] border border-blue-200',
      };
  }
}

export function LearningPage() {
  const { locale, localizedPath, pickText } = useLanguage();
  const { user, isCmsOwner } = useAuth();
  const [searchParams] = useSearchParams();
  const isSw = locale === 'sw';
  const allowStaffPreview =
    searchParams.get('preview') === 'true' && Boolean(user && (isCmsOwner || isCmsOwnerEmail(user.email)));

  const [cmsIntroPage, setCmsIntroPage] = useState<PageRecord | null>(null);
  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'all' | CourseCategory>('all');
  const [activeDept, setActiveDept] = useState<'all' | SharpMindsDepartmentId>('all');
  const [selectedProgramme, setSelectedProgramme] = useState('');

  useEffect(() => {
    let active = true;
    fetchPublishedPageBySlug('sharp-minds', { includeDrafts: allowStaffPreview }).then((page) => {
      if (active) setCmsIntroPage(page);
    });
    fetchPublishedCourses({ includeDrafts: allowStaffPreview }).then((res) => {
      if (!active) return;
      setCourses(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [allowStaffPreview]);

  const filteredCourses = useMemo(
    () => (category === 'all' ? courses : courses.filter((c) => c.category === category)),
    [courses, category],
  );

  const visibleDepartments = useMemo(
    () =>
      activeDept === 'all'
        ? SHARP_MINDS_DEPARTMENTS
        : SHARP_MINDS_DEPARTMENTS.filter((d) => d.id === activeDept),
    [activeDept],
  );

  const scrollToEnquiry = (programmeName?: string) => {
    if (programmeName) {
      setSelectedProgramme(programmeName);
    }
    const el = document.getElementById('enquire');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const seoTitle = isSw
    ? 'Sharp Minds Skills & Learning | Mafunzo ya Mtandaoni, AI na Huduma za Nyaraka'
    : 'Sharp Minds Skills & Learning | Online Learning, AI Skills & Document Studio';
  const seoDesc = isSw
    ? 'Gundua idara tano za Sharp Minds Skills & Learning: mafunzo ya kitaaluma, lugha na mawasiliano, ujuzi wa kidijitali na AI, studio ya nyaraka na maendeleo ya walimu.'
    : 'Explore five departments at Sharp Minds Skills & Learning: academic learning, language and communication, digital and AI skills, professional document studio, and educator development.';

  const structuredData = useMemo(
    () => [
      {
        '@type': 'EducationalOrganization',
        name: SHARP_MINDS_BRAND.name,
        description: seoDesc,
        url: `${SITE_CANONICAL_ORIGIN}/${locale}/learning`,
        email: OFFICIAL_EMAILS.info,
      },
      ...courses.map((course) => ({
        '@type': 'Course',
        name: course.titleEn,
        description: course.summaryEn,
        provider: {
          '@type': 'Organization',
          name: SHARP_MINDS_BRAND.name,
          email: OFFICIAL_EMAILS.info,
        },
        hasCourseInstance:
          course.availability === 'open'
            ? {
                '@type': 'CourseInstance',
                courseMode: course.deliveryMethod,
              }
            : undefined,
      })),
    ],
    [courses, locale, seoDesc],
  );

  usePageSeo(seoTitle, seoDesc, structuredData, {
    ogImage: GENERATED_MEDIA.sharpMindsOnline,
    canonicalPath: `/${locale}/learning`,
  });

  const coreApproach = isSw
    ? [
        'Mafunzo ya vitendo na yanayofikika.',
        'Mafunzo ya kikundi kidogo na ya mtu binafsi.',
        'Utoaji wa mtandaoni unaobadilika kulingana na ratiba.',
        'Matumizi ya moja kwa moja katika maisha halisi.',
        'Ukuzaji wa ujuzi zaidi ya mitihani.',
        'Usaidizi kwa wateja wa Kenya na kimataifa.',
      ]
    : [
        'Practical and accessible learning.',
        'Small-group and individual instruction.',
        'Flexible online delivery.',
        'Real-world application.',
        'Skills development beyond examinations.',
        'Support for Kenyan and international clients.',
      ];

  const howItWorks = isSw
    ? [
        {
          num: '01',
          title: 'Chagua programu',
          desc: 'Pitia idara zetu tano na utambue programu au huduma unayohitaji.',
        },
        {
          num: '02',
          title: 'Tuma ombi',
          desc: 'Wasilisha taarifa zako na programu unayopendelea kupitia fomu yetu.',
        },
        {
          num: '03',
          title: 'Pata ulinganisho',
          desc: 'Sharp Minds inathibitisha upatikanaji, mpangilio wa kujifunza na bei.',
        },
        {
          num: '04',
          title: 'Anza kujifunza',
          desc: 'Hudhuria vipindi vya mtandaoni, kamilisha mazoezi na upate mrejesho.',
        },
      ]
    : [
        {
          num: '01',
          title: 'Choose a programme',
          desc: 'Browse the five departments and identify the service you need.',
        },
        {
          num: '02',
          title: 'Make an enquiry',
          desc: 'Submit your details and preferred programme through our enquiry form.',
        },
        {
          num: '03',
          title: 'Get matched',
          desc: 'Sharp Minds confirms availability, learning arrangements, and pricing.',
        },
        {
          num: '04',
          title: 'Start learning',
          desc: 'Attend online sessions, complete activities, and receive support.',
        },
      ];

  const audiences = isSw
    ? [
        { icon: BookOpen, label: 'Wanafunzi wa shule za msingi na sekondari' },
        { icon: GraduationCap, label: 'Wanafunzi wa vyuo vikuu na vyuo vya kati' },
        { icon: Briefcase, label: 'Wahitimu na wanaotafuta kazi' },
        { icon: Users, label: 'Walimu na wataalamu wa elimu' },
        { icon: Globe2, label: 'Wafanyakazi na wataalamu kazini' },
        { icon: Laptop, label: 'Watu binafsi na taasisi zinazotaka ujuzi wa kidijitali' },
      ]
    : [
        { icon: BookOpen, label: 'Primary and secondary school learners' },
        { icon: GraduationCap, label: 'University and college students' },
        { icon: Briefcase, label: 'Graduates and job seekers' },
        { icon: Users, label: 'Teachers and education professionals' },
        { icon: Globe2, label: 'Working professionals' },
        { icon: Laptop, label: 'Individuals and organisations seeking digital skills training' },
      ];

  const cmsCustomIntro = cmsIntroPage ? pickText(cmsIntroPage.bodyEn, cmsIntroPage.bodySw) : '';
  const flagshipBadge = getCatalogueBadge(SHARP_MINDS_FLAGSHIP.availability, isSw);

  return (
    <div className="bg-[#F4F7FB]">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-[#07152B] text-white">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
          <img
            src={GENERATED_MEDIA.sharpMindsOnline}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-32"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/96 via-[#07152B]/84 to-[#07152B]/56" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07152B]/92 via-transparent to-[#07152B]/40" />
        </div>

        <div className="relative z-10 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 py-14 lg:py-20 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">
                {SHARP_MINDS_BRAND.name}
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white text-balance leading-[1.06]"
                style={{ fontSize: 'clamp(2rem, 4vw, 3.5rem)' }}
              >
                {isSw ? SHARP_MINDS_BRAND.taglineSw : SHARP_MINDS_BRAND.taglineEn}
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                {cmsCustomIntro || (isSw ? SHARP_MINDS_BRAND.descriptionSw : SHARP_MINDS_BRAND.descriptionEn)}
              </p>
              <p className="text-sm text-slate-300 leading-relaxed max-w-2xl">
                {isSw
                  ? 'Tunachanganya mafunzo yaliyopangwa, mazoezi ya vitendo, usaidizi binafsi na huduma za kitaalamu—tukifanya kazi hasa mtandaoni kupitia Google Meet, na WhatsApp kwa mawasiliano na usaidizi wa kujifunza.'
                  : 'Combining structured learning, practical training, personalised support, and professional services—delivered primarily online through Google Meet, with WhatsApp available for communication and learning support.'}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => scrollToSection('departments')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#06B6D4] hover:bg-cyan-300 text-[#07152B] text-sm font-bold rounded-lg transition-colors min-h-[46px] cursor-pointer"
                >
                  <span>{isSw ? 'Chunguza Programu' : 'Explore Programmes'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollToEnquiry('Learning Consultation')}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors min-h-[46px] cursor-pointer"
                >
                  <span>{isSw ? 'Weka Ushauri wa Kujifunza' : 'Book a Learning Consultation'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => scrollToEnquiry()}
                  className="inline-flex items-center gap-2 px-4 py-3 text-slate-200 hover:text-cyan-300 text-sm font-semibold transition-colors min-h-[46px] cursor-pointer"
                >
                  <span>{isSw ? 'Uliza Kuhusu Programu' : 'Enquire About a Programme'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white/[0.06] border border-white/15 rounded-2xl p-6 space-y-5">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="bg-white/[0.06] rounded-xl p-3.5 space-y-1">
                  <Video className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  <p className="font-bold text-white">{SHARP_MINDS_BRAND.primaryPlatform}</p>
                  <p className="text-slate-300">{isSw ? 'Jukwaa kuu la masomo' : 'Primary live classroom'}</p>
                </div>
                <div className="bg-white/[0.06] rounded-xl p-3.5 space-y-1">
                  <MessageCircle className="w-4 h-4 text-emerald-300" aria-hidden="true" />
                  <p className="font-bold text-white">{SHARP_MINDS_BRAND.supportChannel}</p>
                  <p className="text-slate-300">{isSw ? 'Mawasiliano na msaada' : 'Updates & learner support'}</p>
                </div>
              </div>

              <div className="space-y-2 border-t border-white/15 pt-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                  {isSw ? 'Mbinu Yetu ya Msingi' : 'Core Approach'}
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-200">
                  {coreApproach.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Quick Jump Strip */}
          <nav
            aria-label={isSw ? 'Sehemu za Sharp Minds' : 'Sharp Minds sections'}
            className="flex flex-wrap items-center gap-2 pt-5 border-t border-white/15 text-xs font-semibold"
          >
            {[
              { id: 'flagship', en: 'Flagship Programme', sw: 'Programu Kuu' },
              { id: 'departments', en: '5 Departments', sw: 'Idara 5' },
              { id: 'packages', en: 'Packages & Pricing', sw: 'Vifurushi na Bei' },
              { id: 'how-it-works', en: 'How Learning Works', sw: 'Jinsi Inavyofanya Kazi' },
              { id: 'cms-courses', en: 'Confirmed CMS Cohorts', sw: 'Kozi za CMS' },
              { id: 'enquire', en: 'Enquire Now', sw: 'Tuma Ombi' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => scrollToSection(item.id)}
                className="px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.15] text-slate-200 hover:text-white transition-colors cursor-pointer"
              >
                {isSw ? item.sw : item.en}
              </button>
            ))}
          </nav>
        </div>
      </section>

      {/* 2. FLAGSHIP PROGRAMME SPOTLIGHT — Grade 9 English & AI Literacy */}
      <section id="flagship" className="scroll-mt-20 py-14 lg:py-18 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14">
          <div className="bg-[#EFF6FF] border border-blue-200/80 rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#102B55] text-cyan-300 text-xs font-bold uppercase tracking-wider">
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  {isSw ? SHARP_MINDS_FLAGSHIP.badgeSw : SHARP_MINDS_FLAGSHIP.badgeEn}
                </span>
                <span className={`px-2.5 py-1 rounded-md text-xs font-semibold ${flagshipBadge.className}`}>
                  {flagshipBadge.label}
                </span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance leading-tight">
                {isSw ? SHARP_MINDS_FLAGSHIP.titleSw : SHARP_MINDS_FLAGSHIP.titleEn}
              </h2>
              <p className="text-sm sm:text-base text-[#334155] leading-relaxed">
                {isSw ? SHARP_MINDS_FLAGSHIP.summarySw : SHARP_MINDS_FLAGSHIP.summaryEn}
              </p>

              <ul className="space-y-2 pt-1 text-sm text-[#1E293B]">
                {(isSw ? SHARP_MINDS_FLAGSHIP.featuresSw : SHARP_MINDS_FLAGSHIP.featuresEn).map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5 bg-white border border-blue-200 rounded-2xl overflow-hidden shadow-xs">
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden border-b border-blue-100">
                <SafeImage
                  src={GENERATED_MEDIA.grade9EnglishStudy}
                  alt={
                    isSw
                      ? 'Mwanafunzi wa Gredi ya 9 akijifunza Kiingereza na ujuzi wa kidijitali'
                      : 'Kenyan Grade 9 student studying English and digital literacy resources'
                  }
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-6 sm:p-7 space-y-5">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  {isSw ? 'Bei ya Katalogi Inayopendekezwa' : 'Proposed Catalogue Price'}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] tabular-nums">
                  {formatSharpMindsPrice(
                    SHARP_MINDS_FLAGSHIP.priceKes,
                    SHARP_MINDS_FLAGSHIP.priceType,
                    SHARP_MINDS_FLAGSHIP.billingUnit,
                    isSw,
                  )}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(isSw ? SHARP_MINDS_FLAGSHIP.metricsSw : SHARP_MINDS_FLAGSHIP.metricsEn).map((m) => (
                  <div key={m.label} className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-3 text-center">
                    <p className="font-display text-lg font-bold text-[#102B55] tabular-nums">{m.value}</p>
                    <p className="text-[11px] font-medium text-[#64748B]">{m.label}</p>
                  </div>
                ))}
              </div>

              <p className="text-xs text-[#64748B] leading-relaxed">
                {isSw
                  ? '+ Kipindi 1 cha bure cha stadi za maisha kila wiki. Upatikanaji wa usajili unathibitishwa baada ya kuwasilisha ombi.'
                  : '+ 1 complimentary life-skills session weekly. Cohort availability is confirmed upon enquiry.'}
              </p>

              <button
                type="button"
                onClick={() => scrollToEnquiry(SHARP_MINDS_FLAGSHIP.titleEn)}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors min-h-[46px] cursor-pointer"
              >
                <span>{isSw ? 'Uliza Kuhusu Programu Kuu' : 'Enquire About Flagship Programme'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
              </div>
            </div>
          </div>

          {/* Documentary Scene Reel — Zero heavy video download */}
          <div className="mt-12">
            <PhotoStoryReel
              locale={locale}
              eyebrow={isSw ? 'Ndani ya Uzoefu wa Kujifunza' : 'Inside the Learning Experience'}
              heading={
                isSw
                  ? 'Vipindi vya mtandaoni, studio ya nyaraka na mawasiliano ya vitendo'
                  : 'Online coaching, document craftsmanship, and practical communication'
              }
              frames={
                (isSw
                  ? [
                      {
                        id: 'sm-online',
                        src: GENERATED_MEDIA.sharpMindsOnline,
                        alt: 'Mwanafunzi akihudhuria kipindi cha mtandaoni cha Kiingereza na ujuzi wa kidijitali',
                        chapter: '01 · Masomo ya Mtandaoni',
                        title: 'Vipindi vya Google Meet',
                        caption:
                          'Mafunzo ya moja kwa moja ya mtu binafsi na vikundi vidogo yanayolingana na ratiba yako.',
                      },
                      {
                        id: 'sm-docs',
                        src: GENERATED_MEDIA.documentStudio,
                        alt: 'Meza ya kazi ya kisasa yenye kompyuta na jalada la nyaraka',
                        chapter: '02 · Studio ya Nyaraka',
                        title: 'Uhariri wa Nyaraka na CV',
                        caption:
                          'Kazi safi za kitaalamu kwa CV, barua za kazi, ripoti na mapendekezo ya miradi.',
                      },
                      {
                        id: 'sm-speaking',
                        src: GENERATED_MEDIA.youthPresentation,
                        alt: 'Mhitimu akizungumza mbele ya kikundi cha warsha',
                        chapter: '03 · Mawasiliano na Lugha',
                        title: 'Ujasiri wa Kuzungumza',
                        caption:
                          'Mazoezi ya mahojiano, mawasilisho na uandishi wa kitaaluma kwa malengo ya kazi na masomo.',
                      },
                      {
                        id: 'sm-workshop',
                        src: GENERATED_MEDIA.codingWorkshop,
                        alt: 'Walimu na wataalamu wakishiriki katika warsha ya ujuzi wa kidijitali na AI',
                        chapter: '04 · Ujuzi wa Kidijitali & AI',
                        title: 'Mafunzo ya Vitendo ya AI',
                        caption:
                          'Kujifunza zana za kisasa za kidijitali na AI kwa uwajibikaji na matumizi ya moja kwa moja.',
                      },
                    ]
                  : [
                      {
                        id: 'sm-online',
                        src: GENERATED_MEDIA.sharpMindsOnline,
                        alt: 'Kenyan student attending an online English and digital literacy tutoring session on a laptop',
                        chapter: '01 · Live Online Learning',
                        title: 'Google Meet Sessions',
                        caption:
                          'Structured one-on-one and small-group coaching tailored to flexible schedules in Kenya and abroad.',
                      },
                      {
                        id: 'sm-docs',
                        src: GENERATED_MEDIA.documentStudio,
                        alt: 'Editorial desk setup with formatted document workspace and resume folder',
                        chapter: '02 · Document Studio',
                        title: 'Professional Document Support',
                        caption:
                          'Careful preparation and formatting for CVs, cover letters, reports, proposals, and presentations.',
                      },
                      {
                        id: 'sm-speaking',
                        src: GENERATED_MEDIA.youthPresentation,
                        alt: 'Young Kenyan graduate presenting confidently to a small seminar group',
                        chapter: '03 · Language & Communication',
                        title: 'Speaking & Presentation Coaching',
                        caption:
                          'Practical preparation for interviews, academic presentations, and clear workplace communication.',
                      },
                      {
                        id: 'sm-workshop',
                        src: GENERATED_MEDIA.codingWorkshop,
                        alt: 'Kenyan educators and professionals collaborating in a digital literacy and AI workshop',
                        chapter: '04 · Digital & AI Literacy',
                        title: 'Hands-On Digital Skills',
                        caption:
                          'Grounded training in everyday digital tools and responsible AI workflows for learners and educators.',
                      },
                    ]) satisfies StoryFrame[]
              }
            />
          </div>
        </div>
      </section>

      {/* 3. FIVE PROGRAMME DEPARTMENTS */}
      <section id="departments" className="scroll-mt-20 py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div className="space-y-2 max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Idara Tano za Programu' : 'Five Programme Departments'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55]">
                {isSw
                  ? 'Programu za kujifunza, ujuzi na huduma za kitaalamu'
                  : 'Structured learning, practical skills, and document services'}
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
                {isSw
                  ? 'Bei zinazoonyeshwa ni bei za katalogi zinazopendekezwa (KSh) na zinathibitishwa rasmi na msimamizi kabla ya malipo au usajili wowote. Huduma zilizowekwa "Haipatikani" haziko wazi kwa usajili.'
                  : 'Displayed fees are proposed indicative catalogue prices (KSh) pending administrator confirmation before any enrolment or payment. Programmes marked unavailable are not open for enrolment.'}
              </p>
            </div>
          </div>

          {/* Filter Tabs */}
          <div
            role="tablist"
            aria-label={isSw ? 'Chuja idara' : 'Filter departments'}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeDept === 'all'}
              onClick={() => setActiveDept('all')}
              className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                activeDept === 'all'
                  ? 'bg-[#102B55] text-white border-[#102B55]'
                  : 'bg-white text-[#475569] border-slate-200 hover:border-[#2563EB]'
              }`}
            >
              {isSw ? 'Idara Zote (5)' : 'All Departments (5)'}
            </button>
            {SHARP_MINDS_DEPARTMENTS.map((dept) => (
              <button
                key={dept.id}
                type="button"
                role="tab"
                aria-selected={activeDept === dept.id}
                onClick={() => setActiveDept(dept.id)}
                className={`px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors cursor-pointer ${
                  activeDept === dept.id
                    ? 'bg-[#102B55] text-white border-[#102B55]'
                    : 'bg-white text-[#475569] border-slate-200 hover:border-[#2563EB]'
                }`}
              >
                {dept.code}. {isSw ? dept.titleSw : dept.titleEn}
              </button>
            ))}
          </div>

          {/* Department Cards */}
          <div className="space-y-6">
            {visibleDepartments.map((dept) => {
              const Icon = DEPARTMENT_ICONS[dept.id];
              const deptMedia = DEPARTMENT_MEDIA[dept.id];
              return (
                <article
                  key={dept.id}
                  id={dept.id}
                  className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                >
                  <div className="bg-[#F8FAFC] border-b border-slate-200 px-6 sm:px-8 py-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4 min-w-0">
                      <div className="w-full sm:w-44 aspect-[16/10] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 shrink-0">
                        <SafeImage
                          src={deptMedia.src}
                          alt={isSw ? dept.titleSw : dept.titleEn}
                          className={`w-full h-full object-cover ${deptMedia.objectPos}`}
                        />
                      </div>
                      <div className="space-y-1.5 min-w-0">
                        <p className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#2563EB]">
                          <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {isSw ? `Idara ${dept.code}` : `Department ${dept.code}`} · {dept.items.length}{' '}
                            {dept.isServiceStudio
                              ? isSw
                                ? 'huduma'
                                : 'services'
                              : isSw
                                ? 'programu'
                                : 'programmes'}
                          </span>
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
                          {isSw ? dept.titleSw : dept.titleEn}
                        </h3>
                        <p className="text-sm text-[#475569] max-w-2xl leading-relaxed line-clamp-2">
                          {isSw ? dept.descriptionSw : dept.descriptionEn}
                        </p>
                      </div>
                    </div>

                    {dept.id === 'document-studio' && (
                      <button
                        type="button"
                        onClick={() =>
                          scrollToEnquiry('Specialised Document Support (Reports, Proposals, Presentations)')
                        }
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#102B55] hover:bg-[#173A72] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
                      >
                        <span>{isSw ? 'Omba Msaada wa Nyaraka' : 'Request Document Support'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}

                    {dept.id === 'educator-development' && (
                      <button
                        type="button"
                        onClick={() => scrollToEnquiry('School-Based / Group Training Enquiry')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#102B55] hover:bg-[#173A72] text-white text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px] cursor-pointer"
                      >
                        <span>{isSw ? 'Uliza Mafunzo ya Shule' : 'Enquire About School Training'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </div>

                  <div className="divide-y divide-slate-100">
                    {dept.items.map((item) => {
                      const badge = getCatalogueBadge(item.availability, isSw);
                      const isUnavailable = item.availability === 'unavailable';
                      return (
                        <div
                          key={item.id}
                          className="px-6 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#F8FAFC]/80 transition-colors"
                        >
                          <div className="space-y-0.5 min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-display text-sm sm:text-base font-bold text-[#102B55]">
                                {isSw ? item.nameSw : item.nameEn}
                              </h4>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${badge.className}`}>
                                {badge.label}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                            <span className="font-mono text-sm font-bold text-[#102B55] tabular-nums">
                              {formatSharpMindsPrice(
                                item.priceKes,
                                item.priceType,
                                item.billingUnit,
                                isSw,
                              )}
                            </span>
                            {isUnavailable ? (
                              <span className="text-xs font-medium text-slate-400">
                                {isSw ? 'Imefungwa' : 'Closed'}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => scrollToEnquiry(item.nameEn)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer min-h-[36px]"
                              >
                                <span>{isSw ? 'Uliza' : 'Enquire'}</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {dept.id === 'document-studio' && (
                    <div className="bg-[#EFF6FF] border-t border-blue-200/70 px-6 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs sm:text-sm text-[#1E3A8A]">
                        {isSw
                          ? 'Unahitaji ripoti, pendekezo, wasilisho au nyaraka maalum? Tuma maelezo ya kazi yako upate nukuu ya wazi.'
                          : 'Need help with reports, proposals, presentations, or other specialised documents? Send your scope for a tailored quote.'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          scrollToEnquiry('Specialised Document Support (Reports, Proposals, Presentations)')
                        }
                        className="text-xs sm:text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer shrink-0"
                      >
                        {isSw ? 'Omba nukuu maalum →' : 'Request specialised quote →'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. PACKAGES & PRICING SECTION */}
      <section id="packages" className="scroll-mt-20 py-16 lg:py-22 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Vifurushi na Bei' : 'Packages & Pricing'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55]">
              {isSw ? 'Vifurushi vilivyoundwa kwa uwazi' : 'Proposed learning and career packages'}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Bei zote za vifurushi ni bei za kuanzia ("Kuanzia KSh") zinazopendekezwa. Kila kifurushi kinajumuisha tu kilichoelezwa hapa chini—bei ya mwisho na upatikanaji huthibitishwa baada ya kuwasilisha ombi.'
                : 'All package figures are proposed starting prices (“From KSh”). Each package includes strictly what is described below—final scope, availability, and pricing are confirmed before payment.'}
            </p>
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto border border-slate-200 rounded-2xl">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#F8FAFC] border-b border-slate-200">
                <tr className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  <th className="py-3.5 px-6">{isSw ? 'Kifurushi' : 'Package'}</th>
                  <th className="py-3.5 px-6">{isSw ? 'Maelezo' : 'Description'}</th>
                  <th className="py-3.5 px-6">{isSw ? 'Bei ya Kuanzia' : 'Starting Price'}</th>
                  <th className="py-3.5 px-6 text-right">{isSw ? 'Hatua' : 'Action'}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {SHARP_MINDS_PACKAGES.map((pkg) => (
                  <tr key={pkg.id} className="hover:bg-[#F8FAFC]/80 transition-colors">
                    <td className="py-4 px-6 font-display font-bold text-[#102B55]">
                      {isSw ? pkg.nameSw : pkg.nameEn}
                    </td>
                    <td className="py-4 px-6 text-[#475569]">
                      {isSw ? pkg.descriptionSw : pkg.descriptionEn}
                    </td>
                    <td className="py-4 px-6 font-mono font-bold text-[#102B55] tabular-nums whitespace-nowrap">
                      {formatSharpMindsPrice(pkg.priceKes, pkg.priceType, pkg.billingUnit, isSw)}
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button
                        type="button"
                        onClick={() => scrollToEnquiry(`Package: ${pkg.nameEn}`)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline whitespace-nowrap cursor-pointer"
                      >
                        <span>{isSw ? 'Uliza Kifurushi' : 'Enquire'}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
            {SHARP_MINDS_PACKAGES.map((pkg) => (
              <div
                key={pkg.id}
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <h3 className="font-display text-base font-bold text-[#102B55]">
                    {isSw ? pkg.nameSw : pkg.nameEn}
                  </h3>
                  <p className="text-xs text-[#475569] leading-relaxed">
                    {isSw ? pkg.descriptionSw : pkg.descriptionEn}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-slate-200">
                  <span className="font-mono text-sm font-bold text-[#102B55] tabular-nums">
                    {formatSharpMindsPrice(pkg.priceKes, pkg.priceType, pkg.billingUnit, isSw)}
                  </span>
                  <button
                    type="button"
                    onClick={() => scrollToEnquiry(`Package: ${pkg.nameEn}`)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
                  >
                    <span>{isSw ? 'Uliza' : 'Enquire'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. HOW LEARNING WORKS & WHO WE SERVE */}
      <section id="how-it-works" className="scroll-mt-20 py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-14">
          <div className="space-y-7">
            <div className="max-w-3xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Jinsi Kujifunza Kunavyofanya Kazi' : 'How Learning Works'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
                {isSw ? 'Hatua nne rahisi za kuanza' : 'Four clear steps from enquiry to learning'}
              </h2>
              <p className="text-sm text-[#475569]">
                {isSw
                  ? 'Vipindi hufanyika mtandaoni kupitia Google Meet, huku WhatsApp ikitumika kwa mawasiliano na usaidizi wa ziada. Sio kila programu yenye usajili endelevu—upatikanaji huthibitishwa kulingana na ratiba ya kikundi.'
                  : 'Sessions run online via Google Meet, with WhatsApp as our communication and support channel. Not every programme runs continuously—intake dates and group availability are confirmed upon enquiry.'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {howItWorks.map((step) => (
                <div
                  key={step.num}
                  className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2.5"
                >
                  <p className="font-mono text-xs font-bold text-[#2563EB] tabular-nums">{step.num}</p>
                  <h3 className="font-display text-lg font-bold text-[#102B55]">{step.title}</h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Tunaowahudumia' : 'Who We Serve'}
              </p>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
                {isSw ? 'Imeundwa kwa wanafunzi na wataalamu mbalimbali' : 'Supporting learners at every stage'}
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {audiences.map((aud) => {
                const Icon = aud.icon;
                return (
                  <div
                    key={aud.label}
                    className="flex items-center gap-3 bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3.5 text-sm font-medium text-[#102B55]"
                  >
                    <Icon className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                    <span>{aud.label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. LIVE CMS CONFIRMED COURSES */}
      <section id="cms-courses" className="scroll-mt-20 py-16 lg:py-20 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Kozi Zilizothibitishwa kwenye CMS' : 'Live CMS Course Discovery'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
                {isSw ? 'Ratiba zilizochapishwa na kuthibitishwa' : 'Confirmed cohorts published in the CMS'}
              </h2>
              <p className="text-sm text-[#64748B]">
                {isSw
                  ? 'Wasimamizi wanaweza kuchapisha, kusasisha au kufunga kozi wakati wowote kupitia CMS ya tovuti.'
                  : 'Administrators can publish, update, or close confirmed cohorts anytime directly in the existing site CMS.'}
              </p>
            </div>
            {courses.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {CATEGORY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setCategory(opt.value)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      category === opt.value
                        ? 'bg-[#102B55] text-white border-[#102B55]'
                        : 'bg-white text-[#475569] border-slate-200 hover:border-[#2563EB]'
                    }`}
                  >
                    {isSw ? opt.sw : opt.en}
                  </button>
                ))}
              </div>
            )}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <SkeletonCard heightClass="h-56" />
              <SkeletonCard heightClass="h-56" />
              <SkeletonCard heightClass="h-56" />
            </div>
          ) : filteredCourses.length === 0 ? (
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
              <div className="space-y-1.5 max-w-2xl">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {isSw
                    ? 'Hakuna vikundi vilivyowekwa "Wazi" kwenye CMS kwa sasa'
                    : 'No live cohorts currently published as open in the CMS'}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">
                  {isSw
                    ? 'Tunatangaza kozi kuwa wazi tu baada ya ratiba yake kuthibitishwa rasmi. Tuma ombi lako hapa chini kuuliza tarehe zijazo kwa programu yoyote kutoka idara tano hapo juu.'
                    : 'Confirmed cohort dates appear here as soon as they are published by an administrator. Use the enquiry form below to ask about upcoming dates for any programme in the five departments above.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToEnquiry()}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#102B55] hover:bg-[#173A72] text-white text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px] cursor-pointer"
              >
                <span>{isSw ? 'Uliza Tarehe Zijazo' : 'Ask About Upcoming Dates'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredCourses.map((course) => {
                const badge = getCmsAvailabilityBadge(course.availability, isSw);
                const enquiryHref = course.enquiryUrl?.trim();
                const isExternal = Boolean(enquiryHref && /^https?:\/\//i.test(enquiryHref));
                return (
                  <article
                    key={course.id}
                    className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
                  >
                    {course.imageUrl && (
                      <div className="aspect-[16/9] bg-slate-100 overflow-hidden">
                        <SafeImage
                          src={course.imageUrl}
                          alt={pickText(course.titleEn, course.titleSw)}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="p-5 flex-1 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold">
                        <span className={`px-2.5 py-1 rounded ${badge.className}`}>{badge.label}</span>
                        <span className="capitalize text-[#64748B]">{course.deliveryMethod}</span>
                      </div>
                      <h3 className="font-display text-lg font-bold text-[#102B55]">
                        {pickText(course.titleEn, course.titleSw)}
                      </h3>
                      <p className="text-sm text-[#475569] leading-relaxed flex-1">
                        {pickText(course.summaryEn, course.summarySw)}
                      </p>
                      <div className="text-xs text-[#475569] space-y-1 pt-2 border-t border-slate-100">
                        {course.instructorName && (
                          <p>
                            <strong className="text-[#102B55]">
                              {isSw ? 'Mkufunzi:' : 'Educator:'}
                            </strong>{' '}
                            {course.instructorName}
                          </p>
                        )}
                        {course.durationLabel && (
                          <p>
                            <strong className="text-[#102B55]">
                              {isSw ? 'Muda / Bei:' : 'Duration / Fee:'}
                            </strong>{' '}
                            {course.durationLabel}
                          </p>
                        )}
                      </div>
                      {isExternal && enquiryHref ? (
                        <a
                          href={enquiryHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() =>
                            trackEvent('course_enquiry', {
                              course_slug: course.slug,
                              availability: course.availability,
                            })
                          }
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[42px]"
                        >
                          <span>{isSw ? 'Omba au Uliza' : 'Apply or Enquire'}</span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => scrollToEnquiry(course.titleEn)}
                          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[42px] cursor-pointer"
                        >
                          <span>
                            {course.availability === 'open'
                              ? isSw
                                ? 'Omba au Uliza'
                                : 'Apply or Enquire'
                              : isSw
                                ? 'Uliza Upatikanaji'
                                : 'Enquire for Availability'}
                          </span>
                          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 7. ENQUIRY, BOOKING & CONTACT SECTION */}
      <section id="enquire" className="scroll-mt-20 py-16 lg:py-22 bg-[#F4F7FB]">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Wasiliana na Sharp Minds' : 'Enquire & Book'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw
                ? 'Tuma ombi la programu, nyaraka au mafunzo ya shule'
                : 'Enquire about a programme, document, or school training'}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Chagua programu unayotaka na timu ya Sharp Minds itathibitisha upatikanaji, mpangilio wa Google Meet / WhatsApp na bei rasmi.'
                : 'Select the programme or service you are interested in and our team will confirm cohort availability, Google Meet / WhatsApp arrangements, and confirmed pricing.'}
            </p>

            <div className="space-y-2.5 pt-2">
              <button
                type="button"
                onClick={() => setSelectedProgramme('Learning Consultation')}
                className="w-full text-left px-4 py-3 bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl text-sm font-semibold text-[#102B55] transition-colors cursor-pointer"
              >
                {isSw ? '→ Weka Ushauri wa Kujifunza' : '→ Book a Learning Consultation'}
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedProgramme('Specialised Document Support (Reports, Proposals, Presentations)')
                }
                className="w-full text-left px-4 py-3 bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl text-sm font-semibold text-[#102B55] transition-colors cursor-pointer"
              >
                {isSw ? '→ Omba Msaada wa Nyaraka' : '→ Request Document Support'}
              </button>
              <button
                type="button"
                onClick={() => setSelectedProgramme('School-Based / Group Training Enquiry')}
                className="w-full text-left px-4 py-3 bg-white border border-slate-200 hover:border-[#2563EB] rounded-xl text-sm font-semibold text-[#102B55] transition-colors cursor-pointer"
              >
                {isSw ? '→ Uliza Mafunzo ya Shule' : '→ Enquire About School Training'}
              </button>
            </div>

            <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center gap-4 text-xs sm:text-sm">
              <a
                href={`mailto:${OFFICIAL_EMAILS.info}?subject=${encodeURIComponent('Sharp Minds Enquiry')}`}
                onClick={() => trackEvent('course_enquiry', { source: 'learning_direct_email' })}
                className="inline-flex items-center gap-1.5 font-semibold text-[#2563EB] hover:underline"
              >
                <Mail className="w-4 h-4" aria-hidden="true" />
                <span>{OFFICIAL_EMAILS.info}</span>
              </a>
              <Link
                to={localizedPath('/contact')}
                className="font-semibold text-[#102B55] hover:text-[#2563EB] hover:underline"
              >
                {isSw ? 'Ukurasa wa Wasiliana Nasi →' : 'Contact Page →'}
              </Link>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 shadow-xs">
            <SharpMindsEnquiryForm
              selectedProgramme={selectedProgramme}
              onProgrammeChange={setSelectedProgramme}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
