import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { QrCode, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { isAdminRole, OWNER_CMS_EMAIL } from '../lib/supabase/auth.ts';
import { AdminFeedback, type FeedbackState } from '../components/admin/AdminPrimitives.tsx';
import { QrCheckInManager } from '../components/admin/QrCheckInManager.tsx';
import { PageContainer, SkeletonCard } from '../components/ui/index.ts';

export function VerifyTicketsPage() {
  const { eventId } = useParams<{ eventId?: string }>();
  const location = useLocation();
  const { user, roles, loading, configured, isCmsOwner } = useAuth();
  const { locale, localizedPath } = useLanguage();
  const isSw = locale === 'sw';
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  usePageSeo(
    isSw ? 'Uthibitishaji wa Tiketi – Mwalimu Hub Kenya' : 'Event Gate Verification – Mwalimu Hub Kenya',
    isSw
      ? 'Kituo cha wachanganuzi wa QR kuthibitisha tiketi za hafla kwa usalama.'
      : 'Dedicated QR gate scanner and ticket verification desk for Mwalimu Hub Kenya event administration.',
  );

  const canOperateGate = isAdminRole(roles) || isCmsOwner;
  const signInRedirect = `${localizedPath('/account')}?redirect=${encodeURIComponent(
    `${location.pathname}${location.search}`,
  )}`;

  if (loading) {
    return (
      <PageContainer maxWidth="5xl" className="space-y-6">
        <SkeletonCard heightClass="h-44" />
        <SkeletonCard heightClass="h-72" />
      </PageContainer>
    );
  }

  if (!configured) {
    return (
      <PageContainer maxWidth="4xl">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-3 text-center">
          <h1 className="font-display text-2xl font-bold text-[#102B55]">
            {isSw ? 'Uthibitishaji wa Tiketi' : 'Ticket Verification Desk'}
          </h1>
          <p className="text-sm text-[#64748B]">
            Firebase connection is required to verify live event tickets.
          </p>
        </div>
      </PageContainer>
    );
  }

  if (!user) {
    return (
      <PageContainer maxWidth="4xl">
        <div className="bg-white border border-slate-200 rounded-2xl p-8 space-y-5 text-center">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-[#2563EB] flex items-center justify-center mx-auto">
            <QrCode className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#102B55]">
              {isSw ? 'Uthibitishaji wa Tiketi za Hafla' : 'Event Gate Ticket Verification'}
            </h1>
            <p className="text-sm text-[#64748B] max-w-md mx-auto">
              {isSw
                ? `Ingia kwa akaunti ya msimamizi (${OWNER_CMS_EMAIL}) kuchanganua na kuthibitisha tiketi za wahudhuriaji.`
                : `Sign in with the owner administrator account (${OWNER_CMS_EMAIL}) to scan QR passes and verify attendee tickets.`}
            </p>
          </div>
          <Link
            to={signInRedirect}
            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#2563EB] text-white text-sm font-semibold hover:bg-[#1D4ED8] min-h-[44px]"
          >
            {isSw ? 'Ingia Kuthibitisha Tiketi' : 'Sign In to Verify Tickets'}
          </Link>
        </div>
      </PageContainer>
    );
  }

  if (!canOperateGate) {
    return (
      <PageContainer maxWidth="4xl">
        <div className="bg-white border border-amber-200 rounded-2xl p-8 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="space-y-2">
              <h1 className="font-display text-xl font-bold text-[#102B55]">
                {isSw ? 'Ruhusa ya Msimamizi Inahitajika' : 'Owner Administrator Access Required'}
              </h1>
              <p className="text-sm text-[#64748B] leading-relaxed">
                {isSw
                  ? `Umeingia kama ${user.email}. Uthibitishaji wa tiketi langoni unapatikana tu kupitia akaunti ya msimamizi (${OWNER_CMS_EMAIL}).`
                  : `You are signed in as ${user.email}, which holds Member access. Gate QR verification is restricted to the administrator account (${OWNER_CMS_EMAIL}).`}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to={localizedPath('/dashboard')}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg bg-[#102B55] text-white text-xs font-semibold hover:bg-[#173A72]"
                >
                  {isSw ? 'Rudi kwenye Dashibodi Yangu' : 'Go to My Member Dashboard'}
                </Link>
                <Link
                  to={localizedPath('/events')}
                  className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-[#102B55] text-xs font-semibold hover:bg-slate-50"
                >
                  {isSw ? 'Tazama Matukio' : 'Browse Events'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer maxWidth="6xl" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#2563EB]">
            {isSw ? 'Kituo cha Msimamizi' : 'Event Gate Scanner'}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#102B55]">
            {isSw ? 'Uthibitishaji wa Tiketi za Hafla' : 'Ticket Verification & Check-In'}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to={localizedPath('/dashboard')}
            className="min-h-[40px] inline-flex items-center px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
          >
            {isSw ? 'Dashibodi Yangu' : 'Member Dashboard'}
          </Link>
          {isCmsOwner && (
            <Link
              to="/admin"
              className="min-h-[40px] inline-flex items-center px-3.5 py-2 text-xs font-semibold text-white bg-[#102B55] rounded-lg hover:bg-[#173A72]"
            >
              CMS Workspace
            </Link>
          )}
        </div>
      </div>

      <AdminFeedback feedback={feedback} onDismiss={() => setFeedback(null)} />

      <QrCheckInManager
        initialEventId={eventId}
        creatorMode
        onFeedback={setFeedback}
      />
    </PageContainer>
  );
}
