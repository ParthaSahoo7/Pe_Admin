import React, { useState, useMemo, useRef } from "react";
import axios from "axios";
import {
  ChevronLeft,
  Edit,
  Plus,
  Trash2,
  Check,
  X,
  ExternalLink,
  AlertTriangle,
  Search,
  Users,
  Disc,
  CheckCircle2,
  Globe,
  Instagram,
  Twitter,
  Music,
  Share2,
  Sparkles,
  RefreshCw,
  Mail,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  UploadCloud,
  Camera,
  Image as ImageIcon,
} from "lucide-react";
import defaultArtistImg from "../assets/artist.jpg";
import Loader from "./Loader";
import ConfirmationModal from "./ConfirmationModal";
import ImageCropperModal from "./ImageCropperModal";
import { toast } from "react-toastify";
import {
  useGetAdminArtistsQuery,
  useCreateArtistMutation,
  useUpdateArtistMutation,
  useDeleteArtistMutation,
  useSuspendArtistMutation,
  useActivateArtistMutation,
  useLinkArtistOwnerMutation,
  useGetArtistAvatarPresignedUrlMutation,
  useGetArtistApplicationsQuery,
  useReviewArtistApplicationMutation,
} from "../store/features/adminApi";

const AVATAR_PRESETS = [
  "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=500&q=80",
  "https://images.unsplash.com/photo-1501196354995-cbb51c65aaea?auto=format&fit=crop&w=500&q=80",
];

const AVAILABLE_GENRES = [
  "pop",
  "hip-hop",
  "electronic",
  "rock",
  "r&b",
  "ambient",
  "indie",
  "jazz",
  "classical",
  "podcast",
];

export default function ArtistManagement() {
  const [activeTab, setActiveTab] = useState("artists");

  // Get applications count for badge
  const { data: pendingApps = [] } = useGetArtistApplicationsQuery("pending");

  return (
    <div className="min-h-screen bg-black text-white p-4 sm:p-6 lg:p-8 font-inter">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30 flex items-center justify-center shadow-lg shadow-[#FF725E]/20">
              <Users className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">
              Artist Management & Verification
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Manage creator profiles, review verification applications, link verified accounts, and monitor catalog releases.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-6 mb-8 border-b border-gray-800">
        <button
          onClick={() => setActiveTab("artists")}
          className={`pb-3.5 text-sm sm:text-base font-semibold border-b-2 transition-all font-lexend flex items-center gap-2 ${
            activeTab === "artists"
              ? "text-white border-[#FF725E]"
              : "text-gray-400 border-transparent hover:text-gray-300"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>Artists Directory</span>
        </button>

        <button
          onClick={() => setActiveTab("applications")}
          className={`pb-3.5 text-sm sm:text-base font-semibold border-b-2 transition-all font-lexend flex items-center gap-2 relative ${
            activeTab === "applications"
              ? "text-white border-[#FF725E]"
              : "text-gray-400 border-transparent hover:text-gray-300"
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Verification Applications</span>
          {pendingApps.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FF725E] text-white animate-pulse">
              {pendingApps.length}
            </span>
          )}
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "artists" ? <ArtistsList /> : <ArtistApplications />}
    </div>
  );
}

