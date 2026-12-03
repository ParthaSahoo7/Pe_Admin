import React, { useState } from 'react';
import { Star, Eye, EyeOff, Trash2, MessageSquare, Search, CheckCircle } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetAdminReviewsQuery,
  useModerateAdminReviewMutation,
  useDeleteAdminReviewMutation,
} from '../../store/features/adminApi';
import Loader from '../Loader';
import ConfirmationModal from '../ConfirmationModal';

export default function ReviewModerationPanel() {
  const [filter, setFilter] = useState('all'); // 'all' | 'visible' | 'hidden'
  const [search, setSearch] = useState('');
  const [replyTargetId, setReplyTargetId] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [deleteId, setDeleteId] = useState('');

  const { data: reviews = [], isLoading, error } = useGetAdminReviewsQuery({ filter, search });
  const [moderateReview, { isLoading: isModerating }] = useModerateAdminReviewMutation();
  const [deleteReview, { isLoading: isDeleting }] = useDeleteAdminReviewMutation();

  const handleToggleHidden = async (rev) => {
    try {
      await moderateReview({
        id: rev._id,
        isHidden: !rev.isHidden,
      }).unwrap();
      toast.success(rev.isHidden ? 'Review restored to public storefront.' : 'Review hidden from storefront.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update review visibility');
    }
  };

  const handleSaveReply = async (rev) => {
    try {
      await moderateReview({
        id: rev._id,
        adminReply: replyDraft.trim(),
      }).unwrap();
      toast.success('Official store reply saved.');
      setReplyTargetId('');
      setReplyDraft('');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save store reply');
    }
  };

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      await deleteReview(deleteId).unwrap();
      toast.success('Review deleted and product rating recalculated.');
      setDeleteId('');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete review');
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1 min-w-0 max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search reviews by customer, comment, or store reply..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder:text-gray-500 focus:outline-none focus:border-[#FF725E]"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { key: 'all', label: 'All Reviews' },
            { key: 'visible', label: 'Public' },
            { key: 'hidden', label: 'Hidden' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                filter === tab.key
                  ? 'bg-[#FF725E] text-white'
                  : 'bg-gray-900 text-gray-400 hover:text-white border border-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="p-16 text-center">
          <Loader />
        </div>
      ) : error ? (
        <div className="p-6 rounded-2xl bg-rose-950/20 border border-rose-800/40 text-rose-300 text-xs">
          Failed to load product reviews: {error?.data?.message || error.message}
        </div>
      ) : reviews.length === 0 ? (
        <div className="p-12 text-center bg-gray-950 border border-gray-800 rounded-2xl text-gray-400 text-sm">
          No reviews match your current filter.
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => {
            const isReplying = replyTargetId === rev._id;
            return (
              <div
                key={rev._id}
                className={`p-4 rounded-2xl border transition-colors ${
                  rev.isHidden
                    ? 'bg-gray-950/50 border-rose-900/40 opacity-80'
                    : 'bg-gray-950 border-gray-800'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-white">
                        {rev.productId?.name || 'Merchandise Product'}
                      </span>
                      <span className="text-xs text-gray-400">by {rev.userName || 'Music Fan'}</span>
                      {rev.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[10px] font-semibold">
                          <CheckCircle className="w-3 h-3" />
                          Verified
                        </span>
                      )}
                      {rev.isHidden && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[10px] font-semibold">
                          Hidden from Storefront
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1 text-amber-400">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < (rev.rating || 0) ? 'fill-amber-400 text-amber-400' : 'text-gray-700'
                          }`}
                        />
                      ))}
                      <span className="text-[11px] text-gray-500 ml-2">
                        {rev.createdAt ? new Date(rev.createdAt).toLocaleString() : ''}
                      </span>
                    </div>

                    <p className="text-xs text-gray-200 leading-relaxed">{rev.comment}</p>

                    {rev.adminReply && !isReplying && (
                      <div className="mt-2 p-2.5 rounded-xl bg-gray-900/80 border border-gray-800 text-xs">
                        <span className="text-[#FF725E] font-semibold">Official Reply: </span>
                        <span className="text-gray-300">{rev.adminReply}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setReplyTargetId(isReplying ? '' : rev._id);
                        setReplyDraft(rev.adminReply || '');
                      }}
                      className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white flex items-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-[#FF725E]" />
                      <span>{rev.adminReply ? 'Edit Reply' : 'Reply'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isModerating}
                      onClick={() => handleToggleHidden(rev)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                        rev.isHidden
                          ? 'bg-emerald-950/40 border-emerald-800/50 text-emerald-300'
                          : 'bg-gray-900 border-gray-800 text-amber-300 hover:bg-gray-800'
                      }`}
                    >
                      {rev.isHidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      <span>{rev.isHidden ? 'Restore' : 'Hide'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteId(rev._id)}
                      className="p-1.5 rounded-lg bg-gray-900 hover:bg-rose-950/40 border border-gray-800 text-gray-400 hover:text-rose-400"
                      title="Delete Review"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {isReplying && (
                  <div className="mt-3 pt-3 border-t border-gray-800 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="Write official store response..."
                      value={replyDraft}
                      onChange={(e) => setReplyDraft(e.target.value)}
                      className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setReplyTargetId('')}
                        className="px-3 py-2 rounded-xl bg-gray-900 text-xs text-gray-400"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={isModerating}
                        onClick={() => handleSaveReply(rev)}
                        className="px-4 py-2 rounded-xl bg-[#FF725E] text-xs font-semibold text-white"
                      >
                        Save Reply
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(deleteId)}
        onClose={() => !isDeleting && setDeleteId('')}
        onConfirm={confirmDelete}
        title="Delete Product Review"
        message="Permanently delete this review and recalculate the product's average rating?"
        confirmText="Delete Review"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
