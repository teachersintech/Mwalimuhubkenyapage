import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Accessibility,
  ArrowRight,
  BookOpen,
  Bot,
  Building2,
  Code2,
  Compass,
  Cpu,
  FlaskConical,
  Gamepad2,
  GraduationCap,
  Handshake,
  Lightbulb,
  Mail,
  MessageSquare,
  Rocket,
  ShieldCheck,
  Sparkles,
  Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { isStaffRole } from '../lib/supabase/auth.ts';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedPageBySlug } from '../lib/public-data.ts';
import { buildTeachersWithIdeasMailto, SITE_CANONICAL_ORIGIN } from '../lib/ecosystem.ts';
import { trackEvent } from '../lib/analytics.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { HartTechnologiesProfile } from '../components/sections/HartTechnologiesProfile.tsx';
import {
  BookmarkZoomOverlay,
  ChapterRail,
  ParallaxFrame,
  RevealBlock,
} from '../components/SectionMotion.tsx';
import type { PageRecord, SiteSettingsPublic } from '../types/database.ts';

export function AboutPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const { hash } = useLocation();
  const [searchParams] = useSearchParams();
  const { roles } = useAuth();
  const shouldReduceMotion = useReducedMotion();
  const isSw = locale === 'sw';
  const allowStaffPreview = searchParams.get('preview') === 'true' && isStaffRole(roles);
  const mailtoIdeas = buildTeachersWithIdeasMailto();

  const seoTitle = isSw
    ? 'Hart Technologies Kenya | Programu, EdTech na Ubunifu wa Kidijitali'
    : 'Hart Technologies Kenya | Software, EdTech and Digital Innovation';
  const seoDesc = isSw
    ? 'Gundua Hart Technologies Kenya, kampuni iliyo nyuma ya Mwalimu Hub na kichocheo cha programu za vitendo, teknolojia ya elimu na ubunifu wa kidijitali.'
    : 'Discover Hart Technologies Kenya, the company behind Mwalimu Hub and a driver of practical software, education technology and digital innovation.';

  const structuredData = useMemo(
    () => [
      {
        '@type': 'Organization',
        name: 'Hart Technologies Kenya',
        url: `${SITE_CANONICAL_ORIGIN}/${locale}/about`,
        description: seoDesc,
        founder: [
          { '@type': 'Person', name: 'Heskey Hamstring Wafula' },
          { '@type': 'Person', name: 'Regan Munambo' },
        ],
        owns: {
          '@type': 'SoftwareApplication',
          name: 'Mwalimu Hub',
          applicationCategory: 'EducationalApplication',
          url: `${SITE_CANONICAL_ORIGIN}/${locale}/products/mwalimu-hub`,
        },
        brand: [
          { '@type': 'Brand', name: 'Hart Technologies Kenya' },
          { '@type': 'Brand', name: 'Mwalimu Hub' },
        ],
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
            name: isSw ? 'Kuhusu Sisi · Hart Technologies Kenya' : 'About Us · Hart Technologies Kenya',
            item: `${SITE_CANONICAL_ORIGIN}/${locale}/about`,
          },
        ],
      },
    ],
    [locale, seoDesc, isSw],
  );

  usePageSeo(seoTitle, seoDesc, structuredData, {
    ogImage: GENERATED_MEDIA.academicPlatform,
    canonicalPath: `/${locale}/about`,
  });

  const [aboutPage, setAboutPage] = useState<PageRecord | null>(null);
  const [activePillar, setActivePillar] = useState(0);
  const [bookmarksOpen, setBookmarksOpen] = useState(false);
  const [activeChapterId, setActiveChapterId] = useState('who-we-are');

  useEffect(() => {
    let active = true;
    fetchPublishedPageBySlug('about-us', { includeDrafts: allowStaffPreview }).then((page) => {
      if (active) setAboutPage(page);
    });
    return () => {
      active = false;
    };
  }, [allowStaffPreview]);

  useEffect(() => {
    if (!hash) return;
    const id = hash.replace(/^#/, '');
    const timer = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 120);
    return () => window.clearTimeout(timer);
  }, [hash]);

  const chapters = useMemo(
    () =>
      isSw
        ? [
            {
              id: 'who-we-are',
              letter: 'W',
              label: 'Sisi Ni Nani',
              description: 'Utambulisho na kusudi la Teachers in Tech.',
            },
            {
              id: 'our-story',
              letter: 'S',
              label: 'Hadithi Yetu',
              description: 'Kwa nini mpango huu ulianza.',
            },
            {
              id: 'what-inspires-us',
              letter: 'I',
              label: 'Kinachotuhamasisha',
              description: 'Changamoto tunazotatua na imani zetu.',
            },
            {
              id: 'what-we-do',
              letter: 'D',
              label: 'Tunachofanya',
              description: 'Nguzo tano za programu yetu.',
            },
            {
              id: 'teachers-with-ideas',
              letter: 'T',
              label: 'Teachers with Ideas',
              description: 'Maonesho ya ubunifu ya walimu na wanafunzi.',
            },
            {
              id: 'who-powers-us',
              letter: 'P',
              label: 'Wanaotuendesha',
              description: 'Hart Technologies Kenya na Sentima Limited.',
            },
            {
              id: 'our-journey-ahead',
              letter: 'A',
              label: 'Safari Yetu Mbele',
              description: 'Matarajio, mwelekeo na tunaowahudumia.',
            },
            {
              id: 'join-the-journey',
              letter: 'J',
              label: 'Jiunge na Safari',
              description: 'Njia za kushiriki na kuwasiliana nasi.',
            },
          ]
        : [
            {
              id: 'who-we-are',
              letter: 'W',
              label: 'Who We Are',
              description: 'Immediate identity and shared purpose.',
            },
            {
              id: 'our-story',
              letter: 'S',
              label: 'Our Story',
              description: 'Why Teachers in Tech began.',
            },
            {
              id: 'what-inspires-us',
              letter: 'I',
              label: 'What Inspires Us',
              description: 'The gap we saw and our five beliefs.',
            },
            {
              id: 'what-we-do',
              letter: 'D',
              label: 'What We Do',
              description: 'The five practical programme pillars.',
            },
            {
              id: 'teachers-with-ideas',
              letter: 'T',
              label: 'Teachers with Ideas',
              description: 'Annual teacher-led innovation showcase.',
            },
            {
              id: 'who-powers-us',
              letter: 'P',
              label: 'Who Powers Us',
              description: 'Hart Technologies Kenya & Sentima Limited.',
            },
            {
              id: 'our-journey-ahead',
              letter: 'A',
              label: 'Our Journey Ahead',
              description: 'Ambitions, direction, and who we serve.',
            },
            {
              id: 'join-the-journey',
              letter: 'J',
              label: 'Join the Journey',
              description: 'Clear ways to participate today.',
            },
          ],
    [isSw],
  );

  const inspirations = isSw
    ? [
        {
          num: '01',
          title: 'Walimu wanastahili kushiriki mustakabali wa kidijitali.',
          body: 'Teknolojia haipaswi kuwa faida ya shule chache zenye rasilimali nyingi pekee. Tunataka kila mwalimu apate nafasi ya kujifunza, kujaribu na kujenga ujuzi wa kushiriki kikamilifu katika elimu inayobadilika.',
        },
        {
          num: '02',
          title: 'Teknolojia inapaswa kutatua matatizo halisi ya elimu.',
          body: 'Tunajali matumizi ya kila siku: kuandaa nyenzo za kufundishia kwa urahisi, kurahisisha tathmini na mrejesho, kutumia AI katika maandalizi ya masomo, na kuwawezesha wanafunzi kutafiti, kubuni na kutatua changamoto.',
        },
        {
          num: '03',
          title: 'Walimu wanapaswa kuongoza ubunifu wa elimu.',
          body: 'Walimu wanaelewa madarasa yao, wanafunzi wao na changamoto wanazokutana nazo. Tunawaunga mkono sio tu kutumia teknolojia iliyopo, bali pia kubuni mawazo, kujaribu suluhu na kuchangia mustakabali wa elimu.',
        },
        {
          num: '04',
          title: 'Wanafunzi wanapaswa kunufaika na walimu waliowezeshwa.',
          body: 'Lengo letu la karibu ni mwalimu, lakini athari kubwa inamfikia mwanafunzi. Mwalimu anapokuwa na ujasiri wa kidijitali, wanafunzi hupata mafunzo ya kuvutia zaidi na kuhamasishwa kukuza ubunifu wao.',
        },
        {
          num: '05',
          title: 'Matumizi ya teknolojia kwa uwajibikaji ni muhimu.',
          body: 'Akili bandia na zana za kidijitali huleta maswali ya usahihi, faragha, uhalisia, uadilifu wa kitaaluma na upendeleo. Tunahimiza matumizi yenye uelewa, maamuzi ya kitaaluma na uwajibikaji wa kibinadamu.',
        },
      ]
    : [
        {
          num: '01',
          title: 'Teachers deserve to participate in the digital future.',
          body: 'Technology should not become an advantage reserved for a small number of well-resourced schools. Every teacher deserves the chance to learn, experiment, and build skills for a changing education system.',
        },
        {
          num: '02',
          title: 'Technology should solve real educational problems.',
          body: 'We care about what works in everyday teaching—preparing resources effectively, easing assessment and feedback, using AI thoughtfully in lesson preparation, and helping learners research, create, and solve problems.',
        },
        {
          num: '03',
          title: 'Teachers should lead educational innovation.',
          body: 'Teachers know their classrooms, learners, and realities best. We support them not merely to adopt existing tools, but to develop ideas, test practical solutions, and shape where education goes next.',
        },
        {
          num: '04',
          title: 'Learners should benefit from empowered teachers.',
          body: 'Our immediate focus is the teacher, and our larger purpose extends to the learner. When teachers build digital confidence, students experience more engaging lessons and feel encouraged to explore their creativity.',
        },
        {
          num: '05',
          title: 'Responsible technology use matters.',
          body: 'AI and digital tools raise real questions about accuracy, privacy, originality, academic integrity, and bias. We advocate informed use, sound professional judgement, and human responsibility.',
        },
      ];

  const pillars = useMemo(
    () =>
      isSw
        ? [
            {
              id: 'educator-dev',
              num: '01',
              short: 'Maendeleo ya Walimu',
              title: 'Maendeleo ya Mwalimu wa Kidijitali',
              icon: GraduationCap,
              image: GENERATED_MEDIA.teacherDev,
              objectPos: 'object-top',
              lead: 'Tunawasaidia walimu kujenga maarifa na ujuzi wa vitendo unaohitajika kutumia zana za kidijitali darasani—ili watoke na uwezo wanaoweza kuutumia mara moja.',
              items: [
                'Ujuzi na ujasiri wa kidijitali',
                'Uelewa wa akili bandia (AI)',
                'Matumizi ya AI kwa maadili na uwajibikaji',
                'Maandalizi ya masomo kwa msaada wa AI',
                'Nyenzo za kidijitali za kufundishia na kujifunzia',
                'Tathmini zinazosaidiwa na teknolojia',
                'Tija na ushirikiano wa kidijitali',
                'Kuunganisha teknolojia katika ufundishaji wa masomo',
                'Kuelewa fursa na mipaka ya teknolojia mpya',
              ],
            },
            {
              id: 'ai-talks',
              num: '02',
              short: 'AI Talks & Mafunzo',
              title: 'AI Talks na Mafunzo ya Vitendo kwa Walimu',
              icon: MessageSquare,
              image: GENERATED_MEDIA.aiClassroomIntro,
              objectPos: 'object-top',
              lead: 'Tunatumia vipindi vya utangulizi vya AI Talks kufungua mazungumzo, kuonyesha zana muhimu na kujadili matumizi sahihi—kisha kuwaongoza wanaotaka kwenda mbali zaidi katika mafunzo ya vitendo.',
              progression: [
                'Ufahamu',
                'Uelewa',
                'Ujuzi wa Vitendo',
                'Matumizi Darasani',
                'Maendeleo Endelevu',
              ],
            },
            {
              id: 'robotics',
              num: '03',
              short: 'Teknolojia & Robotiki',
              title: 'Teknolojia ya Shule na Robotiki',
              icon: Bot,
              image: GENERATED_MEDIA.teachersRobotics,
              objectPos: 'object-top',
              lead: 'Elimu ya teknolojia haipaswi kuishia kwa mwalimu mmoja pekee. Tunazisaidia shule kuunda mazingira ambapo walimu na wanafunzi wanagundua robotiki, upangaji programu (programming), na ujifunzaji wa kidijitali kwa ushiriki endelevu badala ya matukio ya siku moja.',
              highlights: [
                'Shughuli za robotiki na upangaji programu shuleni',
                'Kuunganisha teknolojia katika shughuli za masomo',
                'Mipango ya ushiriki endelevu kulingana na uwezo wa kila shule',
              ],
            },
            {
              id: 'ideas-pillar',
              num: '04',
              short: 'Teachers with Ideas',
              title: 'Teachers with Ideas',
              icon: Lightbulb,
              image: GENERATED_MEDIA.youthPresentation,
              objectPos: 'object-top',
              lead: 'Walimu si watumiaji wa teknolojia pekee—ni wabunifu na watatuzi wa changamoto. Mpango huu wa kila mwaka unaunganisha mwalimu mmoja mshauri na wanafunzi wawili ("Kids with Ideas") ili kubuni na kuonyesha miradi ya vitendo.',
              linkTo: '/teachers-with-ideas',
              linkLabel: 'Fungua ukurasa wa Teachers with Ideas',
            },
            {
              id: 'resources-pillar',
              num: '05',
              short: 'Nyenzo & Maarifa',
              title: 'Nyenzo za Kujifunza Kidijitali na Ubunifu',
              icon: BookOpen,
              image: GENERATED_MEDIA.documentStudio,
              objectPos: 'object-center',
              lead: 'Walimu wanahitaji zaidi ya vipindi vya mafunzo. Tunalenga kujenga mfumo unaokua wa rasilimali za elimu, nyenzo za vitendo, miongozo ya teknolojia, na majukwaa ya kubadilishana mawazo kati ya walimu.',
              linkTo: '/resources',
              linkLabel: 'Chunguza rasilimali zilizopo',
            },
          ]
        : [
            {
              id: 'educator-dev',
              num: '01',
              short: 'Digital Development',
              title: 'Digital Educator Development',
              icon: GraduationCap,
              image: GENERATED_MEDIA.teacherDev,
              objectPos: 'object-top',
              lead: 'We help teachers build the practical knowledge and skills needed to integrate digital tools into real lessons—so participants leave with abilities they can actually apply, not just a list of app names.',
              items: [
                'Digital literacy and confidence',
                'Artificial intelligence literacy',
                'Responsible and ethical AI use',
                'AI-supported lesson preparation',
                'Digital teaching and learning resources',
                'Technology-supported assessment',
                'Digital productivity and collaboration',
                'Integrating technology into subject teaching',
                'Opportunities & limitations of emerging tech',
              ],
            },
            {
              id: 'ai-talks',
              num: '02',
              short: 'AI Talks & Training',
              title: 'AI Talks & Practical Teacher Training',
              icon: MessageSquare,
              image: GENERATED_MEDIA.aiClassroomIntro,
              objectPos: 'object-top',
              lead: 'Introductory AI Talks open honest conversations about artificial intelligence in education, demonstrate relevant tools, and explore responsible classroom use—serving as an accessible entry point into deeper practical training.',
              progression: [
                'Awareness',
                'Understanding',
                'Practical Skills',
                'Classroom Application',
                'Continued Development',
              ],
            },
            {
              id: 'robotics',
              num: '03',
              short: 'School Tech & Robotics',
              title: 'School Technology & Robotics',
              icon: Bot,
              image: GENERATED_MEDIA.teachersRobotics,
              objectPos: 'object-top',
              lead: 'Technology education should not stop with individual teachers. We seek to help schools build hands-on environments for robotics, programming, and digital learning—shaped around each school’s realities for sustained participation rather than isolated one-off activities.',
              highlights: [
                'Robotics & programming exploration in schools',
                'Integrating technology into everyday learning activities',
                'Flexible school engagement & sustained participation models',
              ],
            },
            {
              id: 'ideas-pillar',
              num: '04',
              short: 'Teachers with Ideas',
              title: 'Teachers with Ideas',
              icon: Lightbulb,
              image: GENERATED_MEDIA.youthPresentation,
              objectPos: 'object-top',
              lead: 'Teachers are more than users of technology—they are creators, mentors, and problem-solvers. Inspired by science and engineering fairs, this annual showcase encourages teams of one teacher mentor and two learners ("Kids with Ideas") to build and present practical projects.',
              linkTo: '/teachers-with-ideas',
              linkLabel: 'Visit the Teachers with Ideas page',
            },
            {
              id: 'resources-pillar',
              num: '05',
              short: 'Learning Resources',
              title: 'Digital Learning & Innovation Resources',
              icon: BookOpen,
              image: GENERATED_MEDIA.documentStudio,
              objectPos: 'object-center',
              lead: 'Teachers need more than isolated training sessions. We aim to grow a practical library of educational resources, teaching guides, technology references, and opportunities for educators to exchange ideas continuously.',
              linkTo: '/resources',
              linkLabel: 'Browse available resources',
            },
          ],
    [isSw],
  );

  const approachPrinciples = isSw
    ? [
        {
          title: 'Anza na mwalimu',
          desc: 'Elewa mahitaji, uzoefu na mazingira ya darasa kabla ya kuleta suluhu.',
        },
        {
          title: 'Fanya teknolojia iwe ya vitendo',
          desc: 'Onyesha jinsi zana zinavyotatua changamoto halisi za ufundishaji na kujifunza.',
        },
        {
          title: 'Himiza matumizi ya uwajibikaji',
          desc: 'Jenga uelewa wa usalama, faragha, usahihi, maadili na maamuzi ya kitaaluma.',
        },
        {
          title: 'Kukuza majaribio na ubunifu',
          desc: 'Wape walimu na wanafunzi nafasi ya kubuni, kujaribu na kuboresha mawazo.',
        },
        {
          title: 'Jenga zaidi ya kipindi kimoja',
          desc: 'Himiza kujifunza endelevu, ushiriki wa shule na ushirikiano wa kitaaluma.',
        },
      ]
    : [
        {
          title: 'Start with the teacher',
          desc: 'Understand the educator’s needs, experience, and classroom context first.',
        },
        {
          title: 'Make technology practical',
          desc: 'Show how tools address real teaching, planning, and learning challenges.',
        },
        {
          title: 'Promote responsible use',
          desc: 'Strengthen safety, privacy, accuracy, ethics, and human judgement.',
        },
        {
          title: 'Encourage experimentation',
          desc: 'Give teachers and learners room to create, test, and refine ideas.',
        },
        {
          title: 'Build beyond single sessions',
          desc: 'Support ongoing learning, school engagement, and peer collaboration.',
        },
      ];

  const ideaTracks = isSw
    ? [
        { icon: Bot, label: 'Robotiki na Uhandisi' },
        { icon: Code2, label: 'Programu na Aplikasi' },
        { icon: Cpu, label: 'Akili Bandia (AI)' },
        { icon: BookOpen, label: 'Nyenzo za Kidijitali' },
        { icon: Gamepad2, label: 'Michezo ya Kielimu' },
        { icon: FlaskConical, label: 'Sayansi na Teknolojia' },
        { icon: Accessibility, label: 'Teknolojia Saidizi' },
        { icon: Lightbulb, label: 'Mbinu Bunifu za Kufundisha' },
      ]
    : [
        { icon: Bot, label: 'Robotics & Engineering' },
        { icon: Code2, label: 'Software & Applications' },
        { icon: Cpu, label: 'Artificial Intelligence' },
        { icon: BookOpen, label: 'Digital Learning Resources' },
        { icon: Gamepad2, label: 'Educational Games' },
        { icon: FlaskConical, label: 'Science & Technology' },
        { icon: Accessibility, label: 'Assistive Technology' },
        { icon: Lightbulb, label: 'Innovative Teaching Solutions' },
      ];

  const ambitions = isSw
    ? [
        'Kupanua upatikanaji wa ujuzi wa vitendo wa kidijitali na uelewa wa AI.',
        'Kuendeleza fursa zilizopangwa za mafunzo ya kitaaluma.',
        'Kuimarisha ushiriki wa teknolojia ndani ya shule.',
        'Kuhimiza robotiki, upangaji programu na ubunifu wa kidijitali.',
        'Kujenga Teachers with Ideas kuwa maonesho ya ubunifu ya kila mwaka.',
        'Kuunda fursa zaidi kwa wanafunzi kupitia Kids with Ideas.',
        'Kuendeleza rasilimali muhimu za kujifunza na jumuiya za walimu.',
        'Kujenga ushirikiano unaopanua upatikanaji wa teknolojia ya elimu.',
      ]
    : [
        'Expanding access to practical digital skills and AI literacy.',
        'Developing structured professional learning opportunities.',
        'Supporting sustained technology engagement within schools.',
        'Encouraging robotics, programming, and digital creativity.',
        'Establishing Teachers with Ideas as an annual innovation exhibition.',
        'Creating more learner opportunities through Kids with Ideas.',
        'Developing meaningful learning resources and educator communities.',
        'Building partnerships that expand access to educational technology.',
      ];

  const audiences = isSw
    ? [
        'Walimu wa shule za msingi',
        'Walimu wa sekondari ya chini (JSS)',
        'Walimu wa sekondari',
        'Wakuu na wasimamizi wa shule',
        'Walimu wanaopenda AI',
        'Waelimishaji wanaoboresha ujuzi wa kidijitali',
        'Walimu wa robotiki na ubunifu',
        'Wasimamizi na washauri wa miradi ya wanafunzi',
      ]
    : [
        'Primary school teachers',
        'Junior secondary school teachers',
        'Secondary school teachers',
        'School leaders & administrators',
        'Teachers exploring AI',
        'Educators growing digital skills',
        'Robotics & innovation educators',
        'Student project mentors',
      ];

  const participationCards = isSw
    ? [
        {
          role: 'Je, wewe ni mwalimu?',
          body: 'Shiriki katika shughuli zetu za maendeleo ya walimu, hudhuria AI Talks na chunguza mafunzo ya vitendo yanayounga mkono kazi yako.',
          cta: 'Jiunge na Teachers in Tech',
          to: localizedPath('/teachers-in-tech'),
          external: false,
          icon: GraduationCap,
        },
        {
          role: 'Je, wewe ni kiongozi wa shule?',
          body: 'Chunguza fursa za kushirikisha shule yako katika ujuzi wa kidijitali, robotiki na ubunifu wa kielimu.',
          cta: 'Shirikiana Nasi',
          to: localizedPath('/contact'),
          external: false,
          icon: Building2,
        },
        {
          role: 'Je, wewe ni mwanafunzi?',
          body: 'Gundua fursa za kushiriki katika shughuli za teknolojia shuleni na miradi kama Kids with Ideas kupitia walimu wako.',
          cta: 'Chunguza Miradi Yetu',
          to: localizedPath('/our-work'),
          external: false,
          icon: Sparkles,
        },
        {
          role: 'Je, wewe ni shirika au mshirika?',
          body: 'Fanya kazi nasi kupanua maendeleo ya walimu, kusaidia ubunifu wa elimu na kuunda fursa kwa shule na wanafunzi.',
          cta: 'Kuwa Mshirika',
          to: localizedPath('/partners'),
          external: false,
          icon: Handshake,
        },
        {
          role: 'Unavutiwa na Teachers with Ideas?',
          body: 'Leta wazo, saidia mradi unaoongozwa na mwalimu au onyesha nia ya kushiriki katika maonesho ya ubunifu.',
          cta: 'Ninavutiwa',
          to: mailtoIdeas,
          external: true,
          icon: Mail,
        },
        {
          role: 'Una shauku na elimu na teknolojia?',
          body: 'Fuata shughuli zetu, shiriki kazi yetu na uwasaidie walimu wengi zaidi kugundua fursa za kushiriki.',
          cta: 'Fuata Safari Yetu',
          to: localizedPath('/news'),
          external: false,
          icon: Rocket,
        },
      ]
    : [
        {
          role: 'Are you a teacher?',
          body: 'Join our teacher development activities, attend introductory AI Talks, and discover how practical tools can support your classroom work.',
          cta: 'Join Teachers in Tech',
          to: localizedPath('/teachers-in-tech'),
          external: false,
          icon: GraduationCap,
        },
        {
          role: 'Are you a school leader?',
          body: 'Explore opportunities to engage your school in digital skills development, technology activities, robotics, and educational innovation.',
          cta: 'Partner With Us',
          to: localizedPath('/contact'),
          external: false,
          icon: Building2,
        },
        {
          role: 'Are you a learner or student?',
          body: 'Discover school-based technology activities and initiatives like Kids with Ideas alongside your teachers and school community.',
          cta: 'Explore Our Initiatives',
          to: localizedPath('/our-work'),
          external: false,
          icon: Sparkles,
        },
        {
          role: 'Are you an organisation or partner?',
          body: 'Work with us to expand teacher development, support educational innovation, and open meaningful opportunities for schools and learners.',
          cta: 'Become a Partner',
          to: localizedPath('/partners'),
          external: false,
          icon: Handshake,
        },
        {
          role: 'Interested in Teachers with Ideas?',
          body: 'Bring an idea, support a teacher-led project, or register your interest in future innovation exhibition updates.',
          cta: "I'm Interested",
          to: mailtoIdeas,
          external: true,
          icon: Mail,
        },
        {
          role: 'Passionate about ed & tech?',
          body: 'Follow our updates, share our work, and help more educators across Kenya discover opportunities to participate and grow.',
          cta: 'Follow Our Journey',
          to: localizedPath('/news'),
          external: false,
          icon: Rocket,
        },
      ];

  const handleOpenBookmarks = () => {
    const midpoint = window.innerHeight * 0.42;
    let current = chapters[0]?.id ?? 'who-we-are';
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

  const selectedPillar = pillars[activePillar];
  const PillarIcon = selectedPillar.icon;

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

      {allowStaffPreview && aboutPage && aboutPage.status !== 'published' && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3">
          <div className="max-w-[1520px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
            <span>
              Staff Preview Mode ({aboutPage.status}) — Unpublished changes are visible only to authorised staff.
            </span>
            <Link to="/admin" className="font-semibold text-[#102B55] underline">
              Return to Admin Dashboard
            </Link>
          </div>
        </div>
      )}

      {/* 1. WHO WE ARE — Immediate Identity & Purpose */}
      <section
        id="who-we-are"
        className="relative scroll-mt-20 overflow-hidden bg-[#07152B] text-white"
      >
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
          <img
            src={GENERATED_MEDIA.heroEducators}
            alt=""
            loading="eager"
            fetchPriority="high"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-top opacity-28"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/96 via-[#07152B]/84 to-[#07152B]/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#07152B] via-transparent to-[#07152B]/50" />
        </div>

        <div className="relative z-10 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 pt-14 sm:pt-18 lg:pt-24 pb-12 sm:pb-16 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">
                {isSw ? 'Kuhusu Teachers in Tech' : 'About Teachers in Tech'}
              </p>
              <h1
                className="font-display font-bold tracking-tight text-white text-balance leading-[1.06]"
                style={{ fontSize: 'clamp(2.1rem, 4.2vw, 3.8rem)' }}
              >
                {isSw
                  ? 'Kuwawezesha Walimu. Kubadilisha Kujifunza.'
                  : 'Empowering Teachers. Transforming Learning.'}
              </h1>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                {isSw
                  ? 'Upatikanaji wa teknolojia pekee haubadilishi elimu—walimu wanahitaji maarifa, ujuzi wa vitendo na ujasiri wa kuitumia ipasavyo. Teachers in Tech ni mpango wenye asili ya Kenya unaoendeshwa na Hart Technologies Kenya na Sentima Limited ili kuwasaidia walimu kuwa washiriki wenye ujasiri katika mageuzi ya kidijitali.'
                  : 'Access to technology alone does not transform education—teachers need the knowledge, practical skills, and confidence to use it well. Teachers in Tech is a Kenyan-originating educator empowerment initiative powered by Hart Technologies Kenya and Sentima Limited.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  to={localizedPath('/teachers-in-tech')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#06B6D4] text-[#07152B] text-sm font-bold rounded-lg hover:bg-cyan-300 transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Jiunge na Teachers in Tech' : 'Join Teachers in Tech'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => jumpToSection('our-story')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors min-h-[46px] cursor-pointer"
                >
                  <Compass className="w-4 h-4 text-cyan-300" aria-hidden="true" />
                  <span>{isSw ? 'Anza Safari' : 'Walk Through Our Journey'}</span>
                </button>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-3.5 border-t lg:border-t-0 lg:border-l border-white/15 pt-6 lg:pt-0 lg:pl-8">
              {(isSw
                ? [
                    {
                      label: 'Kwa Walimu Wote',
                      detail: 'Shule za msingi, sekondari ya chini (JSS), na sekondari kote Kenya.',
                    },
                    {
                      label: 'Vitendo Kwanza',
                      detail: 'Tunazingatia matumizi halisi ya darasani badala ya teknolojia kwa ajili ya majina pekee.',
                    },
                    {
                      label: 'Kazi Yetu Inaanza na Mwalimu',
                      detail: 'Mwalimu akiimarika, darasa na jamii nzima ya shule hunufaika.',
                    },
                  ]
                : [
                    {
                      label: 'Built for Kenyan Educators',
                      detail: 'Primary, junior secondary, and secondary teachers at every experience level.',
                    },
                    {
                      label: 'Practical Over Hype',
                      detail: 'Know what tools can do, when to use them, and where their limits lie.',
                    },
                    {
                      label: 'Ripple Impact',
                      detail: 'When teachers grow more capable, classrooms and entire school communities rise.',
                    },
                  ]
              ).map((item) => (
                <div key={item.label} className="space-y-1">
                  <p className="text-sm font-bold text-amber-300">{item.label}</p>
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{item.detail}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Horizontal Guided Journey Strip */}
          <nav
            aria-label={isSw ? 'Hatua za safari' : 'Journey chapters'}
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

      {/* 2. OUR STORY — Why the Initiative Began */}
      <section id="our-story" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <RevealBlock className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              02 · {isSw ? 'Hadithi Yetu' : 'Our Story'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance leading-tight">
              {isSw
                ? 'Kwa nini Teachers in Tech ilianza'
                : 'Why Teachers in Tech began'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Walimu wamekuwa kiini cha elimu daima—wakitafsiri mitaala, kuwaongoza wanafunzi, na kulea vipaji. Hata hivyo, zana za kidijitali na akili bandia zinabadilika kwa kasi kubwa kuliko mifumo ya kawaida ya mafunzo ya kitaaluma.'
                : 'Teachers have always been central to education—interpreting curricula, assessing progress, nurturing talent, and helping young people see what they can become. Yet AI, digital platforms, and educational software are evolving faster than most traditional professional development.'}
            </p>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Walimu wengi hukutana na teknolojia hizi bila mwongozo wa kutosha wa jinsi zinavyofanya kazi katika masomo yao, jinsi ya kuwalinda wanafunzi, au jinsi ya kutofautisha taarifa sahihi na za kupotosha. Tulitambua ukweli muhimu: walimu hawapaswi kukabiliana na mabadiliko haya peke yao.'
                : 'Many educators encounter these tools without enough guidance on how they fit their subjects, protect learners, or separate genuinely useful applications from unreliable noise. We saw a clear gap—and one simple truth: teachers should not have to figure out this transformation alone.'}
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Safari yetu ilianza kwa kufungua mazungumzo kuhusu teknolojia na AI katika elimu, kisha kuunda fursa kwa walimu kuvuka kutoka ufahamu hadi matumizi ya vitendo darasani.'
                : 'Teachers in Tech grew to bridge that gap—starting by opening honest conversations about technology and AI in education, then helping educators move steadily from awareness into practical application and teacher-led innovation.'}
            </p>
            {aboutPage && pickText(aboutPage.bodyEn, aboutPage.bodySw) && allowStaffPreview && (
              <div className="mt-4 pt-4 border-t border-slate-200 text-xs text-[#64748B] whitespace-pre-line">
                {pickText(aboutPage.bodyEn, aboutPage.bodySw)}
              </div>
            )}
          </RevealBlock>

          <div className="lg:col-span-6 space-y-6">
            <ParallaxFrame
              offset={24}
              className="aspect-[4/3] rounded-2xl border border-slate-200 shadow-sm bg-slate-100"
            >
              <SafeImage
                src={GENERATED_MEDIA.teacherDev}
                alt={
                  isSw
                    ? 'Walimu wakishiriki katika mafunzo ya vitendo ya teknolojia'
                    : 'Kenyan educators collaborating during a practical technology workshop'
                }
                className="w-full h-full object-cover"
              />
            </ParallaxFrame>
            <blockquote className="border-l-4 border-[#06B6D4] pl-5 py-1">
              <p className="font-display text-lg sm:text-xl font-bold text-[#102B55] leading-snug">
                {isSw
                  ? '“Hatuwaandai walimu kushindana na teknolojia. Tunawaandaa kuongoza nayo.”'
                  : '“We are not preparing teachers to compete with technology. We are preparing them to lead with it.”'}
              </p>
            </blockquote>
          </div>
        </div>
      </section>

      {/* 3. WHAT INSPIRES US — The Problem & Five Beliefs */}
      <section
        id="what-inspires-us"
        className="scroll-mt-20 py-16 lg:py-24 bg-[#F4F7FB] border-b border-slate-200"
      >
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-10">
          <RevealBlock className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              03 · {isSw ? 'Kinachotuhamasisha' : 'What Inspires Us'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Imani tano zinazoongoza kila tunachofanya'
                : 'Five beliefs guiding every choice we make'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Mustakabali wa elimu hautaandikwa na teknolojia pekee, bali na watu wanaoelewa jinsi ya kuitumia kuboresha kujifunza kwa haki na uwajibikaji.'
                : 'The future of education will not be shaped by tools alone—it will be shaped by people who understand how to use them thoughtfully to elevate learning.'}
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {inspirations.map((item, idx) => (
              <RevealBlock
                key={item.num}
                delay={idx * 0.04}
                className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <span className="font-mono text-xs font-bold text-[#2563EB] tabular-nums">
                    {item.num}
                  </span>
                  <h3 className="font-display text-lg font-bold text-[#102B55] leading-snug">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#475569] leading-relaxed">{item.body}</p>
                </div>
              </RevealBlock>
            ))}

            {/* Highlight summary card */}
            <RevealBlock
              delay={0.22}
              className="bg-[#102B55] text-white rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2.5">
                <ShieldCheck className="w-6 h-6 text-cyan-300" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold leading-snug">
                  {isSw ? 'Kwa nini hii ina umuhimu' : 'Why This Matters'}
                </h3>
                <p className="text-sm text-slate-200 leading-relaxed">
                  {isSw
                    ? 'Mwalimu anayeelewa AI anaweza kuwaongoza wanafunzi zaidi ya kunakili majibu. Shule inayowekeza kwa walimu wake hujenga msingi imara wa mabadiliko ya kweli.'
                    : 'A teacher who understands AI guides learners beyond copying generated answers. A school that invests in its educators builds a lasting foundation for digital transformation.'}
                </p>
              </div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                {isSw ? 'Watu kwanza · Teknolojia kwa kusudi' : 'People first · Purpose-led tech'}
              </p>
            </RevealBlock>
          </div>
        </div>
      </section>

      {/* 4. WHAT WE DO — Interactive Five Programme Pillars + Our Approach */}
      <section id="what-we-do" className="scroll-mt-20 py-16 lg:py-24 bg-white border-b border-slate-200">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                04 · {isSw ? 'Tunachofanya' : 'What We Do'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
                {isSw
                  ? 'Nguzo tano za programu yetu'
                  : 'Explore our five programme pillars'}
              </h2>
            </div>
            <p className="lg:col-span-5 text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Badala ya makala ndefu isiyoisha, chagua nguzo yoyote hapa chini kuona kwa uwazi jinsi tunavyowasaidia walimu, shule na wanafunzi.'
                : 'Select any pillar below to explore how our work moves smoothly from educator awareness into classroom application, robotics, and school-level innovation.'}
            </p>
          </div>

          {/* Interactive Pillar Selector + Detail Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
            {/* Left Tab Rail */}
            <div
              role="tablist"
              aria-label={isSw ? 'Nguzo za programu' : 'Programme pillars'}
              className="lg:col-span-4 flex lg:flex-col gap-2 overflow-x-auto no-scrollbar pb-2 lg:pb-0"
            >
              {pillars.map((pillar, idx) => {
                const Icon = pillar.icon;
                const active = idx === activePillar;
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePillar(idx)}
                    className={`flex items-center gap-3.5 px-4 py-3.5 rounded-xl text-left transition-all cursor-pointer whitespace-nowrap lg:whitespace-normal shrink-0 lg:shrink border ${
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
                      {pillar.num}
                    </span>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-[#64748B]'}`}
                      aria-hidden="true"
                    />
                    <span className="font-display text-sm font-bold">{pillar.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Right Active Pillar Content */}
            <div className="lg:col-span-8 bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.div
                  key={selectedPillar.id}
                  initial={shouldReduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  className="flex flex-col"
                >
                  <div className="aspect-[16/9] max-h-[280px] w-full bg-slate-200 overflow-hidden border-b border-slate-200">
                    <SafeImage
                      src={selectedPillar.image}
                      alt={selectedPillar.title}
                      className={`w-full h-full object-cover ${selectedPillar.objectPos}`}
                    />
                  </div>
                  <div className="p-6 sm:p-8 space-y-5">
                  <div className="flex items-start gap-4">
                    <div className="w-11 h-11 rounded-xl bg-[#102B55] text-cyan-300 flex items-center justify-center shrink-0">
                      <PillarIcon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="font-mono text-xs font-semibold text-[#2563EB] uppercase tracking-wider">
                        {isSw ? `Nguzo ya ${selectedPillar.num}` : `Pillar ${selectedPillar.num}`}
                      </p>
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
                        {selectedPillar.title}
                      </h3>
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                    {selectedPillar.lead}
                  </p>

                  {selectedPillar.items && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                      {selectedPillar.items.map((topic) => (
                        <div
                          key={topic}
                          className="bg-white border border-slate-200 rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-[#172033]"
                        >
                          {topic}
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedPillar.progression && (
                    <div className="space-y-3 pt-1">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
                        {isSw ? 'Safari ya Mafunzo' : 'Training Progression'}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
                        {selectedPillar.progression.map((stage, i) => (
                          <div
                            key={stage}
                            className="bg-white border border-slate-200 rounded-xl p-3.5 text-center space-y-1"
                          >
                            <p className="font-mono text-[11px] font-bold text-[#2563EB] tabular-nums">
                              0{i + 1}
                            </p>
                            <p className="text-xs sm:text-[13px] font-semibold text-[#102B55]">
                              {stage}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedPillar.highlights && (
                    <ul className="space-y-2.5 pt-1">
                      {selectedPillar.highlights.map((hl) => (
                        <li
                          key={hl}
                          className="flex items-start gap-2.5 text-sm text-[#172033]"
                        >
                          <span className="w-2 h-2 rounded-full bg-[#06B6D4] mt-2 shrink-0" />
                          <span>{hl}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {selectedPillar.linkTo && selectedPillar.linkLabel && (
                    <div className="pt-2">
                      <Link
                        to={localizedPath(selectedPillar.linkTo)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors"
                      >
                        <span>{selectedPillar.linkLabel}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    </div>
                  )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* Our Approach — Compact 5-Principle Strip */}
          <div className="border-t border-slate-200 pt-10 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <h3 className="font-display text-lg sm:text-xl font-bold text-[#102B55]">
                {isSw ? 'Mbinu Yetu: Kanuni Tano' : 'Our Approach: Five Guiding Principles'}
              </h3>
              <p className="text-xs sm:text-sm text-[#64748B] max-w-md">
                {isSw
                  ? 'Hatupimi maendeleo kwa idadi ya programu anazojua mwalimu, bali kwa anachoelewa na kubuni.'
                  : 'We measure progress by what teachers understand, create, and accomplish—not how many apps they can name.'}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {approachPrinciples.map((p, idx) => (
                <div
                  key={p.title}
                  className="border-t-2 border-[#06B6D4] pt-3 space-y-1.5"
                >
                  <p className="font-mono text-[11px] font-bold text-[#2563EB] tabular-nums">
                    0{idx + 1}
                  </p>
                  <p className="font-display text-sm font-bold text-[#102B55]">{p.title}</p>
                  <p className="text-xs text-[#475569] leading-relaxed">{p.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 5. TEACHERS WITH IDEAS — Dedicated Feature Band */}
      <section
        id="teachers-with-ideas"
        className="scroll-mt-20 py-16 lg:py-24 bg-[#EFF6FF] border-b border-blue-200/70"
      >
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            <RevealBlock className="lg:col-span-7 space-y-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                05 · {isSw ? 'Ubunifu wa Walimu na Wanafunzi' : 'Dedicated Innovation Feature'}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance leading-tight">
                {isSw
                  ? 'Teachers with Ideas & Kids with Ideas'
                  : 'Teachers with Ideas — Turning classroom ideas into real prototypes'}
              </h2>
              <p className="text-base text-[#334155] leading-relaxed">
                {isSw
                  ? 'Ikihamasishwa na maonesho ya sayansi na uhandisi, Teachers with Ideas ni jukwaa la kila mwaka linalowaleta pamoja mwalimu mmoja mshauri na wanafunzi wawili ("Kids with Ideas") ili kubuni, kujaribu na kuwasilisha suluhu za vitendo.'
                  : 'Inspired by science and engineering fairs, Teachers with Ideas is our annual teacher-led innovation exhibition. Teams pair one teacher mentor with two learner innovators ("Kids with Ideas") to move beyond talking about innovation and actually build and demonstrate it.'}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={localizedPath('/teachers-with-ideas')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#102B55] text-white text-sm font-semibold rounded-lg hover:bg-[#173A72] transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Fungua Ukurasa wa Teachers with Ideas' : 'Explore Teachers with Ideas'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <a
                  href={mailtoIdeas}
                  onClick={() =>
                    trackEvent('teachers_with_ideas_interest', { source: 'about_feature' })
                  }
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-blue-200 text-[#102B55] text-sm font-semibold rounded-lg hover:border-[#2563EB] hover:text-[#2563EB] transition-colors min-h-[46px]"
                >
                  <Mail className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  <span>{isSw ? 'Ninavutiwa' : "I'm Interested"}</span>
                </a>
              </div>
            </RevealBlock>

            <div className="lg:col-span-5 bg-white border border-blue-200/80 rounded-2xl overflow-hidden shadow-xs">
              <div className="aspect-[16/9] bg-slate-100 overflow-hidden border-b border-blue-100">
                <SafeImage
                  src={GENERATED_MEDIA.teachersRobotics}
                  alt={
                    isSw
                      ? 'Mwalimu akiwaongoza wanafunzi katika mradi wa roboti'
                      : 'Teacher mentoring two student innovators building a robotics prototype'
                  }
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div className="p-6 sm:p-7 space-y-5">
              <div className="flex items-center gap-2.5 text-[#102B55]">
                <Users className="w-5 h-5 text-[#2563EB]" aria-hidden="true" />
                <h3 className="font-display text-lg font-bold">
                  {isSw ? 'Muundo wa Timu' : 'Recommended Team Structure'}
                </h3>
              </div>
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-[#F4F7FB] border border-slate-200 p-4">
                  <p className="font-display text-3xl font-bold text-[#102B55] tabular-nums">1</p>
                  <p className="text-xs font-semibold text-[#475569]">
                    {isSw ? 'Mwalimu Mshauri' : 'Teacher Mentor'}
                  </p>
                </div>
                <div className="rounded-xl bg-[#EFF6FF] border border-blue-200 p-4">
                  <p className="font-display text-3xl font-bold text-[#2563EB] tabular-nums">2</p>
                  <p className="text-xs font-semibold text-[#1E3A8A]">
                    {isSw ? 'Kids with Ideas' : 'Kids with Ideas'}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                {ideaTracks.map((track) => {
                  const Icon = track.icon;
                  return (
                    <div
                      key={track.label}
                      className="flex items-center gap-2 text-xs font-medium text-[#334155]"
                    >
                      <Icon className="w-3.5 h-3.5 text-[#2563EB] shrink-0" aria-hidden="true" />
                      <span>{track.label}</span>
                    </div>
                  );
                })}
              </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6. WHO POWERS US — Hart Technologies Kenya Profile & Sentima Partnership */}
      <HartTechnologiesProfile settings={settings} allowStaffPreview={allowStaffPreview} />

      {/* 7. OUR JOURNEY AHEAD — Ambitions, Direction & Who We Serve */}
      <section
        id="our-journey-ahead"
        className="scroll-mt-20 py-16 lg:py-24 bg-[#F4F7FB] border-b border-slate-200"
      >
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                  07 · {isSw ? 'Safari Yetu Mbele' : 'Our Journey Ahead'}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
                  {isSw
                    ? 'Matarajio na mwelekeo wetu'
                    : 'Where this journey is heading'}
                </h2>
                <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                  {isSw
                    ? 'Tunaona jumuiya inayokua ya walimu wa Kenya wanaoelewa teknolojia, kuitumia kwa uwajibikaji, na kuchangia ubunifu shuleni mwao. Haya ni maeneo ya maendeleo na matarajio; tutatangaza ratiba na fursa zilizothibitishwa kadri zinavyopatikana.'
                    : 'We envision a growing Kenyan community of educators who understand technology, use it responsibly, and share innovation across their schools. These are areas of active development and ambition—confirmed schedules and openings are communicated as they become available.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {ambitions.map((goal, idx) => (
                  <div
                    key={goal}
                    className="bg-white border border-slate-200 rounded-xl p-4 flex items-start gap-3"
                  >
                    <span className="font-mono text-xs font-bold text-[#2563EB] pt-0.5 tabular-nums shrink-0">
                      0{idx + 1}
                    </span>
                    <span className="text-sm text-[#172033] leading-snug">{goal}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5">
              <ParallaxFrame
                offset={24}
                className="aspect-[4/3] rounded-2xl border border-slate-200 shadow-sm bg-slate-100"
              >
                <SafeImage
                  src={GENERATED_MEDIA.summitNairobi}
                  alt={
                    isSw
                      ? 'Kongamano la walimu na wabunifu wa elimu nchini Kenya'
                      : 'Educators gathering at an education technology convening in Kenya'
                  }
                  className="w-full h-full object-cover"
                />
              </ParallaxFrame>
            </div>
          </div>

          {/* Who We Serve Strip */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#102B55]">
              {isSw ? 'Tunaowahudumia' : 'Who We Serve'}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-2.5 text-sm text-[#334155]">
              {audiences.map((aud) => (
                <div key={aud} className="flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#06B6D4] shrink-0" />
                  <span>{aud}</span>
                </div>
              ))}
            </div>
            <p className="text-xs sm:text-sm text-[#64748B] pt-1">
              {isSw
                ? 'Wanafunzi na shule pia ni wanufaika na washirika muhimu—iwe mwalimu anachukua hatua ya kwanza au tayari anajaribu AI, kuna nafasi ya kujifunza na kukua.'
                : 'Learners and schools are central beneficiaries and partners—whether a teacher is taking first steps with digital tools or already experimenting with AI, there is room to learn and grow.'}
            </p>
          </div>
        </div>
      </section>

      {/* 8. JOIN THE JOURNEY — Clear Participation Links & Our Belief */}
      <section id="join-the-journey" className="scroll-mt-20 py-16 lg:py-24 bg-white">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-14">
          <RevealBlock className="max-w-3xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              08 · {isSw ? 'Jiunge na Safari' : 'Join the Journey'}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55] text-balance">
              {isSw
                ? 'Kuwa sehemu ya mabadiliko ya elimu'
                : 'Become part of the journey'}
            </h2>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Thamani ya Teachers in Tech inajengwa na walimu, wanafunzi, shule, washirika na wabunifu wanaoshiriki. Chagua njia inayokufaa leo.'
                : 'Teachers in Tech is shaped by the teachers, learners, schools, partners, and innovators who participate. Choose the path that fits you best.'}
            </p>
          </RevealBlock>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {participationCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.role}
                  className="bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB]/60 rounded-2xl p-6 flex flex-col justify-between gap-5 transition-colors"
                >
                  <div className="space-y-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 text-[#2563EB] flex items-center justify-center">
                      <Icon className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#102B55]">{card.role}</h3>
                    <p className="text-sm text-[#475569] leading-relaxed">{card.body}</p>
                  </div>
                  {card.external ? (
                    <a
                      href={card.to}
                      onClick={() =>
                        trackEvent('teachers_with_ideas_interest', { source: 'about_join_grid' })
                      }
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                    >
                      <span>{card.cta}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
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

          {/* Closing Manifesto — Our Belief */}
          <div className="bg-[#07152B] text-white rounded-3xl p-8 sm:p-12 lg:p-14 text-center space-y-5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-cyan-300">
              {isSw ? 'Imani Yetu' : 'Our Belief'}
            </p>
            <p
              className="font-display font-bold text-white text-balance max-w-4xl mx-auto leading-snug"
              style={{ fontSize: 'clamp(1.4rem, 2.8vw, 2.3rem)' }}
            >
              {isSw
                ? 'Tunaamini walimu wanaweza kuwa zaidi ya watumiaji wa teknolojia—wanaweza kuwa viongozi wenye ujasiri, washauri wenye uelewa, wabunifu na watatuzi wa changamoto.'
                : 'We believe teachers can be more than consumers of technology—they can become confident users, informed guides, creative problem-solvers, and innovators.'}
            </p>
            <p className="text-sm sm:text-base text-slate-300 max-w-2xl mx-auto leading-relaxed">
              {isSw
                ? 'Mwalimu akiwezeshwa, uwezekano kwa wanafunzi unakua zaidi.'
                : 'Digital transformation in education must begin with people, be guided by purpose, and deliver real value in classrooms.'}
            </p>
            <p className="pt-2 text-xs sm:text-sm font-semibold uppercase tracking-[0.14em] text-amber-300">
              {isSw
                ? 'Teachers in Tech. Kuwawezesha Walimu. Kubadilisha Kujifunza.'
                : 'Teachers in Tech. Empowering Teachers. Transforming Learning.'}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
