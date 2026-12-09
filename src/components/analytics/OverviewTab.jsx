import React, { useState } from 'react';
import {
  Eye,
  Clock,
  ThumbsUp,
  Users,
  Award,
  DollarSign,
  Download,
  UserPlus,
  Activity,
  AlertCircle,
  Play,
  Heart,
  Share2,
  CheckCircle2,
  Disc3,
} from 'lucide-react';
import Loader from '../Loader';
import KpiCard from './KpiCard';
import InteractiveChart from './InteractiveChart';
import DonutChart from './DonutChart';
import { formatCurrency, formatNumber, formatWatchDuration } from './analyticsFormatters';

const EVENT_META = {
  play_start: { label: 'Started stream', color: 'text-[#FF725E]', icon: Play },
  view_qualified: { label: 'Qualified view', color: 'text-blue-400', icon: Eye },
  watch_time: { label: 'Watch progress', color: 'text-purple-400', icon: Clock },
  play_complete: { label: 'Completed', color: 'text-emerald-400', icon: CheckCircle2 },
  like: { label: 'Liked', color: 'text-emerald-400', icon: ThumbsUp },
  dislike: { label: 'Disliked', color: 'text-rose-400', icon: ThumbsUp },
  favourite: { label: 'Saved to favourites', color: 'text-amber-400', icon: Heart },
  share: { label: 'Shared', color: 'text-cyan-400', icon: Share2 },
  download: { label: 'Downloaded', color: 'text-indigo-400', icon: Download },
};

