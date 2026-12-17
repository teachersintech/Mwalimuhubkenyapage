import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { PageContainer } from '../components/ui/index.ts';

export type LegalDocKey = 'privacy' | 'terms' | 'events-terms' | 'refund-policy' | 'cookies';

const LEGAL_COPY: Record<
  LegalDocKey,
  {
    titleEn: string;
    titleSw: string;
    updatedEn: string;
    updatedSw: string;
    sectionsEn: { heading: string; body: string }[];
    sectionsSw: { heading: string; body: string }[];
  }
> = {
  privacy: {
    titleEn: 'Privacy Policy',
    titleSw: 'Sera ya Faragha',
    updatedEn: 'Effective: January 2026 · Aligned with Kenya Data Protection Act, 2019',
    updatedSw: 'Inatumika tangu: Januari 2026 · Kulingana na Sheria ya Ulinzi wa Data Kenya, 2019',
    sectionsEn: [
      {
        heading: '1. Information We Collect',
        body: 'Mwalimu Hub Kenya collects member profile details (full name, email address, telephone number, preferred language), event registration history, and communication preferences solely to deliver educator development programmes, issue QR event passes, and share requested updates.',
      },
      {
        heading: '2. Data Isolation & Security',
        body: 'Personal member data is stored in isolated user records accessible only to the verified account owner and authorised Mwalimu Hub Kenya administrators. Authentication tokens are managed securely over encrypted connections, and payment provider credentials are never stored in browser storage.',
      },
      {
        heading: '3. Member Rights & Data Requests',
        body: 'Under the Kenya Data Protection Act (2019), you have the right to access, correct, export, or request deletion of your personal records. You can manage profile details directly inside your Dashboard or write to info@mwalimuhub.or.ke.',
      },
    ],
    sectionsSw: [
      {
        heading: '1. Taarifa Tunazokusanya',
        body: 'Mwalimu Hub Kenya hukusanya taarifa za wasifu wa mwanachama (jina kamili, barua pepe, nambari ya simu, lugha unayopendelea), historia ya usajili wa matukio, na mapendeleo ya mawasiliano kwa madhumuni ya kutoa mipango ya walimu, tiketi za QR, na taarifa ulizoomba.',
      },
      {
        heading: '2. Usalama na Utenganishaji wa Data',
        body: 'Taarifa binafsi za wanachama huhifadhiwa kwa usalama wa hali ya juu na hupatikana tu kwa mmiliki wa akaunti aliyethibitishwa na wasimamizi walioidhinishwa wa Mwalimu Hub Kenya.',
      },
      {
        heading: '3. Haki za Mwanachama',
        body: 'Kwa mujibu wa Sheria ya Ulinzi wa Data ya Kenya (2019), una haki ya kuona, kusahihisha, au kuomba kufutwa kwa rekodi zako binafsi kupitia Dashibodi yako au kwa kuandikia info@mwalimuhub.or.ke.',
      },
    ],
  },
  terms: {
    titleEn: 'Terms of Use',
    titleSw: 'Masharti ya Matumizi',
    updatedEn: 'Effective: January 2026',
    updatedSw: 'Inatumika tangu: Januari 2026',
    sectionsEn: [
      {
        heading: '1. Acceptance of Terms',
        body: 'By accessing the Mwalimu Hub Kenya website, educator community tools, and member dashboard, visitors and registered members agree to use published guides, discussions, and services lawfully and in good faith.',
      },
      {
        heading: '2. Account Responsibility',
        body: 'Members are responsible for safeguarding their login credentials and providing accurate contact details for event attendance and communication purposes.',
      },
      {
        heading: '3. Intellectual Property & Licensing',
        body: 'Organisational toolkits, workshop curricula, and research publications remain the property of Mwalimu Hub Kenya or attributed partner authors. Classroom materials marked for open educational use may be used freely in non-commercial Kenyan school settings with attribution.',
      },
    ],
    sectionsSw: [
      {
        heading: '1. Kukubali Masharti',
        body: 'Kwa kutumia tovuti ya Mwalimu Hub Kenya, rasilimali za walimu, na dashibodi ya wanachama, wageni na wanachama wanakubali kutumia huduma zetu kwa mujibu wa sheria na nia njema.',
      },
      {
        heading: '2. Wajibu wa Akaunti',
        body: 'Wanachama wana wajibu wa kulinda siri za kuingia na kutoa taarifa sahihi kwa ajili ya ushiriki wa matukio na mawasiliano.',
      },
      {
        heading: '3. Haki Miliki na Leseni',
        body: 'Miongozo ya shirika, mitaala ya warsha, na machapisho hubaki kuwa mali ya Mwalimu Hub Kenya au waandishi washirika. Nyenzo za darasani zilizoruhusiwa zinaweza kutumika shuleni bila malipo kwa kutaja chanzo.',
      },
    ],
  },
  'events-terms': {
    titleEn: 'Event Participation Terms',
    titleSw: 'Masharti ya Ushiriki wa Matukio',
    updatedEn: 'Effective: January 2026',
    updatedSw: 'Inatumika tangu: Januari 2026',
    sectionsEn: [
      {
        heading: '1. Registration & QR Ticket Verification',
        body: 'Attendance at physical, virtual, and hybrid Mwalimu Hub Kenya events requires a confirmed registration under your member account. Each digital QR pass admits one verified delegate unless issued under an institutional group pass.',
      },
      {
        heading: '2. Professional Conduct',
        body: 'Participants are expected to foster inclusive, constructive, and respectful professional dialogue across workshops, symposia, and online clinics.',
      },
      {
        heading: '3. Accessibility & Virtual Access',
        body: 'Virtual and hybrid session links are made available to confirmed ticket holders prior to the start time and should not be redistributed publicly.',
      },
    ],
    sectionsSw: [
      {
        heading: '1. Usajili na Uthibitisho wa Tiketi ya QR',
        body: 'Kuhudhuria matukio ya ana kwa ana, mtandaoni, na mseto kunahitaji usajili uliothibitishwa chini ya akaunti yako. Kila msimbo wa QR unaruhusu mshiriki mmoja isipokuwa kwa tiketi za kikundi.',
      },
      {
        heading: '2. Maadili ya Ushiriki',
        body: 'Washiriki wanatarajiwa kudumisha majadiliano yenye heshima, ushirikishwaji, na taaluma katika warsha zote.',
      },
      {
        heading: '3. Ufikiaji Mtandaoni',
        body: 'Viungo vya vikao vya mtandaoni hutolewa kwa walio na tiketi zilizothibitishwa pekee na havipaswi kusambazwa hadharani.',
      },
    ],
  },
  'refund-policy': {
    titleEn: 'Ticket Cancellation & Refund Policy',
    titleSw: 'Sera ya Kufuta Tiketi na Kurejesha Fedha',
    updatedEn: 'Effective: January 2026',
    updatedSw: 'Inatumika tangu: Januari 2026',
    sectionsEn: [
      {
        heading: '1. Paid Ticket Verification & Cancellations',
        body: 'Paid event tickets are issued only once M-Pesa or card settlement is verified. Confirmed paid registrations may request a cancellation or delegate transfer up to 7 days before the event date by contacting info@mwalimuhub.or.ke.',
      },
      {
        heading: '2. Event Rescheduling or Format Changes',
        body: 'If an in-person convening is rescheduled or transitioned to an online format, registered delegates are notified promptly by email and retain full ticket validity or refund eligibility.',
      },
    ],
    sectionsSw: [
      {
        heading: '1. Uthibitisho wa Malipo na Kufuta Tiketi',
        body: 'Tiketi za kulipia hutolewa baada ya malipo ya M-Pesa au kadi kuthibitishwa. Unaweza kuomba kufuta au kubadilisha jina la mshiriki hadi siku 7 kabla ya tukio kupitia info@mwalimuhub.or.ke.',
      },
      {
        heading: '2. Mabadiliko ya Ratiba',
        body: 'Tukio likisogezwa mbele au kuhamishiwa mtandaoni, washiriki wataarifiwa mapema kwa barua pepe na haki zao za tiketi au marejesho zitalindwa.',
      },
    ],
  },
  cookies: {
    titleEn: 'Cookies & Essential Storage Notice',
    titleSw: 'Taarifa ya Vidakuzi na Hifadhi Muhimu',
    updatedEn: 'Effective: January 2026',
    updatedSw: 'Inatumika tangu: Januari 2026',
    sectionsEn: [
      {
        heading: '1. Strictly Essential Browser Storage',
        body: 'Mwalimu Hub Kenya uses lightweight browser storage strictly for essential functionality: persisting your English or Kiswahili language preference, caching public content in memory to save mobile data, and maintaining secure member authentication sessions.',
      },
      {
        heading: '2. Zero Third-Party Advertising Trackers',
        body: 'We do not deploy invasive third-party advertising cookies or sell visitor browsing activity.',
      },
    ],
    sectionsSw: [
      {
        heading: '1. Hifadhi Muhimu ya Kivinjari',
        body: 'Mwalimu Hub Kenya hutumia hifadhi nyepesi ya kivinjari kwa mahitaji muhimu pekee: kuhifadhi chaguo lako la lugha (Kiingereza au Kiswahili), kupunguza matumizi ya data ya simu, na kulinda kikao chako cha kuingia.',
      },
      {
        heading: '2. Hakuna Ufuatiliaji wa Matangazo',
        body: 'Hatutumii vidakuzi vya matangazo ya wahusika wengine wala hatuuzi taarifa za watumiaji.',
      },
    ],
  },
};

