import { useEffect } from 'react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { SITE_CANONICAL_ORIGIN } from './ecosystem.ts';

export interface PageSeoOptions {
  ogType?: 'website' | 'article';
  ogImage?: string;
  canonicalPath?: string;
}

function toAbsoluteUrl(urlOrPath: string): string {
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  const clean = urlOrPath.startsWith('/') ? urlOrPath : `/${urlOrPath}`;
  return `${SITE_CANONICAL_ORIGIN}${clean}`;
}

export function usePageSeo(
  title: string,
  description: string,
  structuredData?: Record<string, unknown> | Record<string, unknown>[],
  options?: PageSeoOptions,
): void {
  const { locale } = useLanguage();

  useEffect(() => {
    document.title = title;
    document.documentElement.lang = locale;

    const updateMeta = (selector: string, content: string) => {
      let el = document.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        const propMatch = selector.match(/property="([^"]+)"/);
        const nameMatch = selector.match(/name="([^"]+)"/);
        if (propMatch) el.setAttribute('property', propMatch[1]);
        if (nameMatch) el.setAttribute('name', nameMatch[1]);
        document.head.appendChild(el);
      }
      el.content = content;
    };

    const base = (import.meta.env.BASE_URL || '/').replace(/\/$/, '');
    const strippedPath =
      options?.canonicalPath ??
      (base && window.location.pathname.startsWith(base)
        ? window.location.pathname.slice(base.length) || '/'
        : window.location.pathname);

    const canonicalHref = `${SITE_CANONICAL_ORIGIN}${strippedPath.startsWith('/') ? strippedPath : `/${strippedPath}`}`;

    updateMeta('meta[name="description"]', description);
    updateMeta('meta[property="og:type"]', options?.ogType ?? 'website');
    updateMeta('meta[property="og:url"]', canonicalHref);
    updateMeta('meta[property="og:title"]', title);
    updateMeta('meta[property="og:description"]', description);
    updateMeta('meta[name="twitter:title"]', title);
    updateMeta('meta[name="twitter:description"]', description);

    if (options?.ogImage) {
      const absImage = toAbsoluteUrl(options.ogImage);
      updateMeta('meta[property="og:image"]', absImage);
      updateMeta('meta[name="twitter:image"]', absImage);
    }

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
      script.textContent = JSON.stringify(
        Array.isArray(structuredData)
          ? { '@context': 'https://schema.org', '@graph': structuredData }
          : structuredData,
      );
      document.head.appendChild(script);
    }

    return () => {
      const routeScript = document.getElementById(scriptId);
      if (routeScript) routeScript.remove();
    };
  }, [title, description, locale, structuredData, options?.ogType, options?.ogImage, options?.canonicalPath]);
}
