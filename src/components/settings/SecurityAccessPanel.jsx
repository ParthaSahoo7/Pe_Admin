import React, { useState } from 'react';
import { KeyRound, Laptop, Shield, Trash2, Check, LogOut, UserCheck } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useChangeAdminPasswordMutation,
  useGetAdminSessionsQuery,
  useRevokeAdminSessionMutation,
  useGetUsersQuery,
  useUpdateAdminUserPermissionsMutation,
} from '../../store/features/adminApi';
import { FieldGroup, SectionCard } from './SettingsUI';

const PERMISSION_OPTIONS = [
  { key: 'super_admin', label: 'Full Owner Access', desc: 'Can manage everything' },
  { key: 'orders', label: 'Orders & Shipping', desc: 'Pack, dispatch & refund orders' },
  { key: 'store', label: 'Store & Coupons', desc: 'Manage products & promos' },
  { key: 'media', label: 'Music, Video & Radio', desc: 'Publish & moderate content' },
  { key: 'users', label: 'Users & Artists', desc: 'Approve artists & manage accounts' },
  { key: 'analytics', label: 'Analytics', desc: 'View reports & earnings' },
  { key: 'broadcast', label: 'Push Campaigns', desc: 'Send fan notifications' },
  { key: 'settings', label: 'System Settings', desc: 'Maintenance & app configuration' },
];

