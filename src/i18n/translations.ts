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
        'Education is changing faster than ever, yet teachers and school leaders are often expected to navigate digital tools, CBC/CBE assessments, and AI with very little practical support. Mwalimu Hub Kenya brings educators, school administrators, learners, and mission-aligned partners together in one connected ecosystem—turning everyday challenges into practical, confidence-building progress.',
      missionTitle: 'Mission',
      missionBody:
        'To connect educators, strengthen learning institutions, and expand equitable educational opportunities across Kenya through practical technology, honest professional development, and collaborative programmes built around real classroom life.',
      visionTitle: 'Vision',
      visionBody:
        'A thriving Kenyan education ecosystem where every teacher, school leader, and learner is thoughtfully equipped to use technology with confidence, ethics, and lasting impact.',
      programmesHeading: 'Featured Programmes & Initiatives',
      programmesSub:
        'Each initiative tackles a different part of the education journey—from building teacher confidence with digital tools and AI, to giving educators and learners a stage to test real classroom ideas and supporting schools with better everyday systems.',
      platformHeading: 'Mwalimu Hub — Digital School Management & Learning Platform',
      platformSub:
        'A flagship product of Hart Technologies designed around the daily realities of Kenyan schools, teachers, learners, and administrators. From learner records and CBC/CBE assessment marks to report cards, merit lists, timetables, and school communication, Mwalimu Hub brings scattered paperwork into one calm, reliable workspace.',
      platformCta: 'Access Mwalimu Hub Platform',
      platformUrlNote: 'Opens the separate Mwalimu Hub platform at the URL configured by the administrator.',
      eventsHeading: 'Upcoming Events & Workshops',
      eventsSub:
        'Join practical in-person, virtual, and hybrid workshops, forums, and educator convenings across Kenya. Anyone can browse schedules and details freely; member sign-in is only needed when reserving or purchasing event tickets.',
      newsHeading: 'News & Insights',
      newsSub:
        'Follow official announcements, practical commentary on classroom technology and AI, CBC/CBE reflections, and stories from across the Hart Technologies, Mwalimu Hub, Teachers in Tech, and Sharp Minds ecosystem.',
      opportunitiesHeading: 'Opportunities & Calls',
      opportunitiesSub:
        'Explore verified fellowships, scholarships, facilitation calls, educator opportunities, and institutional partnership invitations published directly by our team.',
      communityHeading: 'Community Perspectives',
      communitySub:
        'Hear real experiences, classroom reflections, and collaboration highlights from teachers, school leaders, and partners working to make digital learning practical across Kenya.',
      partnersHeading: 'Verified Partners',
      partnersSub:
        'Lasting educational change takes committed partners who understand schools. Meet the organisations collaborating with us to strengthen teacher development and practical learning—every partnership listed here is formally verified.',
      newsletterHeading: 'Stay informed. Keep innovating.',
      newsletterSub:
        'Receive thoughtful bilingual updates on Teachers in Tech workshops, Mwalimu Hub improvements, upcoming events, Teachers with Ideas announcements, and new learning opportunities—sent only when we have something genuinely useful to share.',
      contactHeading: 'Get in touch with our team',
      contactSub:
        'Whether you are a teacher with a question, a headteacher exploring Mwalimu Hub, a school team curious about Teachers with Ideas, or an organisation exploring partnership, we are glad to hear from you.',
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
        'A connected education and technology ecosystem linking Hart Technologies, Mwalimu Hub, Teachers in Tech (powered with Sentima Limited), and Sharp Minds Skills & Learning—built to support Kenyan educators, schools, and learners with clarity and practical tools.',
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
        'Elimu inabadilika kwa kasi kubwa, lakini mara nyingi walimu na wakuu wa shule wanatarajiwa kutumia zana za kidijitali, tathmini za CBC/CBE, na AI bila mwongozo wa vitendo. Mwalimu Hub Kenya inawaleta pamoja walimu, wasimamizi wa shule, wanafunzi, na washirika katika mfumo mmoja unaogeuza changamoto za kila siku kuwa hatua zenye ujasiri.',
      missionTitle: 'Dhamira',
      missionBody:
        'Kuunganisha waelimishaji, kuimarisha taasisi za kujifunzia, na kupanua fursa za elimu zenye usawa kote Kenya kupitia teknolojia ya vitendo, maendeleo endelevu ya kitaaluma, na mipango inayojali uhalisia wa darasa.',
      visionTitle: 'Maono',
      visionBody:
        'Mfumo thabiti wa elimu nchini Kenya ambapo kila mwalimu, kiongozi wa shule, na mwanafunzi anawezeshwa kutumia teknolojia kwa ujasiri, maadili, na matokeo chanya yanayodumu.',
      programmesHeading: 'Mipango na Miradi Maarufu',
      programmesSub:
        'Kila mpango unashughulikia sehemu maalum ya safari ya elimu—kuanzia kuwajengea walimu ujasiri wa kidijitali na AI, hadi kuwapa walimu na wanafunzi jukwaa la kujaribu mawazo ya ubunifu na kuimarisha mifumo ya shule.',
      platformHeading: 'Mwalimu Hub — Mfumo wa Kidijitali wa Usimamizi wa Shule',
      platformSub:
        'Bidhaa kuu ya Hart Technologies iliyoundwa kwa uhalisia wa kila siku wa shule, walimu, wanafunzi na wasimamizi nchini Kenya—ikileta rekodi za wanafunzi, alama za CBC/CBE, kadi za ripoti, orodha za ubora, ratiba na mawasiliano ya shule katika mfumo mmoja ulio rahisi na wa kuaminika.',
      platformCta: 'Fungua Jukwaa la Mwalimu Hub',
      platformUrlNote: 'Hufungua jukwaa rasmi la Mwalimu Hub kupitia kiungo kilichowekwa na msimamizi.',
      eventsHeading: 'Matukio na Warsha Zijazo',
      eventsSub:
        'Shiriki katika warsha za vitendo za ana kwa ana, mtandaoni, na mseto, makongamano na mikutano ya walimu kote Kenya. Kila mtu anaweza kuvinjari ratiba bure; kuingia kunahitajika tu wakati wa kuhifadhi au kununua tiketi.',
      newsHeading: 'Habari na Maarifa',
      newsSub:
        'Fuata matangazo rasmi, uchambuzi wa vitendo kuhusu teknolojia ya darasani na AI, tafakari za CBC/CBE, na hadithi kutoka kote kwenye mfumo wa Hart Technologies, Mwalimu Hub, Teachers in Tech, na Sharp Minds.',
      opportunitiesHeading: 'Fursa na Wito wa Maombi',
      opportunitiesSub:
        'Gundua nafasi zilizothibitishwa za ushirika, ufadhili wa masomo, uwezeshaji, fursa za walimu, na mialiko ya ushirikiano wa kitaasisi inayochapishwa moja kwa moja na timu yetu.',
      communityHeading: 'Maoni ya Jamii',
      communitySub:
        'Sikiliza uzoefu halisi, tafakari za darasani, na mafanikio ya ushirikiano kutoka kwa walimu, viongozi wa shule, na washirika wanaofanya kujifunza kidijitali kuwa rahisi na chenye manufaa.',
      partnersHeading: 'Washirika Waliothibitishwa',
      partnersSub:
        'Mabadiliko ya kweli ya elimu yanahitaji washirika wanaoelewa shule. Kutana na mashirika yanayoshirikiana nasi kuimarisha maendeleo ya walimu na mafunzo ya vitendo—kila mshirika hapa amethibitishwa rasmi.',
      newsletterHeading: 'Pata taarifa. Endelea kubuni.',
      newsletterSub:
        'Pokea taarifa za kina kwa Kiswahili na Kiingereza kuhusu warsha za Teachers in Tech, maboresho ya Mwalimu Hub, matukio yajayo, matangazo ya Teachers with Ideas, na fursa mpya za kujifunza.',
      contactHeading: 'Wasiliana na timu yetu',
      contactSub:
        'Iwe wewe ni mwalimu mwenye swali, mwalimu mkuu anayechunguza Mwalimu Hub, timu ya shule inayopendezwa na Teachers with Ideas, au shirika linalotafuta ushirikiano, tunafurahi kusikia kutoka kwako.',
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
        'Mfumo uliounganishwa wa elimu na teknolojia unaounganisha Hart Technologies, Mwalimu Hub, Teachers in Tech (kwa ushirikiano na Sentima Limited), na Sharp Minds Skills & Learning—kwa ajili ya kusaidia walimu, shule, na wanafunzi nchini Kenya kwa uwazi na zana za vitendo.',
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
