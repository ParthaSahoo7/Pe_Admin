import React, { useState, useMemo, useRef } from "react";
import {
  Sparkles,
  Plus,
  Play,
  Pencil,
  Trash2,
  ChevronLeft,
  ChevronRight,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Layers,
  Film,
  Music,
  Radio,
  ExternalLink,
  Check,
  RefreshCw,
  Upload,
  UploadCloud,
  Image as ImageIcon,
  Search,
  X,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import { formatWatchDuration } from "../utils/formatDuration";
import {
  useGetHeroBannersQuery,
  useCreateHeroBannerMutation,
  useUpdateHeroBannerMutation,
  useDeleteHeroBannerMutation,
  useGetBannerImagePresignedUrlMutation,
  useGetAdminMediaQuery,
} from "../store/features/adminApi";
import MediaPreviewModal from "../components/MediaPreviewModal";
import ConfirmationModal from "../components/ConfirmationModal";
import ImageCropperModal from "../components/ImageCropperModal";
import EditorialMerchandisingPanel from "../components/merchandising/EditorialMerchandisingPanel";
import { toast } from "react-toastify";

const PRESET_BACKGROUNDS = [
  "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1536440136628-849c177e76a1?auto=format&fit=crop&w=1600&q=80",
  "https://images.unsplash.com/photo-1568832359672-e36cf5d74f54?auto=format&fit=crop&w=1600&q=80",
];

const PRESET_BADGES = ["FEATURED", "TRENDING #1", "NEW RELEASE", "EXCLUSIVE PREMIERE", "ORIGINAL", "STAFF PICK"];

const readAsDataUrlPromise = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

const OBJECT_ID_REGEX = /^[a-f\d]{24}$/i;

/**
 * Resolve a human-readable artist label from media metadata without leaking raw MongoDB ObjectIds.
 */
const resolveMediaArtist = (item) => {
  if (!item) return "";
  const candidates = [
    item.artistName,
    typeof item.artist === "object" ? item.artist?.name : item.artist,
    typeof item.uploadedBy === "object" ? item.uploadedBy?.username : item.uploadedBy,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === "string") {
      const trimmed = candidate.trim();
      if (trimmed && !OBJECT_ID_REGEX.test(trimmed)) return trimmed;
    }
  }
  return "";
};

const resolveMediaGenre = (item) => {
  if (!item) return "";
  if (typeof item.genre === "string" && item.genre.trim()) return item.genre.trim();
  if (Array.isArray(item.genres) && item.genres.length > 0) {
    return String(item.genres[0] || "").trim();
  }
  return "";
};

