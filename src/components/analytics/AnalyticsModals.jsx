import React from 'react';
import { Film, Music, Disc3, Play, X, AlertCircle, ShoppingBag } from 'lucide-react';
import Loader from '../Loader';
import {
  useGetAnalyticsAlbumDetailQuery,
  useGetAnalyticsArtistDetailQuery,
} from '../../store/features/adminApi';
import InteractiveChart from './InteractiveChart';
import {
  formatClockDuration,
  formatCurrency,
  formatNumber,
  formatWatchDuration,
} from './analyticsFormatters';

export function MediaDeepDiveModal({
  mediaId,
  data,
  isLoading,
  error,
  onClose,
  onPreview,
}) {
  if (!mediaId) return null;

  const media = data?.media;
  const retentionCurve = data?.retentionCurve || [];
  const dailyTrend = data?.dailyTrend || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E]">
              <Film className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold font-lexend text-white">Media Performance Deep-Dive</h3>
              <p className="text-xs text-gray-400">Audience retention, interactions & 14-day stream curve</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
          {isLoading ? (
            <div className="py-12 text-center"><Loader /></div>
          ) : error || !media ? (
            <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-xl flex items-center gap-3 text-rose-300 text-xs">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error?.data?.message || 'Unable to load analytics details for this media item.'}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4 p-4 bg-gray-950 rounded-xl border border-gray-800">
                {media.thumbnailUrl ? (
                  <img
                    src={media.thumbnailUrl}
                    alt={media.title}
                    className="w-20 h-14 rounded-lg object-cover bg-gray-800 flex-shrink-0"
                  />
                ) : (
                  <div className="w-20 h-14 rounded-lg bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                    <Music className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h4 className="text-base font-bold font-lexend text-white truncate">{media.title}</h4>
                  <p className="text-xs text-gray-400 capitalize mt-0.5 truncate">
                    {media.type} • {media.artistLabel} • {formatClockDuration(media.duration)} • {media.visibility}
                  </p>
                  {media.hasLyrics && (
                    <span className="inline-block mt-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                      {media.hasSyncedLyrics ? 'Synced LRC Lyrics' : 'Plain Lyrics'}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => onPreview(media._id)}
                  className="px-3 py-1.5 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-semibold flex items-center gap-1.5 shadow-md flex-shrink-0"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Preview</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Qualified Views</span>
                  <span className="text-base font-bold font-mono text-white">{formatNumber(media.views)}</span>
                  <span className="text-[10px] text-gray-500 block">{formatNumber(media.streams)} starts</span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Watch Time</span>
                  <span className="text-base font-bold font-mono text-purple-400">
                    {formatWatchDuration(media.watchSeconds, media.watchHours)}
                  </span>
                  <span className="text-[10px] text-gray-500 block">{formatNumber(media.uniqueListeners)} listeners</span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Like Ratio</span>
                  <span className="text-base font-bold font-mono text-emerald-400">
                    {media.likeRatio === null ? '—' : `${media.likeRatio}%`}
                  </span>
                  <span className="text-[10px] text-gray-500 block">
                    {media.likeCount} 👍 / {media.dislikeCount} 👎
                  </span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Saves & Offline</span>
                  <span className="text-base font-bold font-mono text-amber-400">{formatNumber(media.favouriteCount)}</span>
                  <span className="text-[10px] text-gray-500 block">
                    {formatNumber(media.downloadCount)} dl • {formatNumber(media.sharesCount)} shares
                  </span>
                </div>
              </div>

              <div className="p-4 bg-gray-950 rounded-xl border border-gray-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold font-lexend text-white uppercase tracking-wider">
                    Audience Retention Distribution
                  </h4>
                  <span className="text-[11px] text-gray-400 font-mono">
                    {formatNumber(data.completionCount)} completions • {formatNumber(data.sessionCount)} tracked sessions
                  </span>
                </div>

                {retentionCurve.length > 0 ? (
                  <div className="space-y-2">
                    {retentionCurve.map((quarter) => (
                      <div key={quarter.label}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-gray-400">{quarter.label}</span>
                          <span className="font-mono font-semibold text-white">
                            {quarter.percent}% ({quarter.count} sessions)
                          </span>
                        </div>
                        <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-blue-500 to-[#FF725E] rounded-full"
                            style={{ width: `${quarter.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500 py-2">
                    No playback progress checkpoints recorded for this asset yet.
                  </p>
                )}
              </div>

              {dailyTrend.length > 0 && (
                <InteractiveChart
                  title="14-Day Track Stream Pulse"
                  subtitle="Daily play starts and qualified views"
                  data={dailyTrend}
                  seriesOptions={[
                    { key: 'streams', label: 'Starts', color: '#FF725E', formatter: formatNumber },
                    { key: 'views', label: 'Qualified Views', color: '#3B82F6', formatter: formatNumber },
                  ]}
                  defaultSeriesKey="streams"
                  defaultMode="bars"
                  compact
                  heightClass="h-44"
                  emptyMessage="No daily track telemetry recorded over the last 14 days."
                />
              )}
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function ArtistDeepDiveModal({ artist, timeWindow = '28d', onClose, onSelectMedia, onSelectAlbum }) {
  const { data: detail, isLoading, isFetching } = useGetAnalyticsArtistDetailQuery(
    artist?._id ? { id: artist._id, window: timeWindow } : undefined,
    { skip: !artist?._id }
  );

  if (!artist) return null;

  const summary = detail?.artist || artist;
  const catalog = detail?.catalog || artist.topMedia || [];
  const albums = detail?.albums || [];
  const dailyTrend = detail?.dailyTrend || [];
  const breakdown = detail?.breakdownByType || summary.breakdownByType || {};
  const retentionCurve = detail?.retentionCurve || [];
  const merchandise = detail?.merchandise || [];
  const socialEntries = Object.entries(summary.socialLinks || {}).filter(([, val]) => Boolean(val));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-5xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950">
          <div className="flex items-center gap-3.5 min-w-0">
            {summary.profilePicture ? (
              <img
                src={summary.profilePicture}
                alt={summary.name}
                className="w-12 h-12 rounded-2xl object-cover border border-gray-700 flex-shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 font-bold text-lg flex-shrink-0">
                {(summary.name || 'A').charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold font-lexend text-white truncate">
                  {summary.name}
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    summary.isActive !== false
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-gray-800 text-gray-400 border-gray-700'
                  }`}
                >
                  {summary.isActive !== false ? 'Active Creator' : 'Inactive'}
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-gray-800 text-gray-300 border border-gray-700 uppercase">
                  Window: {detail?.window || timeWindow}
                </span>
              </div>
              <p className="text-xs text-gray-400 truncate mt-0.5">
                {summary.ownerAccount
                  ? `Linked Account: ${summary.ownerAccount.name} (@${summary.ownerAccount.username} · ${summary.ownerAccount.email})`
                  : 'Artist Performance & Attribution Report'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
          {/* Primary & Engagement KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3 text-center">
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Followers</span>
              <span className="text-base font-bold font-mono text-white">
                {formatNumber(summary.followersCount)}
              </span>
              <span className="text-[10px] text-emerald-400 block">
                +{formatNumber(summary.newFollowersWindow ?? summary.recentFollowers ?? 0)} in window
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Unique Listeners</span>
              <span className="text-base font-bold font-mono text-blue-300">
                {formatNumber(summary.uniqueListeners)}
              </span>
              <span className="text-[10px] text-gray-500 block">
                {formatNumber(summary.catalogCount || catalog.length)} releases
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Views & Streams</span>
              <span className="text-base font-bold font-mono text-emerald-400">
                {formatNumber(summary.totalViews)}
              </span>
              <span className="text-[10px] text-gray-400 block">
                {formatNumber(summary.windowViews)} views · {formatNumber(summary.windowStreams)} starts
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Watch Time & Avg</span>
              <span className="text-base font-bold font-mono text-purple-400">
                {formatWatchDuration(summary.watchSeconds, summary.watchHours)}
              </span>
              <span className="text-[10px] text-gray-400 block">
                Avg {formatClockDuration(summary.avgWatchSecondsPerStream || 0)}/start
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Completions</span>
              <span className="text-base font-bold font-mono text-[#FF725E]">
                {summary.completionRate === null || summary.completionRate === undefined
                  ? '—'
                  : `${summary.completionRate}%`}
              </span>
              <span className="text-[10px] text-gray-400 block">
                {formatNumber(summary.completionsCount)} completed
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Reactions Ratio</span>
              <span className="text-base font-bold font-mono text-emerald-300">
                {summary.likeRatio === null || summary.likeRatio === undefined
                  ? '—'
                  : `${summary.likeRatio}%`}
              </span>
              <span className="text-[10px] text-gray-400 block">
                {formatNumber(summary.totalLikes)} 👍 / {formatNumber(summary.totalDislikes)} 👎
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Saves & Watchlist</span>
              <span className="text-base font-bold font-mono text-amber-300">
                {formatNumber(summary.totalSaves)}
              </span>
              <span className="text-[10px] text-gray-400 block">
                +{formatNumber(summary.totalWatchLater)} watchlist
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Downloads & Shares</span>
              <span className="text-base font-bold font-mono text-cyan-300">
                {formatNumber(summary.totalDownloads)} dl
              </span>
              <span className="text-[10px] text-gray-400 block">
                {formatNumber(summary.totalShares)} shares
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800 col-span-2 sm:col-span-4 lg:col-span-2">
              <span className="text-[11px] text-gray-500 block">Merchandise Sales ({detail?.window || timeWindow})</span>
              <span className="text-base font-bold font-mono text-amber-400">
                {formatCurrency(summary.merchRevenue)}
              </span>
              <span className="text-[10px] text-gray-400 block">
                {formatNumber(summary.merchUnitsSold)} units · {formatNumber(summary.merchOrdersCount)} orders · {summary.merchProductCount || merchandise.length} products
              </span>
            </div>
          </div>

          {/* Metadata & Biography */}
          {(summary.bio || summary.genres?.length > 0 || socialEntries.length > 0 || summary.tourDatesCount > 0 || summary.communityPostsCount > 0) && (
            <div className="p-4 bg-gray-950 rounded-xl border border-gray-800 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(summary.genres || []).map((g) => (
                    <span key={g} className="px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-[11px] text-gray-200">
                      {g}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-3 text-[11px] text-gray-400 font-mono">
                  {summary.createdAt && <span>Joined {new Date(summary.createdAt).toLocaleDateString()}</span>}
                  <span>{summary.tourDatesCount || 0} tour dates</span>
                  <span>{summary.communityPostsCount || 0} posts</span>
                </div>
              </div>
              {summary.bio && <p className="text-xs text-gray-300 leading-relaxed">{summary.bio}</p>}
              {socialEntries.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {socialEntries.map(([platform, url]) => (
                    <span
                      key={platform}
                      className="px-2 py-0.5 rounded bg-gray-900 border border-gray-800 text-[10px] text-gray-400 font-mono truncate max-w-xs"
                    >
                      {platform}: {url}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Content Type Breakdown + Retention Curve */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-950 rounded-xl border border-gray-800 space-y-3">
              <h4 className="text-xs font-bold font-lexend text-white uppercase tracking-wider">
                Catalog Breakdown by Format
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                {[
                  { key: 'music', label: 'Music', color: 'text-[#FF725E]' },
                  { key: 'albums', label: 'Albums & EPs', color: 'text-amber-300' },
                  { key: 'movie', label: 'Video / Movies', color: 'text-blue-300' },
                  { key: 'podcast', label: 'Podcasts', color: 'text-emerald-300' },
                ].map(({ key, label, color }) => {
                  const row = breakdown[key] || { count: 0, views: 0, streams: 0, likes: 0, shares: 0, watchSeconds: 0, watchHours: 0, saves: 0 };
                  return (
                    <div key={key} className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
                      <span className={`text-[11px] font-semibold block ${color}`}>{label}</span>
                      <span className="text-base font-bold font-mono text-white block mt-1">
                        {row.count}
                      </span>
                      <span className="text-[10px] text-gray-400 block mt-0.5">
                        {key === 'albums'
                          ? `${formatNumber(row.saves || 0)} saves`
                          : `${formatNumber(row.views)} views`}
                      </span>
                      <span className="text-[10px] text-gray-500 block">
                        {formatWatchDuration(row.watchSeconds, row.watchHours)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-4 bg-gray-950 rounded-xl border border-gray-800 space-y-2.5">
              <h4 className="text-xs font-bold font-lexend text-white uppercase tracking-wider">
                Cross-Catalog Audience Retention
              </h4>
              {retentionCurve.length > 0 ? (
                <div className="space-y-2">
                  {retentionCurve.map((quarter) => (
                    <div key={quarter.label}>
                      <div className="flex justify-between text-[11px] mb-1">
                        <span className="text-gray-400">{quarter.label}</span>
                        <span className="font-mono font-semibold text-white">
                          {quarter.percent}% ({quarter.count} sessions)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-blue-500 to-[#FF725E] rounded-full"
                          style={{ width: `${quarter.percent}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-gray-500 py-4">
                  No playback progress checkpoints recorded across this artist&apos;s catalog yet.
                </p>
              )}
            </div>
          </div>

          {/* Multi-Series Trajectory Chart */}
          {dailyTrend.length > 0 && (
            <InteractiveChart
              title="Creator Trajectory"
              subtitle="Daily streams, views, watch time, downloads, likes, shares & follower growth"
              data={dailyTrend}
              seriesOptions={[
                { key: 'streams', label: 'Starts', color: '#FF725E', formatter: formatNumber },
                { key: 'views', label: 'Views', color: '#3B82F6', formatter: formatNumber },
                { key: 'watchSeconds', label: 'Watch Time', color: '#A855F7', formatter: (v) => formatWatchDuration(v) },
                { key: 'downloads', label: 'Downloads', color: '#06B6D4', formatter: formatNumber },
                { key: 'likes', label: 'Likes', color: '#10B981', formatter: formatNumber },
                { key: 'newFollowers', label: 'New Followers', color: '#F59E0B', formatter: formatNumber },
              ]}
              defaultSeriesKey="streams"
              defaultMode="bars"
              compact
              heightClass="h-48"
              emptyMessage="No creator playback activity recorded over the selected period."
            />
          )}

          {/* Merchandise Table */}
          {merchandise.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend flex items-center gap-1.5">
                <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />
                <span>Linked Merchandise Performance ({merchandise.length})</span>
              </h4>
              <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[640px]">
                  <thead className="bg-gray-900 text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="px-3 py-2 font-medium">Product</th>
                      <th className="px-3 py-2 font-medium">Category</th>
                      <th className="px-3 py-2 font-medium">Price</th>
                      <th className="px-3 py-2 font-medium">Stock</th>
                      <th className="px-3 py-2 font-medium">Units Sold</th>
                      <th className="px-3 py-2 font-medium">Orders</th>
                      <th className="px-3 py-2 font-medium text-right">Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {merchandise.map((prod) => (
                      <tr key={prod._id}>
                        <td className="px-3 py-2 font-medium text-white">{prod.name}</td>
                        <td className="px-3 py-2 text-gray-400">{prod.category}</td>
                        <td className="px-3 py-2 font-mono text-gray-300">{formatCurrency(prod.price)}</td>
                        <td className="px-3 py-2 font-mono text-gray-300">{prod.stock}</td>
                        <td className="px-3 py-2 font-mono text-emerald-300">{formatNumber(prod.unitsSold)}</td>
                        <td className="px-3 py-2 font-mono text-gray-300">{formatNumber(prod.ordersCount)}</td>
                        <td className="px-3 py-2 font-mono text-amber-300 text-right font-semibold">
                          {formatCurrency(prod.revenue)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Artist Albums Performance Table */}
          {albums.length > 0 && (
            <div>
              <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend flex items-center gap-1.5">
                <Disc3 className="w-3.5 h-3.5 text-[#FF725E]" />
                <span>Albums, EPs &amp; Singles ({albums.length}) — Click for Track-by-Track Report</span>
              </h4>
              <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[680px]">
                  <thead className="bg-gray-900 text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="px-3 py-2 font-medium">Release</th>
                      <th className="px-3 py-2 font-medium">Type &amp; Tracks</th>
                      <th className="px-3 py-2 font-medium">Saves</th>
                      <th className="px-3 py-2 font-medium">Views / Starts</th>
                      <th className="px-3 py-2 font-medium">Watch Time</th>
                      <th className="px-3 py-2 font-medium">Compl %</th>
                      <th className="px-3 py-2 font-medium text-right">Downloads</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {albums.map((alb) => (
                      <tr
                        key={alb._id}
                        onClick={() => {
                          if (onSelectAlbum) {
                            onClose();
                            onSelectAlbum(alb._id);
                          }
                        }}
                        className={onSelectAlbum ? 'hover:bg-gray-900 transition-colors cursor-pointer' : ''}
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {alb.coverUrl ? (
                              <img src={alb.coverUrl} alt={alb.title} className="w-8 h-8 rounded-lg object-cover bg-gray-800 flex-shrink-0" />
                            ) : (
                              <Disc3 className="w-4 h-4 text-[#FF725E] flex-shrink-0" />
                            )}
                            <span className="font-semibold text-white truncate max-w-[180px]">{alb.title}</span>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-gray-300 uppercase font-mono text-[11px]">
                          {alb.albumType} · {alb.trackCount} tracks
                        </td>
                        <td className="px-3 py-2.5 font-mono text-amber-300 font-semibold">
                          {formatNumber(alb.savesCount)}
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          <span className="text-emerald-400 font-semibold">{formatNumber(alb.totalViews)}</span>
                          <span className="text-gray-500"> / {formatNumber(alb.windowStreams)}</span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-purple-300">
                          {formatWatchDuration(alb.watchSeconds, alb.watchHours)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-gray-200">
                          {alb.completionRate === null || alb.completionRate === undefined ? '—' : `${alb.completionRate}%`}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-cyan-300 text-right">
                          {formatNumber(alb.downloadsCount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Complete Per-Release Table */}
          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
              Every Release Analytics ({catalog.length}) — Click a release for Media Deep-Dive
            </h4>
            {isLoading || isFetching ? (
              <div className="py-6 text-center"><Loader /></div>
            ) : catalog.length === 0 ? (
              <p className="text-xs text-gray-500 p-4 bg-gray-950 rounded-xl border border-gray-800">
                No releases linked to this creator yet.
              </p>
            ) : (
              <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[880px]">
                  <thead className="bg-gray-900 text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Release</th>
                      <th className="px-3 py-2.5 font-medium">Type & Length</th>
                      <th className="px-3 py-2.5 font-medium">Views / Starts</th>
                      <th className="px-3 py-2.5 font-medium">Listeners</th>
                      <th className="px-3 py-2.5 font-medium">Watch Time</th>
                      <th className="px-3 py-2.5 font-medium">Compl %</th>
                      <th className="px-3 py-2.5 font-medium">👍 / 👎</th>
                      <th className="px-3 py-2.5 font-medium">Saves / WL</th>
                      <th className="px-3 py-2.5 font-medium">DL / Shares</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {catalog.map((m) => (
                      <tr
                        key={m._id}
                        onClick={() => {
                          onClose();
                          onSelectMedia(m._id);
                        }}
                        className="hover:bg-gray-900 transition-colors cursor-pointer"
                      >
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2.5 min-w-0">
                            {m.thumbnailUrl ? (
                              <img
                                src={m.thumbnailUrl}
                                alt={m.title}
                                className="w-8 h-8 rounded-lg object-cover bg-gray-800 flex-shrink-0"
                              />
                            ) : (
                              <Music className="w-4 h-4 text-[#FF725E] flex-shrink-0" />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate max-w-[180px]">{m.title}</p>
                              <p className="text-[10px] text-gray-500">
                                {m.isPublished ? 'Published' : 'Draft'} · {m.visibility || 'public'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-gray-300 capitalize">
                          {m.type} · {formatClockDuration(m.duration)}
                        </td>
                        <td className="px-3 py-2.5 font-mono">
                          <span className="text-emerald-400 font-semibold">{formatNumber(m.views)}</span>
                          <span className="text-gray-500"> / {formatNumber(m.windowStreams)}</span>
                        </td>
                        <td className="px-3 py-2.5 font-mono text-blue-300">{formatNumber(m.uniqueListeners)}</td>
                        <td className="px-3 py-2.5 font-mono text-purple-300">
                          {formatWatchDuration(m.watchSeconds, m.watchHours)}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-gray-200">
                          {m.completionRate === null || m.completionRate === undefined ? '—' : `${m.completionRate}%`}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-gray-300">
                          {m.likeCount || 0} / {m.dislikeCount || 0}
                          {m.likeRatio !== null && m.likeRatio !== undefined && (
                            <span className="text-[10px] text-emerald-400 block">{m.likeRatio}%</span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 font-mono text-amber-300">
                          {m.favouriteCount || 0} fav · {m.watchLaterCount || 0} wl
                        </td>
                        <td className="px-3 py-2.5 font-mono text-cyan-300">
                          {m.downloadCount || 0} dl · {m.sharesCount || 0} sh
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

export function AlbumDeepDiveModal({ albumId, timeWindow = '28d', onClose, onSelectMedia }) {
  const { data, isLoading, isFetching, error } = useGetAnalyticsAlbumDetailQuery(
    albumId ? { id: albumId, window: timeWindow } : undefined,
    { skip: !albumId }
  );

  if (!albumId) return null;

  const album = data?.album;
  const tracks = data?.tracks || [];
  const dailyTrend = data?.dailyTrend || [];
  const merchandise = data?.merchandise || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E]">
              <Disc3 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold font-lexend text-white">Album Performance Deep-Dive</h3>
              <p className="text-xs text-gray-400">Aggregate album reach, track-by-track drop-off &amp; saves</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
          {isLoading || isFetching ? (
            <div className="py-12 text-center"><Loader /></div>
          ) : error || !album ? (
            <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-xl flex items-center gap-3 text-rose-300 text-xs">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span>{error?.data?.message || 'Unable to load analytics details for this album.'}</span>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-4 p-4 bg-gray-950 rounded-xl border border-gray-800">
                {album.coverUrl ? (
                  <img
                    src={album.coverUrl}
                    alt={album.title}
                    className="w-16 h-16 rounded-xl object-cover bg-gray-800 flex-shrink-0 border border-gray-800"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                    <Disc3 className="w-7 h-7" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="text-base font-bold font-lexend text-white truncate">{album.title}</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#FF725E]/15 text-[#FF725E] border border-[#FF725E]/30">
                      {album.albumType}
                    </span>
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5 truncate">
                    {album.artistName} • {album.trackCount} tracks • {formatClockDuration(album.totalDuration)}
                    {album.label ? ` • ${album.label}` : ''}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center">
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Views &amp; Starts</span>
                  <span className="text-base font-bold font-mono text-white">{formatNumber(album.totalViews)}</span>
                  <span className="text-[10px] text-gray-500 block">{formatNumber(album.windowStreams)} starts</span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Unique Listeners</span>
                  <span className="text-base font-bold font-mono text-blue-300">{formatNumber(album.uniqueListeners)}</span>
                  <span className="text-[10px] text-gray-500 block">{album.completionRate === null ? '—' : `${album.completionRate}% compl`}</span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Listen Time</span>
                  <span className="text-base font-bold font-mono text-purple-400">
                    {formatWatchDuration(album.watchSeconds, album.watchHours)}
                  </span>
                  <span className="text-[10px] text-gray-500 block">{formatNumber(album.completionsCount)} completions</span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                  <span className="text-[11px] text-gray-500 block">Album Saves</span>
                  <span className="text-base font-bold font-mono text-amber-400">{formatNumber(album.savesCount)}</span>
                  <span className="text-[10px] text-gray-500 block">{formatNumber(album.favouritesCount)} track favs</span>
                </div>
                <div className="p-3 bg-gray-950 rounded-xl border border-gray-800 col-span-2 sm:col-span-1">
                  <span className="text-[11px] text-gray-500 block">Reactions &amp; DL</span>
                  <span className="text-base font-bold font-mono text-emerald-400">
                    {album.likeRatio === null ? '—' : `${album.likeRatio}%`}
                  </span>
                  <span className="text-[10px] text-gray-500 block">
                    {formatNumber(album.downloadsCount)} dl • {formatNumber(album.sharesCount)} sh
                  </span>
                </div>
              </div>

              {dailyTrend.length > 0 && (
                <InteractiveChart
                  title="Album Stream Trajectory"
                  subtitle="Daily play starts and qualified track views across this album"
                  data={dailyTrend}
                  seriesOptions={[
                    { key: 'streams', label: 'Starts', color: '#FF725E', formatter: formatNumber },
                    { key: 'views', label: 'Qualified Views', color: '#3B82F6', formatter: formatNumber },
                    { key: 'watchSeconds', label: 'Listen Time', color: '#A855F7', formatter: (v) => formatWatchDuration(v) },
                    { key: 'downloads', label: 'Downloads', color: '#06B6D4', formatter: formatNumber },
                  ]}
                  defaultSeriesKey="streams"
                  defaultMode="bars"
                  compact
                  heightClass="h-44"
                  emptyMessage="No album playback telemetry recorded over this window."
                />
              )}

              <div>
                <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
                  Track-by-Track Retention &amp; Drop-Off ({tracks.length})
                </h4>
                {tracks.length === 0 ? (
                  <p className="text-xs text-gray-500 p-4 bg-gray-950 rounded-xl border border-gray-800">
                    No tracks attached to this release.
                  </p>
                ) : (
                  <div className="bg-gray-950 rounded-xl border border-gray-800 overflow-x-auto">
                    <table className="w-full text-left text-xs min-w-[740px]">
                      <thead className="bg-gray-900 text-gray-400 border-b border-gray-800">
                        <tr>
                          <th className="px-3 py-2.5 font-medium">#</th>
                          <th className="px-3 py-2.5 font-medium">Track</th>
                          <th className="px-3 py-2.5 font-medium">Views / Starts</th>
                          <th className="px-3 py-2.5 font-medium">Retention vs #1</th>
                          <th className="px-3 py-2.5 font-medium">Listen Time</th>
                          <th className="px-3 py-2.5 font-medium">Compl %</th>
                          <th className="px-3 py-2.5 font-medium">👍 / DL</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-800">
                        {tracks.map((tr) => (
                          <tr
                            key={tr._id}
                            onClick={() => {
                              if (onSelectMedia) {
                                onClose();
                                onSelectMedia(tr._id);
                              }
                            }}
                            className={onSelectMedia ? 'hover:bg-gray-900 transition-colors cursor-pointer' : ''}
                          >
                            <td className="px-3 py-2.5 font-mono text-gray-500">{tr.trackNumber}</td>
                            <td className="px-3 py-2.5">
                              <p className="font-semibold text-white truncate max-w-[180px]">{tr.title}</p>
                              <p className="text-[10px] text-gray-500">{formatClockDuration(tr.duration)}</p>
                            </td>
                            <td className="px-3 py-2.5 font-mono">
                              <span className="text-emerald-400 font-semibold">{formatNumber(tr.views)}</span>
                              <span className="text-gray-500"> / {formatNumber(tr.windowStreams)}</span>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <div className="w-20 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-[#FF725E] to-amber-400 rounded-full"
                                    style={{ width: `${tr.retentionRelativeToFirstPercent || 0}%` }}
                                  />
                                </div>
                                <span className="font-mono text-[11px] text-gray-300">
                                  {tr.retentionRelativeToFirstPercent || 0}%
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 font-mono text-purple-300">
                              {formatWatchDuration(tr.watchSeconds, tr.watchHours)}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-gray-200">
                              {tr.completionRate === null ? '—' : `${tr.completionRate}%`}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-gray-300">
                              {tr.likeCount || 0} 👍 · {tr.downloadCount || 0} dl
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {merchandise.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
                    Linked Merchandise ({merchandise.length})
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {merchandise.map((prod) => (
                      <div key={prod._id} className="p-3 bg-gray-950 border border-gray-800 rounded-xl flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-white">{prod.name}</p>
                          <p className="text-[11px] text-gray-400">{prod.category} · {formatCurrency(prod.price)}</p>
                        </div>
                        <div className="text-right font-mono">
                          <p className="text-amber-300 font-bold">{formatCurrency(prod.revenue)}</p>
                          <p className="text-[10px] text-gray-500">{formatNumber(prod.unitsSold)} sold</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-gray-800 bg-gray-950 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-xl text-xs font-semibold"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
