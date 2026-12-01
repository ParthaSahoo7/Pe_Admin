import React, { useState } from "react";
import {
  useGetAdminMediaQuery,
  useRestoreAdminMediaMutation,
  useDeleteAdminMediaMutation,
} from "../store/features/adminApi";
import { toast } from "react-toastify";
import Loader from "./Loader";
import ConfirmationModal from "./ConfirmationModal";
import MediaPreviewModal from "./MediaPreviewModal";
import { formatWatchDuration } from "../utils/formatDuration";
import {
  Archive as ArchiveIcon,
  RotateCcw,
  Trash2,
  Play,
  Clock,
  AlertTriangle,
  FolderArchive,
  Info,
} from "lucide-react";

const formatThumbnailUrl = (url) => {
  if (!url) return "";
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return url;
  }
};

const THUMBNAIL_FALLBACK =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='144' height='80' viewBox='0 0 144 80'><rect width='100%' height='100%' fill='%231f2937'/><path d='M60 25v30l24-15z' fill='%23FF725E'/></svg>";

export default function Archive({ onTabChange }) {
  const {
    data: mediaResponse,
    isLoading,
    error,
    refetch,
  } = useGetAdminMediaQuery({ isDeleted: "true" });

  const [restoreMedia, { isLoading: isRestoring }] = useRestoreAdminMediaMutation();
  const [deleteMedia, { isLoading: isDeleting }] = useDeleteAdminMediaMutation();

  const [purgeTarget, setPurgeTarget] = useState(null); // { id, title } | null
  const [previewMediaId, setPreviewMediaId] = useState(null);

  const archivedItems = Array.isArray(mediaResponse?.data || mediaResponse)
    ? (mediaResponse?.data || mediaResponse)
    : [];

  const handleRestore = async (item) => {
    try {
      await restoreMedia(item._id).unwrap();
      toast.success(`"${item.title}" has been restored to your active media library!`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to restore media");
    }
  };

  const confirmPurge = async () => {
    if (!purgeTarget) return;
    try {
      await deleteMedia({ id: purgeTarget.id, permanent: true }).unwrap();
      toast.success(`"${purgeTarget.title}" permanently purged from storage.`);
      setPurgeTarget(null);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to permanently purge media");
    }
  };

  return (
    <div className="bg-black text-white p-4 sm:p-6 min-h-screen font-inter">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <FolderArchive className="w-5 h-5" />
            </span>
            <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">
              Media Archive & Trash
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Archived content is hidden from consumer apps and search feeds. You can preview, restore, or permanently purge files.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-4 sm:gap-8 mb-6 sm:mb-8 border-b border-gray-800">
        <button
          onClick={() => onTabChange("Upload")}
          className="px-1 py-3 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-white transition-colors"
        >
          Upload New
        </button>
        <button
          onClick={() => onTabChange("Uploaded Contents")}
          className="px-1 py-3 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-white transition-colors"
        >
          Uploaded Contents
        </button>
        <button
          onClick={() => onTabChange("Drafts")}
          className="px-1 py-3 text-xs sm:text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-white transition-colors"
        >
          Drafts
        </button>
        <button
          onClick={() => onTabChange("Archive")}
          className="px-1 py-3 text-xs sm:text-sm font-semibold border-b-2 border-[#FF725E] text-white flex items-center gap-1.5"
        >
          <ArchiveIcon className="w-4 h-4 text-[#FF725E]" />
          <span>Archive ({archivedItems.length})</span>
        </button>
      </div>

      {/* Notice Banner */}
      <div className="mb-6 p-4 rounded-xl bg-gray-900/80 border border-gray-800 flex items-start gap-3">
        <Info className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-gray-300 leading-relaxed">
          <p className="font-semibold text-white mb-0.5">How the Archive Works</p>
          <span>
            When you delete an item from Uploaded Contents or Drafts, it is moved to this secure archive folder. It will not appear in the Music Collision Radio client or search results. Click <strong>Restore</strong> to return it to your live library, or <strong>Permanently Delete</strong> to wipe it from AWS S3 and database records.
          </span>
        </div>
      </div>

      {/* Content List */}
      {isLoading ? (
        <div className="py-24 text-center">
          <Loader />
        </div>
      ) : error ? (
        <div className="p-6 bg-red-900/20 border border-red-800 rounded-xl text-red-400 text-sm">
          Failed to load archive: {error?.data?.message || error?.message || "Unknown error"}
        </div>
      ) : archivedItems.length === 0 ? (
        <div className="py-20 text-center bg-gray-900/40 rounded-2xl border border-gray-800 flex flex-col items-center justify-center p-6">
          <div className="w-16 h-16 rounded-2xl bg-gray-800/80 border border-gray-700/60 flex items-center justify-center text-gray-400 mb-3 shadow-inner">
            <ArchiveIcon className="w-8 h-8" />
          </div>
          <h3 className="text-base font-bold font-lexend text-white mb-1">Archive is Empty</h3>
          <p className="text-xs sm:text-sm text-gray-400 max-w-md">
            No media has been deleted yet. When you delete items from Uploaded Contents or Drafts, they will safely be archived here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {archivedItems.map((item) => (
            <div
              key={item._id}
              className="flex flex-col sm:flex-row sm:items-center sm:justify-between bg-gray-900/90 border border-gray-800 rounded-2xl p-4 gap-4 hover:border-gray-700 transition-colors"
            >
              <div className="flex items-center space-x-4 min-w-0">
                {/* Thumbnail with Click-to-Play Overlay */}
                <div
                  onClick={() => setPreviewMediaId(item._id)}
                  title="Preview archived media"
                  className="relative group cursor-pointer w-24 h-16 sm:w-32 sm:h-20 bg-gray-800 rounded-xl overflow-hidden flex items-center justify-center flex-shrink-0 border border-gray-800 shadow-md"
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
                    <Clock className="w-6 h-6 text-gray-500" />
                  )}
                  <div className="absolute inset-0 bg-black/50 group-hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-8 h-8 rounded-full bg-[#FF725E] flex items-center justify-center text-white shadow-lg transform group-hover:scale-110 transition-transform">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3
                      onClick={() => setPreviewMediaId(item._id)}
                      className="text-white text-base sm:text-lg font-semibold font-lexend truncate cursor-pointer hover:text-[#FF725E] transition-colors"
                    >
                      {item.title}
                    </h3>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 font-semibold tracking-wider uppercase">
                      Archived
                    </span>
                  </div>

                  <p className="text-gray-400 text-xs mt-1">
                    <span className="capitalize">{item.type}</span>
                    {item.duration ? ` · ${formatWatchDuration(item.duration)}` : ""}
                    {item.deletedAt && (
                      <span className="text-amber-400/90 ml-1">
                        · Archived: {new Date(item.deletedAt).toLocaleDateString()}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Play / Preview Button */}
                <button
                  onClick={() => setPreviewMediaId(item._id)}
                  title="Preview media"
                  className="bg-[#4B4B4B] hover:bg-[#FF725E] text-white px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Play</span>
                </button>

                {/* Restore Button */}
                <button
                  onClick={() => handleRestore(item)}
                  disabled={isRestoring}
                  title="Restore to active library"
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm shadow-emerald-950/40 disabled:opacity-50"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Restore</span>
                </button>

                {/* Permanently Delete Button */}
                <button
                  onClick={() => setPurgeTarget({ id: item._id, title: item.title })}
                  disabled={isDeleting}
                  title="Permanently Purge"
                  className="bg-rose-900/30 hover:bg-rose-900/60 text-rose-300 border border-rose-800/80 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Purge</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Permanent Purge Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(purgeTarget)}
        onClose={() => !isDeleting && setPurgeTarget(null)}
        onConfirm={confirmPurge}
        title="Permanently Delete Media"
        itemName={purgeTarget?.title}
        message="Are you sure you want to permanently delete this media from the archive? This will permanently delete the MongoDB document and all video/audio chunks and thumbnails from AWS S3. This action CANNOT be undone."
        confirmText="Yes, Permanently Purge"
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
