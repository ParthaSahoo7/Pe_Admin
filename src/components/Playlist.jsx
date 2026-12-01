import { useState, useMemo } from "react";
import {
  ChevronLeft,
  Plus,
  Play,
  Trash2,
  Edit3,
  Search,
  Music,
  Film,
  Mic,
  CheckCircle2,
  ListMusic,
  Globe,
  Lock,
  X,
  Clock,
  Sparkles,
} from "lucide-react";
import { toast } from "react-toastify";
import Loader from "./Loader";
import ConfirmationModal from "./ConfirmationModal";
import MediaPreviewModal from "./MediaPreviewModal";
import { formatClockDuration, formatWatchDuration } from "../utils/formatDuration";
import {
  useGetUserPlaylistsQuery,
  useGetPlaylistByIdQuery,
  useCreatePlaylistMutation,
  useUpdatePlaylistMutation,
  useAddMediaToPlaylistMutation,
  useRemoveMediaFromPlaylistMutation,
  useDeletePlaylistMutation,
  useGetAdminMediaQuery,
} from "../store/features/adminApi";

export default function Playlist({ onTabChange }) {
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [visibilityFilter, setVisibilityFilter] = useState("all");

  // Playlists API
  const { data: playlistsData, isLoading, error, refetch } = useGetUserPlaylistsQuery(
    visibilityFilter === "all" ? {} : { visibility: visibilityFilter }
  );

  const [createPlaylist, { isLoading: isCreating }] = useCreatePlaylistMutation();
  const [updatePlaylist, { isLoading: isUpdating }] = useUpdatePlaylistMutation();
  const [addMediaToPlaylist, { isLoading: isAddingMedia }] = useAddMediaToPlaylistMutation();
  const [removeMediaFromPlaylist, { isLoading: isRemovingMedia }] = useRemoveMediaFromPlaylistMutation();
  const [deletePlaylist, { isLoading: isDeleting }] = useDeletePlaylistMutation();

  // Detail playlist query
  const { data: activePlaylist, isLoading: isActiveLoading, refetch: refetchActive } = useGetPlaylistByIdQuery(
    selectedPlaylistId,
    { skip: !selectedPlaylistId }
  );

  // Modals state
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [editingPlaylist, setEditingPlaylist] = useState(null); // playlist obj or null
  const [isAddMediaModalOpen, setIsAddMediaModalOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null); // { id, name }
  const [previewMediaId, setPreviewMediaId] = useState(null);

  // Form state
  const [playlistForm, setPlaylistForm] = useState({
    name: "",
    description: "",
    visibility: "public",
    thumbnailUrl: "",
  });

  // Media Picker state
  const [pickerSearch, setPickerSearch] = useState("");
  const [pickerType, setPickerType] = useState("all");
  const { data: catalogMedia, isLoading: isCatalogLoading } = useGetAdminMediaQuery(
    {
      search: pickerSearch.trim() || undefined,
      type: pickerType !== "all" ? pickerType : undefined,
      limit: 50,
    },
    { skip: !isAddMediaModalOpen }
  );

  const playlists = Array.isArray(playlistsData) ? playlistsData : [];

  const filteredPlaylists = useMemo(() => {
    return playlists.filter((p) => {
      const matchSearch =
        !searchQuery.trim() ||
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchVis =
        visibilityFilter === "all" || p.visibility === visibilityFilter;
      return matchSearch && matchVis;
    });
  }, [playlists, searchQuery, visibilityFilter]);

  const openCreateModal = () => {
    setPlaylistForm({
      name: "",
      description: "",
      visibility: "public",
      thumbnailUrl: "",
    });
    setEditingPlaylist(null);
    setIsCreateModalOpen(true);
  };

  const openEditModal = (playlist) => {
    setPlaylistForm({
      name: playlist.name || "",
      description: playlist.description || "",
      visibility: playlist.visibility || "public",
      thumbnailUrl: playlist.thumbnailUrl || "",
    });
    setEditingPlaylist(playlist);
    setIsCreateModalOpen(true);
  };

  const handleSavePlaylist = async (e) => {
    e.preventDefault();
    if (!playlistForm.name.trim()) {
      toast.error("Playlist name is required.");
      return;
    }

    try {
      if (editingPlaylist) {
        await updatePlaylist({
          id: editingPlaylist._id,
          name: playlistForm.name.trim(),
          description: playlistForm.description.trim(),
          visibility: playlistForm.visibility,
          thumbnailUrl: playlistForm.thumbnailUrl.trim(),
        }).unwrap();
        toast.success(`Playlist "${playlistForm.name}" updated!`);
      } else {
        await createPlaylist({
          name: playlistForm.name.trim(),
          description: playlistForm.description.trim(),
          visibility: playlistForm.visibility,
          thumbnailUrl: playlistForm.thumbnailUrl.trim(),
        }).unwrap();
        toast.success(`Curated playlist "${playlistForm.name}" created!`);
      }
      setIsCreateModalOpen(false);
      refetch();
      if (selectedPlaylistId) refetchActive();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Failed to save playlist");
    }
  };

  const confirmDeletePlaylist = async () => {
    if (!deleteTarget) return;
    try {
      await deletePlaylist(deleteTarget.id).unwrap();
      toast.success(`Playlist "${deleteTarget.name}" deleted successfully.`);
      if (selectedPlaylistId === deleteTarget.id) {
        setSelectedPlaylistId(null);
      }
      setDeleteTarget(null);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Failed to delete playlist");
    }
  };

  const handleAddMedia = async (mediaId, mediaTitle) => {
    if (!selectedPlaylistId) return;
    try {
      await addMediaToPlaylist({ playlistId: selectedPlaylistId, mediaId }).unwrap();
      toast.success(`Added "${mediaTitle}" to playlist!`);
      refetchActive();
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Failed to add media");
    }
  };

  const handleRemoveMedia = async (mediaId, mediaTitle) => {
    if (!selectedPlaylistId) return;
    try {
      await removeMediaFromPlaylist({ playlistId: selectedPlaylistId, mediaId }).unwrap();
      toast.info(`Removed "${mediaTitle}" from playlist.`);
      refetchActive();
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Failed to remove media");
    }
  };

  const formatDuration = (sec) => {
    if (!Number.isFinite(sec) || sec <= 0) return "--:--";
    return formatClockDuration(sec);
  };

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 font-inter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          {selectedPlaylistId ? (
            <button
              onClick={() => setSelectedPlaylistId(null)}
              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
              title="Back to all playlists"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={() => onTabChange?.("Upload")}
              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold font-lexend flex items-center gap-2">
              <ListMusic className="w-6 h-6 text-[#FF725E]" />
              {selectedPlaylistId ? activePlaylist?.name || "Curated Playlist" : "Editorial Playlists & Collections"}
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
              {selectedPlaylistId
                ? "Manage tracks, play previews, reorder, and update playlist visibility"
                : "Curate branded playlists, genre spotlights, and trending audio/video collections for mobile users"}
            </p>
          </div>
        </div>

        {!selectedPlaylistId && (
          <button
            onClick={openCreateModal}
            className="flex items-center justify-center gap-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white px-4 py-2 rounded-xl text-xs sm:text-sm font-medium transition-all shadow-lg shadow-[#FF725E]/20"
          >
            <Plus className="w-4 h-4" />
            <span>Create Curated Playlist</span>
          </button>
        )}
      </div>

      {/* =============================================================== */}
      {/* VIEW 1: PLAYLIST DETAIL / TRACKS VIEW                          */}
      {/* =============================================================== */}
      {selectedPlaylistId ? (
        isActiveLoading ? (
          <div className="py-20 text-center"><Loader /></div>
        ) : !activePlaylist ? (
          <div className="py-12 text-center text-red-400">Playlist not found or unavailable.</div>
        ) : (
          <div className="space-y-6">
            {/* Playlist Hero Banner */}
            <div className="bg-gradient-to-r from-gray-900 via-gray-900/90 to-black border border-gray-800 rounded-2xl p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 shadow-xl">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
                {activePlaylist.thumbnailUrl ? (
                  <img
                    src={activePlaylist.thumbnailUrl}
                    alt={activePlaylist.name}
                    className="w-24 h-24 sm:w-32 sm:h-32 object-cover rounded-xl border border-gray-700 shadow-md flex-shrink-0"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='128' height='128' viewBox='0 0 24 24' fill='%23FF725E'><path d='M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z'/></svg>";
                    }}
                  />
                ) : (
                  <div className="w-24 h-24 sm:w-32 sm:h-32 rounded-xl bg-gradient-to-br from-gray-800 to-gray-950 border border-gray-700 flex items-center justify-center flex-shrink-0">
                    <ListMusic className="w-12 h-12 text-[#FF725E]" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span
                      className={`text-[10px] px-2.5 py-0.5 rounded-full border font-medium ${
                        activePlaylist.visibility === "public"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30"
                          : activePlaylist.visibility === "unlisted"
                          ? "bg-amber-500/10 text-amber-300 border-amber-500/30"
                          : "bg-purple-500/10 text-purple-300 border-purple-500/30"
                      }`}
                    >
                      {activePlaylist.visibility === "public"
                        ? "🌐 Public"
                        : activePlaylist.visibility === "unlisted"
                        ? "🔗 Unlisted"
                        : "🔒 Private"}
                    </span>
                    <span className="text-xs text-gray-400">
                      Curated by {activePlaylist.createdBy?.username || "Admin"}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold font-lexend text-white">{activePlaylist.name}</h2>
                  <p className="text-gray-400 text-xs sm:text-sm mt-1 max-w-xl">
                    {activePlaylist.description || "No description provided for this collection."}
                  </p>
                  <p className="text-gray-500 text-xs mt-2 flex items-center gap-2">
                    <span>{activePlaylist.mediaItems?.length || 0} items</span>
                    <span>•</span>
                    <span>
                      Total Duration:{" "}
                      {formatWatchDuration(
                        (activePlaylist.mediaItems || []).reduce((acc, m) => acc + (m?.duration || 0), 0)
                      )}
                    </span>
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-wrap self-end md:self-center">
                <button
                  onClick={() => setIsAddMediaModalOpen(true)}
                  className="bg-[#FF725E] hover:bg-[#ff5d46] text-white px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Tracks</span>
                </button>
                <button
                  onClick={() => openEditModal(activePlaylist)}
                  className="bg-gray-800 hover:bg-gray-700 text-gray-200 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors border border-gray-700"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setDeleteTarget({ id: activePlaylist._id, name: activePlaylist.name })}
                  className="bg-red-900/30 hover:bg-red-900/60 text-red-300 border border-red-800/80 px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete</span>
                </button>
              </div>
            </div>

            {/* Track List */}
            <div className="bg-gray-900 rounded-2xl border border-gray-800 overflow-hidden shadow-lg">
              <div className="grid grid-cols-12 gap-3 px-5 py-3.5 bg-gray-800/70 border-b border-gray-700 text-xs font-semibold text-gray-400">
                <div className="col-span-1 text-center">#</div>
                <div className="col-span-6 sm:col-span-5">Title & Artwork</div>
                <div className="col-span-2 hidden sm:block">Type</div>
                <div className="col-span-2 sm:col-span-2">Duration</div>
                <div className="col-span-3 sm:col-span-2 text-right">Actions</div>
              </div>

              <div className="divide-y divide-gray-800">
                {!activePlaylist.mediaItems || activePlaylist.mediaItems.length === 0 ? (
                  <div className="py-16 text-center text-gray-400">
                    <ListMusic className="w-10 h-10 text-gray-600 mx-auto mb-2" />
                    <p className="text-sm font-medium">This playlist is currently empty.</p>
                    <p className="text-xs text-gray-500 mt-1">Click "Add Tracks" above to select tracks from your catalog.</p>
                  </div>
                ) : (
                  activePlaylist.mediaItems.map((item, index) => {
                    if (!item) return null;
                    return (
                      <div
                        key={item._id || index}
                        className="grid grid-cols-12 gap-3 px-5 py-3 items-center hover:bg-gray-800/50 transition-colors"
                      >
                        <div className="col-span-1 text-center text-xs text-gray-500 font-medium">
                          {index + 1}
                        </div>
                        <div className="col-span-6 sm:col-span-5 flex items-center gap-3 min-w-0">
                          <div
                            onClick={() => setPreviewMediaId(item._id)}
                            className="relative group cursor-pointer flex-shrink-0 w-11 h-11 bg-gray-800 rounded-lg overflow-hidden border border-gray-700 flex items-center justify-center"
                            title="Play Track"
                          >
                            {item.thumbnailUrl ? (
                              <img
                                src={item.thumbnailUrl}
                                alt={item.title}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                onError={(e) => {
                                  e.currentTarget.onerror = null;
                                  e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44' viewBox='0 0 24 24' fill='%23FF725E'><path d='M8 5v14l11-7z'/></svg>";
                                }}
                              />
                            ) : (
                              <Play className="w-4 h-4 text-[#FF725E] fill-current" />
                            )}
                            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <Play className="w-4 h-4 text-white fill-current" />
                            </div>
                          </div>
                          <div className="min-w-0">
                            <h4
                              onClick={() => setPreviewMediaId(item._id)}
                              className="text-white text-sm font-medium truncate cursor-pointer hover:text-[#FF725E] transition-colors"
                            >
                              {item.title}
                            </h4>
                            <p className="text-[11px] text-gray-400 capitalize">
                              {item.type} {item.isPublished ? "• Live" : "• Draft"}
                            </p>
                          </div>
                        </div>
                        <div className="col-span-2 hidden sm:block">
                          <span className="text-xs text-gray-300 capitalize px-2 py-0.5 rounded bg-gray-800 border border-gray-700">
                            {item.type || "audio"}
                          </span>
                        </div>
                        <div className="col-span-2 sm:col-span-2 text-xs text-gray-400 font-mono">
                          {formatDuration(item.duration)}
                        </div>
                        <div className="col-span-3 sm:col-span-2 flex items-center justify-end gap-2">
                          <button
                            onClick={() => setPreviewMediaId(item._id)}
                            title="Preview Track"
                            className="p-1.5 rounded-lg bg-gray-800 hover:bg-[#FF725E] text-gray-300 hover:text-white transition-colors"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                          </button>
                          <button
                            onClick={() => handleRemoveMedia(item._id, item.title)}
                            disabled={isRemovingMedia}
                            title="Remove from Playlist"
                            className="p-1.5 rounded-lg bg-gray-800 hover:bg-rose-900/60 text-gray-400 hover:text-rose-300 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )
      ) : (
        /* =============================================================== */
        /* VIEW 2: PLAYLISTS GRID OVERVIEW                                */
        /* =============================================================== */
        <div>
          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 bg-gray-900/70 p-3.5 rounded-xl border border-gray-800">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search playlists..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="bg-gray-800 border border-gray-700 text-white pl-9 pr-3 py-1.5 rounded-lg text-xs w-full focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <select
                value={visibilityFilter}
                onChange={(e) => setVisibilityFilter(e.target.value)}
                className="bg-gray-800 border border-gray-700 text-white text-xs px-3 py-1.5 rounded-lg focus:outline-none focus:border-[#FF725E]"
              >
                <option value="all">Visibility: All</option>
                <option value="public">🌐 Public</option>
                <option value="unlisted">🔗 Unlisted</option>
                <option value="private">🔒 Private</option>
              </select>
            </div>

            <p className="text-xs text-gray-400">
              Showing <span className="text-white font-medium">{filteredPlaylists.length}</span> curated collection(s)
            </p>
          </div>

          {/* Grid */}
          {isLoading ? (
            <div className="py-20 text-center"><Loader /></div>
          ) : error ? (
            <div className="py-12 text-center text-red-400">
              Failed to load playlists: {error?.data?.message || error?.message || "Error"}
            </div>
          ) : filteredPlaylists.length === 0 ? (
            <div className="py-20 text-center bg-gray-900/40 rounded-2xl border border-gray-800">
              <ListMusic className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <h3 className="text-base font-medium text-white font-lexend">No editorial playlists found</h3>
              <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
                Create your first curated playlist or collection to highlight releases on mobile apps.
              </p>
              <button
                onClick={openCreateModal}
                className="mt-4 bg-[#FF725E] hover:bg-[#ff5d46] text-white px-4 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Create Playlist</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredPlaylists.map((playlist) => (
                <div
                  key={playlist._id}
                  className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden hover:border-gray-700 hover:shadow-xl transition-all group flex flex-col justify-between"
                >
                  <div>
                    {/* Thumbnail Artwork Header */}
                    <div
                      onClick={() => setSelectedPlaylistId(playlist._id)}
                      className="relative h-44 bg-gray-800 overflow-hidden cursor-pointer"
                    >
                      {playlist.thumbnailUrl ? (
                        <img
                          src={playlist.thumbnailUrl}
                          alt={playlist.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='180' viewBox='0 0 24 24' fill='%231f2937'><rect width='100%' height='100%' fill='%23111827'/><path d='M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z' fill='%23FF725E'/></svg>";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-gray-800 via-gray-850 to-black flex items-center justify-center">
                          <ListMusic className="w-14 h-14 text-[#FF725E]" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-black/30 group-hover:bg-black/50 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                        <div className="w-12 h-12 rounded-full bg-[#FF725E] text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                          <Play className="w-6 h-6 fill-current ml-0.5" />
                        </div>
                      </div>

                      {/* Visibility Badge */}
                      <div className="absolute top-3 right-3">
                        <span
                          className={`text-[10px] px-2.5 py-0.5 rounded-full border backdrop-blur-md font-medium shadow-md ${
                            playlist.visibility === "public"
                              ? "bg-emerald-950/80 text-emerald-300 border-emerald-700/60"
                              : playlist.visibility === "unlisted"
                              ? "bg-amber-950/80 text-amber-300 border-amber-700/60"
                              : "bg-purple-950/80 text-purple-300 border-purple-700/60"
                          }`}
                        >
                          {playlist.visibility === "public"
                            ? "🌐 Public"
                            : playlist.visibility === "unlisted"
                            ? "🔗 Unlisted"
                            : "🔒 Private"}
                        </span>
                      </div>
                    </div>

                    {/* Content Body */}
                    <div className="p-4">
                      <h3
                        onClick={() => setSelectedPlaylistId(playlist._id)}
                        className="text-base font-semibold font-lexend text-white hover:text-[#FF725E] transition-colors cursor-pointer truncate"
                      >
                        {playlist.name}
                      </h3>
                      <p className="text-gray-400 text-xs mt-1 line-clamp-2 min-h-[32px]">
                        {playlist.description || "No description provided."}
                      </p>
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-800/80 text-xs text-gray-500">
                        <span>{playlist.mediaItems?.length || 0} track(s)</span>
                        <span>{playlist.createdBy?.username || "Admin"}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-4 pb-4 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setSelectedPlaylistId(playlist._id)}
                      className="flex-1 bg-gray-800 hover:bg-[#FF725E] text-white py-1.5 rounded-xl text-xs font-medium transition-colors text-center"
                    >
                      Inspect Tracks
                    </button>
                    <button
                      onClick={() => openEditModal(playlist)}
                      className="p-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 transition-colors"
                      title="Edit playlist metadata"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => setDeleteTarget({ id: playlist._id, name: playlist.name })}
                      className="p-2 rounded-xl bg-gray-800 hover:bg-red-900/60 text-red-400 transition-colors"
                      title="Delete playlist"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =============================================================== */}
      {/* MODAL 1: CREATE / EDIT PLAYLIST MODAL                           */}
      {/* =============================================================== */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-lg font-semibold font-lexend text-white flex items-center gap-2">
                <ListMusic className="w-5 h-5 text-[#FF725E]" />
                {editingPlaylist ? "Edit Playlist Details" : "Create Curated Playlist"}
              </h3>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlaylist} className="space-y-4">
              <div>
                <label className="block text-xs text-gray-300 font-medium mb-1">Playlist Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Top Viral Hits 2026, Chill Evening Acoustics"
                  value={playlistForm.name}
                  onChange={(e) => setPlaylistForm({ ...playlistForm, name: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  placeholder="A short compelling description explaining this collection for mobile listeners."
                  value={playlistForm.description}
                  onChange={(e) => setPlaylistForm({ ...playlistForm, description: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-300 font-medium mb-1">Visibility</label>
                <select
                  value={playlistForm.visibility}
                  onChange={(e) => setPlaylistForm({ ...playlistForm, visibility: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-[#FF725E]"
                >
                  <option value="public">🌐 Public (Visible on Explore, Search & Home)</option>
                  <option value="unlisted">🔗 Unlisted (Accessible only via deep link)</option>
                  <option value="private">🔒 Private (Admin & internal only)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs text-gray-300 font-medium mb-1">Cover Artwork URL (Optional)</label>
                <input
                  type="url"
                  placeholder="https://... image link for playlist cover"
                  value={playlistForm.thumbnailUrl}
                  onChange={(e) => setPlaylistForm({ ...playlistForm, thumbnailUrl: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2 text-white text-xs sm:text-sm focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-medium text-gray-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="bg-[#FF725E] hover:bg-[#ff5d46] text-white px-5 py-2 rounded-xl text-xs font-medium transition-colors shadow-sm"
                >
                  {isCreating || isUpdating ? "Saving..." : editingPlaylist ? "Update Playlist" : "Create Playlist"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =============================================================== */}
      {/* MODAL 2: ADD TRACKS / MEDIA CATALOG PICKER                      */}
      {/* =============================================================== */}
      {isAddMediaModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-gray-800">
              <div>
                <h3 className="text-lg font-semibold font-lexend text-white">Add Tracks to "{activePlaylist?.name}"</h3>
                <p className="text-xs text-gray-400">Search and pick releases from your active media catalog</p>
              </div>
              <button
                onClick={() => setIsAddMediaModalOpen(false)}
                className="text-gray-400 hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row items-center gap-3 py-3 border-b border-gray-800">
              <div className="relative flex-1 w-full">
                <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search tracks by title..."
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <select
                value={pickerType}
                onChange={(e) => setPickerType(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF725E] w-full sm:w-36"
              >
                <option value="all">All Types</option>
                <option value="music">Music</option>
                <option value="movie">Movies</option>
                <option value="podcast">Podcasts</option>
              </select>
            </div>

            {/* Catalog List */}
            <div className="flex-1 overflow-y-auto divide-y divide-gray-800 py-2">
              {isCatalogLoading ? (
                <div className="py-12 text-center"><Loader /></div>
              ) : !catalogMedia || (Array.isArray(catalogMedia) && catalogMedia.length === 0) ? (
                <div className="py-12 text-center text-gray-400 text-xs">
                  No catalog items found matching search.
                </div>
              ) : (
                (Array.isArray(catalogMedia) ? catalogMedia : []).map((item) => {
                  const alreadyAdded = (activePlaylist?.mediaItems || []).some(
                    (m) => (m?._id || m) === item._id
                  );
                  return (
                    <div
                      key={item._id}
                      className="flex items-center justify-between py-2.5 px-3 hover:bg-gray-800/40 rounded-xl transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-10 h-10 object-cover rounded-lg bg-gray-800 border border-gray-700 flex-shrink-0"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' viewBox='0 0 24 24' fill='%23FF725E'><path d='M8 5v14l11-7z'/></svg>";
                          }}
                        />
                        <div className="min-w-0">
                          <h4 className="text-white text-xs sm:text-sm font-medium truncate">{item.title}</h4>
                          <p className="text-[11px] text-gray-400 capitalize">
                            {item.type} {item.duration ? `· ${formatWatchDuration(item.duration)}` : ""}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setPreviewMediaId(item._id)}
                          className="p-1.5 rounded-lg bg-gray-800 hover:bg-[#FF725E] text-gray-300 hover:text-white transition-colors"
                          title="Preview"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                        </button>
                        {alreadyAdded ? (
                          <span className="text-xs text-emerald-400 font-medium px-2 py-1 bg-emerald-900/30 border border-emerald-800 rounded-lg flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" /> Added
                          </span>
                        ) : (
                          <button
                            onClick={() => handleAddMedia(item._id, item.title)}
                            disabled={isAddingMedia}
                            className="bg-[#FF725E] hover:bg-[#ff5d46] text-white px-3 py-1 rounded-lg text-xs font-medium transition-colors"
                          >
                            + Add
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-gray-800 flex justify-end">
              <button
                onClick={() => setIsAddMediaModalOpen(false)}
                className="bg-gray-800 hover:bg-gray-700 text-white px-4 py-2 rounded-xl text-xs font-medium transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Playlist Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeleting && setDeleteTarget(null)}
        onConfirm={confirmDeletePlaylist}
        title="Delete Playlist"
        itemName={deleteTarget?.name}
        message="Are you sure you want to delete this editorial playlist? The tracks inside will remain in the catalog, but this curated collection will be removed from user view."
        confirmText="Yes, Delete Playlist"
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