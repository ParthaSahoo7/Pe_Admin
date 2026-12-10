import { useState, useEffect, useRef, useMemo } from "react";
import {
  useGetAdminMediaByIdQuery,
  useGetAdminMediaPreviewQuery,
  useUpdateAdminMediaMutation,
} from "../store/features/adminApi";
import {
  useInitiateThumbnailUploadMutation,
  useUploadThumbnailMutation,
} from "../store/features/mediaApi";
import axios from "axios";
import VideoPlayer from "./VideoPlayer";
import MusicPlayer from "./MusicPlayer";
import { toast } from "react-toastify";
import Loader from "./Loader";
import LyricsEditor from "./LyricsEditor";
import ImageCropperModal from "./ImageCropperModal";
import { getMediaCropProfileKey } from "../utils/imageCropProfiles";

const formatThumbnailUrl = (url) => {
  if (!url) return "";
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return url;
  }
};

const GENRE_OPTIONS = {
  movie: ["action", "comedy", "drama", "horror", "thriller", "sci-fi", "romance", "documentary", "animation", "adventure"],
  music: ["pop", "hip-hop", "rock", "jazz", "electronic", "r&b", "classical", "indie", "ambient", "country", "folk", "reggae", "metal"],
  podcast: ["technology", "business", "news", "comedy", "education", "health", "society", "arts", "true-crime", "sports"],
};

