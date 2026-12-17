import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import {
  fetchPublishedArticles,
  fetchPublishedEvents,
  fetchPublishedOpportunities,
  fetchPublishedProgrammes,
  fetchPublishedTestimonials,
  fetchVerifiedPartners,
} from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { RevealBlock } from '../components/SectionMotion.tsx';
import { NewsletterForm } from '../components/NewsletterForm.tsx';
import { ContactForm } from '../components/ContactForm.tsx';
import { ProgrammeCard } from '../components/cards/ProgrammeCard.tsx';
import { EventCard } from '../components/cards/EventCard.tsx';
import { OpportunityCard } from '../components/cards/OpportunityCard.tsx';
import { SectionHeader } from '../components/sections/SectionHeader.tsx';
import { PlatformShowcase } from '../components/sections/PlatformShowcase.tsx';
import { MwalimuHubToolCard } from '../components/sections/MwalimuHubToolCard.tsx';
import { SkeletonCard } from '../components/ui/index.ts';
import type {
  ArticleRecord,
  EventRecord,
  OpportunityRecord,
  PartnerRecord,
  ProgrammeRecord,
  SiteSettingsPublic,
  TestimonialRecord,
} from '../types/database.ts';

interface HomePageProps {
  settings: SiteSettingsPublic;
}

