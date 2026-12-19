import { useEffect, useMemo, useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { fetchPublishedTeam } from '../lib/public-data.ts';
import { SafeImage } from '../components/SafeImage.tsx';
import { PageHeader } from '../components/sections/PageHeader.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';
import type { TeamMemberRecord } from '../types/database.ts';

function getInitials(name: string): string {
  const parts = name
    .replace(/^(Dr\.|Prof\.|Mr\.|Mrs\.|Ms\.)\s+/i, '')
    .trim()
    .split(/\s+/);
  return parts
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function LeadershipPage() {
  const { locale, t, pickText } = useLanguage();
  const [members, setMembers] = useState<TeamMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const personJsonLd = useMemo(
    () =>
      members.length > 0
        ? members.map((member) => ({
            '@type': 'Person',
            name: member.name,
            jobTitle: member.roleEn,
            description: member.bioEn || undefined,
            image: member.photoUrl || undefined,
            worksFor: {
              '@type': 'Organization',
              name: 'Hart Technologies',
            },
          }))
        : undefined,
    [members],
  );

  usePageSeo(t.meta.leadershipTitle, t.meta.aboutDesc, personJsonLd);

  useEffect(() => {
    let active = true;
    fetchPublishedTeam().then((res) => {
      if (!active) return;
      setMembers(res.items.sort((a, b) => a.sortOrder - b.sortOrder));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PageContainer maxWidth="6xl" className="space-y-10">
      <PageHeader
        title={t.nav.leadership}
        description={
          locale === 'sw'
            ? 'Kutana na watu wanaoongoza mipango ya walimu, ubunifu wa bidhaa, ushirikiano wa taasisi, na uendeshaji wa teknolojia ya elimu kote nchini Kenya—kwa lengo la kuhakikisha teknolojia inawahudumia waelimishaji na wanafunzi kwa uhalisia.'
            : 'Meet the people guiding our educator programmes, product direction, institutional partnerships, and everyday education technology work across Kenya—committed to keeping every tool and initiative grounded in real classroom needs.'
        }
      />

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
          <SkeletonCard heightClass="h-80" />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {members.map((member) => (
            <article
              key={member.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-gradient-to-br from-[#102B55] to-[#173A72] flex items-center justify-center border-b border-slate-200">
                {member.photoUrl ? (
                  <SafeImage
                    src={member.photoUrl}
                    alt={member.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="w-16 h-16 rounded-full bg-white/15 border border-white/25 flex items-center justify-center font-display text-xl font-bold text-white tracking-wide"
                  >
                    {getInitials(member.name)}
                  </span>
                )}
              </div>
              <div className="p-5 space-y-2 flex-1">
                <p className="text-xs text-[#2563EB] font-semibold">
                  {pickText(member.roleEn, member.roleSw)}
                </p>
                <h2 className="font-display text-lg font-bold text-[#102B55]">{member.name}</h2>
                {(member.bioEn || member.bioSw) && (
                  <p className="text-sm text-[#64748B] leading-relaxed">
                    {pickText(member.bioEn || '', member.bioSw || '')}
                  </p>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </PageContainer>
  );
}
