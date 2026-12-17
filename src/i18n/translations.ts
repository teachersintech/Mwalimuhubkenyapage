import type { Locale } from '../types/database.ts';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  supportMessage: string;
  nav: {
    about: string;
    leadership: string;
    ourWork: string;
    platform: string;
    events: string;
    news: string;
    opportunities: string;
    resources: string;
    partners: string;
    community: string;
    contact: string;
    account: string;
    admin: string;
  };
  languageToggleLabel: string;
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    visualCaption: string;
    logoSlotNotice: string;
  };
  strips: {
    pillarsLabel: string;
    pillars: { title: string; detail: string }[];
  };
  sections: {
    introHeading: string;
    introBody: string;
    missionTitle: string;
    missionBody: string;
    visionTitle: string;
    visionBody: string;
    programmesHeading: string;
    programmesSub: string;
    platformHeading: string;
    platformSub: string;
    platformCta: string;
    platformUrlNote: string;
    eventsHeading: string;
    eventsSub: string;
    newsHeading: string;
    newsSub: string;
    opportunitiesHeading: string;
    opportunitiesSub: string;
    communityHeading: string;
    communitySub: string;
    partnersHeading: string;
    partnersSub: string;
    newsletterHeading: string;
    newsletterSub: string;
    contactHeading: string;
    contactSub: string;
  };
  common: {
    viewAll: string;
    learnMore: string;
    readArticle: string;
    eventDetails: string;
    applyExternal: string;
    downloadResource: string;
    backToList: string;
    templateNotice: string;
    samplePreviewNotice: string;
    legalDraftBanner: string;
    searchPlaceholder: string;
    allCategories: string;
    upcoming: string;
    past: string;
    featured: string;
    deadlineLabel: string;
    capacityLabel: string;
    formatLabels: {
      physical: string;
      virtual: string;
      hybrid: string;
    };
    noResults: string;
    loading: string;
    logoSlotTitle: string;
    logoSlotDesc: string;
  };
  forms: {
    newsletterEmailLabel: string;
    newsletterEmailPlaceholder: string;
    newsletterConsent: string;
    newsletterSubmit: string;
    newsletterSubmitting: string;
    newsletterSuccess: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    contactSubject: string;
    contactMessage: string;
    contactSubmit: string;
    contactSubmitting: string;
    contactSuccess: string;
    validationError: string;
  };
  footer: {
    summary: string;
    exploreHeading: string;
    ecosystemHeading: string;
    legalHeading: string;
    connectHeading: string;
    copyright: string;
    legalLinks: {
      privacy: string;
      terms: string;
      eventTerms: string;
      refunds: string;
      cookies: string;
    };
  };
  meta: {
    homeTitle: string;
    homeDesc: string;
    aboutTitle: string;
    aboutDesc: string;
    leadershipTitle: string;
    ourWorkTitle: string;
    platformTitle: string;
    eventsTitle: string;
    newsTitle: string;
    opportunitiesTitle: string;
    resourcesTitle: string;
    partnersTitle: string;
    communityTitle: string;
    contactTitle: string;
    accountTitle: string;
    adminTitle: string;
    legalTitle: string;
  };
}

