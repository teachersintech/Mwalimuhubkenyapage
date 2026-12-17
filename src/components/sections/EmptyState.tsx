import { Button } from '../ui/Button.tsx';
import { useLanguage } from '../../i18n/LanguageContext.tsx';

interface EmptyStateProps {
  title?: string;
  description?: string;
  onReset?: () => void;
  resetLabel?: string;
}

export function EmptyState({
  title,
  description,
  onReset,
  resetLabel,
}: EmptyStateProps) {
  const { locale, t } = useLanguage();

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-4">
      <h3 className="font-display text-lg font-bold text-[#102B55]">
        {title || t.common.noResults}
      </h3>
      {description && (
        <p className="text-sm text-[#64748B] max-w-md mx-auto leading-relaxed">{description}</p>
      )}
      {onReset && (
        <div>
          <Button variant="outline" size="sm" onClick={onReset}>
            {resetLabel || (locale === 'sw' ? 'Ondoa Vichujio' : 'Clear Filters')}
          </Button>
        </div>
      )}
    </div>
  );
}
