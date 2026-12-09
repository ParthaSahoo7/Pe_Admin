import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Disc3,
  Plus,
  Search,
  Edit3,
  ShieldCheck,
  Lock,
  Download,
  Music,
  Clock,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import Loader from '../components/Loader';
import MediaPreviewModal from '../components/MediaPreviewModal';
import { AlbumDeepDiveModal } from '../components/analytics/AnalyticsModals';
import { formatClockDuration } from '../utils/formatDuration';
import {
  useGetStudioAlbumsQuery,
  useGetAdminAlbumsQuery,
} from '../store/features/adminApi';
import {
  ALBUM_TYPE_OPTIONS,
  formatAlbumDate,
  formatAlbumType,
  formatCoverUrl,
  getAlbumTypeBadgeClass,
  getReviewStatusMeta,
} from '../components/albums/albumConstants';
import AlbumCreateModal from '../components/albums/AlbumCreateModal';
import AlbumBuilderPanel from '../components/albums/AlbumBuilderPanel';
import AlbumReviewModal from '../components/albums/AlbumReviewModal';

const REVIEW_FILTERS = [
  { value: 'pending', label: 'Pending Review' },
  { value: 'all', label: 'All Releases' },
  { value: 'approved', label: 'Approved' },
  { value: 'changes_requested', label: 'Changes Requested' },
  { value: 'draft', label: 'Drafts' },
  { value: 'rejected', label: 'Rejected' },
];

