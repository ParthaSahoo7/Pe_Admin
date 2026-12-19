import React, { useState } from 'react';
import {
  AlertTriangle,
  Clock,
  RefreshCw,
  Send,
  ShieldAlert,
  CheckCircle2,
  Loader2,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetSubscriptionChurnRadarQuery,
  useSendSubscriptionWinBackMutation,
} from '../../store/features/adminApi';
import Loader from '../Loader';

export default function ChurnRadarPanel() {
  const [lookbackDays, setLookbackDays] = useState(30);
  const [activeBucket, setActiveBucket] = useState('all');
  const [promoHint, setPromoHint] = useState('');
  const [sendingId, setSendingId] = useState('');

  const { data, isLoading, isFetching, refetch } = useGetSubscriptionChurnRadarQuery({
    days: lookbackDays,
  });
  const [sendWinBack, { isLoading: isSending }] = useSendSubscriptionWinBackMutation();

  const handleSend = async (sub) => {
    setSendingId(sub._id);
    try {
      const res = await sendWinBack({ id: sub._id, promoHint }).unwrap();
      toast.success(`Sent reminder to ${res.email || sub.username}.`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to send reminder.');
    } finally {
      setSendingId('');
    }
  };

  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;

  const s = data?.summary || {};
  const allRows = [
    ...(data?.grace || []),
    ...(data?.cancellingSoon || []),
    ...(data?.recentlyExpired || []),
  ];
  const visibleRows =
    activeBucket === 'all' ? allRows : allRows.filter((r) => r.bucket === activeBucket);

  const BUCKET_BADGE = {
    grace: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    cancelling: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    expired: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  };

  const BUCKET_LABEL = {
    grace: 'Billing Grace',
    cancelling: 'Auto-Renew Off',
    expired: 'Recently Expired',
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <span className="text-xs text-gray-400">Billing Grace Period</span>
          <div className="text-2xl font-bold text-amber-300 font-lexend mt-1">{s.graceCount || 0}</div>
          <p className="text-[11px] text-gray-500 mt-1">Store payment retry pending</p>
        </div>
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <span className="text-xs text-gray-400">Cancelling Soon</span>
          <div className="text-2xl font-bold text-sky-300 font-lexend mt-1">{s.cancellingCount || 0}</div>
          <p className="text-[11px] text-gray-500 mt-1">Active with auto-renew disabled</p>
        </div>
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <span className="text-xs text-gray-400">Expired ({lookbackDays}d)</span>
          <div className="text-2xl font-bold text-rose-300 font-lexend mt-1">{s.recentlyExpiredCount || 0}</div>
          <p className="text-[11px] text-gray-500 mt-1">Eligible for win-back campaign</p>
        </div>
        <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4">
          <span className="text-xs text-gray-400">At-Risk Value</span>
          <div className="text-2xl font-bold text-white font-lexend mt-1">
            ${Number(s.atRiskRevenueDollars || 0).toFixed(2)}
          </div>
          <p className="text-[11px] text-gray-500 mt-1">Across {s.totalAtRisk || 0} member(s)</p>
        </div>
      </div>

      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { key: 'all', label: `All (${allRows.length})` },
            { key: 'grace', label: `Billing Grace (${s.graceCount || 0})` },
            { key: 'cancelling', label: `Cancelling Soon (${s.cancellingCount || 0})` },
            { key: 'expired', label: `Expired (${s.recentlyExpiredCount || 0})` },
          ].map((b) => (
            <button
              key={b.key}
              type="button"
              onClick={() => setActiveBucket(b.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                activeBucket === b.key
                  ? 'bg-[#FF725E] text-white'
                  : 'bg-gray-950 border border-gray-800 text-gray-300 hover:text-white'
              }`}
            >
              {b.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={promoHint}
            onChange={(e) => setPromoHint(e.target.value)}
            placeholder="Optional note (e.g. New exclusive releases weekly!)"
            className="bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] w-64"
          />
          <select
            value={lookbackDays}
            onChange={(e) => setLookbackDays(Number(e.target.value))}
            className="bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white"
          >
            <option value={7}>Last 7d</option>
            <option value={30}>Last 30d</option>
            <option value={90}>Last 90d</option>
          </select>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-gray-950 border border-gray-800 text-gray-300 hover:text-white"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {visibleRows.length === 0 ? (
        <div className="p-14 text-center bg-gray-900/40 border border-gray-800 rounded-2xl">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-white">No members at churn risk</p>
          <p className="text-xs text-gray-400 mt-1">
            Subscribers entering billing grace, disabling auto-renew, or expiring recently appear here.
          </p>
        </div>
      ) : (
        <div className="bg-gray-900/60 border border-gray-800 rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-300">
              <thead className="border-b border-gray-800 text-[10px] uppercase text-gray-400 bg-gray-950/60">
                <tr>
                  <th className="py-3 px-4">Subscriber</th>
                  <th className="py-3 px-3">Plan &amp; Store</th>
                  <th className="py-3 px-3">Risk Status</th>
                  <th className="py-3 px-3">Period End</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {visibleRows.map((sub) => (
                  <tr key={sub._id} className="hover:bg-gray-800/30">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-white">{sub.username}</div>
                      <div className="text-[11px] text-gray-500 font-mono">{sub.email || '—'}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-white">
                        {sub.planName} ({sub.billingCycle})
                      </div>
                      <div className="text-[11px] text-gray-400 capitalize">
                        {sub.provider} · ${sub.price.toFixed(2)}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          BUCKET_BADGE[sub.bucket]
                        }`}
                      >
                        {sub.bucket === 'grace' ? (
                          <AlertTriangle className="w-3 h-3" />
                        ) : sub.bucket === 'cancelling' ? (
                          <Clock className="w-3 h-3" />
                        ) : (
                          <ShieldAlert className="w-3 h-3" />
                        )}
                        {BUCKET_LABEL[sub.bucket]}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-gray-400">
                      {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={isSending && sendingId === sub._id}
                        onClick={() => handleSend(sub)}
                        className="px-3 py-1.5 rounded-lg bg-[#FF725E]/15 hover:bg-[#FF725E]/25 border border-[#FF725E]/30 text-[#FF8675] font-semibold inline-flex items-center gap-1.5"
                      >
                        {isSending && sendingId === sub._id ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <Send className="w-3 h-3" />
                        )}
                        <span>{sub.bucket === 'grace' ? 'Send Billing Alert' : 'Send Win-Back'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
