import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description: string;
  notice?: string;
}

export function PageHeader({ eyebrow, title, description, notice }: PageHeaderProps) {
  const { t } = useLanguage();

  return (
    <header className="space-y-4 max-w-3xl">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
        {eyebrow || t.brandName}
      </p>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#102B55] text-balance leading-tight">
        {title}
      </h1>
      <p className="text-base sm:text-lg text-[#64748B] leading-relaxed">{description}</p>
      {notice && (
        <div className="bg-white border border-dashed border-slate-300 rounded-xl px-4 py-3 text-xs text-[#64748B]">
          {notice}
        </div>
      )}
    </header>
  );
}