export default function Albums() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'review' ? 'review' : 'studio';
  const initialStatus = searchParams.get('status') || 'pending';

  const [workspaceTab, setWorkspaceTab] = useState(initialTab);
  const [reviewStatusFilter, setReviewStatusFilter] = useState(initialStatus);
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [activeBuilderAlbumId, setActiveBuilderAlbumId] = useState(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [reviewAlbumId, setReviewAlbumId] = useState(null);
  const [analyticsAlbumId, setAnalyticsAlbumId] = useState(null);
  const [previewMediaId, setPreviewMediaId] = useState(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    const paramStatus = searchParams.get('status');
    if (paramTab === 'review') setWorkspaceTab('review');
    if (paramStatus) setReviewStatusFilter(paramStatus);
  }, [searchParams]);

  const {
    data: studioAlbumsData,
    isLoading: loadingStudio,
    error: studioError,
    refetch: refetchStudio,
  } = useGetStudioAlbumsQuery(undefined, { refetchOnMountOrArgChange: true });

  const {
    data: adminAlbumsData,
    isLoading: loadingAdminAlbums,
    error: adminError,
    refetch: refetchAdmin,
  } = useGetAdminAlbumsQuery(
    workspaceTab === 'review' ? { status: reviewStatusFilter } : { status: 'all' },
    { refetchOnMountOrArgChange: true }
  );

  const studioAlbums = useMemo(
    () => (Array.isArray(studioAlbumsData) ? studioAlbumsData : []),
    [studioAlbumsData]
  );
  const adminAlbums = useMemo(
    () => (Array.isArray(adminAlbumsData) ? adminAlbumsData : []),
    [adminAlbumsData]
  );

  const counts = useMemo(() => {
    const src = studioAlbums.length ? studioAlbums : adminAlbums;
    return {
      total: src.length,
      pending: src.filter((a) => a.reviewStatus === 'pending').length,
      approved: src.filter((a) => a.reviewStatus === 'approved').length,
      drafts: src.filter((a) => a.reviewStatus === 'draft' || a.reviewStatus === 'changes_requested').length,
    };
  }, [studioAlbums, adminAlbums]);

  const displayedAlbums = useMemo(() => {
    const source = workspaceTab === 'review' ? adminAlbums : studioAlbums;
    const q = searchQuery.trim().toLowerCase();
    return source.filter((alb) => {
      const matchType = typeFilter === 'all' || alb.albumType === typeFilter;
      const matchQuery =
        !q ||
        alb.title?.toLowerCase().includes(q) ||
        alb.artist?.name?.toLowerCase().includes(q) ||
        alb.label?.toLowerCase().includes(q) ||
        alb.genres?.some?.((g) => g.toLowerCase().includes(q));
      return matchType && matchQuery;
    });
  }, [workspaceTab, adminAlbums, studioAlbums, typeFilter, searchQuery]);

  const switchTab = (nextTab) => {
    setWorkspaceTab(nextTab);
    setActiveBuilderAlbumId(null);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('tab', nextTab);
    setSearchParams(nextParams, { replace: true });
  };

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 font-inter space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white flex items-center gap-2.5">
            <Disc3 className="w-7 h-7 text-[#FF725E]" />
            <span>Albums, EPs &amp; Singles</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Build releases by attaching catalog music or uploading tracks directly, and moderate artist submissions
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              refetchStudio();
              refetchAdmin();
            }}
            className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-semibold text-gray-300 inline-flex items-center gap-1.5"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#e85d49] text-xs sm:text-sm font-semibold text-white inline-flex items-center gap-2 shadow-lg shadow-[#FF725E]/20 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Release</span>
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-gray-900 border border-gray-800">
          <p className="text-xs text-gray-400 font-medium">Total Releases</p>
          <p className="text-2xl font-extrabold font-lexend text-white mt-1">{counts.total}</p>
        </div>
        <div
          onClick={() => {
            setReviewStatusFilter('pending');
            switchTab('review');
          }}
          className="p-4 rounded-2xl bg-gray-900 border border-gray-800 hover:border-amber-500/40 cursor-pointer transition-colors"
        >
          <p className="text-xs text-amber-300 font-medium">Pending Approval</p>
          <p className="text-2xl font-extrabold font-lexend text-white mt-1">{counts.pending}</p>
        </div>
        <div className="p-4 rounded-2xl bg-gray-900 border border-gray-800">
          <p className="text-xs text-emerald-300 font-medium">Approved &amp; Live</p>
          <p className="text-2xl font-extrabold font-lexend text-white mt-1">{counts.approved}</p>
        </div>
        <div className="p-4 rounded-2xl bg-gray-900 border border-gray-800">
          <p className="text-xs text-gray-400 font-medium">Drafts &amp; Revisions</p>
          <p className="text-2xl font-extrabold font-lexend text-white mt-1">{counts.drafts}</p>
        </div>
      </div>

      {/* Workspace Switcher */}
      {!activeBuilderAlbumId && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-800 pb-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchTab('studio')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                workspaceTab === 'studio'
                  ? 'bg-[#FF725E] text-white'
                  : 'bg-gray-900 border border-gray-800 text-gray-300 hover:text-white'
              }`}
            >
              Release Studio &amp; Builder
            </button>
            <button
              type="button"
              onClick={() => switchTab('review')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors ${
                workspaceTab === 'review'
                  ? 'bg-[#FF725E] text-white'
                  : 'bg-gray-900 border border-gray-800 text-gray-300 hover:text-white'
              }`}
            >
              <span>Review Queue</span>
              {counts.pending > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500 text-black">
                  {counts.pending}
                </span>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, artist, label, genre..."
                className="w-64 bg-gray-900 border border-gray-800 focus:border-[#FF725E] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none"
              />
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            >
              <option value="all">All Formats</option>
              {ALBUM_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            {workspaceTab === 'review' && (
              <select
                value={reviewStatusFilter}
                onChange={(e) => setReviewStatusFilter(e.target.value)}
                className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
              >
                {REVIEW_FILTERS.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </select>
            )}
          </div>
        </div>
      )}

      {/* Main Content Area: Builder vs Releases Grid */}
      {activeBuilderAlbumId ? (
        <AlbumBuilderPanel
          albumId={activeBuilderAlbumId}
          onBack={() => {
            setActiveBuilderAlbumId(null);
            refetchStudio();
            refetchAdmin();
          }}
          onPreviewMedia={(mediaId) => setPreviewMediaId(mediaId)}
          onOpenReview={(alb) => setReviewAlbumId(alb._id)}
        />
      ) : (workspaceTab === 'review' ? loadingAdminAlbums : loadingStudio) ? (
        <div className="p-12 flex justify-center">
          <Loader />
        </div>
      ) : (workspaceTab === 'review' ? adminError : studioError) ? (
        <div className="p-6 rounded-2xl bg-red-900/20 border border-red-800 text-sm text-red-300">
          Failed to load albums:{' '}
          {(workspaceTab === 'review' ? adminError : studioError)?.data?.message || 'Unknown error'}
        </div>
      ) : displayedAlbums.length === 0 ? (
        <div className="p-12 rounded-2xl bg-gray-900 border border-gray-800 text-center space-y-3">
          <Disc3 className="w-10 h-10 text-gray-600 mx-auto" />
          <h3 className="text-base font-bold font-lexend text-white">No matching releases found</h3>
          <p className="text-xs text-gray-400 max-w-md mx-auto">
            {workspaceTab === 'review'
              ? 'No releases currently match this moderation status filter.'
              : 'Create your first Single, EP, Album, or Compilation to group existing songs or upload new tracks.'}
          </p>
          {workspaceTab === 'studio' && (
            <button
              type="button"
              onClick={() => setIsCreateOpen(true)}
              className="mt-2 px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#e85d49] text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>Create First Release</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {displayedAlbums.map((alb) => {
            const statusMeta = getReviewStatusMeta(alb.reviewStatus);
            return (
              <div
                key={alb._id}
                className="bg-gray-900 border border-gray-800 hover:border-gray-700 rounded-2xl p-4 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="flex gap-4">
                  <div className="w-24 h-24 rounded-xl bg-gray-950 border border-gray-800 overflow-hidden shrink-0 flex items-center justify-center">
                    {alb.coverUrl ? (
                      <img
                        src={formatCoverUrl(alb.coverUrl)}
                        alt={alb.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Disc3 className="w-8 h-8 text-gray-700" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getAlbumTypeBadgeClass(
                          alb.albumType
                        )}`}
                      >
                        {formatAlbumType(alb.albumType)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusMeta.cls}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    <h3 className="text-base font-bold font-lexend text-white truncate">
                      {alb.title}
                    </h3>
                    <p className="text-xs text-gray-400 truncate">
                      {alb.artist?.name || 'Various Artists'} • {formatAlbumDate(alb.releaseDate)}
                    </p>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-300 pt-0.5">
                      <span className="inline-flex items-center gap-1">
                        <Music className="w-3 h-3 text-[#FF725E]" />
                        {alb.trackCount ?? alb.tracks?.length ?? 0} tracks
                      </span>
                      <span className="inline-flex items-center gap-1 text-gray-400">
                        <Clock className="w-3 h-3" />
                        {formatClockDuration(alb.totalDuration)}
                      </span>
                      {alb.isPremium && (
                        <span className="inline-flex items-center gap-0.5 text-amber-300 font-semibold">
                          <Lock className="w-3 h-3" />
                          Premium
                        </span>
                      )}
                      {alb.downloadEnabled !== false && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-300">
                          <Download className="w-3 h-3" />
                          Offline
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-gray-800/80">
                  <button
                    type="button"
                    onClick={() => setActiveBuilderAlbumId(alb._id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-white inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Builder</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setAnalyticsAlbumId(alb._id)}
                    className="py-2 px-3 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-emerald-300 inline-flex items-center justify-center gap-1 transition-colors"
                    title="View Album Analytics"
                  >
                    <BarChart3 className="w-3.5 h-3.5" />
                    <span>Stats</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setReviewAlbumId(alb._id)}
                    className="flex-1 py-2 px-3 rounded-xl bg-[#FF725E]/15 hover:bg-[#FF725E]/25 border border-[#FF725E]/30 text-xs font-semibold text-[#FF725E] inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>Review</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Release Modal */}
      <AlbumCreateModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={(created) => {
          if (created?._id) {
            setWorkspaceTab('studio');
            setActiveBuilderAlbumId(created._id);
          }
        }}
      />

      {/* Admin Review & Track Access Modal */}
      <AlbumReviewModal
        albumId={reviewAlbumId}
        isOpen={Boolean(reviewAlbumId)}
        onClose={() => setReviewAlbumId(null)}
        onPreviewMedia={(mediaId) => setPreviewMediaId(mediaId)}
      />

      {/* Admin Album Analytics Modal */}
      <AlbumDeepDiveModal
        albumId={analyticsAlbumId}
        onClose={() => setAnalyticsAlbumId(null)}
        onSelectMedia={(mediaId) => setPreviewMediaId(mediaId)}
      />

      {/* Audio Preview Modal */}
      <MediaPreviewModal
        mediaId={previewMediaId}
        isOpen={Boolean(previewMediaId)}
        onClose={() => setPreviewMediaId(null)}
      />
    </div>
  );
}
