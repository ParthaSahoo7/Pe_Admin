"use client"

import { useState } from "react"
import { ChevronLeft, Search, ChevronDown, Check, X, Shield, Ban, UserCheck, Play } from "lucide-react"
import { toast } from "react-toastify"
import Loader from "./Loader"
import ConfirmationModal from "./ConfirmationModal"
import MediaPreviewModal from "./MediaPreviewModal"
import { formatWatchDuration } from "../utils/formatDuration"
import {
  useGetAdminMediaQuery,
  useReviewMediaMutation,
  useGetUsersQuery,
  useUpdateUserMutation,
} from "../store/features/adminApi"

export default function UserManagementTable() {
  const [activeTab, setActiveTab] = useState("reviews") // 'reviews' or 'users'
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState("Newest")
  const [statusFilter, setStatusFilter] = useState("all")
  const [previewMediaId, setPreviewMediaId] = useState(null)

  // API Hooks
  const {
    data: mediaData,
    isLoading: isMediaLoading,
    error: mediaError,
  } = useGetAdminMediaQuery(
    statusFilter === "all" ? {} : { status: statusFilter }
  )

  const {
    data: usersData,
    isLoading: isUsersLoading,
    error: usersError,
  } = useGetUsersQuery()

  const [reviewMedia, { isLoading: isReviewing }] = useReviewMediaMutation()
  const [updateUser, { isLoading: isUpdatingUser }] = useUpdateUserMutation()

  // Actions for Content Review
  const [rejectModalItem, setRejectModalItem] = useState(null)
  const [rejectReason, setRejectReason] = useState("")

  const handleApprove = async (mediaItem) => {
    try {
      await reviewMedia({
        id: mediaItem._id,
        decision: "approved",
        revision: mediaItem.reviewRevision || 1,
        note: "Approved by administrator",
      }).unwrap()
      toast.success(`"${mediaItem.title}" approved successfully!`)
    } catch (err) {
      toast.error(err?.data?.message || "Failed to approve content")
    }
  }

  const handleReject = (mediaItem) => {
    setRejectModalItem(mediaItem)
    setRejectReason("Content does not meet guidelines")
  }

  const confirmReject = async () => {
    if (!rejectModalItem) return
    try {
      await reviewMedia({
        id: rejectModalItem._id,
        decision: "rejected",
        revision: rejectModalItem.reviewRevision || 1,
        note: rejectReason.trim() || "Content does not meet guidelines",
      }).unwrap()
      toast.info(`"${rejectModalItem.title}" review updated to rejected.`)
      setRejectModalItem(null)
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update review status")
    }
  }

  // Actions for User Management
  const [banModalUser, setBanModalUser] = useState(null)
  const [isBanning, setIsBanning] = useState(false)

  const handleToggleBan = (user) => {
    setBanModalUser(user)
  }

  const confirmToggleBan = async () => {
    if (!banModalUser) return
    const willBan = !banModalUser.isBan
    setIsBanning(true)
    try {
      await updateUser({
        id: banModalUser._id,
        isBan: willBan,
      }).unwrap()
      toast.success(`User "${banModalUser.username || banModalUser.email}" ${willBan ? "banned" : "unbanned"} successfully`)
      setBanModalUser(null)
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update user status")
    } finally {
      setIsBanning(false)
    }
  }

  const handleChangeRole = async (user, newRole) => {
    try {
      await updateUser({
        id: user._id,
        role: newRole,
      }).unwrap()
      toast.success(`User role changed to ${newRole}`)
    } catch (err) {
      toast.error(err?.data?.message || "Failed to update role")
    }
  }

  // Filtered & Sorted Media items
  const mediaList = Array.isArray(mediaData) ? mediaData : []
  const filteredMedia = mediaList
    .filter((item) => {
      const matchSearch = searchTerm
        ? item.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          item.uploadedBy?.toLowerCase?.().includes(searchTerm.toLowerCase())
        : true
      return matchSearch
    })
    .sort((a, b) => {
      if (sortBy === "Newest") return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      if (sortBy === "Oldest") return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      if (sortBy === "Name") return (a.title || "").localeCompare(b.title || "")
      return 0
    })

  // Filtered & Sorted Users
  const userList = Array.isArray(usersData) ? usersData : []
  const filteredUsers = userList
    .filter((u) => {
      if (!searchTerm) return true
      const term = searchTerm.toLowerCase()
      return (
        u.username?.toLowerCase().includes(term) ||
        u.email?.toLowerCase().includes(term) ||
        u.role?.toLowerCase().includes(term)
      )
    })
    .sort((a, b) => {
      if (sortBy === "Newest") return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      if (sortBy === "Oldest") return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      if (sortBy === "Name") return (a.username || a.email || "").localeCompare(b.username || b.email || "")
      return 0
    })

  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "pending":
        return "text-yellow-400"
      case "approved":
        return "text-green-400"
      case "rejected":
      case "flagged":
        return "text-red-400"
      case "changes_requested":
        return "text-orange-400"
      default:
        return "text-gray-400"
    }
  }

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <ChevronLeft className="w-6 h-6" />
          <h1 className="text-2xl font-semibold font-lexend">
            {activeTab === "reviews" ? "Content Reviews & Approvals" : "All Users"}
          </h1>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-8 mb-6 border-b border-gray-700">
        <button
          onClick={() => setActiveTab("reviews")}
          className={`pb-3 text-lg font-medium border-b-2 transition-colors font-lexend ${
            activeTab === "reviews"
              ? "text-white border-[#FF725E]"
              : "text-gray-400 border-transparent hover:text-gray-300"
          }`}
        >
          Content Reviews
        </button>
        <button
          onClick={() => setActiveTab("users")}
          className={`pb-3 text-lg font-medium border-b-2 transition-colors font-lexend ${
            activeTab === "users"
              ? "text-white border-[#FF725E]"
              : "text-gray-400 border-transparent hover:text-gray-300"
          }`}
        >
          Registered Users
        </button>
      </div>

      {/* Search, Status & Sort */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-6 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder={activeTab === "reviews" ? "Search title..." : "Search users..."}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-gray-800 border border-gray-700 rounded-lg pl-10 pr-4 py-2 text-white placeholder-gray-400 focus:outline-none focus:border-gray-600 w-full sm:w-80"
          />
        </div>

        <div className="flex items-center gap-3">
          {activeTab === "reviews" && (
            <div className="relative">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 pr-10 text-white focus:outline-none focus:border-gray-600 appearance-none cursor-pointer"
              >
                <option value="all">Status: All</option>
                <option value="pending">Status: Pending</option>
                <option value="approved">Status: Approved</option>
                <option value="changes_requested">Status: Changes</option>
                <option value="rejected">Status: Rejected</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
            </div>
          )}

          <div className="relative">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-4 py-2 pr-10 text-white focus:outline-none focus:border-gray-600 appearance-none cursor-pointer"
            >
              <option value="Newest">Sort by: Newest</option>
              <option value="Oldest">Sort by: Oldest</option>
              <option value="Name">Sort by: Name</option>
            </select>
            <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* Content Reviews Table */}
      {activeTab === "reviews" && (
        <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-800">
          <div className="grid grid-cols-5 gap-4 px-6 py-4 bg-gray-800 border-b border-gray-700">
            <div className="text-gray-300 font-medium">Content</div>
            <div className="text-gray-300 font-medium">Type</div>
            <div className="text-gray-300 font-medium">Transcoding</div>
            <div className="text-gray-300 font-medium">Status</div>
            <div className="text-gray-300 font-medium">Approve / Decision</div>
          </div>

          <div className="divide-y divide-gray-700">
            {isMediaLoading ? (
              <div className="p-8 text-center"><Loader /></div>
            ) : mediaError ? (
              <div className="p-8 text-center text-red-400">
                Failed to load media reviews: {mediaError.data?.message || mediaError.message || "Error"}
              </div>
            ) : filteredMedia.length === 0 ? (
              <div className="p-8 text-center text-gray-400">No media submissions found.</div>
            ) : (
              filteredMedia.map((item) => (
                <div key={item._id} className="grid grid-cols-5 gap-4 px-6 py-4 hover:bg-gray-800 transition-colors items-center">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      onClick={() => setPreviewMediaId(item._id)}
                      className="relative group cursor-pointer flex-shrink-0 w-12 h-12 bg-gray-800 rounded-lg overflow-hidden border border-gray-700 flex items-center justify-center"
                      title="Click to play & inspect"
                    >
                      {item.thumbnailUrl ? (
                        <img
                          src={item.thumbnailUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24' fill='%23FF725E'><path d='M8 5v14l11-7z'/></svg>";
                          }}
                        />
                      ) : (
                        <Play className="w-5 h-5 text-[#FF725E] fill-current ml-0.5" />
                      )}
                      <div className="absolute inset-0 bg-black/40 group-hover:bg-black/60 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                        <Play className="w-4 h-4 text-white fill-current" />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <div
                        onClick={() => setPreviewMediaId(item._id)}
                        className="text-white font-medium truncate cursor-pointer hover:text-[#FF725E] transition-colors"
                        title={item.title}
                      >
                        {item.title}
                      </div>
                      <div className="text-[11px] text-gray-400 truncate">
                        {item.duration ? `${formatWatchDuration(item.duration)} · ` : ""}{item.genres?.join?.(", ") || "General"}
                      </div>
                    </div>
                  </div>
                  <div className="text-gray-300 capitalize text-sm">{item.type || "media"}</div>
                  <div className="text-gray-300">
                    <span className={`px-2 py-0.5 rounded text-xs ${
                      item.transcodingStatus === "completed" ? "bg-green-900/60 text-green-300" : "bg-yellow-900/60 text-yellow-300"
                    }`}>
                      {item.transcodingStatus || "pending"}
                    </span>
                  </div>
                  <div className={`font-medium capitalize text-sm ${getStatusColor(item.reviewStatus || "pending")}`}>
                    {item.reviewStatus || "pending"}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setPreviewMediaId(item._id)}
                      title="Play & Inspect Media Stream"
                      className="px-2.5 py-1.5 bg-gray-700 hover:bg-[#FF725E] text-white rounded text-xs flex items-center gap-1.5 transition-colors shadow-sm"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>Preview</span>
                    </button>
                    {item.reviewStatus === "pending" ? (
                      <>
                        <button
                          onClick={() => handleApprove(item)}
                          disabled={isReviewing}
                          title="Approve"
                          className="w-8 h-8 bg-green-600 hover:bg-green-700 rounded flex items-center justify-center transition-colors"
                        >
                          <Check className="w-4 h-4 text-white" />
                        </button>
                        <button
                          onClick={() => handleReject(item)}
                          disabled={isReviewing}
                          title="Reject / Changes"
                          className="w-8 h-8 bg-red-600 hover:bg-red-700 rounded flex items-center justify-center transition-colors"
                        >
                          <X className="w-4 h-4 text-white" />
                        </button>
                      </>
                    ) : (
                      <span className="text-xs text-gray-400">Reviewed</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Users Table */}
      {activeTab === "users" && (
        <div className="bg-gray-900 rounded-lg overflow-hidden border border-gray-800">
          <div className="grid grid-cols-5 gap-4 px-6 py-4 bg-gray-800 border-b border-gray-700">
            <div className="text-gray-300 font-medium">Username / Name</div>
            <div className="text-gray-300 font-medium">Email</div>
            <div className="text-gray-300 font-medium">Role</div>
            <div className="text-gray-300 font-medium">Status</div>
            <div className="text-gray-300 font-medium">Action</div>
          </div>

          <div className="divide-y divide-gray-700">
            {isUsersLoading ? (
              <div className="p-8 text-center"><Loader /></div>
            ) : usersError ? (
              <div className="p-8 text-center text-red-400">
                Failed to load users: {usersError.data?.message || usersError.message || "Error"}
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="p-8 text-center text-gray-400">No users found.</div>
            ) : (
              filteredUsers.map((u) => (
                <div key={u._id} className="grid grid-cols-5 gap-4 px-6 py-4 hover:bg-gray-800 transition-colors items-center">
                  <div className="text-white font-medium truncate flex items-center gap-2">
                    <span className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center text-xs">
                      {u.username?.[0]?.toUpperCase() || "U"}
                    </span>
                    {u.username || "User"}
                  </div>
                  <div className="text-gray-300 truncate text-sm">{u.email}</div>
                  <div>
                    <select
                      value={u.role || "user"}
                      onChange={(e) => handleChangeRole(u, e.target.value)}
                      disabled={isUpdatingUser}
                      className="bg-gray-800 text-xs px-2 py-1 rounded border border-gray-700 text-white focus:outline-none"
                    >
                      <option value="user">User</option>
                      <option value="artist">Artist</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div>
                    <span
                      className={`px-2 py-0.5 rounded text-xs ${
                        u.isBan
                          ? "bg-red-900/60 text-red-300"
                          : u.isDeactivated
                          ? "bg-yellow-900/60 text-yellow-300"
                          : "bg-green-900/60 text-green-300"
                      }`}
                    >
                      {u.isBan ? "Banned" : u.isDeactivated ? "Deactivated" : "Active"}
                    </span>
                  </div>
                  <div>
                    <button
                      onClick={() => handleToggleBan(u)}
                      disabled={isUpdatingUser}
                      className={`px-3 py-1 rounded text-xs font-medium flex items-center gap-1 transition-colors ${
                        u.isBan
                          ? "bg-green-700 hover:bg-green-600 text-white"
                          : "bg-red-700/80 hover:bg-red-600 text-white"
                      }`}
                    >
                      {u.isBan ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>Unban</span>
                        </>
                      ) : (
                        <>
                          <Ban className="w-3.5 h-3.5" />
                          <span>Ban</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* User Ban / Unban Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(banModalUser)}
        onClose={() => !isBanning && setBanModalUser(null)}
        onConfirm={confirmToggleBan}
        title={banModalUser?.isBan ? "Unban User Account" : "Ban User Account"}
        itemName={banModalUser?.username || banModalUser?.email}
        message={
          banModalUser?.isBan
            ? "Are you sure you want to restore access for this user? They will be able to log in and use the platform again."
            : "Are you sure you want to ban this user? Their active sessions will be terminated and they will be blocked from accessing the app."
        }
        confirmText={banModalUser?.isBan ? "Yes, Unban User" : "Yes, Ban User"}
        cancelText="Cancel"
        variant={banModalUser?.isBan ? "warning" : "danger"}
        isLoading={isBanning}
      />

      {/* Content Rejection Modal */}
      <ConfirmationModal
        isOpen={Boolean(rejectModalItem)}
        onClose={() => !isReviewing && setRejectModalItem(null)}
        onConfirm={confirmReject}
        title="Reject Content Submission"
        itemName={rejectModalItem?.title}
        message="Please provide a feedback note explaining why this content is being rejected or needs revision. This note will be recorded in the editorial audit trail."
        confirmText="Reject Content"
        cancelText="Cancel"
        variant="danger"
        isLoading={isReviewing}
        showInput={true}
        inputLabel="Rejection / Revision Reason"
        inputPlaceholder="e.g. Inappropriate content, low audio quality, missing copyright rights..."
        inputValue={rejectReason}
        onInputChange={setRejectReason}
        inputRequired={true}
      />

      {/* Media Playback Preview Modal */}
      <MediaPreviewModal
        isOpen={Boolean(previewMediaId)}
        mediaId={previewMediaId}
        onClose={() => setPreviewMediaId(null)}
      />
    </div>
  )
}