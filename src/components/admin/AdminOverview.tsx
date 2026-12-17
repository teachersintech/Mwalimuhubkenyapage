import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CreditCard,
  Inbox,
  Newspaper,
  Plus,
  RefreshCw,
  Settings,
  Ticket,
  TrendingUp,
  Upload,
  Users,
} from 'lucide-react';
import {
  fetchAdminOverview,
  type ActivityLogRow,
  type AdminOverviewMetrics,
  type ContactMessageRow,
  type RecentRegistrationSummary,
  type RegistrationTrendPoint,
  type UpcomingEventSummary,
} from '../../lib/supabase/admin-cms.ts';
import { SkeletonCard } from '../ui/index.ts';

interface AdminOverviewProps {
  onNavigateSection: (section: string) => void;
  onError: (msg: string) => void;
}

export function AdminOverview({ onNavigateSection, onError }: AdminOverviewProps) {
  const [metrics, setMetrics] = useState<AdminOverviewMetrics | null>(null);
  const [recentLogs, setRecentLogs] = useState<ActivityLogRow[]>([]);
  const [trends, setTrends] = useState<RegistrationTrendPoint[]>([]);
  const [recentRegistrations, setRecentRegistrations] = useState<RecentRegistrationSummary[]>([]);
  const [upcomingEventsList, setUpcomingEventsList] = useState<UpcomingEventSummary[]>([]);
  const [recentMessages, setRecentMessages] = useState<ContactMessageRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOverview();
      setMetrics(res.metrics);
      setRecentLogs(res.recentLogs);
      setTrends(res.registrationTrends);
      setRecentRegistrations(res.recentRegistrations);
      setUpcomingEventsList(res.upcomingEventsList);
      setRecentMessages(res.recentMessages);
    } catch (err) {
      onError(err instanceof Error ? err.message : 'Unable to load dashboard metrics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  if (loading || !metrics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
          <SkeletonCard heightClass="h-28" />
        </div>
        <SkeletonCard heightClass="h-64" />
      </div>
    );
  }

  const primaryKpis = [
    {
      label: 'Total Members',
      value: metrics.totalMembers.toLocaleString(),
      sub: `${metrics.activeSubscribers} active newsletter subscribers`,
      target: 'users',
      iconTone: 'bg-blue-50 text-[#2563EB]',
      icon: Users,
    },
    {
      label: 'Published Events',
      value: metrics.publishedEvents.toLocaleString(),
      sub: `${metrics.events} total events configured`,
      target: 'events',
      iconTone: 'bg-violet-50 text-[#7C3AED]',
      icon: Calendar,
    },
    {
      label: 'Upcoming Events',
      value: metrics.upcomingEvents.toLocaleString(),
      sub: 'Scheduled or open for registration',
      target: 'events',
      iconTone: 'bg-cyan-50 text-cyan-700',
      icon: Calendar,
    },
    {
      label: 'Total Registrations',
      value: metrics.totalRegistrations.toLocaleString(),
      sub: 'Verified member bookings',
      target: 'ticketing',
      iconTone: 'bg-slate-100 text-[#102B55]',
      icon: TrendingUp,
    },
    {
      label: 'Tickets Issued',
      value: metrics.ticketsIssued.toLocaleString(),
      sub: 'Unique QR digital passes',
      target: 'ticketing',
      iconTone: 'bg-emerald-50 text-emerald-700',
      icon: Ticket,
    },
    {
      label: 'Revenue Received',
      value: `KES ${metrics.revenueReceivedKes.toLocaleString()}`,
      sub:
        metrics.pendingPayments > 0
          ? `${metrics.pendingPayments} pending confirmation`
          : 'Confirmed M-Pesa & card settlements',
      target: 'payments',
      iconTone: 'bg-blue-50 text-[#2563EB]',
      icon: CreditCard,
    },
  ];

  const cmsInventory = [
    { label: 'Pages', value: metrics.pages, target: 'pages' },
    { label: 'Programmes', value: metrics.programmes, target: 'programmes' },
    { label: 'Partners', value: `${metrics.verifiedPartners}/${metrics.partners}`, target: 'partners' },
    { label: 'News & Articles', value: metrics.articles, target: 'articles' },
    { label: 'Opportunities', value: metrics.opportunities, target: 'opportunities' },
    { label: 'Resources', value: metrics.resources, target: 'resources' },
    { label: 'Team Profiles', value: metrics.teamMembers, target: 'team' },
    { label: 'Media Assets', value: metrics.mediaAssets, target: 'media' },
  ];

  const maxTrendCount = Math.max(1, ...trends.map((p) => p.count));
  const totalTrendBookings = trends.reduce((acc, p) => acc + p.count, 0);

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">Operational Overview</h2>
          <p className="text-sm text-[#64748B]">
            Live metrics queried directly from Cloud Firestore across members, events, payments, and CMS content.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="min-h-[40px] self-start sm:self-auto inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB] whitespace-nowrap shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Live Data</span>
        </button>
      </div>

      {/* 6 Primary Executive KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        {primaryKpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => onNavigateSection(kpi.target)}
              className="text-left bg-white border border-slate-200 rounded-xl p-5 hover:border-[#2563EB] transition-colors flex items-start justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-xs font-medium text-[#64748B] truncate">
                  {kpi.label}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-bold text-[#102B55] tabular-nums truncate">
                  {kpi.value}
                </p>
                <p className="text-xs text-[#64748B] truncate">{kpi.sub}</p>
              </div>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${kpi.iconTone}`}>
                <Icon className="w-5 h-5" aria-hidden="true" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Registration Trend Chart + Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <section className="xl:col-span-2 bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-display text-base font-bold text-[#102B55]">
                Registration Trends (Last 14 Days)
              </h3>
              <p className="text-xs text-[#64748B]">
                Daily event bookings calculated directly from confirmed and pending registrations.
              </p>
            </div>
            <span className="font-mono text-xs font-semibold text-[#2563EB] tabular-nums">
              {totalTrendBookings} total
            </span>
          </div>

          {totalTrendBookings === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-sm font-semibold text-[#102B55]">No registrations recorded in this period</p>
              <p className="text-xs text-[#64748B] max-w-md mx-auto">
                Publish an event and share its registration link — daily booking volume will chart here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="h-44 flex items-end gap-1.5 sm:gap-2 pt-4">
                {trends.map((point) => {
                  const pct = Math.max(6, Math.round((point.count / maxTrendCount) * 100));
                  return (
                    <div
                      key={point.dateKey}
                      className="flex-1 flex flex-col items-center justify-end h-full group"
                      title={`${point.label}: ${point.count} registration(s)`}
                    >
                      <span className="text-[10px] font-mono text-[#64748B] mb-1 tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                        {point.count}
                      </span>
                      <div
                        className={`w-full rounded-t-md transition-all ${
                          point.count > 0 ? 'bg-[#2563EB] group-hover:bg-[#102B55]' : 'bg-slate-100'
                        }`}
                        style={{ height: point.count > 0 ? `${pct}%` : '4px' }}
                      />
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono text-[#64748B] border-t border-slate-100 pt-2">
                <span>{trends[0]?.label}</span>
                <span>{trends[Math.floor(trends.length / 2)]?.label}</span>
                <span>{trends[trends.length - 1]?.label}</span>
              </div>
            </div>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-[#102B55]">Quick Actions</h3>
            <p className="text-xs text-[#64748B]">Jump directly to common editorial and event workflows.</p>
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            {[
              { label: 'Create or Manage Events', target: 'events', icon: Plus },
              { label: 'Publish News Article', target: 'articles', icon: Newspaper },
              { label: 'Upload Media Asset', target: 'media', icon: Upload },
              { label: `Review Enquiries (${metrics.unreadMessages} unread)`, target: 'inbox', icon: Inbox },
              { label: 'Manage Members & Roles', target: 'users', icon: Users },
              { label: 'Configure Site Settings', target: 'settings', icon: Settings },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.label}
                  type="button"
                  onClick={() => onNavigateSection(act.target)}
                  className="min-h-[42px] w-full flex items-center justify-between gap-3 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-200 rounded-lg hover:border-[#2563EB] hover:bg-white transition-colors"
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 text-[#2563EB] shrink-0" aria-hidden="true" />
                    <span className="truncate">{act.label}</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Operational 2x2 Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registrations */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-[#102B55]">Recent Registrations</h3>
            <button
              type="button"
              onClick={() => onNavigateSection('ticketing')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Ticketing
            </button>
          </div>
          {recentRegistrations.length === 0 ? (
            <p className="text-sm text-[#64748B]">No event registrations recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentRegistrations.map((reg) => (
                <div key={reg.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102B55] truncate">{reg.memberName}</p>
                    <p className="text-[#64748B] truncate">
                      {reg.eventTitle} · {reg.quantity} pass{reg.quantity > 1 ? 'es' : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono font-semibold text-[#102B55] tabular-nums">
                      {reg.totalAmountKes === 0 ? 'FREE' : `KES ${reg.totalAmountKes.toLocaleString()}`}
                    </p>
                    <p className="capitalize text-[11px] text-[#64748B]">{reg.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Events */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-[#102B55]">Upcoming Events</h3>
            <button
              type="button"
              onClick={() => onNavigateSection('events')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Manage Events
            </button>
          </div>
          {upcomingEventsList.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No upcoming events scheduled yet. Create your first event in the Events module.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {upcomingEventsList.map((evt) => {
                const capPct =
                  evt.capacity > 0
                    ? Math.min(100, Math.round((evt.registeredCount / evt.capacity) * 100))
                    : 0;
                return (
                  <div key={evt.id} className="py-3 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <p className="font-semibold text-[#102B55] truncate">{evt.titleEn}</p>
                      <span className="capitalize text-[11px] font-semibold text-[#2563EB] shrink-0">
                        {evt.status}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[#64748B]">
                      <span>
                        {new Date(evt.startAt).toLocaleDateString('en-KE', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}{' '}
                        · {evt.format}
                      </span>
                      <span className="font-mono tabular-nums">
                        {evt.registeredCount}/{evt.capacity || '∞'}
                      </span>
                    </div>
                    {evt.capacity > 0 && (
                      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div className="h-full bg-[#2563EB]" style={{ width: `${capPct}%` }} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Recent Contact Messages */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-[#102B55]">
              Recent Contact Messages
            </h3>
            <button
              type="button"
              onClick={() => onNavigateSection('inbox')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Open Inbox
            </button>
          </div>
          {recentMessages.length === 0 ? (
            <p className="text-sm text-[#64748B]">No public contact enquiries received yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentMessages.map((msg) => (
                <div key={msg.id} className="py-3 flex items-start justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102B55] truncate">{msg.subject}</p>
                    <p className="text-[#64748B] truncate">
                      {msg.name} ({msg.email})
                    </p>
                  </div>
                  <span
                    className={`capitalize text-[11px] font-semibold shrink-0 ${
                      msg.status === 'unread' ? 'text-[#2563EB]' : 'text-[#64748B]'
                    }`}
                  >
                    {msg.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Administrative Activity */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-[#102B55]">Recent Activities</h3>
            <button
              type="button"
              onClick={() => onNavigateSection('logs')}
              className="text-xs font-semibold text-[#2563EB] hover:underline"
            >
              Full Audit Log
            </button>
          </div>
          {recentLogs.length === 0 ? (
            <p className="text-sm text-[#64748B]">
              No administrative actions have been recorded in Cloud Firestore yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentLogs.map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-[#102B55] truncate">{log.action}</p>
                    <p className="text-[#64748B] truncate">
                      {log.entity_type} · {log.entity_id}
                    </p>
                  </div>
                  <span className="text-[#64748B] font-mono tabular-nums shrink-0">
                    {new Date(log.created_at).toLocaleDateString('en-KE')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* CMS Content Inventory */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <h3 className="font-display text-base font-bold text-[#102B55]">CMS Content Inventory</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {cmsInventory.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigateSection(item.target)}
              className="text-left bg-[#F4F7FB] border border-slate-200 rounded-lg p-3 hover:border-[#2563EB] transition-colors space-y-0.5"
            >
              <p className="text-[11px] font-medium text-[#64748B] truncate">{item.label}</p>
              <p className="font-display text-lg font-bold text-[#102B55] tabular-nums">{item.value}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
