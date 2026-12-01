import React from 'react';
import {
  Radio,
  Users,
  Headphones,
  Clock,
  Crown,
  AlertCircle,
  Activity,
} from 'lucide-react';
import Loader from '../Loader';
import KpiCard from './KpiCard';
import InteractiveChart from './InteractiveChart';
import { formatNumber, formatWatchDuration } from './analyticsFormatters';

export default function RadioAnalyticsTab({
  radioData,
  timeWindow,
  isLoading,
  error,
  onRetry,
}) {
  if (isLoading && !radioData) {
    return (
      <div className="p-16 text-center">
        <Loader />
        <p className="text-xs text-gray-500 mt-3 font-mono">Loading live station telemetry...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span>{error?.data?.message || 'Failed to load radio station analytics.'}</span>
        </div>
        <button
          onClick={onRetry}
          className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 font-semibold"
        >
          Retry
        </button>
      </div>
    );
  }

  const summary = radioData?.summary || {};
  const stations = radioData?.stations || [];
  const dailyTrend = radioData?.dailyTrend || [];
  const topLive = summary.topLiveStation;
  const mostPopular = summary.mostPopularStation;

  return (
    <div className="space-y-6 min-w-0">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          title="Live Listeners Right Now"
          value={formatNumber(summary.liveListenersNow || 0)}
          subtitle={`${summary.activeStations || 0} / ${summary.totalStations || 0} stations on air`}
          icon={Activity}
          accent="emerald"
        />
        <KpiCard
          title="Top Station Live Now"
          value={topLive ? topLive.name : 'No active listeners'}
          subtitle={
            topLive
              ? `${formatNumber(topLive.liveListenersNow)} listening (${topLive.shareOfLivePercent}% live share)`
              : 'Auto-updates every 15s'
          }
          icon={Radio}
          accent="coral"
        />
        <KpiCard
          title="Most Popular Station"
          value={mostPopular ? mostPopular.name : '—'}
          subtitle={
            mostPopular
              ? `${formatNumber(mostPopular.tunesWindow || mostPopular.totalTunesAllTime)} tunes (${mostPopular.shareOfTunesPercent}%)`
              : `No tunes in ${timeWindow}`
          }
          icon={Crown}
          accent="amber"
        />
        <KpiCard
          title={`Tunes (${timeWindow.toUpperCase()})`}
          value={formatNumber(summary.totalTunesWindow || 0)}
          subtitle={`${formatNumber(summary.totalTunesAllTime || 0)} all-time · ${formatNumber(summary.uniqueListenersWindow || 0)} unique`}
          icon={Headphones}
          accent="blue"
        />
        <KpiCard
          title="Radio Listening Time"
          value={formatWatchDuration(summary.listeningSecondsWindow, summary.listeningHoursWindow)}
          subtitle={`${summary.listeningHoursWindow || 0} hrs cumulative`}
          icon={Clock}
          accent="purple"
        />
      </div>

      {/* Winner Spotlight Banner */}
      {mostPopular && (
        <div className="bg-gradient-to-r from-[#FF725E]/15 via-gray-900 to-purple-500/10 border border-[#FF725E]/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {mostPopular.coverImage ? (
              <img
                src={mostPopular.coverImage}
                alt={mostPopular.name}
                className="w-14 h-14 rounded-xl object-cover border border-white/15 flex-shrink-0"
              />
            ) : (
              <div className="w-14 h-14 rounded-xl bg-[#FF725E]/20 border border-[#FF725E]/40 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                <Crown className="w-6 h-6" />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full bg-[#FF725E]/20 text-[#FF8675] border border-[#FF725E]/40 text-[10px] font-bold uppercase tracking-wider">
                  #1 Most Listened Station
                </span>
                <span className="text-[11px] text-gray-400 font-mono">
                  {mostPopular.frequency} · {mostPopular.genre}
                </span>
              </div>
              <h3 className="text-lg font-bold font-lexend text-white truncate mt-1">
                {mostPopular.name}
              </h3>
              <p className="text-xs text-gray-300 mt-0.5">
                <strong>{formatNumber(mostPopular.tunesWindow)}</strong> tunes in window (
                <strong>{mostPopular.shareOfTunesPercent}%</strong> audience share) ·{' '}
                <strong>{formatWatchDuration(mostPopular.listeningSeconds, mostPopular.listeningHours)}</strong> listened ·{' '}
                <strong className="text-emerald-300">{formatNumber(mostPopular.liveListenersNow)}</strong> live right now
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-300 bg-gray-950/70 px-3 py-2 rounded-xl border border-gray-800 flex-shrink-0">
            <Users className="w-4 h-4 text-emerald-400" />
            <span>
              <strong className="text-white">{formatNumber(mostPopular.uniqueListeners)}</strong> unique signed-in listeners
            </span>
          </div>
        </div>
      )}

      {/* Time Series Chart */}
      <InteractiveChart
        title="Radio Tuning & Listening Trend"
        subtitle="Daily station tunes and live broadcast minutes listened"
        data={dailyTrend}
        seriesOptions={[
          { key: 'tunes', label: 'Station Tunes', color: '#FF725E', formatter: formatNumber },
          {
            key: 'listeningMinutes',
            label: 'Listening Minutes',
            color: '#10B981',
            formatter: (v) => `${formatNumber(v)} min`,
          },
        ]}
        defaultSeriesKey="tunes"
        defaultMode="bars"
        heightClass="h-60"
        emptyMessage="No radio tuning events recorded in this time window yet."
      />

      {/* Station Leaderboard Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold font-lexend text-white">
              Station Audience Leaderboard
            </h3>
            <p className="text-xs text-gray-400">
              Ranked by current live listeners and period tune activity across Music Collision Radio
            </p>
          </div>
          <span className="text-[11px] text-emerald-400 flex items-center gap-1.5 font-mono">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            Live presence polls every 15s (90s TTL window)
          </span>
        </div>

        {stations.length === 0 ? (
          <div className="p-10 text-center text-gray-400 text-xs">
            No radio stations configured yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[820px]">
              <thead className="bg-gray-950 text-gray-400 border-b border-gray-800">
                <tr>
                  <th className="px-4 py-3 font-medium">Rank & Station</th>
                  <th className="px-4 py-3 font-medium">Mode & Status</th>
                  <th className="px-4 py-3 font-medium">Live Listeners Now</th>
                  <th className="px-4 py-3 font-medium">Tunes ({timeWindow.toUpperCase()} / All)</th>
                  <th className="px-4 py-3 font-medium">Unique Listeners</th>
                  <th className="px-4 py-3 font-medium">Listening Time</th>
                  <th className="px-4 py-3 font-medium">Audience Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {stations.map((st, idx) => (
                  <tr key={st._id} className="hover:bg-gray-800/40 transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 text-center font-mono font-bold text-gray-500">
                          #{idx + 1}
                        </span>
                        {st.coverImage ? (
                          <img
                            src={st.coverImage}
                            alt={st.name}
                            className="w-10 h-10 rounded-xl object-cover border border-gray-700 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                            <Radio className="w-4 h-4" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-semibold text-white truncate">{st.name}</span>
                            {st.isPremium && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold">
                                VIP
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-400">
                            {st.frequency} · {st.genre}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex flex-col gap-1 items-start">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                            st.isLiveStream
                              ? 'bg-red-500/15 text-red-300 border-red-500/30'
                              : 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                          }`}
                        >
                          {st.isLiveStream ? 'External Stream' : 'Live Sync Catalog'}
                        </span>
                        <span
                          className={`text-[10px] ${
                            st.isActive ? 'text-emerald-400' : 'text-gray-500'
                          }`}
                        >
                          {st.isActive ? 'On Air' : 'Inactive'}
                        </span>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            st.liveListenersNow > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-gray-600'
                          }`}
                        />
                        <span
                          className={`font-mono text-sm font-bold ${
                            st.liveListenersNow > 0 ? 'text-emerald-300' : 'text-gray-400'
                          }`}
                        >
                          {formatNumber(st.liveListenersNow)}
                        </span>
                        {st.shareOfLivePercent > 0 && (
                          <span className="text-[10px] text-gray-400">
                            ({st.shareOfLivePercent}%)
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-4 py-3.5 font-mono">
                      <span className="text-white font-semibold">
                        {formatNumber(st.tunesWindow)}
                      </span>
                      <span className="text-gray-500"> / {formatNumber(st.totalTunesAllTime)}</span>
                    </td>

                    <td className="px-4 py-3.5 font-mono text-blue-300">
                      {formatNumber(st.uniqueListeners)}
                    </td>

                    <td className="px-4 py-3.5 font-mono text-purple-300">
                      {formatWatchDuration(st.listeningSeconds, st.listeningHours)}
                    </td>

                    <td className="px-4 py-3.5 w-44">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#FF725E] rounded-full"
                            style={{ width: `${Math.min(100, st.shareOfTunesPercent || 0)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-gray-200 w-11 text-right">
                          {st.shareOfTunesPercent}%
                        </span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
