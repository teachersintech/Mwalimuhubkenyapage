import { useEffect, useMemo, useState } from 'react';
import {
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  deleteMemberAccountAdmin,
  fetchAdminUsersDirectory,
  purgeNonOwnerAccountsAdmin,
  type AdminDirectoryUserRow,
} from '../../lib/supabase/admin-cms.ts';
import { OWNER_CMS_EMAIL, sendSupabasePasswordResetEmail } from '../../lib/supabase/auth.ts';
import { useAuth } from '../../context/AuthContext.tsx';
import {
  AdminEmptyState,
  ConfirmDialog,
  type FeedbackState,
} from './AdminPrimitives.tsx';
import { SkeletonCard } from '../ui/index.ts';

type RoleFilterOption = 'all' | 'member' | 'admin';

export function MembersUsersManager({
  onFeedback,
}: {
  onFeedback: (f: FeedbackState) => void;
}) {
  const { user: currentUser, signOutAllDevices } = useAuth();
  const [users, setUsers] = useState<AdminDirectoryUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilterOption>('all');

  const [deleteUserTarget, setDeleteUserTarget] = useState<AdminDirectoryUserRow | null>(null);
  const [confirmPurgeNonOwner, setConfirmPurgeNonOwner] = useState(false);
  const [confirmSignOutEverywhere, setConfirmSignOutEverywhere] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const rows = await fetchAdminUsersDirectory();
      setUsers(rows);
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to load members & user accounts.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      const isAdminAccount =
        u.roles.includes('admin') || u.email.trim().toLowerCase() === OWNER_CMS_EMAIL;
      if (roleFilter === 'admin' && !isAdminAccount) return false;
      if (roleFilter === 'member' && isAdminAccount) return false;
      if (!q) return true;
      return (
        u.full_name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.phone ?? '').toLowerCase().includes(q)
      );
    });
  }, [users, search, roleFilter]);

  const adminCount = useMemo(
    () =>
      users.filter(
        (u) => u.roles.includes('admin') || u.email.trim().toLowerCase() === OWNER_CMS_EMAIL,
      ).length,
    [users],
  );

  const executeDeleteUser = async () => {
    if (!deleteUserTarget) return;
    setBusy(true);
    try {
      await deleteMemberAccountAdmin(deleteUserTarget.user_id);
      onFeedback({
        type: 'success',
        message: `Member record ${deleteUserTarget.email} and associated bookings were deleted from Cloud Firestore.`,
      });
      await loadUsers();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to delete account.',
      });
    } finally {
      setBusy(false);
      setDeleteUserTarget(null);
    }
  };

  const executePurgeNonOwners = async () => {
    setBusy(true);
    try {
      const deletedCount = await purgeNonOwnerAccountsAdmin();
      onFeedback({
        type: 'success',
        message: `Cleared ${deletedCount} non-owner member directory record(s). Only ${OWNER_CMS_EMAIL} remains as Owner Admin.`,
      });
      await loadUsers();
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to reset member directory.',
      });
    } finally {
      setBusy(false);
      setConfirmPurgeNonOwner(false);
    }
  };

  const handleSendOwnerResetEmail = async () => {
    setBusy(true);
    try {
      await sendSupabasePasswordResetEmail(OWNER_CMS_EMAIL, 'en', 'admin');
      onFeedback({
        type: 'success',
        message: `Password reset email sent to ${OWNER_CMS_EMAIL}. Open the link in your inbox to set a new owner password.`,
      });
    } catch (err) {
      onFeedback({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to send owner password reset email.',
      });
    } finally {
      setBusy(false);
    }
  };

  const executeSignOutAllDevices = async () => {
    setBusy(true);
    try {
      await signOutAllDevices();
    } finally {
      setBusy(false);
      setConfirmSignOutEverywhere(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        <SkeletonCard heightClass="h-24" />
        <SkeletonCard heightClass="h-64" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-[#102B55]">Members &amp; Users</h2>
          <p className="text-sm text-[#64748B]">
            Directory of registered member accounts and the exclusive Owner Administrator account ({OWNER_CMS_EMAIL}).
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadUsers()}
          className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-[#F4F7FB]"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Refresh Directory</span>
        </button>
      </div>

      {/* Owner Account Security & Reset Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="font-display text-base font-bold text-[#102B55]">
              Owner Governance &amp; Account Security
            </h3>
            <p className="text-xs text-[#64748B] leading-relaxed">
              Every user holds one of two states: <strong className="text-[#102B55]">Owner Admin</strong> ({OWNER_CMS_EMAIL}) or <strong className="text-[#102B55]">Member</strong>. Ordinary member sign-ups can never escalate into administrator permissions.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 shrink-0">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSendOwnerResetEmail()}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-[#F4F7FB] border border-slate-300 rounded-lg hover:border-[#2563EB] disabled:opacity-50"
            >
              <KeyRound className="w-3.5 h-3.5 text-[#2563EB]" aria-hidden="true" />
              <span>Owner Password Reset</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmSignOutEverywhere(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#102B55] bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Sign Out Current Session</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setConfirmPurgeNonOwner(true)}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Clear Member Directory Records</span>
            </button>
          </div>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Total Directory Accounts</p>
          <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">{users.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Owner Administrators</p>
          <p className="font-display text-2xl font-bold text-[#2563EB] tabular-nums">{adminCount}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs font-medium text-[#64748B]">Newsletter Opt-Ins</p>
          <p className="font-display text-2xl font-bold text-[#102B55] tabular-nums">
            {users.filter((u) => u.newsletter_subscribed).length}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search
            className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by full name, email, or phone..."
            aria-label="Search registered members"
            className="w-full min-h-[42px] pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as RoleFilterOption)}
          aria-label="Filter users by account type"
          className="min-h-[42px] px-3 text-sm bg-white border border-slate-300 rounded-lg"
        >
          <option value="all">All Accounts ({users.length})</option>
          <option value="member">Members</option>
          <option value="admin">Owner Admin</option>
        </select>
      </div>

      {filteredUsers.length === 0 ? (
        <AdminEmptyState
          title="No matching accounts"
          description="Try clearing the search query or switching the account filter."
        />
      ) : (
        <div className="space-y-3">
          {filteredUsers.map((account) => {
            const isSelf = account.user_id === currentUser?.id;
            const isOwnerAccount = account.email.trim().toLowerCase() === OWNER_CMS_EMAIL;

            return (
              <div
                key={account.user_id}
                className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-base font-bold text-[#102B55] truncate">
                      {account.full_name || 'Registered Member'}
                    </h3>
                    {isOwnerAccount && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                        <ShieldCheck className="w-3 h-3" aria-hidden="true" />
                        <span>Owner Admin</span>
                      </span>
                    )}
                    {isSelf && (
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-[#2563EB]">
                        Current Session
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-[#64748B] truncate">
                    {account.email}
                    {account.phone ? ` · ${account.phone}` : ''}
                    {` · ${account.preferred_language.toUpperCase()}`}
                    {` · Joined ${new Date(account.created_at).toLocaleDateString('en-KE')}`}
                  </p>
                  <p className="text-xs font-semibold text-[#102B55]">
                    Account State:{' '}
                    <span className="text-[#2563EB]">
                      {isOwnerAccount ? 'Owner Administrator' : 'Member'}
                    </span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busy || isSelf || isOwnerAccount}
                    title={
                      isOwnerAccount || isSelf
                        ? 'Owner account cannot be deleted from inside the directory'
                        : `Delete member record for ${account.email}`
                    }
                    onClick={() => setDeleteUserTarget(account)}
                    className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 disabled:opacity-40"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove Record</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteUserTarget)}
        title="Remove Member Directory Record?"
        description={
          deleteUserTarget
            ? `Delete Cloud Firestore profile and bookings for ${deleteUserTarget.email}?`
            : ''
        }
        confirmLabel="Delete Member Record"
        destructive
        busy={busy}
        onCancel={() => setDeleteUserTarget(null)}
        onConfirm={() => void executeDeleteUser()}
      />

      <ConfirmDialog
        open={confirmPurgeNonOwner}
        title="Clear All Member Directory Records?"
        description={`This removes non-owner member profiles and member bookings from Cloud Firestore while preserving ${OWNER_CMS_EMAIL} and all CMS content.`}
        confirmLabel="Clear Member Records"
        destructive
        busy={busy}
        onCancel={() => setConfirmPurgeNonOwner(false)}
        onConfirm={() => void executePurgeNonOwners()}
      />

      <ConfirmDialog
        open={confirmSignOutEverywhere}
        title="Sign Out Current Session?"
        description="This signs your current browser out of Firebase Auth immediately."
        confirmLabel="Sign Out"
        destructive
        busy={busy}
        onCancel={() => setConfirmSignOutEverywhere(false)}
        onConfirm={() => void executeSignOutAllDevices()}
      />
    </div>
  );
}
