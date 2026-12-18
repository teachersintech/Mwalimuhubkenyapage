import type { Locale } from '../types/database.ts';

export interface TranslationDictionary {
  brandName: string;
  tagline: string;
  supportMessage: string;
  nav: {
    home: string;
    about: string;
    leadership: string;
    ourWork: string;
    products: string;
    platform: string;
    teachersInTech: string;
    teachersWithIdeas: string;
    learning: string;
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
    learningHeading: string;
    contactHeading: string;
    newsletterHeading: string;
    newsletterSub: string;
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
    teachersInTechTitle: string;
    teachersInTechDesc: string;
    teachersWithIdeasTitle: string;
    teachersWithIdeasDesc: string;
    learningTitle: string;
    learningDesc: string;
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
      home: 'Home',
      about: 'About Us',
      leadership: 'Leadership & Team',
      ourWork: 'Our Work',
      products: 'Our Products',
      platform: 'Mwalimu Hub',
      teachersInTech: 'Teachers in Tech',
      teachersWithIdeas: 'Teachers with Ideas',
      learning: 'Learning',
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
      eyebrow: 'Hart Technologies · Teachers in Tech · Mwalimu Hub',
      title: 'Technology. Education. Innovation. Better Possibilities.',
      subtitle:
        'We bring technology and education together to empower teachers, transform school administration and create meaningful learning opportunities.',
      primaryCta: 'Explore Our Work',
      secondaryCta: 'Join Teachers in Tech',
      visualCaption: 'Kenyan educators collaborating on practical classroom technology and school innovation.',
      logoSlotNotice: 'Official Mwalimu Hub identity.',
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
      platformHeading: 'Mwalimu Hub — Digital School Management & Learning Platform',
      platformSub:
        'A flagship product of Hart Technologies built for Kenyan schools, teachers, learners and administrators—streamlining learner records, CBC/CBE assessment, report cards, merit lists, timetables and daily school operations.',
      platformCta: 'Access Mwalimu Hub Platform',
      platformUrlNote: 'Opens the separate Mwalimu Hub platform at the URL configured by the administrator.',
      eventsHeading: 'Upcoming Events & Workshops',
      eventsSub:
        'Browse physical, virtual, and hybrid programmes. Member sign-in is required only when reserving or purchasing event tickets.',
      newsHeading: 'News & Insights',
      newsSub: 'Organisational updates, educational commentary, and official announcements.',
      opportunitiesHeading: 'Opportunities & Calls',
      opportunitiesSub: 'Verified fellowships, scholarships, facilitation calls, and institutional partnerships.',
      communityHeading: 'Community Perspectives',
      communitySub: 'Experiences from educators and school leaders across the network.',
      partnersHeading: 'Verified Partners',
      partnersSub: 'Educational networks and institutional partners collaborating across Kenya.',
      newsletterHeading: 'Stay informed. Keep innovating.',
      newsletterSub:
        'Receive bilingual updates on Teachers in Tech, Mwalimu Hub, upcoming events, and learning opportunities.',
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
        'Teachers in Tech connects educators, technology and practical innovation—powered by Hart Technologies and Sentima Limited alongside Mwalimu Hub and Sharp Minds Skills & Learning.',
      exploreHeading: 'Explore',
      learningHeading: 'Learning & Resources',
      contactHeading: 'Contact',
      newsletterHeading: 'Stay informed. Keep innovating.',
      newsletterSub: 'Get updates on teacher programmes, events and new courses.',
      ecosystemHeading: 'Ecosystem',
      legalHeading: 'Governance & Legal',
      connectHeading: 'Official Channels',
      copyright: 'Hart Technologies · Teachers in Tech. All rights reserved.',
      legalLinks: {
        privacy: 'Privacy Policy',
        terms: 'Terms & Conditions',
        eventTerms: 'Event Terms',
        refunds: 'Cancellation & Refund Policy',
        cookies: 'Cookies & Analytics',
      },
    },
    meta: {
      homeTitle: 'Teachers in Tech & Mwalimu Hub – Technology. Education. Innovation.',
      homeDesc:
        'Official digital home for Hart Technologies, Mwalimu Hub, Teachers in Tech, Sentima Limited, and Sharp Minds Skills & Learning.',
      aboutTitle: 'About Us – Hart Technologies & Teachers in Tech',
      aboutDesc: 'Mission, vision, and ecosystem roles across Hart Technologies, Mwalimu Hub, Teachers in Tech, Sentima Limited, and Sharp Minds Skills & Learning.',
      leadershipTitle: 'Leadership & Team – Teachers in Tech & Mwalimu Hub',
      ourWorkTitle: 'Our Work & Programmes – Teachers in Tech',
      platformTitle: 'Mwalimu Hub – Digital School Management Platform',
      teachersInTechTitle: 'Teachers in Tech – Practical Digital Skills & AI Literacy',
      teachersInTechDesc: 'A practical education technology and teacher professional development programme powered by Hart Technologies and Sentima Limited.',
      teachersWithIdeasTitle: 'Teachers with Ideas – Education Innovation Exhibition',
      teachersWithIdeasDesc: 'Collaborative innovation exhibition pairing one teacher mentor with two learners across eight technology and education tracks.',
      learningTitle: 'Sharp Minds Skills & Learning – Online Courses & Educator Discovery',
      learningDesc: 'Discover online-first courses in English, communication, academic writing, digital skills, and AI literacy delivered by verified educators.',
      eventsTitle: 'Events & Workshops – Teachers in Tech & Mwalimu Hub',
      newsTitle: 'News & Insights – Teachers in Tech & Mwalimu Hub',
      opportunitiesTitle: 'Opportunities – Teachers in Tech & Mwalimu Hub',
      resourcesTitle: 'Resources & Publications – Teachers in Tech & Mwalimu Hub',
      partnersTitle: 'Partners – Teachers in Tech & Mwalimu Hub',
      communityTitle: 'Community – Teachers in Tech & Mwalimu Hub',
      contactTitle: 'Contact Us – Teachers in Tech & Mwalimu Hub',
      accountTitle: 'Join Us – Teachers in Tech & Mwalimu Hub',
      adminTitle: 'Administration – Teachers in Tech & Mwalimu Hub',
      legalTitle: 'Legal & Governance – Teachers in Tech & Mwalimu Hub',
    },
  },
  sw: {
    brandName: 'Mwalimu Hub Kenya',
    tagline: 'Kubuni Upya Mustakabali wa Elimu.',
    supportMessage:
      'Kuunganisha waelimishaji, kuwezesha taasisi na kuunda fursa kupitia teknolojia na ubunifu.',
    nav: {
      home: 'Nyumbani',
      about: 'Kuhusu Sisi',
      leadership: 'Uongozi na Timu',
      ourWork: 'Kazi Yetu',
      products: 'Bidhaa Zetu',
      platform: 'Mwalimu Hub',
      teachersInTech: 'Teachers in Tech',
      teachersWithIdeas: 'Teachers with Ideas',
      learning: 'Mafunzo',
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
      eyebrow: 'Hart Technologies · Teachers in Tech · Mwalimu Hub',
      title: 'Teknolojia. Elimu. Ubunifu. Fursa Bora Zaidi.',
      subtitle:
        'Tunaleta teknolojia na elimu pamoja ili kuwawezesha walimu, kuboresha usimamizi wa shule na kuunda fursa zenye maana za kujifunza.',
      primaryCta: 'Chunguza Kazi Yetu',
      secondaryCta: 'Jiunge na Teachers in Tech',
      visualCaption: 'Waelimishaji wa Kenya wakishirikiana katika teknolojia ya darasani na ubunifu wa shule.',
      logoSlotNotice: 'Nembo rasmi ya Mwalimu Hub.',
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
      platformHeading: 'Mwalimu Hub — Mfumo wa Kidijitali wa Usimamizi wa Shule',
      platformSub:
        'Bidhaa kuu ya Hart Technologies iliyoundwa kwa shule, walimu, wanafunzi na wasimamizi nchini Kenya—rekodi za wanafunzi, tathmini za CBC/CBE, kadi za ripoti, orodha za ubora, ratiba na uendeshaji wa shule.',
      platformCta: 'Fungua Jukwaa la Mwalimu Hub',
      platformUrlNote: 'Hufungua jukwaa rasmi la Mwalimu Hub kupitia kiungo kilichowekwa na msimamizi.',
      eventsHeading: 'Matukio na Warsha Zijazo',
      eventsSub:
        'Vinjari matukio ya ana kwa ana, mtandaoni, na mseto. Kuingia kwa mwanachama kunahitajika wakati wa kuhifadhi tiketi.',
      newsHeading: 'Habari na Maarifa',
      newsSub: 'Taarifa za shirika, uchambuzi wa elimu, na matangazo rasmi.',
      opportunitiesHeading: 'Fursa na Wito wa Maombi',
      opportunitiesSub: 'Nafasi za ushirika, ufadhili wa masomo, wawezeshaji, na wito wa ushirikiano.',
      communityHeading: 'Maoni ya Jamii',
      communitySub: 'Uzoefu wa waelimishaji na wakuu wa shule katika mtandao wetu.',
      partnersHeading: 'Washirika Waliothibitishwa',
      partnersSub: 'Mitandao ya elimu na washirika wa kitaasisi wanaoshirikiana kote nchini Kenya.',
      newsletterHeading: 'Pata taarifa. Endelea kubuni.',
      newsletterSub:
        'Pokea taarifa kwa Kiswahili na Kiingereza kuhusu Teachers in Tech, Mwalimu Hub, matukio yajayo na kozi mpya.',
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
        'Teachers in Tech inaunganisha waelimishaji, teknolojia na ubunifu wa vitendo—ikiendeshwa na Hart Technologies na Sentima Limited pamoja na Mwalimu Hub na Sharp Minds Skills & Learning.',
      exploreHeading: 'Chunguza',
      learningHeading: 'Mafunzo na Rasilimali',
      contactHeading: 'Wasiliana',
      newsletterHeading: 'Pata taarifa. Endelea kubuni.',
      newsletterSub: 'Pokea taarifa za programu za walimu, matukio na kozi mpya.',
      ecosystemHeading: 'Mfumo',
      legalHeading: 'Utawala na Sheria',
      connectHeading: 'Njia Rasmi',
      copyright: 'Hart Technologies · Teachers in Tech. Haki zote zimehifadhiwa.',
      legalLinks: {
        privacy: 'Sera ya Faragha',
        terms: 'Masharti na Vigezo',
        eventTerms: 'Masharti ya Matukio',
        refunds: 'Sera ya Kurejesha Fedha',
        cookies: 'Vidakuzi na Takwimu',
      },
    },
    meta: {
      homeTitle: 'Teachers in Tech & Mwalimu Hub – Teknolojia. Elimu. Ubunifu.',
      homeDesc:
        'Makao rasmi ya kidijitali ya Hart Technologies, Mwalimu Hub, Teachers in Tech, Sentima Limited, na Sharp Minds Skills & Learning.',
      aboutTitle: 'Kuhusu Sisi – Hart Technologies na Teachers in Tech',
      aboutDesc: 'Dhamira, maono, na majukumu katika mfumo wa Hart Technologies, Mwalimu Hub, Teachers in Tech, Sentima Limited na Sharp Minds Skills & Learning.',
      leadershipTitle: 'Uongozi na Timu – Teachers in Tech na Mwalimu Hub',
      ourWorkTitle: 'Kazi Yetu na Mipango – Teachers in Tech',
      platformTitle: 'Mwalimu Hub – Mfumo wa Kidijitali wa Usimamizi wa Shule',
      teachersInTechTitle: 'Teachers in Tech – Ujuzi wa Kidijitali na AI kwa Walimu',
      teachersInTechDesc: 'Mpango wa teknolojia ya elimu na maendeleo ya walimu unaoendeshwa na Hart Technologies na Sentima Limited.',
      teachersWithIdeasTitle: 'Teachers with Ideas – Maonesho ya Ubunifu wa Elimu',
      teachersWithIdeasDesc: 'Maonesho ya ubunifu yanayounganisha mwalimu mmoja na wanafunzi wawili katika mikondo nane ya teknolojia na elimu.',
      learningTitle: 'Sharp Minds Skills & Learning – Kozi za Mtandaoni',
      learningDesc: 'Gundua kozi za Kiingereza, mawasiliano, uandishi wa kitaaluma, ujuzi wa kidijitali na AI kutoka kwa walimu waliothibitishwa.',
      eventsTitle: 'Matukio na Warsha – Teachers in Tech na Mwalimu Hub',
      newsTitle: 'Habari na Maarifa – Teachers in Tech na Mwalimu Hub',
      opportunitiesTitle: 'Fursa – Teachers in Tech na Mwalimu Hub',
      resourcesTitle: 'Rasilimali na Machapisho – Teachers in Tech na Mwalimu Hub',
      partnersTitle: 'Washirika – Teachers in Tech na Mwalimu Hub',
      communityTitle: 'Jamii – Teachers in Tech na Mwalimu Hub',
      contactTitle: 'Wasiliana Nasi – Teachers in Tech na Mwalimu Hub',
      accountTitle: 'Jiunge Nasi – Teachers in Tech na Mwalimu Hub',
      adminTitle: 'Utawala – Teachers in Tech na Mwalimu Hub',
      legalTitle: 'Sheria na Utawala – Teachers in Tech na Mwalimu Hub',
    },
  },
};
