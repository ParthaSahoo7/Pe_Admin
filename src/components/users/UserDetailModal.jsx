import React, { useEffect, useState } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  Ban,
  UserCheck,
  Shield,
  Mail,
  Phone,
  Crown,
  ShoppingBag,
  ListMusic,
  Smartphone,
  LogOut,
  Trash2,
  Sparkles,
  Calendar,
  Award,
  Power,
  History,
  RotateCcw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetUserDetailQuery,
  useUpdateUserMutation,
  useRevokeUserSessionsMutation,
  useDeleteAdminUserMutation,
  useRestoreAdminUserMutation,
  usePurgeAdminUserMutation,
} from '../../store/features/adminApi';
import Loader from '../Loader';
import {
  getDisplayEmail,
  getDisplayUsername,
  getUserStatusMeta,
} from './userStatusHelpers';

function UserAvatar({ src, name, size = 'lg' }) {
  const [imgFailed, setImgFailed] = useState(false);
  const initial = (name || 'U').trim().charAt(0).toUpperCase();
  const dim = size === 'lg' ? 'w-16 h-16 text-xl' : 'w-10 h-10 text-sm';

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name || 'User'}
        onError={() => setImgFailed(true)}
        className={`${dim} rounded-2xl object-cover border border-gray-700 bg-gray-900 shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dim} rounded-2xl bg-gradient-to-tr from-[#FF725E]/30 to-amber-500/20 border border-[#FF725E]/40 text-[#FF8675] font-bold flex items-center justify-center shrink-0`}
    >
      {initial}
    </div>
  );
}