export default function SecurityAccessPanel({ user, onLogout }) {
  const [changePassword, { isLoading: isChangingPassword }] = useChangeAdminPasswordMutation();
  const { data: sessions = [], refetch: refetchSessions } = useGetAdminSessionsQuery();
  const [revokeSession] = useRevokeAdminSessionMutation();
  const { data: users = [] } = useGetUsersQuery();
  const [updatePermissions] = useUpdateAdminUserPermissionsMutation();

  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingAdminId, setSavingAdminId] = useState('');

  const adminUsers = (Array.isArray(users) ? users : []).filter((u) => u.role === 'admin');

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('Your new passwords do not match.');
      return;
    }
    try {
      await changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      }).unwrap();
      toast.success('Your password has been updated.');
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update password');
    }
  };

  const handleRevokeSession = async (sessionId) => {
    try {
      await revokeSession(sessionId).unwrap();
      toast.info('Device signed out.');
      refetchSessions();
    } catch (err) {
      toast.error(err?.data?.message || 'Could not sign out device');
    }
  };

  const handleTogglePermission = async (adminUser, permKey) => {
    const current =
      Array.isArray(adminUser.adminPermissions) && adminUser.adminPermissions.length
        ? adminUser.adminPermissions
        : ['super_admin'];

    let next;
    if (permKey === 'super_admin') {
      next = ['super_admin'];
    } else {
      const base = current.filter((p) => p !== 'super_admin');
      next = base.includes(permKey) ? base.filter((p) => p !== permKey) : [...base, permKey];
      if (next.length === 0) next = ['super_admin'];
    }

    setSavingAdminId(adminUser._id);
    try {
      await updatePermissions({ id: adminUser._id, adminPermissions: next }).unwrap();
      toast.success(`Updated permissions for ${adminUser.username || adminUser.email}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Could not update permissions');
    } finally {
      setSavingAdminId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SectionCard
          icon={UserCheck}
          iconTone="coral"
          title="Your Admin Profile"
          subtitle="Currently signed-in administrator account details."
        >
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#FF725E]/15 text-[#FF725E] flex items-center justify-center font-bold text-xl font-lexend border border-[#FF725E]/30 shrink-0">
              {user?.username?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold font-lexend text-white truncate">
                {user?.username || 'Administrator'}
              </h3>
              <p className="text-sm text-gray-400 truncate">{user?.email || 'admin@pe.com'}</p>
              <span className="inline-block mt-1 text-[11px] px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 uppercase font-semibold">
                {user?.role || 'admin'}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800/80 flex items-center justify-between gap-3">
            <span className="text-xs text-gray-400">Finished managing the portal?</span>
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </SectionCard>

        <SectionCard
          icon={KeyRound}
          iconTone="amber"
          title="Change Password"
          subtitle="Use a strong password of at least 8 characters to protect your admin portal."
        >
          <form onSubmit={handlePasswordSubmit} className="space-y-3">
            <FieldGroup label="Current Password">
              <input
                type="password"
                required
                placeholder="Enter your current password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm((p) => ({ ...p, currentPassword: e.target.value }))}
                className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
              />
            </FieldGroup>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FieldGroup label="New Password">
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="At least 8 characters"
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, newPassword: e.target.value }))}
                  className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                />
              </FieldGroup>
              <FieldGroup label="Confirm New Password">
                <input
                  type="password"
                  required
                  minLength={8}
                  placeholder="Type it again"
                  value={pwForm.confirmPassword}
                  onChange={(e) => setPwForm((p) => ({ ...p, confirmPassword: e.target.value }))}
                  className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                />
              </FieldGroup>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={isChangingPassword}
                className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-semibold"
              >
                {isChangingPassword ? 'Updating...' : 'Save New Password'}
              </button>
            </div>
          </form>
        </SectionCard>
      </div>

      <SectionCard
        icon={Shield}
        iconTone="purple"
        title="Team Member Access & Permissions"
        subtitle="Click a permission badge below to choose what each admin account is allowed to manage."
      >
        {adminUsers.length === 0 ? (
          <p className="text-xs text-gray-500">No administrator accounts found.</p>
        ) : (
          <div className="space-y-4">
            {adminUsers.map((admin) => {
              const perms =
                Array.isArray(admin.adminPermissions) && admin.adminPermissions.length
                  ? admin.adminPermissions
                  : ['super_admin'];
              return (
                <div
                  key={admin._id}
                  className="p-4 rounded-xl bg-[#0B0E14] border border-gray-800 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-sm font-bold text-white">{admin.username || 'Admin'}</span>
                      <span className="text-xs text-gray-400 ml-2">{admin.email}</span>
                    </div>
                    {savingAdminId === admin._id && (
                      <span className="text-xs text-[#FF725E] font-medium">Saving changes...</span>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {PERMISSION_OPTIONS.map((opt) => {
                      const selected = perms.includes(opt.key);
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          disabled={savingAdminId === admin._id}
                          onClick={() => handleTogglePermission(admin, opt.key)}
                          className={`p-2.5 rounded-xl border text-left transition-colors ${
                            selected
                              ? 'bg-[#FF725E]/15 border-[#FF725E]/50 text-white'
                              : 'bg-gray-900/60 border-gray-800 text-gray-400 hover:border-gray-700 hover:text-gray-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-xs font-semibold">{opt.label}</span>
                            {selected && <Check className="w-3.5 h-3.5 text-[#FF725E] shrink-0" />}
                          </div>
                          <p className="text-[10px] text-gray-500 mt-0.5 leading-tight">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SectionCard>

      <SectionCard
        icon={Laptop}
        iconTone="blue"
        title="Active Devices Signed In"
        subtitle="If you notice an unfamiliar device or browser, click Sign Out Device immediately."
      >
        {!sessions.length ? (
          <p className="text-xs text-gray-500">
            No separate active device sessions found for your account.
          </p>
        ) : (
          <div className="divide-y divide-gray-800/80">
            {sessions.map((s) => (
              <div key={s._id} className="py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <p className="text-white font-semibold truncate">
                    {s.deviceInfo?.platform || s.deviceInfo?.os || 'Web Browser / Admin Portal'}{' '}
                    {s.ipAddress ? `· IP ${s.ipAddress}` : ''}
                  </p>
                  <p className="text-gray-500 mt-0.5">
                    Signed in on {s.createdAt ? new Date(s.createdAt).toLocaleString() : 'Unknown date'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRevokeSession(s._id)}
                  className="px-3 py-1.5 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/40 text-rose-300 font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Sign Out Device</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
