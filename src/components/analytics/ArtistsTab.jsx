import React from 'react';
import {
  Search,
  Users,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  AlertCircle,
} from 'lucide-react';
import Loader from '../Loader';
import { formatNumber, formatWatchDuration } from './analyticsFormatters';

export default function ArtistsTab({
  artistData,
  isLoading,
  error,
  onRetry,
  search,
  onSearchChange,
  sortBy,
  onSortByChange,
  sortOrder,
  onToggleSortOrder,
  onPageChange,
  onSelectArtist,
}) {
  const items = artistData?.artists || [];
  const pagination = artistData?.pagination || { total: 0, page: 1, limit: 20, pages: 1 };
  const summary = artistData?.summary || {};

  return (
    <div className="space-y-4 min-w-0">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 min-w-0 overflow-hidden">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search creators by stage name..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1.5 text-xs text-gray-400 bg-gray-950 border border-gray-800 px-3 py-1.5 rounded-xl">
          <span>Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => onSortByChange(e.target.value)}
            className="bg-transparent text-white font-medium focus:outline-none"
          >
            <option value="views" className="bg-gray-900">Cumulative Views</option>
            <option value="engagement" className="bg-gray-900">Engagement Index</option>
            <option value="watchHours" className="bg-gray-900">Watch Time</option>
            <option value="followers" className="bg-gray-900">Followers</option>
            <option value="catalog" className="bg-gray-900">Catalog Size</option>
            <option value="name" className="bg-gray-900">Name (A-Z)</option>
          </select>
          <button
            type="button"
            onClick={onToggleSortOrder}
            className="ml-1 px-1.5 py-0.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 flex items-center gap-1 font-mono text-[10px]"
          >
            <ArrowUpDown className="w-3 h-3" />
            {sortOrder.toUpperCase()}
          </button>
        </div>
      </div>

      {!error && !isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Matched Creators</span>
            <span className="text-base font-bold font-mono text-white">{formatNumber(summary.totalArtists)}</span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Total Followers</span>
            <span className="text-base font-bold font-mono text-[#FF725E]">{formatNumber(summary.totalFollowers)}</span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Attributed Releases</span>
            <span className="text-base font-bold font-mono text-purple-400">{formatNumber(summary.totalCatalogItems)}</span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Cumulative Views</span>
            <span className="text-base font-bold font-mono text-emerald-400">{formatNumber(summary.totalViews)}</span>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="p-16 text-center"><Loader /></div>
      ) : error ? (
        <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
          <div className="flex items-center gap-3">
            <AlertCircle className="w-5 h-5 text-rose-400" />
            <span>{error?.data?.message || 'Failed to load creator analytics.'}</span>
          </div>
          <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-rose-500/20 font-semibold">
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="p-16 text-center text-gray-400 bg-gray-900/60 rounded-2xl border border-gray-800">
          <Users className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h4 className="text-base font-semibold text-white">No creators matching filter</h4>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 min-w-0">
            {items.map((artist, idx) => (
              <div
                key={artist._id}
                onClick={() => onSelectArtist(artist)}
                className="min-w-0 overflow-hidden bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl p-5 shadow-xl transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#FF725E]/20 to-purple-500/20 border border-gray-700 flex items-center justify-center text-base font-bold text-white flex-shrink-0">
                        {artist.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <h4 className="text-base font-bold font-lexend text-white group-hover:text-[#FF725E] transition-colors truncate">
                          {artist.name}
                        </h4>
                        <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                          <CheckCircle className="w-3 h-3" /> Verified Creator
                        </span>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-gray-500 font-bold">
                      #{(pagination.page - 1) * pagination.limit + idx + 1}
                    </span>
                  </div>

                  {artist.bio && (
                    <p className="text-xs text-gray-400 line-clamp-2 mb-4 leading-relaxed">{artist.bio}</p>
                  )}

                  <div className="grid grid-cols-3 gap-2 p-3 bg-gray-950 rounded-xl border border-gray-800/80 text-center mb-4">
                    <div>
                      <span className="text-[10px] text-gray-500 block">Followers</span>
                      <span className="text-xs font-bold font-mono text-white">
                        {formatNumber(artist.followersCount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block">Catalog</span>
                      <span className="text-xs font-bold font-mono text-[#FF725E]">
                        {artist.catalogCount || 0} items
                      </span>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block">Total Views</span>
                      <span className="text-xs font-bold font-mono text-emerald-400">
                        {formatNumber(artist.totalViews)}
                      </span>
                    </div>
                  </div>

                  {artist.topMedia?.length > 0 && (
                    <div className="space-y-1.5">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block">
                        Top Releases
                      </span>
                      {artist.topMedia.slice(0, 3).map((m) => (
                        <div key={m._id} className="flex items-center justify-between text-xs py-0.5 text-gray-300">
                          <span className="truncate pr-2">• {m.title}</span>
                          <span className="font-mono text-[11px] text-gray-500 flex-shrink-0">
                            {formatNumber(m.views)} views
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-gray-800/60 flex items-center justify-between text-xs">
                  <span className="text-gray-500 text-[11px]">
                    Watch: <strong className="text-white">{formatWatchDuration(artist.watchSeconds, artist.watchHours)}</strong> • Saves:{' '}
                    <strong className="text-amber-300">{artist.totalSaves || 0}</strong>
                  </span>
                  <span className="text-[#FF725E] font-medium flex items-center gap-1">
                    <span>Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 bg-gray-900 border border-gray-800 rounded-xl text-xs text-gray-400">
              <span>
                Page <strong className="text-white">{pagination.page}</strong> of{' '}
                <strong className="text-white">{pagination.pages}</strong>
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  disabled={pagination.page <= 1}
                  onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                  className="p-1.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-300 disabled:opacity-30"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  disabled={pagination.page >= pagination.pages}
                  onClick={() => onPageChange(pagination.page + 1)}
                  className="p-1.5 rounded-lg bg-gray-950 border border-gray-800 text-gray-300 disabled:opacity-30"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
