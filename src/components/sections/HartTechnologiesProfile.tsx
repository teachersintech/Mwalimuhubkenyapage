import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Code2,
  GraduationCap,
  Handshake,
  Layers,
  Lightbulb,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  Users,
  Workflow,
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext.tsx';
import {
  fetchPublishedPageBySlug,
  fetchPublishedTeam,
  fetchVerifiedPartners,
} from '../../lib/public-data.ts';
import { GENERATED_MEDIA } from '../../data/previewContent.ts';
import { SafeImage } from '../SafeImage.tsx';
import { MwalimuHubToolCard } from './MwalimuHubToolCard.tsx';
import { RevealBlock } from '../SectionMotion.tsx';
import type {
  PageRecord,
  PartnerRecord,
  SiteSettingsPublic,
  TeamMemberRecord,
} from '../../types/database.ts';

interface HartTechnologiesProfileProps {
  settings: SiteSettingsPublic;
  allowStaffPreview?: boolean;
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.|Ms\.)\s+/i, '')
    .trim()
    .split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function HartTechnologiesProfile({
  settings,
  allowStaffPreview = false,
}: HartTechnologiesProfileProps) {
  const { locale, localizedPath, pickText } = useLanguage();
  const isSw = locale === 'sw';

  const [cmsCompanyPage, setCmsCompanyPage] = useState<PageRecord | null>(null);
  const [team, setTeam] = useState<TeamMemberRecord[]>([]);
  const [partners, setPartners] = useState<PartnerRecord[]>([]);

  useEffect(() => {
    let active = true;
    fetchPublishedPageBySlug('hart-technologies', { includeDrafts: allowStaffPreview }).then(
      (page) => {
        if (active) setCmsCompanyPage(page);
      },
    );
    fetchPublishedTeam().then((res) => {
      if (active) setTeam(res.items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)));
    });
    fetchVerifiedPartners().then((res) => {
      if (active) setPartners(res.items.sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)));
    });
    return () => {
      active = false;
    };
  }, [allowStaffPreview]);

  const entityMap = isSw
    ? [
        { role: 'Kampuni Mama ya Teknolojia', name: 'Hart Technologies Kenya', note: 'Inamiliki Mwalimu Hub' },
        { role: 'Bidhaa Kuu ya EdTech', name: 'Mwalimu Hub', note: 'Usimamizi wa shule za Kenya' },
        { role: 'Mpango wa Walimu', name: 'Teachers in Tech', note: 'Pamoja na Sentima Limited' },
        { role: 'Ubunifu na Maonesho', name: 'Teachers with Ideas', note: 'Chini ya Teachers in Tech' },
        { role: 'Mshirika wa Mpango', name: 'Sentima Limited', note: 'Haimiliki Mwalimu Hub' },
      ]
    : [
        { role: 'Parent Technology Company', name: 'Hart Technologies Kenya', note: 'Owns Mwalimu Hub' },
        { role: 'Flagship EdTech Product', name: 'Mwalimu Hub', note: 'For Kenyan schools' },
        { role: 'Educator Programme', name: 'Teachers in Tech', note: 'Powered with Sentima Limited' },
        { role: 'Innovation Initiative', name: 'Teachers with Ideas', note: 'Under Teachers in Tech' },
        { role: 'Programme Partner', name: 'Sentima Limited', note: 'Does not own Mwalimu Hub' },
      ];

  const challenges = isSw
    ? [
        {
          num: '01',
          title: 'Michakato isiyo na ufanisi',
          desc: 'Kazi za kujirudia za mikono zinachukua muda wa thamani ambao ungetumika kwa kufundisha, huduma na ukuaji.',
        },
        {
          num: '02',
          title: 'Taarifa zilizotawanyika',
          desc: 'Rekodi muhimu zinapokuwa kwenye vitabu, majedwali na faili tofauti, kufanya maamuzi sahihi kunakuwa kugumu.',
        },
        {
          num: '03',
          title: 'Uhaba wa zana bora za kidijitali',
          desc: 'Taasisi nyingi zinahitaji programu rahisi, za vitendo na zinazoendana na uhalisia wa mazingira ya Kenya.',
        },
        {
          num: '04',
          title: 'Fursa za otomatiki',
          desc: 'Mtiririko wa kazi uliopangwa vizuri unaweza kurahisisha ripoti, mawasiliano na usimamizi wa taarifa za kila siku.',
        },
        {
          num: '05',
          title: 'Haja ya teknolojia ya elimu ya vitendo',
          desc: 'Shule zinahitaji mifumo iliyojengwa kwa kuzingatia walimu, wanafunzi, wasimamizi na wazazi wa Kenya.',
        },
        {
          num: '06',
          title: 'Ushiriki katika uchumi wa kidijitali',
          desc: 'Kuwapa watu ujuzi na zana sahihi kunafungua milango mipya ya ubunifu, ajira na maendeleo endelevu.',
        },
      ]
    : [
        {
          num: '01',
          title: 'Inefficient processes',
          desc: 'Repetitive manual workflows consume time that schools, teams, and institutions could spend on higher-value work.',
        },
        {
          num: '02',
          title: 'Fragmented information',
          desc: 'When vital records sit across paper files, disconnected spreadsheets, and chat threads, clarity and continuity suffer.',
        },
        {
          num: '03',
          title: 'Limited access to useful digital tools',
          desc: 'Many organisations need dependable, approachable software designed for Kenyan realities rather than complex imported systems.',
        },
        {
          num: '04',
          title: 'Opportunities for automation',
          desc: 'Well-structured digital workflows reduce repetitive administration across reporting, scheduling, and coordination.',
        },
        {
          num: '05',
          title: 'Practical education technology',
          desc: 'Schools need connected tools shaped around teachers, learners, school leaders, and parents—not software built in isolation.',
        },
        {
          num: '06',
          title: 'Participation in the digital economy',
          desc: 'Equipping people with useful digital skills and tools creates pathways to create, collaborate, and unlock new opportunities.',
        },
      ];

  const capabilities = isSw
    ? [
        {
          icon: Code2,
          title: 'Uundaji wa Programu na Bidhaa za Kidijitali',
          status: 'Eneo Kuu',
          established: true,
          desc: 'Programu na mifumo ya wavuti ya vitendo kwa changamoto halisi za Kenya.',
          image: GENERATED_MEDIA.codingWorkshop,
          objectPos: 'object-center',
        },
        {
          icon: GraduationCap,
          title: 'Teknolojia ya Elimu (EdTech)',
          status: 'Bidhaa Kuu: Mwalimu Hub',
          established: true,
          desc: 'Zana za usimamizi wa shule kwa walimu, wanafunzi na wasimamizi.',
          image: GENERATED_MEDIA.academicPlatform,
          objectPos: 'object-center',
        },
        {
          icon: Sparkles,
          title: 'Akili Bandia (AI) na Otomatiki',
          status: 'Utafiti na Maendeleo',
          established: false,
          desc: 'Matumizi yenye uwajibikaji ya AI kupunguza kazi za kurudia.',
          image: GENERATED_MEDIA.aiClassroomIntro,
          objectPos: 'object-top',
        },
        {
          icon: Layers,
          title: 'Mifumo ya Kidijitali na Suluhu za Taasisi',
          status: 'Inaendelezwa',
          established: false,
          desc: 'Mifumo iliyopangwa ya taarifa na mtiririko wa kazi za taasisi.',
          image: GENERATED_MEDIA.schoolAdminDesk,
          objectPos: 'object-top',
        },
        {
          icon: Users,
          title: 'Mafunzo ya Teknolojia na Uwezeshaji',
          status: 'Mpango: Teachers in Tech',
          established: true,
          desc: 'Ujuzi wa kidijitali na AI kwa walimu kupitia Teachers in Tech.',
          image: GENERATED_MEDIA.teacherDev,
          objectPos: 'object-top',
        },
      ]
    : [
        {
          icon: Code2,
          title: 'Software Development & Digital Products',
          status: 'Core Focus',
          established: true,
          desc: 'Practical web software built for everyday Kenyan operational needs.',
          image: GENERATED_MEDIA.codingWorkshop,
          objectPos: 'object-center',
        },
        {
          icon: GraduationCap,
          title: 'Education Technology',
          status: 'Flagship: Mwalimu Hub',
          established: true,
          desc: 'Digital tools covering learner records, assessment, and school reporting.',
          image: GENERATED_MEDIA.academicPlatform,
          objectPos: 'object-center',
        },
        {
          icon: Sparkles,
          title: 'Artificial Intelligence & Automation',
          status: 'Active Exploration',
          established: false,
          desc: 'Responsible AI workflows that save time and support learning.',
          image: GENERATED_MEDIA.aiClassroomIntro,
          objectPos: 'object-top',
        },
        {
          icon: Layers,
          title: 'Digital Systems & Institutional Solutions',
          status: 'Developing Capability',
          established: false,
          desc: 'Organised systems for schools moving past fragmented paper records.',
          image: GENERATED_MEDIA.schoolAdminDesk,
          objectPos: 'object-top',
        },
        {
          icon: Users,
          title: 'Technology Training & Digital Empowerment',
          status: 'Programme: Teachers in Tech',
          established: true,
          desc: 'Hands-on digital and AI literacy through Teachers in Tech.',
          image: GENERATED_MEDIA.teacherDev,
          objectPos: 'object-top',
        },
      ];

  const products = isSw
    ? [
        {
          tag: 'Bidhaa Kuu ya Hart Technologies',
          name: 'Mwalimu Hub',
          desc: 'Bidhaa yetu kuu ya teknolojia ya elimu, iliyoundwa kusaidia shule za Kenya kupanga taarifa za wanafunzi, kusimamia matokeo ya tathmini, kuandaa ripoti za kitaaluma na kuboresha utawala wa kila siku wa shule.',
          cta: 'Chunguza Mwalimu Hub',
          to: '/products/mwalimu-hub',
          image: GENERATED_MEDIA.academicPlatform,
          imageAlt: 'Mazingira ya kidijitali ya usimamizi wa shule ya Mwalimu Hub',
          accent: 'border-t-[#06B6D4]',
        },
        {
          tag: 'Pamoja na Sentima Limited',
          name: 'Teachers in Tech',
          desc: 'Mpango wa teknolojia ya elimu na uwezeshaji wa walimu unaoendeshwa na Hart Technologies na Sentima Limited, ukilenga ujuzi wa kidijitali, uelewa wa AI, mafunzo ya vitendo na ubunifu wa elimu.',
          cta: 'Gundua Teachers in Tech',
          to: '/teachers-in-tech',
          image: GENERATED_MEDIA.codingWorkshop,
          imageAlt: 'Walimu wakishiriki katika mafunzo ya teknolojia ya elimu ya Teachers in Tech',
          accent: 'border-slate-200',
        },
        {
          tag: 'Mpango wa Ubunifu na Maonesho',
          name: 'Teachers with Ideas',
          desc: 'Mpango wa ubunifu na maonesho unaowahimiza walimu kuwashauri wanafunzi katika kubuni na kuonesha miradi ya vitendo katika teknolojia, roboti, sayansi, uhandisi na elimu.',
          cta: 'Chunguza Teachers with Ideas',
          to: '/teachers-with-ideas',
          image: GENERATED_MEDIA.teachersRobotics,
          imageAlt: 'Mwalimu akiwashauri wanafunzi katika mradi wa roboti na sayansi wa Teachers with Ideas',
          accent: 'border-slate-200',
        },
      ]
    : [
        {
          tag: 'Flagship Hart Technologies Product',
          name: 'Mwalimu Hub',
          desc: 'Our flagship education technology product, designed to help Kenyan schools organise learner information, manage assessment results, prepare academic reports and improve everyday school administration.',
          cta: 'Explore Mwalimu Hub',
          to: '/products/mwalimu-hub',
          image: GENERATED_MEDIA.academicPlatform,
          imageAlt: 'Visual preview of the Mwalimu Hub school management digital workspace',
          accent: 'border-slate-200',
        },
        {
          tag: 'Powered with Sentima Limited',
          name: 'Teachers in Tech',
          desc: 'An education technology and teacher empowerment programme powered by Hart Technologies and Sentima Limited, focused on digital skills, AI literacy, practical training and educational innovation.',
          cta: 'Discover Teachers in Tech',
          to: '/teachers-in-tech',
          image: GENERATED_MEDIA.codingWorkshop,
          imageAlt: 'Kenyan educators collaborating around digital skills and AI literacy in Teachers in Tech',
          accent: 'border-slate-200',
        },
        {
          tag: 'Innovation & Exhibition Initiative',
          name: 'Teachers with Ideas',
          desc: 'An innovation and exhibition initiative encouraging teachers to mentor learners in developing and showcasing practical projects in technology, robotics, science, engineering and education.',
          cta: 'Explore Teachers with Ideas',
          to: '/teachers-with-ideas',
          image: GENERATED_MEDIA.teachersRobotics,
          imageAlt: 'Teacher mentoring students on a hands-on robotics prototype connected to Teachers with Ideas',
          accent: 'border-slate-200',
        },
      ];

  const principles = isSw
    ? [
        {
          num: '01',
          title: 'Tatua Kabla ya Kujenga',
          desc: 'Tunaanza na tatizo halisi na mahitaji ya mtumiaji kabla ya kuchagua teknolojia au kuandika msimbo.',
        },
        {
          num: '02',
          title: 'Jenga kwa Mazingira Halisi',
          desc: 'Suluhu zinapaswa kufanya kazi kwa vitendo katika vifaa, mtandao na uhalisia wa kila siku wa Kenya.',
        },
        {
          num: '03',
          title: 'Ubunifu Lazima Ulete Thamani',
          desc: 'Hatukimbilii mitindo mipya kwa ajili ya majina—kila wazo lazima liokoe muda, liboreshe uwazi au lifungue fursa.',
        },
        {
          num: '04',
          title: 'Watu Wanabaki Kiini',
          desc: 'Teknolojia inapaswa kuwawezesha walimu, wafanyakazi na wanafunzi badala ya kuwalemea au kuwabana.',
        },
        {
          num: '05',
          title: 'Endelea Kuboresha',
          desc: 'Tunasikiliza maoni ya kweli, tunajifunza kutoka kwa watumiaji na kuboresha bidhaa zetu hatua kwa hatua.',
        },
      ]
    : [
        {
          num: '01',
          title: 'Solve Before You Build',
          desc: 'We start by understanding the real operational problem and human need before choosing tools or writing software.',
        },
        {
          num: '02',
          title: 'Build for Real Environments',
          desc: 'Solutions must work reliably under everyday Kenyan school, device, and connectivity conditions—not idealised lab setups.',
        },
        {
          num: '03',
          title: 'Innovation Must Create Value',
          desc: 'Technology is useful only when it saves time, improves clarity, reduces friction, or unlocks meaningful opportunity.',
        },
        {
          num: '04',
          title: 'People Remain Central',
          desc: 'Software serves educators, staff, leaders, and learners—supporting human judgement rather than trying to replace it.',
        },
        {
          num: '05',
          title: 'Keep Improving',
          desc: 'We listen to real users, learn from day-to-day adoption, and refine our products and programmes steadily over time.',
        },
      ];

  const journeyPhases = isSw
    ? [
        {
          label: 'Mwanzo',
          title: 'Kutatua changamoto halisi kwa teknolojia',
          desc: 'Hart Technologies Kenya ilianza kwa nia ya kutumia programu na ubunifu wa kidijitali kushughulikia matatizo ya vitendo katika michakato na usimamizi wa taarifa.',
        },
        {
          label: 'Bidhaa Kuu',
          title: 'Kujenga Mwalimu Hub',
          desc: 'Kwa kuelewa changamoto za kila siku za shule za Kenya, kampuni ilianza kuendeleza Mwalimu Hub—jukwaa la kidijitali la usimamizi wa shule linalounganisha wanafunzi, tathmini, ripoti na utawala.',
        },
        {
          label: 'Upanuzi wa Athari',
          title: 'Kuwawezesha walimu kupitia Teachers in Tech',
          desc: 'Kwa kutambua kuwa teknolojia pekee haitoshi bila walimu wenye uwezo, Hart Technologies ilishirikiana na Sentima Limited kuendesha Teachers in Tech na kuhamasisha ubunifu kupitia Teachers with Ideas.',
        },
      ]
    : [
        {
          label: 'Foundation',
          title: 'Focusing on practical problem-solving',
          desc: 'Hart Technologies Kenya grew out of a straightforward goal: apply software and practical digital innovation to real challenges in information management and everyday work.',
        },
        {
          label: 'Flagship Product',
          title: 'Building Mwalimu Hub',
          desc: 'Responding to the everyday needs of Kenyan schools, the company developed Mwalimu Hub as a dedicated digital school management platform bringing learner records, assessments, and reporting together.',
        },
        {
          label: 'Educator Empowerment',
          title: 'Expanding into Teachers in Tech',
          desc: 'Because capable tools require confident people, Hart Technologies partnered with Sentima Limited to power Teachers in Tech—and foster student-teacher innovation through Teachers with Ideas.',
        },
      ];

  const whyWeMatter = isSw
    ? [
        { icon: Building2, title: 'Zana bora za kidijitali kwa shule', desc: 'Kupunguza mgawanyiko wa rekodi za wanafunzi, alama na ripoti.' },
        { icon: GraduationCap, title: 'Fursa za maendeleo ya walimu', desc: 'Kuwajengea walimu ujuzi wa kidijitali na uelewa wa AI wa vitendo.' },
        { icon: Workflow, title: 'Michakato ya taasisi iliyopangwa', desc: 'Kuleta uwazi na mtiririko bora wa kazi za kila siku.' },
        { icon: Sparkles, title: 'Matumizi ya vitendo ya AI na otomatiki', desc: 'Kutumia teknolojia mpya pale inapotoa msaada halisi.' },
        { icon: Rocket, title: 'Fursa zinazowezeshwa na teknolojia', desc: 'Kuwasaidia watu na taasisi kushiriki kikamilifu katika uchumi wa kidijitali.' },
      ]
    : [
        { icon: Building2, title: 'Better digital tools for schools', desc: 'Helping Kenyan schools move beyond scattered notebooks and spreadsheets.' },
        { icon: GraduationCap, title: 'Opportunities for teacher development', desc: 'Giving educators structured pathways into digital skills and AI literacy.' },
        { icon: Workflow, title: 'More organised institutional processes', desc: 'Bringing day-to-day records, reporting, and communication into clearer order.' },
        { icon: Sparkles, title: 'Practical AI and automation', desc: 'Exploring modern tools where they genuinely save effort and add clarity.' },
        { icon: Rocket, title: 'Technology-enabled opportunities', desc: 'Creating pathways for schools, educators, and collaborators to thrive digitally.' },
      ];

  const joinCards = isSw
    ? [
        {
          audience: 'Shule na Taasisi za Elimu',
          cta: 'Chunguza Mwalimu Hub',
          to: '/products/mwalimu-hub',
          desc: 'Tazama vipengele vya Mwalimu Hub na uombe mwaliko rasmi wa shule yako.',
          icon: Building2,
        },
        {
          audience: 'Walimu',
          cta: 'Jiunge na Teachers in Tech',
          to: '/teachers-in-tech',
          desc: 'Shiriki katika mafunzo ya vitendo ya ujuzi wa kidijitali, AI na ubunifu wa darasani.',
          icon: GraduationCap,
        },
        {
          audience: 'Biashara na Taasisi',
          cta: 'Jadili Suluhu ya Teknolojia',
          to: '/contact',
          desc: 'Wasiliana nasi kujadili mahitaji ya mifumo ya kidijitali au otomatiki.',
          icon: Layers,
        },
        {
          audience: 'Wataalamu wa Teknolojia',
          cta: 'Fanya Kazi Nasi',
          to: '/contact',
          desc: 'Tuma ujumbe ikiwa unataka kushirikiana katika uundaji, utekelezaji au ubunifu.',
          icon: Code2,
        },
        {
          audience: 'Washirika Watarajiwa',
          cta: 'Kuwa Mshirika',
          to: '/partners',
          desc: 'Gundua mfumo wetu wa ushirikiano na uanzishe mazungumzo ya ushirikiano.',
          icon: Handshake,
        },
      ]
    : [
        {
          audience: 'Schools & Educational Institutions',
          cta: 'Explore Mwalimu Hub',
          to: '/products/mwalimu-hub',
          desc: 'Review Mwalimu Hub capabilities and submit an invite request for your school.',
          icon: Building2,
        },
        {
          audience: 'Teachers',
          cta: 'Join Teachers in Tech',
          to: '/teachers-in-tech',
          desc: 'Take part in practical workshops covering digital skills, AI literacy, and innovation.',
          icon: GraduationCap,
        },
        {
          audience: 'Businesses & Institutions',
          cta: 'Discuss a Technology Solution',
          to: '/contact',
          desc: 'Start a conversation around practical digital systems and process improvement.',
          icon: Layers,
        },
        {
          audience: 'Technology Professionals',
          cta: 'Work With Us',
          to: '/contact',
          desc: 'Connect with us if you build, implement, or support practical technology work.',
          icon: Code2,
        },
        {
          audience: 'Potential Partners',
          cta: 'Become a Partner',
          to: '/partners',
          desc: 'View our verified partnership model and initiate a collaboration enquiry.',
          icon: Handshake,
        },
      ];

  const cmsCustomBody = cmsCompanyPage ? pickText(cmsCompanyPage.bodyEn, cmsCompanyPage.bodySw) : '';

  return (
    <div id="who-powers-us" className="scroll-mt-20 border-b border-slate-200 bg-white">
      {/* A. COMPANY HERO — Hart Technologies Kenya */}
      <div className="relative overflow-hidden bg-[#07152B] text-white">
        <div aria-hidden="true" className="absolute inset-0 pointer-events-none select-none">
          <img
            src={GENERATED_MEDIA.codingWorkshop}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#07152B]/96 via-[#07152B]/86 to-[#07152B]/65" />
        </div>
        <div className="relative z-10 max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 py-16 lg:py-22 space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-5">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-[0.16em] text-cyan-300">
                06 · {isSw ? 'Wanaotuendesha · Wasifu wa Kampuni' : 'Who Powers Us · Company Profile'}
              </p>
              <h2
                className="font-display font-bold tracking-tight text-white text-balance leading-[1.08]"
                style={{ fontSize: 'clamp(1.95rem, 3.8vw, 3.35rem)' }}
              >
                {isSw
                  ? 'Kujenga Teknolojia. Kuunda Uwezekano. Kutatua Changamoto Halisi.'
                  : 'Building Technology. Creating Possibilities. Solving Real Problems.'}
              </h2>
              <p className="text-base sm:text-lg text-slate-200 leading-relaxed max-w-2xl">
                {isSw
                  ? 'Hart Technologies Kenya inabuni suluhu za kidijitali za vitendo, inajenga bidhaa za teknolojia na kuchunguza ubunifu unaowasaidia watu, biashara na taasisi kutatua changamoto za ulimwengu halisi.'
                  : 'Hart Technologies Kenya develops practical digital solutions, builds technology products and explores innovation that helps people, businesses and institutions solve real-world challenges.'}
              </p>
              <div className="pt-2 flex flex-wrap items-center gap-3">
                <Link
                  to={localizedPath('/our-work')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#06B6D4] hover:bg-cyan-300 text-[#07152B] text-sm font-bold rounded-lg transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Chunguza Kazi Zetu' : 'Explore Our Work'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={localizedPath('/contact')}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-white/10 hover:bg-white/20 text-white border border-white/25 text-sm font-semibold rounded-lg transition-colors min-h-[46px]"
                >
                  <span>{isSw ? 'Fanya Kazi Nasi' : 'Work With Us'}</span>
                </Link>
              </div>
            </div>

            {/* Clear Ecosystem & Ownership Map */}
            <div className="lg:col-span-5 bg-white/[0.06] border border-white/15 rounded-2xl p-6 space-y-3.5">
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-300">
                {isSw ? 'Muundo wa Umiliki na Ushirikiano' : 'Clear Ownership & Relationships'}
              </p>
              <div className="divide-y divide-white/10">
                {entityMap.map((row) => (
                  <div key={row.name} className="py-2.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-4">
                    <div>
                      <p className="font-display text-sm font-bold text-white">{row.name}</p>
                      <p className="text-xs text-slate-300">{row.role}</p>
                    </div>
                    <p className="text-[11px] font-medium text-cyan-300 text-right shrink-0">
                      {row.note}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* B. WHO WE ARE & C. WHY WE EXIST */}
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 py-16 lg:py-22 space-y-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          <RevealBlock className="lg:col-span-6 space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Sisi Ni Nani' : 'Who We Are'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] text-balance leading-tight">
              {isSw
                ? 'Kampuni ya teknolojia ya Kenya inayojenga suluhu za vitendo'
                : 'A Kenyan technology venture built around practical usefulness'}
            </h3>
            <p className="text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Hart Technologies Kenya ni kampuni ya teknolojia inayolenga uundaji wa programu, bidhaa za kidijitali, teknolojia ya elimu na ubunifu unaoshughulikia changamoto halisi za kila siku.'
                : 'Hart Technologies Kenya is a technology-driven Kenyan venture focused on software development, digital products, education technology, and practical innovation.'}
            </p>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Tunaamini thamani ya teknolojia haipimwi kwa ugumu wa mfumo au ukubwa wa kelele za uuzaji, bali kwa jinsi inavyosaidia shule kupanga taarifa zake, walimu kufanya kazi kwa ujasiri, na taasisi kusonga mbele kwa mpangilio.'
                : 'Rather than chasing trends, our work centres on building dependable software that reflects Kenyan institutional realities—most visibly through Mwalimu Hub, our flagship school management product, and our role powering Teachers in Tech alongside Sentima Limited.'}
            </p>
            {cmsCustomBody && (
              <div className="pt-3 border-t border-slate-200 text-sm text-[#334155] whitespace-pre-line leading-relaxed">
                {cmsCustomBody}
              </div>
            )}
          </RevealBlock>

          <RevealBlock delay={0.06} className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Kwa Nini Tupo' : 'Why We Exist'}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
                {isSw ? 'Kila changamoto halisi ni fursa ya teknolojia' : 'Turning everyday friction into opportunity'}
              </h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {challenges.map((ch) => (
                <div
                  key={ch.num}
                  className="bg-[#F8FAFC] border border-slate-200 rounded-xl p-4 space-y-1.5"
                >
                  <p className="font-mono text-[11px] font-bold text-[#2563EB] tabular-nums">
                    {ch.num}
                  </p>
                  <h4 className="font-display text-sm font-bold text-[#102B55]">{ch.title}</h4>
                  <p className="text-xs text-[#475569] leading-relaxed">{ch.desc}</p>
                </div>
              ))}
            </div>
          </RevealBlock>
        </div>

        {/* D. VISION & MISSION */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-[#102B55] text-white rounded-2xl p-7 sm:p-9 space-y-3">
            <div className="flex items-center gap-2 text-cyan-300">
              <Target className="w-5 h-5" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">
                {isSw ? 'Maono Yetu' : 'Our Vision'}
              </p>
            </div>
            <p className="font-display text-lg sm:text-xl font-bold leading-snug text-white">
              {isSw
                ? '“Kujenga kampuni ya teknolojia inayotambulika kwa kuunda suluhu za kidijitali za vitendo, bidhaa za kibunifu na fursa zinazochangia jamii iliyounganishwa zaidi, yenye uwezo na iliyowezeshwa kidijitali.”'
                : '“To build a recognised technology company creating practical digital solutions, innovative products and opportunities that contribute to a more connected, capable and digitally empowered society.”'}
            </p>
          </div>

          <div className="bg-[#EFF6FF] border border-blue-200/80 text-[#102B55] rounded-2xl p-7 sm:p-9 space-y-3">
            <div className="flex items-center gap-2 text-[#2563EB]">
              <Lightbulb className="w-5 h-5" aria-hidden="true" />
              <p className="text-xs font-semibold uppercase tracking-[0.16em]">
                {isSw ? 'Dhamira Yetu' : 'Our Mission'}
              </p>
            </div>
            <p className="font-display text-lg sm:text-xl font-bold leading-snug text-[#102B55]">
              {isSw
                ? '“Kutambua changamoto halisi na kuunda suluhu za teknolojia za vitendo zinazoboresha jinsi watu wanavyojifunza, kufanya kazi, kusimamia taarifa na kuunda fursa.”'
                : '“To identify real-world challenges and develop practical technology solutions that improve how people learn, work, manage information and create opportunities.”'}
            </p>
          </div>
        </div>

        {/* E. WHAT WE DO — 5 Capability Areas */}
        <div className="space-y-7">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Tunachofanya' : 'What We Do'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw
                ? 'Maeneo matano ya uwezo na maendeleo'
                : 'Five capability areas—with clear honesty on maturity'}
            </h3>
            <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
              {isSw
                ? 'Tunatofautisha kwa uwazi kati ya bidhaa na mipango iliyopo sasa na maeneo mapana tunayoendelea kuchunguza na kuendeleza.'
                : 'We distinguish clearly between our established flagship product and programme focus, and broader areas of ongoing exploration and development.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {capabilities.map((cap) => {
              const Icon = cap.icon;
              return (
                <div
                  key={cap.title}
                  className="group bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-200/70">
                      <SafeImage
                        src={cap.image}
                        alt={cap.title}
                        className={`w-full h-full object-cover ${cap.objectPos} transition-transform duration-300 group-hover:scale-[1.03]`}
                      />
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="flex items-start gap-2">
                        <Icon className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                        <h4 className="font-display text-sm sm:text-base font-bold text-[#102B55] leading-snug">
                          {cap.title}
                        </h4>
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed line-clamp-2">
                        {cap.desc}
                      </p>
                    </div>
                  </div>
                  <p
                    className={`px-4 py-2.5 text-[11px] font-semibold uppercase tracking-wide border-t border-slate-200 ${
                      cap.established ? 'text-[#2563EB]' : 'text-[#64748B]'
                    }`}
                  >
                    {cap.status}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* F. OUR PRODUCTS & INITIATIVES */}
      <div id="ht-products" className="scroll-mt-20 bg-[#F4F7FB] border-y border-slate-200 py-16 lg:py-22">
        <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 space-y-10">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Bidhaa na Mipango Yetu' : 'Our Products & Initiatives'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl lg:text-4xl font-bold text-[#102B55]">
              {isSw
                ? 'Bidhaa moja kuu na mipango miwili ya uwezeshaji'
                : 'Connecting software products with educator empowerment'}
            </h3>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {products.map((prod) => (
              <article
                key={prod.name}
                className={`bg-white border ${prod.accent} rounded-2xl overflow-hidden flex flex-col justify-between shadow-xs`}
              >
                <div>
                  <div className="aspect-[16/10] bg-slate-100 overflow-hidden border-b border-slate-100">
                    <SafeImage
                      src={prod.image}
                      alt={prod.imageAlt}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-6 space-y-2.5">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                      {prod.tag}
                    </p>
                    <h4 className="font-display text-xl font-bold text-[#102B55]">{prod.name}</h4>
                    <p className="text-sm text-[#475569] leading-relaxed">{prod.desc}</p>
                  </div>
                </div>
                <div className="px-6 pb-6 pt-1">
                  <Link
                    to={localizedPath(prod.to)}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>{prod.cta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <MwalimuHubToolCard settings={settings} />
        </div>
      </div>

      {/* G. HOW WE THINK + H. PARTNERSHIPS + I. OUR JOURNEY */}
      <div className="max-w-[1520px] w-full mx-auto px-4 sm:px-8 lg:px-10 xl:px-14 py-16 lg:py-22 space-y-16">
        {/* G: Five Principles */}
        <div className="space-y-7">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Jinsi Tunavyofikiri Kuhusu Teknolojia' : 'How We Think About Technology'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Kanuni tano za uhandisi na ubunifu' : 'Five principles behind every decision'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {principles.map((p) => (
              <div key={p.num} className="border-t-2 border-[#102B55] pt-4 space-y-2">
                <p className="font-mono text-xs font-bold text-[#2563EB] tabular-nums">{p.num}</p>
                <h4 className="font-display text-base font-bold text-[#102B55]">{p.title}</h4>
                <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">{p.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* H: Partnerships & Sentima Limited */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 bg-[#F8FAFC] border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#2563EB]">
                <Handshake className="w-5 h-5" aria-hidden="true" />
                <p className="text-xs font-semibold uppercase tracking-[0.14em]">
                  {isSw ? 'Ushirikiano' : 'Partnerships'}
                </p>
              </div>
              <h3 className="font-display text-2xl font-bold text-[#102B55]">
                {isSw
                  ? 'Ushirikiano wa wazi na Sentima Limited'
                  : 'Collaboration built on clear roles'}
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Mabadiliko makubwa katika elimu na teknolojia hutokea kupitia ushirikiano wa kweli. Katika mpango wa Teachers in Tech, Hart Technologies inashirikiana na Sentima Limited kusaidia uwezeshaji wa walimu na utambulisho wa umma wa programu hii.'
                  : 'Lasting impact in education and technology comes from thoughtful collaboration. Within Teachers in Tech, Hart Technologies collaborates with Sentima Limited to support educator empowerment and public-facing programme outreach.'}
              </p>
              <p className="text-sm font-medium text-[#102B55] flex items-start gap-2 pt-1">
                <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  {isSw
                    ? 'Uwazi muhimu: Sentima Limited ni mshirika wa mpango wa Teachers in Tech. Mwalimu Hub ni bidhaa inayomilikiwa na kuendelezwa na Hart Technologies Kenya.'
                    : 'Clear ownership: Sentima Limited is a programme partner in Teachers in Tech. Mwalimu Hub is a product owned and developed solely by Hart Technologies Kenya.'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-3">
              <Link
                to={localizedPath('/contact')}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#102B55] hover:bg-[#173A72] text-white text-sm font-semibold rounded-lg transition-colors"
              >
                <span>{isSw ? 'Jadili Ushirikiano' : 'Discuss a Partnership'}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to={localizedPath('/partners')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline"
              >
                <span>
                  {partners.length > 0
                    ? isSw
                      ? `Washirika Waliothibitishwa (${partners.length})`
                      : `Verified Partners (${partners.length})`
                    : isSw
                      ? 'Tazama Ukurasa wa Washirika'
                      : 'View Partners Page'}
                </span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* I: Our Journey — No invented dates, stats, or awards */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-7 sm:p-9 space-y-5">
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Safari Yetu' : 'Our Journey'}
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-[#102B55]">
                {isSw
                  ? 'Kutoka kutatua tatizo hadi mfumo wa elimu'
                  : 'One connected story'}
              </h3>
            </div>
            <ol className="space-y-4">
              {journeyPhases.map((phase) => (
                <li key={phase.label} className="border-l-2 border-[#06B6D4] pl-4 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#2563EB]">
                    {phase.label}
                  </p>
                  <p className="font-display text-sm sm:text-base font-bold text-[#102B55]">
                    {phase.title}
                  </p>
                  <p className="text-xs sm:text-[13px] text-[#475569] leading-relaxed">
                    {phase.desc}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* J. LEADERSHIP & FOUNDERS (Live CMS team_members, defaulting strictly to confirmed founders) */}
        <div className="space-y-8 border-t border-slate-200 pt-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
                {isSw ? 'Uongozi na Waanzilishi' : 'Leadership & Founders'}
              </p>
              <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
                {isSw
                  ? 'Timu ya waanzilishi ya Hart Technologies Kenya'
                  : 'The founding team behind Hart Technologies Kenya'}
              </h3>
              <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
                {isSw
                  ? 'Kwa mtazamo unaokamilishana katika maendeleo ya teknolojia, utekelezaji, uendeshaji na uratibu wa miradi.'
                  : 'Bringing complementary focus across technology development, implementation, operations, and delivery coordination.'}
              </p>
            </div>
            <Link
              to={localizedPath('/leadership')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline shrink-0"
            >
              <span>{isSw ? 'Tazama Ukurasa wa Uongozi' : 'View Full Leadership Page'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div
            className={`grid grid-cols-1 gap-6 ${
              team.length <= 2 ? 'md:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'
            }`}
          >
            {team.map((member) => (
              <article
                key={member.id}
                className="bg-[#F8FAFC] border border-slate-200 rounded-2xl overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-44 shrink-0 aspect-[4/3] sm:aspect-auto bg-gradient-to-br from-[#102B55] to-[#173A72] flex items-center justify-center">
                  {member.photoUrl ? (
                    <SafeImage
                      src={member.photoUrl}
                      alt={member.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="w-16 h-16 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-display text-xl font-bold text-white tracking-wide"
                    >
                      {getInitials(member.name)}
                    </span>
                  )}
                </div>
                <div className="p-6 space-y-2 flex-1 flex flex-col justify-center">
                  <p className="text-xs font-semibold text-[#2563EB]">
                    {pickText(member.roleEn, member.roleSw)}
                  </p>
                  <h4 className="font-display text-lg font-bold text-[#102B55]">{member.name}</h4>
                  {(member.bioEn || member.bioSw) && (
                    <p className="text-sm text-[#475569] leading-relaxed">
                      {pickText(member.bioEn || '', member.bioSw || '')}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>

        {/* K. WHY WE MATTER */}
        <div className="bg-[#EFF6FF] border border-blue-200/80 rounded-3xl p-7 sm:p-10 space-y-6">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Kwa Nini Kazi Yetu Ina Umuhimu' : 'Why We Matter'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Thamani ya vitendo, bila ahadi za kupita kiasi' : 'Practical value across five everyday outcomes'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {whyWeMatter.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="bg-white border border-blue-200/70 rounded-xl p-4 space-y-2">
                  <Icon className="w-4 h-4 text-[#2563EB]" aria-hidden="true" />
                  <h4 className="font-display text-sm font-bold text-[#102B55] leading-snug">
                    {item.title}
                  </h4>
                  <p className="text-xs text-[#475569] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* L. JOIN OUR JOURNEY (5 Working CTA Cards) */}
        <div className="space-y-6">
          <div className="max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#2563EB]">
              {isSw ? 'Jiunge na Safari ya Hart Technologies' : 'Join Hart Technologies’ Journey'}
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
              {isSw ? 'Chagua njia ya kushirikiana nasi' : 'Find the path that fits you'}
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {joinCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.audience}
                  className="bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#2563EB]/60 rounded-2xl p-5 flex flex-col justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2.5">
                    <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 text-[#2563EB] flex items-center justify-center">
                      <Icon className="w-4 h-4" aria-hidden="true" />
                    </div>
                    <h4 className="font-display text-sm font-bold text-[#102B55] leading-snug">
                      {card.audience}
                    </h4>
                    <p className="text-xs text-[#475569] leading-relaxed">{card.desc}</p>
                  </div>
                  <Link
                    to={localizedPath(card.to)}
                    className="inline-flex items-center gap-1 text-xs sm:text-[13px] font-semibold text-[#2563EB] hover:underline"
                  >
                    <span>{card.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      </div>

    </div>
  );
}
