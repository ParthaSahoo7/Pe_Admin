import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import {
  UploadCloud,
  FileAudio,
  Image as ImageIcon,
  Lock,
  Download,
  CheckCircle2,
  X,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useInitiateUploadMutation,
  useGetPresignedUrlsMutation,
  useCompleteUploadMutation,
  useInitiateThumbnailUploadMutation,
} from '../../store/features/mediaApi';
import { MUSIC_GENRES, validateAudioFile, validateImageFile } from './albumConstants';
import ImageCropperModal from '../ImageCropperModal';

function cleanTrackTitleFromFilename(filename = '') {
  return filename
    .replace(/\.[^/.]+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export default function AlbumTrackUploadForm({
  album,
  artistName,
  artistId,
  nextTrackNumber = 1,
  onUploaded,
}) {
  const [initiateUpload] = useInitiateUploadMutation();
  const [getPresignedUrls] = useGetPresignedUrlsMutation();
  const [completeUpload] = useCompleteUploadMutation();
  const [initiateThumbnailUpload] = useInitiateThumbnailUploadMutation();

  const audioInputRef = useRef(null);
  const thumbInputRef = useRef(null);

  const [audioFile, setAudioFile] = useState(null);
  const [thumbFile, setThumbFile] = useState(null);
  const [thumbPreview, setThumbPreview] = useState('');
  const [pendingThumbCrop, setPendingThumbCrop] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [phase, setPhase] = useState('');

  const defaultGenre = Array.isArray(album?.genres) && album.genres.length > 0 ? album.genres[0] : 'pop';

  const [trackForm, setTrackForm] = useState({
    title: '',
    description: '',
    discNumber: 1,
    trackNumber: nextTrackNumber,
    genre: defaultGenre,
    lyricsText: '',
    isPremium: Boolean(album?.isPremium),
    downloadEnabled: album?.downloadEnabled !== false,
  });

  useEffect(() => {
    setTrackForm((prev) => ({ ...prev, trackNumber: nextTrackNumber }));
  }, [nextTrackNumber]);

  useEffect(() => {
    if (!thumbFile) {
      setThumbPreview('');
      return undefined;
    }
    const url = URL.createObjectURL(thumbFile);
    setThumbPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [thumbFile]);

  const handleAudioPick = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const err = validateAudioFile(selected);
    if (err) {
      toast.error(err);
      if (audioInputRef.current) audioInputRef.current.value = '';
      return;
    }
    setAudioFile(selected);
    setTrackForm((prev) => ({
      ...prev,
      title: prev.title.trim() ? prev.title : cleanTrackTitleFromFilename(selected.name),
    }));
  };

  const handleThumbPick = (e) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    const err = validateImageFile(selected);
    if (err) {
      toast.error(err);
      if (thumbInputRef.current) thumbInputRef.current.value = '';
      return;
    }
    setPendingThumbCrop(selected);
    if (thumbInputRef.current) thumbInputRef.current.value = '';
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!audioFile) {
      toast.error('Please select an audio file first.');
      return;
    }
    if (!trackForm.title.trim()) {
      toast.error('Please enter a track title.');
      return;
    }

    setUploading(true);
    setProgress(4);
    setPhase('Initializing S3 multipart upload...');

    try {
      const initRes = await initiateUpload({
        filename: audioFile.name,
        contentType: audioFile.type || 'audio/mpeg',
      }).unwrap();
      const uploadData = initRes?.data || initRes;
      const uploadId = uploadData?.uploadId;
      const key = uploadData?.key;

      if (!uploadId || !key) {
        throw new Error('Failed to initialize audio upload.');
      }

      const chunkSize = 5 * 1024 * 1024;
      const partNumbers = Math.max(1, Math.ceil((audioFile.size || 0) / chunkSize));

      setPhase(`Preparing ${partNumbers} upload part${partNumbers > 1 ? 's' : ''}...`);
      setProgress(10);

      const presignedRes = await getPresignedUrls({ uploadId, key, partNumbers }).unwrap();
      const urls = Array.isArray(presignedRes?.data)
        ? presignedRes.data
        : Array.isArray(presignedRes)
        ? presignedRes
        : presignedRes?.data?.urls || [];

      if (!urls.length) {
        throw new Error('Failed to obtain presigned upload URLs.');
      }

      const parts = [];
      for (let i = 0; i < partNumbers; i += 1) {
        const start = i * chunkSize;
        const end = Math.min(start + chunkSize, audioFile.size);
        const chunk = audioFile.slice(start, end);
        const partObj = urls.find((u) => u.partNumber === i + 1);
        if (!partObj?.url) throw new Error(`Missing presigned URL for part ${i + 1}`);

        setPhase(`Uploading audio (${i + 1}/${partNumbers})...`);
        const putRes = await axios.put(partObj.url, chunk, {
          headers: { 'Content-Type': audioFile.type || 'application/octet-stream' },
          onUploadProgress: (evt) => {
            const ratio = evt.loaded / (evt.total || chunk.size || 1);
            const pct = 10 + ((i + ratio) / partNumbers) * 65;
            setProgress(Math.round(pct));
          },
        });
        const etag = putRes.headers?.etag || putRes.headers?.ETag || putRes.headers?.etag;
        parts.push({ ETag: etag, PartNumber: partObj.partNumber });
      }

      setProgress(78);

      let thumbnailKey = null;
      if (thumbFile) {
        setPhase('Uploading track artwork...');
        const thumbInit = await initiateThumbnailUpload({
          filename: thumbFile.name,
          contentType: thumbFile.type || 'image/jpeg',
        }).unwrap();
        const thumbData = thumbInit?.data || thumbInit;
        if (thumbData?.presignedUrl) {
          await axios.put(thumbData.presignedUrl, thumbFile, {
            headers: { 'Content-Type': thumbFile.type || 'image/jpeg' },
          });
          thumbnailKey = thumbData.key;
        }
        setProgress(90);
      }

      setPhase('Attaching track to album and starting transcoding...');
      setProgress(94);

      await completeUpload({
        uploadId,
        key,
        parts,
        thumbnailKey,
        albumId: album._id,
        discNumber: Math.max(1, Number(trackForm.discNumber) || 1),
        trackNumber: Math.max(1, Number(trackForm.trackNumber) || 1),
        formData: {
          title: trackForm.title.trim(),
          description: trackForm.description.trim() || `${album?.title || 'Album'} track`,
          genres: trackForm.genre || 'pop',
          type: 'music',
          name: artistName || 'Artist',
          role: 'Artist',
          artistId: artistId || undefined,
          visibility: 'public',
          isPremium: Boolean(trackForm.isPremium),
          downloadEnabled: Boolean(trackForm.downloadEnabled),
          thumbnailKey,
          originalContent: true,
          allowPromotion: true,
          lyricsText: trackForm.lyricsText.trim() ? trackForm.lyricsText : undefined,
        },
      }).unwrap();

      setProgress(100);
      setPhase('Track uploaded & attached to album!');
      toast.success(`"${trackForm.title.trim()}" uploaded directly to this release!`);

      setAudioFile(null);
      setThumbFile(null);
      if (audioInputRef.current) audioInputRef.current.value = '';
      if (thumbInputRef.current) thumbInputRef.current.value = '';
      setTrackForm((prev) => ({
        ...prev,
        title: '',
        description: '',
        lyricsText: '',
        trackNumber: nextTrackNumber + 1,
      }));
      onUploaded?.();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to upload track to album');
    } finally {
      setUploading(false);
    }
  };

  return (
    <form onSubmit={handleUploadSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* Audio File Picker */}
        <div
          onClick={() => !uploading && audioInputRef.current?.click()}
          className="sm:col-span-2 p-4 rounded-xl border border-dashed border-gray-700 hover:border-[#FF725E]/70 bg-gray-950 cursor-pointer transition-colors flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FF725E]/15 text-[#FF725E] flex items-center justify-center shrink-0">
              <FileAudio className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white truncate">
                {audioFile ? audioFile.name : 'Choose Audio File (MP3, WAV, FLAC, M4A)'}
              </p>
              <p className="text-xs text-gray-400">
                {audioFile
                  ? `${(audioFile.size / (1024 * 1024)).toFixed(2)} MB • Ready for multipart upload`
                  : 'Uploaded audio is automatically linked to this release & queued for HLS transcoding'}
              </p>
            </div>
          </div>
          {audioFile && !uploading && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setAudioFile(null);
                if (audioInputRef.current) audioInputRef.current.value = '';
              }}
              className="p-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <input
            ref={audioInputRef}
            type="file"
            accept="audio/*,.mp3,.wav,.flac,.m4a,.aac,.ogg,.opus"
            onChange={handleAudioPick}
            className="hidden"
          />
        </div>

        {/* Optional Track Thumbnail */}
        <div
          onClick={() => !uploading && thumbInputRef.current?.click()}
          className="p-3 rounded-xl border border-dashed border-gray-800 hover:border-gray-600 bg-gray-950 cursor-pointer flex items-center gap-3"
        >
          <div className="w-12 h-12 rounded-lg bg-gray-900 overflow-hidden flex items-center justify-center shrink-0 border border-gray-800">
            {thumbPreview ? (
              <img
                src={thumbPreview}
                alt="Track art"
                className="w-full h-full object-cover"
              />
            ) : (
              <ImageIcon className="w-5 h-5 text-gray-600" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              {thumbFile ? 'Track Cover Selected' : 'Individual Track Cover (Optional)'}
            </p>
            <p className="text-[11px] text-gray-400">Click to upload separate song artwork</p>
          </div>
          {thumbFile && !uploading && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPendingThumbCrop(thumbFile);
              }}
              className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-[11px] font-semibold text-gray-200 shrink-0"
            >
              Crop
            </button>
          )}
          <input
            ref={thumbInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleThumbPick}
            className="hidden"
          />
        </div>
      </div>

      {/* Metadata Row */}
      <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
        <div className="sm:col-span-3">
          <label className="block text-xs font-semibold text-gray-300 mb-1">
            Track Title <span className="text-[#FF725E]">*</span>
          </label>
          <input
            type="text"
            required
            value={trackForm.title}
            onChange={(e) => setTrackForm((prev) => ({ ...prev, title: e.target.value }))}
            placeholder="Track title"
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-semibold text-gray-300 mb-1">Disc #</label>
          <input
            type="number"
            min={1}
            value={trackForm.discNumber}
            onChange={(e) => setTrackForm((prev) => ({ ...prev, discNumber: e.target.value }))}
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-semibold text-gray-300 mb-1">Track #</label>
          <input
            type="number"
            min={1}
            value={trackForm.trackNumber}
            onChange={(e) => setTrackForm((prev) => ({ ...prev, trackNumber: e.target.value }))}
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-1">
          <label className="block text-xs font-semibold text-gray-300 mb-1">Genre</label>
          <select
            value={trackForm.genre}
            onChange={(e) => setTrackForm((prev) => ({ ...prev, genre: e.target.value }))}
            className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-2.5 py-2 text-sm text-white capitalize focus:outline-none"
          >
            {MUSIC_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Track Access & Lyrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex items-center justify-between p-3 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
          <div className="flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-amber-400" />
            <div>
              <p className="text-xs font-semibold text-white">Premium Subscriber Track</p>
              <p className="text-[11px] text-gray-400">Album inherits Premium if any track is Premium</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={trackForm.isPremium}
            onChange={(e) => setTrackForm((prev) => ({ ...prev, isPremium: e.target.checked }))}
            className="rounded border-gray-700 text-[#FF725E] focus:ring-[#FF725E]"
          />
        </label>

        <label className="flex items-center justify-between p-3 rounded-xl bg-gray-950 border border-gray-800 cursor-pointer">
          <div className="flex items-center gap-2.5">
            <Download className="w-4 h-4 text-emerald-400" />
            <div>
              <p className="text-xs font-semibold text-white">Offline Downloads Allowed</p>
              <p className="text-[11px] text-gray-400">Enables track &amp; album offline download</p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={trackForm.downloadEnabled}
            onChange={(e) => setTrackForm((prev) => ({ ...prev, downloadEnabled: e.target.checked }))}
            className="rounded border-gray-700 text-[#FF725E] focus:ring-[#FF725E]"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          type="text"
          value={trackForm.description}
          onChange={(e) => setTrackForm((prev) => ({ ...prev, description: e.target.value }))}
          placeholder="Optional track description or featured artists note"
          className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 focus:outline-none"
        />
        <input
          type="text"
          value={trackForm.lyricsText}
          onChange={(e) => setTrackForm((prev) => ({ ...prev, lyricsText: e.target.value }))}
          placeholder="Optional LRC / plain lyrics snippet"
          className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl px-3.5 py-2 text-xs text-white placeholder-gray-600 focus:outline-none"
        />
      </div>

      {uploading && (
        <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-gray-200 font-medium flex items-center gap-2">
              <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#FF725E]" />
              {phase}
            </span>
            <span className="font-bold text-[#FF725E]">{progress}%</span>
          </div>
          <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#FF725E] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={uploading || !audioFile}
          className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#e85d49] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-2 transition-colors"
        >
          {uploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <UploadCloud className="w-4 h-4" />}
          <span>{uploading ? 'Uploading Track...' : 'Upload & Attach Track'}</span>
        </button>
      </div>

      <ImageCropperModal
        isOpen={Boolean(pendingThumbCrop)}
        file={pendingThumbCrop}
        profileKey="album"
        sampleTitle={trackForm.title || 'Album Track'}
        sampleSubtitle={artistName || album?.title || 'Artist'}
        onClose={() => setPendingThumbCrop(null)}
        onConfirm={(croppedFile) => setThumbFile(croppedFile)}
      />
    </form>
  );
}