export default function MediaEdit({ mediaId, onTabChange, onSubmit }) {
  const [formData, setFormData] = useState({
    title: "",
    genre: "",
    artistName: "",
    type: "movie",
    description: "",
    visibility: "public",
    tags: "",
    captionsUrl: "",
    lyricsText: "",
  });
  const [checkboxes, setCheckboxes] = useState({
    confirm: false,
    publicize: true,
  });
  const [currentTag, setCurrentTag] = useState("");
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState("/flower-image.png");
  const [pendingThumbnailCrop, setPendingThumbnailCrop] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fileInputRef = useRef(null);

  // Fetch admin media data using mediaId
  const { data: mediaData, isLoading, error } = useGetAdminMediaByIdQuery(mediaId, {
    skip: !mediaId,
  });
  // Also fetch presigned media preview stream for instant playback
  const { data: previewData, isLoading: isPreviewLoading } = useGetAdminMediaPreviewQuery(mediaId, {
    skip: !mediaId,
  });

  const [updateAdminMedia, { isLoading: isUpdating }] = useUpdateAdminMediaMutation();
  const [initiateThumbnailUpload] = useInitiateThumbnailUploadMutation();
  const [uploadThumbnail] = useUploadThumbnailMutation();

  const media = mediaData?.media || mediaData;

  const playableMedia = useMemo(() => {
    if (!media && !previewData) return null;
    const base = media || previewData;
    const resolvedStreamUrl =
      previewData?.streamUrl ||
      previewData?.mediaUrl ||
      previewData?.url ||
      previewData?.playbackUrl ||
      media?.streamUrl ||
      media?.mediaUrl ||
      media?.playbackUrl ||
      "";

    const resolvedType = formData.type || previewData?.type || base?.type || "movie";
    const resolvedMimeType =
      previewData?.mimeType ||
      media?.downloadMimeType ||
      (resolvedType === "music" || resolvedType === "podcast" ? "audio/mpeg" : "video/mp4");

    return {
      ...base,
      ...previewData,
      title: formData.title || previewData?.title || base?.title,
      type: resolvedType,
      streamUrl: resolvedStreamUrl,
      mediaUrl: resolvedStreamUrl,
      mimeType: resolvedMimeType,
      thumbnailUrl:
        thumbnailPreview && thumbnailPreview !== "/flower-image.png"
          ? thumbnailPreview
          : previewData?.thumbnailUrl || base?.thumbnailUrl,
    };
  }, [media, previewData, formData.title, formData.type, thumbnailPreview]);

  // Populate form with mediaData when available
  useEffect(() => {
    if (media) {
      const activeGenre =
        Array.isArray(media.genres) && media.genres.length > 0
          ? media.genres[0]
          : typeof media.genres === "string"
          ? media.genres
          : "";

      setFormData({
        title: media.title || "",
        genre: activeGenre,
        artistName:
          media.uploadedBy?.username ||
          (typeof media.uploadedBy === "string" ? media.uploadedBy : "") ||
          "Administrator",
        type: media.type || "movie",
        description: media.description || "",
        visibility: media.visibility || "public",
        tags: Array.isArray(media.tags) ? media.tags.join(",") : media.tags || "",
        captionsUrl: media.captionsUrl || "",
        lyricsText: media.lyrics?.text || (typeof media.lyrics === "string" ? media.lyrics : "") || "",
      });

      setCheckboxes({
        confirm: Boolean(media.isPublished),
        publicize: media.isActive !== false,
        downloadEnabled: Boolean(media.downloadEnabled),
      });

      if (media.thumbnailUrl) {
        setThumbnailPreview(formatThumbnailUrl(media.thumbnailUrl));
      }
    }
  }, [media]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleCheckboxChange = (field) => {
    setCheckboxes((prev) => ({ ...prev, [field]: !prev[field] }));
  };

  const handleTagInput = (e) => {
    setCurrentTag(e.target.value);
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter" && currentTag.trim()) {
      setFormData((prev) => ({
        ...prev,
        tags: prev.tags ? `${prev.tags},${currentTag.trim()}` : currentTag.trim(),
      }));
      setCurrentTag("");
      e.preventDefault();
    }
  };

  const handleAddTag = () => {
    if (currentTag.trim()) {
      setFormData((prev) => ({
        ...prev,
        tags: prev.tags ? `${prev.tags},${currentTag.trim()}` : currentTag.trim(),
      }));
      setCurrentTag("");
    }
  };

  const removeTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags
        .split(",")
        .filter((tag) => tag.trim() !== tagToRemove.trim())
        .join(","),
    }));
  };

  const handleThumbnailChange = (e) => {
    const file = e.target.files[0];
    if (file && ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(file.type)) {
      if (file.size <= 10 * 1024 * 1024) {
        setPendingThumbnailCrop(file);
        if (fileInputRef.current) fileInputRef.current.value = "";
      } else {
        toast.error("Thumbnail must be less than 10MB.");
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    } else {
      toast.error("Please select a JPG, PNG, GIF, or WebP image file.");
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const clearThumbnail = () => {
    setThumbnailFile(null);
    setThumbnailPreview(formatThumbnailUrl(media?.thumbnailUrl) || "/flower-image.png");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async () => {
    if (!formData.title.trim()) {
      toast.error("Title is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      // 1. Upload thumbnail if a new file was chosen
      if (thumbnailFile) {
        toast.info("Uploading new thumbnail...");
        const initiateResponse = await initiateThumbnailUpload({
          mediaId,
          filename: thumbnailFile.name,
          contentType: thumbnailFile.type,
        }).unwrap();

        const presignedData = initiateResponse.data || initiateResponse;
        await axios.put(presignedData.presignedUrl, thumbnailFile, {
          headers: { "Content-Type": thumbnailFile.type },
        });

        await uploadThumbnail({ mediaId, key: presignedData.key }).unwrap();
      }

      // 2. Submit media metadata patch
      const submitData = {
        title: formData.title.trim(),
        description: formData.description.trim(),
        visibility: formData.visibility,
        type: formData.type,
        genres: formData.genre ? [formData.genre] : [],
        tags: formData.tags
          ? formData.tags
              .split(",")
              .map((t) => t.trim())
              .filter(Boolean)
          : [],
        isPublished: checkboxes.confirm,
        isActive: checkboxes.publicize,
        downloadEnabled: checkboxes.downloadEnabled,
        captionsUrl: formData.captionsUrl?.trim() || undefined,
        lyricsText: formData.lyricsText !== undefined ? formData.lyricsText : undefined,
      };

      await updateAdminMedia({ id: mediaId, ...submitData }).unwrap();
      toast.success("Media updated successfully!");
      onSubmit?.(submitData);
      onTabChange("Uploaded Contents");
    } catch (err) {
      console.error("Failed to update media:", err);
      toast.error(err?.data?.message || err?.message || "Failed to update media");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-black text-white min-h-screen p-8 flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-black text-white min-h-screen p-8 flex flex-col items-center justify-center gap-4">
        <div className="text-rose-400 text-base">
          Error: {error?.data?.message || error?.message || "Failed to load media for editing."}
        </div>
        <button
          onClick={() => onTabChange("Uploaded Contents")}
          className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg text-sm"
        >
          Return to Uploaded Contents
        </button>
      </div>
    );
  }

  const activeGenreList = GENRE_OPTIONS[formData.type] || [
    ...GENRE_OPTIONS.movie,
    ...GENRE_OPTIONS.music,
  ];

  return (
    <div className="bg-black text-white p-4 sm:p-6 min-h-screen font-inter">
      <div className="max-w-screen-sm sm:max-w-screen-md lg:max-w-6xl mx-auto">
        {/* Header & Preview Player */}
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center mb-4 sm:mb-6">
            <button
              onClick={() => onTabChange("Uploaded Contents")}
              className="mr-3 sm:mr-4 p-1 hover:bg-gray-800 rounded transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <h1 className="text-lg sm:text-xl font-semibold font-lexend">Edit Media</h1>
          </div>

            {isPreviewLoading && !playableMedia?.streamUrl ? (
              <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-6 flex items-center justify-center gap-3 text-gray-400">
                <div className="w-5 h-5 border-2 border-[#FF725E] border-t-transparent rounded-full animate-spin" />
                <span className="text-sm font-medium">Loading playback stream...</span>
              </div>
            ) : playableMedia ? (
              <div className="rounded-xl overflow-hidden border border-gray-800 bg-gray-900/60 p-2 shadow-2xl">
                {(formData.type || playableMedia.type) === "music" ||
                (formData.type || playableMedia.type) === "podcast" ||
                playableMedia.mimeType?.startsWith("audio/") ? (
                  <MusicPlayer media={playableMedia} />
                ) : (
                  <VideoPlayer media={playableMedia} />
                )}
              </div>
            ) : null}
        </div>

        {/* Thumbnail & Primary Info */}
        <div className="flex flex-col sm:flex-row gap-6 mb-8">
          {/* Thumbnail Box */}
          <div className="w-full sm:w-1/3 flex flex-col justify-start">
            <h2 className="text-xs sm:text-sm font-medium mb-3 text-gray-300">Thumbnail Preview</h2>
            <div className="w-full h-40 sm:h-48 bg-gray-900 rounded-xl overflow-hidden mb-3 border border-gray-800 flex items-center justify-center">
              <img
                src={thumbnailPreview}
                alt="Thumbnail"
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src =
                    "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='144' height='80' viewBox='0 0 144 80'><rect width='100%' height='100%' fill='%231f2937'/><path d='M60 25v30l24-15z' fill='%23FF725E'/></svg>";
                }}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="file"
                accept="image/jpeg,image/png,image/gif,image/webp"
                onChange={handleThumbnailChange}
                ref={fileInputRef}
                className="hidden"
              />
              <button
                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                className="bg-[#FF725E] hover:bg-[#ff5d46] text-white px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors"
              >
                Choose File
              </button>
              {thumbnailFile && (
                <button
                  type="button"
                  onClick={() => setPendingThumbnailCrop(thumbnailFile)}
                  className="bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors"
                >
                  Crop
                </button>
              )}
              {thumbnailFile && (
                <button
                  onClick={clearThumbnail}
                  className="text-rose-400 hover:text-rose-300 text-sm px-2 py-1"
                  title="Remove chosen thumbnail"
                >
                  ✕
                </button>
              )}
              <span className="text-gray-400 text-xs truncate max-w-[140px]">
                {thumbnailFile ? thumbnailFile.name : "Default artwork"}
              </span>
            </div>
          </div>

          {/* Form Fields: Title, Genre, Visibility */}
          <div className="w-full sm:w-2/3 flex flex-col gap-4">
            <div>
              <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
                Title <span className="text-[#FF725E]">*</span>
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleInputChange("title", e.target.value)}
                placeholder="Content Title"
                className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
                  Genre
                </label>
                <select
                  value={formData.genre}
                  onChange={(e) => handleInputChange("genre", e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#FF725E] capitalize"
                >
                  <option value="">Select genre</option>
                  {activeGenreList.map((g) => (
                    <option key={g} value={g} className="capitalize">
                      {g.charAt(0).toUpperCase() + g.slice(1)}
                    </option>
                  ))}
                  {formData.genre && !activeGenreList.includes(formData.genre.toLowerCase()) && (
                    <option value={formData.genre} className="capitalize">
                      {formData.genre}
                    </option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
                  Visibility
                </label>
                <select
                  value={formData.visibility}
                  onChange={(e) => handleInputChange("visibility", e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#FF725E]"
                >
                  <option value="public">🌐 Public (All Users)</option>
                  <option value="unlisted">🔗 Unlisted (Direct Link / Campaigns)</option>
                  <option value="private">🔒 Private (Admins Only)</option>
                </select>
                <div className="mt-1.5 text-[11px] leading-relaxed p-2 rounded bg-gray-900/90 border border-gray-800">
                  {formData.visibility === "public" && (
                    <span className="text-emerald-300">
                      <strong>🌐 Public:</strong> Discoverable in global search, homepage carousels, and browse feeds. All users can view.
                    </span>
                  )}
                  {formData.visibility === "unlisted" && (
                    <span className="text-amber-300">
                      <strong>🔗 Unlisted:</strong> Hidden from public search & browse feeds. Only accessible via direct deep-link or campaign ID.
                    </span>
                  )}
                  {formData.visibility === "private" && (
                    <span className="text-purple-300">
                      <strong>🔒 Private:</strong> Completely locked from all users and consumer app endpoints. Only visible to admins in this portal.
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
                  Artist / Uploader
                </label>
                <input
                  type="text"
                  value={formData.artistName}
                  disabled
                  className="w-full bg-gray-900/60 border border-gray-800 rounded-lg px-3.5 py-2 text-sm text-gray-400 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
                  Media Type
                </label>
                <select
                  value={formData.type}
                  onChange={(e) => handleInputChange("type", e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-[#FF725E] capitalize"
                >
                  <option value="movie">Movie / Video</option>
                  <option value="music">Music / Audio</option>
                  <option value="podcast">Podcast</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* Description & Tags */}
        <div className="space-y-5">
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => handleInputChange("description", e.target.value)}
              rows={4}
              placeholder="Add release description or synopsis..."
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] resize-none"
            />
          </div>

          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Tags
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Type tag and press Enter"
                value={currentTag}
                onChange={handleTagInput}
                onKeyDown={handleTagKeyDown}
                className="flex-1 min-w-[200px] bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
              <button
                onClick={handleAddTag}
                disabled={!currentTag.trim()}
                className="bg-[#FF725E] hover:bg-[#ff5d46] disabled:opacity-50 text-white px-4 py-2 rounded-lg text-xs font-medium transition-colors"
              >
                Add Tag
              </button>
            </div>
            {formData.tags && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {formData.tags
                  .split(",")
                  .filter((t) => t.trim())
                  .map((tag, idx) => (
                    <span
                      key={idx}
                      className="bg-gray-800 text-gray-200 border border-gray-700 px-2.5 py-0.5 rounded-full text-xs flex items-center gap-1.5"
                    >
                      <span>{tag.trim()}</span>
                      <button
                        onClick={() => removeTag(tag)}
                        className="text-gray-400 hover:text-rose-400 text-sm"
                      >
                        ×
                      </button>
                    </span>
                  ))}
              </div>
            )}
          </div>

          {/* Subtitles & Closed Captions URL */}
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Closed Captions / Subtitles URL (.VTT / .SRT) (Optional)
            </label>
            <input
              type="url"
              placeholder="https://.../captions.vtt or .srt"
              value={formData.captionsUrl}
              onChange={(e) => handleInputChange("captionsUrl", e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
            <p className="text-[11px] text-gray-500 mt-1">
              Supports progressive WebVTT or SRT subtitles stream for in-player Closed Captions.
            </p>
          </div>

          {/* Synchronized Karaoke Lyrics Editor (.LRC / Plain text) */}
          <LyricsEditor
            value={formData.lyricsText}
            onChange={(val) => handleInputChange("lyricsText", val)}
            disabled={isSubmitting || isUpdating}
          />

          {/* Publication and Status Checkboxes */}
          <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider">
              Publishing & Availability
            </h3>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="confirmPublish"
                checked={checkboxes.confirm}
                onChange={() => handleCheckboxChange("confirm")}
                className="w-4 h-4 accent-[#FF725E] bg-gray-800 border-gray-700 rounded"
              />
              <label htmlFor="confirmPublish" className="text-xs sm:text-sm text-gray-200 cursor-pointer">
                Publish Live to Catalog (visible to app subscribers)
              </label>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="activeStatus"
                checked={checkboxes.publicize}
                onChange={() => handleCheckboxChange("publicize")}
                className="w-4 h-4 accent-[#FF725E] bg-gray-800 border-gray-700 rounded"
              />
              <label htmlFor="activeStatus" className="text-xs sm:text-sm text-gray-200 cursor-pointer">
                Active Content (enable streaming & availability)
              </label>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                id="downloadEnabledStatus"
                checked={Boolean(checkboxes.downloadEnabled)}
                onChange={() => handleCheckboxChange("downloadEnabled")}
                className="w-4 h-4 accent-[#FF725E] bg-gray-800 border-gray-700 rounded"
              />
              <label htmlFor="downloadEnabledStatus" className="text-xs sm:text-sm text-gray-200 cursor-pointer">
                Allow Offline Downloads (for Platinum &amp; Diamond subscribers)
              </label>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-3 pt-3">
            <button
              onClick={() => onTabChange("Uploaded Contents")}
              disabled={isSubmitting || isUpdating}
              className="px-5 py-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-xs sm:text-sm font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting || isUpdating}
              className={`px-6 py-2.5 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs sm:text-sm font-medium transition-colors shadow-sm ${
                isSubmitting || isUpdating ? "opacity-60 cursor-not-allowed" : ""
              }`}
            >
              {isSubmitting || isUpdating ? "Saving Changes..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
      <ImageCropperModal
        isOpen={Boolean(pendingThumbnailCrop)}
        file={pendingThumbnailCrop}
        profileKey={getMediaCropProfileKey(formData.type)}
        sampleTitle={formData.title}
        sampleSubtitle={media?.artistName || media?.artist?.name || "Artist"}
        onClose={() => setPendingThumbnailCrop(null)}
        onConfirm={(croppedFile) => {
          setThumbnailFile(croppedFile);
          setThumbnailPreview(URL.createObjectURL(croppedFile));
        }}
      />
    </div>
  );
}