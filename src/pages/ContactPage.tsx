import { Link } from 'react-router-dom';
import { ArrowRight, Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { trackEvent } from '../lib/analytics.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { EditorialPageBanner } from '../components/sections/EditorialPageBanner.tsx';
import { ContactForm } from '../components/ContactForm.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

export function ContactPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, localizedPath, pickText } = useLanguage();
  const isSw = locale === 'sw';
  usePageSeo(t.meta.contactTitle, t.sections.contactSub);

  return (
    <div className="bg-[#F4F7FB]">
      <EditorialPageBanner
        eyebrow={isSw ? 'Wasiliana Nasi' : 'Get in Touch'}
        title={t.nav.contact}
        description={
          isSw
            ? 'Iwe wewe ni mwalimu anayetafuta mafunzo, mkuu wa shule anayetaka kuchunguza Mwalimu Hub, mwanafunzi anayeuliza kuhusu kozi za Sharp Minds, au mshirika anayependa kushirikiana—tungependa kusikia kutoka kwako.'
            : 'Whether you are an educator exploring Teachers in Tech, a school leader curious about Mwalimu Hub, a learner asking about Sharp Minds courses, or an organisation exploring a partnership, our team is ready to connect.'
        }
        imageSrc={GENERATED_MEDIA.schoolAdminDesk}
      >
        <Link
          to={localizedPath('/products/mwalimu-hub')}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-white/10 hover:bg-white/20 border border-white/25 text-white text-sm font-semibold rounded-lg transition-colors min-h-[44px]"
        >
          <span>{isSw ? 'Gundua ukurasa wa bidhaa ya Mwalimu Hub' : 'Explore the Mwalimu Hub product page'}</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </Link>
      </EditorialPageBanner>

      <div className="py-12 lg:py-16">
      <div className="max-w-[1480px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#102B55]">
                  {isSw ? 'Maswali ya Jumla & Ushirikiano' : 'General Enquiries & Partnerships'}
                </p>
                <a
                  href={`mailto:${OFFICIAL_EMAILS.info}`}
                  onClick={() => trackEvent('contact_click', { source: 'contact_page_info' })}
                  className="font-medium text-[#2563EB] hover:underline break-all block"
                >
                  {OFFICIAL_EMAILS.info}
                </a>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {isSw
                    ? 'Tumia barua pepe hii kwa maswali kuhusu Teachers in Tech, Teachers with Ideas, kozi za Sharp Minds, na ushirikiano.'
                    : 'Best for Teachers in Tech, Teachers with Ideas interest, Sharp Minds enquiries, events, and institutional partnerships.'}
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
              <Mail className="w-4 h-4 text-[#2563EB] shrink-0 mt-1" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xs font-semibold text-[#102B55]">
                  {isSw ? 'Kituo cha Msaada' : 'Support Centre'}
                </p>
                <a
                  href={`mailto:${OFFICIAL_EMAILS.support}`}
                  onClick={() => trackEvent('contact_click', { source: 'contact_page_support' })}
                  className="font-medium text-[#2563EB] hover:underline break-all block"
                >
                  {OFFICIAL_EMAILS.support}
                </a>
                <p className="text-xs text-[#64748B] leading-relaxed">
                  {isSw
                    ? 'Tumia barua pepe hii kwa msaada wa kiufundi, tiketi za matukio, au maswali ya akaunti.'
                    : 'Best for technical help, member account questions, event ticket assistance, and platform support.'}
                </p>
              </div>
            </div>

            {settings.contactPhone && (
              <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
                <Phone className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">
                    {isSw ? 'Simu' : 'Telephone'}
                  </p>
                  <p className="font-medium text-[#102B55] tabular-nums">{settings.contactPhone}</p>
                </div>
              </div>
            )}

            {pickText(settings.locationEn || '', settings.locationSw || '') && (
              <div className="flex items-start gap-3 pt-2 border-t border-slate-100">
                <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">
                    {isSw ? 'Mahali' : 'Location'}
                  </p>
                  <p className="font-medium text-[#102B55]">
                    {pickText(settings.locationEn || '', settings.locationSw || '')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-4">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-[#102B55]">
              {isSw ? 'Tutumie Ujumbe Moja kwa Moja' : 'Send Us a Message'}
            </h2>
            <p className="text-sm text-[#64748B]">
              {isSw
                ? 'Shiriki maelezo yako hapa chini na timu husika itawasiliana nawe.'
                : 'Share a few details below and the right team member will follow up with you.'}
            </p>
          </div>
          <ContactForm />
        </div>
      </div>
      </div>
    </div>
  );
}
