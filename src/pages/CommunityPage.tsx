import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedTestimonials } from '../lib/public-data.ts';
import { GENERATED_MEDIA } from '../data/previewContent.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { TestimonialRecord } from '../types/database.ts';

export function CommunityPage() {
  const { locale, t, pickText } = useLanguage();
  usePageSeo(t.meta.communityTitle, t.sections.communitySub);

  const [testimonials, setTestimonials] = useState<TestimonialRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetchPublishedTestimonials().then((res) => {
      if (!active) return;
      setTestimonials(res.items);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageContainer maxWidth="6xl" className="space-y-12">
      <PageHeader title={t.nav.community} description={t.sections.communitySub} />

      <section className="space-y-6">
        <div className="space-y-2 max-w-3xl">
          <h2 className="font-display text-2xl font-bold text-[#102B55]">
            {locale === 'sw' ? 'Shuhuda na Hadithi za Mafanikio' : 'Testimonials & Community Experiences'}
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            {locale === 'sw'
              ? 'Teknolojia ya elimu ina maana pale tu inapomsaidia mwalimu na mwanafunzi katika darasa la kawaida. Sehemu hii inakusanya sauti, tafakari, na picha kutoka kwenye warsha na shughuli zetu kote nchini.'
              : 'Education technology only matters when it makes a real difference for teachers and learners in everyday classrooms. This space brings together voices, reflections, and moments captured across our workshops and collaborative activities.'}
          </p>
        </div>
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <SkeletonCard heightClass="h-40" />
            <SkeletonCard heightClass="h-40" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {testimonials.map((item) => (
              <blockquote
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <p className="text-base text-[#172033] leading-relaxed">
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
        )}
      </section>

      <section className="space-y-6">
        <h2 className="font-display text-2xl font-bold text-[#102B55]">
          {locale === 'sw' ? 'Picha za Shughuli za Jamii' : 'Ecosystem Gallery'}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              src: GENERATED_MEDIA.heroEducators,
              captionEn: 'Educator curriculum collaboration session',
              captionSw: 'Kikao cha ushirikiano wa mitaala kwa walimu',
            },
            {
              src: GENERATED_MEDIA.teacherDev,
              captionEn: 'Instructional technology workshop',
              captionSw: 'Warsha ya teknolojia ya ufundishaji',
            },
            {
              src: GENERATED_MEDIA.digitalEd,
              captionEn: 'STEM and digital learning lab',
              captionSw: 'Maabara ya kujifunzia ya STEM na kidijitali',
            },
          ].map((photo) => (
            <figure
              key={photo.src}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <div className="aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={photo.src}
                  alt={locale === 'sw' ? photo.captionSw : photo.captionEn}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="p-4 text-xs text-[#64748B]">
                {locale === 'sw' ? photo.captionSw : photo.captionEn}
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </PageContainer>
  );
}
