import React from 'react';
import { Film, Music, Play, X, AlertCircle } from 'lucide-react';
import Loader from '../Loader';
import { useGetAnalyticsArtistDetailQuery } from '../../store/features/adminApi';
import InteractiveChart from './InteractiveChart';
import { formatClockDuration, formatNumber, formatWatchDuration } from './analyticsFormatters';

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

export function ArtistDeepDiveModal({ artist, onClose, onSelectMedia }) {
  const { data: detail, isLoading } = useGetAnalyticsArtistDetailQuery(artist?._id, {
    skip: !artist?._id,
  });

  if (!artist) return null;

  const summary = detail?.artist || artist;
  const catalog = detail?.catalog || artist.topMedia || [];
  const dailyTrend = detail?.dailyTrend || [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-2xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-300 font-bold">
              {(summary.name || 'A').charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="text-base font-bold font-lexend text-white">{summary.name}</h3>
              <p className="text-xs text-gray-400">Creator Performance & Full Catalog</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Followers</span>
              <span className="text-base font-bold font-mono text-white">
                {formatNumber(summary.followersCount)}
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Catalog</span>
              <span className="text-base font-bold font-mono text-[#FF725E]">
                {summary.catalogCount || catalog.length}
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Total Views</span>
              <span className="text-base font-bold font-mono text-emerald-400">
                {formatNumber(summary.totalViews)}
              </span>
            </div>
            <div className="p-3 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] text-gray-500 block">Watch Time</span>
              <span className="text-base font-bold font-mono text-purple-400">
                {formatWatchDuration(summary.watchSeconds, summary.watchHours)}
              </span>
            </div>
          </div>

          {dailyTrend.length > 0 && (
            <InteractiveChart
              title="14-Day Creator Trajectory"
              subtitle="Daily streams and logged watch time across releases"
              data={dailyTrend}
              seriesOptions={[
                { key: 'streams', label: 'Starts', color: '#FF725E', formatter: formatNumber },
                { key: 'watchSeconds', label: 'Watch Time', color: '#A855F7', formatter: (v) => formatWatchDuration(v) },
              ]}
              defaultSeriesKey="streams"
              defaultMode="bars"
              compact
              heightClass="h-44"
              emptyMessage="No creator playback activity recorded over the last 14 days."
            />
          )}

          {summary.bio && (
            <div className="p-4 bg-gray-950 rounded-xl border border-gray-800">
              <span className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider block mb-1">
                Biography
              </span>
              <p className="text-xs text-gray-300 leading-relaxed">{summary.bio}</p>
            </div>
          )}

          <div>
            <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
              Releases ({catalog.length}) — Click a release for Deep-Dive
            </h4>
            {isLoading ? (
              <div className="py-6 text-center"><Loader /></div>
            ) : catalog.length === 0 ? (
              <p className="text-xs text-gray-500 p-4 bg-gray-950 rounded-xl border border-gray-800">
                No releases linked to this creator yet.
              </p>
            ) : (
              <div className="divide-y divide-gray-800 bg-gray-950 rounded-xl border border-gray-800 overflow-hidden">
                {catalog.map((m) => (
                  <button
                    key={m._id}
                    type="button"
                    onClick={() => {
                      onClose();
                      onSelectMedia(m._id);
                    }}
                    className="w-full p-3 flex items-center justify-between hover:bg-gray-900 transition-colors text-left"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Music className="w-4 h-4 text-[#FF725E] flex-shrink-0" />
                      <span className="font-semibold text-white truncate">{m.title}</span>
                    </div>
                    <span className="font-mono text-xs text-gray-400 flex-shrink-0 ml-2">
                      {formatNumber(m.views)} views
                    </span>
                  </button>
                ))}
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
