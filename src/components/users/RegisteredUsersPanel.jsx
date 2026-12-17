import React, { useEffect, useState } from 'react';
import {
  Search,
  Users,
  CheckCircle2,
  AlertCircle,
  Ban,
  UserCheck,
  Sparkles,
  Shield,
  Download,
  RefreshCw,
  Eye,
  Crown,
  ShoppingBag,
  UserPlus,
  X,
} from 'lucide-react';
import { useSelector } from 'react-redux';
import { toast } from 'react-toastify';
import { BASE_URL } from '../../constant';
import {
  useGetUsersDirectoryQuery,
  useUpdateUserMutation,
} from '../../store/features/adminApi';
import Loader from '../Loader';
import ConfirmationModal from '../ConfirmationModal';
import UserDetailModal from './UserDetailModal';
import {
  getDisplayEmail,
  getDisplayUsername,
  getUserStatusMeta,
} from './userStatusHelpers';

function RowAvatar({ src, name }) {
  const [failed, setFailed] = useState(false);
  const initial = (name || 'U').trim().charAt(0).toUpperCase();

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name || 'User'}
        onError={() => setFailed(true)}
        className="w-9 h-9 rounded-xl object-cover border border-gray-700 bg-gray-900 shrink-0"
      />
    );
  }

  return (
    <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF725E]/25 to-amber-500/20 border border-[#FF725E]/35 text-[#FF8675] text-xs font-bold flex items-center justify-center shrink-0">
      {initial}
    </div>
  );
}

const ROLE_BADGE_MAP = {
  admin: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  artist: 'bg-[#FF725E]/15 text-[#FF8675] border-[#FF725E]/30',
  user: 'bg-gray-800 text-gray-300 border-gray-700',
};

