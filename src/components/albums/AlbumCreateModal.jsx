import { useState, useRef, useMemo } from 'react';
import axios from 'axios';
import { X, Disc3, UploadCloud, Sparkles, CheckCircle2, Image as ImageIcon } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useCreateStudioAlbumMutation,
  useGetAlbumCoverPresignedUrlMutation,
  useGetAdminArtistsQuery,
} from '../../store/features/adminApi';
import { ALBUM_TYPE_OPTIONS, MUSIC_GENRES, validateImageFile } from './albumConstants';
import ImageCropperModal from '../ImageCropperModal';

export default function AlbumCreateModal({ isOpen, onClose, onCreated }) {
  const { data: artistsData, isLoading: loadingArtists } = useGetAdminArtistsQuery(undefined, {
    skip: !isOpen,
  });
  const [getCoverPresignedUrl] = useGetAlbumCoverPresignedUrlMutation();
  const [createAlbum, { isLoading: isCreating }] = useCreateStudioAlbumMutation();

  const coverInputRef = useRef(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [pendingCoverCrop, setPendingCoverCrop] = useState(null);
  const [form, setForm] = useState({
    title: '',
    albumType: 'album',
    artistId: '',
    coverUrl: '',
    releaseDate: new Date().toISOString().slice(0, 10),
    label: '',
    copyright: '',
    genresText: 'pop',
    description: '',
    publishNow: false,
  });

  const artists = useMemo(() => {
    const raw = Array.isArray(artistsData) ? artistsData : artistsData?.artists || [];
    return raw;
  }, [artistsData]);

  if (!isOpen) return null;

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
        throw new Error('Missing S3 upload URL for album cover');
      }
      await axios.put(presigned.presignedUrl, file, {
        headers: { 'Content-Type': file.type || 'image/jpeg' },
      });
      setForm((prev) => ({ ...prev, coverUrl: presigned.publicUrl }));
      toast.success('Album artwork uploaded.');
    } catch (uploadErr) {
      toast.error(uploadErr?.data?.message || uploadErr?.message || 'Cover upload failed');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Please enter an album or release title.');
      return;
    }

    const genres = form.genresText
      .split(',')
      .map((g) => g.trim())
      .filter(Boolean);

    try {
      const created = await createAlbum({
        title: form.title.trim(),
        albumType: form.albumType,
        artistId: form.artistId || undefined,
        coverUrl: form.coverUrl.trim() || undefined,
        releaseDate: form.releaseDate || undefined,
        label: form.label.trim() || undefined,
        copyright: form.copyright.trim() || undefined,
        description: form.description.trim() || undefined,
        genres,
        publishNow: Boolean(form.publishNow),
      }).unwrap();

      toast.success(`"${created?.title || form.title}" created! Add or upload tracks inside the builder.`);
      setForm({
        title: '',
        albumType: 'album',
        artistId: '',
        coverUrl: '',
        releaseDate: new Date().toISOString().slice(0, 10),
        label: '',
        copyright: '',
        genresText: 'pop',
        description: '',
        publishNow: false,
      });
      onCreated?.(created);
      onClose();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to create album');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isCreating && !coverUploading) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E]">
              <Disc3 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold font-lexend text-white">Create Release</h2>
              <p className="text-xs text-gray-400">Create a Single, EP, Album, or Compilation, then attach or upload tracks</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isCreating || coverUploading}
            className="text-gray-400 hover:text-white p-1.5 rounded-lg hover:bg-gray-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Release Type Selector */}
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
              Release Format
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {ALBUM_TYPE_OPTIONS.map((opt) => {
                const selected = form.albumType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, albumType: opt.value }))}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                      selected
                        ? 'bg-[#FF725E]/20 border-[#FF725E] text-white shadow-sm shadow-[#FF725E]/20'
                        : 'bg-gray-950 border-gray-800 text-gray-400 hover:text-white hover:border-gray-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Cover Upload + Title / Artist */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                Cover Artwork
              </label>
              <div className="aspect-square rounded-xl border border-dashed border-gray-700 bg-gray-950 overflow-hidden flex flex-col items-center justify-center relative group">
                {form.coverUrl ? (
                  <img src={form.coverUrl} alt="Album cover" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center p-3">
                    <ImageIcon className="w-7 h-7 text-gray-600 mx-auto mb-1.5" />
                    <p className="text-[11px] text-gray-500">Square JPG/PNG/WebP</p>
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => coverInputRef.current?.click()}
                  disabled={coverUploading}
                  className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1 text-xs font-semibold text-white"
                >
                  <UploadCloud className="w-5 h-5 text-[#FF725E]" />
                  <span>{coverUploading ? 'Uploading...' : form.coverUrl ? 'Change Cover' : 'Upload Cover'}</span>
                </button>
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
                className="mt-2 w-full py-1.5 px-3 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-gray-200 transition-colors"
              >
                {coverUploading ? 'Uploading artwork...' : 'Choose Artwork File'}
              </button>
            </div>

            <div className="sm:col-span-2 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Release Title <span className="text-[#FF725E]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g. Midnight Frequencies"
                  className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Primary Artist
                </label>
                <select
                  value={form.artistId}
                  onChange={(e) => setForm((prev) => ({ ...prev, artistId: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none"
                >
                  <option value="">
                    {loadingArtists ? 'Loading artists...' : 'Various Artists / Platform Curated'}
                  </option>
                  {artists.map((artist) => (
                    <option key={artist._id} value={artist._id}>
                      {artist.name} {artist.isActive === false ? '(Inactive)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                  Cover URL (optional HTTPS override)
                </label>
                <input
                  type="url"
                  value={form.coverUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, coverUrl: e.target.value }))}
                  placeholder="https://..."
                  className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Release Date / Label / Copyright */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Release Date</label>
              <input
                type="date"
                value={form.releaseDate}
                onChange={(e) => setForm((prev) => ({ ...prev, releaseDate: e.target.value }))}
                className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Record Label</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm((prev) => ({ ...prev, label: e.target.value }))}
                placeholder="e.g. Collision Records"
                className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-300 mb-1.5">Copyright Line</label>
              <input
                type="text"
                value={form.copyright}
                onChange={(e) => setForm((prev) => ({ ...prev, copyright: e.target.value }))}
                placeholder="© 2026 Music Collision"
                className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white placeholder-gray-600 focus:outline-none"
              />
            </div>
          </div>

          {/* Genres & Quick Chips */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">
              Genres (comma separated)
            </label>
            <input
              type="text"
              value={form.genresText}
              onChange={(e) => setForm((prev) => ({ ...prev, genresText: e.target.value }))}
              placeholder="pop, electronic, indie"
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2 text-sm text-white placeholder-gray-600 focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5 mt-2">
              {MUSIC_GENRES.slice(0, 8).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() =>
                    setForm((prev) => {
                      const existing = prev.genresText
                        .split(',')
                        .map((x) => x.trim().toLowerCase())
                        .filter(Boolean);
                      if (existing.includes(g)) return prev;
                      return {
                        ...prev,
                        genresText: [...existing, g].join(', '),
                      };
                    })
                  }
                  className="px-2 py-0.5 rounded-full text-[11px] capitalize bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                >
                  + {g}
                </button>
              ))}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-semibold text-gray-300 mb-1.5">Editorial Notes / Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Release liner notes, story behind the record..."
              className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2 text-sm text-white placeholder-gray-600 focus:outline-none"
            />
          </div>

          {/* Publish Immediately Option */}
          <label className="flex items-start gap-3 p-3.5 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer hover:border-gray-700">
            <input
              type="checkbox"
              checked={form.publishNow}
              onChange={(e) => setForm((prev) => ({ ...prev, publishNow: e.target.checked }))}
              className="mt-0.5 rounded border-gray-700 text-[#FF725E] focus:ring-[#FF725E]"
            />
            <div>
              <span className="text-sm font-semibold text-white flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FF725E]" />
                Approve &amp; Mark Live Immediately
              </span>
              <p className="text-xs text-gray-400 mt-0.5">
                Leave unchecked to build tracks in Draft first before publishing.
              </p>
            </div>
          </label>

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isCreating || coverUploading}
              className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-sm font-medium text-gray-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isCreating || coverUploading}
              className="px-5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#e85d49] disabled:opacity-50 text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>{isCreating ? 'Creating...' : 'Create & Open Builder'}</span>
            </button>
          </div>
        </form>
      </div>

      <ImageCropperModal
        isOpen={Boolean(pendingCoverCrop)}
        file={pendingCoverCrop}
        profileKey="album"
        sampleTitle={form.title || 'New Album'}
        sampleSubtitle={form.label || 'Music Collision Radio'}
        onClose={() => setPendingCoverCrop(null)}
        onConfirm={uploadCroppedAlbumCover}
      />
    </div>
  );
}
