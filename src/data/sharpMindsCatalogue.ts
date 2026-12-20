export type SharpMindsAvailability = 'enquire' | 'open' | 'coming-soon' | 'unavailable';

export type SharpMindsPriceType = 'fixed' | 'from';

export type SharpMindsBillingUnit =
  | 'per-week'
  | 'per-learner-week'
  | 'per-hour'
  | 'per-programme'
  | 'per-half-day'
  | 'per-word'
  | 'per-page'
  | 'per-engagement'
  | 'flat';

export type SharpMindsDepartmentId =
  | 'academic-learning'
  | 'language-communication'
  | 'digital-ai-skills'
  | 'document-studio'
  | 'educator-development';

export interface SharpMindsProgrammeItem {
  id: string;
  nameEn: string;
  nameSw: string;
  priceKes: number;
  priceType: SharpMindsPriceType;
  billingUnit: SharpMindsBillingUnit;
  availability: SharpMindsAvailability;
  noteEn?: string;
  noteSw?: string;
}

export interface SharpMindsDepartment {
  id: SharpMindsDepartmentId;
  code: string;
  titleEn: string;
  titleSw: string;
  descriptionEn: string;
  descriptionSw: string;
  isServiceStudio?: boolean;
  items: SharpMindsProgrammeItem[];
}

export interface SharpMindsPackage {
  id: string;
  nameEn: string;
  nameSw: string;
  descriptionEn: string;
  descriptionSw: string;
  priceKes: number;
  priceType: SharpMindsPriceType;
  billingUnit: SharpMindsBillingUnit;
  availability: SharpMindsAvailability;
}

export const SHARP_MINDS_BRAND = {
  name: 'Sharp Minds Skills & Learning',
  taglineEn: 'Learn with purpose. Build practical skills. Move forward with confidence.',
  taglineSw: 'Jifunze kwa kusudi. Jenga ujuzi wa vitendo. Songa mbele kwa ujasiri.',
  descriptionEn:
    'Sharp Minds Skills & Learning is an online-first education and professional development service that helps learners, teachers, graduates and professionals develop academic, communication, digital and practical skills.',
  descriptionSw:
    'Sharp Minds Skills & Learning ni huduma ya elimu na maendeleo ya kitaaluma inayotolewa hasa mtandaoni, ikiwasaidia wanafunzi, walimu, wahitimu na wataalamu kukuza ujuzi wa kitaaluma, mawasiliano, teknolojia ya kidijitali na stadi za vitendo.',
  primaryPlatform: 'Google Meet',
  supportChannel: 'WhatsApp',
} as const;

export const SHARP_MINDS_FLAGSHIP = {
  id: 'flagship-grade-9-english-ai',
  badgeEn: 'Flagship Programme',
  badgeSw: 'Programu Kuu',
  titleEn: 'Grade 9 English & AI Literacy',
  titleSw: 'Kiingereza cha Gredi ya 9 na Uelewa wa AI',
  summaryEn:
    'Structured small-group online learning blending strong English mastery with guided, responsible AI literacy and a complimentary weekly life-skills session.',
  summarySw:
    'Mafunzo ya mtandaoni katika kikundi kidogo yanayochanganya umahiri wa Kiingereza, uelewa wa AI wenye uwajibikaji, na kipindi kimoja cha bure cha stadi za maisha kila wiki.',
  priceKes: 1500,
  priceType: 'fixed' as SharpMindsPriceType,
  billingUnit: 'per-learner-week' as SharpMindsBillingUnit,
  availability: 'enquire' as SharpMindsAvailability,
  metricsEn: [
    { value: '5 days', label: 'Per week' },
    { value: '2 hrs', label: 'Daily session' },
    { value: '10 hrs', label: 'Academic weekly' },
    { value: '8–10', label: 'Learners / group' },
  ],
  metricsSw: [
    { value: 'Siku 5', label: 'Kwa wiki' },
    { value: 'Saa 2', label: 'Kila siku' },
    { value: 'Saa 10', label: 'Taaluma kwa wiki' },
    { value: '8–10', label: 'Wanafunzi / kikundi' },
  ],
  featuresEn: [
    'Five structured learning days per week (two hours daily, ten academic hours weekly).',
    'One complimentary life-skills session per week covering attention, career awareness, computer skills, personal development, and responsible AI use.',
    'Small-group online instruction targeting 8–10 learners for active participation.',
    'Guided practice, assignments, and constructive feedback throughout the week.',
  ],
  featuresSw: [
    'Siku tano za mafunzo yaliyopangwa kwa wiki (saa mbili kila siku, saa kumi za taaluma kwa wiki).',
    'Kipindi kimoja cha bure cha stadi za maisha kila wiki: umakini, uelewa wa taaluma, ujuzi wa kompyuta, maendeleo binafsi, na matumizi yenye uwajibikaji ya AI.',
    'Mafunzo ya kikundi kidogo cha wanafunzi 8–10 ili kila mmoja ashiriki kikamilifu.',
    'Mazoezi yanayoongozwa, kazi za nyumbani, na mrejesho wa kujenga kila wiki.',
  ],
};