function ArtistsList() {
  const { data: artists = [], isLoading, error, refetch } = useGetAdminArtistsQuery();
  const [createArtist, { isLoading: isCreating }] = useCreateArtistMutation();
  const [updateArtist, { isLoading: isUpdating }] = useUpdateArtistMutation();
  const [deleteArtist, { isLoading: isDeleting }] = useDeleteArtistMutation();
  const [suspendArtist, { isLoading: isSuspending }] = useSuspendArtistMutation();
  const [activateArtist, { isLoading: isActivating }] = useActivateArtistMutation();
  const [linkArtistOwner, { isLoading: isLinking }] = useLinkArtistOwnerMutation();
  const [getAvatarPresignedUrl] = useGetArtistAvatarPresignedUrlMutation();

  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const [pendingAvatarCrop, setPendingAvatarCrop] = useState(null);
  const avatarFileInputRef = useRef(null);

  const handleAvatarFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowed.includes(file.type) && !/\.(jpg|jpeg|png|webp|gif)$/i.test(file.name)) {
      toast.error("Please select a valid image file (JPG, PNG, WebP).");
      if (avatarFileInputRef.current) avatarFileInputRef.current.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error("Image file size exceeds 10MB limit.");
      if (avatarFileInputRef.current) avatarFileInputRef.current.value = "";
      return;
    }

    setPendingAvatarCrop(file);
    if (avatarFileInputRef.current) avatarFileInputRef.current.value = "";
  };

  const uploadCroppedAvatarFile = async (file) => {
    if (!file) return;
    setIsUploadingAvatar(true);
    try {
      const presignedRes = await getAvatarPresignedUrl({
        filename: file.name,
        contentType: file.type || "image/jpeg",
      }).unwrap();

      const { presignedUrl, publicUrl } = presignedRes.data || {};

      if (presignedUrl) {
        await axios.put(presignedUrl, file, {
          headers: { "Content-Type": file.type || "image/jpeg" },
        });
        setFormData((prev) => ({ ...prev, profilePicture: publicUrl }));
        toast.success("Avatar photo uploaded successfully!");
      } else {
        throw new Error("No presigned URL returned");
      }
    } catch (err) {
      console.warn("S3 avatar upload failed, falling back to data URL:", err);
      const reader = new FileReader();
      reader.onload = () => {
        setFormData((prev) => ({ ...prev, profilePicture: reader.result }));
        toast.success("Avatar photo loaded!");
      };
      reader.readAsDataURL(file);
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // 'all' | 'active' | 'suspended' | 'unlinked'
  const [sortBy, setSortBy] = useState("recent"); // 'recent' | 'name' | 'followers'

  // Modals State
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);
  const [editingArtist, setEditingArtist] = useState(null);
  const [selectedArtistDetails, setSelectedArtistDetails] = useState(null);
  const [artistToSuspend, setArtistToSuspend] = useState(null);
  const [suspendReason, setSuspendReason] = useState("Administrative decision");
  const [artistToDelete, setArtistToDelete] = useState(null);

  // Link Owner Modal State
  const [linkOwnerArtist, setLinkOwnerArtist] = useState(null);
  const [linkEmail, setLinkEmail] = useState("");
  const [linkNote, setLinkNote] = useState("Verified owner assignment by administrator");

  // Form State (for both Create & Edit)
  const [formData, setFormData] = useState({
    name: "",
    bio: "",
    profilePicture: AVATAR_PRESETS[0],
    genres: ["pop"],
    socialLinks: {
      spotify: "",
      instagram: "",
      twitter: "",
      youtube: "",
      website: "",
    },
  });

  // Filter & Sort Logic
  const filteredArtists = useMemo(() => {
    let list = Array.isArray(artists) ? [...artists] : [];

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((a) => {
        const nameMatch = (a.name || "").toLowerCase().includes(q);
        const bioMatch = (a.bio || "").toLowerCase().includes(q);
        const genreMatch = Array.isArray(a.genres) && a.genres.some((g) => g.toLowerCase().includes(q));
        const emailMatch = a.ownerId?.email?.toLowerCase().includes(q);
        return nameMatch || bioMatch || genreMatch || emailMatch;
      });
    }

    // Status filter
    if (statusFilter === "active") {
      list = list.filter((a) => a.isActive);
    } else if (statusFilter === "suspended") {
      list = list.filter((a) => !a.isActive);
    } else if (statusFilter === "unlinked") {
      list = list.filter((a) => !a.ownerId);
    }

    // Sorting
    if (sortBy === "name") {
      list.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
    } else if (sortBy === "followers") {
      list.sort((a, b) => (b.followers || 0) - (a.followers || 0));
    } else {
      // Recent
      list.sort((a, b) => new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0));
    }

    return list;
  }, [artists, searchQuery, statusFilter, sortBy]);

  // Open Create Modal
  const handleOpenCreateModal = () => {
    setEditingArtist(null);
    setFormData({
      name: "",
      bio: "",
      profilePicture: AVATAR_PRESETS[Math.floor(Math.random() * AVATAR_PRESETS.length)],
      genres: ["pop"],
      socialLinks: {
        spotify: "",
        instagram: "",
        twitter: "",
        youtube: "",
        website: "",
      },
    });
    setIsFormModalOpen(true);
  };

  // Open Edit Modal
  const handleOpenEditModal = (artist) => {
    setEditingArtist(artist);
    setFormData({
      name: artist.name || "",
      bio: artist.bio || "",
      profilePicture: artist.profilePicture || AVATAR_PRESETS[0],
      genres: Array.isArray(artist.genres) ? artist.genres : [],
      socialLinks: {
        spotify: artist.socialLinks?.spotify || (artist.socialLinks instanceof Map ? artist.socialLinks.get("spotify") : "") || "",
        instagram: artist.socialLinks?.instagram || (artist.socialLinks instanceof Map ? artist.socialLinks.get("instagram") : "") || "",
        twitter: artist.socialLinks?.twitter || (artist.socialLinks instanceof Map ? artist.socialLinks.get("twitter") : "") || "",
        youtube: artist.socialLinks?.youtube || (artist.socialLinks instanceof Map ? artist.socialLinks.get("youtube") : "") || "",
        website: artist.socialLinks?.website || (artist.socialLinks instanceof Map ? artist.socialLinks.get("website") : "") || "",
      },
    });
    setIsFormModalOpen(true);
  };

  // Form Submit (Create or Update)
  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      toast.error("Artist stage name is required.");
      return;
    }

    try {
      if (editingArtist) {
        await updateArtist({
          id: editingArtist._id,
          name: formData.name.trim(),
          bio: formData.bio.trim(),
          profilePicture: formData.profilePicture?.trim() || undefined,
          genres: formData.genres,
          socialLinks: formData.socialLinks,
        }).unwrap();
        toast.success(`Artist "${formData.name}" updated successfully!`);
      } else {
        await createArtist({
          name: formData.name.trim(),
          bio: formData.bio.trim(),
          profilePicture: formData.profilePicture?.trim() || undefined,
          genres: formData.genres,
          socialLinks: formData.socialLinks,
        }).unwrap();
        toast.success(`Artist "${formData.name}" created successfully!`);
      }
      setIsFormModalOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || err?.message || "Operation failed.");
    }
  };

  // Toggle Genre in Form
  const handleToggleGenre = (g) => {
    setFormData((prev) => {
      const exists = prev.genres.includes(g);
      return {
        ...prev,
        genres: exists ? prev.genres.filter((item) => item !== g) : [...prev.genres, g],
      };
    });
  };

  // Suspend
  const confirmSuspend = async () => {
    if (!artistToSuspend) return;
    try {
      await suspendArtist({
        id: artistToSuspend._id,
        note: suspendReason.trim() || "Suspended by admin",
      }).unwrap();
      toast.success(`${artistToSuspend.name} has been suspended.`);
      setArtistToSuspend(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to suspend artist");
    }
  };

  // Activate
  const handleActivate = async (artist) => {
    try {
      await activateArtist(artist._id).unwrap();
      toast.success(`${artist.name} reactivated successfully!`);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to reactivate artist");
    }
  };

  // Delete
  const confirmDelete = async () => {
    if (!artistToDelete) return;
    try {
      await deleteArtist(artistToDelete._id).unwrap();
      toast.success(`Artist "${artistToDelete.name}" deleted successfully.`);
      setArtistToDelete(null);
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete artist");
    }
  };

  // Link Owner
  const handleLinkOwnerSubmit = async (e) => {
    e.preventDefault();
    if (!linkOwnerArtist || !linkEmail.trim()) return;

    try {
      await linkArtistOwner({
        id: linkOwnerArtist._id,
        email: linkEmail.trim(),
        note: linkNote.trim() || "Owner linked by administrator",
      }).unwrap();
      toast.success(`Successfully linked ${linkEmail} to ${linkOwnerArtist.name}!`);
      setLinkOwnerArtist(null);
      setLinkEmail("");
    } catch (err) {
      toast.error(err?.data?.message || "Failed to link owner account");
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Bar with Search, Filters, and Add Button */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gray-950 p-4 rounded-2xl border border-gray-800 shadow-xl">
        {/* Search Input */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search artists by name, genre, email..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-900 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
          />
        </div>

        {/* Filters & Sorting */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Status Filters */}
          <div className="flex items-center gap-1 bg-gray-900 p-1 rounded-xl border border-gray-800 text-xs">
            {[
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "suspended", label: "Suspended" },
              { id: "unlinked", label: "Unlinked" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setStatusFilter(f.id)}
                className={`px-2.5 py-1 rounded-lg transition-colors font-medium ${
                  statusFilter === f.id
                    ? "bg-[#FF725E] text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="bg-gray-900 border border-gray-800 rounded-xl px-3 py-1.5 text-xs text-gray-300 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="recent">Recently Updated</option>
            <option value="name">Name (A-Z)</option>
            <option value="followers">Most Followed</option>
          </select>

          {/* Refresh & Add Artist Button */}
          <button
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-400 hover:text-white"
            title="Refresh Artists"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            onClick={handleOpenCreateModal}
            className="flex items-center gap-2 px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs sm:text-sm font-semibold rounded-xl transition-all shadow-lg shadow-[#FF725E]/20 hover:scale-[1.02] active:scale-[0.98]"
          >
            <Plus className="w-4 h-4" />
            <span>Add Artist</span>
          </button>
        </div>
      </div>

      {/* Loading & Error States */}
      {isLoading ? (
        <div className="p-16 text-center">
          <Loader />
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-gray-950 border border-rose-900/50 rounded-2xl text-rose-400 text-sm">
          Error loading artists: {error?.data?.message || error?.message || "Failed"}
        </div>
      ) : filteredArtists.length === 0 ? (
        <div className="p-16 text-center bg-gray-950 border border-gray-800 rounded-2xl">
          <Users className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white font-lexend">No Artists Found</h3>
          <p className="text-xs text-gray-400 mt-1 mb-4">
            {searchQuery
              ? `No artists match "${searchQuery}". Try clearing search filters.`
              : "No artists exist in catalog. Click 'Add Artist' to register one."}
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="px-3.5 py-1.5 bg-gray-800 text-xs text-white rounded-xl"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        /* Rich Enterprise Dark Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredArtists.map((artist) => {
            const hasOwner = Boolean(artist.ownerId);
            return (
              <div
                key={artist._id}
                className="bg-gray-950/80 border border-gray-800/90 hover:border-gray-700 rounded-2xl p-5 flex flex-col justify-between shadow-xl transition-all duration-300 hover:scale-[1.01] hover:shadow-2xl relative group"
              >
                {/* Top Badge: Status & Verification */}
                <div className="flex items-center justify-between mb-4">
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider flex items-center gap-1 ${
                      artist.isActive
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        artist.isActive ? "bg-emerald-400" : "bg-rose-400"
                      }`}
                    />
                    <span>{artist.isActive ? "Active Verified" : "Suspended"}</span>
                  </span>

                  {hasOwner ? (
                    <span
                      title={`Linked to: ${artist.ownerId?.email || artist.ownerId?.username || "Verified Account"}`}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 font-medium"
                    >
                      Managed
                    </span>
                  ) : (
                    <button
                      onClick={() => setLinkOwnerArtist(artist)}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30 hover:bg-amber-500/25 transition-colors font-medium flex items-center gap-1"
                      title="Link owner account"
                    >
                      <span>Link Owner</span>
                    </button>
                  )}
                </div>

                {/* Profile Avatar & Info */}
                <div className="flex flex-col items-center text-center mb-4">
                  <div className="relative w-20 h-20 rounded-full overflow-hidden mb-3 border-2 border-gray-800 group-hover:border-[#FF725E] transition-colors shadow-lg shadow-black/80">
                    <img
                      src={artist.profilePicture || defaultArtistImg}
                      alt={artist.name}
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex items-center gap-1.5 justify-center mb-1 w-full px-2">
                    <h3 className="text-base sm:text-lg font-bold font-lexend text-white truncate">
                      {artist.name}
                    </h3>
                    <CheckCircle2 className="w-4 h-4 text-[#FF725E] flex-shrink-0" />
                  </div>

                  {/* Genre Badges */}
                  <div className="flex flex-wrap items-center justify-center gap-1 my-1.5 max-w-full">
                    {Array.isArray(artist.genres) && artist.genres.length > 0 ? (
                      artist.genres.slice(0, 3).map((g) => (
                        <span
                          key={g}
                          className="text-[9px] px-1.5 py-0.5 rounded bg-gray-900 text-gray-300 border border-gray-800 capitalize font-medium"
                        >
                          {g}
                        </span>
                      ))
                    ) : (
                      <span className="text-[10px] text-gray-500">General Artist</span>
                    )}
                  </div>

                  {/* Bio Excerpt */}
                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed px-1 my-2">
                    {artist.bio || "No biography provided."}
                  </p>

                  {/* Stats Row */}
                  <div className="flex items-center justify-center gap-4 text-xs text-gray-400 w-full pt-2 border-t border-gray-800/80 mt-1">
                    <div className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#FF725E]" />
                      <span className="font-semibold text-white">
                        {artist.followers ?? 0}
                      </span>
                      <span className="text-[10px] text-gray-500">followers</span>
                    </div>

                    <div className="flex items-center gap-1">
                      <Disc className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="font-semibold text-white">
                        {artist.mediaCount ?? (artist.media?.length || 0)}
                      </span>
                      <span className="text-[10px] text-gray-500">releases</span>
                    </div>
                  </div>
                </div>

                {/* Bottom Action Buttons */}
                <div className="pt-3 border-t border-gray-800 flex items-center justify-between gap-1.5">
                  {/* Details Button */}
                  <button
                    onClick={() => setSelectedArtistDetails(artist)}
                    className="flex-1 py-1.5 px-2 bg-gray-900 hover:bg-gray-850 text-gray-200 hover:text-white rounded-xl text-xs font-medium border border-gray-800 transition-colors text-center"
                  >
                    Details
                  </button>

                  {/* Edit Button */}
                  <button
                    onClick={() => handleOpenEditModal(artist)}
                    className="p-1.5 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-xl border border-gray-800 transition-colors"
                    title="Edit Profile"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>

                  {/* Suspend / Activate Toggle */}
                  {artist.isActive ? (
                    <button
                      onClick={() => {
                        setArtistToSuspend(artist);
                        setSuspendReason("Administrative decision");
                      }}
                      className="p-1.5 bg-gray-900 hover:bg-amber-500/15 text-gray-400 hover:text-amber-400 rounded-xl border border-gray-800 transition-colors"
                      title="Suspend Artist"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => handleActivate(artist)}
                      disabled={isActivating}
                      className="p-1.5 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 rounded-xl border border-emerald-500/30 transition-colors"
                      title="Reactivate Artist"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Delete Button */}
                  <button
                    onClick={() => setArtistToDelete(artist)}
                    className="p-1.5 bg-gray-900 hover:bg-rose-500/15 text-gray-400 hover:text-rose-400 rounded-xl border border-gray-800 transition-colors"
                    title="Delete Artist"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Artist Modal */}
      {isFormModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-xl bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6 overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-gray-800 mb-4">
              <h3 className="text-lg font-bold font-lexend text-white">
                {editingArtist ? `Edit Artist: ${editingArtist.name}` : "Add New Creator / Artist"}
              </h3>
              <button
                onClick={() => setIsFormModalOpen(false)}
                className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4 text-xs sm:text-sm">
              {/* Stage Name */}
              <div>
                <label className="block text-gray-300 font-medium mb-1">Stage / Artist Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Luna Vega"
                  value={formData.name}
                  onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              {/* Bio */}
              <div>
                <label className="block text-gray-300 font-medium mb-1">Biography / About</label>
                <textarea
                  rows={3}
                  placeholder="Artist origins, musical style, performance highlights..."
                  value={formData.bio}
                  onChange={(e) => setFormData((prev) => ({ ...prev, bio: e.target.value }))}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              {/* Profile Avatar Upload Station */}
              <div className="space-y-3 p-3.5 bg-gray-950/70 border border-gray-800 rounded-2xl">
                <div className="flex items-center justify-between">
                  <label className="block text-gray-200 font-semibold text-xs sm:text-sm">
                    Artist Avatar Photo / Picture
                  </label>
                  <span className="text-[11px] text-gray-400">JPG, PNG, WebP (Max 10MB)</span>
                </div>

                {/* Upload Trigger & Live Preview */}
                <div className="flex items-center gap-4">
                  <div className="relative group w-16 h-16 sm:w-20 sm:h-20 rounded-full overflow-hidden border-2 border-[#FF725E]/60 flex-shrink-0 shadow-lg shadow-black/80">
                    <img
                      src={formData.profilePicture || defaultArtistImg}
                      alt="Avatar Preview"
                      className="w-full h-full object-cover"
                    />
                    {isUploadingAvatar && (
                      <div className="absolute inset-0 bg-black/75 flex items-center justify-center">
                        <RefreshCw className="w-5 h-5 text-[#FF725E] animate-spin" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      ref={avatarFileInputRef}
                      onChange={handleAvatarFileUpload}
                      accept="image/jpeg,image/png,image/webp,image/gif"
                      className="hidden"
                    />

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => avatarFileInputRef.current?.click()}
                        disabled={isUploadingAvatar}
                        className="px-3.5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-semibold flex items-center gap-1.5 shadow-md shadow-[#FF725E]/20 transition-all hover:scale-105 active:scale-95 disabled:opacity-60 cursor-pointer"
                      >
                        {isUploadingAvatar ? (
                          <>
                            <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                            <span>Uploading to S3...</span>
                          </>
                        ) : (
                          <>
                            <UploadCloud className="w-4 h-4" />
                            <span>Upload Avatar Photo</span>
                          </>
                        )}
                      </button>

                      {formData.profilePicture && (
                        <button
                          type="button"
                          onClick={() => setFormData((prev) => ({ ...prev, profilePicture: AVATAR_PRESETS[0] }))}
                          className="px-2.5 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs font-medium transition-colors"
                        >
                          Reset
                        </button>
                      )}
                    </div>

                    <p className="text-[11px] text-gray-400">
                      Upload high-res profile artwork directly from your device or pick a preset below.
                    </p>
                  </div>
                </div>

                {/* Avatar Presets Selection */}
                <div className="pt-2 border-t border-gray-800/80">
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[11px] text-gray-400 font-medium flex-shrink-0">
                      Or pick preset:
                    </span>
                    {AVATAR_PRESETS.map((url, i) => (
                      <button
                        type="button"
                        key={i}
                        onClick={() => setFormData((prev) => ({ ...prev, profilePicture: url }))}
                        className={`w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border-2 transition-all hover:scale-110 cursor-pointer ${
                          formData.profilePicture === url
                            ? "border-[#FF725E] ring-2 ring-[#FF725E]/40"
                            : "border-gray-800 hover:border-gray-600"
                        }`}
                        title={`Select Preset ${i + 1}`}
                      >
                        <img src={url} alt="Preset" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Direct Image URL input */}
                <div className="pt-1">
                  <input
                    type="url"
                    placeholder="Or paste external image URL: https://..."
                    value={formData.profilePicture?.startsWith("data:") ? "" : formData.profilePicture}
                    onChange={(e) => setFormData((prev) => ({ ...prev, profilePicture: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              {/* Genres Tag Selector */}
              <div>
                <label className="block text-gray-300 font-medium mb-1.5">Primary Genres</label>
                <div className="flex flex-wrap gap-1.5">
                  {AVAILABLE_GENRES.map((g) => {
                    const selected = formData.genres.includes(g);
                    return (
                      <button
                        type="button"
                        key={g}
                        onClick={() => handleToggleGenre(g)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize transition-colors border ${
                          selected
                            ? "bg-[#FF725E] text-white border-[#FF725E]"
                            : "bg-gray-950 text-gray-400 border-gray-800 hover:text-white"
                        }`}
                      >
                        {g}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Social Links */}
              <div className="bg-gray-950/70 border border-gray-800/80 rounded-xl p-3.5 space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-gray-400 block mb-1">
                  Social Links & Platforms (Optional)
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <span className="text-[10px] text-gray-500 mb-0.5 block">Spotify URL</span>
                    <input
                      type="url"
                      placeholder="https://open.spotify.com/artist/..."
                      value={formData.socialLinks.spotify}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, spotify: e.target.value },
                        }))
                      }
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 mb-0.5 block">Instagram Handle/URL</span>
                    <input
                      type="text"
                      placeholder="https://instagram.com/..."
                      value={formData.socialLinks.instagram}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, instagram: e.target.value },
                        }))
                      }
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 mb-0.5 block">Twitter / X</span>
                    <input
                      type="text"
                      placeholder="https://x.com/..."
                      value={formData.socialLinks.twitter}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, twitter: e.target.value },
                        }))
                      }
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 mb-0.5 block">Website / Portfolio</span>
                    <input
                      type="url"
                      placeholder="https://artistwebsite.com"
                      value={formData.socialLinks.website}
                      onChange={(e) =>
                        setFormData((prev) => ({
                          ...prev,
                          socialLinks: { ...prev.socialLinks, website: e.target.value },
                        }))
                      }
                      className="w-full bg-gray-900 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setIsFormModalOpen(false)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-750 text-gray-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold rounded-xl text-xs transition-colors shadow-lg shadow-[#FF725E]/20"
                >
                  {isCreating || isUpdating ? "Saving..." : editingArtist ? "Save Changes" : "Create Artist"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Artist Details Modal */}
      {selectedArtistDetails && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="relative w-full max-w-md bg-gradient-to-b from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-6 shadow-2xl animate-scaleUp">
            <button
              onClick={() => setSelectedArtistDetails(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center text-center">
              <img
                src={selectedArtistDetails.profilePicture || defaultArtistImg}
                alt={selectedArtistDetails.name}
                className="w-24 h-24 rounded-full object-cover border-2 border-[#FF725E] mb-3 shadow-xl shadow-black/80"
              />
              <div className="flex items-center gap-1.5 justify-center">
                <h3 className="text-xl font-bold font-lexend text-white">
                  {selectedArtistDetails.name}
                </h3>
                <CheckCircle2 className="w-5 h-5 text-[#FF725E]" />
              </div>

              <span
                className={`text-xs px-2.5 py-0.5 rounded-full font-medium my-2 ${
                  selectedArtistDetails.isActive
                    ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                    : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                }`}
              >
                {selectedArtistDetails.isActive ? "Active Verified Artist" : "Suspended"}
              </span>

              {/* Genres */}
              <div className="flex flex-wrap items-center justify-center gap-1 mb-4">
                {Array.isArray(selectedArtistDetails.genres) &&
                  selectedArtistDetails.genres.map((g) => (
                    <span
                      key={g}
                      className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 border border-gray-700 capitalize"
                    >
                      {g}
                    </span>
                  ))}
              </div>

              {/* Bio & Details Box */}
              <div className="w-full text-left space-y-3 bg-gray-950/70 p-4 rounded-xl border border-gray-800/80 mb-5 text-xs">
                <div>
                  <span className="text-gray-400 block text-[11px] uppercase tracking-wider font-semibold font-lexend">
                    Biography
                  </span>
                  <p className="text-gray-200 mt-1 leading-relaxed">
                    {selectedArtistDetails.bio || "No biography provided."}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-gray-800/80 flex justify-between items-center">
                  <span className="text-gray-400 text-[11px] uppercase tracking-wider font-semibold font-lexend">
                    Followers
                  </span>
                  <span className="font-bold text-white font-mono">
                    {selectedArtistDetails.followers ?? 0}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-gray-800/80 flex justify-between items-center">
                  <span className="text-gray-400 text-[11px] uppercase tracking-wider font-semibold font-lexend">
                    Catalog Releases
                  </span>
                  <span className="font-bold text-white font-mono">
                    {selectedArtistDetails.mediaCount ?? (selectedArtistDetails.media?.length || 0)}
                  </span>
                </div>

                <div className="pt-2.5 border-t border-gray-800/80 flex justify-between items-center">
                  <span className="text-gray-400 text-[11px] uppercase tracking-wider font-semibold font-lexend">
                    Owner Account
                  </span>
                  <span className="font-mono text-gray-300 truncate max-w-[200px]">
                    {selectedArtistDetails.ownerId?.email ||
                      (typeof selectedArtistDetails.ownerId === "string"
                        ? selectedArtistDetails.ownerId
                        : "Platform Managed / Unlinked")}
                  </span>
                </div>
              </div>

              {/* Modal Actions */}
              <div className="w-full flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const a = selectedArtistDetails;
                    setSelectedArtistDetails(null);
                    handleOpenEditModal(a);
                  }}
                  className="flex-1 py-2 rounded-xl text-xs font-semibold text-white bg-[#FF725E] hover:bg-[#ff5d46] transition-colors shadow-md shadow-[#FF725E]/20"
                >
                  Edit Profile
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedArtistDetails(null)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-gray-300 bg-gray-800 hover:bg-gray-700 transition-colors border border-gray-700"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Link Owner Modal */}
      {linkOwnerArtist && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn">
          <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold font-lexend text-white mb-2">
              Link Account to {linkOwnerArtist.name}
            </h3>
            <p className="text-xs text-gray-400 mb-4 leading-relaxed">
              Assign an existing verified user account as the owner of this artist profile. The user role will be updated to "artist" with studio privileges.
            </p>

            <form onSubmit={handleLinkOwnerSubmit} className="space-y-4 text-xs sm:text-sm">
              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">User Account Email *</label>
                <input
                  type="email"
                  required
                  placeholder="artist@example.com"
                  value={linkEmail}
                  onChange={(e) => setLinkEmail(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">Verification Note</label>
                <input
                  type="text"
                  value={linkNote}
                  onChange={(e) => setLinkNote(e.target.value)}
                  placeholder="Explain the ownership decision..."
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3.5 py-2 text-white placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setLinkOwnerArtist(null)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-750 text-gray-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isLinking}
                  className="px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold transition-colors shadow-lg shadow-[#FF725E]/20"
                >
                  {isLinking ? "Linking..." : "Approve & Link"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Suspend Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(artistToSuspend)}
        onClose={() => !isSuspending && setArtistToSuspend(null)}
        onConfirm={confirmSuspend}
        title="Suspend Artist"
        itemName={artistToSuspend?.name}
        message="Are you sure you want to suspend this artist? Their profile and published tracks will be hidden from consumer apps and discovery."
        confirmText="Suspend Artist"
        cancelText="Cancel"
        variant="warning"
        isLoading={isSuspending}
        showInput={true}
        inputLabel="Reason for Suspension"
        inputPlaceholder="e.g. Administrative decision, policy violation..."
        inputValue={suspendReason}
        onInputChange={setSuspendReason}
      />

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(artistToDelete)}
        onClose={() => !isDeleting && setArtistToDelete(null)}
        onConfirm={confirmDelete}
        title="Delete Artist Profile"
        itemName={artistToDelete?.name}
        message="Are you sure you want to permanently delete this artist profile? This action will remove the artist and clean up follow relationships."
        confirmText="Delete Artist"
        cancelText="Cancel"
        variant="danger"
        isLoading={isDeleting}
      />

      <ImageCropperModal
        isOpen={Boolean(pendingAvatarCrop)}
        file={pendingAvatarCrop}
        profileKey="artist"
        sampleTitle={formData.name || "Artist Name"}
        sampleSubtitle={formData.genres?.join(", ") || "Independent Artist"}
        onClose={() => setPendingAvatarCrop(null)}
        onConfirm={uploadCroppedAvatarFile}
      />
    </div>
  );
}

function ArtistApplications() {
  const [statusFilter, setStatusFilter] = useState("pending");
  const { data: applications, isLoading, error } = useGetArtistApplicationsQuery(statusFilter);
  const [reviewApplication, { isLoading: isReviewing }] = useReviewArtistApplicationMutation();

  const [decisionModal, setDecisionModal] = useState(null); // { app, decision } | null
  const [decisionReason, setDecisionReason] = useState("");

  const openDecisionModal = (app, decision) => {
    setDecisionModal({ app, decision });
    setDecisionReason(
      decision === "approved"
        ? ""
        : decision === "changes_requested"
        ? "Please provide higher resolution artwork and active portfolio links."
        : "Application does not meet our minimum artist guidelines."
    );
  };

  const confirmDecision = async () => {
    if (!decisionModal) return;
    const { app, decision } = decisionModal;

    if (decision !== "approved" && !decisionReason.trim()) {
      toast.error("Explanation note is required.");
      return;
    }

    try {
      await reviewApplication({
        id: app._id,
        decision,
        revision: app.revision || 1,
        note: decisionReason.trim() || "Approved by administrator",
      }).unwrap();
      toast.success(`Application marked as ${decision.replace("_", " ")}!`);
      setDecisionModal(null);
    } catch (err) {
      toast.error(err?.data?.message || `Failed to ${decision} application`);
    }
  };

  const appList = Array.isArray(applications) ? applications : [];

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-gray-950 p-4 rounded-2xl border border-gray-800 shadow-xl">
        <div className="flex items-center gap-1.5">
          {["pending", "approved", "changes_requested", "rejected"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold capitalize transition-colors ${
                statusFilter === st
                  ? "bg-[#FF725E] text-white shadow-md shadow-[#FF725E]/20"
                  : "bg-gray-900 text-gray-400 hover:text-white border border-gray-800"
              }`}
            >
              {st.replace("_", " ")}
            </button>
          ))}
        </div>

        <span className="text-xs text-gray-400">
          Showing: <span className="font-bold text-white capitalize">{statusFilter.replace("_", " ")}</span> ({appList.length})
        </span>
      </div>

      {isLoading ? (
        <div className="p-16 text-center">
          <Loader />
        </div>
      ) : error ? (
        <div className="p-8 text-center bg-gray-950 border border-rose-900/50 rounded-2xl text-rose-400 text-sm">
          Failed to load applications: {error?.data?.message || error?.message || "Error"}
        </div>
      ) : appList.length === 0 ? (
        <div className="p-16 text-center bg-gray-950 border border-gray-800 rounded-2xl">
          <Sparkles className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <h3 className="text-base font-bold text-white font-lexend">No Applications in Queue</h3>
          <p className="text-xs text-gray-400 mt-1">
            No artist applications found with status: <span className="text-white capitalize">{statusFilter.replace("_", " ")}</span>.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {appList.map((app) => (
            <div
              key={app._id}
              className="bg-gray-950/90 border border-gray-800 rounded-2xl p-5 flex flex-col justify-between shadow-xl hover:border-gray-700 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    {app.profilePicture ? (
                      <img
                        src={app.profilePicture}
                        alt={app.stageName}
                        className="w-12 h-12 rounded-xl object-cover border border-gray-800 shadow-md"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-center text-[#FF725E] font-bold text-lg font-lexend">
                        {(app.stageName || "A").slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <h3 className="text-white font-bold text-base font-lexend leading-tight">
                        {app.stageName}
                      </h3>
                      <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                        <Mail className="w-3 h-3 text-gray-500" />
                        <span className="text-gray-300 truncate max-w-[160px]">
                          {app.userId?.email || app.userId?.username || "Verified Applicant"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1">
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                        app.status === "approved"
                          ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                          : app.status === "pending"
                          ? "bg-amber-500/15 text-amber-400 border border-amber-500/30 animate-pulse"
                          : app.status === "changes_requested"
                          ? "bg-orange-500/15 text-orange-400 border border-orange-500/30"
                          : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                      }`}
                    >
                      {app.status.replace("_", " ")}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      Rev {app.revision || 1}
                    </span>
                  </div>
                </div>

                <p className="text-gray-300 text-xs sm:text-sm line-clamp-3 mb-3 leading-relaxed">
                  {app.bio}
                </p>

                {Array.isArray(app.genres) && app.genres.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {app.genres.map((genre) => (
                      <span
                        key={genre}
                        className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-gray-900 border border-gray-800 text-gray-300 capitalize"
                      >
                        {genre}
                      </span>
                    ))}
                  </div>
                )}

                {app.socialLinks && Object.values(app.socialLinks).some(Boolean) && (
                  <div className="flex items-center gap-2 mb-3">
                    {app.socialLinks.spotify && (
                      <a
                        href={app.socialLinks.spotify.startsWith("http") ? app.socialLinks.spotify : `https://${app.socialLinks.spotify}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Spotify"
                        className="w-6 h-6 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-400 hover:text-emerald-400 hover:border-emerald-500/50 transition-colors"
                      >
                        <Music className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {app.socialLinks.instagram && (
                      <a
                        href={app.socialLinks.instagram.startsWith("http") ? app.socialLinks.instagram : `https://instagram.com/${app.socialLinks.instagram.replace(/^@/, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Instagram"
                        className="w-6 h-6 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-400 hover:text-pink-400 hover:border-pink-500/50 transition-colors"
                      >
                        <Instagram className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {app.socialLinks.twitter && (
                      <a
                        href={app.socialLinks.twitter.startsWith("http") ? app.socialLinks.twitter : `https://twitter.com/${app.socialLinks.twitter.replace(/^@/, "")}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Twitter / X"
                        className="w-6 h-6 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-400 hover:text-sky-400 hover:border-sky-500/50 transition-colors"
                      >
                        <Twitter className="w-3.5 h-3.5" />
                      </a>
                    )}
                    {app.socialLinks.website && (
                      <a
                        href={app.socialLinks.website.startsWith("http") ? app.socialLinks.website : `https://${app.socialLinks.website}`}
                        target="_blank"
                        rel="noreferrer"
                        title="Website"
                        className="w-6 h-6 rounded-lg bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-400 hover:text-white hover:border-gray-700 transition-colors"
                      >
                        <Globe className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                {app.portfolioUrl && (
                  <a
                    href={app.portfolioUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[#FF725E] hover:underline mb-3 font-medium"
                  >
                    <span>View Submitted Portfolio</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}

                {app.reviewNote && (
                  <div className="mt-2 mb-3 p-2.5 rounded-xl bg-gray-900/80 border border-gray-800/80 text-[11px] text-gray-400">
                    <span className="font-bold text-gray-300">Reviewer Note: </span>
                    {app.reviewNote}
                  </div>
                )}
              </div>

              {app.status === "pending" && (
                <div className="flex gap-2 pt-3 border-t border-gray-800/80">
                  <button
                    onClick={() => openDecisionModal(app, "approved")}
                    disabled={isReviewing}
                    className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white text-xs py-2 rounded-xl font-bold flex items-center justify-center gap-1 transition-colors shadow-md shadow-emerald-950/40"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                  <button
                    onClick={() => openDecisionModal(app, "changes_requested")}
                    disabled={isReviewing}
                    className="flex-1 bg-amber-600 hover:bg-amber-700 text-white text-xs py-2 rounded-xl font-bold transition-colors"
                  >
                    Changes
                  </button>
                  <button
                    onClick={() => openDecisionModal(app, "rejected")}
                    disabled={isReviewing}
                    className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs py-2 rounded-xl font-bold flex items-center justify-center gap-1 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Decision Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(decisionModal)}
        onClose={() => !isReviewing && setDecisionModal(null)}
        onConfirm={confirmDecision}
        title={
          decisionModal?.decision === "approved"
            ? "Approve Artist Application"
            : decisionModal?.decision === "changes_requested"
            ? "Request Application Changes"
            : "Reject Artist Application"
        }
        itemName={decisionModal?.app?.stageName}
        message={
          decisionModal?.decision === "approved"
            ? "Are you sure you want to approve this application? The applicant will be upgraded to verified artist status with catalog publishing rights."
            : decisionModal?.decision === "changes_requested"
            ? "Provide clear feedback on what the applicant needs to modify or upload before they can be approved."
            : "Are you sure you want to decline this artist application? Please specify the reason below."
        }
        confirmText={
          decisionModal?.decision === "approved"
            ? "Approve Application"
            : decisionModal?.decision === "changes_requested"
            ? "Send Feedback"
            : "Reject Application"
        }
        cancelText="Cancel"
        variant={
          decisionModal?.decision === "approved"
            ? "info"
            : decisionModal?.decision === "changes_requested"
            ? "warning"
            : "danger"
        }
        isLoading={isReviewing}
        showInput={decisionModal?.decision !== "approved"}
        inputLabel={
          decisionModal?.decision === "changes_requested"
            ? "Required Changes & Notes"
            : "Rejection Reason"
        }
        inputPlaceholder={
          decisionModal?.decision === "changes_requested"
            ? "e.g. Please provide high-resolution artwork and active social media links..."
            : "e.g. Ineligible or incomplete submission..."
        }
        inputValue={decisionReason}
        onInputChange={setDecisionReason}
        inputRequired={decisionModal?.decision !== "approved"}
      />
    </div>
  );
}