export function LegalPage({ docKey }: { docKey: LegalDocKey }) {
  const { locale, t, localizedPath } = useLanguage();
  const doc = LEGAL_COPY[docKey];
  const title = locale === 'sw' ? doc.titleSw : doc.titleEn;
  const updated = locale === 'sw' ? doc.updatedSw : doc.updatedEn;
  const sections = locale === 'sw' ? doc.sectionsSw : doc.sectionsEn;

  usePageSeo(`${title} – ${t.brandName}`, `${title} – ${updated}`);

  const navItems: { key: LegalDocKey; path: string; label: string }[] = [
    { key: 'privacy', path: '/legal/privacy', label: t.footer.legalLinks.privacy },
    { key: 'terms', path: '/legal/terms', label: t.footer.legalLinks.terms },
    { key: 'events-terms', path: '/legal/events-terms', label: t.footer.legalLinks.eventTerms },
    { key: 'refund-policy', path: '/legal/refund-policy', label: t.footer.legalLinks.refunds },
    { key: 'cookies', path: '/legal/cookies', label: t.footer.legalLinks.cookies },
  ];

  return (
    <PageContainer maxWidth="5xl" className="space-y-8">
      <nav aria-label={t.footer.legalHeading} className="flex flex-wrap gap-2">
        {navItems.map((item) => (
          <Link
            key={item.key}
            to={localizedPath(item.path)}
            aria-current={item.key === docKey ? 'page' : undefined}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors ${
              item.key === docKey
                ? 'bg-[#102B55] text-white border-[#102B55]'
                : 'bg-white text-[#64748B] border-slate-200 hover:text-[#102B55]'
            }`}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
          {t.footer.legalHeading}
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55]">{title}</h1>
        <p className="text-xs text-[#64748B]">{updated}</p>
      </header>

      <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        {sections.map((sec) => (
          <section key={sec.heading} className="space-y-2">
            <h2 className="font-display text-lg font-bold text-[#102B55]">{sec.heading}</h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">{sec.body}</p>
          </section>
        ))}
      </div>
    </PageContainer>
  );
}
