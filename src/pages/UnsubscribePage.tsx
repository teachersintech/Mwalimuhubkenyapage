import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, MailX, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext.tsx';
import { usePageSeo } from '../lib/seo.ts';
import { unsubscribeNewsletterByToken } from '../lib/supabase/database.ts';
import { PageContainer } from '../components/ui/index.ts';

export function UnsubscribePage() {
  const { locale, t, localizedPath } = useLanguage();
  const [searchParams] = useSearchParams();
  const isSw = locale === 'sw';
  const token = searchParams.get('token')?.trim() ?? '';

  const [state, setState] = useState<{
    loading: boolean;
    unsubscribed: boolean;
    maskedEmail?: string;
    alreadyUnsubscribed?: boolean;
    error?: string;
  }>({
    loading: Boolean(token),
    unsubscribed: false,
  });

  usePageSeo(
    isSw ? `Jiondoe kwenye Jarida – ${t.brandName}` : `Newsletter Unsubscribe – ${t.brandName}`,
    isSw
      ? 'Dhibiti usajili wako wa jarida la Mwalimu Hub Kenya.'
      : 'Manage your Mwalimu Hub Kenya newsletter subscription.',
  );

  useEffect(() => {
    if (!token) {
      setState({
        loading: false,
        unsubscribed: false,
        error: isSw
          ? 'Hakuna kiungo cha uthibitisho wa kujiondoa kilichotolewa.'
          : 'No verified unsubscribe token was found in this link.',
      });
      return;
    }

    let active = true;
    setState({ loading: true, unsubscribed: false });
    unsubscribeNewsletterByToken(token).then((res) => {
      if (!active) return;
      setState({
        loading: false,
        unsubscribed: res.unsubscribed,
        maskedEmail: res.maskedEmail,
        alreadyUnsubscribed: res.alreadyUnsubscribed,
        error: res.error,
      });
    });
    return () => {
      active = false;
    };
  }, [token, isSw]);

  return (
    <PageContainer maxWidth="4xl" className="py-12">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
          <div className="w-11 h-11 rounded-xl bg-[#F4F7FB] border border-slate-200 flex items-center justify-center text-[#102B55]">
            <MailX className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
              {t.brandName}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#102B55]">
              {isSw ? 'Kujiondoa kwenye Jarida' : 'Newsletter Unsubscribe'}
            </h1>
          </div>
        </div>

        {state.loading ? (
          <p className="text-sm text-[#64748B]">
            {isSw
              ? 'Inathibitisha ombi lako la kujiondoa...'
              : 'Verifying your cryptographic unsubscribe token...'}
          </p>
        ) : state.unsubscribed ? (
          <div
            role="status"
            className="bg-emerald-50 border border-emerald-200 rounded-xl p-5 space-y-3 text-emerald-900"
          >
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-sm">
                <p className="font-bold">
                  {state.alreadyUnsubscribed
                    ? isSw
                      ? 'Anwani hii tayari imejiondoa kwenye jarida.'
                      : 'This email address is already unsubscribed.'
                    : isSw
                      ? 'Umeondolewa kwa ufanisi kwenye jarida letu.'
                      : 'You have been unsubscribed from Mwalimu Hub Kenya dispatches.'}
                </p>
                {state.maskedEmail && (
                  <p className="text-xs text-emerald-800">
                    {isSw ? 'Barua pepe:' : 'Subscriber:'} <strong>{state.maskedEmail}</strong>
                  </p>
                )}
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {isSw
                    ? 'Hautaendelea kupokea barua pepe za jarida au matangazo. Arifa muhimu za tiketi zako za matukio zitaendelea kutumwa tu unapojiandikisha kwa tukio.'
                    : 'You will no longer receive newsletter campaigns or general updates. Essential transactional ticket receipts remain available only when you register for an event.'}
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div
            role="alert"
            className="bg-rose-50 border border-rose-200 rounded-xl p-5 space-y-2 text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1 text-sm">
                <p className="font-bold">
                  {isSw
                    ? 'Kiungo cha kujiondoa hakikuthibitishwa'
                    : 'Unable to verify unsubscribe link'}
                </p>
                <p className="text-xs text-rose-800">{state.error}</p>
              </div>
            </div>
          </div>
        )}

        <div className="bg-[#F4F7FB] border border-slate-200 rounded-xl p-4 flex items-start gap-3 text-xs text-[#64748B]">
          <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            {isSw
              ? 'Wanachama waliosajiliwa wanaweza pia kusimamia mapendeleo ya jarida na lugha wakati wowote kupitia Dashibodi yao.'
              : 'Registered members can also manage newsletter consent and English/Kiswahili preferences at any time inside their Member Dashboard.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to={localizedPath('/dashboard/newsletter')}
            className="min-h-[42px] inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#102B55] rounded-lg hover:bg-[#173A72]"
          >
            {isSw ? 'Dhibiti Mapendeleo Kwenye Dashibodi' : 'Manage Preferences in Dashboard'}
          </Link>
          <Link
            to={localizedPath('/legal/privacy')}
            className="min-h-[42px] inline-flex items-center px-4 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
          >
            {t.footer.legalLinks.privacy}
          </Link>
          <Link
            to={localizedPath('/')}
            className="min-h-[42px] inline-flex items-center px-4 py-2 text-xs font-semibold text-[#2563EB] hover:underline"
          >
            {isSw ? 'Rudi Mwanzo' : 'Return Home'}
          </Link>
        </div>
      </div>
    </PageContainer>
  );
}
