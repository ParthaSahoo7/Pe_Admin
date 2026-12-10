import { useState, useRef, useEffect, useMemo } from "react";
import {
  useInitiateUploadMutation,
  useGetPresignedUrlsMutation,
  useCompleteUploadMutation,
  useInitiateThumbnailUploadMutation,
} from "../store/features/mediaApi";
import { useGetAdminArtistsQuery } from "../store/features/adminApi";
import defaultArtistImg from "../assets/artist.jpg";
import { toast } from "react-toastify";
import axios from "axios";
import UploadedContents from "./UploadedContents";
import Draft from "./Draft";
import MediaEdit from "./MediaEdit";
import Archive from "./Archive";
import LyricsEditor from "./LyricsEditor";
import ImageCropperModal from "./ImageCropperModal";
import { getMediaCropProfileKey } from "../utils/imageCropProfiles";
import {
  UploadCloud,
  Image as ImageIcon,
  Film,
  Music,
  Mic,
  CheckCircle2,
  AlertCircle,
  X,
  Info,
  Sparkles,
  RefreshCw,
  FileVideo,
  FileAudio,
  Lock,
  Search,
  Users,
  Check,
  UserPlus,
  Plus,
} from "lucide-react";

const GENRES_BY_TYPE = {
  movie: [
    "action",
    "comedy",
    "drama",
    "horror",
    "thriller",
    "sci-fi",
    "romance",
    "documentary",
    "animation",
    "adventure",
    "crime",
    "fantasy",
  ],
  music: [
    "pop",
    "hip-hop",
    "rock",
    "r&b",
    "electronic",
    "classical",
    "jazz",
    "country",
    "indie",
    "latin",
    "metal",
    "soul",
  ],
  podcast: [
    "technology",
    "business",
    "comedy",
    "education",
    "news",
    "true crime",
    "health",
    "society",
    "science",
    "sports",
    "culture",
  ],
};

const MAX_MEDIA_FILE_BYTES = 5 * 1024 * 1024 * 1024; // 5GB

const getMultipartChunkSize = (fileSize = 0) => {
  if (fileSize >= 1024 * 1024 * 1024) return 16 * 1024 * 1024; // 16MB chunks for 1GB–5GB
  if (fileSize >= 250 * 1024 * 1024) return 10 * 1024 * 1024; // 10MB chunks for 250MB–1GB
  return 5 * 1024 * 1024; // 5MB S3 minimum part size
};

const formatFileSize = (bytes) => {
  if (!bytes || bytes === 0) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
};

