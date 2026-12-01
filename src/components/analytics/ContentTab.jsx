import React from 'react';
import {
  Search,
  Film,
  Music,
  Bookmark,
  Play,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  AlertCircle,
} from 'lucide-react';
import Loader from '../Loader';
import { formatClockDuration, formatNumber, formatWatchDuration } from './analyticsFormatters';

export default function ContentTab({
  mediaData,
  isLoading,
  error,
  onRetry,
  search,
  onSearchChange,
  mediaType,
  onMediaTypeChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onToggleSortOrder,
  onPageChange,
  onInspectMedia,
  onPreviewMedia,
}) {
  const items = mediaData?.items || [];
  const pagination = mediaData?.pagination || { total: 0, page: 1, limit: 20, pages: 1 };
  const summary = mediaData?.summary || {};

  return (
    <div className="space-y-4 min-w-0">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by title, artist, or genre..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-gray-950 border border-gray-800 rounded-xl p-1 gap-1">
            {[
              { label: 'All Types', val: 'all' },
              { label: 'Movies', val: 'movie' },
              { label: 'Music', val: 'music' },
              { label: 'Podcasts', val: 'podcast' },
            ].map((t) => (
              <button
                key={t.val}
                onClick={() => onMediaTypeChange(t.val)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  mediaType === t.val
                    ? 'bg-white text-black font-semibold'
                    : 'text-gray-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-950 border border-gray-800 px-3 py-1.5 rounded-xl">
            <span>Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value)}
              className="bg-transparent text-white font-medium focus:outline-none"
            >
              <option value="views" className="bg-gray-900">Views</option>
              <option value="watchHours" className="bg-gray-900">Watch Time</option>
              <option value="likes" className="bg-gray-900">Likes</option>
              <option value="shares" className="bg-gray-900">Shares</option>
              <option value="saves" className="bg-gray-900">Saves</option>
              <option value="downloads" className="bg-gray-900">Downloads</option>
              <option value="duration" className="bg-gray-900">Duration</option>
              <option value="createdAt" className="bg-gray-900">Newest</option>
            </select>
            <button
              type="button"
              onClick={onToggleSortOrder}
              title={`Order: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
              className="ml-1 px-1.5 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 flex items-center gap-1 font-mono text-[10px]"
            >
              <ArrowUpDown className="w-3 h-3" />
              {sortOrder.toUpperCase()}
            </button>
          </div>
        </div>
      </div>

      {!error && !isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Filtered Views</span>
            <span className="text-base font-bold font-mono text-white">{formatNumber(summary.totalViews)}</span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Logged Watch Time</span>
            <span className="text-base font-bold font-mono text-purple-400">
              {formatWatchDuration(summary.totalWatchSeconds, summary.totalWatchHours)}
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Filtered Saves & Downloads</span>
            <span className="text-base font-bold font-mono text-amber-400">
              {formatNumber(summary.totalSaves)} • {formatNumber(summary.totalDownloads)} dl
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Filtered Likes & Shares</span>
            <span className="text-base font-bold font-mono text-emerald-400">
              {formatNumber(summary.totalLikes)} • {formatNumber(summary.totalShares)}
            </span>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="p-16 text-center"><Loader /></div>
      ) : error ? (
        <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400" />
            <span>{error?.data?.message || 'Failed to load media analytics.'}</span>
          </div>
          <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-rose-500/20 font-semibold">
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-16 text-center text-gray-400 bg-gray-900/60 rounded-2xl border border-gray-800">
          <Film className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h4 className="text-base font-semibold text-white">No media items found</h4>
          <p className="text-xs text-gray-500 mt-1">Try modifying your search or type filters.</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3.5 bg-gray-950 border-b border-gray-800 text-[11px] font-semibold text-gray-400 uppercase tracking-wider font-lexend">
            <div className="col-span-4">Content & Artist</div>
            <div className="col-span-2 text-right">Views & Starts</div>
            <div className="col-span-2 text-right">Watch Time</div>
            <div className="col-span-2 text-right">Sentiment</div>
            <div className="col-span-1 text-center">Saves / DL</div>
            <div className="col-span-1 text-right">Preview</div>
          </div>

          <div className="divide-y divide-gray-800/80">
            {items.map((item) => (
              <div
                key={item._id}
                onClick={() => onInspectMedia(item._id)}
                className="grid grid-cols-1 lg:grid-cols-12 gap-3 px-4 sm:px-5 py-3.5 hover:bg-gray-800/50 transition-colors cursor-pointer items-center text-xs group"
              >
                <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                  {item.thumbnailUrl ? (
                    <img
                      src={item.thumbnailUrl}
                      alt={item.title}
                      className="w-16 h-10 rounded-lg object-cover bg-gray-800 flex-shrink-0 border border-gray-800"
                    />
                  ) : (
                    <div className="w-16 h-10 rounded-lg bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                      {item.type === 'movie' ? <Film className="w-4 h-4" /> : <Music className="w-4 h-4" />}
                    </div>
                  )}
                  <div className="truncate min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-white group-hover:text-[#FF725E] transition-colors truncate">
                        {item.title}
                      </p>
                      {item.isPremium && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          VIP
                        </span>
                      )}
                      {item.hasSyncedLyrics && (
                        <span className="text-[9px] px-1.5 py-0.2 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          LRC
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400 truncate mt-0.5 capitalize">
                      {item.type} • {formatClockDuration(item.duration)} • {item.artistLabel}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-2 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Views:</span>
                  <div>
                    <span className="font-mono text-white font-bold text-xs sm:text-sm">
                      {formatNumber(item.views)}
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      {formatNumber(item.windowStreams)} starts in window
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-2 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Watch Time:</span>
                  <div>
                    <span className="font-mono text-purple-400 font-bold text-xs sm:text-sm">
                      {formatWatchDuration(item.watchSeconds, item.watchHours)}
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      {item.avgViewDurationSec ? `Avg ${formatWatchDuration(item.avgViewDurationSec)}` : 'No sessions'}
                      {item.completionRate !== null ? ` (${item.completionRate}%)` : ''}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-2 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Like Ratio:</span>
                  <div>
                    <span className={`font-mono font-bold text-xs sm:text-sm ${item.likeRatio === null ? 'text-gray-400' : 'text-emerald-400'}`}>
                      {item.likeRatio === null ? 'No votes' : `${item.likeRatio}%`}
                    </span>
                    <span className="text-[10px] text-gray-500 block">
                      {item.likeCount} 👍 • {item.sharesCount} shares
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-1 lg:text-center flex items-center justify-between lg:justify-center">
                  <span className="lg:hidden text-gray-500">Saves & Downloads:</span>
                  <div className="flex items-center gap-1 text-gray-300 font-mono text-xs">
                    <Bookmark className="w-3.5 h-3.5 text-amber-400" />
                    <span>{item.favouriteCount || 0}</span>
                    <span className="text-gray-600">/</span>
                    <span className="text-indigo-300">{item.downloadCount || 0}</span>
                  </div>
                </div>

                <div className="lg:col-span-1 flex justify-end gap-1.5">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreviewMedia(item._id);
                    }}
                    title="Quick Play Preview"
                    className="p-1.5 rounded-lg bg-gray-800 hover:bg-[#FF725E] text-white transition-colors"
                  >
                    <Play className="w-3 h-3 fill-current" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between px-5 py-3.5 bg-gray-950 border-t border-gray-800 text-xs text-gray-400">
            <span>
              Page <strong className="text-white">{pagination.page}</strong> of{' '}
              <strong className="text-white">{pagination.pages}</strong> ({pagination.total} items)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                disabled={pagination.page <= 1}
                onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white disabled:opacity-30"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={pagination.page >= pagination.pages}
                onClick={() => onPageChange(pagination.page + 1)}
                className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white disabled:opacity-30"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
