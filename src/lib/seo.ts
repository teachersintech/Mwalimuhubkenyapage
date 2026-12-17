import { useEffect } from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';

export function usePageSeo(
  title: string,
  description: string,
  structuredData?: Record<string, unknown>,
): void {
  const { locale } = useLanguage();

  useEffect(() => {
    document.title = title;
    document.documentElement.lang = locale;

    const updateMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el) el.content = content;
    };

    updateMeta('meta[name="description"]', description);
    updateMeta('meta[property="og:title"]', title);
    updateMeta('meta[property="og:description"]', description);
    updateMeta('meta[name="twitter:title"]', title);
    updateMeta('meta[name="twitter:description"]', description);

    const canonicalHref = window.location.origin + window.location.pathname;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = canonicalHref;

    const scriptId = 'route-structured-data';
    const existing = document.getElementById(scriptId);
    if (existing) existing.remove();

    if (structuredData) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.type = 'application/ld+json';
      script.textContent = JSON.stringify(structuredData);
      document.head.appendChild(script);
    }

    return () => {
      const routeScript = document.getElementById(scriptId);
      if (routeScript) routeScript.remove();
    };
  }, [title, description, locale, structuredData]);
}