export default function MediaUpload() {
  const [activeTab, setActiveTab] = useState("Upload");
  const [editMediaId, setEditMediaId] = useState(null);

  // Staged files (held locally until user clicks Submit)
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [thumbnailFile, setThumbnailFile] = useState(null);
  const [thumbnailPreview, setThumbnailPreview] = useState(null);
  const [pendingThumbnailCrop, setPendingThumbnailCrop] = useState(null);

  // Form Metadata
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "music",
    genres: "",
    name: "",
    role: "Artist",
    artistId: null,
    tags: [],
    visibility: "public",
    isPremium: false,
    downloadEnabled: true,
    originalContent: true,
    allowPromotion: true,
    captionsUrl: "",
    lyricsText: "",
  });

  // Artist Directory & Selection Modal State
  const { data: artistsData, isLoading: isLoadingArtists } = useGetAdminArtistsQuery();
  const [isArtistModalOpen, setIsArtistModalOpen] = useState(false);
  const [artistSearchQuery, setArtistSearchQuery] = useState("");
  const [artistGenreFilter, setArtistGenreFilter] = useState("all");
  const [selectedArtist, setSelectedArtist] = useState(null);
  const [customArtistNameInput, setCustomArtistNameInput] = useState("");
  const artistSearchInputRef = useRef(null);

  const artistsList = useMemo(() => {
    if (!artistsData) return [];
    let list = [];
    if (Array.isArray(artistsData)) list = artistsData;
    else if (Array.isArray(artistsData.data)) list = artistsData.data;
    else if (Array.isArray(artistsData.artists)) list = artistsData.artists;
    // Only show active artists
    return list.filter((artist) => Boolean(artist) && artist.isActive !== false);
  }, [artistsData]);

  const uniqueArtistGenres = useMemo(() => {
    const set = new Set();
    artistsList.forEach((a) => {
      if (Array.isArray(a.genres)) {
        a.genres.forEach((g) => g && set.add(g.toLowerCase()));
      }
    });
    return Array.from(set);
  }, [artistsList]);

  const filteredArtists = useMemo(() => {
    let list = artistsList;
    if (artistGenreFilter !== "all") {
      list = list.filter((a) =>
        Array.isArray(a.genres) && a.genres.some((g) => g.toLowerCase() === artistGenreFilter.toLowerCase())
      );
    }
    const q = artistSearchQuery.trim().toLowerCase();
    if (!q) return list;
    return list.filter((a) => {
      const nameMatch = a.name?.toLowerCase().includes(q);
      const bioMatch = a.bio?.toLowerCase().includes(q);
      const genreMatch = Array.isArray(a.genres) && a.genres.some((g) => g.toLowerCase().includes(q));
      return nameMatch || bioMatch || genreMatch;
    });
  }, [artistsList, artistGenreFilter, artistSearchQuery]);

  // Focus search input when modal opens
  useEffect(() => {
    if (isArtistModalOpen) {
      setTimeout(() => {
        artistSearchInputRef.current?.focus();
      }, 100);
    } else {
      setArtistSearchQuery("");
      setArtistGenreFilter("all");
      setCustomArtistNameInput("");
    }
  }, [isArtistModalOpen]);

  const [currentTag, setCurrentTag] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [progressPhase, setProgressPhase] = useState("");
  const [error, setError] = useState("");

  const fileInputRef = useRef(null);
  const thumbnailInputRef = useRef(null);

  const [initiateUpload] = useInitiateUploadMutation();
  const [getPresignedUrls] = useGetPresignedUrlsMutation();
  const [completeUpload] = useCompleteUploadMutation();
  const [initiateThumbnailUpload] = useInitiateThumbnailUploadMutation();

  // Create & revoke object URLs cleanly
  useEffect(() => {
    if (file) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setPreviewUrl(null);
    }
  }, [file]);

  useEffect(() => {
    if (thumbnailFile) {
      const url = URL.createObjectURL(thumbnailFile);
      setThumbnailPreview(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setThumbnailPreview(null);
    }
  }, [thumbnailFile]);

  const activeGenreList = useMemo(() => {
    return GENRES_BY_TYPE[formData.type] || GENRES_BY_TYPE.music;
  }, [formData.type]);

  const handleInputChange = (field, value) => {
    setFormData((prev) => {
      const updated = { ...prev, [field]: value };
      // When changing type, reset genre if not matching
      if (field === "type") {
        const nextGenres = GENRES_BY_TYPE[value] || [];
        if (!nextGenres.includes(prev.genres.toLowerCase())) {
          updated.genres = nextGenres[0] || "";
        }
      }
      return updated;
    });
  };

  const handleTagInput = (e) => {
    setCurrentTag(e.target.value);
  };

  const handleTagKeyDown = (e) => {
    if (e.key === "Enter" && currentTag.trim()) {
      e.preventDefault();
      addCurrentTag();
    }
  };

  const addCurrentTag = () => {
    const trimmed = currentTag.trim();
    if (trimmed && !formData.tags.includes(trimmed)) {
      setFormData((prev) => ({
        ...prev,
        tags: [...prev.tags, trimmed],
      }));
      setCurrentTag("");
    }
  };

  const removeTag = (indexToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((_, i) => i !== indexToRemove),
    }));
  };

  const handleSelectArtist = (artist) => {
    setSelectedArtist(artist);
    setFormData((prev) => {
      const updated = {
        ...prev,
        name: artist.name,
        artistId: artist._id,
      };
      if (Array.isArray(artist.genres) && artist.genres.length > 0 && (!prev.genres || prev.genres === "")) {
        const matchingGenre = activeGenreList.find((g) =>
          artist.genres.some((ag) => ag.toLowerCase() === g.toLowerCase())
        );
        if (matchingGenre) {
          updated.genres = matchingGenre;
        } else if (artist.genres[0]) {
          updated.genres = artist.genres[0].toLowerCase();
        }
      }
      return updated;
    });
    setIsArtistModalOpen(false);
    toast.success(`Selected artist "${artist.name}"`);
  };

  const handleUseCustomArtist = (nameToUse) => {
    const cleanName = (nameToUse || customArtistNameInput || artistSearchQuery).trim();
    if (!cleanName) {
      toast.error("Please enter a creator name.");
      return;
    }
    setSelectedArtist(null);
    setFormData((prev) => ({
      ...prev,
      name: cleanName,
      artistId: null,
    }));
    setIsArtistModalOpen(false);
    toast.info(`Set creator name: "${cleanName}"`);
  };

  const handleClearArtist = () => {
    setSelectedArtist(null);
    setFormData((prev) => ({
      ...prev,
      name: "",
      artistId: null,
    }));
  };

  // Local media file selection (does NOT start upload immediately)
  const handleFileChange = (e) => {
    setError("");
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const allowedTypes = [
      "video/mp4",
      "video/quicktime",
      "video/x-msvideo",
      "video/webm",
      "audio/mpeg",
      "audio/mp3",
      "audio/wav",
      "audio/x-m4a",
    ];

    const isAllowed =
      allowedTypes.includes(selectedFile.type) ||
      /\.(mp4|mov|avi|webm|mp3|wav|m4a)$/i.test(selectedFile.name);

    if (!isAllowed) {
      setError("Please select a valid media file (MP4, MOV, AVI, MP3, WAV).");
      toast.error("Invalid media format. Supported: MP4, MOV, AVI, MP3, WAV.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (selectedFile.size > MAX_MEDIA_FILE_BYTES) {
      setError("Media file exceeds the 5GB limit.");
      toast.error("File exceeds 5GB maximum limit.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setFile(selectedFile);
  };

  const clearFile = () => {
    setFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Upfront thumbnail file selection
  const handleThumbnailChange = (e) => {
    setError("");
    const selectedFile = e.target.files?.[0];
    if (!selectedFile) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    const isAllowed =
      allowedTypes.includes(selectedFile.type) ||
      /\.(jpg|jpeg|png|webp|gif)$/i.test(selectedFile.name);

    if (!isAllowed) {
      setError("Please select a valid image file (JPG, PNG, WebP).");
      toast.error("Invalid image format. Supported: JPG, PNG, WebP.");
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
      return;
    }

    if (selectedFile.size > 10 * 1024 * 1024) {
      setError("Thumbnail file exceeds 10MB limit.");
      toast.error("Thumbnail file exceeds 10MB limit.");
      if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
      return;
    }

    setPendingThumbnailCrop(selectedFile);
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
  };

  const clearThumbnail = () => {
    setThumbnailFile(null);
    if (thumbnailInputRef.current) thumbnailInputRef.current.value = "";
  };

  // Coordinated Upload Execution (triggers only when user clicks Submit)
  const handleStartUpload = async (forcedVisibility = null) => {
    const targetVisibility = forcedVisibility || formData.visibility || "public";

    // Validations
    if (!file) {
      setError("Please choose a video or audio file to upload.");
      toast.error("Please choose a video or audio file.", { toastId: "media-req" });
      return;
    }

    if (!formData.title.trim()) {
      setError("Please enter a title for this content.");
      toast.error("Title is required.", { toastId: "title-req" });
      return;
    }

    if (!formData.type) {
      setError("Please select a content type (Movie, Music, or Podcast).");
      toast.error("Content type is required.", { toastId: "type-req" });
      return;
    }

    if (!formData.name.trim()) {
      setError("Please enter the artist or creator name.");
      toast.error("Artist name is required.", { toastId: "artist-req" });
      return;
    }

    const finalGenre = formData.genres || activeGenreList[0] || "general";

    setUploading(true);
    setUploadProgress(0);
    setError("");

    try {
      // Step 1: Initiate Multipart S3 Upload for Media File
      setProgressPhase("Step 1 of 3: Initializing media upload...");
      setUploadProgress(5);

      const initiateResponse = await initiateUpload({
        filename: file.name,
        contentType: file.type || "video/mp4",
      }).unwrap();

      const uploadData = initiateResponse?.data || initiateResponse;
      const uploadId = uploadData?.uploadId;
      const key = uploadData?.key;

      if (!uploadId || !key) {
        throw new Error("Unable to obtain uploadId or S3 key from initiate upload response.");
      }

      const chunkSize = getMultipartChunkSize(file?.size || 0);
      const calculatedParts = Math.ceil((file?.size || 0) / chunkSize);
      const partNumbers = Math.max(1, Number.isFinite(calculatedParts) && calculatedParts > 0 ? calculatedParts : 1);

      setProgressPhase(`Step 1 of 3: Requesting presigned URLs for ${partNumbers} part${partNumbers > 1 ? "s" : ""}...`);
      setUploadProgress(10);

      const presignedResponse = await getPresignedUrls({
        uploadId,
        key,
        partNumbers: Number(partNumbers),
      }).unwrap();

      const urls = Array.isArray(presignedResponse?.data)
        ? presignedResponse.data
        : Array.isArray(presignedResponse)
        ? presignedResponse
        : presignedResponse?.data?.urls || [];

      if (!Array.isArray(urls) || urls.length === 0) {
        throw new Error("Failed to receive presigned upload URLs from server.");
      }

      // Upload parts with bounded concurrency (3 parallel) and ascending PartNumber order
      const totalBytes = Math.max(1, file.size || 1);
      const loadedByPart = new Array(partNumbers).fill(0);
      const parts = new Array(partNumbers);
      let nextPartIdx = 0;
      let completedParts = 0;
      const concurrency = Math.min(3, partNumbers);

      const uploadWorker = async () => {
        while (true) {
          const i = nextPartIdx++;
          if (i >= partNumbers) break;

          const start = i * chunkSize;
          const end = Math.min(start + chunkSize, file.size);
          const chunk = file.slice(start, end);

          const foundPart = urls.find((u) => u.partNumber === i + 1);
          if (!foundPart || !foundPart.url) {
            throw new Error(`Missing presigned URL for part ${i + 1}`);
          }
          const { partNumber, url } = foundPart;
          setProgressPhase(`Step 1 of 3: Uploading media (${completedParts}/${partNumbers} parts)...`);

          const response = await axios.put(url, chunk, {
            headers: { "Content-Type": file.type || "application/octet-stream" },
            onUploadProgress: (progressEvent) => {
              loadedByPart[i] = Math.min(chunk.size, progressEvent.loaded || 0);
              const totalLoaded = loadedByPart.reduce((sum, n) => sum + n, 0);
              const overallPercent = 10 + (totalLoaded / totalBytes) * 65; // 10% - 75%
              setUploadProgress(Math.min(75, Math.round(overallPercent)));
            },
          });

          loadedByPart[i] = chunk.size;
          completedParts += 1;
          setProgressPhase(`Step 1 of 3: Uploading media (${completedParts}/${partNumbers} parts)...`);

          const etag = response.headers?.etag || response.headers?.ETag || response.headers?.['etag'];
          parts[i] = {
            ETag: etag,
            PartNumber: partNumber,
          };
        }
      };

      await Promise.all(Array.from({ length: concurrency }, () => uploadWorker()));

      setUploadProgress(75);

      // Step 2: Upload Upfront Thumbnail if selected
      let thumbnailKey = null;
      if (thumbnailFile) {
        setProgressPhase("Step 2 of 3: Uploading thumbnail artwork...");
        setUploadProgress(80);

        const thumbInitiate = await initiateThumbnailUpload({
          filename: thumbnailFile.name,
          contentType: thumbnailFile.type,
        }).unwrap();

        const thumbData = thumbInitiate?.data || thumbInitiate;
        const presignedUrl = thumbData?.presignedUrl;
        const tKey = thumbData?.key;
        thumbnailKey = tKey;

        if (presignedUrl) {
          await axios.put(presignedUrl, thumbnailFile, {
            headers: { "Content-Type": thumbnailFile.type },
            onUploadProgress: (progressEvent) => {
              const progress = progressEvent.loaded / (progressEvent.total || thumbnailFile.size);
              setUploadProgress(80 + Math.round(progress * 12)); // 80% - 92%
            },
          });
        }
        setUploadProgress(92);
      }

      // Step 3: Complete upload on backend & initiate MediaConvert transcoding
      setProgressPhase("Step 3 of 3: Finalizing media package & starting transcoding...");
      setUploadProgress(95);

      await completeUpload({
        uploadId,
        key,
        parts,
        thumbnailKey,
        formData: {
          title: formData.title.trim(),
          description: formData.description.trim(),
          genres: finalGenre,
          type: formData.type,
          name: formData.name.trim(),
          role: formData.role.trim() || "Artist",
          artistId: formData.artistId || undefined,
          tags: formData.tags,
          visibility: targetVisibility,
          isPremium: formData.isPremium,
          downloadEnabled: formData.downloadEnabled,
          thumbnailKey,
          originalContent: formData.originalContent,
          allowPromotion: formData.allowPromotion,
          captionsUrl: formData.captionsUrl?.trim() || undefined,
          lyricsText: formData.lyricsText?.trim() ? formData.lyricsText : undefined,
        },
      }).unwrap();

      setUploadProgress(100);
      setProgressPhase("Upload Complete!");
      toast.success("Media uploaded successfully! Transcoding has started.", {
        toastId: "upload-success",
      });

      // Clear local staging
      clearFile();
      clearThumbnail();
      setFormData({
        title: "",
        description: "",
        type: "music",
        genres: "",
        name: "",
        role: "Artist",
        artistId: null,
        tags: [],
        visibility: "public",
        isPremium: false,
        downloadEnabled: true,
        originalContent: true,
        allowPromotion: true,
        captionsUrl: "",
        lyricsText: "",
      });
      setSelectedArtist(null);

      // Smoothly redirect directly to "Uploaded Contents"
      handleTabChange("Uploaded Contents");
    } catch (err) {
      console.error("Upload error:", err);
      const errMsg =
        err?.data?.message ||
        err?.message ||
        "Failed to upload media. Please check your network and try again.";
      setError(errMsg);
      toast.error(errMsg, { toastId: "upload-err" });
    } finally {
      setUploading(false);
    }
  };

  const handleTabChange = (tab, mediaId = null) => {
    setActiveTab(tab);
    setEditMediaId(mediaId);
  };

  if (activeTab === "Uploaded Contents") {
    return <UploadedContents onTabChange={handleTabChange} />;
  }
  if (activeTab === "Drafts") {
    return <Draft onTabChange={handleTabChange} />;
  }
  if (activeTab === "Archive") {
    return <Archive onTabChange={handleTabChange} />;
  }
  if (activeTab === "Edit") {
    return <MediaEdit key={editMediaId} mediaId={editMediaId} onTabChange={handleTabChange} />;
  }

  return (
    <div className="bg-black text-white p-4 sm:p-6 flex flex-col min-h-screen">
      {/* Header & Navigation */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">Media Ingest</h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
            Upload new movies, music tracks, and podcast episodes with artwork and metadata
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-4 sm:gap-8 mb-6 sm:mb-8 border-b border-gray-800">
        <button
          onClick={() => handleTabChange("Upload")}
          className={`px-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "Upload"
              ? "border-[#FF725E] text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Upload New
        </button>
        <button
          onClick={() => handleTabChange("Uploaded Contents")}
          className={`px-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "Uploaded Contents"
              ? "border-[#FF725E] text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Uploaded Contents
        </button>
        <button
          onClick={() => handleTabChange("Drafts")}
          className={`px-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "Drafts"
              ? "border-[#FF725E] text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Drafts
        </button>
        <button
          onClick={() => handleTabChange("Archive")}
          className={`px-1 py-3 text-sm font-semibold border-b-2 transition-colors ${
            activeTab === "Archive"
              ? "border-[#FF725E] text-white"
              : "border-transparent text-gray-400 hover:text-white"
          }`}
        >
          Archive
        </button>
      </div>

      {/* Upload Cards Grid: Media File + Upfront Thumbnail Poster */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* 1. Media File Upload Card */}
        <div className="bg-gradient-to-b from-gray-900/90 to-gray-950 p-5 rounded-2xl border border-gray-800 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-[#FF725E]/20 text-[#FF725E]">
                  <UploadCloud className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold font-lexend text-white">1. Select Media File</h2>
                  <p className="text-xs text-gray-400">Audio or Video file to transcode and stream</p>
                </div>
              </div>
              {file && (
                <span className="text-[11px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Ready to Upload
                </span>
              )}
            </div>

            <input
              type="file"
              accept=".mp4,.mov,.avi,.webm,.mp3,.wav,.m4a"
              onChange={handleFileChange}
              ref={fileInputRef}
              className="hidden"
              disabled={uploading}
            />

            {!file ? (
              <div
                onClick={() => !uploading && fileInputRef.current?.click()}
                className="border-2 border-dashed border-gray-700 hover:border-[#FF725E] rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-950/40 group mt-2"
              >
                <div className="p-3 rounded-full bg-gray-800 group-hover:bg-[#FF725E]/20 text-gray-400 group-hover:text-[#FF725E] transition-colors mb-3">
                  <UploadCloud className="w-8 h-8" />
                </div>
                <p className="text-sm font-medium text-white mb-1">Click to select video or audio file</p>
                <p className="text-xs text-gray-400 text-center">
                  MP4, MOV, AVI, WEBM, MP3, WAV · Up to 5GB
                </p>
                <button
                  type="button"
                  className="mt-4 bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
                >
                  Browse Files
                </button>
              </div>
            ) : (
              <div className="mt-2 bg-gray-950/80 rounded-xl p-4 border border-gray-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5 truncate mr-2">
                    <span className="p-2 rounded-lg bg-gray-800 text-[#FF725E] flex-shrink-0">
                      {file.type?.includes("audio") ? (
                        <FileAudio className="w-5 h-5" />
                      ) : (
                        <FileVideo className="w-5 h-5" />
                      )}
                    </span>
                    <div className="truncate">
                      <p className="text-sm font-medium text-white truncate">{file.name}</p>
                      <p className="text-xs text-gray-400">
                        {formatFileSize(file.size)} · {file.type || "media"}
                      </p>
                    </div>
                  </div>
                  {!uploading && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-xs text-gray-300 hover:text-white px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 transition-colors"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={clearFile}
                        className="p-1 text-gray-400 hover:text-rose-400 transition-colors rounded hover:bg-gray-800"
                        title="Remove file"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Local Preview Player */}
                {previewUrl && (
                  <div className="mt-3 bg-black/60 rounded-lg overflow-hidden border border-gray-800 flex items-center justify-center max-h-48">
                    {file.type?.includes("audio") ? (
                      <div className="p-4 w-full">
                        <audio src={previewUrl} controls className="w-full" />
                      </div>
                    ) : (
                      <video
                        src={previewUrl}
                        controls
                        className="w-full max-h-48 object-contain bg-black"
                      />
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-3">
            Note: The file will start uploading to S3 once you click &quot;Upload &amp; Submit&quot; below.
          </p>
        </div>

        {/* 2. Upfront Thumbnail / Poster Card */}
        <div className="bg-gradient-to-b from-gray-900/90 to-gray-950 p-5 rounded-2xl border border-gray-800 flex flex-col justify-between shadow-xl">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="p-2 rounded-xl bg-purple-500/20 text-purple-400">
                  <ImageIcon className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-semibold font-lexend text-white">2. Select Poster Artwork</h2>
                  <p className="text-xs text-gray-400">Visual thumbnail displayed on mobile &amp; web feeds</p>
                </div>
              </div>
              {thumbnailFile && (
                <span className="text-[11px] bg-purple-500/10 text-purple-300 border border-purple-500/30 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                  <CheckCircle2 className="w-3 h-3" /> Artwork Selected
                </span>
              )}
            </div>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleThumbnailChange}
              ref={thumbnailInputRef}
              className="hidden"
              disabled={uploading}
            />

            {!thumbnailFile ? (
              <div
                onClick={() => !uploading && thumbnailInputRef.current?.click()}
                className="border-2 border-dashed border-gray-700 hover:border-purple-500 rounded-xl p-8 flex flex-col items-center justify-center cursor-pointer transition-colors bg-gray-950/40 group mt-2"
              >
                <div className="p-3 rounded-full bg-gray-800 group-hover:bg-purple-500/20 text-gray-400 group-hover:text-purple-400 transition-colors mb-3">
                  <ImageIcon className="w-8 h-8" />
                </div>
                <p className="text-sm font-medium text-white mb-1">Click to select thumbnail image</p>
                <p className="text-xs text-gray-400 text-center">
                  JPG, PNG, WebP · 16:9 Aspect Ratio recommended · Up to 10MB
                </p>
                <button
                  type="button"
                  className="mt-4 bg-purple-600 hover:bg-purple-500 text-white text-xs font-medium px-4 py-2 rounded-lg transition-colors shadow-sm"
                >
                  Choose Artwork
                </button>
              </div>
            ) : (
              <div className="mt-2 bg-gray-950/80 rounded-xl p-4 border border-gray-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="truncate mr-2">
                    <p className="text-sm font-medium text-white truncate">{thumbnailFile.name}</p>
                    <p className="text-xs text-gray-400">{formatFileSize(thumbnailFile.size)}</p>
                  </div>
                  {!uploading && (
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setPendingThumbnailCrop(thumbnailFile)}
                        className="text-xs text-purple-200 hover:text-white px-2.5 py-1 rounded bg-purple-600/30 hover:bg-purple-600/50 border border-purple-500/40 transition-colors"
                      >
                        Crop
                      </button>
                      <button
                        type="button"
                        onClick={() => thumbnailInputRef.current?.click()}
                        className="text-xs text-gray-300 hover:text-white px-2.5 py-1 rounded bg-gray-800 hover:bg-gray-700 transition-colors"
                      >
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={clearThumbnail}
                        className="p-1 text-gray-400 hover:text-rose-400 transition-colors rounded hover:bg-gray-800"
                        title="Remove artwork"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Local Artwork Preview */}
                {thumbnailPreview && (
                  <div className="mt-3 relative w-full h-36 bg-black rounded-lg overflow-hidden border border-gray-800 flex items-center justify-center">
                    <img
                      src={thumbnailPreview}
                      alt="Thumbnail Preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-[11px] text-gray-500 mt-3">
            Selecting artwork now attaches it immediately during media creation with zero extra popup steps.
          </p>
        </div>
      </div>

      {/* Metadata Form Section */}
      <div className="bg-gradient-to-b from-gray-900/80 to-gray-950 p-6 rounded-2xl border border-gray-800 shadow-xl mb-6">
        <h3 className="text-base sm:text-lg font-semibold font-lexend text-white mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#FF725E]" />
          3. Media Details &amp; Settings
        </h3>

        {/* Content Type Selector */}
        <div className="mb-6">
          <label className="block text-xs sm:text-sm font-medium mb-2 text-gray-300">
            Content Type <span className="text-[#FF725E]">*</span>
          </label>
          <div className="grid grid-cols-3 gap-3 max-w-xl">
            {[
              { id: "music", label: "Music", icon: Music, desc: "Songs & Audio Tracks" },
              { id: "movie", label: "Movie / Video", icon: Film, desc: "Films, Series, Clips" },
              { id: "podcast", label: "Podcast", icon: Mic, desc: "Talks & Episodes" },
            ].map((t) => {
              const Icon = t.icon;
              const isSelected = formData.type === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleInputChange("type", t.id)}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    isSelected
                      ? "bg-[#FF725E]/15 border-[#FF725E] text-white shadow-md"
                      : "bg-gray-900/60 border-gray-800 text-gray-400 hover:bg-gray-800 hover:text-white"
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <Icon className={`w-4 h-4 ${isSelected ? "text-[#FF725E]" : "text-gray-400"}`} />
                    {isSelected && <span className="w-2 h-2 rounded-full bg-[#FF725E]" />}
                  </div>
                  <div>
                    <p className="text-sm font-semibold">{t.label}</p>
                    <p className="text-[10px] text-gray-400 line-clamp-1">{t.desc}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Input Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5">
          {/* Title */}
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Title <span className="text-[#FF725E]">*</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Inception Soundtrack, Episode 42, Summer Breeze"
              value={formData.title}
              onChange={(e) => handleInputChange("title", e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
          </div>

          {/* Genre (Dynamic based on Type) */}
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Genre <span className="text-[#FF725E]">*</span>
            </label>
            <select
              value={formData.genres}
              onChange={(e) => handleInputChange("genres", e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E] capitalize"
            >
              <option value="">Select genre</option>
              {activeGenreList.map((g) => (
                <option key={g} value={g} className="capitalize">
                  {g.charAt(0).toUpperCase() + g.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Artist / Creator Name Selector */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs sm:text-sm font-medium text-gray-300 flex items-center gap-1.5">
                <span>Artist / Creator Name</span>
                <span className="text-[#FF725E]">*</span>
              </label>
              <div className="flex items-center gap-2">
                {formData.name && (
                  <button
                    type="button"
                    onClick={handleClearArtist}
                    className="text-[11px] text-gray-400 hover:text-rose-400 transition-colors"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setIsArtistModalOpen(true)}
                  className="text-xs text-[#FF725E] hover:text-[#ff5d46] flex items-center gap-1 font-medium transition-colors"
                >
                  <Search className="w-3.5 h-3.5" />
                  <span>{formData.name ? "Change Artist" : "Browse Directory"}</span>
                </button>
              </div>
            </div>

            {selectedArtist ? (
              <div
                onClick={() => setIsArtistModalOpen(true)}
                className="group flex items-center justify-between p-2.5 rounded-xl bg-gray-900 border border-emerald-500/40 hover:border-emerald-500 cursor-pointer transition-all shadow-sm"
                title="Click to change selected artist"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={selectedArtist.profilePicture || defaultArtistImg}
                    alt={selectedArtist.name}
                    className="w-9 h-9 rounded-full object-cover border border-emerald-500/40 flex-shrink-0"
                    onError={(e) => {
                      e.currentTarget.src = defaultArtistImg;
                    }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-white truncate">{selectedArtist.name}</p>
                      <span className="text-[10px] bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded-full font-medium flex items-center gap-0.5">
                        <CheckCircle2 className="w-2.5 h-2.5" /> Verified
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400 truncate">
                      {Array.isArray(selectedArtist.genres) && selectedArtist.genres.length > 0
                        ? selectedArtist.genres.slice(0, 3).join(", ")
                        : selectedArtist.bio || "Directory Creator"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-gray-800 text-gray-300 group-hover:text-white group-hover:bg-gray-700 transition-colors">
                    Change
                  </span>
                </div>
              </div>
            ) : formData.name ? (
              <div
                onClick={() => setIsArtistModalOpen(true)}
                className="group flex items-center justify-between p-2.5 rounded-xl bg-gray-900 border border-amber-500/40 hover:border-amber-500 cursor-pointer transition-all shadow-sm"
                title="Click to select from directory or edit"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center justify-center font-bold text-xs flex-shrink-0">
                    {formData.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <p className="text-sm font-semibold text-white truncate">{formData.name}</p>
                      <span className="text-[10px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded-full font-medium">
                        Custom
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-400">Custom creator name</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0 ml-2">
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-gray-800 text-gray-300 group-hover:text-white group-hover:bg-gray-700 transition-colors">
                    Change
                  </span>
                </div>
              </div>
            ) : (
              <div
                onClick={() => setIsArtistModalOpen(true)}
                className="w-full bg-gray-900 border border-dashed border-gray-700 hover:border-[#FF725E] rounded-xl px-3.5 py-2.5 text-sm cursor-pointer transition-all flex items-center justify-between group"
              >
                <div className="flex items-center gap-2.5 text-gray-400 group-hover:text-gray-200">
                  <div className="w-7 h-7 rounded-full bg-gray-800 flex items-center justify-center text-gray-400 group-hover:text-[#FF725E] group-hover:bg-[#FF725E]/10 transition-colors">
                    <Users className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs sm:text-sm">Click to select artist or creator...</span>
                </div>
                <span className="text-xs bg-gray-800 text-gray-300 group-hover:bg-[#FF725E] group-hover:text-white px-2.5 py-1 rounded-lg transition-colors font-medium flex items-center gap-1">
                  <Search className="w-3 h-3" /> Select
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-[11px] text-gray-500 mt-1">
              <span>Links track to catalog &amp; artist profile</span>
              <button
                type="button"
                onClick={() => {
                  const val = prompt("Enter custom artist / creator name:", formData.name || "");
                  if (val && val.trim()) {
                    handleUseCustomArtist(val.trim());
                  }
                }}
                className="text-gray-400 hover:text-white underline transition-colors"
              >
                Enter manually
              </button>
            </div>
          </div>

          {/* Role */}
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Role / Credits
            </label>
            <input
              type="text"
              placeholder="e.g. Composer, Singer, Director, Host"
              value={formData.role}
              onChange={(e) => handleInputChange("role", e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
          </div>
        </div>

        {/* Visibility & Access Tier Selection */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-5 p-4 rounded-xl bg-gray-950/60 border border-gray-800/80">
          {/* Visibility */}
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300 flex items-center gap-1.5">
              <span>Visibility</span>
              <Info className="w-3.5 h-3.5 text-gray-400" />
            </label>
            <select
              value={formData.visibility}
              onChange={(e) => handleInputChange("visibility", e.target.value)}
              className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E]"
            >
              <option value="public">🌐 Public (Platform Wide - Search &amp; Feeds)</option>
              <option value="unlisted">🔗 Unlisted (Direct Share Link &amp; Campaigns Only)</option>
              <option value="private">🔒 Private (Admins Only - Hidden from App)</option>
            </select>
            <div className="mt-1.5 text-[11px] leading-relaxed p-2 rounded bg-gray-900/90 border border-gray-800">
              {formData.visibility === "public" && (
                <span className="text-emerald-300">
                  <strong>🌐 Public:</strong> Discoverable in global search, homepage carousels, and genre feeds. All app users can stream.
                </span>
              )}
              {formData.visibility === "unlisted" && (
                <span className="text-amber-300">
                  <strong>🔗 Unlisted:</strong> Hidden from public search &amp; feeds. Only users with a direct link or campaign ID can view.
                </span>
              )}
              {formData.visibility === "private" && (
                <span className="text-purple-300">
                  <strong>🔒 Private:</strong> Completely locked from all consumer app users. Visible only in this admin portal.
                </span>
              )}
            </div>
          </div>

          {/* Access Tier */}
          <div>
            <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
              Access Tier
            </label>
            <div className="grid grid-cols-2 gap-2 mt-1">
              <button
                type="button"
                onClick={() => handleInputChange("isPremium", false)}
                className={`p-2.5 rounded-xl border text-xs font-medium transition-colors text-center ${
                  !formData.isPremium
                    ? "bg-gray-800 border-[#FF725E] text-white"
                    : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                Free for all users
              </button>
              <button
                type="button"
                onClick={() => handleInputChange("isPremium", true)}
                className={`p-2.5 rounded-xl border text-xs font-medium transition-colors text-center ${
                  formData.isPremium
                    ? "bg-amber-500/20 border-amber-500 text-amber-300"
                    : "bg-gray-900 border-gray-800 text-gray-400 hover:text-white"
                }`}
              >
                ⭐ Premium Only
              </button>
            </div>
            <p className="text-[11px] text-gray-400 mt-2">
              {formData.isPremium
                ? "Restricted to active paid subscribers."
                : "Accessible to both free listeners and paid subscribers."}
            </p>
            <label className="mt-3 flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(formData.downloadEnabled)}
                onChange={(e) => handleInputChange("downloadEnabled", e.target.checked)}
                className="w-4 h-4 accent-[#FF725E]"
              />
              <span>Allow Offline Downloads (Platinum &amp; Diamond Members)</span>
            </label>
          </div>
        </div>

        {/* Tags */}
        <div className="mb-5">
          <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
            Tags
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              placeholder="Type a tag and press Enter"
              value={currentTag}
              onChange={handleTagInput}
              onKeyDown={handleTagKeyDown}
              className="flex-1 bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
            <button
              type="button"
              onClick={addCurrentTag}
              disabled={!currentTag.trim()}
              className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-xl text-xs font-medium transition-colors disabled:opacity-50"
            >
              Add Tag
            </button>
          </div>
          {formData.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {formData.tags.map((tag, idx) => (
                <span
                  key={idx}
                  className="bg-gray-800 text-gray-300 text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5 border border-gray-700"
                >
                  <span>#{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(idx)}
                    className="text-gray-400 hover:text-rose-400 transition-colors"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Description */}
        <div className="mb-4">
          <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
            Description
          </label>
          <textarea
            rows={3}
            placeholder="Provide a synopsis, liner notes, or episode summary..."
            value={formData.description}
            onChange={(e) => handleInputChange("description", e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] resize-none"
          />
        </div>

        {/* Closed Captions / Subtitles URL */}
        <div className="mb-4">
          <label className="block text-xs sm:text-sm font-medium mb-1.5 text-gray-300">
            Closed Captions / Subtitles (.VTT / .SRT URL) (Optional)
          </label>
          <input
            type="url"
            placeholder="https://.../subtitles.vtt or .srt web link"
            value={formData.captionsUrl}
            onChange={(e) => handleInputChange("captionsUrl", e.target.value)}
            className="w-full bg-gray-900 border border-gray-700 rounded-xl px-3.5 py-2 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
          />
          <p className="text-[11px] text-gray-500 mt-1">
            Provide a WebVTT or SRT subtitle stream URL to enable in-player CC subtitles for viewers.
          </p>
        </div>

        {/* Synchronized Lyrics (.LRC / .TXT) for Music & Podcasts */}
        {(formData.type === "music" || formData.type === "podcast") && (
          <LyricsEditor
            value={formData.lyricsText}
            onChange={(val) => handleInputChange("lyricsText", val)}
            disabled={uploading}
          />
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Progress Bar (Visible during upload) */}
      {uploading && (
        <div className="mb-6 bg-gray-900 p-4 rounded-xl border border-gray-800 shadow-lg">
          <div className="flex items-center justify-between text-xs font-medium mb-2">
            <span className="text-[#FF725E] flex items-center gap-1.5">
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              {progressPhase || "Uploading media package..."}
            </span>
            <span className="text-white">{uploadProgress}%</span>
          </div>
          <div className="w-full bg-gray-800 rounded-full h-2.5 overflow-hidden">
            <div
              className="bg-gradient-to-r from-[#FF725E] via-red-500 to-amber-500 h-2.5 rounded-full transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-[11px] text-gray-400 mt-2 text-center">
            Please keep this window open while chunks are transmitted to AWS S3. You will be redirected immediately upon completion.
          </p>
        </div>
      )}

      {/* Submission Action Buttons */}
      <div className="flex flex-col sm:flex-row items-center justify-end gap-3 pb-8">
        <button
          type="button"
          onClick={() => handleStartUpload("private")}
          disabled={uploading || !file}
          className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs sm:text-sm font-medium bg-gray-800 hover:bg-gray-700 text-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-1.5"
        >
          <Lock className="w-3.5 h-3.5" />
          <span>Save as Private Draft</span>
        </button>

        <button
          type="button"
          onClick={() => handleStartUpload()}
          disabled={uploading || !file}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs sm:text-sm font-semibold bg-[#FF725E] hover:bg-[#ff5d46] text-white transition-all shadow-md shadow-[#FF725E]/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {uploading ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              <span>Uploading &amp; Transcoding...</span>
            </>
          ) : (
            <>
              <UploadCloud className="w-4 h-4" />
              <span>Upload &amp; Submit</span>
            </>
          )}
        </button>
      </div>

      {/* Artist Selection Modal */}
      {isArtistModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
          onClick={() => setIsArtistModalOpen(false)}
        >
          <div
            className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 border-b border-gray-800 flex items-center justify-between bg-gradient-to-r from-gray-900 to-gray-950">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold font-lexend text-white">Select Active Artist</h3>
                  <p className="text-xs text-gray-400">Choose an active artist from directory or assign a custom creator name</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsArtistModalOpen(false)}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Bar & Filters */}
            <div className="p-4 border-b border-gray-800 bg-gray-900/40 space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={artistSearchInputRef}
                  type="text"
                  placeholder="Search by artist name, bio, or genre..."
                  value={artistSearchQuery}
                  onChange={(e) => setArtistSearchQuery(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 focus:border-[#FF725E] rounded-xl pl-10 pr-9 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none transition-colors"
                />
                {artistSearchQuery && (
                  <button
                    type="button"
                    onClick={() => setArtistSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white p-0.5"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Genre Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
                <button
                  type="button"
                  onClick={() => setArtistGenreFilter("all")}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors whitespace-nowrap ${
                    artistGenreFilter === "all"
                      ? "bg-[#FF725E] text-white"
                      : "bg-gray-800 text-gray-300 hover:text-white"
                  }`}
                >
                  All Active ({artistsList.length})
                </button>
                {uniqueArtistGenres.slice(0, 8).map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    onClick={() => setArtistGenreFilter(genre)}
                    className={`px-2.5 py-1 rounded-lg capitalize font-medium transition-colors whitespace-nowrap ${
                      artistGenreFilter === genre
                        ? "bg-[#FF725E] text-white"
                        : "bg-gray-800 text-gray-300 hover:text-white"
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between text-xs text-gray-400 px-1">
                <span>
                  Showing {filteredArtists.length} active {filteredArtists.length === 1 ? "artist" : "artists"}
                </span>
                {artistSearchQuery.trim() && (
                  <span className="text-gray-500">Matching &quot;{artistSearchQuery}&quot;</span>
                )}
              </div>
            </div>

            {/* Artists List */}
            <div className="p-4 overflow-y-auto max-h-[340px] space-y-2 divide-y divide-gray-800/40">
              {/* If user searched something, offer an instant "Use as Custom Creator" action */}
              {artistSearchQuery.trim() && (
                <div
                  onClick={() => handleUseCustomArtist(artistSearchQuery.trim())}
                  className="p-3 mb-2 rounded-xl border border-dashed border-[#FF725E]/60 bg-[#FF725E]/10 hover:bg-[#FF725E]/20 cursor-pointer transition-colors flex items-center justify-between group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center flex-shrink-0">
                      <UserPlus className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white group-hover:text-[#FF725E] transition-colors truncate">
                        Use &quot;{artistSearchQuery.trim()}&quot; as creator
                      </p>
                      <p className="text-xs text-gray-400">Custom/guest creator not currently in directory</p>
                    </div>
                  </div>
                  <span className="text-xs bg-[#FF725E] text-white px-2.5 py-1 rounded-lg font-medium flex-shrink-0">
                    Use Name
                  </span>
                </div>
              )}

              {isLoadingArtists ? (
                <div className="p-8 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="w-6 h-6 animate-spin text-[#FF725E]" />
                  <p className="text-xs">Loading active artists...</p>
                </div>
              ) : filteredArtists.length === 0 ? (
                <div className="p-8 text-center space-y-2">
                  <Users className="w-8 h-8 text-gray-600 mx-auto" />
                  <p className="text-sm font-medium text-gray-300">No active directory artists found</p>
                  <p className="text-xs text-gray-500">
                    Try another search term or enter a custom creator name below.
                  </p>
                </div>
              ) : (
                filteredArtists.map((artist) => {
                  const isSelected = selectedArtist?._id === artist._id || formData.name === artist.name;
                  return (
                    <div
                      key={artist._id}
                      onClick={() => handleSelectArtist(artist)}
                      className={`pt-2 pb-2 px-3 rounded-xl cursor-pointer transition-all flex items-center justify-between group ${
                        isSelected
                          ? "bg-[#FF725E]/15 border border-[#FF725E]"
                          : "hover:bg-gray-900 border border-transparent"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 mr-3">
                        <img
                          src={artist.profilePicture || defaultArtistImg}
                          alt={artist.name}
                          className="w-10 h-10 rounded-full object-cover border border-gray-700 group-hover:border-[#FF725E] transition-colors flex-shrink-0"
                          onError={(e) => {
                            e.currentTarget.src = defaultArtistImg;
                          }}
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-white group-hover:text-[#FF725E] transition-colors truncate">
                              {artist.name}
                            </p>
                            {artist.isActive !== false && (
                              <span className="text-[10px] bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-1.5 py-0.2 rounded-full font-medium">
                                Active
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            {Array.isArray(artist.genres) && artist.genres.length > 0 ? (
                              <div className="flex items-center gap-1 flex-wrap">
                                {artist.genres.slice(0, 3).map((g) => (
                                  <span
                                    key={g}
                                    className="text-[10px] bg-gray-800 text-gray-300 px-1.5 py-0.2 rounded capitalize"
                                  >
                                    {g}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="text-xs text-gray-400 truncate max-w-xs">
                                {artist.bio || "Catalog Artist"}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex-shrink-0">
                        {isSelected ? (
                          <span className="text-xs bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 px-3 py-1.5 rounded-lg font-medium flex items-center gap-1">
                            <Check className="w-3.5 h-3.5" /> Selected
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleSelectArtist(artist);
                            }}
                            className="text-xs bg-gray-800 text-gray-300 group-hover:bg-[#FF725E] group-hover:text-white px-3 py-1.5 rounded-lg font-medium transition-colors"
                          >
                            Select
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Bottom Manual Custom Input Bar */}
            <div className="p-4 border-t border-gray-800 bg-gray-900/60">
              <label className="block text-xs font-medium text-gray-400 mb-1.5">
                Can&apos;t find creator? Type custom name manually:
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="e.g. Guest Speaker, Indie Studio, etc."
                  value={customArtistNameInput}
                  onChange={(e) => setCustomArtistNameInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && customArtistNameInput.trim()) {
                      e.preventDefault();
                      handleUseCustomArtist(customArtistNameInput.trim());
                    }
                  }}
                  className="flex-1 bg-gray-900 border border-gray-700 focus:border-[#FF725E] rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleUseCustomArtist(customArtistNameInput.trim())}
                  disabled={!customArtistNameInput.trim()}
                  className="bg-gray-800 hover:bg-[#FF725E] text-white px-3.5 py-2 rounded-xl text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Apply
                </button>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-5 py-3 border-t border-gray-800 bg-gray-950 flex items-center justify-between">
              <span className="text-[11px] text-gray-500">
                Media will be linked to the artist profile in the mobile app
              </span>
              <button
                type="button"
                onClick={() => setIsArtistModalOpen(false)}
                className="px-4 py-1.5 rounded-lg text-xs font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
      <ImageCropperModal
        isOpen={Boolean(pendingThumbnailCrop)}
        file={pendingThumbnailCrop}
        profileKey={getMediaCropProfileKey(formData.type)}
        sampleTitle={formData.title}
        sampleSubtitle={formData.name || "Artist"}
        onClose={() => setPendingThumbnailCrop(null)}
        onConfirm={(croppedFile) => setThumbnailFile(croppedFile)}
      />
    </div>
  );
}