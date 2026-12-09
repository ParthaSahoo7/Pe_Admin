import { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Play,
  Music,
  Lock,
  Download,
  Disc3,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../Loader';
import { formatClockDuration } from '../../utils/formatDuration';
import {
  useGetAdminAlbumByIdQuery,
  useReviewAdminAlbumMutation,
} from '../../store/features/adminApi';
import {
  formatAlbumDate,
  formatAlbumType,
  formatCoverUrl,
  getAlbumTypeBadgeClass,
  getReviewStatusMeta,
} from './albumConstants';

export default function AlbumReviewModal({ albumId, isOpen, onClose, onPreviewMedia }) {
  const { data, isLoading, error } = useGetAdminAlbumByIdQuery(albumId, {
    skip: !isOpen || !albumId,
  });
  const [reviewAlbum, { isLoading: isSubmitting }] = useReviewAdminAlbumMutation();

  const album = data?.album || null;
  const tracks = useMemo(() => (Array.isArray(data?.tracks) ? data.tracks : []), [data]);

  const [note, setNote] = useState('');
  const [trackEdits, setTrackEdits] = useState({});

  useEffect(() => {
    if (!album) return;
    setNote(album.reviewNote || '');
  }, [album]);

  useEffect(() => {
    const next = {};
    for (const t of tracks) {
      next[t._id] = {
        isPremium: Boolean(t.isPremium),
        downloadEnabled: t.downloadEnabled !== false,
      };
    }
    setTrackEdits(next);
  }, [tracks]);

  const inheritedPreview = useMemo(() => {
    const values = Object.values(trackEdits);
    const hasPremium = values.some((v) => Boolean(v.isPremium));
    const hasDownload = values.some((v) => v.downloadEnabled !== false);
    return {
      isPremium: tracks.length ? hasPremium : Boolean(album?.isPremium),
      downloadEnabled: tracks.length ? hasDownload : album?.downloadEnabled !== false,
    };
  }, [trackEdits, tracks.length, album]);

  if (!isOpen) return null;

  const setAllTracksFlag = (field, value) => {
    setTrackEdits((prev) => {
      const updated = { ...prev };
      for (const t of tracks) {
        updated[t._id] = {
          ...(updated[t._id] || { isPremium: Boolean(t.isPremium), downloadEnabled: t.downloadEnabled !== false }),
          [field]: value,
        };
      }
      return updated;
    });
  };

  const handleDecision = async (decision) => {
    if (!album) return;
    const trackSettings = tracks.map((t) => ({
      mediaId: t._id,
      isPremium: Boolean(trackEdits[t._id]?.isPremium),
      downloadEnabled: trackEdits[t._id]?.downloadEnabled !== false,
    }));

    try {
      await reviewAlbum({
        id: album._id,
        decision,
        revision: Number.isInteger(album.reviewRevision) ? album.reviewRevision : 0,
        note: note.trim(),
        isPremium: inheritedPreview.isPremium,
        downloadEnabled: inheritedPreview.downloadEnabled,
        trackSettings,
      }).unwrap();

      const label =
        decision === 'approved'
          ? 'approved & published'
          : decision === 'changes_requested'
          ? 'marked for changes'
          : 'rejected';
      toast.success(`"${album.title}" ${label}.`);
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to submit album review');
    }
  };

  const statusMeta = getReviewStatusMeta(album?.reviewStatus);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSubmitting) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950/80">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] shrink-0">
              <Disc3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold font-lexend text-white truncate">
                Release Moderation &amp; Track Access
              </h2>
              <p className="text-xs text-gray-400">
                Inspect tracks, configure subscription / offline permissions, and approve or request changes
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-6">
          {isLoading ? (
            <div className="p-10 flex justify-center">
              <Loader />
            </div>
          ) : error || !album ? (
            <p className="text-sm text-red-400">
              {error?.data?.message || 'Failed to load album review details.'}
            </p>
          ) : (
            <>
              {/* Album Header Summary */}
              <div className="flex flex-col sm:flex-row gap-4 p-4 rounded-2xl bg-gray-950 border border-gray-800">
                <div className="w-24 h-24 rounded-xl bg-gray-900 border border-gray-800 overflow-hidden shrink-0 flex items-center justify-center">
                  {album.coverUrl ? (
                    <img
                      src={formatCoverUrl(album.coverUrl)}
                      alt={album.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <Disc3 className="w-9 h-9 text-gray-600" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold font-lexend text-white">{album.title}</h3>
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
                  <p className="text-xs text-gray-300">
                    Artist: <span className="font-semibold text-white">{album.artist?.name || 'Various Artists'}</span> •
                    Uploaded by <span className="text-gray-200">{album.uploadedBy?.username || album.uploadedBy?.email || 'Admin'}</span> •
                    Release: {formatAlbumDate(album.releaseDate)}
                  </p>
                  {album.description && (
                    <p className="text-xs text-gray-400 line-clamp-2">{album.description}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-gray-900 border border-gray-800 text-gray-300">
                      Inherited Album Tier:{' '}
                      <strong className={inheritedPreview.isPremium ? 'text-amber-300' : 'text-emerald-300'}>
                        {inheritedPreview.isPremium ? 'Premium Required' : 'Free'}
                      </strong>
                    </span>
                    <span className="text-[11px] px-2.5 py-1 rounded-full bg-gray-900 border border-gray-800 text-gray-300">
                      Inherited Offline Downloads:{' '}
                      <strong className={inheritedPreview.downloadEnabled ? 'text-emerald-300' : 'text-gray-400'}>
                        {inheritedPreview.downloadEnabled ? 'Allowed' : 'Disabled'}
                      </strong>
                    </span>
                  </div>
                </div>
              </div>

              {/* Track Access & Downloads Matrix */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-gray-300">
                    Tracks ({tracks.length}) — Per-Track Subscription &amp; Download Settings
                  </h4>
                  {tracks.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAllTracksFlag('isPremium', true)}
                        className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-[11px] font-semibold text-amber-300"
                      >
                        All Premium
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllTracksFlag('isPremium', false)}
                        className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-[11px] font-semibold text-gray-300"
                      >
                        All Free
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllTracksFlag('downloadEnabled', true)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-[11px] font-semibold text-emerald-300"
                      >
                        Enable All Downloads
                      </button>
                      <button
                        type="button"
                        onClick={() => setAllTracksFlag('downloadEnabled', false)}
                        className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-[11px] font-semibold text-gray-400"
                      >
                        Disable Downloads
                      </button>
                    </div>
                  )}
                </div>

                {tracks.length === 0 ? (
                  <p className="text-xs text-gray-500 p-4 rounded-xl bg-gray-950 border border-gray-800">
                    No tracks linked to this release yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {tracks.map((track, idx) => {
                      const edit = trackEdits[track._id] || {
                        isPremium: Boolean(track.isPremium),
                        downloadEnabled: track.downloadEnabled !== false,
                      };
                      return (
                        <div
                          key={track._id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-xl bg-gray-950 border border-gray-800"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-md bg-gray-900 text-[11px] font-bold text-[#FF725E] flex items-center justify-center shrink-0">
                              {track.trackNumber || idx + 1}
                            </span>
                            <Music className="w-4 h-4 text-gray-500 shrink-0" />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-white truncate">{track.title}</p>
                              <p className="text-[11px] text-gray-400">
                                Disc {track.discNumber || 1} • {formatClockDuration(track.duration)} •{' '}
                                {track.transcodingStatus || 'pending'}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onPreviewMedia?.(track._id)}
                              className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200"
                              title="Play preview"
                            >
                              <Play className="w-3.5 h-3.5 text-[#FF725E]" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setTrackEdits((prev) => ({
                                  ...prev,
                                  [track._id]: { ...edit, isPremium: !edit.isPremium },
                                }))
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                edit.isPremium
                                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                  : 'bg-gray-900 border-gray-700 text-gray-400'
                              }`}
                            >
                              <Lock className="w-3 h-3" />
                              <span>{edit.isPremium ? 'Premium' : 'Free'}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setTrackEdits((prev) => ({
                                  ...prev,
                                  [track._id]: { ...edit, downloadEnabled: !edit.downloadEnabled },
                                }))
                              }
                              className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold inline-flex items-center gap-1 transition-colors ${
                                edit.downloadEnabled
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : 'bg-gray-900 border-gray-700 text-gray-400'
                              }`}
                            >
                              <Download className="w-3 h-3" />
                              <span>{edit.downloadEnabled ? 'Downloadable' : 'No Download'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Moderation Note & Action Buttons */}
              <div className="space-y-3 pt-2 border-t border-gray-800">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Moderator Note (visible to artist if requesting changes or rejecting)
                  </label>
                  <textarea
                    rows={2}
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional feedback, mastering notes, or approval note..."
                    className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2 text-sm text-white placeholder-gray-600 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleDecision('rejected')}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl bg-red-600/15 hover:bg-red-600/25 border border-red-500/30 text-xs font-semibold text-red-300 inline-flex items-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    <span>Reject</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('changes_requested')}
                    disabled={isSubmitting}
                    className="px-4 py-2 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/30 text-xs font-semibold text-orange-200 inline-flex items-center gap-1.5"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>Request Changes</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDecision('approved')}
                    disabled={isSubmitting}
                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{isSubmitting ? 'Saving...' : 'Approve & Publish'}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
