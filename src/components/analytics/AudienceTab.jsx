import React from 'react';
import { Users, CheckCircle, Download, Bell, ListMusic, Award, AlertCircle } from 'lucide-react';
import Loader from '../Loader';
import KpiCard from './KpiCard';
import InteractiveChart from './InteractiveChart';
import { formatCurrency, formatNumber } from './analyticsFormatters';

export default function AudienceTab({ audienceData, isLoading, error, onRetry, timeWindow }) {
  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;
  if (error) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400" />
          <span>{error?.data?.message || 'Failed to load audience analytics.'}</span>
        </div>
        <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-rose-500/20 font-semibold">Retry</button>
      </div>
    );
  }

  const users = audienceData?.users || {};
  const funnel = audienceData?.funnel || [];
  const subs = audienceData?.subscriptions || {};
  const eng = audienceData?.engagement || {};
  const dailyAudience = audienceData?.dailyAudience || [];

  const funnelBase = Math.max(funnel[0]?.count || 0, 1);

  return (
    <div className="space-y-6 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        <KpiCard
          title="Total User Accounts"
          value={formatNumber(users.total)}
          subtext={`+${formatNumber(users.newInWindow)} joined (${timeWindow}) • ${formatNumber(users.freeUsers)} free`}
          icon={Users}
        />
        <KpiCard
          title="Verified Accounts"
          value={users.verificationRate === null || users.verificationRate === undefined ? '—' : `${users.verificationRate}%`}
          subtext={`${formatNumber(users.verified)} verified • ${formatNumber(users.banned)} banned`}
          icon={CheckCircle}
          accentClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        />
        <KpiCard
          title="Active Subscriptions"
          value={formatNumber(subs.activeCount)}
          subtext={`MRR: ${formatCurrency(subs.totalMrr)} • ${formatNumber(subs.expiringSoon7d)} expiring ≤7d`}
          icon={Award}
          accentClass="bg-[#FF725E]/10 border-[#FF725E]/20 text-[#FF725E]"
        />
        <KpiCard
          title="Offline & Push Reach"
          value={formatNumber(eng.activeDownloads)}
          subtext={`${eng.downloadStorageMb || 0} MB offline • ${formatNumber(eng.pushDevices)} push devices`}
          icon={Download}
          accentClass="bg-purple-500/10 border-purple-500/20 text-purple-400"
        />
      </div>

      <InteractiveChart
        title={`Audience Growth & Active Listeners (${timeWindow})`}
        subtitle="Daily active streaming listeners compared against new registered accounts"
        data={dailyAudience}
        seriesOptions={[
          { key: 'activeListeners', label: 'Daily Active Listeners', color: '#FF725E', formatter: formatNumber },
          { key: 'newUsers', label: 'New Signups', color: '#10B981', formatter: formatNumber },
        ]}
        defaultSeriesKey="activeListeners"
        secondaryKey="newUsers"
        emptyMessage="No listener or signup activity recorded in this window."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div>
            <h3 className="text-base font-bold font-lexend text-white">Audience Activation Funnel</h3>
            <p className="text-xs text-gray-400 mt-0.5">Conversion from signup to active streaming and paid customers</p>
          </div>
          <div className="space-y-3">
            {funnel.map((step) => {
              const pct = users.total > 0 ? Math.round((step.count / funnelBase) * 100) : 0;
              return (
                <div key={step.stage}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-gray-300 font-medium">{step.stage}</span>
                    <span className="font-mono text-white font-semibold">
                      {formatNumber(step.count)} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-gray-950 border border-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-[#FF725E] rounded-full"
                      style={{ width: `${step.count > 0 ? Math.max(4, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold font-lexend text-white">Subscription Plans & Providers</h3>
              <p className="text-xs text-gray-400 mt-0.5">{formatNumber(subs.churnedWindow)} churned / expired in window</p>
            </div>
            <span className="font-mono text-xs text-emerald-400 font-bold">{formatCurrency(subs.totalMrr)}/mo</span>
          </div>

          {subs.plans?.length > 0 ? (
            <div className="space-y-2.5">
              {subs.plans.map((p) => (
                <div key={String(p.planId)} className="p-3 bg-gray-950 rounded-xl border border-gray-800 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-white">{p.name}</p>
                    <p className="text-[11px] text-gray-400">
                      {formatCurrency(p.price)} / {p.durationMonths || 1} mo • {p.autoRenewCount} auto-renew
                    </p>
                  </div>
                  <div className="text-right font-mono">
                    <p className="font-bold text-white">{formatNumber(p.activeCount)} active</p>
                    <p className="text-[11px] text-emerald-400">{formatCurrency(p.mrr)} MRR</p>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-500 py-6 text-center bg-gray-950 rounded-xl border border-gray-800">
              No active paid subscriptions recorded yet.
            </p>
          )}

          {subs.providers?.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {subs.providers.map((prov) => (
                <span key={prov.provider} className="px-2.5 py-1 rounded-lg bg-gray-950 border border-gray-800 text-[11px] text-gray-300 font-mono capitalize">
                  {prov.provider}: <strong className="text-white">{prov.count}</strong>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center gap-2">
            <ListMusic className="w-4 h-4 text-[#FF725E]" />
            <h3 className="text-base font-bold font-lexend text-white">Library & Playlist Adoption</h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Total Playlists</span>
              <span className="text-lg font-bold font-mono text-white">{formatNumber(eng.totalPlaylists)}</span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Public Playlists</span>
              <span className="text-lg font-bold font-mono text-emerald-400">{formatNumber(eng.publicPlaylists)}</span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Album Saves</span>
              <span className="text-lg font-bold font-mono text-amber-400">{formatNumber(eng.albumSaves)}</span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Avg Tracks</span>
              <span className="text-lg font-bold font-mono text-[#FF725E]">{eng.avgTracksPerPlaylist || 0}</span>
            </div>
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl space-y-3">
          <div className="flex items-center gap-2">
            <Bell className="w-4 h-4 text-blue-400" />
            <h3 className="text-base font-bold font-lexend text-white">Offline & Push Telemetry</h3>
          </div>
          <div className="grid grid-cols-3 gap-3 text-center text-xs">
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Push Devices</span>
              <span className="text-lg font-bold font-mono text-white">{formatNumber(eng.pushDevices)}</span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Delivered Pushes</span>
              <span className="text-lg font-bold font-mono text-emerald-400">{formatNumber(eng.pushSent)}</span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Failed Pushes</span>
              <span className="text-lg font-bold font-mono text-rose-400">{formatNumber(eng.pushFailed)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
