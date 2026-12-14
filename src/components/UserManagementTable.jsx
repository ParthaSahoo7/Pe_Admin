import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search,
  Check,
  X,
  Play,
  Users,
  CheckSquare,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from './Loader';
import ConfirmationModal from './ConfirmationModal';
import MediaPreviewModal from './MediaPreviewModal';
import RegisteredUsersPanel from './users/RegisteredUsersPanel';
import { formatWatchDuration } from '../utils/formatDuration';
import {
  useGetAdminMediaQuery,
  useReviewMediaMutation,
} from '../store/features/adminApi';

const STATUS_BADGE = {
  pending: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  flagged: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  changes_requested: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
};

export default function UserManagementTable() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'users' ? 'users' : 'reviews';
  const [activeTab, setActiveTab] = useState(initialTab);

  // Content Reviews state
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('Newest');
  const [statusFilter, setStatusFilter] = useState('all');
  const [previewMediaId, setPreviewMediaId] = useState(null);
  const [rejectModalItem, setRejectModalItem] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const {
    data: mediaData,
    isLoading: isMediaLoading,
    error: mediaError,
  } = useGetAdminMediaQuery(statusFilter === 'all' ? {} : { status: statusFilter });

  const [reviewMedia, { isLoading: isReviewing }] = useReviewMediaMutation();

  const handleSelectTab = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === 'users' ? { tab: 'users' } : {});
  };

  const handleApprove = async (mediaItem) => {
    try {
      await reviewMedia({
        id: mediaItem._id,
        decision: 'approved',
        revision: mediaItem.reviewRevision || 1,
        note: 'Approved by administrator',
      }).unwrap();
      toast.success(`"${mediaItem.title}" approved successfully!`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to approve content');
    }
  };

  const handleReject = (mediaItem) => {
    setRejectModalItem(mediaItem);
    setRejectReason('Content does not meet guidelines');
  };

  const confirmReject = async () => {
    if (!rejectModalItem) return;
    try {
      await reviewMedia({
        id: rejectModalItem._id,
        decision: 'rejected',
        revision: rejectModalItem.reviewRevision || 1,
        note: rejectReason.trim() || 'Content does not meet guidelines',
      }).unwrap();
      toast.info(`"${rejectModalItem.title}" review updated to rejected.`);
      setRejectModalItem(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update review status');
    }
  };

  const filteredMedia = useMemo(() => {
    const list = Array.isArray(mediaData) ? mediaData : [];
    return list
      .filter((item) => {
        if (!searchTerm.trim()) return true;
        const term = searchTerm.trim().toLowerCase();
        return (
          item.title?.toLowerCase().includes(term) ||
          item.artistName?.toLowerCase?.().includes(term) ||
          item.artist?.name?.toLowerCase?.().includes(term) ||
          item.artist?.toLowerCase?.().includes(term) ||
          item.uploadedBy?.username?.toLowerCase?.().includes(term) ||
          item.uploadedBy?.toLowerCase?.().includes(term)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'Newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
        if (sortBy === 'Oldest') return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
        if (sortBy === 'Name') return (a.title || '').localeCompare(b.title || '');
        return 0;
      });
  }, [mediaData, searchTerm, sortBy]);

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#FF725E] to-[#FF9B8A] flex items-center justify-center shadow-lg shadow-[#FF725E]/25 shrink-0">
            {activeTab === 'users' ? (
              <Users className="w-5 h-5 text-white" />
            ) : (
              <CheckSquare className="w-5 h-5 text-white" />
            )}
          </div>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white">
              {activeTab === 'reviews' ? 'Content Reviews & Approvals' : 'Registered Users Directory'}
            </h1>
            <p className="text-gray-400 text-sm mt-0.5">
              {activeTab === 'reviews'
                ? 'Inspect submitted audio, video, and podcast uploads before publishing to the catalog.'
                : 'Search, inspect, verify, manage roles, audit orders/memberships, and moderate user accounts.'}
            </p>
          </div>
        </div>

        {/* Modern Pill Switcher */}
        <div className="inline-flex p-1 rounded-2xl bg-[#0B0E14] border border-gray-800 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => handleSelectTab('reviews')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
              activeTab === 'reviews'
                ? 'bg-[#FF725E] text-white shadow-md shadow-[#FF725E]/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <CheckSquare className="w-3.5 h-3.5" />
            <span>Content Reviews</span>
          </button>
          <button
            type="button"
            onClick={() => handleSelectTab('users')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
              activeTab === 'users'
                ? 'bg-[#FF725E] text-white shadow-md shadow-[#FF725E]/20'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Registered Users</span>
          </button>
        </div>
      </div>

      {/* Registered Users Panel */}
      {activeTab === 'users' && <RegisteredUsersPanel />}

      {/* Content Reviews Panel */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search submission title or artist..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#06080C] border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#06080C] border border-gray-800 rounded-xl px-3.5 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
              >
                <option value="all">Status: All</option>
                <option value="pending">Status: Pending</option>
                <option value="approved">Status: Approved</option>
                <option value="changes_requested">Status: Changes</option>
                <option value="rejected">Status: Rejected</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="bg-[#06080C] border border-gray-800 rounded-xl px-3.5 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
              >
                <option value="Newest">Sort: Newest</option>
                <option value="Oldest">Sort: Oldest</option>
                <option value="Name">Sort: Name</option>
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B0E14] border border-gray-800/90 overflow-hidden">
            {isMediaLoading ? (
              <div className="p-12 text-center">
                <Loader />
              </div>
            ) : mediaError ? (
              <div className="p-10 text-center text-sm text-rose-400">
                Failed to load media reviews: {mediaError.data?.message || mediaError.message || 'Error'}
              </div>
            ) : filteredMedia.length === 0 ? (
              <div className="p-12 text-center text-sm text-gray-400">
                No media submissions found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#111520] text-gray-400 uppercase text-[11px] border-b border-gray-800">
                    <tr>
                      <th className="py-3.5 px-4">Content</th>
                      <th className="py-3.5 px-3">Type</th>
                      <th className="py-3.5 px-3">Transcoding</th>
                      <th className="py-3.5 px-3">Review Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/70">
                    {filteredMedia.map((item) => {
                      const statusKey = (item.reviewStatus || 'pending').toLowerCase();
                      const statusClass = STATUS_BADGE[statusKey] || 'bg-gray-800 text-gray-300 border-gray-700';
                      return (
                        <tr key={item._id} className="hover:bg-[#131926] transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <div
                                onClick={() => setPreviewMediaId(item._id)}
                                className="relative group cursor-pointer flex-shrink-0 w-11 h-11 bg-gray-900 rounded-xl overflow-hidden border border-gray-800 flex items-center justify-center"
                                title="Click to play & inspect"
                              >
                                {item.thumbnailUrl ? (
                                  <img
                                    src={item.thumbnailUrl}
                                    alt={item.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    onError={(e) => {
                                      e.currentTarget.onerror = null;
                                      e.currentTarget.src =
                                        "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 24 24' fill='%23FF725E'><path d='M8 5v14l11-7z'/></svg>";
                                    }}
                                  />
                                ) : (
                                  <Play className="w-4 h-4 text-[#FF725E] fill-current ml-0.5" />
                                )}
                                <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                  <Play className="w-4 h-4 text-white fill-current" />
                                </div>
                              </div>
                              <div className="min-w-0">
                                <div
                                  onClick={() => setPreviewMediaId(item._id)}
                                  className="text-white font-semibold truncate cursor-pointer hover:text-[#FF725E] transition-colors"
                                  title={item.title}
                                >
                                  {item.title}
                                </div>
                                <div className="text-[11px] text-gray-400 truncate">
                                  {item.duration ? `${formatWatchDuration(item.duration)} · ` : ''}
                                  {item.genres?.join?.(', ') || 'General'}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 capitalize text-gray-300">{item.type || 'media'}</td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                item.transcodingStatus === 'completed'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                              }`}
                            >
                              {item.transcodingStatus || 'pending'}
                            </span>
                          </td>
                          <td className="py-3.5 px-3">
                            <span
                              className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize border ${statusClass}`}
                            >
                              {statusKey.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setPreviewMediaId(item._id)}
                                title="Play & Inspect Media Stream"
                                className="px-2.5 py-1.5 bg-gray-900 hover:bg-[#FF725E] border border-gray-700 hover:border-[#FF725E] text-white rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-colors"
                              >
                                <Play className="w-3 h-3 fill-current" />
                                <span>Preview</span>
                              </button>
                              {item.reviewStatus === 'pending' ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => handleApprove(item)}
                                    disabled={isReviewing}
                                    title="Approve"
                                    className="w-7 h-7 bg-emerald-600 hover:bg-emerald-500 rounded-lg flex items-center justify-center transition-colors"
                                  >
                                    <Check className="w-4 h-4 text-white" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleReject(item)}
                                    disabled={isReviewing}
                                    title="Reject / Changes"
                                    className="w-7 h-7 bg-rose-600 hover:bg-rose-500 rounded-lg flex items-center justify-center transition-colors"
                                  >
                                    <X className="w-4 h-4 text-white" />
                                  </button>
                                </>
                              ) : (
                                <span className="text-[11px] text-gray-500">Reviewed</span>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content Rejection Modal */}
      <ConfirmationModal
        isOpen={Boolean(rejectModalItem)}
        onClose={() => !isReviewing && setRejectModalItem(null)}
        onConfirm={confirmReject}
        title="Reject Content Submission"
        itemName={rejectModalItem?.title}
        message="Please provide a feedback note explaining why this content is being rejected or needs revision. This note will be recorded in the editorial audit trail."
        confirmText="Reject Content"
        cancelText="Cancel"
        variant="danger"
        isLoading={isReviewing}
        showInput={true}
        inputLabel="Rejection / Revision Reason"
        inputPlaceholder="e.g. Inappropriate content, low audio quality, missing copyright rights..."
        inputValue={rejectReason}
        onInputChange={setRejectReason}
        inputRequired={true}
      />

      {/* Media Playback Preview Modal */}
      <MediaPreviewModal
        isOpen={Boolean(previewMediaId)}
        mediaId={previewMediaId}
        onClose={() => setPreviewMediaId(null)}
      />
    </div>
  );
}