export default function FeaturedBillboard() {
  const { data: banners = [], refetch } = useGetHeroBannersQuery();
  const [createHeroBanner, { isLoading: isCreating }] = useCreateHeroBannerMutation();
  const [updateHeroBanner, { isLoading: isUpdating }] = useUpdateHeroBannerMutation();
  const [deleteHeroBanner] = useDeleteHeroBannerMutation();
  const [getBannerImagePresignedUrl] = useGetBannerImagePresignedUrlMutation();

  // Published media catalog for linking
  const { data: mediaItems } = useGetAdminMediaQuery({ isPublished: true, limit: 150 });
  const publishedMedia = useMemo(() => {
    if (!mediaItems) return [];
    return Array.isArray(mediaItems) ? mediaItems : mediaItems?.data || [];
  }, [mediaItems]);

  // Carousel Preview State
  const [cmsTab, setCmsTab] = useState("billboard"); // "billboard" | "merchandising"
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  // Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [bannerToDelete, setBannerToDelete] = useState(null);
  const [previewMediaId, setPreviewMediaId] = useState(null);

  // Visual Media Card Picker Modal
  const [isMediaPickerOpen, setIsMediaPickerOpen] = useState(false);
  const [mediaSearchQuery, setMediaSearchQuery] = useState("");
  const [mediaFilterType, setMediaFilterType] = useState("all");

  // Image Upload State
  const [uploadTab, setUploadTab] = useState("upload"); // "upload" | "url" | "presets"
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [pendingBannerCrop, setPendingBannerCrop] = useState(null);
  const fileInputRef = useRef(null);

  // Form State
  const [formData, setFormData] = useState({
    title: "",
    tagline: "Trending Worldwide on Platform",
    badgeText: "FEATURED",
    imageUrl: PRESET_BACKGROUNDS[0],
    mediaId: "",
    ctaText: "Play",
    customUrl: "",
    order: 0,
    isActive: true,
  });

  const sortedBanners = useMemo(() => {
    return [...banners].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  }, [banners]);

  const activeBanner = sortedBanners[activeSlideIndex] || sortedBanners[0];

  // Currently selected media item details for visual card
  const selectedMediaItem = useMemo(() => {
    if (!formData.mediaId) return null;
    return publishedMedia.find((m) => m._id === formData.mediaId) || null;
  }, [formData.mediaId, publishedMedia]);

  // Filtered published catalog for the Visual Picker
  const filteredCatalog = useMemo(() => {
    const query = mediaSearchQuery.trim().toLowerCase();
    return publishedMedia.filter((m) => {
      const artistLabel = resolveMediaArtist(m).toLowerCase();
      const genreLabel = resolveMediaGenre(m).toLowerCase();
      const matchSearch =
        !query ||
        (m.title && m.title.toLowerCase().includes(query)) ||
        artistLabel.includes(query) ||
        genreLabel.includes(query);
      const matchType =
        mediaFilterType === "all" ||
        (m.type && m.type.toLowerCase() === mediaFilterType.toLowerCase());
      return matchSearch && matchType;
    });
  }, [publishedMedia, mediaSearchQuery, mediaFilterType]);

  const handlePrevSlide = () => {
    if (!sortedBanners.length) return;
    setActiveSlideIndex((prev) => (prev === 0 ? sortedBanners.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    if (!sortedBanners.length) return;
    setActiveSlideIndex((prev) => (prev === sortedBanners.length - 1 ? 0 : prev + 1));
  };

  const handleOpenCreateModal = () => {
    setEditingBanner(null);
    setFormData({
      title: "",
      tagline: "Trending Worldwide on Platform",
      badgeText: "FEATURED",
      imageUrl: PRESET_BACKGROUNDS[Math.floor(Math.random() * PRESET_BACKGROUNDS.length)],
      mediaId: "",
      ctaText: "Play",
      customUrl: "",
      order: sortedBanners.length,
      isActive: true,
    });
    setUploadTab("upload");
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (banner) => {
    setEditingBanner(banner);
    setFormData({
      title: banner.title || "",
      tagline: banner.tagline || "",
      badgeText: banner.badgeText || "FEATURED",
      imageUrl: banner.imageUrl || "",
      mediaId: banner.mediaId?._id || banner.mediaId || "",
      ctaText: banner.ctaText || "Play",
      customUrl: banner.customUrl || "",
      order: banner.order ?? 0,
      isActive: banner.isActive !== false,
    });
    setUploadTab("upload");
    setIsModalOpen(true);
  };

  // Image Upload Logic (opens cropper first)
  const handleImageFileSelect = (file) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file (PNG, JPG, WEBP, GIF)");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setPendingBannerCrop(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const uploadCroppedBannerFile = async (file) => {
    if (!file) return;
    setIsUploadingImage(true);
    try {
      // 1. Attempt presigned S3 upload
      try {
        const presignedRes = await getBannerImagePresignedUrl({
          filename: file.name,
          contentType: file.type,
        }).unwrap();

        const { presignedUrl, publicUrl } = presignedRes.data || presignedRes;
        if (presignedUrl) {
          const uploadRes = await fetch(presignedUrl, {
            method: "PUT",
            headers: { "Content-Type": file.type },
            body: file,
          });

          if (uploadRes.ok && publicUrl) {
            setFormData((prev) => ({ ...prev, imageUrl: publicUrl }));
            toast.success("Backdrop image uploaded to cloud!");
            setIsUploadingImage(false);
            return;
          }
        }
      } catch (s3Err) {
        console.warn("Presigned cloud upload unavailable, using high-res local image:", s3Err);
      }

      // 2. Fallback to local high-res DataURL
      const dataUrl = await readAsDataUrlPromise(file);
      setFormData((prev) => ({ ...prev, imageUrl: dataUrl }));
      toast.success("Backdrop image loaded successfully!");
    } catch {
      toast.error("Failed to process backdrop image");
    } finally {
      setIsUploadingImage(false);
    }
  };

  // Select item from visual media catalog
  const handleSelectMediaCard = (item) => {
    const artistLabel = resolveMediaArtist(item);
    setFormData((prev) => ({
      ...prev,
      mediaId: item._id,
      // Auto-fill title if empty or default
      title:
        prev.title.trim() && prev.title !== "Featured Title" ? prev.title : item.title || "",
      // Auto-fill tagline if empty or generic
      tagline:
        prev.tagline.trim() && !prev.tagline.includes("Trending Worldwide")
          ? prev.tagline
          : item.description || (artistLabel ? `By ${artistLabel}` : `Featured ${item.type}`),
      // Auto-fill image if default
      imageUrl:
        prev.imageUrl && !PRESET_BACKGROUNDS.includes(prev.imageUrl)
          ? prev.imageUrl
          : item.thumbnailUrl || item.image || prev.imageUrl,
      ctaText: item.type === "music" ? "Play Song" : "Play",
    }));
    setIsMediaPickerOpen(false);
    toast.success(`Linked to "${item.title}"`);
  };

  const handleUnlinkMedia = () => {
    setFormData((prev) => ({
      ...prev,
      mediaId: "",
    }));
    toast.info("Unlinked media item. Billboard is now standalone.");
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error("Billboard Title is required.");
      return;
    }
    if (!formData.imageUrl.trim()) {
      toast.error("Please upload or provide a background image.");
      return;
    }

    try {
      if (editingBanner) {
        await updateHeroBanner({
          id: editingBanner._id,
          ...formData,
        }).unwrap();
        toast.success("Hero Billboard updated successfully!");
      } else {
        await createHeroBanner(formData).unwrap();
        toast.success("New Hero Billboard created successfully!");
      }
      setIsModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Failed to save billboard");
    }
  };

  const handleToggleActive = async (banner) => {
    try {
      await updateHeroBanner({
        id: banner._id,
        isActive: !banner.isActive,
      }).unwrap();
      toast.info(`Billboard ${!banner.isActive ? "activated" : "hidden"}`);
    } catch {
      toast.error("Failed to update status");
    }
  };

  const handleReorder = async (banner, direction) => {
    const currentIndex = sortedBanners.findIndex((b) => b._id === banner._id);
    const targetIndex = direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= sortedBanners.length) return;

    const targetBanner = sortedBanners[targetIndex];
    try {
      await Promise.all([
        updateHeroBanner({ id: banner._id, order: targetBanner.order ?? targetIndex }),
        updateHeroBanner({ id: targetBanner._id, order: banner.order ?? currentIndex }),
      ]);
      toast.success("Order updated");
    } catch {
      toast.error("Failed to reorder banners");
    }
  };

  const handleDeleteConfirm = async () => {
    if (!bannerToDelete) return;
    try {
      await deleteHeroBanner(bannerToDelete._id).unwrap();
      toast.success("Billboard banner deleted successfully");
      setBannerToDelete(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete billboard");
    }
  };

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 lg:p-8 font-inter">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FF725E] to-amber-500 flex items-center justify-center text-white shadow-lg shadow-[#FF725E]/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">
              Homepage Billboard & Hero CMS
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Curate clean JioHotstar-style cinematic billboards with custom image uploads & visual media selection.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 bg-gray-900 p-1 rounded-xl border border-gray-800">
            <button
              type="button"
              onClick={() => setCmsTab("billboard")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                cmsTab === "billboard" ? "bg-[#FF725E] text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              Hero Billboard
            </button>
            <button
              type="button"
              onClick={() => setCmsTab("merchandising")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                cmsTab === "merchandising" ? "bg-[#FF725E] text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              Pins &amp; Scheduled Drops
            </button>
          </div>
          {cmsTab === "billboard" && (
            <>
              <button
                onClick={() => refetch()}
                className="p-2 text-gray-400 hover:text-white rounded-xl bg-gray-900 border border-gray-800 hover:border-gray-700 transition-colors"
                title="Refresh Banners"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={handleOpenCreateModal}
                className="flex items-center gap-2 px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-lg shadow-[#FF725E]/25 hover:scale-[1.02] active:scale-[0.98]"
              >
                <Plus className="w-4 h-4" />
                <span>Create Hero Billboard</span>
              </button>
            </>
          )}
        </div>
      </div>

      {cmsTab === "merchandising" ? (
        <EditorialMerchandisingPanel />
      ) : (
        <>

      {/* Cinematic Live Preview Billboard (JioHotstar / Netflix Style) */}
      <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-gray-800 bg-gray-950 shadow-2xl mb-10 group/billboard aspect-[16/9] sm:aspect-[21/9] max-h-[500px]">
        {activeBanner ? (
          <>
            {/* Background Hero Image */}
            <img
              src={activeBanner.imageUrl}
              alt={activeBanner.title}
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover/billboard:scale-105"
            />

            {/* Gradient Dark Overlays */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/50 to-transparent" />

            {/* Content Container */}
            <div className="absolute inset-0 p-6 sm:p-10 flex flex-col justify-end max-w-2xl z-10">
              {/* Badge */}
              <div className="flex items-center gap-2 mb-2 sm:mb-3">
                <span className="px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-black tracking-widest uppercase bg-[#FF725E] text-white shadow-md shadow-[#FF725E]/40 font-lexend">
                  {activeBanner.badgeText || "FEATURED"}
                </span>
                {!activeBanner.isActive && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    Draft / Inactive
                  </span>
                )}
                {activeBanner.mediaId?.type && (
                  <span className="text-xs text-gray-300 capitalize flex items-center gap-1">
                    • {activeBanner.mediaId.type}
                  </span>
                )}
              </div>

              {/* Title */}
              <h2 className="text-2xl sm:text-4xl md:text-5xl font-black font-lexend text-white leading-tight drop-shadow-xl mb-2">
                {activeBanner.title}
              </h2>

              {/* Tagline */}
              <p className="text-xs sm:text-base text-gray-300 drop-shadow mb-5 line-clamp-2 leading-relaxed">
                {activeBanner.tagline || activeBanner.mediaId?.description || "Experience premier high-fidelity streaming in ultra-clarity."}
              </p>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                {activeBanner.mediaId?._id ? (
                  <button
                    onClick={() => setPreviewMediaId(activeBanner.mediaId._id)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-black hover:bg-gray-200 font-bold text-xs sm:text-sm transition-all shadow-xl hover:scale-105"
                  >
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                    <span>{activeBanner.ctaText || "Play"}</span>
                  </button>
                ) : activeBanner.customUrl ? (
                  <a
                    href={activeBanner.customUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-black hover:bg-gray-200 font-bold text-xs sm:text-sm transition-all shadow-xl hover:scale-105"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>{activeBanner.ctaText || "Explore"}</span>
                  </a>
                ) : null}

                <button
                  onClick={() => handleOpenEditModal(activeBanner)}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white font-medium text-xs sm:text-sm transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit Billboard</span>
                </button>
              </div>
            </div>

            {/* Slide Arrows */}
            {sortedBanners.length > 1 && (
              <>
                <button
                  onClick={handlePrevSlide}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-0 group-hover/billboard:opacity-100 transition-opacity z-20"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNextSlide}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/50 hover:bg-black/80 backdrop-blur-md border border-white/20 text-white flex items-center justify-center opacity-0 group-hover/billboard:opacity-100 transition-opacity z-20"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>

                {/* Pagination Indicators */}
                <div className="absolute bottom-4 right-6 flex items-center gap-1.5 z-20">
                  {sortedBanners.map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveSlideIndex(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === activeSlideIndex ? "w-6 bg-[#FF725E]" : "w-2 bg-white/40 hover:bg-white/70"
                      }`}
                    />
                  ))}
                </div>
              </>
            )}
          </>
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
            <Sparkles className="w-10 h-10 text-[#FF725E] mb-3" />
            <h3 className="text-lg font-bold text-white font-lexend">No Hero Billboards Created Yet</h3>
            <p className="text-xs text-gray-400 max-w-md mt-1 mb-4">
              Add your first featured showcase banner to spotlight movies, albums, or featured podcasts on the home screen.
            </p>
            <button
              onClick={handleOpenCreateModal}
              className="px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-semibold rounded-xl"
            >
              Add First Billboard
            </button>
          </div>
        )}
      </div>

      {/* Billboard Queue & Management List */}
      <div className="bg-gray-950 border border-gray-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="p-4 sm:p-5 border-b border-gray-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#FF725E]" />
            <h3 className="text-sm sm:text-base font-bold font-lexend text-white">
              Billboard Carousel Queue ({sortedBanners.length})
            </h3>
          </div>
          <span className="text-xs text-gray-400">Order controls mobile carousel sequence</span>
        </div>

        {sortedBanners.length === 0 ? (
          <div className="p-10 text-center text-gray-500 text-sm">
            No billboard banners in queue.
          </div>
        ) : (
          <div className="divide-y divide-gray-800/80">
            {sortedBanners.map((banner, index) => (
              <div
                key={banner._id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-900/50 transition-colors"
              >
                {/* Left: Order, Thumbnail & Details */}
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  {/* Order Badge */}
                  <div className="w-7 h-7 rounded-lg bg-gray-900 border border-gray-700 flex items-center justify-center text-xs font-mono font-bold text-gray-300 flex-shrink-0">
                    #{index + 1}
                  </div>

                  {/* Thumbnail Image */}
                  <div className="w-20 sm:w-28 h-12 sm:h-16 rounded-xl overflow-hidden bg-gray-900 border border-gray-800 flex-shrink-0 relative group">
                    <img
                      src={banner.imageUrl}
                      alt={banner.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => {
                          const idx = sortedBanners.findIndex((b) => b._id === banner._id);
                          if (idx !== -1) setActiveSlideIndex(idx);
                        }}
                        title="Preview on Hero"
                        className="p-1 text-white hover:text-[#FF725E]"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30">
                        {banner.badgeText || "FEATURED"}
                      </span>
                      <h4 className="text-sm sm:text-base font-bold font-lexend text-white truncate">
                        {banner.title}
                      </h4>
                    </div>
                    <p className="text-xs text-gray-400 truncate mt-0.5 max-w-md">
                      {banner.tagline || "No subtitle"}
                    </p>
                    <p className="text-[11px] text-gray-500 mt-1 flex items-center gap-2">
                      {banner.mediaId?.title ? (
                        <span className="text-gray-300 font-medium truncate flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          Linked Media: {banner.mediaId.title} ({banner.mediaId.type || "media"})
                        </span>
                      ) : (
                        <span>Custom Link: {banner.customUrl || "Standalone"}</span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Right: Actions, Reorder, Active Toggle */}
                <div className="flex items-center gap-2 sm:gap-3 self-end sm:self-center flex-shrink-0">
                  {/* Reorder Up / Down */}
                  <div className="flex items-center gap-1 bg-gray-900 border border-gray-800 rounded-lg p-0.5">
                    <button
                      onClick={() => handleReorder(banner, "up")}
                      disabled={index === 0}
                      className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400"
                      title="Move Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleReorder(banner, "down")}
                      disabled={index === sortedBanners.length - 1}
                      className="p-1 text-gray-400 hover:text-white disabled:opacity-30 disabled:hover:text-gray-400"
                      title="Move Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Active Toggle */}
                  <button
                    onClick={() => handleToggleActive(banner)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      banner.isActive
                        ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20"
                        : "bg-gray-900 border-gray-800 text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    {banner.isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    <span>{banner.isActive ? "Active" : "Hidden"}</span>
                  </button>

                  {/* Edit */}
                  <button
                    onClick={() => handleOpenEditModal(banner)}
                    className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
                    title="Edit Billboard"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => setBannerToDelete(banner)}
                    className="p-1.5 text-gray-400 hover:text-rose-400 rounded-lg hover:bg-rose-500/10 transition-colors"
                    title="Delete Billboard"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Hero Banner Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-2xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl p-5 sm:p-7 overflow-y-auto max-h-[92vh]">
            <div className="flex items-center justify-between pb-4 border-b border-gray-800/80 mb-5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-base sm:text-lg font-bold font-lexend text-white">
                  {editingBanner ? "Edit Hero Billboard" : "Create New Hero Billboard"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-5 text-xs sm:text-sm">
              {/* SECTION 1: Linked Catalog Item (VISUAL CARD PICKER) */}
              <div className="bg-gray-900/60 border border-gray-800/90 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-[#FF725E]" />
                    Linked Media Content
                  </label>
                  <span className="text-[11px] text-gray-400">
                    {publishedMedia.length} published items available
                  </span>
                </div>

                {selectedMediaItem ? (
                  /* Visual Card of Selected Media Item */
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 bg-black/70 border border-[#FF725E]/40 rounded-xl relative overflow-hidden group">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-16 h-16 rounded-lg overflow-hidden bg-gray-900 flex-shrink-0 border border-gray-800">
                        <img
                          src={
                            selectedMediaItem.thumbnailUrl ||
                            selectedMediaItem.image ||
                            "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=300"
                          }
                          alt={selectedMediaItem.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30">
                            {selectedMediaItem.type || "MEDIA"}
                          </span>
                          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Linked
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-white truncate font-lexend">
                          {selectedMediaItem.title}
                        </h4>
                        <p className="text-xs text-gray-400 truncate">
                          {resolveMediaArtist(selectedMediaItem) || resolveMediaGenre(selectedMediaItem) || "Catalog Content"}
                          {selectedMediaItem.duration ? ` • ${formatWatchDuration(selectedMediaItem.duration)}` : ""}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <button
                        type="button"
                        onClick={() => setIsMediaPickerOpen(true)}
                        className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium transition-colors"
                      >
                        Change Media
                      </button>
                      <button
                        type="button"
                        onClick={handleUnlinkMedia}
                        className="p-1.5 rounded-lg text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                        title="Unlink"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Button / Callout to Browse Catalog */
                  <div
                    onClick={() => setIsMediaPickerOpen(true)}
                    className="border-2 border-dashed border-gray-800 hover:border-[#FF725E]/50 rounded-xl p-5 text-center cursor-pointer transition-all bg-black/40 hover:bg-black/60 group"
                  >
                    <div className="w-10 h-10 rounded-full bg-[#FF725E]/10 text-[#FF725E] flex items-center justify-center mx-auto mb-2 group-hover:scale-110 transition-transform">
                      <Film className="w-5 h-5" />
                    </div>
                    <h5 className="text-sm font-bold text-white font-lexend">
                      Choose from Published Catalog Cards
                    </h5>
                    <p className="text-xs text-gray-400 mt-1">
                      Browse your movies, songs, or podcasts visually with poster cards.
                    </p>
                    <button
                      type="button"
                      className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30 text-xs font-semibold hover:bg-[#FF725E] hover:text-white transition-colors"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Browse Catalog Cards
                    </button>
                  </div>
                )}
              </div>

              {/* Title & Tagline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-gray-300 font-medium mb-1">
                    Billboard Title *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Marvel Avengers: Endgame"
                    value={formData.title}
                    onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                  />
                </div>

                <div>
                  <label className="block text-gray-300 font-medium mb-1">
                    Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Trending Worldwide • Sci-Fi Action"
                    value={formData.tagline}
                    onChange={(e) => setFormData((prev) => ({ ...prev, tagline: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              {/* Badge Text & CTA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-gray-300 font-medium mb-1">Badge Tag</label>
                  <input
                    type="text"
                    placeholder="FEATURED"
                    value={formData.badgeText}
                    onChange={(e) => setFormData((prev) => ({ ...prev, badgeText: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white uppercase placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                  />
                  {/* Badge Presets */}
                  <div className="flex flex-wrap gap-1 mt-1.5">
                    {PRESET_BADGES.map((b) => (
                      <button
                        type="button"
                        key={b}
                        onClick={() => setFormData((prev) => ({ ...prev, badgeText: b }))}
                        className={`text-[9px] px-1.5 py-0.5 rounded transition-colors ${
                          formData.badgeText === b
                            ? "bg-[#FF725E] text-white font-bold"
                            : "bg-gray-800 text-gray-300 hover:text-white"
                        }`}
                      >
                        {b}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 font-medium mb-1">CTA Button Text</label>
                  <input
                    type="text"
                    placeholder="Play"
                    value={formData.ctaText}
                    onChange={(e) => setFormData((prev) => ({ ...prev, ctaText: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              {/* SECTION 2: Background Image (UPLOAD + URL + PRESETS) */}
              <div className="bg-gray-900/60 border border-gray-800/90 rounded-2xl p-4">
                <div className="flex items-center justify-between mb-3">
                  <label className="text-xs font-bold text-gray-200 uppercase tracking-wider flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#FF725E]" />
                    Backdrop Hero Image *
                  </label>
                  {/* Upload Mode Tabs */}
                  <div className="flex items-center gap-1 bg-black/60 p-0.5 rounded-lg border border-gray-800 text-xs">
                    <button
                      type="button"
                      onClick={() => setUploadTab("upload")}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        uploadTab === "upload"
                          ? "bg-[#FF725E] text-white font-bold"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      Upload File
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadTab("url")}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        uploadTab === "url"
                          ? "bg-[#FF725E] text-white font-bold"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      Image URL
                    </button>
                    <button
                      type="button"
                      onClick={() => setUploadTab("presets")}
                      className={`px-2.5 py-1 rounded-md transition-colors ${
                        uploadTab === "presets"
                          ? "bg-[#FF725E] text-white font-bold"
                          : "text-gray-400 hover:text-white"
                      }`}
                    >
                      Presets
                    </button>
                  </div>
                </div>

                {/* Tab: File Upload Dropzone */}
                {uploadTab === "upload" && (
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageFileSelect(file);
                      }}
                    />

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDraggingOver(true);
                      }}
                      onDragLeave={() => setIsDraggingOver(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDraggingOver(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleImageFileSelect(file);
                      }}
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-all ${
                        isDraggingOver
                          ? "border-[#FF725E] bg-[#FF725E]/10"
                          : "border-gray-800 hover:border-gray-700 bg-black/40"
                      }`}
                    >
                      <div className="w-10 h-10 rounded-full bg-gray-800 flex items-center justify-center mx-auto mb-2 text-[#FF725E]">
                        {isUploadingImage ? (
                          <RefreshCw className="w-5 h-5 animate-spin" />
                        ) : (
                          <UploadCloud className="w-5 h-5" />
                        )}
                      </div>
                      <p className="text-xs font-semibold text-white">
                        {isUploadingImage
                          ? "Uploading image..."
                          : "Click to upload backdrop photo or drag & drop"}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-1">
                        High-resolution 16:9 or 21:9 landscape image recommended (PNG, JPG, WEBP)
                      </p>
                    </div>
                  </div>
                )}

                {/* Tab: Direct URL */}
                {uploadTab === "url" && (
                  <div>
                    <input
                      type="url"
                      placeholder="https://.../cinematic-poster.jpg"
                      value={formData.imageUrl}
                      onChange={(e) => setFormData((prev) => ({ ...prev, imageUrl: e.target.value }))}
                      className="w-full bg-black/60 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                )}

                {/* Tab: Preset Gallery */}
                {uploadTab === "presets" && (
                  <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                    {PRESET_BACKGROUNDS.map((url, i) => (
                      <div
                        key={i}
                        onClick={() => setFormData((prev) => ({ ...prev, imageUrl: url }))}
                        className={`aspect-video rounded-lg overflow-hidden border-2 cursor-pointer transition-all relative group ${
                          formData.imageUrl === url
                            ? "border-[#FF725E] ring-2 ring-[#FF725E]/40"
                            : "border-gray-800 hover:border-gray-600"
                        }`}
                      >
                        <img src={url} alt="Preset" className="w-full h-full object-cover" />
                        {formData.imageUrl === url && (
                          <div className="absolute inset-0 bg-[#FF725E]/30 flex items-center justify-center">
                            <Check className="w-4 h-4 text-white font-bold" />
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Live Image Preview Card */}
                {formData.imageUrl && (
                  <div className="mt-3 relative rounded-xl overflow-hidden border border-gray-800 bg-black/80 aspect-[21/9] max-h-36">
                    <img
                      src={formData.imageUrl}
                      alt="Current Backdrop"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-2.5 justify-between">
                      <span className="text-[10px] font-semibold text-emerald-400 bg-black/70 px-2 py-0.5 rounded backdrop-blur-sm border border-emerald-500/30">
                        ✓ Image Preview Loaded
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="text-[10px] text-white bg-black/70 hover:bg-black px-2 py-1 rounded backdrop-blur-sm border border-white/20 transition-colors"
                      >
                        Change Image
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Custom Destination URL (if not linked to catalog item) */}
              {!formData.mediaId && (
                <div>
                  <label className="block text-gray-300 font-medium mb-1">
                    Custom Destination URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={formData.customUrl}
                    onChange={(e) => setFormData((prev) => ({ ...prev, customUrl: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Used if user taps on the banner when no catalog media is linked.
                  </p>
                </div>
              )}

              {/* Active Toggle Checkbox */}
              <div className="flex items-center gap-3 pt-1">
                <input
                  type="checkbox"
                  id="bannerIsActive"
                  checked={formData.isActive}
                  onChange={(e) => setFormData((prev) => ({ ...prev, isActive: e.target.checked }))}
                  className="w-4 h-4 accent-[#FF725E] bg-gray-800 border-gray-700 rounded cursor-pointer"
                />
                <label htmlFor="bannerIsActive" className="text-gray-300 cursor-pointer font-medium">
                  Active (immediately visible on mobile app hero carousel)
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating || isUploadingImage}
                  className="px-5 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold rounded-xl transition-colors shadow-lg shadow-[#FF725E]/20 disabled:opacity-50"
                >
                  {isCreating || isUpdating
                    ? "Saving..."
                    : editingBanner
                    ? "Save Changes"
                    : "Create Billboard"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* VISUAL MEDIA CARD PICKER MODAL */}
      {isMediaPickerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/90 backdrop-blur-md animate-fadeIn">
          <div className="w-full max-w-4xl bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 sm:p-5 border-b border-gray-800 flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold font-lexend text-white flex items-center gap-2">
                  <Film className="w-4 h-4 text-[#FF725E]" />
                  Select Catalog Media to Showcase
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  Pick from your live published movie & song catalog cards.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsMediaPickerOpen(false)}
                className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-900 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filter & Search Bar */}
            <div className="p-4 border-b border-gray-800/80 bg-gray-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by title, artist, genre..."
                  value={mediaSearchQuery}
                  onChange={(e) => setMediaSearchQuery(e.target.value)}
                  className="w-full bg-black/70 border border-gray-800 rounded-xl pl-9 pr-3.5 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
                {mediaSearchQuery && (
                  <button
                    onClick={() => setMediaSearchQuery("")}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {/* Type Filter Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
                {["all", "movie", "music", "podcast"].map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setMediaFilterType(type)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors flex-shrink-0 ${
                      mediaFilterType === type
                        ? "bg-[#FF725E] text-white"
                        : "bg-gray-800/80 text-gray-400 hover:text-white hover:bg-gray-800"
                    }`}
                  >
                    {type === "all" ? "All Media" : type}
                  </button>
                ))}
              </div>
            </div>

            {/* Visual Card Grid */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              {filteredCatalog.length === 0 ? (
                <div className="py-16 text-center text-gray-500">
                  <Film className="w-10 h-10 mx-auto text-gray-600 mb-2" />
                  <p className="text-sm font-semibold text-gray-400">No media items found</p>
                  <p className="text-xs text-gray-600 mt-1">
                    Try adjusting your search query or filter.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
                  {filteredCatalog.map((item) => {
                    const isSelected = formData.mediaId === item._id;
                    const thumb =
                      item.thumbnailUrl ||
                      item.image ||
                      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=400";

                    return (
                      <div
                        key={item._id}
                        onClick={() => handleSelectMediaCard(item)}
                        className={`rounded-xl overflow-hidden border cursor-pointer transition-all flex flex-col group relative ${
                          isSelected
                            ? "border-[#FF725E] bg-[#FF725E]/10 ring-2 ring-[#FF725E]/50"
                            : "border-gray-800 hover:border-gray-700 bg-gray-900/60 hover:bg-gray-900"
                        }`}
                      >
                        {/* Poster Image */}
                        <div className="aspect-[16/10] w-full bg-black relative overflow-hidden">
                          <img
                            src={thumb}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          {/* Type Badge */}
                          <div className="absolute top-2 left-2 flex items-center gap-1">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-black/70 text-white backdrop-blur-sm border border-white/20">
                              {item.type || "MEDIA"}
                            </span>
                          </div>

                          {/* Duration Badge */}
                          {item.duration && (
                            <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/70 px-1.5 py-0.5 rounded text-[9px] text-gray-300 backdrop-blur-sm">
                              <Clock className="w-2.5 h-2.5" />
                              <span>{formatWatchDuration(item.duration)}</span>
                            </div>
                          )}

                          {/* Selected Checkmark Overlay */}
                          {isSelected && (
                            <div className="absolute inset-0 bg-[#FF725E]/20 flex items-center justify-center">
                              <div className="w-8 h-8 rounded-full bg-[#FF725E] text-white flex items-center justify-center shadow-lg">
                                <Check className="w-5 h-5 font-bold" />
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Title & Info */}
                        <div className="p-2.5 flex-1 flex flex-col justify-between">
                          <div>
                            <h4 className="text-xs sm:text-sm font-bold text-white line-clamp-1 font-lexend group-hover:text-[#FF725E] transition-colors">
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-gray-400 truncate mt-0.5">
                              {resolveMediaArtist(item) || resolveMediaGenre(item) || "Catalog Media"}
                            </p>
                          </div>

                          <div className="mt-2 pt-2 border-t border-gray-800/60 flex items-center justify-between">
                            <span className="text-[10px] text-gray-500">
                              {isSelected ? "Selected" : "Click to select"}
                            </span>
                            <span
                              className={`text-[10px] font-semibold ${
                                isSelected ? "text-[#FF725E]" : "text-gray-400 group-hover:text-white"
                              }`}
                            >
                              {isSelected ? "✓ Active" : "Select →"}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 sm:p-4 border-t border-gray-800 bg-gray-900/60 flex items-center justify-between">
              <button
                type="button"
                onClick={handleUnlinkMedia}
                className="text-xs text-gray-400 hover:text-white underline decoration-gray-600 underline-offset-4"
              >
                Clear Selection (Create Standalone Banner)
              </button>

              <button
                type="button"
                onClick={() => setIsMediaPickerOpen(false)}
                className="px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-semibold rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Media Ingest Preview Modal */}
      <MediaPreviewModal
        mediaId={previewMediaId}
        isOpen={Boolean(previewMediaId)}
        onClose={() => setPreviewMediaId(null)}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(bannerToDelete)}
        onClose={() => setBannerToDelete(null)}
        onConfirm={handleDeleteConfirm}
        title="Delete Hero Billboard"
        message={`Are you sure you want to delete the hero billboard "${bannerToDelete?.title}"? It will be immediately removed from the consumer home screen.`}
        confirmText="Delete Billboard"
        cancelText="Cancel"
      />

      <ImageCropperModal
        isOpen={Boolean(pendingBannerCrop)}
        file={pendingBannerCrop}
        profileKey="billboard"
        sampleTitle={formData.title || "Featured Billboard"}
        sampleSubtitle={formData.tagline || "Trending Worldwide"}
        onClose={() => setPendingBannerCrop(null)}
        onConfirm={uploadCroppedBannerFile}
      />
        </>
      )}
    </div>
  );
}
