import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CalendarRange,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  Lock,
  Maximize2,
  MessageSquare,
  Settings,
  ShieldCheck,
  Sparkles,
  Users,
  WifiOff,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isAdminRole } from '../lib/supabase/auth.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../lib/supabase/config.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedPageBySlug } from '../lib/public-data.ts';
import { trackEvent } from '../lib/analytics.ts';
import { SITE_CANONICAL_ORIGIN } from '../lib/ecosystem.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { ContactForm } from '../components/ContactForm.tsx';
import { RevealBlock } from '../components/SectionMotion.tsx';
import type { PageRecord, SiteSettingsPublic } from '../types/database.ts';

type FeatureCategory = 'all' | 'academics' | 'operations' | 'communication';

export function MwalimuHubProductPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, localizedPath, pickText } = useLanguage();
  const { hash } = useLocation();
  const { roles } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const isAdmin = isAdminRole(roles);
  const isSw = locale === 'sw';

  const [cmsProductPage, setCmsProductPage] = useState<PageRecord | null>(null);
  const [featureFilter, setFeatureFilter] = useState<FeatureCategory>('all');
  const [previewImageOpen, setPreviewImageOpen] = useState(false);

  const externalUrl = settings.externalPlatformUrl?.trim() || DEFAULT_MWALIMU_HUB_TOOL_URL;
  const openNewTab = settings.externalPlatformOpenNewTab !== false;
  const primaryHref = externalUrl || localizedPath('/contact');
  const primaryIsExternal = Boolean(externalUrl);

  useEffect(() => {
    let active = true;
    fetchPublishedPageBySlug('mwalimu-hub-product').then((page) => {
      if (active) setCmsProductPage(page);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace(/^#/, '');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  useEffect(() => {
    if (!previewImageOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewImageOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [previewImageOpen]);

  const seoTitle = isSw
    ? 'Mwalimu Hub | Mfumo wa Usimamizi wa Shule kwa Shule za Kenya'
    : 'Mwalimu Hub | School Management System for Kenyan Schools';
  const seoDesc = isSw
    ? 'Gundua Mwalimu Hub, jukwaa la kidijitali la usimamizi wa shule kutoka Hart Technologies kwa rekodi za wanafunzi, tathmini, ripoti na utawala wa shule.'
    : 'Discover Mwalimu Hub, a digital school management platform by Hart Technologies for learner records, academic assessment, reporting and school administration.';

  const faqs = useMemo(
    () =>
      isSw
        ? [
            {
              q: 'Mwalimu Hub ni nini?',
              a: 'Mwalimu Hub ni jukwaa la kidijitali la usimamizi wa shule na elimu lililotengenezwa na kumilikiwa na Hart Technologies kusaidia shule za Kenya kupanga taarifa za kitaaluma, kusimamia shughuli za kila siku na kukumbatia mageuzi ya kidijitali.',
            },
            {
              q: 'Nani anaweza kutumia Mwalimu Hub?',
              a: 'Imeundwa kwa wamiliki na wakurugenzi wa shule, walimu wakuu, manaibu walimu wakuu, walimu, wanafunzi, na wazazi au walezi—kila mmoja akipata ufikiaji unaolingana na jukumu na ruhusa zake.',
            },
            {
              q: 'Je, Mwalimu Hub imeundwa kwa shule za Kenya?',
              a: 'Ndiyo. Imeundwa kwa kuzingatia uhalisia wa shule za Kenya, majukumu ya walimu, utawala wa shule na mazingira tofauti ya miundombinu.',
            },
            {
              q: 'Je, Mwalimu Hub inasaidia usimamizi wa kitaaluma wa CBC/CBE?',
              a: 'Ndiyo, inasaidia kupanga taarifa za tathmini, alama, maendeleo ya wanafunzi na ripoti za kitaaluma zinazoendana na kazi za kila siku za shule chini ya CBC/CBE. Haidai kuwa na idhini rasmi ya serikali.',
            },
            {
              q: 'Je, Mwalimu Hub ina usimamizi wa wanafunzi na walimu?',
              a: 'Ndiyo. Jukwaa linatoa zana za kupanga rekodi za wanafunzi na taarifa za walimu na wafanyakazi pamoja na uratibu wa majukumu.',
            },
            {
              q: 'Je, shule zinaweza kusimamia matokeo na kadi za ripoti?',
              a: 'Ndiyo. Mwalimu Hub inasaidia usimamizi wa matokeo, muhtasari wa utendaji, orodha za ubora (merit lists) na kadi za ripoti za kidijitali.',
            },
            {
              q: 'Je, Mwalimu Hub inafanya kazi bila intaneti (offline)?',
              a: 'Mwalimu Hub inaendelezwa kwa mtazamo wa offline-first kwa baadhi ya kazi za kila siku zinazoungwa mkono. Hata hivyo, huduma zinazohitaji mtandao kama usaidizi wa kidijitali wa mtandaoni na usawazishaji zinahitaji intaneti—hatuahidi utendaji kamili bila intaneti.',
            },
            {
              q: 'Je, Mwalimu Hub ni bure?',
              a: 'Kazi za msingi za usimamizi wa shule zimekusudiwa kubaki bure. Rasilimali maalum za ziada au huduma za kulipia zinaweza kutozwa kando kwa uwazi kabla ya malipo yoyote. Thibitisha bei rasmi kwenye jukwaa halisi.',
            },
            {
              q: 'Shule inawezaje kuanza?',
              a: 'Tuma ombi la ufikiaji wa shule kupitia fomu iliyo kwenye ukurasa huu au ukurasa wa Wasiliana Nasi. Baada ya ombi lako kukaguliwa, shule yako itapokea mwaliko rasmi kabla ya kuingia kwenye jukwaa, kuwezesha akaunti na kupanga taarifa za shule, walimu na wanafunzi.',
            },
            {
              q: 'Shule inawezaje kuwasiliana na timu ya Mwalimu Hub?',
              a: 'Unaweza kutuma ujumbe kupitia fomu iliyo kwenye ukurasa huu, kutembelea ukurasa wa Wasiliana Nasi, au kuwasiliana kupitia barua pepe rasmi za tovuti.',
            },
          ]
        : [
            {
              q: 'What is Mwalimu Hub?',
              a: 'Mwalimu Hub is a digital school management and education platform developed and owned by Hart Technologies to support Kenyan schools in organising academic information, managing everyday school activities, and embracing practical digital transformation.',
            },
            {
              q: 'Who can use Mwalimu Hub?',
              a: 'It serves school owners and directors, headteachers, deputy headteachers, teachers, learners, and parents or guardians—with every user accessing only the areas permitted by their assigned role.',
            },
            {
              q: 'Is Mwalimu Hub designed for Kenyan schools?',
              a: 'Yes. It is developed around the everyday realities of Kenyan schools, teacher workflows, academic reporting needs, and varying school infrastructure.',
            },
            {
              q: 'Does Mwalimu Hub support CBC/CBE-related academic management?',
              a: 'Yes. It supports organising learner records, assessment information, academic results, and reporting workflows suited to CBC/CBE school contexts. It does not claim official government endorsement or integration.',
            },
            {
              q: 'Does Mwalimu Hub have learner and teacher management?',
              a: 'Yes. The platform includes modules for organising learner records alongside teacher and staff administration and responsibility coordination.',
            },
            {
              q: 'Can schools manage academic results and report cards?',
              a: 'Yes. Mwalimu Hub supports assessment and marks management, performance summaries, merit lists, and digital report cards to simplify academic reporting.',
            },
            {
              q: 'Does Mwalimu Hub work offline?',
              a: 'Mwalimu Hub is being developed around an offline-first approach for supported everyday workflows. Connected services—such as online intelligent assistance and cloud sync—require internet access. We do not promise complete offline availability for every feature.',
            },
            {
              q: 'Is Mwalimu Hub free?',
              a: 'Essential school management functionality is intended to remain free. Selected premium resources and additional services may be offered separately under clearly displayed pricing arrangements before any payment. Always confirm current pricing on the live platform.',
            },
            {
              q: 'How can a school get started?',
              a: 'Submit a school access request using the enquiry form on this page or through our Contact page. After your request is reviewed, your school receives an official invite before accessing the platform, activating your account, and setting up school details, staff, and learners.',
            },
            {
              q: 'How can a school contact the Mwalimu Hub team?',
              a: 'Use the school enquiry form on this page, visit our Contact page, or write directly to our configured official email addresses.',
            },
          ],
    [isSw],
  );

  const structuredData = useMemo(
    () => [
      {
        '@type': 'SoftwareApplication',
        name: 'Mwalimu Hub',
        applicationCategory: 'EducationalApplication',
        operatingSystem: 'Web',
        description: seoDesc,
        publisher: {
          '@type': 'Organization',
          name: 'Hart Technologies',
        },
        creator: {
          '@type': 'Organization',
          name: 'Hart Technologies',
        },
        url: externalUrl || `${SITE_CANONICAL_ORIGIN}/${locale}/products/mwalimu-hub`,
      },
      {
        '@type': 'FAQPage',
        mainEntity: faqs.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: {
            '@type': 'Answer',
            text: item.a,
          },
        })),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: isSw ? 'Nyumbani' : 'Home',
            item: `${SITE_CANONICAL_ORIGIN}/${locale}`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: isSw ? 'Kuhusu Mwalimu Hub' : 'About Mwalimu Hub',
            item: `${SITE_CANONICAL_ORIGIN}/${locale}/platform`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: 'Mwalimu Hub',
            item: `${SITE_CANONICAL_ORIGIN}/${locale}/products/mwalimu-hub`,
          },
        ],
      },
    ],
    [seoDesc, externalUrl, locale, faqs, isSw],
  );

  usePageSeo(seoTitle, seoDesc, structuredData, {
    ogImage: GENERATED_MEDIA.academicPlatform,
    canonicalPath: `/${locale}/products/mwalimu-hub`,
  });

  const features = useMemo(
    () =>
      isSw
        ? [
            {
              icon: Users,
              category: 'operations' as const,
              name: 'Usimamizi wa Wanafunzi',
              desc: 'Rekodi za wanafunzi, madarasa na usajili mahali pamoja.',
              image: GENERATED_MEDIA.heroEducators,
              objectPos: 'object-top',
            },
            {
              icon: ClipboardCheck,
              category: 'academics' as const,
              name: 'Usimamizi wa Tathmini na Alama',
              desc: 'Rekodi alama za tathmini na matokeo kwa mpangilio wazi.',
              image: GENERATED_MEDIA.reportCardsAssessment,
              objectPos: 'object-top',
            },
            {
              icon: BarChart3,
              category: 'academics' as const,
              name: 'Muhtasari wa Utendaji',
              desc: 'Tazama mwenendo wa masomo na madarasa kwa haraka.',
              image: GENERATED_MEDIA.digitalEd,
              objectPos: 'object-center',
            },
            {
              icon: CheckCircle2,
              category: 'academics' as const,
              name: 'Orodha za Ubora (Merit Lists)',
              desc: 'Andaa na kagua orodha za ubora za muhula kwa uwazi.',
              image: GENERATED_MEDIA.academicPlatform,
              objectPos: 'object-center',
            },
            {
              icon: FileSpreadsheet,
              category: 'academics' as const,
              name: 'Kadi za Ripoti za Kidijitali',
              desc: 'Wasilisha ripoti za maendeleo bila kazi nyingi za mikono.',
              image: GENERATED_MEDIA.documentStudio,
              objectPos: 'object-center',
            },
            {
              icon: GraduationCap,
              category: 'operations' as const,
              name: 'Usimamizi wa Walimu na Wafanyakazi',
              desc: 'Taarifa za walimu na uratibu wa majukumu ya shule.',
              image: GENERATED_MEDIA.teacherDev,
              objectPos: 'object-top',
            },
            {
              icon: Calendar,
              category: 'operations' as const,
              name: 'Ratiba (Timetables)',
              desc: 'Panga vipindi vya masomo kwa madarasa na walimu.',
              image: GENERATED_MEDIA.schoolTimetable,
              objectPos: 'object-center',
            },
            {
              icon: CalendarRange,
              category: 'operations' as const,
              name: 'Kalenda za Kitaaluma',
              desc: 'Tarehe muhimu za muhula, mitihani na shughuli za shule.',
              image: GENERATED_MEDIA.summitNairobi,
              objectPos: 'object-center',
            },
            {
              icon: MessageSquare,
              category: 'communication' as const,
              name: 'Mawasiliano ya Shule',
              desc: 'Shiriki matangazo na taarifa muhimu kwa wazazi na walimu.',
              image: GENERATED_MEDIA.parentTeacherMeeting,
              objectPos: 'object-top',
            },
            {
              icon: Layers,
              category: 'operations' as const,
              name: 'Utawala wa Shule wa Kidijitali',
              desc: 'Unganisha shughuli za shule katika mfumo mmoja salama.',
              image: GENERATED_MEDIA.schoolAdminDesk,
              objectPos: 'object-top',
            },
          ]
        : [
            {
              icon: Users,
              category: 'operations' as const,
              name: 'Learner Management',
              desc: 'Learner profiles, classes, and enrolment records in one place.',
              image: GENERATED_MEDIA.heroEducators,
              objectPos: 'object-top',
            },
            {
              icon: ClipboardCheck,
              category: 'academics' as const,
              name: 'Assessment and Marks Management',
              desc: 'Capture assessment marks and results consistently.',
              image: GENERATED_MEDIA.reportCardsAssessment,
              objectPos: 'object-top',
            },
            {
              icon: BarChart3,
              category: 'academics' as const,
              name: 'Performance Summaries',
              desc: 'Clear class and subject summaries to guide planning.',
              image: GENERATED_MEDIA.digitalEd,
              objectPos: 'object-center',
            },
            {
              icon: CheckCircle2,
              category: 'academics' as const,
              name: 'Merit Lists',
              desc: 'Structured merit lists across classes and school terms.',
              image: GENERATED_MEDIA.academicPlatform,
              objectPos: 'object-center',
            },
            {
              icon: FileSpreadsheet,
              category: 'academics' as const,
              name: 'Digital Report Cards',
              desc: 'Clean digital reports with less repetitive manual work.',
              image: GENERATED_MEDIA.documentStudio,
              objectPos: 'object-center',
            },
            {
              icon: GraduationCap,
              category: 'operations' as const,
              name: 'Teacher and Staff Management',
              desc: 'Staff records and teaching responsibilities neatly organised.',
              image: GENERATED_MEDIA.teacherDev,
              objectPos: 'object-top',
            },
            {
              icon: Calendar,
              category: 'operations' as const,
              name: 'Timetables',
              desc: 'Lesson schedules keeping classes and teachers aligned.',
              image: GENERATED_MEDIA.schoolTimetable,
              objectPos: 'object-center',
            },
            {
              icon: CalendarRange,
              category: 'operations' as const,
              name: 'Academic Calendars',
              desc: 'Key term milestones, exams, and school events in one view.',
              image: GENERATED_MEDIA.summitNairobi,
              objectPos: 'object-center',
            },
            {
              icon: MessageSquare,
              category: 'communication' as const,
              name: 'School Communication',
              desc: 'Timely updates shared through supported school channels.',
              image: GENERATED_MEDIA.parentTeacherMeeting,
              objectPos: 'object-top',
            },
            {
              icon: Layers,
              category: 'operations' as const,
              name: 'Digital School Administration',
              desc: 'Everyday school workflows united in one platform.',
              image: GENERATED_MEDIA.schoolAdminDesk,
              objectPos: 'object-top',
            },
          ],
    [isSw],
  );

  const visibleFeatures = useMemo(
    () => (featureFilter === 'all' ? features : features.filter((f) => f.category === featureFilter)),
    [features, featureFilter],
  );

  const rolesList = isSw
    ? [
        {
          role: 'Wamiliki na Wakurugenzi wa Shule',
          desc: 'Taarifa za shule zilizopangwa na mwonekano bora wa shughuli muhimu za taasisi.',
        },
        {
          role: 'Walimu Wakuu',
          desc: 'Usimamizi wa shule, uangalizi wa kitaaluma na ufikiaji wa ripoti zinazohitajika.',
        },
        {
          role: 'Manaibu Walimu Wakuu',
          desc: 'Uratibu mzuri wa masuala ya kitaaluma na kiutawala kila siku.',
        },
        {
          role: 'Walimu',
          desc: 'Usimamizi wa taarifa za wanafunzi, rekodi za tathmini na uandaaji wa ripoti.',
        },
        {
          role: 'Wanafunzi',
          desc: 'Ufikiaji wa taarifa husika kupitia akaunti zilizoidhinishwa.',
        },
        {
          role: 'Wazazi na Walezi',
          desc: 'Mawasiliano muhimu ya shule kupitia njia zinazotumika na zilizoidhinishwa.',
        },
      ]
    : [
        {
          role: 'School Owners and Directors',
          desc: 'Organised school information and clearer visibility into relevant operations.',
        },
        {
          role: 'Headteachers',
          desc: 'School administration, academic oversight, and timely access to relevant reports.',
        },
        {
          role: 'Deputy Headteachers',
          desc: 'Structured academic and administrative coordination across teams.',
        },
        {
          role: 'Teachers',
          desc: 'Organised learner information, assessment records, and academic reporting.',
        },
        {
          role: 'Learners',
          desc: 'Access to relevant academic information through authorised accounts.',
        },
        {
          role: 'Parents and Guardians',
          desc: 'Relevant school communication delivered through supported channels.',
        },
      ];

  const howItWorks = isSw
    ? [
        { step: '01', title: 'Ombi la ufikiaji wa shule', desc: 'Shule inatuma ombi la kuanza kutumia Mwalimu Hub kupitia timu yetu.' },
        { step: '02', title: 'Mapitio na mwaliko rasmi', desc: 'Baada ya mapitio, shule inapokea mwaliko rasmi kabla ya kupata ufikiaji.' },
        { step: '03', title: 'Usanidi wa akaunti na shule', desc: 'Washa akaunti iliyoalikwa na uweke wasifu, madarasa na muundo wa muhula.' },
        { step: '04', title: 'Mpangilio wa wanafunzi na walimu', desc: 'Ongeza na panga wanafunzi, walimu na ruhusa kulingana na majukumu.' },
        { step: '05', title: 'Usimamizi wa taaluma na ripoti', desc: 'Rekodi tathmini, alama, muhtasari, orodha za ubora na kadi za ripoti.' },
        { step: '06', title: 'Usimamizi endelevu wa shule', desc: 'Endelea kuratibu shughuli muhimu za shule kila muhula.' },
      ]
    : [
        { step: '01', title: 'School access request', desc: 'Your school submits an onboarding request through our team.' },
        { step: '02', title: 'Review and official invite', desc: 'Once reviewed, your school receives an official invite before accessing the platform.' },
        { step: '03', title: 'Account activation and setup', desc: 'Activate your invited account and configure school profile, classes, and terms.' },
        { step: '04', title: 'Learner and teacher organisation', desc: 'Add and organise learners, teachers, and role-based permissions.' },
        { step: '05', title: 'Academic management and reporting', desc: 'Record assessments, marks, summaries, merit lists, and report cards.' },
        { step: '06', title: 'Continued school management', desc: 'Maintain organised academic operations across every term.' },
      ];

  const benefits = isSw
    ? [
        'Taarifa za shule zilizopangwa vizuri zaidi.',
        'Utawala wa kitaaluma wenye mpangilio thabiti.',
        'Usimamizi rahisi zaidi wa rekodi za tathmini.',
        'Msaada wa vitendo kwa ripoti za kitaaluma.',
        'Uratibu bora wa shughuli na kalenda za shule.',
        'Ufikiaji unaozingatia majukumu na ruhusa.',
        'Jukwaa lililoundwa kwa uhalisia wa shule za Kenya.',
        'Bidhaa inayokua kwa kuzingatia mahitaji halisi ya shule.',
      ]
    : [
        'Better-organised school information.',
        'More structured academic administration.',
        'Easier management of assessment information.',
        'Practical support for academic reporting.',
        'Better organisation of everyday school activities.',
        'Role-based access to relevant information.',
        'Designed around Kenyan school realities.',
        'An evolving product focused on practical school needs.',
      ];

  const onboardingSteps = isSw
    ? [
        'Tuma ombi la ufikiaji wa shule kupitia fomu iliyo hapa chini.',
        'Timu yetu inakagua ombi na kuthibitisha mahitaji ya shule yako.',
        'Pokea mwaliko rasmi wa shule kabla ya kuingia kwenye Mwalimu Hub.',
        'Washa akaunti yako na uweke taarifa za msingi na muundo wa shule.',
        'Panga madarasa, wanafunzi na walimu walioidhinishwa kwa majukumu yao.',
        'Anza kutumia vipengele vinavyopatikana kwa shule yako.',
      ]
    : [
        'Submit a school access request using the enquiry form below.',
        'Our team reviews your request and confirms your school’s onboarding details.',
        'Receive your official school invite before accessing Mwalimu Hub.',
        'Activate your account and set up your school profile and term structure.',
        'Organise classes, learners, and authorised staff with appropriate roles.',
        'Begin using the available school management features.',
      ];

  return (
    <div className="bg-[#F4F7FB]">
      {/* Breadcrumb bar */}
      <div className="bg-white border-b border-slate-200/80">
        <nav
          aria-label="Breadcrumb"
          className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 py-3 flex flex-wrap items-center gap-2 text-xs text-[#64748B]"
        >
          <Link to={localizedPath('/')} className="hover:text-[#2563EB]">
            {isSw ? 'Nyumbani' : 'Home'}
          </Link>
          <span aria-hidden="true">/</span>
          <Link to={localizedPath('/platform')} className="hover:text-[#2563EB]">
            {isSw ? 'Kuhusu Mwalimu Hub' : 'About Mwalimu Hub'}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-[#102B55]">Mwalimu Hub</span>
        </nav>
      </div>

      {/* SECTION A: PRODUCT HERO */}
      <section className="bg-white border-b border-slate-200 py-12 lg:py-20">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Bidhaa ya Hart Technologies' : 'A Product by Hart Technologies'}
            </p>
            <h1
              className="font-display font-bold tracking-tight text-[#102B55] text-balance leading-[1.08]"
              style={{ fontSize: 'clamp(2.1rem, 4vw, 3.5rem)' }}
            >
              {isSw
                ? 'Shule Moja. Mazingira Mamoja ya Kidijitali.'
                : 'One School. One Connected Digital Environment.'}
            </h1>
            <p className="font-display text-lg sm:text-xl font-semibold text-[#1E3A8A]">
              {isSw
                ? 'Simamia shule yako. Wawezeshe walimu wako. Unganisha jamii yako ya shule.'
                : 'Manage your school. Empower your teachers. Keep your school community connected.'}
            </p>
            <p className="text-base text-[#475569] leading-relaxed max-w-xl">
              {isSw
                ? 'Mwalimu Hub inaleta shughuli muhimu za usimamizi wa shule katika jukwaa moja la kidijitali, ikizisaidia shule za Kenya kupanga taarifa za kitaaluma, kurahisisha utawala na kukumbatia mageuzi ya kidijitali.'
                : 'Mwalimu Hub brings essential school management activities together in one digital platform, helping Kenyan schools organise academic information, simplify administration and embrace practical digital transformation.'}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('school-enquiry');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold rounded-lg transition-colors min-h-[46px] cursor-pointer"
              >
                <span>{isSw ? 'Omba Mwaliko wa Shule' : 'Request School Invite'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const el = document.getElementById('features');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex items-center gap-2 px-5 py-3 bg-[#F4F7FB] hover:bg-slate-200/70 text-[#102B55] border border-slate-300 text-sm font-semibold rounded-lg transition-colors min-h-[46px] cursor-pointer"
              >
                <span>{isSw ? 'Chunguza Vipengele' : 'Explore Features'}</span>
              </button>

              {primaryIsExternal && (
                <a
                  href={primaryHref}
                  target={openNewTab ? '_blank' : '_self'}
                  rel={openNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'product_hero_invited' })}
                  className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#102B55] hover:text-[#2563EB] transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Tayari Umealikwa? Ingia' : 'Already Invited? Sign In'}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}

              {isAdmin && (
                <Link
                  to="/admin?section=settings"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#102B55] border border-slate-300 rounded-lg hover:bg-[#F4F7FB] min-h-[46px]"
                >
                  <Settings className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                  <span>{externalUrl ? 'Edit Platform URL' : 'Set Platform URL'}</span>
                </Link>
              )}
            </div>
            <p className="text-xs text-[#64748B]">
              {isSw
                ? 'Inamilikiwa na kuendelezwa na Hart Technologies · Teachers in Tech ni mpango husiana, si mmiliki wa Mwalimu Hub.'
                : 'Developed and owned by Hart Technologies · Teachers in Tech is a related programme, not the owner of Mwalimu Hub.'}
            </p>
          </div>

          {/* LCP Hero Image — Eager, High Priority, Lightbox Viewable */}
          <div className="lg:col-span-6 space-y-2.5">
            <button
              type="button"
              onClick={() => setPreviewImageOpen(true)}
              className="group relative block w-full aspect-[16/10] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100 shadow-lg cursor-zoom-in text-left focus-visible:outline-2 focus-visible:outline-[#2563EB]"
              aria-label={isSw ? 'Panua picha ya Mwalimu Hub' : 'Enlarge Mwalimu Hub visual preview'}
            >
              <img
                src={GENERATED_MEDIA.academicPlatform}
                alt={
                  isSw
                    ? 'Mfano wa mazingira ya kidijitali ya usimamizi wa shule ya Mwalimu Hub'
                    : 'Visual preview of the Mwalimu Hub school management digital workspace'
                }
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
              />
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#07152B]/75 text-white text-xs font-medium absolute right-3 bottom-3 backdrop-blur-xs">
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isSw ? 'Tazama kwa ukubwa' : 'View larger'}</span>
              </span>
            </button>
            <p className="text-[11px] text-[#64748B]">
              {isSw
                ? 'Picha ya utambulisho wa kazi za shule za kidijitali. Huduma halisi zinapatikana kwenye jukwaa rasmi.'
                : 'Illustrative workspace visual. Live product screens are accessed on the separate Mwalimu Hub platform.'}
            </p>
          </div>
        </div>
      </section>

      {/* SECTION B: WHAT IS MWALIMU HUB? */}
      <section className="py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <RevealBlock className="lg:col-span-5 space-y-4">
            <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-slate-200 bg-white">
              <img
                src={GENERATED_MEDIA.schoolAdminDesk}
                alt={
                  isSw
                    ? 'Mwalimu mkuu wa shule ya Kenya akisoma na kupanga rekodi za shule kidijitali'
                    : 'Kenyan school headteacher organising academic plans and registers with a laptop'
                }
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover object-top"
              />
            </div>
          </RevealBlock>
          <RevealBlock delay={0.06} className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Mwalimu Hub ni Nini?' : 'What Is Mwalimu Hub?'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance leading-tight">
              {isSw
                ? 'Nyumba moja iliyopangwa kwa shughuli za kila siku za shule'
                : 'One organised digital home for everyday school operations'}
            </h2>
            <p className="text-base text-[#334155] leading-relaxed">
              {cmsProductPage
                ? pickText(cmsProductPage.bodyEn, cmsProductPage.bodySw)
                : isSw
                  ? 'Mwalimu Hub ni jukwaa la kidijitali la usimamizi wa shule na elimu lililotengenezwa na Hart Technologies kusaidia shule za Kenya kupanga taarifa za kitaaluma, kusimamia shughuli za kila siku na kukumbatia mageuzi ya kidijitali.'
                  : 'Mwalimu Hub is a digital school management and education platform developed by Hart Technologies to support Kenyan schools in organising academic information, managing everyday school activities and embracing practical digital transformation.'}
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Badala ya kutawanya taarifa za wanafunzi, alama za tathmini, ripoti na mawasiliano katika madaftari na majedwali tofauti, Mwalimu Hub huwapa viongozi wa shule, walimu, wanafunzi na wazazi nafasi inayoeleweka kulingana na jukumu la kila mmoja.'
                : 'Instead of scattering learner records, assessment marks, reports, and notices across notebooks and separate spreadsheets, Mwalimu Hub organises core workflows so school leaders, teachers, learners, and parents each have clear, role-appropriate access.'}
            </p>
            <div className="pt-1 flex flex-wrap items-center gap-5 text-sm font-semibold">
              <Link
                to={localizedPath('/platform')}
                className="inline-flex items-center gap-1.5 text-[#2563EB] hover:underline"
              >
                <span>{isSw ? 'Soma hadithi kamili ya Mwalimu Hub' : 'Read About Mwalimu Hub'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={localizedPath('/about#who-powers-us')}
                className="inline-flex items-center gap-1.5 text-[#102B55] hover:text-[#2563EB] hover:underline"
              >
                <span>{isSw ? 'Kuhusu Hart Technologies' : 'About Hart Technologies'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* SECTION C: SCHOOL MANAGEMENT FEATURES (10 Cards with Working Category Filters) */}
      <section id="features" className="scroll-mt-20 py-16 lg:py-22 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Vipengele vya Usimamizi' : 'School Management Features'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55]">
                {isSw ? 'Maeneo kumi muhimu ndani ya Mwalimu Hub' : 'Ten core school management capabilities'}
              </h2>
              <p className="text-sm sm:text-base text-[#64748B]">
                {isSw
                  ? 'Vipengele hivi vinawakilisha mwelekeo halisi wa bidhaa; upatikanaji maalum unathibitishwa kwenye jukwaa rasmi.'
                  : 'Grounded in practical everyday school operations. Confirm live module availability on the Mwalimu Hub platform.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter features">
              {(
                [
                  { id: 'all', en: 'All (10)', sw: 'Zote (10)' },
                  { id: 'academics', en: 'Academics', sw: 'Taaluma' },
                  { id: 'operations', en: 'Operations', sw: 'Utawala' },
                  { id: 'communication', en: 'Communication', sw: 'Mawasiliano' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={featureFilter === tab.id}
                  onClick={() => setFeatureFilter(tab.id)}
                  className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    featureFilter === tab.id
                      ? 'bg-[#102B55] text-white'
                      : 'bg-[#F4F7FB] text-[#475569] hover:text-[#102B55]'
                  }`}
                >
                  {isSw ? tab.sw : tab.en}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {visibleFeatures.map((feat) => {
              const Icon = feat.icon;
              return (
                <div
                  key={feat.name}
                  className="group bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB]/60 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors"
                >
                  <div>
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-200/70">
                      <SafeImage
                        src={feat.image}
                        alt={feat.name}
                        className={`w-full h-full object-cover ${feat.objectPos} transition-transform duration-300 group-hover:scale-[1.03]`}
                      />
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex items-start gap-2">
                        <Icon className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                        <h3 className="font-display text-sm sm:text-base font-bold text-[#102B55] leading-snug">
                          {feat.name}
                        </h3>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed line-clamp-2">
                        {feat.desc}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={localizedPath('/platform#capabilities')}
                    className="px-4 pb-4 inline-flex items-center gap-1 text-xs font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>{isSw ? 'Maelezo zaidi' : 'Learn more'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION D: WHO BENEFITS? */}
      <section className="py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Nani Ananufaika?' : 'Who Benefits?'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55]">
              {isSw ? 'Ufikiaji unaolinda majukumu ya kila mmoja' : 'Clear value for every school role'}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed flex items-start gap-2">
              <Lock className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
              <span>
                {isSw
                  ? 'Ufikiaji wa taarifa unadhibitiwa kulingana na majukumu na ruhusa rasmi za kila mtumiaji.'
                  : 'All access is controlled according to user roles and permissions set by the school.'}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {rolesList.map((item) => (
              <div
                key={item.role}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-2"
              >
                <h3 className="font-display text-lg font-bold text-[#102B55]">{item.role}</h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION E: BUILT FOR KENYAN SCHOOLS */}
      <section className="py-16 lg:py-22 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Imejengwa kwa Shule za Kenya' : 'Built for Kenyan Schools'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Inaelewa CBC/CBE na uhalisia wa kila siku wa shule zetu'
                : 'Shaped around CBC, CBE, and everyday Kenyan school realities'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Mwalimu Hub imetengenezwa kwa kuzingatia mazingira ya elimu ya Kenya—kuanzia tathmini za CBC na CBE, ufuatiliaji wa maendeleo ya mwanafunzi, ripoti za kitaaluma, hadi majukumu ya walimu na utawala wa shule.'
                : 'Mwalimu Hub reflects the practical day-to-day needs of Kenyan education: CBC and CBE assessment management, academic reporting, learner progress tracking, teacher responsibilities, school administration, and steady digital transformation.'}
            </p>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed">
              {isSw
                ? 'Kwa uwazi: Mwalimu Hub ni bidhaa binafsi ya Hart Technologies na haidai kuwa na idhini au muunganisho rasmi wa serikali.'
                : 'For transparency: Mwalimu Hub is an independent platform by Hart Technologies and makes no claim of government endorsement, accreditation, or official integration.'}
            </p>
          </div>
          <div className="lg:col-span-6 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            {(isSw
              ? [
                  'CBC na CBE',
                  'Usimamizi wa Tathmini',
                  'Ripoti za Kitaaluma',
                  'Maendeleo ya Mwanafunzi',
                  'Majukumu ya Walimu',
                  'Utawala wa Shule',
                ]
              : [
                  'CBC and CBE',
                  'Assessment Management',
                  'Academic Reporting',
                  'Learner Progress',
                  'Teacher Responsibilities',
                  'School Administration',
                ]
            ).map((tag) => (
              <div
                key={tag}
                className="bg-[#EFF6FF] border border-blue-200/80 rounded-xl p-4 text-center text-xs sm:text-sm font-semibold text-[#102B55]"
              >
                {tag}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION F: HOW THE PLATFORM WORKS */}
      <section className="py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Jinsi Inavyofanya Kazi' : 'How the Platform Works'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Hatua sita za usimamizi uliopangwa' : 'Six clear steps from setup to daily use'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {howItWorks.map((item) => (
              <div key={item.step} className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
                <p className="font-mono text-xs font-bold text-[#2563EB] tabular-nums">{item.step}</p>
                <h3 className="font-display text-base sm:text-lg font-bold text-[#102B55]">
                  {item.title}
                </h3>
                <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION G: CONNECTED SCHOOL EXPERIENCE */}
      <section className="py-16 lg:py-22 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Uzoefu wa Shule Iliyounganishwa' : 'Connected School Experience'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw
                ? 'Shughuli za shule zikifanya kazi pamoja'
                : 'How core school workflows connect in one platform'}
            </h2>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Badala ya mifumo iliyotengwa, taarifa za utawala, walimu, taaluma na mawasiliano zinashirikiana katika mazingira mamoja. Huduma za nje hazijawasilishwa kuwa tayari zimeunganishwa zote.'
                : 'Administration, teachers, academic records, and communication connect around one structured workspace—while keeping claims honest about which external integrations are live.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-center">
            <div className="space-y-4">
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-[#102B55]">
                  {isSw ? 'Utawala wa Shule' : 'School Administration'}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isSw ? 'Usimamizi wa madarasa, ratiba na kalenda.' : 'Class setup, calendars, timetables, and oversight.'}
                </p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-[#102B55]">
                  {isSw ? 'Walimu na Wafanyakazi' : 'Teachers & Staff'}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isSw ? 'Majukumu, alama na uandaaji wa ripoti.' : 'Assigned responsibilities, mark entry, and reporting.'}
                </p>
              </div>
            </div>

            <div className="bg-[#102B55] text-white rounded-2xl p-8 text-center space-y-2 shadow-md">
              <Building2 className="w-7 h-7 text-cyan-300 mx-auto" aria-hidden="true" />
              <p className="font-display text-xl font-bold">Mwalimu Hub</p>
              <p className="text-xs text-slate-300 leading-relaxed">
                {isSw
                  ? 'Kiini kilichopangwa cha taarifa za shule'
                  : 'Shared, role-controlled school workspace'}
              </p>
            </div>

            <div className="space-y-4">
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-[#102B55]">
                  {isSw ? 'Taarifa za Kitaaluma' : 'Academic Information'}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isSw ? 'Tathmini, muhtasari na kadi za ripoti.' : 'Assessments, merit lists, summaries, and report cards.'}
                </p>
              </div>
              <div className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5">
                <h3 className="font-display text-base font-bold text-[#102B55]">
                  {isSw ? 'Mawasiliano ya Shule' : 'School Communication'}
                </h3>
                <p className="text-xs text-[#475569] mt-1">
                  {isSw ? 'Taarifa muhimu kwa walimu, wanafunzi na wazazi.' : 'Updates shared via supported communication channels.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION H & I: OFFLINE-FIRST + ADDITIONAL SERVICES & PRICING PHILOSOPHY */}
      <section className="py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* H: Offline-First */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Offline-First & Mtandaoni' : 'Offline-First & Connected Features'}
            </p>
            <h2 className="font-display text-2xl font-bold text-[#102B55]">
              {isSw ? 'Kazi za kila siku hata mtandao ukiwa mdogo' : 'Designed for real connectivity conditions'}
            </h2>
            <p className="text-sm text-[#475569] leading-relaxed">
              {isSw
                ? 'Mwalimu Hub inaendelezwa kwa mtazamo wa offline-first kwa baadhi ya shughuli za kila siku zinazoungwa mkono.'
                : 'Mwalimu Hub is being developed around an offline-first approach for supported everyday school workflows.'}
            </p>
            <div className="space-y-3 pt-1">
              <div className="flex items-start gap-3 text-sm text-[#334155]">
                <WifiOff className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  {isSw
                    ? 'Mtiririko wa kazi uliothibitishwa kusaidia offline unaweza kufikiwa wakati mtandao haupatikani.'
                    : 'Only specifically supported everyday workflows operate in offline-assisted mode.'}
                </span>
              </div>
              <div className="flex items-start gap-3 text-sm text-[#334155]">
                <Cloud className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
                <span>
                  {isSw
                    ? 'Huduma za mtandaoni kama usaidizi wa akili bandia (AI) na usawazishaji zinahitaji intaneti.'
                    : 'Connected services—such as online intelligent assistance and syncing—require internet access.'}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#64748B] pt-1">
              {isSw
                ? 'Hatuahidi upatikanaji kamili wa vipengele vyote bila intaneti.'
                : 'Complete offline availability is not promised for all features.'}
            </p>
          </div>

          {/* I: Additional Services & Pricing Philosophy */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Huduma za Ziada & Falsafa ya Bei' : 'Additional Services & Pricing Philosophy'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#102B55]">
                {isSw ? 'Mwelekeo mpana na uwazi wa gharama' : 'Wider platform direction and transparent pricing'}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
              {(isSw
                ? [
                    { label: 'Rasilimali za kujifunza kidijitali', status: 'Mpango / Ziada' },
                    { label: 'Huduma za tija kwa walimu', status: 'Mpango / Ziada' },
                    { label: 'Zana za ratiba na mipango', status: 'Inaendelezwa' },
                    { label: 'Usaidizi wa kielimu wa AI', status: 'Mpango (Mtandao)' },
                    { label: 'Huduma za mawasiliano', status: 'Kulingana na njia' },
                    { label: 'Miunganisho mingine ya elimu', status: 'Mpango' },
                  ]
                : [
                    { label: 'Digital learning resources', status: 'Planned / Optional' },
                    { label: 'Teacher productivity services', status: 'Planned / Optional' },
                    { label: 'Timetable & planning tools', status: 'In Active Focus' },
                    { label: 'AI-assisted educational support', status: 'Planned (Online)' },
                    { label: 'Communication services', status: 'Channel Dependent' },
                    { label: 'Additional educational integrations', status: 'Planned' },
                  ]
              ).map((svc) => (
                <div
                  key={svc.label}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl px-4 py-3 flex items-center justify-between gap-2"
                >
                  <span className="font-medium text-[#172033]">{svc.label}</span>
                  <span className="text-[11px] font-semibold text-[#2563EB] shrink-0">
                    {svc.status}
                  </span>
                </div>
              ))}
            </div>

            <div className="bg-[#EFF6FF] border border-blue-200/80 rounded-xl p-4 space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#1E3A8A] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
                <span>{isSw ? 'Falsafa ya Bei' : 'Intended Pricing Philosophy'}</span>
              </p>
              <p className="text-xs sm:text-sm text-[#334155] leading-relaxed">
                {isSw
                  ? 'Kazi za msingi za usimamizi wa shule zimekusudiwa kubaki bure. Rasilimali maalum na huduma za ziada zinaweza kutozwa kando kwa uwazi kabla ya malipo yoyote.'
                  : 'Essential school management functionality is intended to remain free. Selected premium resources and additional services may be charged separately under clearly displayed pay-per-use or other arrangements communicated before payment. No unapproved prices are listed here.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION J: WHY CHOOSE MWALIMU HUB? */}
      <section className="py-16 lg:py-22 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-8">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Kwa Nini Mwalimu Hub?' : 'Why Choose Mwalimu Hub?'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Manufaa ya vitendo kwa shule yako' : 'Practical benefits grounded in daily school life'}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {benefits.map((b) => (
              <div
                key={b}
                className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-5 flex items-start gap-3"
              >
                <Check className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
                <span className="text-sm font-medium text-[#172033] leading-snug">{b}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION K: GETTING STARTED + SCHOOL ENQUIRY FORM */}
      <section id="school-enquiry" className="scroll-mt-20 py-16 lg:py-22 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Ukaribisho wa Shule (Kwa Mwaliko)' : 'Invite-Only School Onboarding'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
                {isSw ? 'Tuma ombi, pokea mwaliko, kisha anza' : 'Request access, receive an invite, then onboard'}
              </h2>
              <p className="text-sm text-[#475569] leading-relaxed">
                {isSw
                  ? 'Ili kulinda uaminifu na usaidizi mzuri wa kuanza, shule hutuma ombi la ufikiaji na kupokea mwaliko rasmi kabla ya kuingia kwenye Mwalimu Hub.'
                  : 'To keep onboarding structured and supported, every school sends an access request and receives an official invite before accessing Mwalimu Hub.'}
              </p>
            </div>

            <ol className="space-y-3">
              {onboardingSteps.map((step, idx) => (
                <li
                  key={step}
                  className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex items-center gap-3.5 text-sm font-medium text-[#172033]"
                >
                  <span className="w-7 h-7 rounded-full bg-[#EFF6FF] text-[#2563EB] font-mono text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {primaryIsExternal && (
                <a
                  href={primaryHref}
                  target={openNewTab ? '_blank' : '_self'}
                  rel={openNewTab ? 'noopener noreferrer' : undefined}
                  onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'product_onboarding_invited' })}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-slate-300 hover:border-[#2563EB] text-[#102B55] hover:text-[#2563EB] text-sm font-semibold rounded-lg min-h-[46px] transition-colors"
                >
                  <span>{isSw ? 'Tayari Umealikwa? Ingia' : 'Already Invited? Sign In'}</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              )}
              <Link
                to={localizedPath('/teachers-in-tech')}
                className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#102B55] hover:text-[#2563EB]"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>{isSw ? 'Mafunzo ya Teachers in Tech' : 'Related: Teachers in Tech'}</span>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="space-y-1">
              <h3 className="font-display text-xl font-bold text-[#102B55]">
                {isSw ? 'Omba Mwaliko wa Shule' : 'Request a School Invite'}
              </h3>
              <p className="text-sm text-[#64748B]">
                {isSw
                  ? 'Tuma ombi lako hapa chini ukitaja jina la shule na maelezo ya mawasiliano. Timu yetu itakagua ombi na kukutumia mwaliko rasmi.'
                  : 'Submit your school’s details below to request onboarding. Our team will review your request and send an official invite before access is granted.'}
              </p>
            </div>
            <ContactForm />
          </div>
        </div>
      </section>

      {/* FAQ SECTION (10 Expandable Questions) */}
      <section id="faq" className="scroll-mt-20 py-16 lg:py-22 bg-white border-b border-slate-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="space-y-2 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">FAQ</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Maswali Yanayoulizwa Mara kwa Mara' : 'Frequently Asked Questions'}
            </h2>
          </div>

          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {faqs.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="cursor-pointer list-none flex items-center justify-between gap-4 font-display text-base font-semibold text-[#102B55]">
                  <span>{item.q}</span>
                  <span
                    aria-hidden="true"
                    className="text-[#2563EB] text-xl font-bold transition-transform group-open:rotate-45 shrink-0"
                  >
                    +
                  </span>
                </summary>
                <p className="pt-2.5 text-sm text-[#475569] leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION L: FINAL CONVERSION SECTION */}
      <section className="py-16 lg:py-22 bg-[#07152B] text-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-8 text-center space-y-6">
          <ShieldCheck className="w-8 h-8 text-cyan-300 mx-auto" aria-hidden="true" />
          <h2
            className="font-display font-bold tracking-tight text-white text-balance"
            style={{ fontSize: 'clamp(1.8rem, 3.6vw, 3rem)' }}
          >
            {isSw ? 'Shule Yako Inastahili Zana Bora.' : 'Your School Deserves Better Tools.'}
          </h2>
          <p className="text-base sm:text-lg text-slate-200 max-w-2xl mx-auto leading-relaxed">
            {isSw
              ? 'Anza kuchunguza njia iliyopangwa zaidi ya kusimamia shughuli za kila siku za shule yako.'
              : "Start exploring a more organised way to manage your school's everyday activities."}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <button
              type="button"
              onClick={() => {
                const el = document.getElementById('school-enquiry');
                if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }}
              className="inline-flex items-center gap-2 px-7 py-3.5 bg-[#06B6D4] hover:bg-cyan-300 text-[#07152B] text-sm sm:text-base font-bold rounded-lg transition-colors min-h-[48px] cursor-pointer"
            >
              <span>{isSw ? 'Omba Mwaliko wa Shule' : 'Request School Invite'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            {primaryIsExternal ? (
              <a
                href={primaryHref}
                target={openNewTab ? '_blank' : '_self'}
                rel={openNewTab ? 'noopener noreferrer' : undefined}
                onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'product_footer_invited' })}
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/30 text-sm sm:text-base font-semibold rounded-lg transition-colors min-h-[48px]"
              >
                <span>{isSw ? 'Tayari Umealikwa? Ingia' : 'Already Invited? Sign In'}</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <Link
                to={localizedPath('/contact')}
                className="inline-flex items-center gap-2 px-7 py-3.5 bg-white/10 hover:bg-white/20 text-white border border-white/30 text-sm sm:text-base font-semibold rounded-lg transition-colors min-h-[48px]"
              >
                <span>{isSw ? 'Zungumza na Timu Yetu' : 'Talk to Our Team'}</span>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Lightbox Modal for Product Visual Preview */}
      <AnimatePresence>
        {previewImageOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Mwalimu Hub visual preview"
            initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0 }}
            onClick={() => setPreviewImageOpen(false)}
            className="fixed inset-0 z-50 bg-[#07152B]/90 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
          >
            <motion.div
              initial={shouldReduceMotion ? false : { scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={shouldReduceMotion ? { opacity: 0 } : { scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl w-full bg-[#07152B] rounded-2xl overflow-hidden border border-white/15 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setPreviewImageOpen(false)}
                aria-label="Close preview"
                className="absolute right-3 top-3 z-10 w-10 h-10 rounded-full bg-[#07152B]/80 hover:bg-[#07152B] text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
              <img
                src={GENERATED_MEDIA.academicPlatform}
                alt="Mwalimu Hub visual preview"
                className="w-full h-auto max-h-[82vh] object-contain"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
