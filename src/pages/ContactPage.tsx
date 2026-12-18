import { Mail, MapPin, Phone } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { OFFICIAL_EMAILS } from '../lib/ecosystem.ts';
import { trackEvent } from '../lib/analytics.ts';
import { ContactForm } from '../components/ContactForm.tsx';
import type { SiteSettingsPublic } from '../types/database.ts';

export function ContactPage({ settings }: { settings: SiteSettingsPublic }) {
  const { locale, t, pickText } = useLanguage();
  usePageSeo(t.meta.contactTitle, t.sections.contactSub);

  return (
    <div className="py-12 lg:py-16">
      <div className="max-w-[1480px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {t.brandName}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55]">
              {t.nav.contact}
            </h1>
            <p className="text-base text-[#64748B] leading-relaxed">{t.sections.contactSub}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xs text-[#64748B]">
                  {locale === 'sw' ? 'Maswali ya Jumla' : 'General Enquiries'}
                </p>
                <a
                  href={`mailto:${OFFICIAL_EMAILS.info}`}
                  onClick={() => trackEvent('contact_click', { source: 'contact_page_info' })}
                  className="font-medium text-[#102B55] hover:text-[#2563EB] hover:underline break-all block"
                >
                  {OFFICIAL_EMAILS.info}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Mail className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <p className="text-xs text-[#64748B]">
                  {locale === 'sw' ? 'Kituo cha Msaada' : 'Support Centre'}
                </p>
                <a
                  href={`mailto:${OFFICIAL_EMAILS.support}`}
                  onClick={() => trackEvent('contact_click', { source: 'contact_page_support' })}
                  className="font-medium text-[#102B55] hover:text-[#2563EB] hover:underline break-all block"
                >
                  {OFFICIAL_EMAILS.support}
                </a>
              </div>
            </div>

            {settings.contactPhone && (
              <div className="flex items-start gap-3">
                <Phone className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">
                    {locale === 'sw' ? 'Simu' : 'Telephone'}
                  </p>
                  <p className="font-medium text-[#102B55] tabular-nums">{settings.contactPhone}</p>
                </div>
              </div>
            )}

            {pickText(settings.locationEn || '', settings.locationSw || '') && (
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-[#64748B]">
                    {locale === 'sw' ? 'Mahali' : 'Location'}
                  </p>
                  <p className="font-medium text-[#102B55]">
                    {pickText(settings.locationEn || '', settings.locationSw || '')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <ContactForm />
        </div>
      </div>
    </div>
  );
}