export function HomePage({ settings }: HomePageProps) {
  const { t, localizedPath, pickText } = useLanguage();
  const shouldReduceMotion = useReducedMotion();

  usePageSeo(t.meta.homeTitle, t.meta.homeDesc);

  const [programmes, setProgrammes] = useState<ProgrammeRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      const [progRes, evtRes, artRes, oppRes, testRes, partRes] = await Promise.all([
        fetchPublishedProgrammes(),
        fetchPublishedEvents(),
        fetchPublishedArticles(),
        fetchPublishedOpportunities(),
        fetchPublishedTestimonials(),
        fetchVerifiedPartners(),
      ]);
      if (!active) return;
      setProgrammes(progRes.items.slice(0, 3));
      setEvents(
        evtRes.items
          .filter((e) => new Date(e.startAt).getTime() >= Date.now() - 86400000)
          .slice(0, 3),
      );
      setArticles(artRes.items.slice(0, 3));
      setOpportunities(oppRes.items.slice(0, 2));
      setTestimonials(testRes.items.slice(0, 2));
      setPartners(partRes.items);
      setLoading(false);
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      {/* Animated Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 min-w-0 flex flex-col justify-center space-y-5 sm:space-y-6"
            >
              <p className="text-xs font-semibold tracking-wider uppercase text-[#2563EB]">
                {t.hero.eyebrow}
              </p>

              <h1
                className="font-display font-bold tracking-tight text-[#102B55] text-balance leading-[1.12]"
                style={{ fontSize: 'clamp(1.75rem, 3.8vw, 3.25rem)' }}
              >
                {pickText(settings.taglineEn, settings.taglineSw)}
              </h1>

              <p className="text-sm sm:text-base lg:text-lg text-[#64748B] leading-relaxed max-w-xl">
                {pickText(
                  settings.supportMessageEn || t.hero.subtitle,
                  settings.supportMessageSw || t.hero.subtitle,
                )}
              </p>

              <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
                <Link
                  to={localizedPath('/our-work')}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 bg-[#2563EB] text-white text-sm font-semibold rounded-lg hover:bg-[#1D4ED8] transition-colors min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.primaryCta}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to={localizedPath('/events')}
                  className="inline-flex items-center gap-2 px-5 sm:px-6 py-3 bg-white text-[#102B55] border border-slate-300 text-sm font-semibold rounded-lg hover:bg-[#F4F7FB] transition-colors min-h-[44px] whitespace-nowrap shrink-0"
                >
                  <span>{t.hero.secondaryCta}</span>
                </Link>
              </div>
            </motion.div>

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.45, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 min-w-0"
            >
              <div className="relative h-full min-h-[220px] sm:min-h-[300px] lg:min-h-[400px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
                <SafeImage
                  src={GENERATED_MEDIA.heroEducators}
                  alt={t.hero.visualCaption}
                  priority
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0A1B36]/85 via-[#0A1B36]/40 to-transparent p-4 sm:p-6">
                  <p className="text-xs sm:text-sm text-white/95 font-medium leading-snug">
                    {t.hero.visualCaption}
                  </p>
                </div>
              </div>
            </motion.div>
          </div>

          {/* 4-Column Full-Width Ecosystem Strip */}
          <div className="mt-10 sm:mt-12 pt-8 sm:pt-10 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {t.strips.pillars.map((pillar, idx) => (
              <RevealBlock key={pillar.title} delay={idx * 0.04} className="space-y-1.5 min-w-0">
                <p className="text-xs font-mono font-medium text-[#2563EB] tabular-nums">
                  0{idx + 1}
                </p>
                <h2 className="font-display text-base font-semibold text-[#102B55]">
                  {pillar.title}
                </h2>
                <p className="text-sm text-[#64748B] leading-relaxed">{pillar.detail}</p>
              </RevealBlock>
            ))}
          </div>
        </div>
      </section>

      {/* Introduction, Mission, Vision & Mwalimu Hub Tool Information */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <RevealBlock className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-5 space-y-4">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] text-balance">
                {t.sections.introHeading}
              </h2>
              <p className="text-base text-[#64748B] leading-relaxed">{t.sections.introBody}</p>
              <Link
                to={localizedPath('/about')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#2563EB] hover:underline underline-offset-4 pt-2"
              >
                <span>{t.common.learnMore}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {t.sections.missionTitle}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {pickText(
                    settings.missionEn || t.sections.missionBody,
                    settings.missionSw || t.sections.missionBody,
                  )}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#102B55]">
                  {t.sections.visionTitle}
                </h3>
                <p className="text-sm text-[#64748B] leading-relaxed">
                  {pickText(
                    settings.visionEn || t.sections.visionBody,
                    settings.visionSw || t.sections.visionBody,
                  )}
                </p>
              </div>
            </div>
          </RevealBlock>

          <RevealBlock delay={0.05}>
            <MwalimuHubToolCard settings={settings} />
          </RevealBlock>
        </div>
      </section>

      {/* Featured Programmes */}
      <section className="py-16 lg:py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <SectionHeader
            title={t.sections.programmesHeading}
            subtitle={t.sections.programmesSub}
            actionLabel={t.common.viewAll}
            actionTo="/our-work"
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <SkeletonCard heightClass="h-80" />
              <SkeletonCard heightClass="h-80" />
              <SkeletonCard heightClass="h-80" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {programmes.map((prog, index) => (
                <RevealBlock key={prog.id} delay={index * 0.05}>
                  <ProgrammeCard programme={prog} surface="soft" />
                </RevealBlock>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Featured Academic Management Platform */}
      <PlatformShowcase settings={settings} variant="navy" />

      {/* Upcoming Events */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <SectionHeader
            title={t.sections.eventsHeading}
            subtitle={t.sections.eventsSub}
            actionLabel={t.common.viewAll}
            actionTo="/events"
          />

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <SkeletonCard heightClass="h-80" />
              <SkeletonCard heightClass="h-80" />
              <SkeletonCard heightClass="h-80" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((evt) => (
                <EventCard key={evt.id} event={evt} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* News & Opportunities Asymmetric Section */}
      <section className="py-16 lg:py-20 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7 space-y-6">
            <SectionHeader
              title={t.sections.newsHeading}
              subtitle={t.sections.newsSub}
              actionLabel={t.common.viewAll}
              actionTo="/news"
            />

            {loading ? (
              <div className="space-y-4">
                <SkeletonCard heightClass="h-28" />
                <SkeletonCard heightClass="h-28" />
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border-y border-slate-200">
                {articles.map((art) => (
                  <article key={art.id} className="py-5 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
                      <span className="capitalize">{art.category}</span>
                      {art.publishedAt && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums">{art.publishedAt}</span>
                        </>
                      )}
                    </div>
                    <h3 className="font-display text-lg font-bold text-[#102B55]">
                      <Link
                        to={localizedPath(`/news/${art.slug}`)}
                        className="hover:text-[#2563EB] transition-colors"
                      >
                        {pickText(art.titleEn, art.titleSw)}
                      </Link>
                    </h3>
                    <p className="text-sm text-[#64748B] leading-relaxed">
                      {pickText(art.excerptEn, art.excerptSw)}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 space-y-6">
            <SectionHeader
              title={t.sections.opportunitiesHeading}
              subtitle={t.sections.opportunitiesSub}
              actionLabel={t.common.viewAll}
              actionTo="/opportunities"
            />

            {loading ? (
              <div className="space-y-4">
                <SkeletonCard heightClass="h-36" />
                <SkeletonCard heightClass="h-36" />
              </div>
            ) : (
              <div className="space-y-4">
                {opportunities.map((opp) => (
                  <OpportunityCard key={opp.id} opportunity={opp} surface="soft" compact />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Testimonials & Verified Partners */}
      <section className="py-16 lg:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-6 space-y-6">
            <SectionHeader
              title={t.sections.communityHeading}
              subtitle={t.sections.communitySub}
              actionLabel={t.common.viewAll}
              actionTo="/community"
            />
            <div className="space-y-4">
              {testimonials.map((item) => (
                <blockquote
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
                >
                  <p className="text-sm sm:text-base text-[#172033] leading-relaxed">
                    "{pickText(item.quoteEn, item.quoteSw)}"
                  </p>
                  <footer className="text-xs text-[#64748B]">
                    <strong className="font-semibold text-[#102B55]">{item.authorName}</strong>
                    {' · '}
                    <span>{pickText(item.authorRoleEn, item.authorRoleSw)}</span>
                    {item.organisation && <span> · {item.organisation}</span>}
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 space-y-6">
            <SectionHeader
              title={t.sections.partnersHeading}
              subtitle={t.sections.partnersSub}
              actionLabel={t.common.viewAll}
              actionTo="/partners"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {partners.map((partner) => (
                <div
                  key={partner.id}
                  className="bg-white border border-slate-200 rounded-xl p-5 space-y-2"
                >
                  <p className="font-display text-sm font-bold text-[#102B55]">{partner.name}</p>
                  {partner.descriptionEn && (
                    <p className="text-xs text-[#64748B] line-clamp-3 leading-relaxed">
                      {pickText(partner.descriptionEn, partner.descriptionSw)}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Newsletter & Contact Section */}
      <section className="py-16 lg:py-20 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-5 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#102B55]">
              {t.sections.newsletterHeading}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              {t.sections.newsletterSub}
            </p>
            <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-6">
              <NewsletterForm />
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#102B55]">
              {t.sections.contactHeading}
            </h2>
            <p className="text-sm sm:text-base text-[#64748B] leading-relaxed">
              {t.sections.contactSub}
            </p>
            <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-6">
              <ContactForm />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
