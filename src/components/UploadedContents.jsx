import { useState, useMemo, useEffect, useRef } from "react";
import {
  useGetAdminMediaQuery,
  useDeleteAdminMediaMutation,
  useUpdateAdminMediaMutation,
  useReconcileAdminMediaMutation,
  useBulkAdminMediaMutation,
  useRetryTranscodeMediaMutation,
} from "../store/features/adminApi";
import { toast } from "react-toastify";
import Edit from "../assets/edit1.png";
import Delete from "../assets/delete.png";
import searchIcon from "../assets/search.png";
import Loader from "./Loader";
import ConfirmationModal from "./ConfirmationModal";
import MediaPreviewModal from "./MediaPreviewModal";
import { formatWatchDuration } from "../utils/formatDuration";
import { subscribeAdminEvent } from "../realtime/socketClient";
import {
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Filter,
  X,
  SlidersHorizontal,
  Calendar,
  Info,
  Play,
  Download,
  Trash2,
  CheckSquare,
} from "lucide-react";

// Helper to guarantee single-encoded URL and prevent double %2520 encoding bug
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

export default function UploadedContents({ onTabChange }) {
  const [filters, setFilters] = useState({
    music: true,
    podcast: true,
    movie: true,
  });
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'live' | 'ready' | 'transcoding' | 'failed'
  const [accessFilter, setAccessFilter] = useState("all"); // 'all' | 'free' | 'premium'
  const [visibilityFilter, setVisibilityFilter] = useState("all"); // 'all' | 'public' | 'unlisted' | 'private'
  const [genreFilter, setGenreFilter] = useState("all");
  const [sortBy, setSortBy] = useState("Newest");
  const [searchQuery, setSearchQuery] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [datePreset, setDatePreset] = useState("all"); // 'all' | 'today' | '7days' | '30days' | 'month' | 'custom'
  const [dateError, setDateError] = useState("");
  const [showVisibilityGuide, setShowVisibilityGuide] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [updatingVisibilityId, setUpdatingVisibilityId] = useState(null);
  const ITEMS_PER_PAGE = 10;

  const handleStartDateChange = (val) => {
    setStartDate(val);
    setDatePreset("custom");
    if (val && endDate && val > endDate) {
      setDateError("Start date cannot be after end date.");
    } else {
      setDateError("");
      setCurrentPage(1);
    }
  };

  const handleEndDateChange = (val) => {
    setEndDate(val);
    setDatePreset("custom");
    if (startDate && val && startDate > val) {
      setDateError("End date cannot be before start date.");
    } else {
      setDateError("");
      setCurrentPage(1);
    }
  };

  // Build query params for backend API
  const queryParams = useMemo(() => {
    const selectedTypes = [];
    if (filters.music) selectedTypes.push("music");
    if (filters.podcast) selectedTypes.push("podcast");
    if (filters.movie) selectedTypes.push("movie");

    let typeParam = "all";
    if (selectedTypes.length > 0 && selectedTypes.length < 3) {
      typeParam = selectedTypes.join(",");
    } else if (selectedTypes.length === 0) {
      typeParam = "none";
    }

    let isPremiumParam = "all";
    if (accessFilter === "free") isPremiumParam = "false";
    else if (accessFilter === "premium") isPremiumParam = "true";

    let sortParam = "newest";
    if (sortBy === "Oldest") sortParam = "oldest";
    else if (sortBy === "Name") sortParam = "name";

    return {
      search: searchQuery.trim(),
      type: typeParam,
      status: statusFilter,
      isPremium: isPremiumParam,
      visibility: visibilityFilter,
      genre: genreFilter,
      startDate: (!dateError && startDate) ? startDate : undefined,
      endDate: (!dateError && endDate) ? endDate : undefined,
      sortBy: sortParam,
      page: currentPage,
      limit: ITEMS_PER_PAGE,
    };
  }, [filters, accessFilter, statusFilter, visibilityFilter, genreFilter, searchQuery, startDate, endDate, dateError, sortBy, currentPage]);

  const [deleteAdminMedia] = useDeleteAdminMediaMutation();
  const [updateAdminMedia, { isLoading: isPublishing }] = useUpdateAdminMediaMutation();
  const [reconcileMedia, { isLoading: isReconciling }] = useReconcileAdminMediaMutation();
  const [bulkAdminMedia] = useBulkAdminMediaMutation();
  const [retryTranscodeMedia] = useRetryTranscodeMediaMutation();

  // Multi-select & Bulk state
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [bulkActionTarget, setBulkActionTarget] = useState(null); // { action, visibility, count }
  const [isBulkOperating, setIsBulkOperating] = useState(false);
  const [retryingIds, setRetryingIds] = useState(new Set());

  const { data: mediaList, isLoading, error, isFetching, refetch } = useGetAdminMediaQuery(queryParams);

  useEffect(() => {
    let timer = null;
    const unsubscribe = subscribeAdminEvent("media:transcode", () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        refetch();
      }, 200);
    });
    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, [refetch]);

  // Track previously transcoding items and notify when any completes
  const prevTranscodingIds = useRef(new Set());
  useEffect(() => {
    if (!mediaList) return;
    const items = Array.isArray(mediaList) ? mediaList : [];
    const currentTranscodingIds = new Set();

    items.forEach((item) => {
      if (item.transcodingStatus === "processing") {
        currentTranscodingIds.add(item._id);
      } else if (
        prevTranscodingIds.current.has(item._id) &&
        (item.transcodingStatus === "completed" || item.isPublished)
      ) {
        toast.success(`🎉 Transcoding complete for "${item.title}"! Media is ready for streaming.`, {
          toastId: `transcoded-${item._id}`,
          autoClose: 6000,
        });
      }
    });

    prevTranscodingIds.current = currentTranscodingIds;
  }, [mediaList]);

  const handleSyncTranscode = async () => {
    try {
      await reconcileMedia().unwrap();
      refetch();
      toast.success("AWS MediaConvert jobs checked and synchronized!");
    } catch {
      refetch();
    }
  };

  const handleVisibilityChange = async (item, newVisibility) => {
    if (!item || item.visibility === newVisibility) return;
    setUpdatingVisibilityId(item._id);
    try {
      await updateAdminMedia({
        id: item._id,
        visibility: newVisibility,
      }).unwrap();
      toast.success(`"${item.title}" is now ${newVisibility.toUpperCase()}`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update visibility");
    } finally {
      setUpdatingVisibilityId(null);
    }
  };

  const handleFilterChange = (filter) => {
    setFilters((prev) => ({ ...prev, [filter]: !prev[filter] }));
    setCurrentPage(1);
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setCurrentPage(1);
  };

  const [deleteTarget, setDeleteTarget] = useState(null); // { id, title } | null
  const [isDeleting, setIsDeleting] = useState(false);
  const [previewMediaId, setPreviewMediaId] = useState(null);

  const handleEdit = (id) => {
    onTabChange("Edit", id);
  };

  const handleDelete = (id, title) => {
    setDeleteTarget({ id, title: title || "this item" });
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteAdminMedia(deleteTarget.id).unwrap();
      toast.success(`"${deleteTarget.title}" deleted successfully`);
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete media");
    } finally {
      setIsDeleting(false);
    }
  };

  const handlePublish = async (item) => {
    try {
      await updateAdminMedia({
        id: item._id,
        isPublished: true,
        isActive: true,
      }).unwrap();
      toast.success(`"${item.title}" is now published and live!`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to publish media");
    }
  };

  const handleRetryTranscode = async (item) => {
    setRetryingIds((prev) => new Set(prev).add(item._id));
    try {
      await retryTranscodeMedia(item._id).unwrap();
      toast.success(`Transcoding restarted for "${item.title}". AWS MediaConvert job queued.`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Failed to retry transcoding");
    } finally {
      setRetryingIds((prev) => {
        const next = new Set(prev);
        next.delete(item._id);
        return next;
      });
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const executeBulkAction = async (action, visibilityVal = null) => {
    const idsArray = Array.from(selectedIds);
    if (idsArray.length === 0) return;

    setIsBulkOperating(true);
    try {
      const res = await bulkAdminMedia({
        ids: idsArray,
        action,
        ...(visibilityVal ? { visibility: visibilityVal } : {}),
      }).unwrap();
      toast.success(res?.message || `Bulk ${action} succeeded for ${idsArray.length} items.`);
      setSelectedIds(new Set());
      setBulkActionTarget(null);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || `Failed to execute bulk ${action}`);
    } finally {
      setIsBulkOperating(false);
    }
  };

  const handleExportCSV = () => {
    const itemsToExport = selectedIds.size > 0
      ? paginatedItems.filter((i) => selectedIds.has(i._id))
      : paginatedItems;

    if (itemsToExport.length === 0) {
      toast.info("No media items to export.");
      return;
    }

    const headers = ["ID", "Title", "Type", "Visibility", "Published", "Transcoding", "Duration(s)", "Genres", "Created At"];
    const rows = itemsToExport.map((item) => [
      `"${item._id}"`,
      `"${(item.title || "").replace(/"/g, '""')}"`,
      `"${item.type || ""}"`,
      `"${item.visibility || ""}"`,
      item.isPublished ? "Live" : "Draft",
      `"${item.transcodingStatus || ""}"`,
      item.duration ? Math.round(item.duration) : 0,
      `"${(item.genres || []).join(";")}"`,
      `"${item.createdAt ? new Date(item.createdAt).toISOString() : ""}"`
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `media_export_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${itemsToExport.length} media item(s) to CSV!`);
  };

  const handleDatePreset = (preset) => {
    setDatePreset(preset);
    const now = new Date();
    const formatYYYYMMDD = (d) => {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const day = String(d.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    };

    setDateError("");
    if (preset === "all") {
      setStartDate("");
      setEndDate("");
    } else if (preset === "today") {
      const todayStr = formatYYYYMMDD(now);
      setStartDate(todayStr);
      setEndDate(todayStr);
    } else if (preset === "7days") {
      const past = new Date();
      past.setDate(now.getDate() - 7);
      setStartDate(formatYYYYMMDD(past));
      setEndDate(formatYYYYMMDD(now));
    } else if (preset === "30days") {
      const past = new Date();
      past.setDate(now.getDate() - 30);
      setStartDate(formatYYYYMMDD(past));
      setEndDate(formatYYYYMMDD(now));
    } else if (preset === "month") {
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      setStartDate(formatYYYYMMDD(startOfMonth));
      setEndDate(formatYYYYMMDD(now));
    }
    setCurrentPage(1);
  };

  // Status counts from backend aggregation facet (or fallback)
  const counts = useMemo(() => {
    if (mediaList?.counts) return mediaList.counts;
    const list = Array.isArray(mediaList) ? mediaList : [];
    return {
      all: list.length,
      live: list.filter((x) => x.isPublished).length,
      ready: list.filter((x) => !x.isPublished && x.transcodingStatus === "completed").length,
      transcoding: list.filter((x) => x.transcodingStatus === "processing").length,
      failed: list.filter((x) => x.transcodingStatus === "failed").length,
    };
  }, [mediaList]);

  // Extract available unique genres from media list
  const availableGenres = useMemo(() => {
    const baseGenres = ["pop", "hip-hop", "rock", "jazz", "electronic", "r&b", "classical", "indie", "ambient", "soundtrack"];
    const set = new Set(baseGenres);
    if (Array.isArray(mediaList)) {
      mediaList.forEach((item) => {
        if (Array.isArray(item.genres)) {
          item.genres.forEach((g) => g && set.add(g.trim().toLowerCase()));
        } else if (typeof item.genres === "string" && item.genres) {
          item.genres.split(",").forEach((g) => g && set.add(g.trim().toLowerCase()));
        }
      });
    }
    return Array.from(set).sort();
  }, [mediaList]);

  // Check if any non-default filters are active
  const isFiltered =
    !filters.music ||
    !filters.podcast ||
    !filters.movie ||
    statusFilter !== "all" ||
    accessFilter !== "all" ||
    visibilityFilter !== "all" ||
    genreFilter !== "all" ||
    searchQuery.trim() !== "" ||
    Boolean(startDate) ||
    Boolean(endDate) ||
    datePreset !== "all";

  const resetFilters = () => {
    setFilters({ music: true, podcast: true, movie: true });
    setStatusFilter("all");
    setAccessFilter("all");
    setVisibilityFilter("all");
    setGenreFilter("all");
    setSearchQuery("");
    setStartDate("");
    setEndDate("");
    setDatePreset("all");
    setDateError("");
    setSortBy("Newest");
    setCurrentPage(1);
  };

  const paginatedItems = Array.isArray(mediaList) ? mediaList : [];
  const totalPages = mediaList?.totalPages || Math.ceil((mediaList?.total || paginatedItems.length) / ITEMS_PER_PAGE) || 1;
  const totalItems = mediaList?.total ?? paginatedItems.length;

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  const handlePrevPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  return (
    <div className="bg-black text-white p-4 sm:p-6 min-h-screen">
      {/* Header */}
      <div className="flex items-center mb-4 sm:mb-6">
        <button className="mr-2 sm:mr-4">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <h1 className="text-lg sm:text-xl font-medium font-lexend">Media Management</h1>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap mb-6 sm:mb-8 border-b border-gray-800">
        <button
          onClick={() => onTabChange("Upload")}
          className="px-0 py-2 sm:py-3 text-xs sm:text-sm font-medium mr-4 sm:mr-8 border-b-2 border-transparent text-gray-400 hover:text-white"
        >
          Upload
        </button>
        <button className="px-0 py-2 sm:py-3 text-xs sm:text-sm font-medium mr-4 sm:mr-8 border-b-2 border-[#FF725E] text-white">
          Uploaded Contents
        </button>
        <button
          onClick={() => onTabChange("Drafts")}
          className="px-0 py-2 sm:py-3 text-xs sm:text-sm font-medium mr-4 sm:mr-8 border-b-2 border-transparent text-gray-400 hover:text-white"
        >
          Drafts
        </button>
        <button
          onClick={() => onTabChange("Archive")}
          className="px-0 py-2 sm:py-3 text-xs sm:text-sm font-medium border-b-2 border-transparent text-gray-400 hover:text-white"
        >
          Archive
        </button>
      </div>

      {/* Status Quick Filter Pills */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <button
          onClick={() => { setStatusFilter("all"); setCurrentPage(1); }}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
            statusFilter === "all"
              ? "bg-[#FF725E] text-white shadow-sm"
              : "bg-gray-800/80 text-gray-300 hover:bg-gray-700"
          }`}
        >
          All Items ({counts.all})
        </button>
        <button
          onClick={() => { setStatusFilter("live"); setCurrentPage(1); }}
          className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
            statusFilter === "live"
              ? "bg-emerald-600 text-white"
              : "bg-gray-800/80 text-gray-300 hover:bg-gray-700"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
          Live Published ({counts.live})
        </button>
        <button
          onClick={() => { setStatusFilter("ready"); setCurrentPage(1); }}
          className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
            statusFilter === "ready"
              ? "bg-blue-600 text-white"
              : "bg-gray-800/80 text-gray-300 hover:bg-gray-700"
          }`}
        >
          <span className="w-2 h-2 rounded-full bg-blue-400 inline-block" />
          Ready / Drafts ({counts.ready})
        </button>
        {counts.transcoding > 0 && (
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => { setStatusFilter("transcoding"); setCurrentPage(1); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
                statusFilter === "transcoding"
                  ? "bg-amber-600 text-white"
                  : "bg-gray-800/80 text-amber-300 hover:bg-gray-700"
              }`}
            >
              <RefreshCw className="w-3 h-3 animate-spin" />
              Transcoding ({counts.transcoding})
            </button>
            <button
              onClick={handleSyncTranscode}
              disabled={isReconciling}
              title="Query AWS MediaConvert to sync completed jobs"
              className="px-2.5 py-1.5 rounded-full text-xs font-medium bg-gray-800/90 hover:bg-gray-700 text-gray-300 hover:text-white border border-gray-700 flex items-center gap-1.5 transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${isReconciling ? "animate-spin text-[#FF725E]" : "text-gray-400"}`} />
              <span className="hidden sm:inline">Sync AWS</span>
            </button>
          </div>
        )}
        {counts.failed > 0 && (
          <button
            onClick={() => { setStatusFilter("failed"); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium flex items-center gap-1.5 transition-colors ${
              statusFilter === "failed"
                ? "bg-rose-600 text-white"
                : "bg-gray-800/80 text-rose-300 hover:bg-gray-700"
            }`}
          >
            <AlertCircle className="w-3 h-3" />
            Failed ({counts.failed})
          </button>
        )}

        <button
          onClick={() => setShowVisibilityGuide((prev) => !prev)}
          className={`ml-auto text-xs flex items-center gap-1.5 px-3 py-1.5 rounded-lg border transition-all ${
            showVisibilityGuide
              ? "bg-[#FF725E]/20 text-[#FF725E] border-[#FF725E]/40"
              : "bg-gray-800/80 text-gray-300 hover:text-white border-gray-700 hover:bg-gray-700"
          }`}
          title="Toggle Visibility Guide"
        >
          <Info className="w-3.5 h-3.5 text-[#FF725E]" />
          <span>Visibility Guide</span>
        </button>

        {isFiltered && (
          <button
            onClick={resetFilters}
            className="text-xs text-[#FF725E] hover:text-[#ff8a78] flex items-center gap-1 px-2.5 py-1 rounded bg-[#FF725E]/10 border border-[#FF725E]/30"
          >
            <X className="w-3 h-3" /> Reset Filters
          </button>
        )}
      </div>

      {/* Visibility Guide Explanatory Card */}
      {showVisibilityGuide && (
        <div className="mb-4 bg-gradient-to-r from-gray-900 via-gray-900 to-gray-850 p-4 rounded-xl border border-gray-800 shadow-lg relative animate-fadeIn">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-800">
            <div className="flex items-center gap-2">
              <span className="p-1 rounded bg-[#FF725E]/20 text-[#FF725E]">
                <Info className="w-4 h-4" />
              </span>
              <h4 className="text-white text-sm font-semibold font-lexend">
                Media Visibility Guide for Admins
              </h4>
            </div>
            <button
              onClick={() => setShowVisibilityGuide(false)}
              className="text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Public */}
            <div className="bg-gray-950/70 p-3 rounded-lg border border-emerald-500/20 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-emerald-400 font-semibold text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30">
                    🌐 Public
                  </span>
                  <span className="text-[11px] text-emerald-400/80 font-medium">Platform Wide</span>
                </div>
                <p className="text-gray-300 text-xs leading-relaxed mb-2">
                  Anyone using the mobile app or web platform can find, search, and stream this content.
                </p>
              </div>
              <ul className="text-[11px] text-gray-400 space-y-1 list-disc list-inside border-t border-gray-800/80 pt-2">
                <li>Shows in Global Search</li>
                <li>Appears in genre feeds & carousels</li>
                <li>Listed on artist profile pages</li>
              </ul>
            </div>

            {/* Unlisted */}
            <div className="bg-gray-950/70 p-3 rounded-lg border border-amber-500/20 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-amber-300 font-semibold text-xs px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/30">
                    🔗 Unlisted
                  </span>
                  <span className="text-[11px] text-amber-300/80 font-medium">Link Access Only</span>
                </div>
                <p className="text-gray-300 text-xs leading-relaxed mb-2">
                  Hidden from search and feeds. Only users with a direct share link, notification, or playlist can view it.
                </p>
              </div>
              <ul className="text-[11px] text-gray-400 space-y-1 list-disc list-inside border-t border-gray-800/80 pt-2">
                <li>Hidden from search & explore tabs</li>
                <li>Great for VIP early access & previews</li>
                <li>Accessible via targeted push campaigns</li>
              </ul>
            </div>

            {/* Private */}
            <div className="bg-gray-950/70 p-3 rounded-lg border border-purple-500/20 flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="text-purple-300 font-semibold text-xs px-2 py-0.5 rounded-full bg-purple-500/10 border border-purple-500/30">
                    🔒 Private
                  </span>
                  <span className="text-[11px] text-purple-300/80 font-medium">Admins Only</span>
                </div>
                <p className="text-gray-300 text-xs leading-relaxed mb-2">
                  Completely blocked from regular users. Only administrators and content managers can see and preview it.
                </p>
              </div>
              <ul className="text-[11px] text-gray-400 space-y-1 list-disc list-inside border-t border-gray-800/80 pt-2">
                <li>Blocked on all user endpoints (404/403)</li>
                <li>Use for drafts, review, or embargoes</li>
                <li>Transcoding QA before publishing</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Date Range Filter Bar */}
      <div className="bg-gray-900/60 p-3 rounded-xl border border-gray-800 mb-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="text-xs text-gray-400 font-medium flex items-center gap-1.5 mr-1">
            <Calendar className="w-3.5 h-3.5 text-[#FF725E]" />
            Date Filter:
          </span>
          {[
            { id: "all", label: "All Time" },
            { id: "today", label: "Today" },
            { id: "7days", label: "Last 7 Days" },
            { id: "30days", label: "Last 30 Days" },
            { id: "month", label: "This Month" },
          ].map((preset) => (
            <button
              key={preset.id}
              onClick={() => handleDatePreset(preset.id)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                datePreset === preset.id
                  ? "bg-[#FF725E] text-white"
                  : "bg-gray-800 text-gray-300 hover:bg-gray-700 hover:text-white"
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Custom Date Inputs */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">From:</span>
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(e) => handleStartDateChange(e.target.value)}
                className={`bg-gray-800 border text-white text-xs px-2.5 py-1 rounded-lg focus:outline-none [color-scheme:dark] ${
                  dateError ? "border-rose-500 focus:border-rose-400" : "border-gray-700 focus:border-[#FF725E]"
                }`}
              />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs text-gray-400">To:</span>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => handleEndDateChange(e.target.value)}
                className={`bg-gray-800 border text-white text-xs px-2.5 py-1 rounded-lg focus:outline-none [color-scheme:dark] ${
                  dateError ? "border-rose-500 focus:border-rose-400" : "border-gray-700 focus:border-[#FF725E]"
                }`}
              />
            </div>
            {(startDate || endDate) && (
              <button
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setDatePreset("all");
                  setDateError("");
                  setCurrentPage(1);
                }}
                title="Clear date filter"
                className="p-1 text-gray-400 hover:text-rose-400 transition-colors"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          {dateError && (
            <div className="flex items-center gap-1.5 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2.5 py-0.5 rounded-lg">
              <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{dateError}</span>
            </div>
          )}
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between mb-5 gap-4 bg-gray-900/60 p-3.5 rounded-xl border border-gray-800">
        {/* Type Checkboxes */}
        <div className="flex flex-wrap items-center gap-4">
          <span className="text-xs text-gray-400 font-medium">Type:</span>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.music}
              onChange={() => handleFilterChange("music")}
              className="w-4 h-4 accent-[#FF725E] bg-transparent border border-gray-500 rounded focus:ring-1"
            />
            <span className="text-xs sm:text-sm text-gray-200">Music</span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.podcast}
              onChange={() => handleFilterChange("podcast")}
              className="w-4 h-4 accent-[#FF725E] bg-transparent border border-gray-500 rounded focus:ring-1"
            />
            <span className="text-xs sm:text-sm text-gray-200">Podcast</span>
          </label>
          <label className="flex items-center space-x-2 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.movie}
              onChange={() => handleFilterChange("movie")}
              className="w-4 h-4 accent-[#FF725E] bg-transparent border border-gray-500 rounded focus:ring-1"
            />
            <span className="text-xs sm:text-sm text-gray-200">Movie</span>
          </label>
        </div>

        {/* Dropdowns & Search */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
          {/* Access Tier Filter */}
          <select
            value={accessFilter}
            onChange={(e) => { setAccessFilter(e.target.value); setCurrentPage(1); }}
            className="bg-gray-800 border border-gray-700 text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#FF725E]"
          >
            <option value="all">Access: All Tiers</option>
            <option value="free">Free Only</option>
            <option value="premium">Premium Only</option>
          </select>

          {/* Visibility Filter */}
          <select
            value={visibilityFilter}
            onChange={(e) => { setVisibilityFilter(e.target.value); setCurrentPage(1); }}
            className="bg-gray-800 border border-gray-700 text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#FF725E]"
          >
            <option value="all">Visibility: All</option>
            <option value="public">🌐 Public</option>
            <option value="unlisted">🔗 Unlisted</option>
            <option value="private">🔒 Private</option>
          </select>

          {/* Genre Filter */}
          {availableGenres.length > 0 && (
            <select
              value={genreFilter}
              onChange={(e) => { setGenreFilter(e.target.value); setCurrentPage(1); }}
              className="bg-gray-800 border border-gray-700 text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#FF725E] capitalize"
            >
              <option value="all">Genre: All</option>
              {availableGenres.map((g) => (
                <option key={g} value={g} className="capitalize">
                  {g}
                </option>
              ))}
            </select>
          )}

          {/* Sort By Dropdown */}
          <select
            value={sortBy}
            onChange={handleSortChange}
            className="bg-gray-800 border border-gray-700 text-white text-xs px-3 py-2 rounded-lg focus:outline-none focus:border-[#FF725E]"
          >
            <option value="Newest">Sort: Newest</option>
            <option value="Oldest">Sort: Oldest</option>
            <option value="Name">Sort: Name (A-Z)</option>
          </select>

          {/* Search Box */}
          <div className="relative flex-1 sm:w-48 md:w-56">
            <img
              src={searchIcon}
              alt="Search"
              className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4"
            />
            <input
              type="text"
              placeholder="Search title..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
              className="bg-gray-800 border border-gray-700 text-white pl-9 pr-3 py-1.5 rounded-lg text-xs w-full focus:outline-none focus:border-[#FF725E]"
            />
          </div>
        </div>
      </div>

      {/* Select All & Export Bar */}
      <div className="flex items-center justify-between px-2 py-1 mb-2 text-xs text-gray-400">
        <label className="flex items-center gap-2 cursor-pointer hover:text-white transition-colors">
          <input
            type="checkbox"
            checked={paginatedItems.length > 0 && paginatedItems.every((i) => selectedIds.has(i._id))}
            onChange={() => {
              const allSelected = paginatedItems.length > 0 && paginatedItems.every((i) => selectedIds.has(i._id));
              if (allSelected) {
                setSelectedIds(new Set());
              } else {
                const next = new Set(selectedIds);
                paginatedItems.forEach((i) => next.add(i._id));
                setSelectedIds(next);
              }
            }}
            className="w-4 h-4 accent-[#FF725E] rounded bg-gray-800 border-gray-700 cursor-pointer"
          />
          <span className="font-medium">Select All on this page ({paginatedItems.length})</span>
        </label>
        <button
          onClick={handleExportCSV}
          title="Export current or selected items to CSV"
          className="flex items-center gap-1.5 text-gray-300 hover:text-white transition-colors py-1 px-2.5 rounded bg-gray-800/80 border border-gray-700"
        >
          <Download className="w-3.5 h-3.5 text-[#FF725E]" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Media Items List */}
      <div className="space-y-3 sm:space-y-4">
        {isLoading ? (
          <div className="text-center text-gray-400 text-sm justify-center my-auto sm:text-base py-12">
            <Loader />
          </div>
        ) : error ? (
          <div className="text-center text-red-500 text-sm sm:text-base py-8">
            Error: {error.message || "Failed to load media"}
          </div>
        ) : paginatedItems.length > 0 ? (
          paginatedItems.map((item) => (
            <div
              key={item._id}
              className={`flex flex-col sm:flex-row sm:items-center sm:justify-between bg-gray-900 rounded-lg p-3 sm:p-4 border transition-colors ${
                selectedIds.has(item._id) ? "border-[#FF725E]/60 bg-gray-900/90" : "border-gray-800 hover:border-gray-700"
              }`}
            >
              <div className="flex items-center space-x-3 sm:space-x-4">
                {/* Multi-select Checkbox */}
                <input
                  type="checkbox"
                  checked={selectedIds.has(item._id)}
                  onChange={() => toggleSelectOne(item._id)}
                  className="w-4 h-4 accent-[#FF725E] rounded bg-gray-800 border-gray-700 cursor-pointer flex-shrink-0"
                />
                {/* Clickable Thumbnail with Play Overlay */}
                <div
                  onClick={() => setPreviewMediaId(item._id)}
                  title="Click to preview & play media"
                  className="relative group cursor-pointer flex-shrink-0 overflow-hidden rounded-lg border border-gray-800"
                >
                  {item.thumbnailUrl ? (
                    <img
                      src={formatThumbnailUrl(item.thumbnailUrl)}
                      alt={item.title || "Media Thumbnail"}
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = THUMBNAIL_FALLBACK;
                      }}
                      className="w-24 h-16 sm:w-36 sm:h-20 object-cover bg-gray-800 transition-transform group-hover:scale-105"
                    />
                  ) : (
                    <div className="w-24 h-16 sm:w-36 sm:h-20 bg-gray-800 flex items-center justify-center border border-gray-700">
                      <svg className="w-5 h-5 sm:w-6 sm:h-6 text-[#FF725E]" fill="currentColor" viewBox="0 0 24 24">
                        <path d="M8 5v14l11-7z" />
                      </svg>
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-8 h-8 rounded-full bg-[#FF725E] flex items-center justify-center text-white shadow-lg transform group-hover:scale-110 transition-transform">
                      <Play className="w-4 h-4 fill-current ml-0.5" />
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3
                      onClick={() => setPreviewMediaId(item._id)}
                      className="text-white text-base sm:text-lg font-lexend font-semibold cursor-pointer hover:text-[#FF725E] transition-colors"
                    >
                      {item.title}
                    </h3>
                    {item.isPublished ? (
                      <span className="bg-emerald-500/20 text-emerald-400 text-[10px] px-2 py-0.5 rounded-full border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Live
                      </span>
                    ) : item.transcodingStatus === "processing" ? (
                      <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full border border-amber-500/30 flex items-center gap-1 animate-pulse">
                        <RefreshCw className="w-3 h-3 animate-spin" /> Transcoding
                      </span>
                    ) : item.transcodingStatus === "failed" ? (
                      <span className="bg-rose-500/20 text-rose-400 text-[10px] px-2 py-0.5 rounded-full border border-rose-500/30 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Transcode Error
                      </span>
                    ) : (
                      <span className="bg-blue-500/20 text-blue-300 text-[10px] px-2 py-0.5 rounded-full border border-blue-500/30">
                        Ready / Draft
                      </span>
                    )}

                    {/* Visibility Badge */}
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full border capitalize flex items-center gap-1 font-medium ${
                        item.visibility === "public"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : item.visibility === "unlisted"
                          ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                          : "bg-purple-500/10 text-purple-300 border-purple-500/30"
                      }`}
                    >
                      {item.visibility === "public"
                        ? "🌐 Public"
                        : item.visibility === "unlisted"
                        ? "🔗 Unlisted"
                        : "🔒 Private"}
                    </span>
                  </div>
                  <p className="text-[#8A8A8A] font-semibold font-lexend text-xs sm:text-sm mt-1 capitalize">
                    {item.type} {item.duration ? `· ${formatWatchDuration(item.duration)}` : ""} {item.createdAt ? `· ${new Date(item.createdAt).toLocaleDateString()}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-nowrap justify-between sm:justify-end gap-1.5 sm:gap-2 mt-3 sm:mt-0 overflow-x-auto items-center">
                {/* Play / Preview Button */}
                <button
                  onClick={() => setPreviewMediaId(item._id)}
                  title="Preview & Play Media"
                  className="bg-[#4B4B4B] hover:bg-[#FF725E] text-white px-2.5 sm:px-3 py-1.5 rounded-xl text-[10px] sm:text-xs flex items-center space-x-1.5 flex-shrink-0 whitespace-nowrap transition-colors"
                >
                  <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                  <span>Play</span>
                </button>

                {/* Retry Transcode Button for Failed / Stuck items */}
                {(item.transcodingStatus === "failed" || item.transcodingStatus === "processing") && (
                  <button
                    onClick={() => handleRetryTranscode(item)}
                    disabled={retryingIds.has(item._id)}
                    title="Re-submit AWS MediaConvert Transcoding Job"
                    className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-2.5 sm:px-3 py-1.5 rounded-xl text-[10px] sm:text-xs flex items-center space-x-1.5 flex-shrink-0 whitespace-nowrap transition-colors"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${retryingIds.has(item._id) ? "animate-spin text-amber-400" : ""}`} />
                    <span>{retryingIds.has(item._id) ? "Retrying..." : "Retry Transcode"}</span>
                  </button>
                )}

                {!item.isPublished && item.transcodingStatus === "completed" && (
                  <button
                    onClick={() => handlePublish(item)}
                    disabled={isPublishing}
                    className="bg-[#FF725E] hover:bg-[#ff5d46] text-white px-2.5 sm:px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-medium flex items-center space-x-1 flex-shrink-0 transition-colors shadow-sm"
                  >
                    <span>Publish Live</span>
                  </button>
                )}

                {/* Quick Visibility Selector beside Edit */}
                <div className="relative inline-flex items-center">
                  <select
                    value={item.visibility || "public"}
                    onChange={(e) => handleVisibilityChange(item, e.target.value)}
                    disabled={updatingVisibilityId === item._id}
                    title="Change visibility (Public, Unlisted, Private)"
                    className={`text-[10px] sm:text-xs font-medium px-2 sm:px-2.5 py-1.5 rounded-xl border cursor-pointer focus:outline-none transition-colors ${
                      item.visibility === "public"
                        ? "bg-emerald-950/70 text-emerald-300 border-emerald-700/60 hover:bg-emerald-900/80"
                        : item.visibility === "unlisted"
                        ? "bg-amber-950/70 text-amber-300 border-amber-700/60 hover:bg-amber-900/80"
                        : "bg-purple-950/70 text-purple-300 border-purple-700/60 hover:bg-purple-900/80"
                    }`}
                  >
                    <option value="public" className="bg-gray-900 text-emerald-400">🌐 Public</option>
                    <option value="unlisted" className="bg-gray-900 text-amber-400">🔗 Unlisted</option>
                    <option value="private" className="bg-gray-900 text-purple-300">🔒 Private</option>
                  </select>
                </div>

                <button
                  onClick={() => handleEdit(item._id)}
                  className="bg-[#4B4B4B] hover:bg-gray-600 text-white px-2.5 sm:px-3 py-1.5 rounded-xl text-[10px] sm:text-xs flex items-center space-x-1 flex-shrink-0 whitespace-nowrap"
                >
                  <img src={Edit} alt="Edit Icon" className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => handleDelete(item._id, item.title)}
                  className="bg-[#4B4B4B] hover:bg-red-600 text-white px-2.5 sm:px-3 py-1.5 rounded-xl text-[10px] sm:text-xs flex items-center space-x-1 flex-shrink-0 whitespace-nowrap transition-colors"
                >
                  <img src={Delete} alt="Delete Icon" className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="text-center text-gray-400 text-sm sm:text-base py-12 bg-gray-900/40 rounded-xl border border-gray-800">
            No media found matching current filters.
          </div>
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex flex-wrap justify-center items-center gap-2 mt-4 sm:mt-6">
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 1}
            className={`px-3 py-1 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium ${
              currentPage === 1
                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                : "bg-[#4B4B4B] text-white hover:bg-gray-600"
            }`}
          >
            Previous
          </button>
          {[...Array(totalPages)].map((_, index) => {
            const page = index + 1;
            return (
              <button
                key={page}
                onClick={() => handlePageChange(page)}
                className={`px-3 py-1 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium ${
                  currentPage === page
                    ? "bg-[#FF725E] text-white"
                    : "bg-[#4B4B4B] text-white hover:bg-gray-600"
                }`}
              >
                {page}
              </button>
            );
          })}
          <button
            onClick={handleNextPage}
            disabled={currentPage === totalPages}
            className={`px-3 py-1 sm:px-4 sm:py-2 rounded-lg text-xs sm:text-sm font-medium ${
              currentPage === totalPages
                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                : "bg-[#4B4B4B] text-white hover:bg-gray-600"
            }`}
          >
            Next
          </button>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Media Content"
        itemName={deleteTarget?.title}
        message="Are you sure you want to permanently delete this media? This will permanently remove the original upload, thumbnail artwork, and all HLS streaming renditions from AWS S3."
        confirmText="Yes, Delete"
        cancelText="Keep Content"
        variant="danger"
        isLoading={isDeleting}
      />

      {/* Media Playback Preview Modal */}
      <MediaPreviewModal
        isOpen={Boolean(previewMediaId)}
        mediaId={previewMediaId}
        onClose={() => setPreviewMediaId(null)}
      />

      {/* Floating Bulk Action Bar */}
      {selectedIds.size > 0 && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 bg-gray-900/95 backdrop-blur-md border border-[#FF725E]/50 shadow-2xl rounded-2xl px-5 py-3 flex flex-wrap items-center gap-3 text-white max-w-[95vw]">
          <div className="flex items-center gap-2 pr-3 border-r border-gray-700">
            <span className="w-6 h-6 rounded-full bg-[#FF725E] text-white flex items-center justify-center text-xs font-bold font-lexend">
              {selectedIds.size}
            </span>
            <span className="text-xs font-medium font-lexend hidden sm:inline">Selected</span>
          </div>

          <button
            onClick={() => executeBulkAction("publish")}
            disabled={isBulkOperating}
            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Bulk Publish</span>
          </button>

          <div className="relative inline-flex items-center">
            <select
              onChange={(e) => {
                if (e.target.value) {
                  executeBulkAction("visibility", e.target.value);
                  e.target.value = "";
                }
              }}
              disabled={isBulkOperating}
              defaultValue=""
              className="bg-gray-800 border border-gray-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-[#FF725E] cursor-pointer"
            >
              <option value="" disabled>Set Visibility...</option>
              <option value="public">🌐 Make Public</option>
              <option value="unlisted">🔗 Make Unlisted</option>
              <option value="private">🔒 Make Private</option>
            </select>
          </div>

          <button
            onClick={handleExportCSV}
            className="bg-gray-800 hover:bg-gray-700 text-gray-200 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#FF725E]" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={() => setBulkActionTarget({ action: "archive", count: selectedIds.size })}
            disabled={isBulkOperating}
            className="bg-rose-900/40 hover:bg-rose-900/70 text-rose-300 border border-rose-800 px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Bulk Archive</span>
          </button>

          <button
            onClick={() => setSelectedIds(new Set())}
            className="text-gray-400 hover:text-white text-xs px-2 py-1 transition-colors"
          >
            Clear
          </button>
        </div>
      )}

      {/* Bulk Archive Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(bulkActionTarget)}
        onClose={() => !isBulkOperating && setBulkActionTarget(null)}
        onConfirm={() => executeBulkAction("archive")}
        title="Bulk Archive Media"
        itemName={`${bulkActionTarget?.count || 0} media item(s)`}
        message={`Are you sure you want to archive ${bulkActionTarget?.count || 0} selected media item(s)? They will be moved to Archive and deactivated.`}
        confirmText="Yes, Archive All"
        cancelText="Cancel"
        variant="danger"
        isLoading={isBulkOperating}
      />

      <style>
        {`
          input[type="checkbox"]:checked {
            background-color: #FF725E !important;
            border-color: #FF725E !important;
          }
        `}
      </style>
    </div>
  );
}