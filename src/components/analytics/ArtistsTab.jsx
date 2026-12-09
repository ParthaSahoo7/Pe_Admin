import React, { useState } from 'react';
import {
  Search,
  Users,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  AlertCircle,
  LayoutGrid,
  Table,
} from 'lucide-react';
import Loader from '../Loader';
import { formatCurrency, formatNumber, formatWatchDuration } from './analyticsFormatters';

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
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'table'
  const items = artistData?.artists || [];
  const pagination = artistData?.pagination || { total: 0, page: 1, limit: 20, pages: 1 };
  const summary = artistData?.summary || {};

  return (
    <div className="space-y-4 min-w-0">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 min-w-0 overflow-hidden">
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

        <div className="flex flex-wrap items-center gap-2">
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
              <option value="merchRevenue" className="bg-gray-900">Merch Revenue</option>
              <option value="downloads" className="bg-gray-900">Offline Downloads</option>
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

          <div className="flex items-center bg-gray-950 border border-gray-800 rounded-xl p-1">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 transition-colors ${
                viewMode === 'cards' ? 'bg-[#FF725E] text-white font-semibold' : 'text-gray-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Cards</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-2.5 py-1 rounded-lg text-xs flex items-center gap-1.5 transition-colors ${
                viewMode === 'table' ? 'bg-[#FF725E] text-white font-semibold' : 'text-gray-400 hover:text-white'
              }`}
            >
              <Table className="w-3.5 h-3.5" />
              <span>Detailed Table</span>
            </button>
          </div>
        </div>
      </div>

      {!error && !isLoading && (
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Matched Creators</span>
            <span className="text-base font-bold font-mono text-white">{formatNumber(summary.totalArtists)}</span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Followers (+Window)</span>
            <span className="text-base font-bold font-mono text-[#FF725E]">
              {formatNumber(summary.totalFollowers)}{' '}
              {summary.totalRecentFollowers > 0 && (
                <span className="text-[11px] text-emerald-400">(+{formatNumber(summary.totalRecentFollowers)})</span>
              )}
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Catalog &amp; Albums</span>
            <span className="text-base font-bold font-mono text-purple-400">
              {formatNumber(summary.totalCatalogItems)}{' '}
              <span className="text-[11px] text-amber-300">· {formatNumber(summary.totalAlbums)} alb</span>
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Views / Streams</span>
            <span className="text-base font-bold font-mono text-emerald-400">
              {formatNumber(summary.totalViews)}{' '}
              <span className="text-[11px] text-gray-400">/ {formatNumber(summary.totalWindowStreams)}</span>
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Watch Time & Likes</span>
            <span className="text-base font-bold font-mono text-blue-300">
              {formatWatchDuration(summary.totalWatchSeconds, summary.totalWatchHours)} · {formatNumber(summary.totalLikes)} 👍
            </span>
          </div>
          <div className="p-3 bg-gray-900 border border-gray-800 rounded-xl">
            <span className="text-gray-400 block">Artist Merch Revenue</span>
            <span className="text-base font-bold font-mono text-amber-300">
              {formatCurrency(summary.totalMerchRevenue)} ({formatNumber(summary.totalMerchUnits)} sold)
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
          {viewMode === 'table' ? (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[1080px]">
                  <thead className="bg-gray-950 text-gray-400 border-b border-gray-800">
                    <tr>
                      <th className="px-4 py-3 font-medium">Creator</th>
                      <th className="px-3 py-3 font-medium">Followers</th>
                      <th className="px-3 py-3 font-medium">Catalog</th>
                      <th className="px-3 py-3 font-medium">Views / Streams</th>
                      <th className="px-3 py-3 font-medium">Listeners</th>
                      <th className="px-3 py-3 font-medium">Watch Time</th>
                      <th className="px-3 py-3 font-medium">Completion</th>
                      <th className="px-3 py-3 font-medium">Likes / Ratio</th>
                      <th className="px-3 py-3 font-medium">Saves / DL / Shares</th>
                      <th className="px-3 py-3 font-medium">Merch Revenue</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {items.map((artist, idx) => (
                      <tr
                        key={artist._id}
                        onClick={() => onSelectArtist(artist)}
                        className="hover:bg-gray-800/50 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span className="font-mono text-gray-500 text-[11px] w-6">
                              #{(pagination.page - 1) * pagination.limit + idx + 1}
                            </span>
                            {artist.profilePicture ? (
                              <img
                                src={artist.profilePicture}
                                alt={artist.name}
                                className="w-9 h-9 rounded-xl object-cover border border-gray-700 flex-shrink-0"
                              />
                            ) : (
                              <div className="w-9 h-9 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center font-bold text-white flex-shrink-0">
                                {artist.name.charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate">{artist.name}</p>
                              <p className="text-[10px] text-gray-400 truncate">
                                {artist.genres?.length ? artist.genres.slice(0, 2).join(', ') : 'Independent'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 font-mono">
                          <span className="text-white font-semibold">{formatNumber(artist.followersCount)}</span>
                          {artist.recentFollowers > 0 && (
                            <span className="text-emerald-400 text-[10px] block">+{artist.recentFollowers} new</span>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-gray-300">
                          {artist.catalogCount}{' '}
                          <span className="text-amber-300 text-[11px]">({artist.albumsCount || 0} alb)</span>
                          <span className="text-[10px] text-gray-500 block">
                            {artist.breakdownByType?.music?.count || 0}M · {artist.breakdownByType?.movie?.count || 0}V · {artist.breakdownByType?.podcast?.count || 0}P
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono">
                          <span className="text-emerald-400 font-semibold">{formatNumber(artist.totalViews)}</span>
                          <span className="text-gray-500 block text-[10px]">{formatNumber(artist.windowStreams)} starts</span>
                        </td>
                        <td className="px-3 py-3 font-mono text-blue-300">{formatNumber(artist.uniqueListeners)}</td>
                        <td className="px-3 py-3 font-mono text-purple-300">
                          {formatWatchDuration(artist.watchSeconds, artist.watchHours)}
                        </td>
                        <td className="px-3 py-3 font-mono text-gray-200">
                          {artist.completionRate === null ? '—' : `${artist.completionRate}%`}
                        </td>
                        <td className="px-3 py-3 font-mono">
                          <span className="text-white">{formatNumber(artist.totalLikes)} 👍</span>
                          <span className="text-[10px] text-gray-400 block">
                            {artist.likeRatio === null ? '—' : `${artist.likeRatio}% pos`} ({artist.totalDislikes || 0} 👎)
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-gray-300">
                          {formatNumber(artist.totalSaves)} fav · {formatNumber(artist.totalDownloads)} dl · {formatNumber(artist.totalShares)} sh
                        </td>
                        <td className="px-3 py-3 font-mono">
                          <span className="text-amber-300 font-semibold">{formatCurrency(artist.merchRevenue)}</span>
                          <span className="text-[10px] text-gray-500 block">{artist.merchUnitsSold || 0} sold</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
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
                        {artist.profilePicture ? (
                          <img
                            src={artist.profilePicture}
                            alt={artist.name}
                            className="w-12 h-12 rounded-2xl object-cover border border-gray-700 flex-shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#FF725E]/20 to-purple-500/20 border border-gray-700 flex items-center justify-center text-base font-bold text-white flex-shrink-0">
                            {artist.name.charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="text-base font-bold font-lexend text-white group-hover:text-[#FF725E] transition-colors truncate">
                            {artist.name}
                          </h4>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                              <CheckCircle className="w-3 h-3" /> Verified Creator
                            </span>
                            {artist.recentFollowers > 0 && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-mono">
                                +{artist.recentFollowers} followers
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-gray-500 font-bold">
                        #{(pagination.page - 1) * pagination.limit + idx + 1}
                      </span>
                    </div>

                    {artist.genres?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {artist.genres.slice(0, 3).map((g) => (
                          <span
                            key={g}
                            className="px-2 py-0.5 rounded-full bg-gray-800 border border-gray-700 text-[10px] text-gray-300"
                          >
                            {g}
                          </span>
                        ))}
                      </div>
                    )}

                    {artist.bio && (
                      <p className="text-xs text-gray-400 line-clamp-2 mb-4 leading-relaxed">{artist.bio}</p>
                    )}

                    <div className="grid grid-cols-3 gap-2 p-3 bg-gray-950 rounded-xl border border-gray-800/80 text-center mb-3">
                      <div>
                        <span className="text-[10px] text-gray-500 block">Followers</span>
                        <span className="text-xs font-bold font-mono text-white">
                          {formatNumber(artist.followersCount)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block">Catalog</span>
                        <span className="text-xs font-bold font-mono text-[#FF725E]">
                          {artist.catalogCount || 0} · {artist.albumsCount || 0} alb
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block">Views</span>
                        <span className="text-xs font-bold font-mono text-emerald-400">
                          {formatNumber(artist.totalViews)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block">Listeners</span>
                        <span className="text-xs font-bold font-mono text-blue-300">
                          {formatNumber(artist.uniqueListeners)}
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block">Likes / Ratio</span>
                        <span className="text-xs font-bold font-mono text-purple-300">
                          {formatNumber(artist.totalLikes)} ({artist.likeRatio === null ? '—' : `${artist.likeRatio}%`})
                        </span>
                      </div>
                      <div>
                        <span className="text-[10px] text-gray-500 block">Merch Sales</span>
                        <span className="text-xs font-bold font-mono text-amber-300">
                          {formatCurrency(artist.merchRevenue)}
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
                      Watch: <strong className="text-white">{formatWatchDuration(artist.watchSeconds, artist.watchHours)}</strong> ·
                      DL: <strong className="text-indigo-300">{artist.totalDownloads || 0}</strong> ·
                      Saves: <strong className="text-amber-300">{artist.totalSaves || 0}</strong>
                    </span>
                    <span className="text-[#FF725E] font-medium flex items-center gap-1 flex-shrink-0 ml-2">
                      <span>Full Report</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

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
