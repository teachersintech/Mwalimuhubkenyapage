/**
 * Optional, environment-configured analytics helper.
 * No tracking IDs are invented or hardcoded. Set VITE_GA_MEASUREMENT_ID in your
 * deployment environment to forward events to Google Analytics 4 (gtag).
 */

export type AnalyticsEventName =
  | 'course_enquiry'
  | 'teachers_in_tech_register'
  | 'teachers_with_ideas_interest'
  | 'event_registration'
  | 'ticket_purchase'
  | 'mwalimu_hub_platform_click'
  | 'newsletter_subscribe'
  | 'contact_click';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const MEASUREMENT_ID = (import.meta.env.VITE_GA_MEASUREMENT_ID ?? '').trim();
let initialized = false;

export function initAnalytics(): void {
  if (initialized || !MEASUREMENT_ID || typeof window === 'undefined') return;
  initialized = true;

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
  document.head.appendChild(script);

  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', MEASUREMENT_ID, { anonymize_ip: true });
}

export function trackEvent(
  name: AnalyticsEventName,
  params?: Record<string, string | number | boolean | undefined>,
): void {
  if (typeof window === 'undefined') return;
  if (MEASUREMENT_ID && typeof window.gtag === 'function') {
    window.gtag('event', name, params ?? {});
  }
}