function formatTimeAgo(dateStr) {
  if (!dateStr) return '';
  const diffSec = Math.max(0, Math.round((Date.now() - new Date(dateStr).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export default function OverviewTab({
  overviewData,
  timeWindow,
  isLoading,
  error,
  onRetry,
  onInspectMedia,
  onInspectAlbum,
  onExploreContent,
  onExploreAlbums,
}) {
  const [splitMetric, setSplitMetric] = useState('views'); // 'views' | 'count'

  if (isLoading) {
    return (
      <div className="p-16 text-center">
        <Loader />
        <p className="text-xs text-gray-500 mt-3 font-mono">Loading platform analytics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span>{error?.data?.message || 'Failed to load platform analytics overview.'}</span>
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

  const overview = overviewData || {};
  const kpis = overview.kpis || {};
  const deltas = kpis.deltas || {};
  const catalog = overview.catalog || {};
  const ingest = overview.ingest || {};
  const timeSeries = overview.timeSeries || [];
  const topContent = overview.topContent || [];
  const topGenres = overview.topGenres || [];
  const viewsByType = overview.viewsByType || [];
  const recentActivity = overview.recentActivity || [];
  const albumsStats = overview.albums || {};
  const topAlbums = albumsStats.topAlbums || [];

  const seriesOptions = [
    { key: 'streams', label: 'Stream Starts', color: '#FF725E', formatter: formatNumber },
    { key: 'views', label: 'Qualified Views', color: '#3B82F6', formatter: formatNumber },
    { key: 'watchSeconds', label: 'Watch Time', color: '#A855F7', formatter: (v) => formatWatchDuration(v) },
    { key: 'newUsers', label: 'New Users', color: '#10B981', formatter: formatNumber },
    { key: 'revenue', label: 'Store Revenue', color: '#F59E0B', formatter: formatCurrency },
  ];

  const typeSegments = [
    {
      label: 'Music & Songs',
      value:
        splitMetric === 'views'
          ? viewsByType.find((v) => v.type === 'music')?.views || 0
          : catalog.music || 0,
      color: '#FF725E',
    },
    {
      label: 'Movies & Films',
      value:
        splitMetric === 'views'
          ? viewsByType.find((v) => v.type === 'movie')?.views || 0
          : catalog.movies || 0,
      color: '#3B82F6',
    },
    {
      label: 'Podcasts',
      value:
        splitMetric === 'views'
          ? viewsByType.find((v) => v.type === 'podcast')?.views || 0
          : catalog.podcasts || 0,
      color: '#A855F7',
    },
  ];

  return (
    <div className="space-y-6 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        <KpiCard
          title="Qualified Views & Streams"
          value={formatNumber(kpis.totalViews)}
          subtext={`${formatNumber(kpis.windowStreams)} starts • ${formatNumber(kpis.windowViews)} views (${timeWindow})`}
          delta={deltas.streams ?? deltas.views}
          icon={Eye}
          accentClass="bg-blue-500/10 border-blue-500/20 text-blue-400"
        />
        <KpiCard
          title="Listen & Watch Time"
          value={formatWatchDuration(kpis.windowWatchSeconds, kpis.windowWatchHours)}
          subtext={`Avg session: ${formatWatchDuration(kpis.avgSessionSeconds)} • ${formatNumber(kpis.uniqueListeners)} listeners`}
          delta={deltas.watchHours}
          icon={Clock}
          accentClass="bg-purple-500/10 border-purple-500/20 text-purple-400"
        />
        <KpiCard
          title="Audience Sentiment"
          value={kpis.likeRatio === null || kpis.likeRatio === undefined ? 'No votes' : `${kpis.likeRatio}%`}
          subtext={`${formatNumber(kpis.totalLikes)} 👍 • ${formatNumber(kpis.totalDislikes)} 👎 • ${formatNumber(kpis.totalShares)} shares`}
          icon={ThumbsUp}
          accentClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
          valueClass={kpis.likeRatio === null ? 'text-gray-300' : 'text-emerald-400'}
        />
        <KpiCard
          title="Registered Users"
          value={formatNumber(kpis.totalUsers)}
          subtext={`+${formatNumber(kpis.newUsersWindow)} new signups in window`}
          delta={deltas.newUsers}
          icon={UserPlus}
          accentClass="bg-[#FF725E]/10 border-[#FF725E]/20 text-[#FF725E]"
        />
        <KpiCard
          title="Active Subscribers"
          value={formatNumber(kpis.activeSubscribers)}
          subtext={`Est. MRR: ${formatCurrency(kpis.estimatedMrr)}`}
          icon={Award}
          accentClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        />
        <KpiCard
          title="Merchandise Sales"
          value={formatCurrency(timeWindow === 'all' ? kpis.storeRevenue : kpis.storeRevenueWindow)}
          subtext={`${formatNumber(timeWindow === 'all' ? kpis.paidOrders : kpis.paidOrdersWindow)} paid orders in window`}
          delta={deltas.revenue}
          icon={DollarSign}
          accentClass="bg-amber-500/10 border-amber-500/20 text-amber-400"
        />
        <KpiCard
          title="Creators & Fan Reach"
          value={formatNumber(kpis.totalFollowers)}
          subtext={`Across ${formatNumber(kpis.activeArtists)} active artists`}
          icon={Users}
          accentClass="bg-cyan-500/10 border-cyan-500/20 text-cyan-400"
        />
        <KpiCard
          title="Saves & Offline Downloads"
          value={formatNumber(kpis.totalFavourites)}
          subtext={`${formatNumber(kpis.totalDownloads)} active offline downloads`}
          icon={Download}
          accentClass="bg-indigo-500/10 border-indigo-500/20 text-indigo-400"
        />
      </div>

      <InteractiveChart
        title={`Platform Trajectory (${timeWindow})`}
        subtitle="Switch between smooth curves and column bars, compare stream starts vs qualified views, and hover any day"
        data={timeSeries}
        seriesOptions={seriesOptions}
        defaultSeriesKey="streams"
        secondaryKey="views"
      />

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 min-w-0">
        <div className="min-w-0 space-y-4">
          <DonutChart
            title={splitMetric === 'views' ? 'Views by Content Type' : 'Catalog Asset Mix'}
            subtitle={`${catalog.lyricsCoveragePercent || 0}% lyrics coverage (${catalog.syncedLyricsCount || 0} synced) • ${ingest.pendingReview || 0} pending review`}
            headerAction={
              <div className="flex items-center gap-1 bg-gray-950 border border-gray-800 rounded-xl p-1">
                {[
                  { id: 'views', label: 'Views' },
                  { id: 'count', label: 'Assets' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setSplitMetric(m.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                      splitMetric === m.id
                        ? 'bg-[#FF725E] text-white font-semibold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            }
            segments={typeSegments}
            centerLabel={splitMetric === 'views' ? 'Views' : 'Assets'}
            valueFormatter={formatNumber}
          />
        </div>

        <div className="min-w-0 overflow-hidden bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-bold font-lexend text-white">Top Genres</h3>
            <span className="text-xs text-gray-400 font-mono">By views</span>
          </div>
          {topGenres.length === 0 ? (
            <p className="text-xs text-gray-500 py-10 text-center">No tagged genres across releases yet.</p>
          ) : (
            <div className="space-y-3">
              {(() => {
                const maxViews = Math.max(...topGenres.map((g) => g.views), 1);
                return topGenres.map((g) => (
                  <div key={g.genre}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-gray-200 capitalize truncate pr-2">{g.genre}</span>
                      <span className="font-mono text-gray-400 flex-shrink-0">
                        {formatNumber(g.views)} views ({g.count})
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#FF725E] to-amber-400 rounded-full"
                        style={{ width: `${g.views > 0 ? Math.max(6, Math.round((g.views / maxViews) * 100)) : 4}%` }}
                      />
                    </div>
                  </div>
                ));
              })()}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 min-w-0">
        <div className="min-w-0 overflow-hidden bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold font-lexend text-white flex items-center gap-2">
                <Award className="w-4 h-4 text-[#FF725E]" />
                <span>Top Performing Content</span>
              </h3>
              <button
                onClick={onExploreContent}
                className="text-xs text-[#FF725E] hover:underline font-medium"
              >
                Explore All →
              </button>
            </div>

            <div className="divide-y divide-gray-800/80">
              {topContent.length > 0 ? (
                topContent.map((item, idx) => (
                  <div
                    key={item._id}
                    onClick={() => onInspectMedia(item._id)}
                    className="py-2.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-gray-800/40 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-xs font-bold text-gray-500 font-mono w-4">#{idx + 1}</span>
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-10 h-7 rounded object-cover bg-gray-800 flex-shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-7 rounded bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                          <Play className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{item.title}</p>
                        <p className="text-[10px] text-gray-400 truncate capitalize">
                          {item.type} • {item.artistLabel}
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className="text-xs font-bold text-white font-mono">
                        {formatNumber(item.views)}
                      </span>
                      <span className="text-[10px] text-gray-500 block">views</span>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-500 py-8 text-center">No media items in catalog.</p>
              )}
            </div>
          </div>
        </div>

      {/* Live Telemetry Activity Stream */}
      <div className="min-w-0 overflow-hidden bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="w-4 h-4 text-[#FF725E] flex-shrink-0" />
            <h3 className="text-base font-bold font-lexend text-white truncate">Recent Activity</h3>
          </div>
          <span className="text-[11px] text-gray-400 font-mono flex-shrink-0">{recentActivity.length} latest</span>
        </div>

        {recentActivity.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">
            No live events logged yet. Stream, like, share, or save any track to see events appear here.
          </p>
        ) : (
          <div className="space-y-2 text-xs">
            {recentActivity.slice(0, 6).map((ev) => {
              const meta = EVENT_META[ev.eventType] || {
                label: ev.eventType,
                color: 'text-gray-300',
                icon: Activity,
              };
              const EvIcon = meta.icon;
              return (
                <button
                  key={ev._id}
                  type="button"
                  onClick={() => onInspectMedia(ev.mediaId)}
                  className="w-full p-2.5 bg-gray-950/80 hover:bg-gray-800/70 border border-gray-800 rounded-xl flex items-center justify-between gap-3 text-left transition-colors min-w-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`w-7 h-7 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center flex-shrink-0 ${meta.color}`}>
                      <EvIcon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-white font-semibold truncate">{ev.mediaTitle}</p>
                      <p className="text-[11px] text-gray-400 truncate">
                        {ev.username} • {meta.label}
                        {ev.eventType === 'watch_time' && ev.seconds > 0 ? ` (+${formatWatchDuration(ev.seconds)})` : ''}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono text-gray-500 flex-shrink-0">
                    {formatTimeAgo(ev.createdAt)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
      </div>

      {/* Albums & EPs Analytics Summary */}
      <div className="min-w-0 overflow-hidden bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Disc3 className="w-4 h-4 text-[#FF725E]" />
            <h3 className="text-base font-bold font-lexend text-white">
              Albums, EPs &amp; Singles Performance
            </h3>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-gray-400">
              <strong className="text-white font-mono">{formatNumber(albumsStats.published || 0)}</strong> /{' '}
              <span className="font-mono">{formatNumber(albumsStats.total || 0)}</span> live
            </span>
            <span className="text-gray-400">
              <strong className="text-amber-300 font-mono">{formatNumber(albumsStats.totalSaves || 0)}</strong> saves
            </span>
            <span className="text-gray-400">
              <strong className="text-emerald-400 font-mono">{formatNumber(albumsStats.totalViews || 0)}</strong> views
            </span>
            {onExploreAlbums && (
              <button
                type="button"
                onClick={onExploreAlbums}
                className="text-xs text-[#FF725E] hover:underline font-medium"
              >
                Explore Albums →
              </button>
            )}
          </div>
        </div>

        {topAlbums.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">No albums in catalog yet.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            {topAlbums.map((alb) => (
              <button
                key={alb._id}
                type="button"
                onClick={() => onInspectAlbum && onInspectAlbum(alb._id)}
                className="p-3 bg-gray-950 hover:bg-gray-800/70 border border-gray-800 rounded-xl text-left transition-colors flex flex-col gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {alb.coverUrl ? (
                    <img
                      src={alb.coverUrl}
                      alt={alb.title}
                      className="w-10 h-10 rounded-lg object-cover bg-gray-800 flex-shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-lg bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                      <Disc3 className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">{alb.title}</p>
                    <p className="text-[10px] text-gray-400 truncate uppercase">
                      {alb.albumType} · {alb.trackCount} tracks
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono pt-1 border-t border-gray-800/70">
                  <span className="text-emerald-400">{formatNumber(alb.totalViews)} views</span>
                  <span className="text-amber-300">{formatNumber(alb.savesCount)} saves</span>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
