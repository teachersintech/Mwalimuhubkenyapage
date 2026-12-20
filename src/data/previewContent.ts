import { getMwalimuHubToolUrl } from '../lib/supabase/config.ts';
import type {
  ArticleRecord,
  CourseRecord,
  EventRecord,
  OpportunityRecord,
  PartnerRecord,
  ProgrammeRecord,
  ResourceRecord,
  SiteSettingsPublic,
  TeamMemberRecord,
  TestimonialRecord,
} from '../types/database.ts';

export const GENERATED_MEDIA = {
  heroEducators: `${import.meta.env.BASE_URL}src/assets/images/hero_kenya_educators_1797014071461.jpg`,
  teacherDev: `${import.meta.env.BASE_URL}src/assets/images/programme_teacher_dev_1797014071251.jpg`,
  digitalEd: `${import.meta.env.BASE_URL}src/assets/images/programme_digital_ed_1797014071866.jpg`,
  academicPlatform: `${import.meta.env.BASE_URL}src/assets/images/platform_academic_preview_1797014071016.jpg`,
  summitNairobi: `${import.meta.env.BASE_URL}src/assets/images/event_summit_nairobi_1797014072064.jpg`,
  sharpMindsOnline: `${import.meta.env.BASE_URL}src/assets/images/sharp_minds_online_learning_1797707131904.jpg`,
  documentStudio: `${import.meta.env.BASE_URL}src/assets/images/document_studio_workspace_1797707133055.jpg`,
  teachersRobotics: `${import.meta.env.BASE_URL}src/assets/images/teachers_with_ideas_robotics_1797707132977.jpg`,
  schoolAdminDesk: `${import.meta.env.BASE_URL}src/assets/images/kenya_school_admin_desk_1797707132800.jpg`,
  codingWorkshop: `${import.meta.env.BASE_URL}src/assets/images/kenya_coding_workshop_1797707133194.jpg`,
  youthPresentation: `${import.meta.env.BASE_URL}src/assets/images/kenya_youth_presentation_1797707133752.jpg`,
  aiClassroomIntro: `${import.meta.env.BASE_URL}src/assets/images/kenya_ai_classroom_intro_1797707254231.jpg`,
  grade9EnglishStudy: `${import.meta.env.BASE_URL}src/assets/images/kenya_grade9_english_study_1797707253843.jpg`,
  reportCardsAssessment: `${import.meta.env.BASE_URL}src/assets/images/kenya_report_cards_assessment_1797707254979.jpg`,
  schoolScienceLab: `${import.meta.env.BASE_URL}src/assets/images/kenya_school_science_lab_1797707256606.jpg`,
  schoolTimetable: `${import.meta.env.BASE_URL}src/assets/images/kenya_school_timetable_planning_1797707255042.jpg`,
  parentTeacherMeeting: `${import.meta.env.BASE_URL}src/assets/images/kenya_parent_teacher_meeting_1797707256157.jpg`,
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettingsPublic = {
  status: 'published',
  organisationName: 'Mwalimu Hub Kenya',
  taglineEn: 'Reimagining the Future of Education.',
  taglineSw: 'Kubuni Upya Mustakabali wa Elimu.',
  supportMessageEn:
    'Connecting educators, empowering institutions and creating opportunities through technology and innovation.',
  supportMessageSw:
    'Kuunganisha waelimishaji, kuwezesha taasisi na kuunda fursa kupitia teknolojia na ubunifu.',
  missionEn:
    'To connect Kenyan educators, strengthen learning institutions, and expand equitable opportunities through practical technology, continuous professional development, and collaborative programmes.',
  missionSw:
    'Kuunganisha waelimishaji wa Kenya, kuimarisha taasisi za kujifunzia, na kupanua fursa za elimu zenye usawa kupitia teknolojia ya vitendo, maendeleo endelevu ya kitaaluma, na mipango ya ushirikiano.',
  visionEn:
    'A thriving Kenyan education ecosystem where every educator and school leader is equipped to lead modern, learner-centred innovation with confidence.',
  visionSw:
    'Mfumo thabiti wa elimu nchini Kenya ambapo kila mwalimu na kiongozi wa shule anawezeshwa kuongoza ubunifu wa kisasa wa kujifunza kwa ujasiri.',
  logoUrl: '/assets/mwalimu-hub-logo-horizontal.png',
  externalPlatformUrl: getMwalimuHubToolUrl(),
  externalPlatformOpenNewTab: true,
  contactEmail: 'info@mwalimuhubafrica.org',
  supportEmail: 'supportcentre@mwalimuhubafrica.org',
  contactPhone: '+254 711 482 900',
  locationEn: 'Upper Hill Education Precinct, Nairobi, Kenya',
  locationSw: 'Mtaa wa Elimu wa Upper Hill, Nairobi, Kenya',
};

/**
 * Intentionally empty so Sharp Minds Skills & Learning never advertises
 * fabricated courses as open. Publish real verified courses in the Admin CMS.
 */
export const PREVIEW_COURSES: CourseRecord[] = [];

export const PREVIEW_PROGRAMMES: ProgrammeRecord[] = [
  {
    id: 'prog-teacher-development',
    slug: 'teacher-professional-development',
    category: 'teacher-development',
    titleEn: 'CBC Practitioner & Teacher Mastery Track',
    titleSw: 'Mpango wa Umahiri wa Walimu na Mitaala ya CBC',
    summaryEn:
      'Practice-oriented workshops, county peer coaching cohorts, and competency-based assessment clinics built for Kenyan primary and junior school teachers.',
    summarySw:
      'Warsha za vitendo, makundi ya ushauri wa rika katika kaunti, na mafunzo ya tathmini ya umahiri kwa walimu wa shule za msingi na sekondari msingi.',
    imageUrl: GENERATED_MEDIA.teacherDev,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'prog-digital-education',
    slug: 'digital-education-and-stem',
    category: 'digital-education',
    titleEn: 'Digital Pedagogy & Classroom STEM Integration',
    titleSw: 'Ufundishaji wa Kidijitali na Ujumuishaji wa STEM',
    summaryEn:
      'Equipping Kenyan schools with low-bandwidth digital pedagogy frameworks, offline-resilient classroom kits, and practical science facilitation guides.',
    summarySw:
      'Kuziwezesha shule za Kenya kwa mbinu za ufundishaji wa kidijitali zinazookoa bando, zana zinazofanya kazi nje ya mtandao, na miongozo ya vitendo ya sayansi.',
    imageUrl: GENERATED_MEDIA.digitalEd,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'prog-innovation-labs',
    slug: 'institutional-innovation-initiatives',
    category: 'innovation',
    titleEn: 'School Leadership & Academic Readiness Labs',
    titleSw: 'Maabara ya Uongozi wa Shule na Utayari wa Taaluma',
    summaryEn:
      'Cross-school leadership working groups strengthening timetabling, learner progress tracking, and parent-teacher communication across counties.',
    summarySw:
      'Vikundi vya viongozi wa shule vinavyoimarisha ratiba za masomo, ufuatiliaji wa maendeleo ya wanafunzi, na mawasiliano kati ya shule na wazazi.',
    imageUrl: GENERATED_MEDIA.heroEducators,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'prog-county-convenings',
    slug: 'regional-educator-exchange',
    category: 'collaboration',
    titleEn: 'County Educator Exchange & Mentorship Circles',
    titleSw: 'Mabadilishano ya Walimu na Ushauri wa Kikanda',
    summaryEn:
      'Regional forums pairing experienced headteachers and STEM leads with newly posted educators for collaborative lesson study.',
    summarySw:
      'Majukwaa ya kikanda yanayowaunganisha walimu wakuu wenye uzoefu na walimu wapya kwa ajili ya kujifunza pamoja na kuboresha ufundishaji.',
    imageUrl: GENERATED_MEDIA.summitNairobi,
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_EVENTS: EventRecord[] = [
  {
    id: 'evt-kenya-edtech-symposium',
    slug: 'kenya-educators-innovation-symposium',
    titleEn: 'Kenya Educators & Innovation Symposium 2027',
    titleSw: 'Kongamano la Waelimishaji na Ubunifu Kenya 2027',
    descriptionEn:
      'Our flagship annual gathering uniting classroom educators, principals, EdTech practitioners, and county education leaders for hands-on sessions on competency-based assessment, low-bandwidth digital tools, and school operations.',
    descriptionSw:
      'Mkutano wetu mkuu wa kila mwaka unaowaleta pamoja walimu, wakuu wa shule, wabunifu wa teknolojia ya elimu, na viongozi wa kaunti kwa vipindi vya vitendo juu ya tathmini ya CBC, zana nyepesi za kidijitali, na usimamizi wa shule.',
    organiserName: 'Mwalimu Hub Kenya',
    partnerName: 'Kenya STEM & Teachers Network',
    category: 'Symposium',
    format: 'hybrid',
    startAt: '2027-02-18T09:00:00+03:00',
    endAt: '2027-02-18T16:30:00+03:00',
    registrationDeadline: '2027-02-14T23:59:00+03:00',
    venueEn: 'Sarit Expo Centre, Nairobi & Live Hybrid Stream',
    venueSw: 'Kituo cha Maonesho cha Sarit, Nairobi na Mtandaoni',
    imageUrl: GENERATED_MEDIA.summitNairobi,
    capacity: 250,
    registeredCount: 84,
    featured: true,
    status: 'published',
    isPlaceholder: false,
    agendaEn: [
      '08:30 — Delegate Check-In & Morning Networking Coffee',
      '09:30 — Opening Keynote: Practical Technology in Kenyan Classrooms',
      '11:15 — Breakout Tracks: CBC Rubrics, STEM Labs & Low-Data Digital Tools',
      '14:00 — School Leadership Roundtable & Academic Platform Showcase',
    ],
    agendaSw: [
      '08:30 — Usajili wa Washiriki na Maandalizi ya Asubuhi',
      '09:30 — Hotuba ya Ufunguzi: Teknolojia ya Vitendo Darasani Kenya',
      '11:15 — Vikundi vya Majadiliano: Tathmini ya CBC, Maabara ya STEM na Zana Nyepesi',
      '14:00 — Meza ya Viongozi wa Shule na Maonesho ya Mfumo wa Taaluma',
    ],
    ticketSummaryEn: 'Member Pass · Early Bird · Standard · Institutional Group',
    ticketSummarySw: 'Tiketi ya Mwanachama · Mapema · Kawaida · Kikundi cha Shule',
  },
  {
    id: 'evt-digital-pedagogy-clinic',
    slug: 'digital-pedagogy-workshop-series',
    titleEn: 'Digital Pedagogy & CBC Assessment Clinic',
    titleSw: 'Warsha ya Ufundishaji wa Kidijitali na Tathmini ya CBC',
    descriptionEn:
      'A focused half-day virtual clinic guiding secondary and junior secondary teachers through formative digital rubrics, project portfolios, and offline-friendly classroom exercises.',
    descriptionSw:
      'Warsha maalum ya nusu siku mtandaoni inayowaongoza walimu wa sekondari katika uandaaji wa rubriki za kidijitali, mikoba ya miradi ya wanafunzi, na mazoezi ya darasani yasiyohitaji intaneti nzito.',
    organiserName: 'Mwalimu Hub Kenya',
    partnerName: 'Rift Valley Teachers Innovation Circle',
    category: 'Workshop',
    format: 'virtual',
    startAt: '2027-03-06T10:00:00+03:00',
    endAt: '2027-03-06T13:00:00+03:00',
    registrationDeadline: '2027-03-04T18:00:00+03:00',
    venueEn: 'Live Online Classroom (Access link issued in Member Dashboard)',
    venueSw: 'Darasa la Mtandaoni (Kiungo hutolewa kwenye Dashibodi ya Mwanachama)',
    imageUrl: GENERATED_MEDIA.teacherDev,
    capacity: 150,
    registeredCount: 52,
    featured: false,
    status: 'published',
    isPlaceholder: false,
    agendaEn: [
      '10:00 — Designing Structured Competency Rubrics',
      '11:00 — Low-Bandwidth Interactive Lesson Planning',
      '12:15 — Live Q&A and Shared Resource Templates',
    ],
    agendaSw: [
      '10:00 — Kuandaa Rubriki Bora za Umahiri',
      '11:00 — Upangaji wa Masomo kwa Kutumia Bando Kidogo',
      '12:15 — Maswali, Majibu na Kubadilishana Vifaa vya Kufundishia',
    ],
    ticketSummaryEn: 'Free Member Pass available for verified educators',
    ticketSummarySw: 'Tiketi ya Bure kwa walimu waliojiunga na mtandao',
  },
  {
    id: 'evt-coastal-stem-forum',
    slug: 'coastal-counties-stem-readiness-forum',
    titleEn: 'Coastal Counties STEM & School Leaders Forum',
    titleSw: 'Jukwaa la STEM na Viongozi wa Shule Pwani',
    descriptionEn:
      'In-person regional workshop in Mombasa convening science department heads and principals from Kilifi, Kwale, and Mombasa counties on practical STEM lab management and academic reporting.',
    descriptionSw:
      'Warsha ya kikanda jijini Mombasa inayowakutanisha wakuu wa idara za sayansi na walimu wakuu kutoka Kilifi, Kwale, na Mombasa kujadili usimamizi wa maabara za STEM na ripoti za kitaaluma.',
    organiserName: 'Mwalimu Hub Kenya',
    partnerName: 'Pwani Digital Literacy Initiative',
    category: 'Regional Forum',
    format: 'physical',
    startAt: '2027-04-09T09:00:00+03:00',
    endAt: '2027-04-09T15:30:00+03:00',
    registrationDeadline: '2027-04-05T17:00:00+03:00',
    venueEn: 'Nyali Education Conference Hall, Mombasa',
    venueSw: 'Ukumbi wa Mikutano ya Elimu Nyali, Mombasa',
    imageUrl: GENERATED_MEDIA.digitalEd,
    capacity: 100,
    registeredCount: 31,
    featured: true,
    status: 'published',
    isPlaceholder: false,
    agendaEn: [
      '09:00 — Arrival, Check-In & Regional Peer Introductions',
      '10:00 — Practical Science Kits & Resource Sharing',
      '13:30 — Institutional Academic Timetabling & Attendance Clinic',
    ],
    agendaSw: [
      '09:00 — Kuwasili, Usajili na Utambulisho wa Kikanda',
      '10:00 — Vifaa vya Vitendo vya Sayansi na Kushirikiana Rasilimali',
      '13:30 — Mafunzo ya Ratiba za Shule na Ufuatiliaji wa Mahudhurio',
    ],
    ticketSummaryEn: 'Member Registration · Institutional Delegation Passes',
    ticketSummarySw: 'Usajili wa Mwanachama · Tiketi za Taasisi',
  },
  {
    id: 'evt-lake-basin-roundtable',
    slug: 'lake-basin-educators-roundtable',
    titleEn: 'Lake Basin Principals & Digital Readiness Roundtable',
    titleSw: 'Meza ya Majadiliano ya Wakuu wa Shule Kanda ya Ziwa',
    descriptionEn:
      'Regional consultation held in Kisumu bringing together school heads and ICT champions to review term reporting workflows and collaborative teacher mentorship structures.',
    descriptionSw:
      'Kikao cha mashauriano kilichofanyika Kisumu kikiwakutanisha wakuu wa shule na mabingwa wa TEHAMA kupitia mifumo ya ripoti za muhula na ushauri wa walimu.',
    organiserName: 'Mwalimu Hub Kenya',
    partnerName: 'Lake Basin School Leaders Forum',
    category: 'Roundtable',
    format: 'physical',
    startAt: '2025-11-12T09:30:00+03:00',
    endAt: '2025-11-12T15:00:00+03:00',
    venueEn: 'Kisumu Education Centre, Kisumu',
    venueSw: 'Kituo cha Elimu cha Kisumu, Kisumu',
    imageUrl: GENERATED_MEDIA.heroEducators,
    capacity: 80,
    registeredCount: 74,
    featured: false,
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_ARTICLES: ArticleRecord[] = [
  {
    id: 'art-ecosystem-bilingual-practice',
    slug: 'bilingual-digital-ecosystem-kenyan-educators',
    category: 'announcement',
    titleEn: 'Expanding Bilingual Educator Support Across All 47 Kenyan Counties',
    titleSw: 'Kupanua Msaada wa Lugha Mbili kwa Waelimishaji Katika Kaunti Zote 47',
    excerptEn:
      'How bilingual English and Kiswahili toolkits, regional workshops, and low-data web access help teachers adopt practical technology faster.',
    excerptSw:
      'Jinsi nyenzo za Kiingereza na Kiswahili, warsha za kikanda, na matumizi madogo ya intaneti yanavyowasaidia walimu kutumia teknolojia kwa ufanisi.',
    bodyEn:
      'Across Kenya, teachers and school administrators work in fast-moving classrooms where reliable, lightweight tools make an immediate difference. Rather than forcing educators onto heavy platforms that consume mobile bundles, Mwalimu Hub Kenya delivers resources, event passes, and programme guides in clear English and Kiswahili.\n\nThrough our county mentorship circles and practitioner clinics, educators exchange practical CBC rubrics, peer observation templates, and digital classroom workflows tailored to real Kenyan school schedules.',
    bodySw:
      'Kote nchini Kenya, walimu na wasimamizi wa shule wanafanya kazi katika mazingira yenye kasi ambapo zana nyepesi na za kutegemewa huleta mabadiliko ya moja kwa moja. Badala ya mifumo mizito inayomaliza bando za simu, Mwalimu Hub Kenya hutoa rasilimali, tiketi za matukio, na miongozo kwa Kiingereza na Kiswahili.\n\nKupitia makundi yetu ya ushauri wa kaunti, walimu hubadilishana mbinu bora za tathmini ya CBC na mipango ya masomo inayolingana na hali halisi ya shule za Kenya.',
    imageUrl: GENERATED_MEDIA.heroEducators,
    publishedAt: '2026-12-01',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'art-academic-platform-overview',
    slug: 'connecting-schools-with-academic-tools',
    category: 'insight',
    titleEn: 'Why Focused Academic Workflows Reduce Administrative Burden on Teachers',
    titleSw: 'Kwa Nini Mifumo Maalum ya Taaluma Hupunguza Mzigo wa Kazi kwa Walimu',
    excerptEn:
      'Separating public community convening from dedicated school timetabling, attendance, and reporting keeps academic administration fast and dependable.',
    excerptSw:
      'Kutenganisha jukwaa la jamii na mfumo mahususi wa ratiba, mahudhurio, na ripoti za shule huongeza kasi na ufanisi kwa walimu.',
    bodyEn:
      'Every hour spent manually reconciling attendance sheets or re-typing term marks is an hour taken away from lesson preparation and learner support.\n\nOur dedicated Academic Management Platform links cleanly from this ecosystem hub while remaining fast, structured, and purpose-built for daily school operations—handling timetables, learner attendance registers, formative assessments, and term summaries in one unified institutional workflow.',
    bodySw:
      'Kila saa inayotumika kuandika upya daftari za mahudhurio au kukokotoa alama za muhula kwa mkono hupunguza muda wa maandalizi ya masomo na ushauri wa wanafunzi.\n\nMfumo wetu wa Usimamizi wa Taaluma unafanya kazi kwa karibu na jukwaa hili huku ukibaki mwepesi na mahususi kwa shughuli za kila siku za shule kama ratiba, mahudhurio, tathmini, na ripoti za muhula.',
    imageUrl: GENERATED_MEDIA.academicPlatform,
    publishedAt: '2026-11-20',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'art-low-data-stem-kits',
    slug: 'practical-stem-facilitation-low-connectivity',
    category: 'notice',
    titleEn: 'Practical STEM Facilitation Strategies for Low-Connectivity Campuses',
    titleSw: 'Mbinu Bora za Kufundisha STEM Katika Shule Zenye Mtandao Mdogo',
    excerptEn:
      'Actionable approaches for science and mathematics teachers combining locally sourced lab materials with lightweight digital guides.',
    excerptSw:
      'Mbinu za vitendo kwa walimu wa sayansi na hisabati zinazochanganya vifaa vya maabara vinavyopatikana kwa urahisi na miongozo myepesi ya kidijitali.',
    bodyEn:
      'Strong STEM instruction does not depend on uninterrupted gigabit internet. Our educator working groups compile compact PDF lab guides, printable observation sheets, and reusable mathematics problem sets that teachers download once and share across entire departments.',
    bodySw:
      'Ufundishaji imara wa masomo ya STEM hautegemei intaneti yenye kasi kubwa wakati wote. Vikundi vyetu vya walimu huandaa miongozo mifupi ya PDF na karatasi za mazoezi ambazo walimu wanaweza kupakua mara moja na kushirikiana katika idara nzima.',
    imageUrl: GENERATED_MEDIA.digitalEd,
    publishedAt: '2026-11-08',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'art-community-mentorship',
    slug: 'county-teacher-mentorship-reflections',
    category: 'insight',
    titleEn: 'Lessons from County Peer Coaching Circles Across Kenya',
    titleSw: 'Masomo Kutoka Vikundi vya Ushauri wa Rika Katika Kaunti za Kenya',
    excerptEn:
      'How structured peer classroom observation builds educator confidence and sustains professional growth year-round.',
    excerptSw:
      'Jinsi walimu kutembeleana madarasani kwa utaratibu kunavyoongeza ujasiri na kukuza taaluma mwaka mzima.',
    bodyEn:
      'One-off seminars rarely transform classroom habits on their own. When teachers belong to local county cohorts that meet monthly to co-plan lessons and share student work, new pedagogical practices stick and school-wide outcomes improve steadily.',
    bodySw:
      'Semina za siku moja pekee mara chache hubadilisha mbinu za ufundishaji. Walimu wanaposhiriki katika vikundi vya kaunti vinavyokutana kila mwezi kupanga masomo pamoja, mbinu mpya hudumu na matokeo ya wanafunzi huimarika.',
    imageUrl: GENERATED_MEDIA.teacherDev,
    publishedAt: '2026-10-25',
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_OPPORTUNITIES: OpportunityRecord[] = [
  {
    id: 'opp-curriculum-fellows',
    slug: 'educator-innovation-fellowship',
    type: 'call',
    titleEn: '2027 Educator Innovation Fellowship — Call for Cohort Applications',
    titleSw: 'Ushirika wa Ubunifu wa Walimu 2027 — Wito wa Maombi',
    summaryEn:
      'A 6-month practitioner fellowship supporting classroom teachers in Kenya to design, pilot, and publish open CBC and STEM teaching toolkits.',
    summarySw:
      'Mpango wa miezi 6 unaowawezesha walimu nchini Kenya kubuni, kujaribu, na kuchapisha zana huria za kufundishia CBC na STEM.',
    deadline: '2027-03-31',
    externalUrl: '',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'opp-institutional-partner',
    slug: 'institutional-collaboration-window',
    type: 'partnership',
    titleEn: 'School & Teacher College Digital Readiness Partnership',
    titleSw: 'Ushirikiano wa Utayari wa Kidijitali kwa Shule na Vyuo vya Ualimu',
    summaryEn:
      'Open collaboration window for Kenyan schools, TTCs, and education non-profits seeking joint faculty workshops and academic platform onboarding.',
    summarySw:
      'Fursa ya ushirikiano kwa shule za Kenya, vyuo vya ualimu, na mashirika ya elimu yanayotaka mafunzo ya pamoja na mfumo wa taaluma.',
    deadline: '2027-04-30',
    externalUrl: '',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'opp-regional-facilitator-call',
    slug: 'county-stem-facilitators-call',
    type: 'call',
    titleEn: 'County STEM & Digital Pedagogy Facilitators Roster',
    titleSw: 'Orodha ya Wawezeshaji wa STEM na Ufundishaji wa Kidijitali',
    summaryEn:
      'Inviting experienced Kenyan science, mathematics, and ICT teachers to facilitate weekend clinics in Nyanza, Rift Valley, Coast, and Central regions.',
    summarySw:
      'Tunawaalika walimu wenye uzoefu wa sayansi, hisabati, na TEHAMA kuwezesha warsha za mwisho wa wiki katika kanda mbalimbali za Kenya.',
    deadline: '2027-05-15',
    externalUrl: '',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'opp-classroom-microgrant',
    slug: 'classroom-practice-resource-grant',
    type: 'scholarship',
    titleEn: 'Classroom Practice & Open Curriculum Stipend Support',
    titleSw: 'Ufadhili Mdogo wa Vifaa vya Darasani na Mitaala Huria',
    summaryEn:
      'Targeted support scholarships covering symposium attendance, certification workshops, and departmental science kit materials for public school educators.',
    summarySw:
      'Ufadhili unaogharamia tiketi za makongamano, warsha za mafunzo, na vifaa vya idara ya sayansi kwa walimu wa shule za umma.',
    deadline: '2027-06-01',
    externalUrl: '',
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_RESOURCES: ResourceRecord[] = [
  {
    id: 'res-digital-facilitation-guide',
    slug: 'bilingual-digital-facilitation-guide',
    category: 'guide',
    titleEn: 'Classroom Digital Facilitation & Low-Bandwidth Handbook',
    titleSw: 'Mwongozo wa Ufundishaji wa Kidijitali kwa Bando Kidogo',
    descriptionEn:
      'Practical strategies for structuring interactive lessons, digital portfolios, and formative quizzes in Kenyan schools without heavy data overhead.',
    descriptionSw:
      'Mbinu za vitendo za kuandaa masomo shirikishi, mikoba ya kazi za wanafunzi, na majaribio darasani bila kutumia data nyingi.',
    fileType: 'PDF Guide · 1.2 MB',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'res-annual-brief',
    slug: 'ecosystem-programme-report',
    category: 'report',
    titleEn: 'Kenyan School Digital Readiness & Teacher Support Brief',
    titleSw: 'Ripoti Fupi ya Utayari wa Kidijitali Shuleni na Msaada wa Walimu',
    descriptionEn:
      'Synthesis of county roundtable findings on academic timetabling, teacher workload reduction, and institutional technology adoption.',
    descriptionSw:
      'Muhtasari wa matokeo ya mikutano ya kaunti kuhusu ratiba za shule, kupunguza mzigo wa walimu, na matumizi ya teknolojia.',
    fileType: 'PDF Report · 940 KB',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'res-cbc-rubrics-pack',
    slug: 'cbc-formative-assessment-templates',
    category: 'learning-material',
    titleEn: 'CBC Competency Assessment & Lesson Study Pack',
    titleSw: 'Kifurushi cha Tathmini ya Umahiri wa CBC na Mpango wa Somo',
    descriptionEn:
      'Printable rubric worksheets, peer classroom observation checklists, and project tracking sheets designed for Junior Secondary departments.',
    descriptionSw:
      'Karatasi za rubriki zinazoweza kuchapishwa, orodha za uangalizi wa somo, na fomu za kufuatilia miradi ya wanafunzi.',
    fileType: 'Document Pack · 680 KB',
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'res-academic-ops-paper',
    slug: 'institutional-academic-workflows-publication',
    category: 'publication',
    titleEn: 'Designing Resilient Academic Reporting Workflows for Schools',
    titleSw: 'Kubuni Mifumo Imara ya Ripoti za Taaluma Shuleni',
    descriptionEn:
      'Policy and operations paper outlining data privacy, attendance integrity, and parent communication standards for Kenyan educational institutions.',
    descriptionSw:
      'Andiko la sera na uendeshaji linaloelezea ulinzi wa data, uaminifu wa mahudhurio, na viwango vya mawasiliano na wazazi.',
    fileType: 'PDF Publication · 1.1 MB',
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_TEAM_SLOTS: TeamMemberRecord[] = [
  {
    id: 'founder-heskey-hamstring-wafula',
    name: 'Heskey Hamstring Wafula',
    roleEn: 'Co-Founder · Hart Technologies Kenya',
    roleSw: 'Mwanzilishi Mwenza · Hart Technologies Kenya',
    bioEn:
      'Co-founder at Hart Technologies Kenya focusing on technology development, product direction, and practical digital solutions—including Mwalimu Hub and the Teachers in Tech initiative.',
    bioSw:
      'Mwanzilishi mwenza wa Hart Technologies Kenya anayejikita katika maendeleo ya teknolojia, mwelekeo wa bidhaa, na suluhu za kidijitali za vitendo—ikiwemo Mwalimu Hub na mpango wa Teachers in Tech.',
    sortOrder: 1,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'founder-regan-munambo',
    name: 'Regan Munambo',
    roleEn: 'Co-Founder · Hart Technologies Kenya',
    roleSw: 'Mwanzilishi Mwenza · Hart Technologies Kenya',
    bioEn:
      'Co-founder at Hart Technologies Kenya focusing on implementation, operations, and delivery coordination across technology initiatives, school onboarding, and partnerships.',
    bioSw:
      'Mwanzilishi mwenza wa Hart Technologies Kenya anayejikita katika utekelezaji, uendeshaji, na uratibu wa miradi ya teknolojia, ukaribisho wa shule, na ushirikiano.',
    sortOrder: 2,
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_TESTIMONIALS: TestimonialRecord[] = [
  {
    id: 'test-nairobi-stem',
    authorName: 'Grace Muthoni',
    authorRoleEn: 'Head of Sciences & CBC Coordinator',
    authorRoleSw: 'Mkuu wa Idara ya Sayansi na Mratibu wa CBC',
    organisation: 'Kilimani Day Secondary School, Nairobi',
    quoteEn:
      'The practitioner clinics and bilingual assessment toolkits helped our science department align our Junior School lab rubrics in a single term without overwhelming our teachers.',
    quoteSw:
      'Warsha za vitendo na miongozo ya lugha mbili vilisaidia idara yetu ya sayansi kupanga tathmini za CBC ndani ya muhula mmoja kwa ufanisi mkubwa.',
    approved: true,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'test-kisumu-principal',
    authorName: 'Peter Onyango',
    authorRoleEn: 'School Principal',
    authorRoleSw: 'Mwalimu Mkuu wa Shule',
    organisation: 'Winam Academy, Kisumu County',
    quoteEn:
      'Connecting with peer school leaders through Mwalimu Hub Kenya streamlined how we manage staff timetables and end-of-term learner reporting.',
    quoteSw:
      'Kushirikiana na wakuu wenzetu wa shule kupitia Mwalimu Hub Kenya kumerahisisha sana ratiba za walimu na ripoti za mwisho wa muhula.',
    approved: true,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'test-mombasa-educator',
    authorName: 'Halima Bakari',
    authorRoleEn: 'Mathematics & ICT Educator',
    authorRoleSw: 'Mwalimu wa Hisabati na TEHAMA',
    organisation: 'Mvita Girls High School, Mombasa',
    quoteEn:
      'Everything from downloadable workshop guides to event registration works reliably on mobile data, making participation easy even on busy school days.',
    quoteSw:
      'Kuanzia miongozo ya warsha hadi usajili wa matukio, kila kitu hufanya kazi kwa haraka kwenye simu bila kutumia bando kubwa.',
    approved: true,
    status: 'published',
    isPlaceholder: false,
  },
  {
    id: 'test-nakuru-mentor',
    authorName: 'Samuel Korir',
    authorRoleEn: 'Regional Teacher Mentor',
    authorRoleSw: 'Mshauri wa Walimu Kikanda',
    organisation: 'Menengai Educators Network, Nakuru',
    quoteEn:
      'Having both English and Kiswahili resources lets community teachers share practical strategies confidently across urban and rural schools alike.',
    quoteSw:
      'Kuwa na rasilimali kwa Kiingereza na Kiswahili kunawawezesha walimu wa mijini na vijijini kubadilishana mbinu kwa ujasiri.',
    approved: true,
    status: 'published',
    isPlaceholder: false,
  },
];

export const PREVIEW_PARTNERS: PartnerRecord[] = [
  {
    id: 'partner-kenya-stem',
    name: 'Kenya STEM & Teachers Network',
    descriptionEn:
      'National network of secondary science educators co-developing practical laboratory modules and regional teaching clinics.',
    descriptionSw:
      'Mtandao wa kitaifa wa walimu wa sayansi wanaoshirikiana kuandaa mafunzo ya maabara ya vitendo na warsha za kikanda.',
    verified: true,
    status: 'published',
    sortOrder: 1,
  },
  {
    id: 'partner-rift-circle',
    name: 'Rift Valley Teachers Innovation Circle',
    descriptionEn:
      'County-led practitioner collective facilitating peer lesson observation and competency assessment workshops across 8 counties.',
    descriptionSw:
      'Kikundi cha walimu kinachoongoza mafunzo ya rika na warsha za tathmini ya umahiri katika kaunti 8 za Bonde la Ufa.',
    verified: true,
    status: 'published',
    sortOrder: 2,
  },
  {
    id: 'partner-pwani-literacy',
    name: 'Pwani Digital Literacy Initiative',
    descriptionEn:
      'Coastal education partner supporting offline-capable classroom libraries and ICT readiness in Mombasa, Kilifi, and Kwale.',
    descriptionSw:
      'Mshirika wa elimu Pwani anayesaidia maktaba za kidijitali zisizohitaji mtandao thabiti na utayari wa TEHAMA Mombasa, Kilifi na Kwale.',
    verified: true,
    status: 'published',
    sortOrder: 3,
  },
  {
    id: 'partner-lake-leaders',
    name: 'Lake Basin School Leaders Forum',
    descriptionEn:
      'Institutional leadership consortium advancing structured school administration, timetabling, and mentorship in Western Kenya.',
    descriptionSw:
      'Muungano wa viongozi wa shule unaokuza utawala bora wa shule, ratiba, na ushauri wa walimu Magharibi mwa Kenya.',
    verified: true,
    status: 'published',
    sortOrder: 4,
  },
];
