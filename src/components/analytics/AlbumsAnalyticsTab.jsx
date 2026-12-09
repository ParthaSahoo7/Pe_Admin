import React from 'react';
import {
  Search,
  Disc3,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  AlertCircle,
  BarChart3,
} from 'lucide-react';
import Loader from '../Loader';
import { formatClockDuration, formatNumber, formatWatchDuration } from './analyticsFormatters';

export default function AlbumsAnalyticsTab({
  albumsData,
  isLoading,
  error,
  onRetry,
  search,
  onSearchChange,
  albumType,
  onAlbumTypeChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onToggleSortOrder,
  onPageChange,
  onInspectAlbum,
}) {
  const items = albumsData?.items || [];
  const pagination = albumsData?.pagination || { total: 0, page: 1, limit: 20, pages: 1 };
  const summary = albumsData?.summary || {};

  return (
    <div className="space-y-4 min-w-0">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search albums by title, artist, label, or genre..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center bg-gray-950 border border-gray-800 rounded-xl p-1 gap-1 flex-wrap">
            {[
              { label: 'All Formats', val: 'all' },
              { label: 'Albums', val: 'album' },
              { label: 'EPs', val: 'ep' },
              { label: 'Singles', val: 'single' },
              { label: 'Compilations', val: 'compilation' },
            ].map((t) => (
              <button
                key={t.val}
                type="button"
                onClick={() => onAlbumTypeChange(t.val)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                  albumType === t.val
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
              <option value="streams" className="bg-gray-900">Stream Starts</option>
              <option value="saves" className="bg-gray-900">Album Saves</option>
              <option value="watchHours" className="bg-gray-900">Watch Time</option>
              <option value="downloads" className="bg-gray-900">Downloads</option>
              <option value="trackCount" className="bg-gray-900">Track Count</option>
              <option value="releaseDate" className="bg-gray-900">Release Date</option>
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
            <span className="text-gray-400 block">Filtered Releases</span>
            <span className="text-base font-bold font-mono text-white">
              {formatNumber(summary.totalAlbums)}
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Total Album Views / Starts</span>
            <span className="text-base font-bold font-mono text-emerald-400">
              {formatNumber(summary.totalViews)}{' '}
              <span className="text-[11px] text-gray-400">/ {formatNumber(summary.totalWindowStreams)}</span>
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Listen Time</span>
            <span className="text-base font-bold font-mono text-purple-400">
              {formatWatchDuration(summary.totalWatchSeconds, summary.totalWatchHours)}
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Album Saves &amp; Downloads</span>
            <span className="text-base font-bold font-mono text-amber-400">
              {formatNumber(summary.totalSaves)} saves • {formatNumber(summary.totalDownloads)} dl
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
            <span>{error?.data?.message || 'Failed to load album analytics.'}</span>
          </div>
          <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-rose-500/20 font-semibold">
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-16 text-center text-gray-400 bg-gray-900/60 rounded-2xl border border-gray-800">
          <Disc3 className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h4 className="text-base font-semibold text-white">No albums matching filter</h4>
          <p className="text-xs text-gray-500 mt-1">Try adjusting your format filter or search query.</p>
        </div>
      ) : (
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
          <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3.5 bg-gray-950 border-b border-gray-800 text-[11px] font-semibold text-gray-400 uppercase tracking-wider font-lexend">
            <div className="col-span-4">Album &amp; Artist</div>
            <div className="col-span-2 text-right">Views &amp; Starts</div>
            <div className="col-span-2 text-right">Watch Time</div>
            <div className="col-span-2 text-right">Album Saves</div>
            <div className="col-span-1 text-right">Downloads</div>
            <div className="col-span-1 text-right">Inspect</div>
          </div>

          <div className="divide-y divide-gray-800/80">
            {items.map((alb) => (
              <div
                key={alb._id}
                onClick={() => onInspectAlbum(alb._id)}
                className="grid grid-cols-1 lg:grid-cols-12 gap-3 px-4 sm:px-5 py-3.5 hover:bg-gray-800/50 transition-colors cursor-pointer items-center text-xs group"
              >
                <div className="lg:col-span-4 flex items-center gap-3 min-w-0">
                  {alb.coverUrl ? (
                    <img
                      src={alb.coverUrl}
                      alt={alb.title}
                      className="w-11 h-11 rounded-xl object-cover bg-gray-800 flex-shrink-0 border border-gray-800"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                      <Disc3 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="truncate min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold text-white group-hover:text-[#FF725E] transition-colors truncate">
                        {alb.title}
                      </p>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-200 border border-gray-700 uppercase font-mono">
                        {alb.albumType}
                      </span>
                      {alb.isPremium && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                          VIP
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-400 truncate mt-0.5">
                      {alb.artistLabel} • {alb.trackCount} tracks • {formatClockDuration(alb.totalDuration)}
                    </p>
                  </div>
                </div>

                <div className="lg:col-span-2 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Views &amp; Starts:</span>
                  <div>
                    <span className="font-mono font-semibold text-white">{formatNumber(alb.totalViews)}</span>
                    <span className="text-[10px] text-gray-400 block font-mono">
                      {formatNumber(alb.windowStreams)} starts • {formatNumber(alb.uniqueListeners)} listeners
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-2 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Watch Time:</span>
                  <div>
                    <span className="font-mono font-semibold text-purple-300">
                      {formatWatchDuration(alb.watchSeconds, alb.watchHours)}
                    </span>
                    <span className="text-[10px] text-gray-500 block font-mono">
                      {alb.completionRate === null ? '— compl' : `${alb.completionRate}% compl`}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-2 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Album Saves:</span>
                  <div>
                    <span className="font-mono font-semibold text-amber-300 inline-flex items-center gap-1">
                      <Bookmark className="w-3 h-3" />
                      {formatNumber(alb.savesCount)}
                    </span>
                    <span className="text-[10px] text-gray-500 block font-mono">
                      {alb.likeRatio === null ? `${alb.likeCount} likes` : `${alb.likeRatio}% pos (${alb.likeCount}👍)`}
                    </span>
                  </div>
                </div>

                <div className="lg:col-span-1 lg:text-right flex items-center justify-between lg:block">
                  <span className="lg:hidden text-gray-500">Downloads:</span>
                  <span className="font-mono text-cyan-300">{formatNumber(alb.downloadsCount)}</span>
                </div>

                <div className="lg:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectAlbum(alb._id);
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#FF725E]/15 hover:bg-[#FF725E]/25 text-[#FF725E] text-[11px] font-semibold inline-flex items-center gap-1"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Report</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between px-5 py-3.5 bg-gray-950 border-t border-gray-800 text-xs text-gray-400">
              <span>
                Page <strong className="text-white">{pagination.page}</strong> of{' '}
                <strong className="text-white">{pagination.pages}</strong> ({formatNumber(pagination.total)} albums)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                  className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => onPageChange(pagination.page + 1)}
                  className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
