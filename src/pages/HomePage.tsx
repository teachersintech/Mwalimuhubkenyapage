import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { motion } from 'motion/react';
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
import { HeroShowcase } from '../components/HeroMotionReel.tsx';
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
  const { locale, t, localizedPath, pickText } = useLanguage();

  usePageSeo(t.meta.homeTitle, t.meta.homeDesc);

  const [programmes, setProgrammes] = useState<ProgrammeRecord[]>([]);
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [articles, setArticles] = useState<ArticleRecord[]>([]);
  const [opportunities, setOpportunities] = useState<OpportunityRecord[]>([]);
  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [partners, setPartners] = useState<PartnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [activePillar, setActivePillar] = useState(0);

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
      {/* Full-Bleed GPU Auto-Playing Hero (Isolated state: zero lag / zero parent re-renders) */}
      <HeroShowcase
        locale={locale}
        eyebrow={t.hero.eyebrow}
        headline={pickText(settings.taglineEn, settings.taglineSw)}
        subtitle={pickText(
          settings.supportMessageEn || t.hero.subtitle,
          settings.supportMessageSw || t.hero.subtitle,
        )}
        primaryCtaLabel={t.hero.primaryCta}
        primaryCtaTo={localizedPath('/our-work')}
        secondaryCtaLabel={t.hero.secondaryCta}
        secondaryCtaTo={localizedPath('/events')}
        primaryCaption={t.hero.visualCaption}
      />

      {/* 4-Column Interactive Ecosystem Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 py-8 sm:py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7">
          {t.strips.pillars.map((pillar, idx) => {
            const isSelected = activePillar === idx;
            const pillarLinks = ['/our-work', '/events', '/platform', '/partners'];
            return (
              <div
                key={pillar.title}
                onMouseEnter={() => setActivePillar(idx)}
                onFocus={() => setActivePillar(idx)}
                onClick={() => setActivePillar(idx)}
                className="relative text-left space-y-1.5 min-w-0 pb-4 pt-2 cursor-pointer group rounded-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <p
                    className={`text-xs font-mono font-medium tabular-nums transition-colors ${
                      isSelected ? 'text-[#2563EB]' : 'text-[#64748B] group-hover:text-[#2563EB]'
                    }`}
                  >
                    0{idx + 1}
                  </p>
                  <Link
                    to={localizedPath(pillarLinks[idx] ?? '/our-work')}
                    aria-label={pillar.title}
                    className={`text-xs font-semibold inline-flex items-center gap-1 transition-opacity focus-visible:opacity-100 ${
                      isSelected
                        ? 'opacity-100 text-[#2563EB]'
                        : 'opacity-0 group-hover:opacity-100 text-[#2563EB]'
                    }`}
                  >
                    <span>{t.common.learnMore}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <h2 className="font-display text-base sm:text-[1.05rem] font-semibold text-[#102B55]">
                  {pillar.title}
                </h2>
                <p className="text-sm text-[#64748B] leading-relaxed">{pillar.detail}</p>
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-slate-200"
                />
                {isSelected && (
                  <motion.span
                    layoutId="activeHeroPillar"
                    aria-hidden="true"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-[#2563EB]"
                  />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Introduction, Mission, Vision & Mwalimu Hub Tool Information */}
      <section className="py-16 lg:py-20">
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-10">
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
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-10">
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
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 space-y-8">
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
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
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
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-10">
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
        <div className="max-w-[1620px] w-full mx-auto px-4 sm:px-6 lg:px-8 xl:px-10 grid grid-cols-1 lg:grid-cols-12 gap-12">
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
