import { lazy, Suspense, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom';
import { LanguageProvider, useLanguage } from './i18n/LanguageContext.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { ProtectedMemberRoute } from './components/auth/ProtectedMemberRoute.tsx';
import { Layout } from './components/Layout.tsx';
import { PageContainer, SkeletonCard } from './components/ui/index.ts';
import { fetchPublicSettings } from './lib/public-data.ts';
import { initAnalytics } from './lib/analytics.ts';
import { DEFAULT_SITE_SETTINGS } from './data/previewContent.ts';
import type { SiteSettingsPublic } from './types/database.ts';
import { HomePage } from './pages/HomePage.tsx';

// Route-level code splitting keeps mobile data usage low on initial load
const AboutPage = lazy(() =>
  import('./pages/AboutPage.tsx').then((m) => ({ default: m.AboutPage })),
);
const LeadershipPage = lazy(() =>
  import('./pages/LeadershipPage.tsx').then((m) => ({ default: m.LeadershipPage })),
);
const OurWorkPage = lazy(() =>
  import('./pages/OurWorkPage.tsx').then((m) => ({ default: m.OurWorkPage })),
);
const PlatformPage = lazy(() =>
  import('./pages/PlatformPage.tsx').then((m) => ({ default: m.PlatformPage })),
);
const MwalimuHubProductPage = lazy(() =>
  import('./pages/MwalimuHubProductPage.tsx').then((m) => ({ default: m.MwalimuHubProductPage })),
);
const TeachersInTechPage = lazy(() =>
  import('./pages/TeachersInTechPage.tsx').then((m) => ({ default: m.TeachersInTechPage })),
);
const TeachersWithIdeasPage = lazy(() =>
  import('./pages/TeachersWithIdeasPage.tsx').then((m) => ({ default: m.TeachersWithIdeasPage })),
);
const LearningPage = lazy(() =>
  import('./pages/LearningPage.tsx').then((m) => ({ default: m.LearningPage })),
);
const EventsPage = lazy(() =>
  import('./pages/EventsPage.tsx').then((m) => ({ default: m.EventsPage })),
);
const EventDetailPage = lazy(() =>
  import('./pages/EventDetailPage.tsx').then((m) => ({ default: m.EventDetailPage })),
);
const NewsPage = lazy(() =>
  import('./pages/NewsPage.tsx').then((m) => ({ default: m.NewsPage })),
);
const ArticleDetailPage = lazy(() =>
  import('./pages/ArticleDetailPage.tsx').then((m) => ({ default: m.ArticleDetailPage })),
);
const OpportunitiesPage = lazy(() =>
  import('./pages/OpportunitiesPage.tsx').then((m) => ({ default: m.OpportunitiesPage })),
);
const ResourcesPage = lazy(() =>
  import('./pages/ResourcesPage.tsx').then((m) => ({ default: m.ResourcesPage })),
);
const PartnersPage = lazy(() =>
  import('./pages/PartnersPage.tsx').then((m) => ({ default: m.PartnersPage })),
);
const CommunityPage = lazy(() =>
  import('./pages/CommunityPage.tsx').then((m) => ({ default: m.CommunityPage })),
);
const ContactPage = lazy(() =>
  import('./pages/ContactPage.tsx').then((m) => ({ default: m.ContactPage })),
);
const AccountPage = lazy(() =>
  import('./pages/AccountPage.tsx').then((m) => ({ default: m.AccountPage })),
);
const AdminPage = lazy(() =>
  import('./pages/AdminPage.tsx').then((m) => ({ default: m.AdminPage })),
);
const LegalPage = lazy(() =>
  import('./pages/LegalPage.tsx').then((m) => ({ default: m.LegalPage })),
);
const UnsubscribePage = lazy(() =>
  import('./pages/UnsubscribePage.tsx').then((m) => ({ default: m.UnsubscribePage })),
);
const VerifyTicketsPage = lazy(() =>
  import('./pages/VerifyTicketsPage.tsx').then((m) => ({ default: m.VerifyTicketsPage })),
);

function RouteLoadingFallback() {
  return (
    <PageContainer maxWidth="6xl" className="space-y-6">
      <SkeletonCard heightClass="h-44" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <SkeletonCard heightClass="h-48" />
        <SkeletonCard heightClass="h-48" />
      </div>
    </PageContainer>
  );
}

function RootLocaleRedirect() {
  const { locale } = useLanguage();
  return <Navigate to={`/${locale}`} replace />;
}

function LegacyPathRedirect({ subPath }: { subPath: string }) {
  const { locale } = useLanguage();
  const location = useLocation();
  const target = subPath.includes('?') ? subPath : `${subPath}${location.search}`;
  return <Navigate to={`/${locale}${target}`} replace />;
}

function LegacySlugRedirect({ basePath }: { basePath: string }) {
  const { locale } = useLanguage();
  const { slug } = useParams<{ slug: string }>();
  return <Navigate to={`/${locale}${basePath}/${slug ?? ''}`} replace />;
}

function AppRoutes() {
  const [settings, setSettings] = useState<SiteSettingsPublic>(DEFAULT_SITE_SETTINGS);

  useEffect(() => {
    let active = true;
    const loadSettings = () => {
      fetchPublicSettings().then((data) => {
        if (active) setSettings(data);
      });
    };
    loadSettings();
    window.addEventListener('mwalimuhub:settings-updated', loadSettings);
    return () => {
      active = false;
      window.removeEventListener('mwalimuhub:settings-updated', loadSettings);
    };
  }, []);

  const publicRoutes = (
    <>
      <Route index element={<HomePage settings={settings} />} />
      <Route path="about" element={<AboutPage settings={settings} />} />
      <Route path="leadership" element={<LeadershipPage />} />
      <Route path="our-work" element={<OurWorkPage />} />
      <Route path="platform" element={<PlatformPage settings={settings} />} />
      <Route path="products/mwalimu-hub" element={<MwalimuHubProductPage settings={settings} />} />
      <Route path="teachers-in-tech" element={<TeachersInTechPage />} />
      <Route path="teachers-with-ideas" element={<TeachersWithIdeasPage />} />
      <Route path="learning" element={<LearningPage />} />
      <Route path="events" element={<EventsPage />} />
      <Route path="events/:slug" element={<EventDetailPage />} />
      <Route path="news" element={<NewsPage />} />
      <Route path="news/:slug" element={<ArticleDetailPage />} />
      <Route path="opportunities" element={<OpportunitiesPage />} />
      <Route path="resources" element={<ResourcesPage />} />
      <Route path="partners" element={<PartnersPage />} />
      <Route path="community" element={<CommunityPage />} />
      <Route path="contact" element={<ContactPage settings={settings} />} />
      <Route path="account" element={<AccountPage settings={settings} />} />
      <Route path="join" element={<Navigate to="../account" replace />} />
      <Route path="login" element={<Navigate to="../account" replace />} />
      <Route path="signin" element={<Navigate to="../account" replace />} />
      <Route path="register" element={<Navigate to="../account?mode=signup" replace />} />
      <Route path="signup" element={<Navigate to="../account?mode=signup" replace />} />
      <Route
        path="dashboard"
        element={
          <ProtectedMemberRoute>
            <AccountPage settings={settings} />
          </ProtectedMemberRoute>
        }
      />
      <Route
        path="dashboard/:section"
        element={
          <ProtectedMemberRoute>
            <AccountPage settings={settings} />
          </ProtectedMemberRoute>
        }
      />
      <Route path="legal/privacy" element={<LegalPage docKey="privacy" />} />
      <Route path="legal/terms" element={<LegalPage docKey="terms" />} />
      <Route path="legal/events-terms" element={<LegalPage docKey="events-terms" />} />
      <Route path="legal/refund-policy" element={<LegalPage docKey="refund-policy" />} />
      <Route path="legal/cookies" element={<LegalPage docKey="cookies" />} />
      <Route path="unsubscribe" element={<UnsubscribePage />} />
      <Route path="verify-tickets" element={<VerifyTicketsPage />} />
      <Route path="verify-tickets/:eventId" element={<VerifyTicketsPage />} />
    </>
  );

  return (
    <Layout settings={settings}>
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<RootLocaleRedirect />} />
          <Route path="/en">{publicRoutes}</Route>
          <Route path="/sw">{publicRoutes}</Route>

          {/* Legacy unprefixed paths redirect cleanly to persisted locale */}
          <Route path="/about" element={<LegacyPathRedirect subPath="/about" />} />
          <Route path="/leadership" element={<LegacyPathRedirect subPath="/leadership" />} />
          <Route path="/our-work" element={<LegacyPathRedirect subPath="/our-work" />} />
          <Route path="/platform" element={<LegacyPathRedirect subPath="/platform" />} />
          <Route
            path="/products/mwalimu-hub"
            element={<LegacyPathRedirect subPath="/products/mwalimu-hub" />}
          />
          <Route path="/teachers-in-tech" element={<LegacyPathRedirect subPath="/teachers-in-tech" />} />
          <Route path="/teachers-with-ideas" element={<LegacyPathRedirect subPath="/teachers-with-ideas" />} />
          <Route path="/learning" element={<LegacyPathRedirect subPath="/learning" />} />
          <Route path="/events" element={<LegacyPathRedirect subPath="/events" />} />
          <Route path="/events/:slug" element={<LegacySlugRedirect basePath="/events" />} />
          <Route path="/news" element={<LegacyPathRedirect subPath="/news" />} />
          <Route path="/news/:slug" element={<LegacySlugRedirect basePath="/news" />} />
          <Route path="/opportunities" element={<LegacyPathRedirect subPath="/opportunities" />} />
          <Route path="/resources" element={<LegacyPathRedirect subPath="/resources" />} />
          <Route path="/partners" element={<LegacyPathRedirect subPath="/partners" />} />
          <Route path="/community" element={<LegacyPathRedirect subPath="/community" />} />
          <Route path="/contact" element={<LegacyPathRedirect subPath="/contact" />} />
          <Route path="/account" element={<LegacyPathRedirect subPath="/account" />} />
          <Route path="/join" element={<LegacyPathRedirect subPath="/account" />} />
          <Route path="/login" element={<LegacyPathRedirect subPath="/account" />} />
          <Route path="/signin" element={<LegacyPathRedirect subPath="/account" />} />
          <Route path="/register" element={<LegacyPathRedirect subPath="/account?mode=signup" />} />
          <Route path="/signup" element={<LegacyPathRedirect subPath="/account?mode=signup" />} />
          <Route path="/dashboard" element={<LegacyPathRedirect subPath="/dashboard" />} />
          <Route path="/legal/privacy" element={<LegacyPathRedirect subPath="/legal/privacy" />} />
          <Route path="/legal/terms" element={<LegacyPathRedirect subPath="/legal/terms" />} />
          <Route path="/legal/events-terms" element={<LegacyPathRedirect subPath="/legal/events-terms" />} />
          <Route path="/legal/refund-policy" element={<LegacyPathRedirect subPath="/legal/refund-policy" />} />
          <Route path="/legal/cookies" element={<LegacyPathRedirect subPath="/legal/cookies" />} />
          <Route path="/unsubscribe" element={<LegacyPathRedirect subPath="/unsubscribe" />} />

          <Route path="/verify-tickets" element={<VerifyTicketsPage />} />
          <Route path="/verify-tickets/:eventId" element={<VerifyTicketsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/admin/*" element={<AdminPage />} />
          <Route path="*" element={<RootLocaleRedirect />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default function App() {
  useEffect(() => {
    initAnalytics();
  }, []);

  return (
    <ErrorBoundary>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <LanguageProvider>
            <AppRoutes />
          </LanguageProvider>
        </AuthProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
