import React, { useState } from 'react';
import {
  useGetAdminMediaQuery,
  useDeleteAdminMediaMutation,
  useUpdateAdminMediaMutation,
  useRetryTranscodeMediaMutation,
} from '../store/features/adminApi';
import { toast } from 'react-toastify';
import Edit from '../assets/edit1.png';
import Delete from '../assets/delete.png';
import Loader from './Loader';
import ConfirmationModal from './ConfirmationModal';
import MediaPreviewModal from './MediaPreviewModal';
import { FileText, Send, Clock, CheckCircle2, Play, RefreshCw } from 'lucide-react';

const formatThumbnailUrl = (url) => {
  if (!url) return '';
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return url;
  }
};

const THUMBNAIL_FALLBACK = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='144' height='80' viewBox='0 0 144 80'><rect width='100%' height='100%' fill='%231f2937'/><path d='M60 25v30l24-15z' fill='%23FF725E'/></svg>";

export default function Draft({ onTabChange }) {
  const { data: mediaList, isLoading, error } = useGetAdminMediaQuery();
  const [deleteAdminMedia] = useDeleteAdminMediaMutation();
  const [updateAdminMedia, { isLoading: isSubmitting }] = useUpdateAdminMediaMutation();
  const [retryTranscodeMedia] = useRetryTranscodeMediaMutation();
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewMediaId, setPreviewMediaId] = useState(null);
  const [retryingIds, setRetryingIds] = useState(new Set());

  const allMedia = Array.isArray(mediaList) ? mediaList : [];
  // Drafts are active unpublished items or in editorial revision, excluding soft-deleted items
  const drafts = allMedia.filter(
    (item) => !item.isDeleted && (item.reviewStatus === 'draft' || item.reviewStatus === 'changes_requested' || (!item.isPublished && item.isActive !== false))
  );

  const handleEdit = (id) => {
    onTabChange('Edit', id);
  };

  const handleDelete = (id, title) => {
    setDeleteTarget({ id, title: title || 'Untitled Draft' });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteAdminMedia(deleteTarget.id).unwrap();
      toast.success(`"${deleteTarget.title}" draft removed successfully`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete draft');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSubmitForReview = async (item) => {
    try {
      await updateAdminMedia({
        id: item._id,
        isPublished: false,
        isActive: true,
      }).unwrap();
      toast.success(`"${item.title}" submitted for review!`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit draft');
    }
  };

  const handleRetryTranscode = async (item) => {
    setRetryingIds((prev) => new Set(prev).add(item._id));
    try {
      await retryTranscodeMedia(item._id).unwrap();
      toast.success(`Transcoding restarted for "${item.title}". AWS MediaConvert job queued.`);
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to retry transcoding');
    } finally {
      setRetryingIds((prev) => {
        const next = new Set(prev);
        next.delete(item._id);
        return next;
      });
    }
  };

  return (
    <div className="bg-black text-white p-6 font-inter min-h-screen">
      {/* Header */}
      <div className="flex items-center mb-6">
        <button onClick={() => onTabChange('Upload')} className="mr-4 text-gray-400 hover:text-white">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-xl font-medium font-lexend">Media - Drafts</h1>
      </div>

      {/* Tabs */}
      <div className="flex mb-8 border-b border-gray-700">
        <button
          onClick={() => onTabChange('Upload')}
          className="px-0 py-3 text-sm font-medium mr-8 border-b-2 border-transparent text-gray-400 hover:text-white transition-colors"
        >
          Upload
        </button>
        <button
          onClick={() => onTabChange('Uploaded Contents')}
          className="px-0 py-3 text-sm font-medium mr-8 border-b-2 border-transparent text-gray-400 hover:text-white transition-colors"
        >
          Uploaded Contents
        </button>
        <button className="px-0 py-3 text-sm font-medium mr-8 border-b-2 border-[#FF725E] text-white">
          Drafts
        </button>
        <button
          onClick={() => onTabChange('Archive')}
          className="px-0 py-3 text-sm font-medium border-b-2 border-transparent text-gray-400 hover:text-white transition-colors"
        >
          Archive
        </button>
      </div>

      {/* Draft List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="p-12 text-center"><Loader /></div>
        ) : error ? (
          <div className="p-6 bg-red-900/20 border border-red-800 rounded-xl text-red-400 text-sm">
            Failed to load drafts: {error.message || 'Error'}
          </div>
        ) : drafts.length === 0 ? (
          <div className="p-12 text-center text-gray-400 bg-gray-900 rounded-2xl border border-gray-800">
            <FileText className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="text-base font-medium text-white mb-1">No Drafts Available</p>
            <p className="text-sm text-gray-400">All uploaded media titles are either in review or published.</p>
          </div>
        ) : (
          drafts.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-gray-900 border border-gray-800 rounded-xl p-4 gap-4"
            >
              <div className="flex items-center space-x-4">
                {/* Clickable Thumbnail with Play Overlay */}
                <div
                  onClick={() => setPreviewMediaId(item._id)}
                  title="Click to preview & play draft"
                  className="relative group cursor-pointer w-24 h-16 sm:w-28 sm:h-20 bg-gray-800 rounded-lg overflow-hidden flex items-center justify-center flex-shrink-0 border border-gray-700"
                >
                  {item.thumbnailUrl ? (
                    <img
                      src={formatThumbnailUrl(item.thumbnailUrl)}
                      alt={item.title}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = THUMBNAIL_FALLBACK;
                      }}
                      className="w-full h-full object-cover transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <Clock className="w-6 h-6 text-[#FF725E]" />
                  )}
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-7 h-7 rounded-full bg-[#FF725E] flex items-center justify-center text-white shadow-lg transform group-hover:scale-110 transition-transform">
                      <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>

                <div>
                  <h3
                    onClick={() => setPreviewMediaId(item._id)}
                    className="text-white text-base font-semibold font-lexend cursor-pointer hover:text-[#FF725E] transition-colors"
                  >
                    {item.title || 'Untitled Draft'}
                  </h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-gray-400 capitalize">{item.type || 'media'}</span>
                    <span className="text-xs text-gray-500">•</span>
                    <span className="text-xs px-2 py-0.5 rounded bg-yellow-900/40 text-yellow-300 border border-yellow-800 capitalize">
                      {item.reviewStatus || 'draft'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* Play / Preview Button */}
                <button
                  onClick={() => setPreviewMediaId(item._id)}
                  title="Preview & Play Media"
                  className="bg-[#4B4B4B] hover:bg-[#FF725E] text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play</span>
                </button>
                {/* Retry Transcoding Button if failed/stuck */}
                {(item.transcodingStatus === 'failed' || item.transcodingStatus === 'processing') && (
                  <button
                    onClick={() => handleRetryTranscode(item)}
                    disabled={retryingIds.has(item._id)}
                    title="Retry transcoding job"
                    className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${retryingIds.has(item._id) ? 'animate-spin' : ''}`} />
                    <span>{retryingIds.has(item._id) ? 'Retrying...' : 'Retry Transcode'}</span>
                  </button>
                )}
                <button
                  onClick={() => handleEdit(item._id)}
                  className="bg-[#4B4B4B] hover:bg-gray-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <img src={Edit} alt="Edit" className="w-3.5 h-3.5" />
                  <span>Continue Edit</span>
                </button>
                <button
                  onClick={() => handleSubmitForReview(item)}
                  disabled={isSubmitting}
                  className="bg-[#FF725E] hover:bg-[#e05f4c] text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Submit</span>
                </button>
                <button
                  onClick={() => handleDelete(item._id, item.title)}
                  className="bg-red-900/30 hover:bg-red-900/60 text-red-300 border border-red-800 px-2.5 py-1.5 rounded-lg text-xs transition-colors"
                  title="Delete Draft"
                >
                  <img src={Delete} alt="Delete" className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Delete Draft Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Draft Content"
        itemName={deleteTarget?.title}
        message="Are you sure you want to permanently delete this draft? Any uploaded files and draft metadata will be permanently removed."
        confirmText="Yes, Delete Draft"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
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