export const TRANSLATIONS: Record<Locale, TranslationDictionary> = {
  en: {
    brandName: 'Mwalimu Hub Kenya',
    tagline: 'Reimagining the Future of Education.',
    supportMessage:
      'Connecting educators, empowering institutions and creating opportunities through technology and innovation.',
    nav: {
      about: 'About Us',
      leadership: 'Leadership & Team',
      ourWork: 'Our Work',
      platform: 'Mwalimu Hub Tool',
      events: 'Events',
      news: 'News & Insights',
      opportunities: 'Opportunities',
      resources: 'Resources',
      partners: 'Partners',
      community: 'Community',
      contact: 'Contact',
      account: 'Join Us',
      admin: 'Administration',
    },
    languageToggleLabel: 'Kiswahili',
    hero: {
      eyebrow: 'Kenya Education & Innovation Ecosystem',
      title: 'Reimagining the Future of Education.',
      subtitle:
        'Connecting educators, empowering institutions and creating opportunities through technology and innovation across Kenya.',
      primaryCta: 'Explore Programmes',
      secondaryCta: 'Upcoming Events',
      visualCaption: 'Kenyan educators collaborating on digital curriculum pathways and institutional innovation.',
      logoSlotNotice: 'Official Mwalimu Hub Kenya identity.',
    },
    strips: {
      pillarsLabel: 'Core Ecosystem Pillars',
      pillars: [
        {
          title: 'Educator Development',
          detail: 'Practical training, peer mentorship, and modern pedagogical support.',
        },
        {
          title: 'Academic Technology',
          detail: 'Dedicated digital tools connecting institutions, faculty, and learners.',
        },
        {
          title: 'Events & Convenings',
          detail: 'Physical, virtual, and hybrid symposia across Kenyan counties.',
        },
        {
          title: 'Verified Partnerships',
          detail: 'Structured collaboration with schools, agencies, and education partners.',
        },
      ],
    },
    sections: {
      introHeading: 'An institutional bridge for modern Kenyan education',
      introBody:
        'Mwalimu Hub Kenya brings together teachers, school leaders, learners, and strategic partners in a single collaborative ecosystem designed to elevate teaching practice and institutional readiness.',
      missionTitle: 'Mission',
      missionBody:
        'To connect educators, strengthen learning institutions, and expand equitable educational opportunities through practical technology, continuous professional development, and collaborative programmes.',
      visionTitle: 'Vision',
      visionBody:
        'A thriving Kenyan education ecosystem where every educator and institution is equipped to lead learning innovation with confidence and impact.',
      programmesHeading: 'Featured Programmes & Initiatives',
      programmesSub:
        'Structured initiatives designed for teacher growth, digital literacy, and institutional collaboration.',
      platformHeading: 'Mwalimu Hub Tool — School Records & Operations App',
      platformSub:
        'A dedicated school management application built to manage student and staff records, daily attendance, timetables, CBC assessments, report cards, institutional operations, and more—accessible directly through its sign-in portal.',
      platformCta: 'Open Mwalimu Hub Tool Sign In',
      platformUrlNote: 'Opens the dedicated Mwalimu Hub Tool login portal configured by the administrator.',
      eventsHeading: 'Upcoming Convenings & Workshops',
      eventsSub:
        'Browse physical, virtual, and hybrid programmes. Member sign-in is required only when reserving event tickets.',
      newsHeading: 'News, Notices & Insights',
      newsSub: 'Organisational updates, educational commentary, and official announcements.',
      opportunitiesHeading: 'Opportunities & Calls',
      opportunitiesSub: 'Verified fellowships, scholarships, facilitation calls, and institutional partnerships.',
      communityHeading: 'Community Perspectives',
      communitySub: 'Experiences from educators and school leaders across the network.',
      partnersHeading: 'Verified Partners',
      partnersSub: 'Educational networks and institutional partners collaborating across Kenya.',
      newsletterHeading: 'Stay informed with Mwalimu Hub Kenya',
      newsletterSub:
        'Receive bilingual updates on programmes, upcoming events, calls for applications, and educational resources.',
      contactHeading: 'Get in touch with our team',
      contactSub:
        'Reach out regarding programmes, institutional partnerships, events, or member support.',
    },
    common: {
      viewAll: 'View all',
      learnMore: 'Learn more',
      readArticle: 'Read full article',
      eventDetails: 'View event details',
      applyExternal: 'View opportunity details',
      downloadResource: 'Access resource',
      backToList: 'Back to overview',
      templateNotice: '',
      samplePreviewNotice: '',
      legalDraftBanner: '',
      searchPlaceholder: 'Search by keyword...',
      allCategories: 'All',
      upcoming: 'Upcoming',
      past: 'Past',
      featured: 'Featured',
      deadlineLabel: 'Application deadline',
      capacityLabel: 'Capacity',
      formatLabels: {
        physical: 'In-Person',
        virtual: 'Virtual',
        hybrid: 'Hybrid',
      },
      noResults: 'No matching entries found for the selected filter.',
      loading: 'Loading content...',
      logoSlotTitle: 'Mwalimu Hub Kenya',
      logoSlotDesc: 'Official brand identity of Mwalimu Hub Kenya.',
    },
    forms: {
      newsletterEmailLabel: 'Email address',
      newsletterEmailPlaceholder: 'educator@institution.ac.ke',
      newsletterConsent: 'I consent to receive bilingual updates from Mwalimu Hub Kenya and may unsubscribe at any time.',
      newsletterSubmit: 'Subscribe to Newsletter',
      newsletterSubmitting: 'Subscribing...',
      newsletterSuccess:
        'Your subscription request has been recorded. Email confirmation will be dispatched once the transactional mail provider is connected.',
      contactName: 'Full name',
      contactEmail: 'Email address',
      contactPhone: 'Telephone (optional)',
      contactSubject: 'Subject',
      contactMessage: 'Message',
      contactSubmit: 'Send Message',
      contactSubmitting: 'Sending...',
      contactSuccess:
        'Thank you. Your enquiry has been securely recorded in the administrative inbox for follow-up.',
      validationError: 'Please complete all required fields with valid information.',
    },
    footer: {
      summary:
        'Connecting educators, empowering institutions and creating opportunities through technology and innovation.',
      exploreHeading: 'Organisation',
      ecosystemHeading: 'Ecosystem',
      legalHeading: 'Governance & Legal',
      connectHeading: 'Official Channels',
      copyright: 'Mwalimu Hub Kenya. All rights reserved.',
      legalLinks: {
        privacy: 'Privacy Policy',
        terms: 'Terms of Use',
        eventTerms: 'Event Terms',
        refunds: 'Cancellation & Refund Policy',
        cookies: 'Cookies & Analytics',
      },
    },
    meta: {
      homeTitle: 'Mwalimu Hub Kenya – Reimagining the Future of Education',
      homeDesc:
        'Official digital platform of Mwalimu Hub Kenya connecting educators, learners, institutions, and partners through technology and innovation.',
      aboutTitle: 'About Us – Mwalimu Hub Kenya',
      aboutDesc: 'Mission, vision, core values, and strategic objectives of Mwalimu Hub Kenya.',
      leadershipTitle: 'Leadership & Team – Mwalimu Hub Kenya',
      ourWorkTitle: 'Our Work & Programmes – Mwalimu Hub Kenya',
      platformTitle: 'Academic Management Platform – Mwalimu Hub Kenya',
      eventsTitle: 'Events & Workshops – Mwalimu Hub Kenya',
      newsTitle: 'News & Insights – Mwalimu Hub Kenya',
      opportunitiesTitle: 'Opportunities – Mwalimu Hub Kenya',
      resourcesTitle: 'Resources & Publications – Mwalimu Hub Kenya',
      partnersTitle: 'Partners – Mwalimu Hub Kenya',
      communityTitle: 'Community – Mwalimu Hub Kenya',
      contactTitle: 'Contact Us – Mwalimu Hub Kenya',
      accountTitle: 'Join Us – Mwalimu Hub Kenya',
      adminTitle: 'Administration – Mwalimu Hub Kenya',
      legalTitle: 'Legal & Governance – Mwalimu Hub Kenya',
    },
  },
  sw: {
    brandName: 'Mwalimu Hub Kenya',
    tagline: 'Kubuni Upya Mustakabali wa Elimu.',
    supportMessage:
      'Kuunganisha waelimishaji, kuwezesha taasisi na kuunda fursa kupitia teknolojia na ubunifu.',
    nav: {
      about: 'Kuhusu Sisi',
      leadership: 'Uongozi na Timu',
      ourWork: 'Kazi Yetu',
      platform: 'Mwalimu Hub Tool',
      events: 'Matukio',
      news: 'Habari na Maarifa',
      opportunities: 'Fursa',
      resources: 'Rasilimali',
      partners: 'Washirika',
      community: 'Jamii',
      contact: 'Wasiliana',
      account: 'Jiunge Nasi',
      admin: 'Utawala',
    },
    languageToggleLabel: 'English',
    hero: {
      eyebrow: 'Mfumo wa Elimu na Ubunifu Kenya',
      title: 'Kubuni Upya Mustakabali wa Elimu.',
      subtitle:
        'Kuunganisha waelimishaji, kuwezesha taasisi na kuunda fursa kupitia teknolojia na ubunifu kote nchini Kenya.',
      primaryCta: 'Chunguza Mipango',
      secondaryCta: 'Matukio Yajayo',
      visualCaption: 'Waelimishaji wa Kenya wakishirikiana katika mbinu za mitaala ya kidijitali na ubunifu wa kitaasisi.',
      logoSlotNotice: 'Nembo rasmi ya Mwalimu Hub Kenya.',
    },
    strips: {
      pillarsLabel: 'Nguzo Kuu za Mfumo',
      pillars: [
        {
          title: 'Maendeleo ya Walimu',
          detail: 'Mafunzo ya vitendo, ushauri wa rika, na mbinu za kisasa za ufundishaji.',
        },
        {
          title: 'Teknolojia ya Taaluma',
          detail: 'Zana mahususi za kidijitali zinazounganisha taasisi, walimu, na wanafunzi.',
        },
        {
          title: 'Matukio na Makongamano',
          detail: 'Mikutano ya ana kwa ana, mtandaoni, na mseto katika kaunti mbalimbali.',
        },
        {
          title: 'Ushirikiano Uliothibitishwa',
          detail: 'Ushirikiano rasmi na shule, mashirika, na wadau wa elimu.',
        },
      ],
    },
    sections: {
      introHeading: 'Daraja la kitaasisi kwa elimu ya kisasa nchini Kenya',
      introBody:
        'Mwalimu Hub Kenya inawaleta pamoja walimu, viongozi wa shule, wanafunzi, na washirika wa kimkakati katika mfumo mmoja wa ushirikiano ulioundwa kuinua ufundishaji na utayari wa taasisi.',
      missionTitle: 'Dhamira',
      missionBody:
        'Kuunganisha waelimishaji, kuimarisha taasisi za kujifunzia, na kupanua fursa za elimu zenye usawa kupitia teknolojia ya vitendo, maendeleo endelevu ya kitaaluma, na mipango ya ushirikiano.',
      visionTitle: 'Maono',
      visionBody:
        'Mfumo thabiti wa elimu nchini Kenya ambapo kila mwalimu na taasisi inawezeshwa kuongoza ubunifu wa kujifunza kwa ujasiri na matokeo chanya.',
      programmesHeading: 'Mipango na Miradi Maarufu',
      programmesSub:
        'Miradi iliyopangwa kwa ajili ya ukuaji wa walimu, ujuzi wa kidijitali, na ushirikiano wa taasisi.',
      platformHeading: 'Mwalimu Hub Tool — Programu ya Rekodi za Shule',
      platformSub:
        'Programu mahususi ya usimamizi wa shule inayosaidia kutunza rekodi za wanafunzi na walimu, mahudhurio, ratiba za masomo, tathmini za CBC, ripoti za matokeo, na shughuli nyingine za taasisi—inapatikana kupitia kiungo chake cha kuingia.',
      platformCta: 'Fungua Kuingia kwa Mwalimu Hub Tool',
      platformUrlNote: 'Hufungua ukurasa rasmi wa kuingia wa Mwalimu Hub Tool uliounganishwa na msimamizi.',
      eventsHeading: 'Makongamano na Warsha Zijazo',
      eventsSub:
        'Vinjari matukio ya ana kwa ana, mtandaoni, na mseto. Kuingia kwa mwanachama kunahitajika wakati wa kuhifadhi tiketi.',
      newsHeading: 'Habari, Ilani na Maarifa',
      newsSub: 'Taarifa za shirika, uchambuzi wa elimu, na matangazo rasmi.',
      opportunitiesHeading: 'Fursa na Wito wa Maombi',
      opportunitiesSub: 'Nafasi za ushirika, ufadhili wa masomo, wawezeshaji, na wito wa ushirikiano.',
      communityHeading: 'Maoni ya Jamii',
      communitySub: 'Uzoefu wa waelimishaji na wakuu wa shule katika mtandao wetu.',
      partnersHeading: 'Washirika Waliothibitishwa',
      partnersSub: 'Mitandao ya elimu na washirika wa kitaasisi wanaoshirikiana kote nchini Kenya.',
      newsletterHeading: 'Pata taarifa kutoka Mwalimu Hub Kenya',
      newsletterSub:
        'Pokea taarifa kwa Kiswahili na Kiingereza kuhusu mipango, matukio yajayo, fursa za maombi, na rasilimali za elimu.',
      contactHeading: 'Wasiliana na timu yetu',
      contactSub:
        'Wasiliana nasi kuhusu mipango, ushirikiano wa kitaasisi, matukio, au msaada kwa wanachama.',
    },
    common: {
      viewAll: 'Tazama zote',
      learnMore: 'Jifunze zaidi',
      readArticle: 'Soma makala kamili',
      eventDetails: 'Tazama maelezo ya tukio',
      applyExternal: 'Tazama maelezo ya fursa',
      downloadResource: 'Fungua rasilimali',
      backToList: 'Rudi kwenye muhtasari',
      templateNotice: '',
      samplePreviewNotice: '',
      legalDraftBanner: '',
      searchPlaceholder: 'Tafuta kwa neno kuu...',
      allCategories: 'Zote',
      upcoming: 'Yajayo',
      past: 'Yaliyopita',
      featured: 'Maalum',
      deadlineLabel: 'Mwisho wa maombi',
      capacityLabel: 'Uwezo wa ukumbi',
      formatLabels: {
        physical: 'Ana kwa Ana',
        virtual: 'Mtandaoni',
        hybrid: 'Mseto',
      },
      noResults: 'Hakuna matokeo yanayolingana na kichujio ulichochagua.',
      loading: 'Inapakia maudhui...',
      logoSlotTitle: 'Mwalimu Hub Kenya',
      logoSlotDesc: 'Nembo rasmi ya Mwalimu Hub Kenya.',
    },
    forms: {
      newsletterEmailLabel: 'Barua pepe',
      newsletterEmailPlaceholder: 'mwalimu@taasisi.ac.ke',
      newsletterConsent:
        'Ninakubali kupokea taarifa za lugha mbili kutoka Mwalimu Hub Kenya na ninaweza kujiondoa wakati wowote.',
      newsletterSubmit: 'Jiandikishe kwa Jarida',
      newsletterSubmitting: 'Inasajili...',
      newsletterSuccess:
        'Ombi lako la usajili limehifadhiwa. Uthibitisho wa barua pepe utatumwa mara tu huduma ya barua pepe itakapounganishwa.',
      contactName: 'Jina kamili',
      contactEmail: 'Barua pepe',
      contactPhone: 'Nambari ya simu (si lazima)',
      contactSubject: 'Mada',
      contactMessage: 'Ujumbe',
      contactSubmit: 'Tuma Ujumbe',
      contactSubmitting: 'Inatuma...',
      contactSuccess:
        'Asante. Ujumbe wako umehifadhiwa kwa usalama katika kikasha cha utawala kwa ajili ya ufuatiliaji.',
      validationError: 'Tafadhali jaza sehemu zote zinazohitajika kwa taarifa sahihi.',
    },
    footer: {
      summary:
        'Kuunganisha waelimishaji, kuwezesha taasisi na kuunda fursa kupitia teknolojia na ubunifu.',
      exploreHeading: 'Shirika',
      ecosystemHeading: 'Mfumo',
      legalHeading: 'Utawala na Sheria',
      connectHeading: 'Njia Rasmi',
      copyright: 'Mwalimu Hub Kenya. Haki zote zimehifadhiwa.',
      legalLinks: {
        privacy: 'Sera ya Faragha',
        terms: 'Masharti ya Matumizi',
        eventTerms: 'Masharti ya Matukio',
        refunds: 'Sera ya Kurejesha Fedha',
        cookies: 'Vidakuzi na Takwimu',
      },
    },
    meta: {
      homeTitle: 'Mwalimu Hub Kenya – Kubuni Upya Mustakabali wa Elimu',
      homeDesc:
        'Jukwaa rasmi la kidijitali la Mwalimu Hub Kenya linalounganisha waelimishaji, wanafunzi, taasisi na washirika kupitia teknolojia na ubunifu.',
      aboutTitle: 'Kuhusu Sisi – Mwalimu Hub Kenya',
      aboutDesc: 'Dhamira, maono, maadili ya msingi, na malengo ya kimkakati ya Mwalimu Hub Kenya.',
      leadershipTitle: 'Uongozi na Timu – Mwalimu Hub Kenya',
      ourWorkTitle: 'Kazi Yetu na Mipango – Mwalimu Hub Kenya',
      platformTitle: 'Mfumo wa Usimamizi wa Taaluma – Mwalimu Hub Kenya',
      eventsTitle: 'Matukio na Warsha – Mwalimu Hub Kenya',
      newsTitle: 'Habari na Maarifa – Mwalimu Hub Kenya',
      opportunitiesTitle: 'Fursa – Mwalimu Hub Kenya',
      resourcesTitle: 'Rasilimali na Machapisho – Mwalimu Hub Kenya',
      partnersTitle: 'Washirika – Mwalimu Hub Kenya',
      communityTitle: 'Jamii – Mwalimu Hub Kenya',
      contactTitle: 'Wasiliana Nasi – Mwalimu Hub Kenya',
      accountTitle: 'Jiunge Nasi – Mwalimu Hub Kenya',
      adminTitle: 'Utawala – Mwalimu Hub Kenya',
      legalTitle: 'Sheria na Utawala – Mwalimu Hub Kenya',
    },
  },
};
