import { useState, useEffect, useMemo, useRef } from 'react';
import axios from 'axios';
import { useDispatch } from 'react-redux';
import {
  ArrowLeft,
  Save,
  Sparkles,
  UploadCloud,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Play,
  Music,
  Lock,
  Download,
  Search,
  CheckCircle2,
  ShieldCheck,
  Undo2,
  Send,
  AlertCircle,
  Disc3,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../Loader';
import ConfirmationModal from '../ConfirmationModal';
import { formatClockDuration } from '../../utils/formatDuration';
import {
  adminApi,
  useGetStudioAlbumByIdQuery,
  useGetAlbumCoverPresignedUrlMutation,
  useUpdateStudioAlbumMutation,
  useAddTracksToAlbumMutation,
  useReorderAlbumTracksMutation,
  useRemoveTrackFromAlbumMutation,
  useSubmitStudioAlbumMutation,
  useWithdrawStudioAlbumMutation,
  useDeleteStudioAlbumMutation,
} from '../../store/features/adminApi';
import {
  ALBUM_TYPE_OPTIONS,
  formatAlbumType,
  getAlbumTypeBadgeClass,
  getReviewStatusMeta,
  toDateInputValue,
  formatCoverUrl,
  validateImageFile,
} from './albumConstants';
import AlbumTrackUploadForm from './AlbumTrackUploadForm';
import ImageCropperModal from '../ImageCropperModal';

export default function AlbumBuilderPanel({
  albumId,
  onBack,
  onPreviewMedia,
  onOpenReview,
}) {
  const dispatch = useDispatch();
  const coverInputRef = useRef(null);
  const [pendingCoverCrop, setPendingCoverCrop] = useState(null);

  const { data, isLoading, error, refetch } = useGetStudioAlbumByIdQuery(albumId, {
    skip: !albumId,
  });
  const [getCoverPresignedUrl] = useGetAlbumCoverPresignedUrlMutation();
  const [updateAlbum, { isLoading: isSaving }] = useUpdateStudioAlbumMutation();
  const [addTracks, { isLoading: isAttaching }] = useAddTracksToAlbumMutation();
  const [reorderTracks, { isLoading: isReordering }] = useReorderAlbumTracksMutation();
  const [removeTrack, { isLoading: isRemoving }] = useRemoveTrackFromAlbumMutation();
  const [submitAlbum, { isLoading: isSubmitting }] = useSubmitStudioAlbumMutation();
  const [withdrawAlbum, { isLoading: isWithdrawing }] = useWithdrawStudioAlbumMutation();
  const [deleteAlbum, { isLoading: isDeleting }] = useDeleteStudioAlbumMutation();

  const album = data?.album || null;
  const tracks = useMemo(() => (Array.isArray(data?.tracks) ? data.tracks : []), [data]);
  const availableTracks = useMemo(
    () => (Array.isArray(data?.availableTracks) ? data.availableTracks : []),
    [data]
  );
  const artists = useMemo(() => (Array.isArray(data?.artists) ? data.artists : []), [data]);

  const [metaForm, setMetaForm] = useState({
    title: '',
    albumType: 'album',
    artistId: '',
    coverUrl: '',
    releaseDate: '',
    label: '',
    copyright: '',
    genresText: '',
    description: '',
  });
  const [coverUploading, setCoverUploading] = useState(false);

  // Add music mode: 'attach' | 'upload'
  const [addMode, setAddMode] = useState('attach');
  const [trackSearch, setTrackSearch] = useState('');
  const [selectedAttachIds, setSelectedAttachIds] = useState([]);
  const [attachDiscNumber, setAttachDiscNumber] = useState(1);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  useEffect(() => {
    if (!album) return;
    setMetaForm({
      title: album.title || '',
      albumType: album.albumType || 'album',
      artistId: album.artist?._id || album.artist || '',
      coverUrl: album.coverUrl || '',
      releaseDate: toDateInputValue(album.releaseDate),
      label: album.label || '',
      copyright: album.copyright || '',
      genresText: Array.isArray(album.genres) ? album.genres.join(', ') : '',
      description: album.description || '',
    });
  }, [album]);

  const filteredAvailableTracks = useMemo(() => {
    const q = trackSearch.trim().toLowerCase();
    return availableTracks.filter((t) => {
      if (!q) return true;
      return (
        t.title?.toLowerCase().includes(q) ||
        t.artist?.name?.toLowerCase().includes(q) ||
        t.artistName?.toLowerCase().includes(q) ||
        t.name?.toLowerCase().includes(q) ||
        t.genres?.some?.((g) => g.toLowerCase().includes(q))
      );
    });
  }, [availableTracks, trackSearch]);

  const selectedArtistObj = useMemo(() => {
    if (!metaForm.artistId) return album?.artist && typeof album.artist === 'object' ? album.artist : null;
    return artists.find((a) => a._id === metaForm.artistId) || null;
  }, [metaForm.artistId, artists, album]);

  const inheritedAccess = useMemo(() => {
    const hasPremium = tracks.some((t) => Boolean(t.isPremium));
    const allPremium = tracks.length > 0 && tracks.every((t) => Boolean(t.isPremium));
    const hasDownloadable = tracks.some((t) => t.downloadEnabled !== false);
    const totalSeconds = tracks.reduce((acc, t) => acc + (Number(t.duration) || 0), 0);
    return { hasPremium, allPremium, hasDownloadable, totalSeconds };
  }, [tracks]);

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const err = validateImageFile(file);
    if (err) {
      toast.error(err);
      if (coverInputRef.current) coverInputRef.current.value = '';
      return;
    }
    setPendingCoverCrop(file);
    if (coverInputRef.current) coverInputRef.current.value = '';
  };

  const uploadCroppedAlbumCover = async (file) => {
    if (!file) return;
    setCoverUploading(true);
    try {
      const presigned = await getCoverPresignedUrl({
        filename: file.name,
        contentType: file.type || 'image/jpeg',
      }).unwrap();
      if (!presigned?.presignedUrl || !presigned?.publicUrl) {
        throw new Error('Failed to get album artwork S3 upload URL.');
      }
      await axios.put(presigned.presignedUrl, file, {
        headers: { 'Content-Type': file.type || 'image/jpeg' },
      });
      setMetaForm((prev) => ({ ...prev, coverUrl: presigned.publicUrl }));
      toast.success('Cover artwork uploaded! Click Save Metadata to persist.');
    } catch (uploadErr) {
      toast.error(uploadErr?.data?.message || uploadErr?.message || 'Cover upload failed');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleSaveMeta = async (e) => {
    e?.preventDefault?.();
    if (!metaForm.title.trim()) {
      toast.error('Release title is required.');
      return;
    }
    const genres = metaForm.genresText
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    try {
      await updateAlbum({
        id: albumId,
        title: metaForm.title.trim(),
        albumType: metaForm.albumType,
        artistId: metaForm.artistId || undefined,
        coverUrl: metaForm.coverUrl.trim(),
        releaseDate: metaForm.releaseDate || undefined,
        label: metaForm.label.trim(),
        copyright: metaForm.copyright.trim(),
        description: metaForm.description.trim(),
        genres,
      }).unwrap();
      toast.success('Album metadata saved.');
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to save album metadata');
    }
  };

  const handleAttachSelected = async () => {
    if (!selectedAttachIds.length) {
      toast.info('Select one or more tracks to attach.');
      return;
    }
    try {
      await addTracks({
        id: albumId,
        mediaIds: selectedAttachIds,
        discNumber: Math.max(1, Number(attachDiscNumber) || 1),
      }).unwrap();
      toast.success(
        `Attached ${selectedAttachIds.length} track${selectedAttachIds.length > 1 ? 's' : ''} to release.`
      );
      setSelectedAttachIds([]);
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to attach tracks');
    }
  };

  const handleMoveTrack = async (index, delta) => {
    const targetIdx = index + delta;
    if (targetIdx < 0 || targetIdx >= tracks.length) return;
    const reordered = [...tracks];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIdx, 0, moved);

    const payload = reordered.map((t, idx) => ({
      mediaId: t._id,
      discNumber: Number(t.discNumber) || 1,
      trackNumber: idx + 1,
    }));

    try {
      await reorderTracks({ id: albumId, tracks: payload }).unwrap();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to reorder tracks');
    }
  };

  const handleDetachTrack = async (track) => {
    try {
      await removeTrack({ id: albumId, mediaId: track._id }).unwrap();
      toast.info(`Removed "${track.title}" from this release.`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to remove track from album');
    }
  };

  const handlePublish = async (publishNow = true) => {
    if (!tracks.length) {
      toast.error('Attach or upload at least one track before submitting or publishing.');
      return;
    }
    try {
      await submitAlbum({ id: albumId, publishNow }).unwrap();
      toast.success(publishNow ? 'Release approved and published live!' : 'Release submitted for review.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit release');
    }
  };

  const handleWithdraw = async () => {
    try {
      await withdrawAlbum(albumId).unwrap();
      toast.info('Release withdrawn back to Draft.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to withdraw release');
    }
  };

  const handleConfirmDelete = async () => {
    try {
      await deleteAlbum(albumId).unwrap();
      toast.success(`"${album?.title || 'Release'}" deleted. Tracks were unlinked.`);
      setConfirmDeleteOpen(false);
      onBack?.();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete release');
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader />
      </div>
    );
  }

  if (error || !album) {
    return (
      <div className="p-6 bg-gray-900 border border-gray-800 rounded-2xl space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-gray-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Releases</span>
        </button>
        <p className="text-red-400 text-sm">
          {error?.data?.message || 'Unable to load album builder details.'}
        </p>
      </div>
    );
  }

  const statusMeta = getReviewStatusMeta(album.reviewStatus);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-gray-900 border border-gray-800 rounded-2xl p-4 sm:p-5">
        <div className="flex items-start sm:items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors shrink-0"
            title="Back to Releases"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold font-lexend text-white truncate">
                {album.title}
              </h2>
              <span
                className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase border ${getAlbumTypeBadgeClass(
                  album.albumType
                )}`}
              >
                {formatAlbumType(album.albumType)}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${statusMeta.cls}`}>
                {statusMeta.label}
              </span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'} •{' '}
              {formatClockDuration(inheritedAccess.totalSeconds)} •{' '}
              {selectedArtistObj?.name || 'Various Artists'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenReview?.(album)}
            className="px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
            <span>Review &amp; Track Access</span>
          </button>

          {album.reviewStatus !== 'approved' && (
            <button
              type="button"
              onClick={() => handlePublish(true)}
              disabled={isSubmitting || tracks.length === 0}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-45 text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Publishing...' : 'Publish Live'}</span>
            </button>
          )}

          {album.reviewStatus === 'draft' && (
            <button
              type="button"
              onClick={() => handlePublish(false)}
              disabled={isSubmitting || tracks.length === 0}
              className="px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/30 disabled:opacity-45 text-xs font-semibold text-amber-200 inline-flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Queue for Review</span>
            </button>
          )}

          {album.reviewStatus === 'pending' && (
            <button
              type="button"
              onClick={handleWithdraw}
              disabled={isWithdrawing}
              className="px-3.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-200 inline-flex items-center gap-1.5"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Withdraw Draft</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="px-3 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-xs font-semibold text-red-300 inline-flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {album.reviewNote && (album.reviewStatus === 'changes_requested' || album.reviewStatus === 'rejected') && (
        <div className="p-3.5 rounded-xl bg-orange-500/10 border border-orange-500/30 flex items-start gap-2.5 text-xs text-orange-200">
          <AlertCircle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold">Latest Review Note: </span>
            <span>{album.reviewNote}</span>
          </div>
        </div>
      )}

      {/* Two-Column Builder Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Metadata & Cover */}
        <form
          onSubmit={handleSaveMeta}
          className="xl:col-span-5 bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-lexend text-white uppercase tracking-wider">
              Release Details
            </h3>
            <button
              type="submit"
              disabled={isSaving || coverUploading}
              className="px-3.5 py-1.5 rounded-xl bg-[#FF725E] hover:bg-[#e85d49] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : 'Save Metadata'}</span>
            </button>
          </div>

          {/* Cover & Type */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="w-32 shrink-0">
              <div className="w-32 h-32 rounded-xl bg-gray-950 border border-gray-800 overflow-hidden flex items-center justify-center">
                {metaForm.coverUrl ? (
                  <img
                    src={formatCoverUrl(metaForm.coverUrl)}
                    alt={metaForm.title}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <Disc3 className="w-10 h-10 text-gray-700" />
                )}
              </div>
              <input
                ref={coverInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                onChange={handleCoverUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => coverInputRef.current?.click()}
                disabled={coverUploading}
                className="mt-2 w-full py-1.5 px-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-[11px] font-semibold text-gray-200 inline-flex items-center justify-center gap-1"
              >
                <UploadCloud className="w-3.5 h-3.5 text-[#FF725E]" />
                <span>{coverUploading ? 'Uploading...' : 'Upload Cover'}</span>
              </button>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Title</label>
                <input
                  type="text"
                  value={metaForm.title}
                  onChange={(e) => setMetaForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Format Badge</label>
                <div className="grid grid-cols-4 gap-1.5">
                  {ALBUM_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setMetaForm((p) => ({ ...p, albumType: opt.value }))}
                      className={`py-1.5 rounded-lg border text-[11px] font-bold transition-colors ${
                        metaForm.albumType === opt.value
                          ? 'bg-[#FF725E]/20 border-[#FF725E] text-white'
                          : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Primary Artist</label>
            <select
              value={metaForm.artistId}
              onChange={(e) => setMetaForm((p) => ({ ...p, artistId: e.target.value }))}
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
            >
              <option value="">Various Artists / Unassigned</option>
              {artists.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Release Date</label>
              <input
                type="date"
                value={metaForm.releaseDate}
                onChange={(e) => setMetaForm((p) => ({ ...p, releaseDate: e.target.value }))}
                className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1">Record Label</label>
              <input
                type="text"
                value={metaForm.label}
                onChange={(e) => setMetaForm((p) => ({ ...p, label: e.target.value }))}
                className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Copyright</label>
            <input
              type="text"
              value={metaForm.copyright}
              onChange={(e) => setMetaForm((p) => ({ ...p, copyright: e.target.value }))}
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Cover Image URL</label>
            <input
              type="url"
              value={metaForm.coverUrl}
              onChange={(e) => setMetaForm((p) => ({ ...p, coverUrl: e.target.value }))}
              placeholder="https://..."
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Genres (comma separated)</label>
            <input
              type="text"
              value={metaForm.genresText}
              onChange={(e) => setMetaForm((p) => ({ ...p, genresText: e.target.value }))}
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1">Description</label>
            <textarea
              rows={2}
              value={metaForm.description}
              onChange={(e) => setMetaForm((p) => ({ ...p, description: e.target.value }))}
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
            />
          </div>

          {/* Inherited Track Access Summary */}
          <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
            <p className="text-xs font-semibold text-gray-300">Inherited Album Access &amp; Downloads</p>
            <div className="flex flex-wrap gap-2">
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 ${
                  inheritedAccess.hasPremium
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-gray-800 text-gray-300 border-gray-700'
                }`}
              >
                <Lock className="w-3 h-3" />
                {inheritedAccess.allPremium
                  ? 'Subscription Required (All Tracks)'
                  : inheritedAccess.hasPremium
                  ? 'Contains Premium Tracks'
                  : 'Free for All Listeners'}
              </span>
              <span
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border inline-flex items-center gap-1 ${
                  inheritedAccess.hasDownloadable
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-gray-800 text-gray-400 border-gray-700'
                }`}
              >
                <Download className="w-3 h-3" />
                {inheritedAccess.hasDownloadable ? 'Downloads Enabled' : 'Streaming Only'}
              </span>
            </div>
            <p className="text-[11px] text-gray-500">
              Subscription access and offline downloads are inherited automatically from this release&apos;s
              tracks. Adjust per-track flags inside Review &amp; Track Access.
            </p>
          </div>
        </form>

        {/* Right: Tracklist + Attach / Upload Music */}
        <div className="xl:col-span-7 space-y-6">
          {/* Ordered Tracklist */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold font-lexend text-white uppercase tracking-wider">
                  Tracklist ({tracks.length})
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Reorder tracks or preview audio before publishing
                </p>
              </div>
              <span className="text-xs text-gray-400 font-mono">
                Total: {formatClockDuration(inheritedAccess.totalSeconds)}
              </span>
            </div>

            {tracks.length === 0 ? (
              <div className="p-8 rounded-xl bg-gray-950 border border-dashed border-gray-800 text-center space-y-2">
                <Music className="w-8 h-8 text-gray-600 mx-auto" />
                <p className="text-sm font-medium text-gray-300">No tracks attached yet</p>
                <p className="text-xs text-gray-500">
                  Attach already-uploaded songs or upload new audio tracks directly below.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                {tracks.map((track, idx) => (
                  <div
                    key={track._id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-gray-950 border border-gray-800 hover:border-gray-700 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-gray-900 border border-gray-800 text-xs font-bold text-[#FF725E] flex items-center justify-center shrink-0">
                        {track.trackNumber || idx + 1}
                      </span>
                      <div className="w-10 h-10 rounded-lg bg-gray-900 border border-gray-800 overflow-hidden shrink-0 flex items-center justify-center">
                        {track.thumbnailUrl ? (
                          <img
                            src={formatCoverUrl(track.thumbnailUrl)}
                            alt={track.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <Music className="w-4 h-4 text-gray-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-gray-400 mt-0.5">
                          {(track.artist?.name || track.artistName || track.name || selectedArtistObj?.name) && (
                            <>
                              <span className="text-gray-300">
                                {track.artist?.name || track.artistName || track.name || selectedArtistObj?.name}
                              </span>
                              <span>•</span>
                            </>
                          )}
                          <span>Disc {track.discNumber || 1}</span>
                          <span>•</span>
                          <span>{formatClockDuration(track.duration)}</span>
                          <span>•</span>
                          <span className={track.isPremium ? 'text-amber-300 font-semibold' : 'text-gray-400'}>
                            {track.isPremium ? 'Premium' : 'Free'}
                          </span>
                          <span>•</span>
                          <span
                            className={
                              track.downloadEnabled !== false ? 'text-emerald-300' : 'text-gray-500'
                            }
                          >
                            {track.downloadEnabled !== false ? 'Downloadable' : 'Stream Only'}
                          </span>
                          {track.transcodingStatus && track.transcodingStatus !== 'completed' && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 text-[10px] capitalize">
                              {track.transcodingStatus}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => onPreviewMedia?.(track._id)}
                        className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200"
                        title="Preview track"
                      >
                        <Play className="w-3.5 h-3.5 text-[#FF725E]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveTrack(idx, -1)}
                        disabled={idx === 0 || isReordering}
                        className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 disabled:opacity-30"
                        title="Move track up"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMoveTrack(idx, 1)}
                        disabled={idx === tracks.length - 1 || isReordering}
                        className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 disabled:opacity-30"
                        title="Move track down"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDetachTrack(track)}
                        disabled={isRemoving}
                        className="p-2 rounded-lg bg-red-600/10 hover:bg-red-600/20 border border-red-500/25 text-red-300"
                        title="Remove track from album"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Music: Dual Mode (Attach Existing vs Upload New) */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-800 pb-3">
              <div>
                <h3 className="text-sm font-bold font-lexend text-white uppercase tracking-wider">
                  Add Music to Release
                </h3>
                <p className="text-xs text-gray-400">
                  Link existing catalog tracks or upload brand-new audio files directly into this album
                </p>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-gray-950 border border-gray-800 shrink-0">
                <button
                  type="button"
                  onClick={() => setAddMode('attach')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    addMode === 'attach' ? 'bg-[#FF725E] text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Attach Existing ({availableTracks.length})
                </button>
                <button
                  type="button"
                  onClick={() => setAddMode('upload')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                    addMode === 'upload' ? 'bg-[#FF725E] text-white' : 'text-gray-400 hover:text-white'
                  }`}
                >
                  Upload New Track
                </button>
              </div>
            </div>

            {addMode === 'attach' ? (
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={trackSearch}
                      onChange={(e) => setTrackSearch(e.target.value)}
                      placeholder="Search available music tracks by title, artist, genre..."
                      className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <label className="text-xs text-gray-400 whitespace-nowrap">Disc #</label>
                    <input
                      type="number"
                      min={1}
                      value={attachDiscNumber}
                      onChange={(e) => setAttachDiscNumber(e.target.value)}
                      className="w-16 bg-gray-950 border border-gray-800 rounded-xl px-2.5 py-2 text-xs text-white text-center"
                    />
                    <button
                      type="button"
                      onClick={handleAttachSelected}
                      disabled={selectedAttachIds.length === 0 || isAttaching}
                      className="px-3.5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#e85d49] disabled:opacity-45 text-xs font-semibold text-white inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        {isAttaching ? 'Attaching...' : `Attach Selected (${selectedAttachIds.length})`}
                      </span>
                    </button>
                  </div>
                </div>

                {filteredAvailableTracks.length === 0 ? (
                  <p className="text-xs text-gray-500 py-4 text-center">
                    No unattached music tracks match your filter. Switch to &quot;Upload New Track&quot; to ingest one now.
                  </p>
                ) : (
                  <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                    {filteredAvailableTracks.map((t) => {
                      const checked = selectedAttachIds.includes(t._id);
                      return (
                        <div
                          key={t._id}
                          onClick={() =>
                            setSelectedAttachIds((prev) =>
                              prev.includes(t._id) ? prev.filter((x) => x !== t._id) : [...prev, t._id]
                            )
                          }
                          className={`flex items-center justify-between gap-3 p-2.5 rounded-xl border cursor-pointer transition-colors ${
                            checked
                              ? 'bg-[#FF725E]/15 border-[#FF725E]/60'
                              : 'bg-gray-950 border-gray-800 hover:border-gray-700'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => {}}
                              className="rounded border-gray-700 text-[#FF725E] focus:ring-[#FF725E]"
                            />
                            <div className="w-8 h-8 rounded-lg bg-gray-900 overflow-hidden shrink-0 flex items-center justify-center">
                              {t.thumbnailUrl ? (
                                <img
                                  src={formatCoverUrl(t.thumbnailUrl)}
                                  alt={t.title}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Music className="w-3.5 h-3.5 text-gray-600" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{t.title}</p>
                              <p className="text-[11px] text-gray-400 truncate">
                                {t.artist?.name || t.artistName || t.name || 'Unknown Artist'} •{' '}
                                {formatClockDuration(t.duration)} •{' '}
                                {t.isPremium ? 'Premium' : 'Free'}
                                {t.albumId ? ' (already in an album)' : ''}
                              </p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPreviewMedia?.(t._id);
                            }}
                            className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 text-gray-300"
                            title="Preview audio"
                          >
                            <Play className="w-3 h-3 text-[#FF725E]" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <AlbumTrackUploadForm
                album={album}
                artistName={selectedArtistObj?.name || 'Artist'}
                artistId={metaForm.artistId || undefined}
                nextTrackNumber={tracks.length + 1}
                onUploaded={() => {
                  dispatch(adminApi.util.invalidateTags(['Albums', 'AdminAlbums', 'AdminMedia']));
                  refetch();
                }}
              />
            )}
          </div>
        </div>
      </div>

      <ConfirmationModal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Album Release?"
        message={`Are you sure you want to delete "${album.title}"? The album will be archived/deleted and its ${tracks.length} track(s) will remain in the music library unlinked.`}
        confirmText={isDeleting ? 'Deleting...' : 'Delete Album'}
        confirmStyle="danger"
      />

      <ImageCropperModal
        isOpen={Boolean(pendingCoverCrop)}
        file={pendingCoverCrop}
        profileKey="album"
        sampleTitle={metaForm.title || album.title}
        sampleSubtitle={selectedArtistObj?.name || metaForm.label || 'Artist'}
        onClose={() => setPendingCoverCrop(null)}
        onConfirm={uploadCroppedAlbumCover}
      />
    </div>
  );
}
