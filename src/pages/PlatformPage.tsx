import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  ClipboardCheck,
  Compass,
  ExternalLink,
  FileSpreadsheet,
  GraduationCap,
  Handshake,
  Layers,
  MessageSquare,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isAdminRole } from '../lib/supabase/auth.ts';
import { DEFAULT_MWALIMU_HUB_TOOL_URL } from '../lib/supabase/config.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { trackEvent } from '../lib/analytics.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import {
  BookmarkZoomOverlay,
  ChapterRail,
  ParallaxFrame,
  RevealBlock,
} from '../components/SectionMotion.tsx';
import { useNetworkProfile } from '../hooks/useNetworkProfile.ts';
import type { SiteSettingsPublic } from '../types/database.ts';

export function PlatformPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, localizedPath } = useLanguage();
  const { roles } = useAuth();
  const { shouldReduceMotion } = useNetworkProfile();
  const isAdmin = isAdminRole(roles);
  const isSw = locale === 'sw';

  const [activeModule, setActiveModule] = useState(0);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState('what-is-it');

  const externalUrl = settings.externalPlatformUrl?.trim() || DEFAULT_MWALIMU_HUB_TOOL_URL;
  const openNewTab = settings.externalPlatformOpenNewTab !== false;

  const softwareJsonLd = useMemo(
    () => ({
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'Mwalimu Hub',
      applicationCategory: 'EducationalApplication',
      operatingSystem: 'Web',
      description: t.sections.platformSub,
      creator: {
        '@type': 'Organization',
        name: 'Hart Technologies',
      },
      url: externalUrl || undefined,
    }),
    [t.sections.platformSub, externalUrl],
  );

  usePageSeo(t.meta.platformTitle, t.sections.platformSub, softwareJsonLd, {
    ogImage: GENERATED_MEDIA.academicPlatform,
  });

  const chapters = useMemo(
    () =>
      isSw
        ? [
            {
              id: 'what-is-it',
              letter: 'M',
              label: 'Mwalimu Hub ni Nini',
              description: 'Utambulisho na kusudi la mfumo.',
            },
            {
              id: 'why-we-built-it',
              letter: 'W',
              label: 'Kwa Nini Tuliijenga',
              description: 'Changamoto za shule za Kenya na suluhu.',
            },
            {
              id: 'vision-mission',
              letter: 'V',
              label: 'Maono na Dhamira',
              description: 'Tunacholenga na jinsi tunavyokitekeleza.',
            },
            {
              id: 'capabilities',
              letter: 'C',
              label: 'Inachofanya',
              description: 'Sehemu nane kuu za usimamizi wa shule.',
            },
            {
              id: 'who-uses-it',
              letter: 'U',
              label: 'Wanaoitumia',
              description: 'Majukumu na ufikiaji salama kwa kila mtumiaji.',
            },
            {
              id: 'kenyan-context',
              letter: 'K',
              label: 'Mazingira ya Kenya',
              description: 'CBC/CBE na kanuni tano za utekelezaji.',
            },
            {
              id: 'ecosystem-direction',
              letter: 'D',
              label: 'Mwelekeo Wetu',
              description: 'Hart Technologies, Teachers in Tech na hatua zijazo.',
            },
            {
              id: 'join-mwalimu-hub',
              letter: 'J',
              label: 'Jiunge Nasi',
              description: 'Njia za kuanza na ahadi yetu.',
            },
          ]
        : [
            {
              id: 'what-is-it',
              letter: 'M',
              label: 'What Is It',
              description: 'Identity and purpose of Mwalimu Hub.',
            },
            {
              id: 'why-we-built-it',
              letter: 'W',
              label: 'Why We Built It',
              description: 'Everyday school realities & challenges.',
            },
            {
              id: 'vision-mission',
              letter: 'V',
              label: 'Vision & Mission',
              description: 'Where we aim and how we work.',
            },
            {
              id: 'capabilities',
              letter: 'C',
              label: 'What It Does',
              description: 'Eight core school management areas.',
            },
            {
              id: 'who-uses-it',
              letter: 'U',
              label: 'Who Uses It',
              description: 'Role-based access across a school community.',
            },
            {
              id: 'kenyan-context',
              letter: 'K',
              label: 'Built for Kenya',
              description: 'CBC/CBE context & five guiding principles.',
            },
            {
              id: 'ecosystem-direction',
              letter: 'D',
              label: 'Where We Go Next',
              description: 'Hart Technologies, ecosystem & roadmap.',
            },
            {
              id: 'join-mwalimu-hub',
              letter: 'J',
              label: 'Join the Journey',
              description: 'Ways to engage and our promise.',
            },
          ],
    [isSw],
  );

  const challenges = isSw
    ? [
        'Taarifa za wanafunzi zinahifadhiwa katika sehemu nyingi tofauti.',
        'Rekodi za tathmini zinakuwa ngumu kupanga na kupata haraka.',
        'Kuandaa ripoti za kitaaluma kunahitaji kazi nyingi za kurudia kwa mkono.',
        'Mawasiliano ya shule yanakuwa yaliyotawanyika.',
        'Wasimamizi wanaweza kupata shida kuona picha kamili ya matokeo.',
        'Walimu hutumia muda mwingi kwenye kazi za kiutawala badala ya kufundisha.',
        'Zana nyingi za kidijitali haziunganishwi, ni ghali, au haziendani na uhalisia wa shule.',
      ]
    : [
        'Learner information is maintained across multiple disconnected places.',
        'Assessment records become difficult to organise and retrieve quickly.',
        'Preparing academic reports involves repetitive manual work every term.',
        'School communication becomes fragmented across informal channels.',
        'Administrators struggle to get a clear picture of academic performance.',
        'Teachers spend valuable classroom time on avoidable administrative tasks.',
        'Digital tools can feel disconnected, costly, or unsuited to daily school life.',
      ];

  const missionPoints = isSw
    ? [
        'Kutengeneza teknolojia kulingana na mahitaji halisi ya shule.',
        'Kurahisisha michakato ya kila siku ya kiutawala.',
        'Kusaidia tathmini na ripoti za kitaaluma zilizopangwa.',
        'Kuhimiza mageuzi ya kidijitali yenye uwajibikaji.',
        'Kujenga zana zinazohudumia wadau tofauti wa shule.',
        'Kuboresha bidhaa zetu daima kupitia mrejesho na uzoefu.',
      ]
    : [
        'Developing technology around real, everyday school needs.',
        'Simplifying routine administrative processes across the term.',
        'Supporting organised academic assessment and reporting.',
        'Encouraging responsible, deliberate digital transformation.',
        'Building tools that serve every authorised school stakeholder.',
        'Continuously improving through feedback and practical experience.',
      ];

  const modules = useMemo(
    () =>
      isSw
        ? [
            {
              id: 'learners',
              num: '01',
              short: 'Wanafunzi',
              title: 'Usimamizi wa Wanafunzi',
              icon: Users,
              image: GENERATED_MEDIA.heroEducators,
              objectPos: 'object-top',
              body: 'Shule zinahitaji taarifa sahihi na zilizopangwa za wanafunzi. Mwalimu Hub hutoa zana za kusimamia rekodi za wanafunzi na kupanga taarifa muhimu za kiutawala na kitaaluma—kupunguza mafaili yaliyotawanyika.',
            },
            {
              id: 'assessment',
              num: '02',
              short: 'Tathmini & Alama',
              title: 'Tathmini za Kitaaluma na Matokeo',
              icon: ClipboardCheck,
              image: GENERATED_MEDIA.reportCardsAssessment,
              objectPos: 'object-top',
              body: 'Tathmini ni msingi wa kuelewa maendeleo ya mwanafunzi. Mwalimu Hub inasaidia kupanga alama za tathmini na matokeo ya kitaaluma ili kuandaa ripoti kwa mpangilio mzuri.',
            },
            {
              id: 'analysis',
              num: '03',
              short: 'Uchambuzi & Merit Lists',
              title: 'Uchambuzi wa Utendaji na Orodha za Ubora',
              icon: BarChart3,
              image: GENERATED_MEDIA.academicPlatform,
              objectPos: 'object-center',
              body: 'Muhtasari wa utendaji na orodha za ubora (merit lists) husaidia shule kukagua matokeo na kufanya maamuzi—zikikamilisha uamuzi wa kitaaluma wa mwalimu.',
            },
            {
              id: 'reports',
              num: '04',
              short: 'Kadi za Ripoti',
              title: 'Kadi za Ripoti za Kidijitali',
              icon: FileSpreadsheet,
              image: GENERATED_MEDIA.documentStudio,
              objectPos: 'object-center',
              body: 'Zana za kadi za ripoti zimerahisisha mpangilio na uwasilishaji wa maendeleo ya mwanafunzi bila kazi nyingi za kurudia za mikono.',
            },
            {
              id: 'staff',
              num: '05',
              short: 'Walimu & Wafanyakazi',
              title: 'Usimamizi wa Walimu na Wafanyakazi',
              icon: GraduationCap,
              image: GENERATED_MEDIA.teacherDev,
              objectPos: 'object-top',
              body: 'Simamia taarifa za walimu na uratibu wa majukumu ya kitaaluma kwa uwazi na mpangilio mzuri.',
            },
            {
              id: 'schedules',
              num: '06',
              short: 'Ratiba & Kalenda',
              title: 'Ratiba na Kalenda za Kitaaluma',
              icon: Calendar,
              image: GENERATED_MEDIA.schoolTimetable,
              objectPos: 'object-center',
              body: 'Panga ratiba za masomo na kalenda za kitaaluma ili kuratibu vipindi, shughuli na tarehe muhimu za muhula.',
            },
            {
              id: 'communication',
              num: '07',
              short: 'Mawasiliano',
              title: 'Mawasiliano na Taarifa za Shule',
              icon: MessageSquare,
              image: GENERATED_MEDIA.parentTeacherMeeting,
              objectPos: 'object-top',
              body: 'Unganisha wasimamizi, walimu, wanafunzi na wazazi kwa usambazaji wa taarifa muhimu kupitia njia zinazoungwa mkono.',
            },
            {
              id: 'digital-admin',
              num: '08',
              short: 'Utawala wa Kidijitali',
              title: 'Usimamizi wa Shule wa Kidijitali',
              icon: Layers,
              image: GENERATED_MEDIA.schoolAdminDesk,
              objectPos: 'object-top',
              body: 'Leta shughuli muhimu za shule katika mazingira mamoja yaliyounganishwa—kupunguza mgawanyiko wa mifumo na karatasi.',
            },
          ]
        : [
            {
              id: 'learners',
              num: '01',
              short: 'Learner Management',
              title: 'Learner Management',
              icon: Users,
              image: GENERATED_MEDIA.heroEducators,
              objectPos: 'object-top',
              body: 'Organise learner profiles and academic records in one structured workspace—reducing fragmented paper files so authorised staff find what they need quickly.',
            },
            {
              id: 'assessment',
              num: '02',
              short: 'Assessment & Results',
              title: 'Academic Assessment & Results Management',
              icon: ClipboardCheck,
              image: GENERATED_MEDIA.reportCardsAssessment,
              objectPos: 'object-top',
              body: 'Capture and organise assessment marks and academic results consistently across subjects, helping teams move smoothly toward reliable reporting.',
            },
            {
              id: 'analysis',
              num: '03',
              short: 'Analysis & Merit Lists',
              title: 'Performance Analysis & Merit Lists',
              icon: BarChart3,
              image: GENERATED_MEDIA.academicPlatform,
              objectPos: 'object-center',
              body: 'Performance summaries and merit-list tools help schools review outcomes and guide planning—designed to complement educator judgement, never replace it.',
            },
            {
              id: 'reports',
              num: '04',
              short: 'Digital Report Cards',
              title: 'Digital Report Cards',
              icon: FileSpreadsheet,
              image: GENERATED_MEDIA.documentStudio,
              objectPos: 'object-center',
              body: 'Organise and present learner academic reports clearly while trimming days of repetitive end-of-term manual compilation.',
            },
            {
              id: 'staff',
              num: '05',
              short: 'Teacher & Staff',
              title: 'Teacher & Staff Administration',
              icon: GraduationCap,
              image: GENERATED_MEDIA.teacherDev,
              objectPos: 'object-top',
              body: 'Keep staff records organised and coordinate teaching and administrative responsibilities cleanly across every term.',
            },
            {
              id: 'schedules',
              num: '06',
              short: 'Timetables & Calendars',
              title: 'Timetables & Academic Calendars',
              icon: Calendar,
              image: GENERATED_MEDIA.schoolTimetable,
              objectPos: 'object-center',
              body: 'Coordinate lesson schedules, school activities, and key term dates clearly across the entire school community.',
            },
            {
              id: 'communication',
              num: '07',
              short: 'Communication',
              title: 'School Communication & Information',
              icon: MessageSquare,
              image: GENERATED_MEDIA.parentTeacherMeeting,
              objectPos: 'object-top',
              body: 'Deliver timely notices and relevant academic updates to administrators, teachers, learners, and parents through supported channels.',
            },
            {
              id: 'digital-admin',
              num: '08',
              short: 'Digital Administration',
              title: 'Digital School Administration',
              icon: Layers,
              image: GENERATED_MEDIA.schoolAdminDesk,
              objectPos: 'object-top',
              body: 'Unite everyday school activities inside one connected platform—cutting fragmentation and supporting deliberate digital transformation.',
            },
          ],
    [isSw],
  );

  const userRoles = isSw
    ? [
        {
          role: 'Wamiliki na Wakurugenzi wa Shule',
          desc: 'Mazingira yaliyopangwa ya kidijitali kusaidia uendeshaji wa shule na kufuatilia taarifa muhimu.',
        },
        {
          role: 'Walimu Wakuu na Wasimamizi',
          desc: 'Simamia taarifa za shule, ratibu shughuli za kitaaluma, gawa majukumu na fikia ripoti muhimu.',
        },
        {
          role: 'Manaibu Walimu Wakuu',
          desc: 'Unga mkono utawala na uratibu wa taaluma kupitia ufikiaji uliopangwa wa taarifa husika.',
        },
        {
          role: 'Walimu',
          desc: 'Simamia taarifa za wanafunzi na tathmini, shiriki katika uandaaji wa ripoti na panga majukumu yako.',
        },
        {
          role: 'Wanafunzi',
          desc: 'Fikia taarifa husika za kitaaluma na shiriki katika shughuli za kidijitali zinazoungwa mkono shuleni.',
        },
        {
          role: 'Wazazi na Walezi',
          desc: 'Pokea mawasiliano muhimu ya shule na taarifa za maendeleo ya mwanafunzi kupitia njia zinazotumika.',
        },
      ]
    : [
        {
          role: 'School Owners & Directors',
          desc: 'An organised digital environment for supporting school operations and monitoring key institutional information.',
        },
        {
          role: 'Headteachers & Administrators',
          desc: 'Manage school records, oversee academic activities, coordinate responsibilities, and review relevant reports.',
        },
        {
          role: 'Deputy Headteachers',
          desc: 'Support day-to-day administration and academic coordination with structured access to the records they need.',
        },
        {
          role: 'Teachers',
          desc: 'Manage assigned learner and assessment records, contribute to academic reporting, and stay organised each term.',
        },
        {
          role: 'Learners',
          desc: 'Access relevant academic information and participate in supported digital school activities.',
        },
        {
          role: 'Parents & Guardians',
          desc: 'Receive relevant school notices and academic updates through supported communication channels.',
        },
      ];

  const principles = isSw
    ? [
        {
          name: 'Urahisi',
          desc: 'Usimamizi wa shule tayari ni mzito; teknolojia inapaswa kurahisisha, si kuongeza utata.',
        },
        {
          name: 'Vitendo',
          desc: 'Kila kipengele kinapaswa kujibu shughuli halisi za shule na mahitaji ya watumiaji.',
        },
        {
          name: 'Upatikanaji',
          desc: 'Shule zinapaswa kunufaika na zana za kidijitali bila kujali ukubwa au uzoefu wao wa teknolojia.',
        },
        {
          name: 'Uwajibikaji',
          desc: 'Taarifa za shule lazima zilindwe kwa ruhusa sahihi za ufikiaji na usalama.',
        },
        {
          name: 'Uboreshaji Endelevu',
          desc: 'Elimu na teknolojia hubadilika; Mwalimu Hub lazima iendelee kukua na kuboreka.',
        },
      ]
    : [
        {
          name: 'Simplicity',
          desc: 'School administration is already demanding. Technology should make it easier, not more complex.',
        },
        {
          name: 'Practicality',
          desc: 'Features should address real school workflows and the everyday needs of actual users.',
        },
        {
          name: 'Accessibility',
          desc: 'Schools deserve digital tools regardless of institution size or prior technology experience.',
        },
        {
          name: 'Accountability',
          desc: 'School information must be handled responsibly with proper access permissions and care.',
        },
        {
          name: 'Continuous Improvement',
          desc: 'Education evolves, school needs shift, and Mwalimu Hub must continue growing in response.',
        },
      ];

  const roadmap = isSw
    ? [
        'Kuboresha usimamizi wa taarifa za shule.',
        'Kuimarisha tathmini na utoaji wa ripoti za kitaaluma.',
        'Kupanua zana za walimu na wasimamizi wa shule.',
        'Kuboresha mawasiliano kati ya shule na wazazi.',
        'Kusaidia fursa zaidi za kujifunza kidijitali.',
        'Kuendeleza uwezo wa vitendo unaosaidiwa na AI.',
        'Kuimarisha muunganisho wa malipo na huduma.',
        'Kuboresha ufikiaji kupitia simu na wavuti.',
        'Kusaidia shule kadri zinavyoendelea kukumbatia utawala wa kidijitali.',
      ]
    : [
        'Improving the organisation and management of school information.',
        'Strengthening academic assessment and reporting workflows.',
        'Expanding practical tools for teachers and school administrators.',
        'Improving school-to-parent communication channels.',
        'Supporting more connected digital learning opportunities.',
        'Developing practical AI-assisted capabilities.',
        'Strengthening payment and institutional service integrations.',
        'Improving accessibility across mobile and web experiences.',
        'Supporting schools as they progressively adopt digital administration.',
      ];

  const participation = isSw
    ? [
        {
          role: 'Mmiliki au mwalimu mkuu wa shule?',
          body: 'Tuma ombi la ufikiaji ili shule yako ipate mwaliko rasmi na kuanza kutumia Mwalimu Hub.',
          cta: 'Omba Mwaliko wa Shule',
          to: localizedPath('/products/mwalimu-hub#school-enquiry'),
          isExternal: false,
          icon: Building2,
        },
        {
          role: 'Je, wewe ni mwalimu?',
          body: 'Gundua vipengele vinavyokusaidia kupanga taarifa za kitaaluma na michakato bora ya shule.',
          cta: 'Chunguza Vipengele vya Bidhaa',
          to: localizedPath('/products/mwalimu-hub'),
          isExternal: false,
          icon: GraduationCap,
        },
        {
          role: 'Je, wewe ni mzazi au mlezi?',
          body: 'Jifunze jinsi mawasiliano ya kidijitali ya shule yanavyoweza kukusaidia kufuatilia maendeleo ya mwanafunzi.',
          cta: 'Jifunze Zaidi',
          to: localizedPath('/contact'),
          isExternal: false,
          icon: Users,
        },
        {
          role: 'Shule inayotafuta mageuzi ya kidijitali?',
          body: 'Anza mazungumzo kuhusu jinsi taasisi yako inavyoweza kutumia teknolojia ya vitendo ya usimamizi wa shule.',
          cta: 'Wasiliana na Timu Yetu',
          to: localizedPath('/contact'),
          isExternal: false,
          icon: MessageSquare,
        },
        {
          role: 'Msanidi, mwalimu au mshirika wa teknolojia?',
          body: 'Tunakaribisha mazungumzo na watu na mashirika yanayopenda kuchangia teknolojia yenye maana katika elimu.',
          cta: 'Shirikiana Nasi',
          to: localizedPath('/partners'),
          isExternal: false,
          icon: Handshake,
        },
      ]
    : [
        {
          role: 'Are you a school owner or headteacher?',
          body: 'Submit a school access request so your institution can receive an official invite and onboard onto Mwalimu Hub.',
          cta: 'Request School Invite',
          to: localizedPath('/products/mwalimu-hub#school-enquiry'),
          isExternal: false,
          icon: Building2,
        },
        {
          role: 'Are you a teacher?',
          body: 'Discover the features built to help organise learner records, assessments, and collaborative school workflows.',
          cta: 'Explore Product Features',
          to: localizedPath('/products/mwalimu-hub'),
          isExternal: false,
          icon: GraduationCap,
        },
        {
          role: 'Are you a parent or guardian?',
          body: 'Learn how organised school communication helps keep families informed on notices and learner progress.',
          cta: 'Learn More',
          to: localizedPath('/contact'),
          isExternal: false,
          icon: Users,
        },
        {
          role: 'Looking for digital transformation?',
          body: 'Start a practical conversation about how your institution can adopt structured school management technology.',
          cta: 'Contact Our Team',
          to: localizedPath('/contact'),
          isExternal: false,
          icon: MessageSquare,
        },
        {
          role: 'Developer, educator, or tech partner?',
          body: 'We welcome conversations with people and organisations committed to building meaningful education technology.',
          cta: 'Partner With Us',
          to: localizedPath('/partners'),
          isExternal: false,
          icon: Handshake,
        },
      ];

  const handleOpenBookmarks = () => {
    const midpoint = window.innerHeight * 0.42;
    let current = chapters[0]?.id ?? 'what-is-it';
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

  const jumpToSection = (id: string) => {
    setBookmarksOpen(false);
    setActiveChapterId(id);
    window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const selectedModule = modules[activeModule];
  const ModuleIcon = selectedModule.icon;

  return (
    <div className="bg-[#F4F7FB]">
      <ChapterRail chapters={chapters} onOpenBookmarks={handleOpenBookmarks} />
      <BookmarkZoomOverlay
        open={bookmarksOpen}
        onClose={() => setBookmarksOpen(false)}
        chapters={chapters}
        activeId={activeChapterId}
        onSelect={jumpToSection}
        locale={locale}
      />

      {/* 1. WHAT IS MWALIMU HUB — Hero */}
      <section id="what-is-it" className="relative scroll-mt-20 overflow-hidden bg-[#07152B] text-white">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
          <img
            src={GENERATED_MEDIA.academicPlatform}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-28"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/96 via-[#07152B]/86 to-[#07152B]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07152B] via-transparent to-[#07152B]/45" />
        </div>

        <div className="relative z-10 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 pt-14 sm:pt-18 lg:pt-24 pb-12 sm:pb-16 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">
                {isSw ? 'Kuhusu Mwalimu Hub · Hart Technologies' : 'About Mwalimu Hub · Hart Technologies'}
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white text-balance leading-[1.06]"
                style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.8rem)' }}
              >
                {isSw
                  ? 'Kubadilisha Usimamizi wa Shule. Kuwezesha Elimu.'
                  : 'Transforming School Management. Empowering Education.'}
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                {isSw
                  ? 'Mwalimu Hub ni jukwaa la kidijitali la usimamizi wa shule na elimu lililotengenezwa na Hart Technologies kusaidia shule za Kenya kupanga taarifa za kitaaluma, kusimamia shughuli za kila siku na kukumbatia mageuzi ya kidijitali katika mazingira mamoja yaliyopangwa.'
                  : 'Mwalimu Hub is a digital school management and education platform developed by Hart Technologies to help Kenyan schools bring learner records, assessment results, administration, and communication into one organised digital environment.'}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to={localizedPath('/products/mwalimu-hub')}
                  onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'platform_hero_features' })}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#06B6D4] text-[#07152B] text-sm font-bold rounded-lg hover:bg-cyan-300 transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Chunguza Vipengele vya Bidhaa' : 'Explore Product Features'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                {externalUrl ? (
                  <a
                    href={externalUrl}
                    target={openNewTab ? '_blank' : '_self'}
                    rel={openNewTab ? 'noopener noreferrer' : undefined}
                    onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'platform_page' })}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors min-h-[46px]"
                  >
                    <span>{isSw ? 'Tayari Umealikwa? Ingia' : 'Already Invited? Sign In'}</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    to={localizedPath('/products/mwalimu-hub#school-enquiry')}
                    className="inline-flex items-center gap-2 px-5 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors min-h-[46px]"
                  >
                    <span>{isSw ? 'Omba Mwaliko wa Shule' : 'Request School Invite'}</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => jumpToSection('capabilities')}
                  className="inline-flex items-center gap-2 px-4 py-3 text-slate-200 hover:text-cyan-300 text-sm font-semibold transition-colors min-h-[46px] cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  <span>{isSw ? 'Soma Muhtasari' : 'Read Overview'}</span>
                </button>

                {isAdmin && (
                  <Link
                    to="/admin?section=settings"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white/10 border border-white/25 text-xs font-semibold text-white rounded-lg hover:bg-white/20 min-h-[46px]"
                  >
                    <Settings className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
                    <span>{externalUrl ? 'Edit Tool URL' : 'Configure Tool URL'}</span>
                  </Link>
                )}
              </div>

              <p className="text-xs text-slate-300/90 leading-relaxed">
                {isSw
                  ? 'Kumbuka: Shule mpya hutuma ombi la ufikiaji na kupokea mwaliko rasmi kabla ya kuingia kwenye jukwaa halisi la Mwalimu Hub.'
                  : 'Note: New schools submit an access request and receive an official invite before signing in to the live Mwalimu Hub platform.'}
              </p>
            </div>

            <div className="lg:col-span-5 bg-white/[0.06] border border-white/15 backdrop-blur-xs rounded-2xl p-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                {isSw ? 'Imeundwa kwa Jamii Nzima ya Shule' : 'Designed for Every Role'}
              </p>
              <div className="space-y-3 text-sm text-slate-200 leading-relaxed">
                {(isSw
                  ? [
                      { k: 'Wasimamizi', v: 'Uangalizi na udhibiti bora wa taarifa, shughuli na michakato ya shule.' },
                      { k: 'Walimu', v: 'Njia zilizopangwa za kusimamia wanafunzi, tathmini na ripoti.' },
                      { k: 'Wanafunzi', v: 'Fursa ya kupata taarifa husika za kitaaluma kidijitali.' },
                      { k: 'Wazazi', v: 'Ufikiaji bora wa mawasiliano na maendeleo ya mtoto.' },
                    ]
                  : [
                      { k: 'Administrators', v: 'Clearer visibility and control over school information and processes.' },
                      { k: 'Teachers', v: 'Organised workflows for learners, assessments, marks, and reports.' },
                      { k: 'Learners', v: 'Access to relevant academic information in a connected environment.' },
                      { k: 'Parents', v: 'Timely school notices and academic updates via supported channels.' },
                    ]
                ).map((item) => (
                  <div key={item.k} className="border-b border-white/10 last:border-b-0 pb-2.5 last:pb-0">
                    <span className="font-bold text-white">{item.k}: </span>
                    <span className="text-slate-300">{item.v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Horizontal Chapter Strip */}
          <nav
            aria-label={isSw ? 'Hatua za Mwalimu Hub' : 'Mwalimu Hub sections'}
            className="flex items-center gap-2 overflow-x-auto no-scrollbar pt-6 border-t border-white/15"
          >
            {chapters.map((ch, idx) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToSection(ch.id)}
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.15] text-slate-200 hover:text-white text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <span className="font-mono text-cyan-300 tabular-nums">0{idx + 1}</span>
                <span>{ch.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </section>

      {/* 2. WHY WE BUILT MWALIMU HUB */}
      <section id="why-we-built-it" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <RevealBlock className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              02 · {isSw ? 'Kwa Nini Tuliijenga' : 'Why We Built Mwalimu Hub'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance leading-tight">
              {isSw
                ? 'Shughuli za shule hazipaswi kutawanyika katika mafaili tofauti'
                : 'School administration shouldn’t live in scattered notebooks and spreadsheets'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Chini ya mfumo wa CBC/CBE nchini Kenya, shule zinahitaji kusimamia maendeleo ya mwanafunzi, rekodi za tathmini na matokeo ya kitaaluma kwa mpangilio mzuri. Hata hivyo, shule nyingi bado zinakabiliwa na changamoto hizi:'
                : 'Under Kenya’s Competency-Based Curriculum and Education (CBC/CBE), schools track richer learner progress and assessment data than ever before. Yet many still face daily hurdles:'}
            </p>
            <ul className="space-y-2.5 text-sm text-[#334155]">
              {challenges.map((ch) => (
                <li key={ch} className="flex items-start gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] mt-2 shrink-0" />
                  <span>{ch}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed pt-1">
              {isSw
                ? 'Mwalimu Hub si ya kubadilisha miundo ya elimu au uamuzi wa kitaaluma wa walimu—ni kuwapa zana bora zinazounga mkono kazi wanayoifanya tayari.'
                : 'Mwalimu Hub is never about replacing school structures or teachers’ professional judgement—it gives schools a connected platform so essential work flows together.'}
            </p>
          </RevealBlock>

          <div className="lg:col-span-6 space-y-6">
            <ParallaxFrame
              offset={24}
              className="aspect-[16/10] rounded-2xl border border-slate-200 shadow-sm bg-slate-100"
            >
              <SafeImage
                src={GENERATED_MEDIA.schoolAdminDesk}
                alt={
                  isSw
                    ? 'Mwalimu mkuu wa shule ya Kenya akipitia rekodi za kitaaluma kwenye kompyuta'
                    : 'Kenyan school headteacher reviewing organised school records on a laptop'
                }
                className="w-full h-full object-cover object-top"
              />
            </ParallaxFrame>
            <blockquote className="border-l-4 border-[#06B6D4] pl-5 py-1">
              <p className="font-display text-lg sm:text-xl font-bold text-[#102B55] leading-snug">
                {isSw
                  ? '“Teknolojia inapaswa kurahisisha kazi ya elimu, si kuongeza mzigo mwingine wa utata.”'
                  : '“Technology should make the work of education easier, not introduce another layer of complexity.”'}
              </p>
            </blockquote>
          </div>
        </div>
      </section>

      {/* 3. VISION & MISSION */}
      <section id="vision-mission" className="scroll-mt-20 py-16 lg:py-24 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-6">
          <RevealBlock className="lg:col-span-5 bg-[#102B55] text-white rounded-2xl p-7 sm:p-9 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-cyan-300">
                03 · {isSw ? 'Maono Yetu' : 'Our Vision'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                {isSw
                  ? 'Usimamizi wa kidijitali unaofikika kwa shule zote'
                  : 'A trusted platform for schools across Kenya and beyond'}
              </h2>
              <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                {isSw
                  ? 'Tunaona mustakabali ambapo shule zinasimamia taarifa muhimu kwa ufanisi zaidi, walimu wanapata muda zaidi wa kufundisha, na wanajamii walioidhinishwa wanapata taarifa wanazohitaji—bila kuhitaji bajeti kubwa za teknolojia.'
                  : 'We envision schools managing vital records efficiently, teachers focusing more energy on learning, and authorised stakeholders accessing timely information—practical and accessible, not a privilege reserved for big IT budgets.'}
              </p>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 pt-2">
              {isSw ? 'Ufikiaji · Uwazi · Kuaminika' : 'Practical · Accessible · Reliable'}
            </p>
          </RevealBlock>

          <RevealBlock
            delay={0.08}
            className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-5"
          >
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Dhamira Yetu' : 'Our Mission'}
              </p>
              <h2 className="font-display text-2xl font-bold text-[#102B55]">
                {isSw
                  ? 'Suluhu za teknolojia ya elimu zilizo rahisi, za vitendo na za kuaminika'
                  : 'Accessible, practical, and reliable education technology'}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Tunatekeleza dhamira hii kupitia hatua sita za msingi:'
                  : 'We pursue this mission every day by:'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {missionPoints.map((pt, idx) => (
                <div
                  key={pt}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 flex items-start gap-3"
                >
                  <span className="font-mono text-xs font-bold text-[#2563EB] pt-0.5 tabular-nums">
                    0{idx + 1}
                  </span>
                  <span className="text-sm text-[#172033] leading-snug">{pt}</span>
                </div>
              ))}
            </div>
          </RevealBlock>
        </div>
      </section>

      {/* 4. WHAT MWALIMU HUB DOES — Interactive 8-Module Switcher */}
      <section id="capabilities" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                04 · {isSw ? 'Inachofanya' : 'What Mwalimu Hub Does'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
                {isSw
                  ? 'Maeneo nane muhimu ya usimamizi wa shule'
                  : 'Eight connected areas of school management'}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Chagua sehemu yoyote hapa chini kuona jinsi Mwalimu Hub inavyosaidia kupunguza kazi za kurudia na kuleta mpangilio bora.'
                : 'Select any module below to explore how Mwalimu Hub brings everyday academic and administrative work together.'}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            <div
              role="tablist"
              aria-label={isSw ? 'Uwezo wa Mwalimu Hub' : 'Mwalimu Hub capabilities'}
              className="lg:col-span-4 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-1 gap-2"
            >
              {modules.map((mod, idx) => {
                const Icon = mod.icon;
                const active = idx === activeModule;
                return (
                  <button
                    key={mod.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveModule(idx)}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl text-left transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#102B55] text-white border-[#102B55] shadow-sm'
                        : 'bg-[#F8FAFC] hover:bg-white text-[#102B55] border-slate-200 hover:border-[#2563EB]/50'
                    }`}
                  >
                    <span
                      className={`font-mono text-xs tabular-nums ${
                        active ? 'text-cyan-300' : 'text-[#2563EB]'
                      }`}
                    >
                      {mod.num}
                    </span>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-[#64748B]'}`}
                      aria-hidden="true"
                    />
                    <span className="font-display text-xs sm:text-sm font-bold leading-snug">
                      {mod.short}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedModule.id}
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col"
                >
                  <div className="aspect-[16/9] max-h-[300px] w-full bg-slate-200 overflow-hidden border-b border-slate-200">
                    <SafeImage
                      src={selectedModule.image}
                      alt={selectedModule.title}
                      className={`w-full h-full object-cover ${selectedModule.objectPos}`}
                    />
                  </div>
                  <div className="p-6 sm:p-8 space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="w-11 h-11 rounded-xl bg-[#102B55] text-cyan-300 flex items-center justify-center shrink-0">
                        <ModuleIcon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-mono text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
                          {isSw ? `Sehemu ya ${selectedModule.num}` : `Module ${selectedModule.num}`}
                        </p>
                        <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
                          {selectedModule.title}
                        </h3>
                      </div>
                    </div>
                    <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                      {selectedModule.body}
                    </p>
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="border-t border-slate-200 px-6 sm:px-8 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <p className="text-xs text-[#64748B]">
                  {isSw
                    ? 'Kwa upatikanaji wa vipengele maalum kwa shule yako, tafadhali thibitisha kupitia jukwaa rasmi la Mwalimu Hub.'
                    : 'Specific module configuration and live feature availability should always be confirmed directly through the live Mwalimu Hub platform.'}
                </p>
                <Link
                  to={localizedPath('/products/mwalimu-hub')}
                  onClick={() => trackEvent('mwalimu_hub_platform_click', { source: 'platform_capabilities_cta' })}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline whitespace-nowrap shrink-0"
                >
                  <span>{isSw ? 'Chunguza Vipengele vya Bidhaa' : 'Explore Product Features'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. WHO USES MWALIMU HUB? */}
      <section id="who-uses-it" className="scroll-mt-20 py-16 lg:py-24 bg-[#F4F7FB] border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-10">
          <RevealBlock className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              05 · {isSw ? 'Wanaotumia Mwalimu Hub' : 'Who Uses Mwalimu Hub?'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Ufikiaji unaozingatia jukumu la kila mmoja'
                : 'Built around distinct responsibilities across the school'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Kila mtumiaji anapaswa kuona na kutumia tu taarifa na zana zinazoruhusiwa na jukumu lake na mipango ya usalama ya shule.'
                : 'Every user accesses only the information and functions permitted by their role and the school’s access arrangements.'}
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {userRoles.map((item) => (
              <div
                key={item.role}
                className="bg-white border border-slate-200 rounded-2xl p-6 space-y-2"
              >
                <div className="flex items-center gap-2 text-[#2563EB]">
                  <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#102B55]">
                    {item.role}
                  </h3>
                </div>
                <p className="text-sm text-[#475569] leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BUILT FOR KENYA & FIVE PRINCIPLES */}
      <section
        id="kenyan-context"
        className="scroll-mt-20 py-16 lg:py-24 bg-[#EFF6FF] border-b border-blue-200/70"
      >
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <RevealBlock className="lg:col-span-6 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                06 · {isSw ? 'Imejengwa kwa Mazingira ya Kenya' : 'Built for Kenyan Education'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance leading-tight">
                {isSw
                  ? 'Teknolojia inayoelewa uhalisia wa shule zetu'
                  : 'Practical digital management—without assuming a huge IT team'}
              </h2>
              <p className="text-base text-[#334155] leading-relaxed">
                {isSw
                  ? 'Tunatambua umuhimu wa CBC na CBE, elimu inayomlenga mwanafunzi, na tofauti za miundombinu kati ya shule. Mwalimu Hub haijajengwa kwa dhana kuwa kila shule ina idara kubwa ya TEHAMA au intaneti isiyo na kikomo.'
                  : 'We recognise the realities of CBC and CBE, learner-centred education, and wide differences in school resources and infrastructure. Mwalimu Hub is designed to be approachable for schools at every stage—not only institutions with large IT departments or unlimited connectivity.'}
              </p>
            </RevealBlock>

            <div className="lg:col-span-6 bg-white border border-blue-200/80 rounded-2xl p-6 sm:p-8 space-y-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                {isSw ? 'Kanuni Zetu Tano' : 'Our Five Principles'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {principles.map((p, idx) => (
                  <div key={p.name} className="space-y-1">
                    <p className="text-sm font-bold text-[#102B55]">
                      <span className="font-mono text-xs text-[#2563EB] mr-1.5 tabular-nums">
                        0{idx + 1}
                      </span>
                      {p.name}
                    </p>
                    <p className="text-xs text-[#475569] leading-relaxed">{p.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 7. ECOSYSTEM, BUILDER & WHERE WE ARE GOING */}
      <section id="ecosystem-direction" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                {isSw ? 'Nani Anajenga Mwalimu Hub?' : 'Who Builds Mwalimu Hub?'}
              </p>
              <h3 className="font-display text-2xl font-bold text-[#102B55]">Hart Technologies</h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Mwalimu Hub inatengenezwa na kuendeshwa na Hart Technologies—kampuni ya teknolojia inayolenga suluhu za kidijitali za vitendo zinazotatua matatizo halisi na kuleta thamani kwa shule na jamii ya elimu.'
                  : 'Mwalimu Hub is developed and operated by Hart Technologies, a technology company focused on practical digital solutions and innovation that address real problems and deliver meaningful value.'}
              </p>
            </div>

            <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-3 flex flex-col justify-between">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                  {isSw ? 'Zaidi ya Programu' : 'More Than Software'}
                </p>
                <h3 className="font-display text-2xl font-bold text-[#102B55]">
                  {isSw ? 'Watu wenye uwezo + teknolojia muhimu' : 'Capable people + useful technology'}
                </h3>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {isSw
                    ? 'Mwalimu Hub inakamilisha mipango kama Teachers in Tech inayowajengea walimu ujuzi wa kidijitali, uelewa wa AI na ujasiri wa kutumia teknolojia darasani.'
                    : 'Mwalimu Hub complements Teachers in Tech—equipping educators with digital skills, AI literacy, and confidence so technology delivers real value in schools.'}
                </p>
              </div>
              <Link
                to={localizedPath('/teachers-in-tech')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline pt-2"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>{isSw ? 'Gundua Teachers in Tech' : 'Explore Teachers in Tech'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="space-y-5">
            <div className="max-w-3xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                07 · {isSw ? 'Tunapoelekea' : 'Where We Are Going'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
                {isSw ? 'Mwelekeo wa maendeleo ya Mwalimu Hub' : 'An evolving platform shaped by real schools'}
              </h2>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Haya ni maeneo ya maendeleo yanayoendelea na matarajio yetu. Vipengele maalum na upatikanaji wake vinapaswa kuthibitishwa kupitia jukwaa rasmi.'
                  : 'These are areas of ongoing development and ambition. Specific features and live availability should always be confirmed through the live platform.'}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {roadmap.map((item, idx) => (
                <div
                  key={item}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 flex items-start gap-3"
                >
                  <span className="font-mono text-xs font-bold text-[#2563EB] pt-0.5 tabular-nums shrink-0">
                    0{idx + 1}
                  </span>
                  <span className="text-sm text-[#172033] leading-snug">{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 8. BECOME PART OF THE JOURNEY & OUR PROMISE */}
      <section id="join-mwalimu-hub" className="scroll-mt-20 py-16 lg:py-24 bg-[#F4F7FB]">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-14">
          <RevealBlock className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              08 · {isSw ? 'Jiunge na Safari' : 'Become Part of the Journey'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Mustakabali wa Mwalimu Hub unajengwa na jumuiya ya elimu'
                : 'Built with the people who understand schools'}
            </h2>
          </RevealBlock>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {participation.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.role}
                  className="bg-white border border-slate-200 hover:border-[#2563EB]/60 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-[#F4F7FB] border border-slate-200 text-[#2563EB] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#102B55]">{card.role}</h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{card.body}</p>
                  </div>
                  {card.isExternal ? (
                    <a
                      href={card.to}
                      target={openNewTab ? '_blank' : '_self'}
                      rel={openNewTab ? 'noopener noreferrer' : undefined}
                      onClick={() =>
                        trackEvent('mwalimu_hub_platform_click', { source: 'platform_join_grid' })
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>{card.cta}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </a>
                  ) : (
                    <Link
                      to={card.to}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>{card.cta}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              );
            })}
          </div>

          {/* Closing Manifesto — Our Promise */}
          <div className="bg-[#07152B] text-white rounded-3xl p-8 sm:p-12 lg:p-14 text-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
              {isSw ? 'Ahadi Yetu' : 'Our Promise'}
            </p>
            <p
              className="font-display font-bold text-white text-balance max-w-4xl mx-auto leading-snug"
              style={{ fontSize: 'clamp(1.35rem, 2.7vw, 2.2rem)' }}
            >
              {isSw
                ? 'Shule zinastahili zana bora. Walimu wanastahili mifumo inayowaunga mkono. Wasimamizi wanastahili taarifa zilizopangwa. Wazazi wanastahili mawasiliano bora. Na wanafunzi wanastahili mazingira bora ya kujifunza.'
                : 'Schools deserve better tools. Teachers deserve supportive systems. Administrators deserve organised insight. Parents deserve clearer communication. Learners deserve stronger learning environments.'}
            </p>
            <p className="pt-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-amber-300">
              {isSw
                ? 'Mwalimu Hub. Usimamizi Bora wa Shule. Elimu Iliyounganishwa Zaidi.'
                : 'Mwalimu Hub. Better School Management. More Connected Education.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
