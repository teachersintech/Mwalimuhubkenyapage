import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Globe2,
  Laptop,
  Mail,
  PenTool,
  UserCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isCmsOwnerEmail } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedCourses } from '../lib/public-data.ts';
import { trackEvent } from '../lib/analytics.ts';
import { OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { CourseAvailability, CourseCategory, CourseRecord } from '../types/database.ts';

const CATEGORY_OPTIONS: { value: 'all' | CourseCategory; en: string; sw: string }[] = [
  { value: 'all', en: 'All Categories', sw: 'Makundi Yote' },
  { value: 'english-communication', en: 'English & Communication', sw: 'Kiingereza na Mawasiliano' },
  { value: 'academic-writing', en: 'Academic & Professional Writing', sw: 'Uandishi wa Kitaaluma' },
  { value: 'digital-ai-skills', en: 'Digital Skills & AI Literacy', sw: 'Ujuzi wa Kidijitali na AI' },
  { value: 'career-migration-english', en: 'Career & Migration English', sw: 'Kiingereza cha Kazi na Uhamiaji' },
  { value: 'other', en: 'Other Courses', sw: 'Kozi Nyingine' },
];

function getAvailabilityBadge(availability: CourseAvailability, isSw: boolean) {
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

export function LearningPage() {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const { user, isCmsOwner } = useAuth();
  const [searchParams] = useSearchParams();
  const isSw = locale === 'sw';
  const allowStaffPreview =
    searchParams.get('preview') === 'true' && Boolean(user && (isCmsOwner || isCmsOwnerEmail(user.email)));

  const [courses, setCourses] = useState<CourseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'all' | CourseCategory>('all');

  useEffect(() => {
    let active = true;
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

  const structuredData = useMemo(
    () =>
      courses.length > 0
        ? courses.map((course) => ({
            '@type': 'Course',
            name: course.titleEn,
            description: course.summaryEn,
            provider: {
              '@type': 'Organization',
              name: 'Sharp Minds Skills & Learning',
              email: OFFICIAL_EMAILS.info,
            },
            educationalCredentialAwarded: undefined,
            hasCourseInstance:
              course.availability === 'open'
                ? {
                    '@type': 'CourseInstance',
                    courseMode: course.deliveryMethod,
                  }
                : undefined,
          }))
        : undefined,
    [courses],
  );

  usePageSeo(t.meta.learningTitle, t.meta.learningDesc, structuredData);

  const focusAreas = isSw
    ? [
        {
          icon: Globe2,
          title: 'Kiingereza na Mawasiliano',
          detail:
            'Inafaa kwa wanafunzi, walimu na wataalamu wanaotaka kuongeza ujasiri katika kuzungumza, kusikiliza, na kuwasilisha hoja zao kwa uwazi katika mahojiano, mikutano na maisha ya kila siku.',
        },
        {
          icon: PenTool,
          title: 'Uandishi wa Kitaaluma na Kitaalamu',
          detail:
            'Hujenga uwezo wa kupanga mawazo, kuandika insha, ripoti za kazi, mapendekezo na barua pepe rasmi zilizo na mtiririko mzuri na usahihi wa lugha.',
        },
        {
          icon: Laptop,
          title: 'Ujuzi wa Kidijitali na Uelewa wa AI',
          detail:
            'Mafunzo ya vitendo ya kutumia zana za kisasa za kidijitali na akili bandia kwa tija na uwajibikaji katika masomo, ufundishaji na kazi za kila siku.',
        },
        {
          icon: Briefcase,
          title: 'Kiingereza cha Kazi na Uhamiaji',
          detail:
            'Maandalizi mahususi ya lugha na mawasiliano ya mahali pa kazi kwa watu wanaojiandaa kwa fursa za kitaaluma za kimataifa au safari za uhamiaji wa kikazi.',
        },
      ]
    : [
        {
          icon: Globe2,
          title: 'English & Communication Skills',
          detail:
            'Designed for learners, educators, and professionals building everyday fluency, clear pronunciation, active listening, and confidence in presentations, meetings, and interviews.',
        },
        {
          icon: PenTool,
          title: 'Academic & Professional Writing',
          detail:
            'Practical guidance on organising arguments, drafting strong essays and research work, writing concise reports, and producing clear workplace communication.',
        },
        {
          icon: Laptop,
          title: 'Digital Skills & AI Literacy',
          detail:
            'Hands-on training covering everyday digital productivity tools and responsible, practical AI workflows for study, research, teaching, and modern careers.',
        },
        {
          icon: Briefcase,
          title: 'Career & Migration-Related English',
          detail:
            'Targeted language and workplace communication coaching tailored for people preparing for career transitions, global teams, or migration-related English goals.',
        },
      ];

  return (
    <PageContainer maxWidth="6xl" className="space-y-12 lg:space-y-16">
      <div className="space-y-5">
        <PageHeader
          eyebrow="Sharp Minds Skills & Learning"
          title={
            isSw
              ? 'Mafunzo ya Mtandaoni na Waelimishaji Waliothibitishwa'
              : 'Online-First Learning Delivered by Verified Educators'
          }
          description={
            isSw
              ? 'Sharp Minds Skills & Learning inawaleta pamoja wanafunzi na waelimishaji waliothibitishwa katika mazingira ya mtandaoni yanayobadilika kulingana na ratiba ya mwanafunzi. Ili kulinda uaminifu, kozi hutangazwa kuwa wazi hapa tu baada ya ratiba na upatikanaji wake kuthibitishwa kwenye CMS.'
              : 'Sharp Minds Skills & Learning connects learners with flexible, online-first courses taught by verified educators—focusing on practical communication, writing, digital fluency, and career readiness. For transparency, courses appear as open only once their schedule and availability are confirmed in the CMS.'
          }
        />
        <div className="flex flex-wrap items-center gap-3">
          <a
            href={`mailto:${OFFICIAL_EMAILS.info}?subject=${encodeURIComponent('Sharp Minds Course Enquiry')}`}
            onClick={() => trackEvent('course_enquiry', { source: 'learning_hero' })}
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px]"
          >
            <Mail className="w-4 h-4" aria-hidden="true" />
            <span>{isSw ? 'Uliza Kuhusu Kozi' : 'Enquire About Courses'}</span>
          </a>
          <Link
            to={localizedPath('/contact')}
            className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 text-[#102B55] text-sm font-semibold rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors min-h-[46px]"
          >
            <span>{t.nav.contact}</span>
          </Link>
        </div>
      </div>

      {/* Why Online-First with Verified Educators */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-8 space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {isSw ? 'Njia Yetu ya Kujifunza' : 'How Sharp Minds Works'}
          </p>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
            {isSw
              ? 'Mafunzo yenye maelekezo ya moja kwa moja badala ya video zilizosahaulika'
              : 'Guided learning built for real progress, wherever you study from'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {isSw
              ? 'Badala ya kuwaacha wanafunzi peke yao na nyenzo zisizo na msaada, Sharp Minds inaunganisha vipindi vya mtandaoni na waelimishaji waliothibitishwa wanaotoa mrejesho wa kweli, mazoezi yanayoendana na malengo yako, na uelewa wa muktadha wa kazi na elimu.'
              : 'Strong communication and digital skills grow through feedback and practice, not passive reading. Sharp Minds pairs online convenience with verified educators who guide learners step by step—helping students, teachers, and working professionals apply what they learn immediately.'}
          </p>
        </div>
        <div className="lg:col-span-4 flex lg:justify-end">
          <div className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-xl px-4 py-3">
            <UserCheck className="w-5 h-5 text-[#2563EB] shrink-0" aria-hidden="true" />
            <span>{isSw ? 'Waelimishaji Waliothibitishwa' : 'Verified Educators'}</span>
          </div>
        </div>
      </section>

      <section className="space-y-6">
        <div className="space-y-1.5 max-w-3xl">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw ? 'Maeneo Kuu ya Mafunzo' : 'Core Learning Areas'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
            {isSw
              ? 'Chunguza njia nne za kujifunza zinazoweza kutolewa kupitia ratiba zinazothibitishwa na waelimishaji.'
              : 'Explore four core skill pathways offered online as confirmed cohorts open.'}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {focusAreas.map((area) => {
            const Icon = area.icon;
            return (
              <div
                key={area.title}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <div className="w-9 h-9 rounded-lg bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-bold text-[#102B55]">{area.title}</h3>
                <p className="text-xs sm:text-sm text-[#475569] leading-relaxed">{area.detail}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Orodha ya Kozi' : 'Course Discovery'}
            </h2>
            <p className="text-sm text-[#64748B]">
              {isSw
                ? 'Inasasishwa moja kwa moja kutoka kwenye CMS.'
                : 'Updated directly through the site CMS.'}
            </p>
          </div>
          {courses.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setCategory(opt.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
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
            <SkeletonCard heightClass="h-64" />
            <SkeletonCard heightClass="h-64" />
            <SkeletonCard heightClass="h-64" />
          </div>
        ) : filteredCourses.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#F4F7FB] text-[#2563EB] flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-2 max-w-xl mx-auto">
              <h3 className="font-display text-xl font-bold text-[#102B55]">
                {isSw
                  ? 'Hakuna kozi zilizothibitishwa kwa sasa'
                  : 'No courses currently marked open'}
              </h3>
              <p className="text-sm text-[#475569] leading-relaxed">
                {isSw
                  ? 'Sharp Minds Skills & Learning huchapisha kozi hapa mara tu ratiba na upatikanaji wake vinapothibitishwa kwenye CMS. Tuma swali kwa timu yetu ili kupata taarifa kuhusu kozi zijazo au mahitaji maalum ya kikundi.'
                  : 'Sharp Minds Skills & Learning only advertises courses as open once their schedule and availability are confirmed in the CMS. Reach out to ask about upcoming cohorts, one-on-one support, or group training enquiries.'}
              </p>
            </div>
            <a
              href={`mailto:${OFFICIAL_EMAILS.info}?subject=${encodeURIComponent('Upcoming Sharp Minds Courses Enquiry')}`}
              onClick={() => trackEvent('course_enquiry', { source: 'learning_empty_state' })}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors min-h-[44px]"
            >
              <span>{isSw ? 'Uliza Kuhusu Kozi Zijazo' : 'Enquire About Upcoming Cohorts'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => {
              const badge = getAvailabilityBadge(course.availability, isSw);
              const enquiryHref =
                course.enquiryUrl?.trim() ||
                `mailto:${OFFICIAL_EMAILS.info}?subject=${encodeURIComponent(`Course Enquiry: ${course.titleEn}`)}`;
              const isExternal = /^https?:\/\//i.test(enquiryHref);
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
                            {isSw ? 'Muda:' : 'Duration:'}
                          </strong>{' '}
                          {course.durationLabel}
                        </p>
                      )}
                    </div>
                    <a
                      href={enquiryHref}
                      target={isExternal ? '_blank' : undefined}
                      rel={isExternal ? 'noopener noreferrer' : undefined}
                      onClick={() =>
                        trackEvent('course_enquiry', {
                          course_slug: course.slug,
                          availability: course.availability,
                        })
                      }
                      className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#102B55] text-white text-xs font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[42px]"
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
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </PageContainer>
  );
}
