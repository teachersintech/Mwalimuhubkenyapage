import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchVerifiedPartners } from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { EditorialPageBanner } from '../components/sections/EditorialPageBanner.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { PartnerRecord } from '../types/database.ts';

export function PartnersPage() {
  const { locale, t, localizedPath, pickText } = useLanguage();
  usePageSeo(t.meta.partnersTitle, t.sections.partnersSub);

  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchVerifiedPartners().then((res) => {
      if (!active) return;
      setPartners(res.items.sort((a, b) => a.sortOrder - b.sortOrder));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="bg-[#F4F7FB]">
      <EditorialPageBanner
        eyebrow={locale === 'sw' ? 'Ushirikiano wa Uwazi' : 'Verified Collaborations'}
        title={t.nav.partners}
        description={t.sections.partnersSub}
        imageSrc={GENERATED_MEDIA.youthPresentation}
      />

      <PageContainer maxWidth="6xl" className="space-y-10">

      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {locale === 'sw' ? 'Kampuni Mama' : 'Founding Organisation'}
          </p>
          <h2 className="font-display text-xl font-bold text-[#102B55]">Hart Technologies</h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {locale === 'sw'
              ? 'Hart Technologies ni kampuni mama ya teknolojia iliyo nyuma ya Mwalimu Hub na mwanzilishi mwenza wa mpango wa Teachers in Tech. Inalenga kujenga zana za kidijitali zinazoelewa uhalisia wa shule za Kenya na kubadilisha teknolojia kuwa suluhisho la vitendo kwa walimu, wasimamizi, na wanafunzi.'
              : 'Hart Technologies is the parent technology company behind Mwalimu Hub and a founding organisation of the Teachers in Tech programme. It works at the intersection of technology, education, and practical innovation—turning complex systems into reliable tools tailored for Kenyan schools, teachers, and learners.'}
          </p>
        </div>
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            {locale === 'sw' ? 'Mshirika wa Mpango' : 'Programme Partner'}
          </p>
          <h2 className="font-display text-xl font-bold text-[#102B55]">Sentima Limited</h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {locale === 'sw'
              ? 'Sentima Limited ni mshirika muhimu katika mpango wa Teachers in Tech, ikishirikiana kuunga mkono maendeleo ya kitaaluma ya walimu na mijadala ya teknolojia ya elimu. Kwa uwazi kamili, ushirikiano huu unahusu mpango wa Teachers in Tech pekee na haimaanishi kwamba Sentima Limited inamiliki Mwalimu Hub.'
              : 'Sentima Limited is a valued partner in the Teachers in Tech programme, collaborating to support educator capacity-building, outreach, and practical education technology initiatives. For complete clarity, this partnership supports Teachers in Tech and does not imply ownership of Mwalimu Hub.'}
          </p>
        </div>
      </section>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <SkeletonCard heightClass="h-48" />
          <SkeletonCard heightClass="h-48" />
          <SkeletonCard heightClass="h-48" />
        </div>
      ) : partners.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {partners.map((partner) => (
            <article
              key={partner.id}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-3">
                {partner.logoUrl && (
                  <div className="h-14 flex items-center">
                    <SafeImage
                      src={partner.logoUrl}
                      alt={partner.name}
                      className="h-12 w-auto object-contain"
                    />
                  </div>
                )}
                <h2 className="font-display text-lg font-bold text-[#102B55]">{partner.name}</h2>
                {(partner.descriptionEn || partner.descriptionSw) && (
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    {pickText(partner.descriptionEn || '', partner.descriptionSw || '')}
                  </p>
                )}
              </div>
              {partner.websiteUrl && (
                <a
                  href={partner.websiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  <span>{locale === 'sw' ? 'Tovuti ya Mshirika' : 'Partner Website'}</span>
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl p-8 space-y-4 max-w-3xl">
          <h2 className="font-display text-xl font-bold text-[#102B55]">
            {locale === 'sw' ? 'Washirika Waliothibitishwa Pekee' : 'Verified Partners Only'}
          </h2>
          <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
            {locale === 'sw'
              ? 'Kwa mujibu wa viwango vyetu vya uwazi, hatuchapishi nembo au majina ya washirika wa kubuni. Mashirika yaliyothibitishwa rasmi yataongezwa kupitia Dashibodi ya Utawala.'
              : 'In keeping with organisational accuracy standards, no partnerships or institutional endorsements are fabricated. Verified partner profiles, logos, and collaboration briefs appear here once approved in the Administration Dashboard.'}
          </p>
          <Link
            to={localizedPath('/contact')}
            className="inline-flex items-center px-5 py-2.5 bg-[#2563EB] text-white text-xs font-semibold rounded-lg hover:bg-[#1D4ED8]"
          >
            {locale === 'sw' ? 'Wasiliana Kuhusu Ushirikiano' : 'Initiate Partnership Enquiry'}
          </Link>
        </div>
      )}
      </PageContainer>
    </div>
  );
}