export default function UserDetailModal({ userId, currentAdminId, onClose }) {
  const [modalTab, setModalTab] = useState('overview');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPurge, setConfirmPurge] = useState(false);

  const { data, isLoading, error, refetch } = useGetUserDetailQuery(userId, {
    skip: !userId,
  });
  const [updateUser, { isLoading: isUpdating }] = useUpdateUserMutation();
  const [revokeSessions, { isLoading: isRevoking }] = useRevokeUserSessionsMutation();
  const [deleteUser, { isLoading: isDeleting }] = useDeleteAdminUserMutation();
  const [restoreUser, { isLoading: isRestoring }] = useRestoreAdminUserMutation();
  const [purgeUser, { isLoading: isPurging }] = usePurgeAdminUserMutation();

  useEffect(() => {
    setModalTab('overview');
    setConfirmDelete(false);
    setConfirmPurge(false);
    if (!userId) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [userId, onClose]);

  if (!userId) return null;

  const user = data?.user;
  const profile = data?.profile;
  const artist = data?.artist;
  const subscriptions = data?.subscriptions || [];
  const orders = data?.orders || [];
  const orderSummary = data?.orderSummary || { orderCount: 0, totalSpent: 0 };
  const playlists = data?.playlists || [];
  const sessions = data?.sessions || [];
  const devices = data?.devices || [];
  const recentAudit = data?.recentAudit || [];

  const isSelf = Boolean(user && currentAdminId && String(user._id) === String(currentAdminId));
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim();
  const displayEmail = getDisplayEmail(user);
  const displayUsername = getDisplayUsername(user);
  const displayName =
    fullName || (user?.isPiiPurged ? 'Deleted User' : displayUsername || displayEmail) || 'User';
  const statusMeta = getUserStatusMeta(user);

  const handlePatch = async (patch, successMessage) => {
    try {
      await updateUser({ id: user._id, ...patch }).unwrap();
      toast.success(successMessage);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update user.');
    }
  };

  const handleRevokeSessions = async () => {
    try {
      const res = await revokeSessions(user._id).unwrap();
      toast.success(
        `Signed out across devices (revoked ${res?.deactivatedSessions ?? 0} active session(s)).`
      );
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to revoke sessions.');
    }
  };

  const handleDeleteUser = async () => {
    try {
      await deleteUser(user._id).unwrap();
      toast.success(`User "${displayName}" deleted (retained 30 days in Deleted Accounts).`);
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete user.');
    }
  };

  const handleRestoreUser = async () => {
    try {
      await restoreUser(user._id).unwrap();
      toast.success(`Account "${displayEmail}" restored to active.`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to restore account.');
    }
  };

  const handlePurgeUser = async () => {
    try {
      await purgeUser(user._id).unwrap();
      toast.success('Personal data purged from deleted account.');
      setConfirmPurge(false);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to purge deleted account.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl max-h-[90vh] bg-[#0E121A] border border-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Modal Header */}
        <div className="px-6 py-4 border-b border-gray-800 bg-[#121824] flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FF8675]">
              User Inspector
            </span>
            {isSelf && (
              <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold">
                Your Account
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
            aria-label="Close user inspector"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="p-16 text-center">
            <Loader />
          </div>
        ) : error || !user ? (
          <div className="p-12 text-center text-sm text-rose-400">
            {error?.data?.message || 'Could not load user profile.'}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Profile Hero Card */}
            <div className="p-5 rounded-2xl bg-[#090C12] border border-gray-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start gap-4 min-w-0">
                <UserAvatar src={user.avatarUrl} name={displayName} size="lg" />
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-xl font-bold font-lexend text-white truncate">
                      {displayName}
                    </h2>
                    {displayUsername && fullName && (
                      <span className="text-xs text-gray-400 font-mono">@{displayUsername}</span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}
                    >
                      {statusMeta.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-gray-800 text-gray-200 border border-gray-700">
                      {user.role || 'user'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-300">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-gray-500" />
                      <span>{user.isPiiPurged ? 'PII Purged' : displayEmail}</span>
                      {user.isEmailVerified ? (
                        <CheckCircle2
                          className="w-3.5 h-3.5 text-emerald-400"
                          title="Email verified"
                        />
                      ) : (
                        <AlertCircle
                          className="w-3.5 h-3.5 text-amber-400"
                          title="Email unverified"
                        />
                      )}
                    </span>

                    {(user.phoneNumber || user.countryCode) && (
                      <span className="inline-flex items-center gap-1.5 text-gray-400">
                        <Phone className="w-3.5 h-3.5 text-gray-500" />
                        <span>{[user.countryCode, user.phoneNumber].filter(Boolean).join(' ')}</span>
                      </span>
                    )}

                    <span className="inline-flex items-center gap-1.5 text-gray-400">
                      <Calendar className="w-3.5 h-3.5 text-gray-500" />
                      <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Library & Merch Stats */}
              <div className="flex flex-wrap sm:flex-nowrap gap-3 shrink-0">
                <div className="px-3.5 py-2.5 rounded-xl bg-[#0E121A] border border-gray-800 text-center min-w-[96px]">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500">Library</div>
                  <div className="text-xs font-bold text-white mt-0.5">
                    {playlists.length} playlist{playlists.length === 1 ? '' : 's'}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {devices.length} device{devices.length === 1 ? '' : 's'}
                  </div>
                </div>
                <div className="px-3.5 py-2.5 rounded-xl bg-[#0E121A] border border-gray-800 text-center min-w-[96px]">
                  <div className="text-[10px] uppercase tracking-wider text-gray-500">Merch</div>
                  <div className="text-xs font-bold text-white mt-0.5">
                    ${Number(orderSummary.totalSpent || 0).toFixed(2)}
                  </div>
                  <div className="text-[11px] text-gray-400">
                    {orderSummary.orderCount || 0} order(s)
                  </div>
                </div>
              </div>
            </div>

            {/* 30-Day Deletion Retention Notice or Admin Actions Toolbar */}
            {user.isDeleted ? (
              <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-700/70 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 text-xs">
                    <div className="text-sm font-semibold text-white">
                      {user.isPiiPurged
                        ? 'Deleted Account (PII Scrubbed)'
                        : 'Deleted Account — 30-Day Retention Window'}
                    </div>
                    <p className="text-gray-400">
                      {user.isPiiPurged
                        ? `Personal identity data was scrubbed on ${user.purgedAt ? new Date(user.purgedAt).toLocaleString() : '—'}. Financial and order history remains anonymized.`
                        : `Deleted ${user.deletedBy === 'admin' ? 'by Admin' : 'by user'} on ${user.deletedAt ? new Date(user.deletedAt).toLocaleString() : '—'}. Scheduled PII purge: ${user.purgeAfter ? new Date(user.purgeAfter).toLocaleDateString() : '30 days'}. Login is locked; the user may sign up fresh immediately.`}
                    </p>
                  </div>

                  {!user.isPiiPurged && (
                    <div className="flex flex-wrap items-center gap-2">
                      {user.deletedOriginalEmail && (
                        <button
                          type="button"
                          disabled={isRestoring}
                          onClick={handleRestoreUser}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>{isRestoring ? 'Restoring...' : 'Restore Account'}</span>
                        </button>
                      )}
                      {!confirmPurge && (
                        <button
                          type="button"
                          onClick={() => setConfirmPurge(true)}
                          className="px-3 py-1.5 rounded-lg bg-[#0E121A] hover:bg-rose-950/50 border border-rose-500/40 text-xs font-medium text-rose-300 flex items-center gap-1.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Purge PII Now</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {confirmPurge && !user.isPiiPurged && (
                  <div className="p-3 rounded-xl bg-rose-950/30 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="text-rose-200">
                      <strong>Permanently purge personal data?</strong> Scrubs original email, name, phone, addresses, and profile PII immediately. This account can no longer be restored.
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isPurging}
                        onClick={handlePurgeUser}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                      >
                        {isPurging ? 'Purging...' : 'Confirm Purge'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmPurge(false)}
                        className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-[#090C12] border border-gray-800/80 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs text-gray-400 flex items-center gap-1.5">
                    <Shield className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Role:</span>
                    <select
                      value={user.role || 'user'}
                      disabled={isUpdating || isSelf}
                      onChange={(e) =>
                        handlePatch({ role: e.target.value }, `Role updated to ${e.target.value}`)
                      }
                      className="bg-[#0E121A] border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF725E] disabled:opacity-50"
                    >
                      <option value="user">User (Listener)</option>
                      <option value="artist">Artist (Creator)</option>
                      <option value="admin">Admin</option>
                    </select>
                  </label>

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() =>
                      handlePatch(
                        { isEmailVerified: !user.isEmailVerified },
                        user.isEmailVerified
                          ? 'Marked email as unverified'
                          : 'Email manually verified'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0E121A] hover:bg-gray-800 border border-gray-700 text-xs font-medium text-gray-200 flex items-center gap-1.5"
                  >
                    <CheckCircle2
                      className={`w-3.5 h-3.5 ${
                        user.isEmailVerified ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    />
                    <span>{user.isEmailVerified ? 'Unverify Email' : 'Verify Email'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRevoking}
                    onClick={handleRevokeSessions}
                    className="px-3 py-1.5 rounded-lg bg-[#0E121A] hover:bg-gray-800 border border-gray-700 text-xs font-medium text-gray-200 flex items-center gap-1.5"
                  >
                    <LogOut className="w-3.5 h-3.5 text-cyan-400" />
                    <span>{isRevoking ? 'Revoking...' : 'Force Logout'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={isUpdating || isSelf}
                    onClick={() =>
                      handlePatch(
                        { isDeactivated: !user.isDeactivated },
                        user.isDeactivated ? 'Account reactivated' : 'Account deactivated'
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-[#0E121A] hover:bg-gray-800 border border-gray-700 text-xs font-medium text-amber-300 disabled:opacity-40 flex items-center gap-1.5"
                  >
                    <Power className="w-3.5 h-3.5" />
                    <span>{user.isDeactivated ? 'Reactivate' : 'Deactivate'}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isUpdating || isSelf}
                    onClick={() =>
                      handlePatch(
                        { isBan: !user.isBan },
                        user.isBan ? 'User unbanned' : 'User banned and signed out'
                      )
                    }
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40 flex items-center gap-1.5 ${
                      user.isBan
                        ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                        : 'bg-rose-600/90 hover:bg-rose-500 text-white'
                    }`}
                  >
                    {user.isBan ? (
                      <>
                        <UserCheck className="w-3.5 h-3.5" />
                        <span>Unban</span>
                      </>
                    ) : (
                      <>
                        <Ban className="w-3.5 h-3.5" />
                        <span>Ban Account</span>
                      </>
                    )}
                  </button>

                  {!isSelf && !confirmDelete && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="px-3 py-1.5 rounded-lg bg-[#0E121A] hover:bg-rose-950/50 border border-gray-800 hover:border-rose-500/40 text-xs font-medium text-rose-300 flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {confirmDelete && !user.isDeleted && (
              <div className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="text-rose-200">
                  <strong>Delete account?</strong> Locks login, frees the user&apos;s email for fresh signup, and moves this record to <strong>Deleted Accounts</strong> for 30-day retention.
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isDeleting}
                    onClick={handleDeleteUser}
                    className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold"
                  >
                    {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {/* Sub-tabs */}
            <div className="flex flex-wrap gap-2 border-b border-gray-800 pb-3">
              {[
                { id: 'overview', label: 'Overview & Audit', icon: Award },
                { id: 'subscriptions', label: `Memberships (${subscriptions.length})`, icon: Crown },
                { id: 'orders', label: `Orders (${orders.length})`, icon: ShoppingBag },
                {
                  id: 'library',
                  label: `Playlists & Devices (${playlists.length}/${devices.length})`,
                  icon: ListMusic,
                },
              ].map((t) => {
                const TabIcon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setModalTab(t.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                      modalTab === t.id
                        ? 'bg-[#FF725E] text-white'
                        : 'bg-[#090C12] text-gray-400 hover:text-white border border-gray-800'
                    }`}
                  >
                    <TabIcon className="w-3.5 h-3.5" />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            {modalTab === 'overview' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#090C12] border border-gray-800/80 space-y-2.5">
                  <div className="text-gray-400 font-semibold uppercase tracking-wider text-[11px]">
                    Account Metadata
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">User ID</span>
                    <span className="font-mono text-gray-200">{user._id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Token Version</span>
                    <span className="font-mono text-gray-200">v{user.tokenVersion ?? 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Language</span>
                    <span className="text-gray-200 uppercase">{profile?.language || 'en'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Last Updated</span>
                    <span className="text-gray-200">
                      {user.updatedAt ? new Date(user.updatedAt).toLocaleString() : '—'}
                    </span>
                  </div>
                  {user.isDeleted && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Deleted At</span>
                        <span className="text-gray-200">
                          {user.deletedAt ? new Date(user.deletedAt).toLocaleString() : '—'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Deleted By</span>
                        <span className="text-gray-200 capitalize">{user.deletedBy || 'self'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Retention Purge Date</span>
                        <span className="text-gray-200">
                          {user.purgeAfter ? new Date(user.purgeAfter).toLocaleDateString() : '—'}
                        </span>
                      </div>
                    </>
                  )}
                  {artist && (
                    <div className="pt-2 border-t border-gray-800 flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-[#FF8675] font-semibold">
                        <Sparkles className="w-3.5 h-3.5" /> Linked Artist Profile
                      </span>
                      <span className="text-white font-medium">
                        {artist.name} ({artist.isActive ? 'Active' : 'Suspended'})
                      </span>
                    </div>
                  )}
                  {profile?.bio && (
                    <div className="pt-2 border-t border-gray-800">
                      <div className="text-gray-500 mb-1">Bio</div>
                      <p className="text-gray-300 leading-relaxed">{profile.bio}</p>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#090C12] border border-gray-800/80 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-gray-400 font-semibold uppercase tracking-wider text-[11px]">
                    <History className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Recent Admin Actions</span>
                  </div>
                  {recentAudit.length === 0 ? (
                    <p className="text-gray-500 py-4">No recorded admin audit actions for this user.</p>
                  ) : (
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                      {recentAudit.map((a) => (
                        <div
                          key={a._id}
                          className="p-2.5 rounded-lg bg-[#0E121A] border border-gray-800 flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="font-mono text-gray-200 font-semibold truncate">
                              {a.action}
                            </div>
                            <div className="text-[11px] text-gray-500 truncate">
                              by {a.actor?.username || a.actor?.email || 'Admin'}
                            </div>
                          </div>
                          <span className="text-[10px] text-gray-500 shrink-0">
                            {new Date(a.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {modalTab === 'subscriptions' && (
              <div className="rounded-xl bg-[#090C12] border border-gray-800/80 overflow-hidden text-xs">
                {subscriptions.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">
                    No subscription history for this user.
                  </div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-[#111520] text-gray-400 uppercase text-[11px] border-b border-gray-800">
                      <tr>
                        <th className="py-2.5 px-4">Plan</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3">Provider</th>
                        <th className="py-2.5 px-3">Cycle</th>
                        <th className="py-2.5 px-4">Expires / Renews</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/70">
                      {subscriptions.map((s) => (
                        <tr key={s._id}>
                          <td className="py-2.5 px-4 font-semibold text-white">
                            {s.subscriptionId?.name || 'Membership'}
                          </td>
                          <td className="py-2.5 px-3 capitalize text-gray-200">{s.status}</td>
                          <td className="py-2.5 px-3 uppercase text-gray-400">{s.provider || '—'}</td>
                          <td className="py-2.5 px-3 capitalize text-gray-300">
                            {s.billingCycle || 'monthly'}
                          </td>
                          <td className="py-2.5 px-4 text-gray-400">
                            {s.endDate ? new Date(s.endDate).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {modalTab === 'orders' && (
              <div className="rounded-xl bg-[#090C12] border border-gray-800/80 overflow-hidden text-xs">
                {orders.length === 0 ? (
                  <div className="p-8 text-center text-gray-500">No merch orders placed yet.</div>
                ) : (
                  <table className="w-full text-left">
                    <thead className="bg-[#111520] text-gray-400 uppercase text-[11px] border-b border-gray-800">
                      <tr>
                        <th className="py-2.5 px-4">Order</th>
                        <th className="py-2.5 px-3">Items</th>
                        <th className="py-2.5 px-3">Total</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-4">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/70">
                      {orders.map((ord) => (
                        <tr key={ord._id}>
                          <td className="py-2.5 px-4 font-mono text-gray-200">
                            #{String(ord._id).slice(-6).toUpperCase()}
                          </td>
                          <td className="py-2.5 px-3 text-gray-300">
                            {Array.isArray(ord.items) ? ord.items.length : 0} item(s)
                          </td>
                          <td className="py-2.5 px-3 font-semibold text-white">
                            ${Number(ord.totalAmount || 0).toFixed(2)}
                          </td>
                          <td className="py-2.5 px-3 capitalize text-gray-200">{ord.status}</td>
                          <td className="py-2.5 px-4 text-gray-400">
                            {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {modalTab === 'library' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-4 rounded-xl bg-[#090C12] border border-gray-800/80 space-y-2.5">
                  <div className="text-gray-400 font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <ListMusic className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Created Playlists ({playlists.length})</span>
                  </div>
                  {playlists.length === 0 ? (
                    <p className="text-gray-500 py-3">No playlists created.</p>
                  ) : (
                    <div className="space-y-2">
                      {playlists.map((pl) => (
                        <div
                          key={pl._id}
                          className="p-2.5 rounded-lg bg-[#0E121A] border border-gray-800 flex items-center justify-between gap-2"
                        >
                          <div className="font-medium text-white truncate">{pl.name}</div>
                          <div className="text-[11px] text-gray-400 shrink-0">
                            {pl.mediaCount} tracks · {pl.visibility}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-[#090C12] border border-gray-800/80 space-y-2.5">
                  <div className="text-gray-400 font-semibold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Devices ({devices.length}) &amp; Web Sessions ({sessions.length})</span>
                  </div>
                  {devices.length === 0 && sessions.length === 0 ? (
                    <p className="text-gray-500 py-3">No active devices or sessions recorded.</p>
                  ) : (
                    <div className="space-y-2">
                      {devices.map((d) => (
                        <div
                          key={d._id}
                          className="p-2.5 rounded-lg bg-[#0E121A] border border-gray-800 flex items-center justify-between gap-2"
                        >
                          <div className="text-gray-200 font-medium truncate">
                            {d.deviceName || 'Mobile App'} ({d.platform || 'unknown'})
                          </div>
                          <span className="text-[11px] text-gray-500 shrink-0">
                            v{d.appVersion || '—'}
                          </span>
                        </div>
                      ))}
                      {sessions.map((s) => (
                        <div
                          key={s._id}
                          className="p-2.5 rounded-lg bg-[#0E121A] border border-gray-800 flex items-center justify-between gap-2"
                        >
                          <div className="text-gray-300 truncate">
                            {s.deviceInfo || 'Admin/API Session'} · {s.ipAddress || '—'}
                          </div>
                          <span className="text-[10px] text-emerald-400 shrink-0">Active</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
