import React, { useState } from 'react';
import {
  Server,
  CreditCard,
  Cloud,
  Bell,
  Mail,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Send,
  Activity,
  Terminal,
  Play,
  RotateCcw,
  Trash2,
  Clock,
  Webhook,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { BASE_URL } from '../../constant';
import {
  useGetSystemDiagnosticsQuery,
  useReconcileAdminMediaMutation,
  useSendTestEmailMutation,
  useSendTestPushMutation,
  useGetOpsOverviewQuery,
  useRunOpsJobMutation,
  useRestoreAdminUserMutation,
  usePurgeAdminUserMutation,
} from '../../store/features/adminApi';
import Loader from '../Loader';
import { SectionCard } from './SettingsUI';

function StatusBadge({ ok, labelOk = 'Working', labelBad = 'Needs Check' }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border whitespace-nowrap ${
        ok
          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
          : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
      }`}
    >
      {ok ? <CheckCircle2 className="w-3.5 h-3.5" /> : <AlertTriangle className="w-3.5 h-3.5" />}
      <span>{ok ? labelOk : labelBad}</span>
    </span>
  );
}

export default function SystemDiagnosticsPanel({ adminEmail = '' }) {
  const { data: diag, isLoading, isFetching, refetch } = useGetSystemDiagnosticsQuery();
  const { data: ops, isFetching: isOpsFetching, refetch: refetchOps } = useGetOpsOverviewQuery();
  const [reconcileMedia, { isLoading: isReconciling }] = useReconcileAdminMediaMutation();
  const [runOpsJob, { isLoading: isRunningJob }] = useRunOpsJobMutation();
  const [restoreUser] = useRestoreAdminUserMutation();
  const [purgeUser] = usePurgeAdminUserMutation();
  const [sendTestEmail, { isLoading: isSendingEmail }] = useSendTestEmailMutation();
  const [sendTestPush, { isLoading: isSendingPush }] = useSendTestPushMutation();
  const [testEmailInput, setTestEmailInput] = useState(adminEmail || '');
  const [activeJobKey, setActiveJobKey] = useState('');

  const handleRunJob = async (jobKey) => {
    setActiveJobKey(jobKey);
    try {
      const res = await runOpsJob(jobKey).unwrap();
      toast.success(res?.summary || 'Background job finished.');
      refetchOps();
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to run background job.');
    } finally {
      setActiveJobKey('');
    }
  };

  const handleRestoreDeletedUser = async (user) => {
    try {
      await restoreUser(user._id).unwrap();
      toast.success(`Restored ${user.originalEmail || user.username}.`);
      refetchOps();
    } catch (err) {
      toast.error(err?.data?.message || 'Restore failed.');
    }
  };

  const handlePurgeDeletedUser = async (user) => {
    try {
      await purgeUser(user._id).unwrap();
      toast.success(`Scrubbed PII for ${user.originalEmail || user.username}.`);
      refetchOps();
    } catch (err) {
      toast.error(err?.data?.message || 'Purge failed.');
    }
  };

  const handleTestEmail = async (e) => {
    e.preventDefault();
    try {
      const res = await sendTestEmail({ email: testEmailInput.trim() || adminEmail }).unwrap();
      toast.success(`Test email delivered to ${res?.recipient || testEmailInput}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Could not send test email');
    }
  };

  const handleTestPush = async () => {
    try {
      const res = await sendTestPush({}).unwrap();
      toast.success(`Push test sent (${res?.queuedCount || 0} registered device(s)).`);
    } catch (err) {
      toast.error(err?.data?.message || 'Could not send test notification');
    }
  };

  const handleReconcile = async () => {
    try {
      await reconcileMedia().unwrap();
      toast.success('Media processing queue checked and updated.');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Could not check media queue');
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 text-center">
        <Loader />
      </div>
    );
  }

  const allHealthy =
    Boolean(diag?.database?.healthy) &&
    Boolean(diag?.stripe?.configured && diag?.stripe?.keysMatch) &&
    Boolean(diag?.aws?.bucketConfigured) &&
    (diag?.aws?.failedTranscodes || 0) === 0;

  return (
    <div className="space-y-6">
      {/* Friendly Overall Summary Banner */}
      <div
        className={`p-5 rounded-2xl border flex flex-wrap items-center justify-between gap-4 ${
          allHealthy
            ? 'bg-emerald-950/20 border-emerald-800/40'
            : 'bg-amber-950/20 border-amber-800/40'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              allHealthy
                ? 'bg-emerald-500/15 text-emerald-300'
                : 'bg-amber-500/15 text-amber-300'
            }`}
          >
            {allHealthy ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold font-lexend text-white">
              {allHealthy ? 'All Core Systems Running Smoothly' : 'One or More Services Need Attention'}
            </h2>
            <p className="text-xs text-gray-300 mt-1">
              {allHealthy
                ? 'Database, payment processing, media storage, and notifications are connected properly.'
                : 'Review any amber cards below to fix payment keys, failed video conversions, or email settings.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/logs"
            className="px-3.5 py-2 rounded-xl bg-[#0B0E14] hover:bg-gray-900 border border-gray-700 text-xs font-semibold text-[#FF8675] flex items-center gap-1.5"
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Server Logs</span>
          </Link>
          <button
            type="button"
            onClick={refetch}
            disabled={isFetching}
            className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white flex items-center gap-2 shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Run Health Check</span>
          </button>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <SectionCard
          icon={Server}
          iconTone="emerald"
          title="Server & Database"
          subtitle="Confirms your admin portal and mobile app can read and save data."
          badge={<StatusBadge ok={Boolean(diag?.database?.healthy)} labelOk="Online" labelBad="Offline" />}
        >
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
              <span className="text-gray-400">Backend Server Address</span>
              <span className="font-mono text-gray-200 truncate max-w-[230px]">{BASE_URL}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
              <span className="text-gray-400">Database Status</span>
              <span className="font-semibold text-white capitalize">{diag?.database?.status || 'Unknown'}</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
              <span className="text-gray-400">Recorded Admin Activity Events</span>
              <span className="font-semibold text-white">{diag?.audit?.totalEvents ?? 0}</span>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          icon={CreditCard}
          iconTone="purple"
          title="Store Payments (Stripe)"
          subtitle="Verifies your secret & app payment keys belong to the same Stripe account."
          badge={
            <StatusBadge
              ok={Boolean(diag?.stripe?.configured && diag?.stripe?.keysMatch)}
              labelOk="Connected & Matched"
              labelBad={diag?.stripe?.configured ? 'Keys Do Not Match' : 'Not Set Up'}
            />
          }
        >
          <div className="space-y-2.5 text-xs">
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
              <span className="text-gray-400">Environment Mode</span>
              <span className="font-semibold text-white uppercase">
                {diag?.stripe?.mode === 'live' ? 'Live Money (Production)' : diag?.stripe?.mode === 'test' ? 'Test Mode (Sandbox)' : 'Unconfigured'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
              <span className="text-gray-400">App &amp; Server Key Match</span>
              <span className={diag?.stripe?.keysMatch ? 'text-emerald-300 font-semibold' : 'text-rose-400 font-semibold'}>
                {diag?.stripe?.keysMatch ? 'Same Stripe Account' : 'Mismatch Detected'}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
              <span className="text-gray-400">Payment Confirmation Webhooks</span>
              <span className={diag?.stripe?.webhookSecretSet ? 'text-emerald-300 font-semibold' : 'text-amber-300 font-semibold'}>
                {diag?.stripe?.webhookSecretSet ? 'Active' : 'Missing Webhook Secret'}
              </span>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          icon={Cloud}
          iconTone="amber"
          title="Audio & Video File Processing"
          subtitle="Tracks S3 file storage and songs/videos currently converting for streaming."
          badge={
            <StatusBadge
              ok={Boolean(diag?.aws?.bucketConfigured && (diag?.aws?.failedTranscodes || 0) === 0)}
              labelOk="No Stuck Uploads"
              labelBad={`${diag?.aws?.failedTranscodes || 0} Failed Uploads`}
            />
          }
        >
          <div className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
                <span className="text-gray-400 block">Currently Converting</span>
                <span className="text-base font-bold text-white">{diag?.aws?.processingTranscodes ?? 0}</span>
              </div>
              <div className="p-3 rounded-xl bg-[#0B0E14] border border-gray-800">
                <span className="text-gray-400 block">Failed Conversions</span>
                <span className={`text-base font-bold ${(diag?.aws?.failedTranscodes || 0) > 0 ? 'text-rose-400' : 'text-emerald-300'}`}>
                  {diag?.aws?.failedTranscodes ?? 0}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <span className="text-gray-500 font-mono truncate max-w-[220px]">
                Bucket: {diag?.aws?.bucketName || 'Not configured'}
              </span>
              <button
                type="button"
                onClick={handleReconcile}
                disabled={isReconciling}
                className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isReconciling ? 'animate-spin' : ''}`} />
                <span>{isReconciling ? 'Checking...' : 'Sync Processing Queue'}</span>
              </button>
            </div>
          </div>
        </SectionCard>

        <SectionCard
          icon={Bell}
          iconTone="blue"
          title="Test Email & Mobile Push Alerts"
          subtitle="Send a quick test message to verify customer emails and phone notifications work."
          badge={
            <StatusBadge
              ok={Boolean(diag?.notifications?.emailConfigured && diag?.notifications?.pushEnabled)}
              labelOk="Ready"
              labelBad="Partial Setup"
            />
          }
        >
          <form onSubmit={handleTestEmail} className="space-y-3 text-xs">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label className="block text-gray-300 font-medium">
                  Send a test email to confirm SMTP delivery works:
                </label>
                <Link
                  to="/emails"
                  className="text-[11px] font-semibold text-[#FF8675] hover:text-[#FF725E]"
                >
                  View Email Coverage &amp; Previews &rarr;
                </Link>
              </div>
              <div className="flex flex-wrap gap-2">
                <input
                  type="email"
                  value={testEmailInput}
                  onChange={(e) => setTestEmailInput(e.target.value)}
                  placeholder="you@domain.com"
                  className="flex-1 min-w-[180px] bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                />
                <button
                  type="submit"
                  disabled={isSendingEmail}
                  className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 font-semibold text-white flex items-center gap-1.5"
                >
                  <Mail className="w-3.5 h-3.5 text-[#FF725E]" />
                  <span>{isSendingEmail ? 'Sending...' : 'Send Test Email'}</span>
                </button>
              </div>
            </div>

            <div className="pt-2 border-t border-gray-800/80 flex flex-wrap items-center justify-between gap-2">
              <span className="text-gray-400">
                Push status:{' '}
                <strong className={diag?.notifications?.pushEnabled ? 'text-emerald-300' : 'text-amber-300'}>
                  {diag?.notifications?.pushEnabled ? 'Enabled' : 'Disabled on Server'}
                </strong>
              </span>
              <button
                type="button"
                onClick={handleTestPush}
                disabled={isSendingPush}
                className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] font-semibold text-white flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isSendingPush ? 'Sending...' : 'Send Test Push to Me'}</span>
              </button>
            </div>
          </form>
        </SectionCard>
      </div>

      {/* Recent Webhooks */}
      <SectionCard
        icon={Activity}
        iconTone="coral"
        title="Recent Payment Confirmations (Webhooks)"
        subtitle="Automatic confirmations received from Stripe when customers pay or cancel."
      >
        {!diag?.recentWebhooks?.length ? (
          <p className="text-xs text-gray-500">
            No payment confirmation events have arrived yet. They will appear automatically once orders are placed.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="text-gray-500 uppercase border-b border-gray-800">
                <tr>
                  <th className="py-2 pr-4">Service</th>
                  <th className="py-2 pr-4">Confirmation ID</th>
                  <th className="py-2">Received At</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {diag.recentWebhooks.map((ev) => (
                  <tr key={ev._id || ev.eventId}>
                    <td className="py-2.5 pr-4 uppercase font-semibold text-cyan-300">{ev.provider}</td>
                    <td className="py-2.5 pr-4 font-mono text-gray-200">{ev.eventId}</td>
                    <td className="py-2.5 text-gray-400">
                      {ev.processedAt ? new Date(ev.processedAt).toLocaleString() : 'N/A'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      {/* Automated Ops Jobs & Queue Control */}
      <SectionCard
        icon={Clock}
        iconTone="blue"
        title="Automated Background Jobs & Queues"
        subtitle="Scheduled server jobs keeping inventory reservations, subscriptions, drops, and 30-day account retention clean."
        right={
          <button
            type="button"
            onClick={() => refetchOps()}
            disabled={isOpsFetching}
            className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs text-gray-200 inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isOpsFetching ? 'animate-spin' : ''}`} />
            <span>Refresh Ops</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {(ops?.jobs || []).map((job) => (
            <div
              key={job.key}
              className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-white">{job.label}</span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-gray-400">
                    {job.intervalLabel}
                  </span>
                </div>
                <p className="text-[11px] text-gray-400 mt-1 truncate">
                  {job.lastSummary || (job.lastRunAt ? `Last ran ${new Date(job.lastRunAt).toLocaleString()}` : 'Scheduled automatically on server')}
                </p>
              </div>
              <button
                type="button"
                disabled={isRunningJob && activeJobKey === job.key}
                onClick={() => handleRunJob(job.key)}
                className="px-3 py-1.5 rounded-lg bg-[#FF725E]/15 hover:bg-[#FF725E]/25 border border-[#FF725E]/30 text-[#FF8675] text-xs font-semibold inline-flex items-center gap-1 shrink-0"
              >
                <Play className="w-3 h-3" />
                <span>{isRunningJob && activeJobKey === job.key ? 'Running...' : 'Run Now'}</span>
              </button>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-gray-500 block">Stale Orders Due</span>
            <strong className="text-base text-white font-mono">{ops?.counts?.staleOrdersDue ?? 0}</strong>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-gray-500 block">Deleted Queue (30d)</span>
            <strong className="text-base text-white font-mono">{ops?.counts?.pendingPurgeTotal ?? 0}</strong>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-gray-500 block">Scheduled Drops</span>
            <strong className="text-base text-white font-mono">{ops?.counts?.scheduledDropsCount ?? 0}</strong>
          </div>
          <div className="p-3 rounded-xl bg-gray-950 border border-gray-800">
            <span className="text-gray-500 block">Store Webhooks</span>
            <strong className="text-base text-white font-mono">{ops?.counts?.recentWebhooksCount ?? 0}</strong>
          </div>
        </div>
      </SectionCard>

      {/* 30-Day Deleted Account Retention Queue */}
      <SectionCard
        icon={Webhook}
        iconTone="amber"
        title="30-Day Deleted Account Retention Queue"
        subtitle="Soft-deleted listener/artist accounts awaiting permanent PII scrub. Restore a returning account or purge PII immediately."
      >
        {!ops?.deletedAccountsQueue?.length ? (
          <p className="text-xs text-gray-500">
            No deleted accounts are currently in the 30-day retention queue.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="text-gray-500 uppercase border-b border-gray-800 text-[10px]">
                <tr>
                  <th className="py-2 pr-4">Account</th>
                  <th className="py-2 px-3">Deleted On</th>
                  <th className="py-2 px-3">Days Left</th>
                  <th className="py-2 pl-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/60">
                {ops.deletedAccountsQueue.map((u) => (
                  <tr key={u._id}>
                    <td className="py-2.5 pr-4">
                      <div className="font-semibold text-white">{u.originalEmail}</div>
                      <div className="text-[11px] text-gray-500">@{u.username} · {u.role}</div>
                    </td>
                    <td className="py-2.5 px-3 text-gray-400">
                      {u.deletedAt ? new Date(u.deletedAt).toLocaleDateString() : 'N/A'}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[11px] font-semibold">
                        {u.daysRemaining}d left
                      </span>
                    </td>
                    <td className="py-2.5 pl-3 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleRestoreDeletedUser(u)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Restore</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePurgeDeletedUser(u)}
                        className="px-2.5 py-1 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 text-[11px] font-semibold inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>Purge PII</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