export default function RegisteredUsersPanel() {
  const currentAdminId = useSelector((state) => state.auth?.user?._id || state.auth?.user?.id);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [verifiedFilter, setVerifiedFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);

  const [selectedUserId, setSelectedUserId] = useState(null);
  const [banModalUser, setBanModalUser] = useState(null);
  const [roleModalState, setRoleModalState] = useState(null); // { user, newRole }
  const [isExporting, setIsExporting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data, isLoading, isFetching, error, refetch } = useGetUsersDirectoryQuery({
    search: debouncedSearch,
    role: roleFilter,
    status: statusFilter,
    verified: verifiedFilter,
    sort: sortBy,
    page,
    limit: 25,
  });

  const [updateUser, { isLoading: isUpdatingUser }] = useUpdateUserMutation();

  const users = data?.items || [];
  const total = data?.total || 0;
  const totalPages = data?.pages || 1;
  const summary = data?.summary || {};

  const handleConfirmBan = async () => {
    if (!banModalUser) return;
    const willBan = !banModalUser.isBan;
    try {
      await updateUser({ id: banModalUser._id, isBan: willBan }).unwrap();
      toast.success(
        `User "${banModalUser.username || banModalUser.email}" ${willBan ? 'banned' : 'unbanned'}.`
      );
      setBanModalUser(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update ban status.');
    }
  };

  const handleConfirmRoleChange = async () => {
    if (!roleModalState?.user) return;
    try {
      await updateUser({
        id: roleModalState.user._id,
        role: roleModalState.newRole,
      }).unwrap();
      toast.success(`Role changed to ${roleModalState.newRole}.`);
      setRoleModalState(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update user role.');
    }
  };

  const handleQuickVerifyEmail = async (u, e) => {
    e.stopPropagation();
    try {
      await updateUser({ id: u._id, isEmailVerified: true }).unwrap();
      toast.success(`Verified ${u.email}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to verify email.');
    }
  };

  const handleExportCsv = async () => {
    setIsExporting(true);
    try {
      const sp = new URLSearchParams();
      if (debouncedSearch) sp.set('search', debouncedSearch);
      if (roleFilter !== 'all') sp.set('role', roleFilter);
      if (statusFilter !== 'all') sp.set('status', statusFilter);
      if (verifiedFilter !== 'all') sp.set('verified', verifiedFilter);
      sp.set('sort', sortBy);

      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/users/export?${sp.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `registered-users-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Exported registered users CSV.');
    } catch {
      toast.error('Could not export users CSV.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Total Accounts</span>
            <Users className="w-4 h-4 text-[#FF725E]" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white mt-2">
            {(summary.totalUsers ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">
            {(summary.activeUsers ?? 0).toLocaleString()} active
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Verified Email</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-emerald-300 mt-2">
            {(summary.verifiedUsers ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-amber-400/90 mt-0.5">
            {summary.unverifiedUsers ?? 0} unverified
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>New (7 Days)</span>
            <UserPlus className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white mt-2">
            {(summary.newLast7d ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Recent signups</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Artists</span>
            <Sparkles className="w-4 h-4 text-[#FF8675]" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white mt-2">
            {(summary.artistCount ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Creator Studio enabled</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Admins</span>
            <Shield className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white mt-2">
            {(summary.adminCount ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5">Staff operators</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Restricted</span>
            <Ban className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-rose-300 mt-2">
            {(summary.bannedUsers ?? 0) + (summary.deactivatedUsers ?? 0)}
          </div>
          <div className="text-[11px] text-gray-500 mt-0.5 flex flex-wrap items-center gap-1">
            <span>
              {summary.bannedUsers ?? 0} banned · {summary.deactivatedUsers ?? 0} inactive ·
            </span>
            <button
              type="button"
              onClick={() => {
                setStatusFilter('deleted');
                setSortBy('deleted');
                setPage(1);
              }}
              className="text-slate-300 hover:text-[#FF8675] underline underline-offset-2"
            >
              {summary.deletedUsers ?? 0} deleted
            </button>
          </div>
        </div>
      </div>

      {/* Filters & Toolbar */}
      <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, @username, email, or phone..."
              className="w-full bg-[#06080C] border border-gray-800 rounded-xl pl-10 pr-8 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={roleFilter}
            onChange={(e) => {
              setRoleFilter(e.target.value);
              setPage(1);
            }}
            className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="all">Role: All</option>
            <option value="user">Role: Listener</option>
            <option value="artist">Role: Artist</option>
            <option value="admin">Role: Admin</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="all">Status: All (Active &amp; Restricted)</option>
            <option value="active">Status: Active</option>
            <option value="banned">Status: Banned</option>
            <option value="deactivated">Status: Deactivated</option>
            <option value="deleted">Status: Deleted (30d Retention)</option>
          </select>

          <select
            value={verifiedFilter}
            onChange={(e) => {
              setVerifiedFilter(e.target.value);
              setPage(1);
            }}
            className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="all">Email: All</option>
            <option value="verified">Email: Verified</option>
            <option value="unverified">Email: Unverified</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="newest">Sort: Newest</option>
            <option value="oldest">Sort: Oldest</option>
            <option value="deleted">Sort: Recently Deleted</option>
            <option value="name">Sort: Name (A-Z)</option>
          </select>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="px-3.5 py-2 rounded-xl bg-[#06080C] hover:bg-gray-900 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={isExporting}
            className="px-3.5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{isExporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Directory Table */}
      <div className="rounded-2xl bg-[#0B0E14] border border-gray-800/90 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center">
            <Loader />
          </div>
        ) : error ? (
          <div className="p-10 text-center text-sm text-rose-400">
            Failed to load users: {error?.data?.message || error?.message || 'Unknown error'}
          </div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-8 h-8 text-gray-600 mx-auto" />
            <div className="text-sm font-semibold text-gray-300">No matching users found</div>
            <p className="text-xs text-gray-500">
              Adjust your search query or reset role/status filters to see registered accounts.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111520] text-gray-400 uppercase text-[11px] border-b border-gray-800">
                <tr>
                  <th className="py-3.5 px-4">User</th>
                  <th className="py-3.5 px-3">Email &amp; Contact</th>
                  <th className="py-3.5 px-3">Role &amp; Plan</th>
                  <th className="py-3.5 px-3">Orders &amp; Spend</th>
                  <th className="py-3.5 px-3">Status</th>
                  <th className="py-3.5 px-3">Joined</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {users.map((u) => {
                  const fullName = [u.firstName, u.lastName].filter(Boolean).join(' ').trim();
                  const displayUsername = getDisplayUsername(u);
                  const displayEmail = getDisplayEmail(u);
                  const displayName =
                    fullName || (u.isPiiPurged ? 'Deleted User' : displayUsername) || 'User';
                  const statusMeta = getUserStatusMeta(u);
                  const isSelf =
                    currentAdminId && String(u._id) === String(currentAdminId);
                  const roleClass = ROLE_BADGE_MAP[u.role] || ROLE_BADGE_MAP.user;

                  return (
                    <tr
                      key={u._id}
                      onClick={() => setSelectedUserId(u._id)}
                      className="hover:bg-[#131926] cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <RowAvatar src={u.avatarUrl} name={displayName} />
                          <div className="min-w-0">
                            <div className="font-semibold text-white truncate flex items-center gap-1.5">
                              <span className="truncate">{displayName}</span>
                              {isSelf && (
                                <span className="px-1.5 py-0.2 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 text-[10px]">
                                  You
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-gray-400 font-mono truncate">
                              @{displayUsername}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 text-gray-200 max-w-[230px]">
                          <span className="truncate" title={displayEmail}>
                            {u.isPiiPurged ? 'PII Purged' : displayEmail}
                          </span>
                          {u.isEmailVerified ? (
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-emerald-400 shrink-0"
                              title="Verified email"
                            />
                          ) : !u.isDeleted ? (
                            <button
                              type="button"
                              onClick={(e) => handleQuickVerifyEmail(u, e)}
                              title="Email unverified — click to verify manually"
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold shrink-0 hover:bg-amber-500/25"
                            >
                              <AlertCircle className="w-3 h-3" />
                              Verify
                            </button>
                          ) : null}
                        </div>
                        {(u.phoneNumber || u.countryCode) && (
                          <div className="text-[11px] text-gray-500 mt-0.5">
                            {[u.countryCode, u.phoneNumber].filter(Boolean).join(' ')}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-3" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-1.5">
                          <select
                            value={u.role || 'user'}
                            disabled={isUpdatingUser || isSelf || u.isDeleted}
                            onChange={(e) => {
                              const nextRole = e.target.value;
                              if (nextRole !== (u.role || 'user')) {
                                setRoleModalState({ user: u, newRole: nextRole });
                              }
                            }}
                            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border bg-[#06080C] cursor-pointer focus:outline-none disabled:opacity-50 ${roleClass}`}
                          >
                            <option value="user">Listener</option>
                            <option value="artist">Artist</option>
                            <option value="admin">Admin</option>
                          </select>
                          {u.subscription ? (
                            <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-semibold ml-1.5">
                              <Crown className="w-2.5 h-2.5" />
                              <span>{u.subscription.planName}</span>
                            </div>
                          ) : (
                            <div className="text-[10px] text-gray-500">Free plan</div>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-1.5 text-gray-200">
                          <ShoppingBag className="w-3.5 h-3.5 text-gray-500" />
                          <span>
                            {u.orderCount || 0} order{u.orderCount === 1 ? '' : 's'}
                          </span>
                          {u.totalSpent > 0 && (
                            <span className="text-emerald-300 font-semibold">
                              (${Number(u.totalSpent).toFixed(2)})
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-gray-500 mt-0.5">
                          {u.lastOrderAt
                            ? `Last order ${new Date(u.lastOrderAt).toLocaleDateString()}`
                            : 'No purchases yet'}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.badgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                        {statusMeta.subtitle && (
                          <div className="text-[10px] text-gray-400 mt-1">{statusMeta.subtitle}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-3 text-gray-400 whitespace-nowrap">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setSelectedUserId(u._id)}
                            className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[11px] font-semibold text-white inline-flex items-center gap-1"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#FF725E]" />
                            <span>Inspect</span>
                          </button>
                          <button
                            type="button"
                            disabled={isUpdatingUser || isSelf}
                            onClick={() => setBanModalUser(u)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 disabled:opacity-40 ${
                              u.isBan
                                ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                                : 'bg-rose-600/85 hover:bg-rose-500 text-white'
                            }`}
                          >
                            {u.isBan ? (
                              <>
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Unban</span>
                              </>
                            ) : (
                              <>
                                <Ban className="w-3.5 h-3.5" />
                                <span>Ban</span>
                              </>
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Footer */}
        <div className="px-4 py-3 border-t border-gray-800 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-400">
          <span>
            Showing <strong className="text-white">{users.length}</strong> of{' '}
            <strong className="text-white">{total.toLocaleString()}</strong> matching user(s)
          </span>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-[#06080C] border border-gray-800 text-white disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-gray-300">
                Page {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#06080C] border border-gray-800 text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Ban / Unban Modal */}
      <ConfirmationModal
        isOpen={Boolean(banModalUser)}
        onClose={() => !isUpdatingUser && setBanModalUser(null)}
        onConfirm={handleConfirmBan}
        title={banModalUser?.isBan ? 'Unban User Account' : 'Ban User Account'}
        itemName={banModalUser?.username || banModalUser?.email}
        message={
          banModalUser?.isBan
            ? 'Are you sure you want to restore access for this user? They will be able to sign in again.'
            : 'Banning will immediately invalidate all active sessions and block sign-in across web and mobile.'
        }
        confirmText={banModalUser?.isBan ? 'Yes, Unban User' : 'Yes, Ban User'}
        cancelText="Cancel"
        variant={banModalUser?.isBan ? 'warning' : 'danger'}
        isLoading={isUpdatingUser}
      />

      {/* Role Change Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(roleModalState)}
        onClose={() => !isUpdatingUser && setRoleModalState(null)}
        onConfirm={handleConfirmRoleChange}
        title="Confirm Role Change"
        itemName={roleModalState?.user?.username || roleModalState?.user?.email}
        message={`Change account role from "${roleModalState?.user?.role || 'user'}" to "${roleModalState?.newRole}"? Active sessions will be refreshed for security.`}
        confirmText={`Change to ${roleModalState?.newRole || ''}`}
        cancelText="Cancel"
        variant={roleModalState?.newRole === 'admin' ? 'danger' : 'warning'}
        isLoading={isUpdatingUser}
      />

      {/* User Inspector Modal */}
      <UserDetailModal
        userId={selectedUserId}
        currentAdminId={currentAdminId}
        onClose={() => setSelectedUserId(null)}
      />
    </div>
  );
}