/**
 * Single source of truth for the Sharp Minds proposed catalogue.
 * All prices below are proposed indicative catalogue prices until confirmed by
 * the administrator upon enquiry or live CMS publication.
 */
export const SHARP_MINDS_DEPARTMENTS: SharpMindsDepartment[] = [
  {
    id: 'academic-learning',
    code: 'A',
    titleEn: 'Academic Learning',
    titleSw: 'Mafunzo ya Kitaaluma',
    descriptionEn:
      'Structured academic support for school learners, focusing on subject understanding, examination preparation and improved communication.',
    descriptionSw:
      'Msaada uliopangwa wa kitaaluma kwa wanafunzi wa shule, ukilenga uelewa wa masomo, maandalizi ya mitihani na mawasiliano bora.',
    items: [
      {
        id: 'acad-english-lit',
        nameEn: 'English & Literature',
        nameSw: 'Kiingereza na Fasihi',
        priceKes: 1500,
        priceType: 'fixed',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'acad-exam-prep',
        nameEn: 'English Exam Preparation',
        nameSw: 'Maandalizi ya Mitihani ya Kiingereza',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'acad-composition',
        nameEn: 'Composition & Creative Writing',
        nameSw: 'Insha na Uandishi wa Ubunifu',
        priceKes: 1000,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'acad-comprehension',
        nameEn: 'Comprehension & Language Skills',
        nameSw: 'Ufahamu na Stadi za Lugha',
        priceKes: 1000,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'acad-individual-tutoring',
        nameEn: 'Individual Academic Tutoring',
        nameSw: 'Mafunzo Binafsi ya Kitaaluma',
        priceKes: 500,
        priceType: 'from',
        billingUnit: 'per-hour',
        availability: 'enquire',
      },
      {
        id: 'acad-group-coaching',
        nameEn: 'Academic Group Coaching',
        nameSw: 'Ufundishaji wa Kikundi wa Kitaaluma',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'per-learner-week',
        availability: 'enquire',
      },
    ],
  },
  {
    id: 'language-communication',
    code: 'B',
    titleEn: 'Language & Communication',
    titleSw: 'Lugha na Mawasiliano',
    descriptionEn:
      'Develop confident communication for academic, professional and everyday environments.',
    descriptionSw:
      'Jenga mawasiliano ya kujiamini kwa mazingira ya kitaaluma, kikazi na maisha ya kila siku.',
    items: [
      {
        id: 'lang-general-english',
        nameEn: 'General English',
        nameSw: 'Kiingereza cha Kawaida',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'lang-academic-english',
        nameEn: 'Academic English',
        nameSw: 'Kiingereza cha Kitaaluma',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'lang-prof-comm',
        nameEn: 'Professional Communication',
        nameSw: 'Mawasiliano ya Kitaalamu',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'lang-ielts',
        nameEn: 'IELTS / English Proficiency Preparation',
        nameSw: 'Maandalizi ya IELTS / Umahiri wa Kiingereza',
        priceKes: 3000,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'lang-migration',
        nameEn: 'Migration & Career English',
        nameSw: 'Kiingereza cha Uhamiaji na Kazi',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
      {
        id: 'lang-public-speaking',
        nameEn: 'Public Speaking & Presentation Skills',
        nameSw: 'Kuzungumza Hadharani na Uwasilishaji',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'per-week',
        availability: 'enquire',
      },
    ],
  },
  {
    id: 'digital-ai-skills',
    code: 'C',
    titleEn: 'Digital & AI Skills',
    titleSw: 'Ujuzi wa Kidijitali na AI',
    descriptionEn:
      'Practical technology education that develops digital confidence, productivity and responsible AI use.',
    descriptionSw:
      'Elimu ya teknolojia ya vitendo inayojenga ujasiri wa kidijitali, tija na matumizi yenye uwajibikaji ya AI.',
    items: [
      {
        id: 'tech-intro-ai',
        nameEn: 'Introduction to AI',
        nameSw: 'Utangulizi wa AI',
        priceKes: 1000,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'tech-ai-students',
        nameEn: 'AI Literacy for Students',
        nameSw: 'Uelewa wa AI kwa Wanafunzi',
        priceKes: 3500,
        priceType: 'fixed',
        billingUnit: 'per-programme',
        availability: 'enquire',
      },
      {
        id: 'tech-practical-ai',
        nameEn: 'Practical AI Training',
        nameSw: 'Mafunzo ya Vitendo ya AI',
        priceKes: 2500,
        priceType: 'fixed',
        billingUnit: 'per-half-day',
        availability: 'enquire',
      },
      {
        id: 'tech-ai-five-session',
        nameEn: 'AI Skills: Five-Session Programme',
        nameSw: 'Ujuzi wa AI: Programu ya Vipindi Vitano',
        priceKes: 5000,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'tech-digital-literacy',
        nameEn: 'Digital Literacy',
        nameSw: 'Uelewa wa Kidijitali',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'per-programme',
        availability: 'enquire',
      },
      {
        id: 'tech-productivity',
        nameEn: 'Productivity Tools',
        nameSw: 'Zana za Tija',
        priceKes: 2500,
        priceType: 'from',
        billingUnit: 'per-programme',
        availability: 'enquire',
      },
      {
        id: 'tech-research-literacy',
        nameEn: 'Digital Research & Information Literacy',
        nameSw: 'Utafiti wa Kidijitali na Uelewa wa Taarifa',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'per-programme',
        availability: 'enquire',
      },
      {
        id: 'tech-intro-coding',
        nameEn: 'Introduction to Coding',
        nameSw: 'Utangulizi wa Kuandika Msimbo (Coding)',
        priceKes: 3000,
        priceType: 'from',
        billingUnit: 'per-programme',
        availability: 'enquire',
      },
    ],
  },
  {
    id: 'document-studio',
    code: 'D',
    titleEn: 'Professional Document Studio',
    titleSw: 'Studio ya Nyaraka za Kitaalamu',
    descriptionEn:
      'Professional document preparation, editing and presentation services.',
    descriptionSw:
      'Huduma za kitaalamu za kuandaa, kuhariri na kupanga nyaraka na mawasilisho.',
    isServiceStudio: true,
    items: [
      {
        id: 'doc-basic-cv',
        nameEn: 'Basic CV Creation',
        nameSw: 'Uundaji wa CV ya Msingi',
        priceKes: 1000,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-cv-redesign',
        nameEn: 'Professional CV Redesign',
        nameSw: 'Ubunifu Upya wa CV ya Kitaalamu',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-graduate-cv',
        nameEn: 'Graduate CV',
        nameSw: 'CV ya Mhitimu',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-cover-letter',
        nameEn: 'Cover Letter',
        nameSw: 'Barua ya Utangulizi (Cover Letter)',
        priceKes: 800,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-cv-cover-pack',
        nameEn: 'CV + Cover Letter Package',
        nameSw: 'Kifurushi cha CV + Barua ya Utangulizi',
        priceKes: 2000,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-linkedin',
        nameEn: 'LinkedIn Profile Optimisation',
        nameSw: 'Uboreshaji wa Wasifu wa LinkedIn',
        priceKes: 1500,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-bio',
        nameEn: 'Professional Biography',
        nameSw: 'Wasifu wa Kitaalamu (Biography)',
        priceKes: 800,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-app-letter',
        nameEn: 'Application Letter',
        nameSw: 'Barua ya Maombi',
        priceKes: 500,
        priceType: 'fixed',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'doc-proofreading',
        nameEn: 'Proofreading',
        nameSw: 'Usahihishaji wa Maandishi (Proofreading)',
        priceKes: 1.5,
        priceType: 'fixed',
        billingUnit: 'per-word',
        availability: 'enquire',
      },
      {
        id: 'doc-editing',
        nameEn: 'Editing and Rewriting',
        nameSw: 'Uhariri na Uandishi Upya',
        priceKes: 2.5,
        priceType: 'fixed',
        billingUnit: 'per-word',
        availability: 'enquire',
      },
      {
        id: 'doc-formatting',
        nameEn: 'Document Formatting',
        nameSw: 'Mpangilio wa Nyaraka (Formatting)',
        priceKes: 300,
        priceType: 'from',
        billingUnit: 'per-page',
        availability: 'enquire',
      },
    ],
  },
  {
    id: 'educator-development',
    code: 'E',
    titleEn: 'Educator Development',
    titleSw: 'Maendeleo ya Waelimishaji',
    descriptionEn:
      'Professional learning for teachers who want to improve their teaching practice and confidently integrate technology into education.',
    descriptionSw:
      'Mafunzo ya kitaaluma kwa walimu wanaotaka kuboresha ufundishaji na kutumia teknolojia kwa ujasiri katika elimu.',
    items: [
      {
        id: 'edu-ai-teachers',
        nameEn: 'AI for Teachers',
        nameSw: 'AI kwa Walimu',
        priceKes: 1000,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'edu-digital-teaching',
        nameEn: 'Digital Teaching Skills',
        nameSw: 'Ujuzi wa Ufundishaji wa Kidijitali',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'edu-lesson-planning',
        nameEn: 'AI-Enhanced Lesson Planning',
        nameSw: 'Maandalizi ya Masomo kwa Msaada wa AI',
        priceKes: 1500,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'edu-digital-assessment',
        nameEn: 'Digital Assessment & Feedback',
        nameSw: 'Tathmini na Mrejesho wa Kidijitali',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'edu-cbc-cbe',
        nameEn: 'CBC/CBE Digital Support',
        nameSw: 'Msaada wa Kidijitali wa CBC/CBE',
        priceKes: 2000,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'edu-edtech-workshops',
        nameEn: 'Teacher EdTech Workshops',
        nameSw: 'Warsha za EdTech kwa Walimu',
        priceKes: 2500,
        priceType: 'from',
        billingUnit: 'flat',
        availability: 'enquire',
      },
      {
        id: 'edu-school-training',
        nameEn: 'School-Based Training',
        nameSw: 'Mafunzo ya Shule kwa Shule',
        priceKes: 10000,
        priceType: 'from',
        billingUnit: 'per-engagement',
        availability: 'enquire',
      },
    ],
  },
];

export const SHARP_MINDS_PACKAGES: SharpMindsPackage[] = [
  {
    id: 'pkg-academic-starter',
    nameEn: 'Academic Starter',
    nameSw: 'Academic Starter',
    descriptionEn: 'English support and guided practice',
    descriptionSw: 'Msaada wa Kiingereza na mazoezi yanayoongozwa',
    priceKes: 1500,
    priceType: 'from',
    billingUnit: 'per-week',
    availability: 'enquire',
  },
  {
    id: 'pkg-academic-plus',
    nameEn: 'Academic Plus',
    nameSw: 'Academic Plus',
    descriptionEn: 'Academic support and individual progress feedback',
    descriptionSw: 'Msaada wa kitaaluma na mrejesho binafsi wa maendeleo',
    priceKes: 2500,
    priceType: 'from',
    billingUnit: 'per-week',
    availability: 'enquire',
  },
  {
    id: 'pkg-english-comm-plus',
    nameEn: 'English & Communication Plus',
    nameSw: 'English & Communication Plus',
    descriptionEn: 'English instruction and practical communication exercises',
    descriptionSw: 'Mafunzo ya Kiingereza na mazoezi ya vitendo ya mawasiliano',
    priceKes: 2000,
    priceType: 'from',
    billingUnit: 'per-week',
    availability: 'enquire',
  },
  {
    id: 'pkg-student-ai-plus',
    nameEn: 'Student AI & Digital Plus',
    nameSw: 'Student AI & Digital Plus',
    descriptionEn: 'AI literacy, digital productivity and responsible technology use',
    descriptionSw: 'Uelewa wa AI, tija ya kidijitali na matumizi yenye uwajibikaji ya teknolojia',
    priceKes: 3500,
    priceType: 'from',
    billingUnit: 'flat',
    availability: 'enquire',
  },
  {
    id: 'pkg-career-prep-plus',
    nameEn: 'Career Preparation Plus',
    nameSw: 'Career Preparation Plus',
    descriptionEn: 'CV, cover letter and interview communication support',
    descriptionSw: 'CV, barua ya utangulizi na msaada wa mawasiliano ya mahojiano',
    priceKes: 2500,
    priceType: 'from',
    billingUnit: 'flat',
    availability: 'enquire',
  },
  {
    id: 'pkg-teacher-digital-plus',
    nameEn: 'Teacher Digital Skills Plus',
    nameSw: 'Teacher Digital Skills Plus',
    descriptionEn: 'AI, digital pedagogy and practical classroom technology',
    descriptionSw: 'AI, ufundishaji wa kidijitali na teknolojia ya vitendo darasani',
    priceKes: 2500,
    priceType: 'from',
    billingUnit: 'flat',
    availability: 'enquire',
  },
];

export function formatSharpMindsPrice(
  priceKes: number,
  priceType: SharpMindsPriceType,
  billingUnit: SharpMindsBillingUnit,
  isSw: boolean,
): string {
  const formattedNumber = Number.isInteger(priceKes)
    ? priceKes.toLocaleString('en-KE')
    : priceKes.toFixed(2);
  const prefix = priceType === 'from' ? (isSw ? 'Kuanzia ' : 'From ') : '';
  const unitMap: Record<SharpMindsBillingUnit, { en: string; sw: string }> = {
    'per-week': { en: ' / week', sw: ' / wiki' },
    'per-learner-week': { en: ' / learner / week', sw: ' / mwanafunzi / wiki' },
    'per-hour': { en: ' / hour', sw: ' / saa' },
    'per-programme': { en: ' / programme', sw: ' / programu' },
    'per-half-day': { en: ' / half-day', sw: ' / nusu siku' },
    'per-word': { en: ' / word', sw: ' / neno' },
    'per-page': { en: ' / page', sw: ' / ukurasa' },
    'per-engagement': { en: ' / engagement', sw: ' / mafunzo' },
    flat: { en: '', sw: '' },
  };
  const unit = isSw ? unitMap[billingUnit].sw : unitMap[billingUnit].en;
  return `${prefix}KSh ${formattedNumber}${unit}`;
}
