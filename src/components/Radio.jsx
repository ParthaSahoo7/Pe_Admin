import React, { useState, useMemo, useRef, useEffect } from "react";
import {
  Plus,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Volume2,
  VolumeX,
  Shuffle,
  Radio as RadioIcon,
  Headphones,
  Disc,
  ListMusic,
  Eye,
  X,
  RefreshCw,
  Edit3,
  Trash2,
  Upload,
  Lock,
} from "lucide-react";
import defaultRadioImg from "../assets/radio.jpg";
import { toast } from "react-toastify";
import {
  useGetRadioStationsQuery,
  useCreateRadioStationMutation,
  useUpdateRadioStationMutation,
  useDeleteRadioStationMutation,
  useGetAdminMediaQuery,
  useGetRadioCoverPresignedUrlMutation,
} from "../store/features/adminApi";
import MediaPreviewModal from "./MediaPreviewModal";
import ConfirmationModal from "./ConfirmationModal";
import ImageCropperModal from "./ImageCropperModal";

const GENRE_OPTIONS = [
  { value: "go-go", label: "Collision Go-Go" },
  { value: "hip-hop", label: "Hip-Hop & Rap" },
  { value: "r&b", label: "R&B & Soul" },
  { value: "pop", label: "Pop & Indie" },
  { value: "podcast", label: "Podcast & Talk" },
  { value: "lofi", label: "Lo-Fi & Chill" },
  { value: "electronic", label: "Electronic & Dance" },
  { value: "rock", label: "Rock & Alternative" },
  { value: "jazz", label: "Smooth Jazz" },
];

const EMPTY_FORM = {
  name: "",
  frequency: "MCR 01",
  tagline: "",
  genre: "go-go",
  badge: "LIVE",
  color: "#FF725E",
  streamUrl: "",
  coverImage: "",
  playbackMode: "auto",
  isPremium: false,
  isActive: true,
  order: 1,
  curatedMediaIds: [],
  autoRotateTracks: false,
  schedules: [],
};

export default function Radio() {
  const coverInputRef = useRef(null);
  const audioRef = useRef(null);
  const [pendingCoverCrop, setPendingCoverCrop] = useState(null);

  const {
    data: dbStations = [],
    isLoading: isLoadingStations,
    refetch: refetchStations,
  } = useGetRadioStationsQuery();
  const { data: mediaResponse } = useGetAdminMediaQuery({
    status: "approved",
    limit: 100,
  });

  const [createRadioStation, { isLoading: isCreating }] =
    useCreateRadioStationMutation();
  const [updateRadioStation, { isLoading: isUpdating }] =
    useUpdateRadioStationMutation();
  const [deleteRadioStation] = useDeleteRadioStationMutation();
  const [getRadioCoverPresignedUrl] = useGetRadioCoverPresignedUrlMutation();

  const allMedia = useMemo(() => {
    if (!mediaResponse) return [];
    const list = Array.isArray(mediaResponse)
      ? mediaResponse
      : mediaResponse?.data || [];
    return list.filter((m) => m.type !== "movie");
  }, [mediaResponse]);

  // Audio player state
  const [activeStationId, setActiveStationId] = useState(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isShuffle, setIsShuffle] = useState(true);
  const [showQueue, setShowQueue] = useState(false);

  // Modal & Form state
  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingId, setEditingId] = useState(null);
  const [formState, setFormState] = useState(EMPTY_FORM);
  const [trackSearch, setTrackSearch] = useState("");
  const [uploadingCover, setUploadingCover] = useState(false);
  const [previewMediaId, setPreviewMediaId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const stations = useMemo(() => {
    return (Array.isArray(dbStations) ? dbStations : []).map((st) => {
      let tracks = [];
      if (Array.isArray(st.curatedMediaIds) && st.curatedMediaIds.length > 0) {
        tracks = st.curatedMediaIds
          .map((item) =>
            typeof item === "object" && item !== null
              ? item
              : allMedia.find((m) => m._id === item)
          )
          .filter(Boolean);
      }
      if (tracks.length === 0) {
        const g = String(st.genre || "").toLowerCase();
        tracks = allMedia.filter((m) => {
          if (g === "podcast") return m.type === "podcast";
          const gStr = [
            ...(Array.isArray(m.genres) ? m.genres : [m.genres || ""]),
            m.title || "",
          ]
            .join(" ")
            .toLowerCase();
          return g && gStr.includes(g);
        });
      }

      const cleanStream = typeof st.streamUrl === "string" ? st.streamUrl.trim() : "";
      const isLiveStream =
        st.playbackMode === "stream"
          ? Boolean(cleanStream)
          : st.playbackMode === "auto"
          ? Boolean(cleanStream)
          : false;

      return {
        ...st,
        id: st._id,
        tracks,
        isLiveStream,
        coverImage: st.coverImage || tracks[0]?.thumbnailUrl || defaultRadioImg,
      };
    });
  }, [dbStations, allMedia]);

  const activeStation = useMemo(
    () => stations.find((s) => s._id === activeStationId) || null,
    [stations, activeStationId]
  );

  const currentStationTracks = activeStation?.tracks || [];
  const currentTrack =
    currentStationTracks[currentTrackIndex] || currentStationTracks[0] || null;

  const handleTuneIn = (station) => {
    setActiveStationId(station._id);
    if (!station.isLiveStream) {
      const startIndex =
        isShuffle && station.tracks.length > 1
          ? Math.floor(Math.random() * station.tracks.length)
          : 0;
      setCurrentTrackIndex(startIndex);
    }
    setIsPlaying(true);
  };

  const handleNextTrack = () => {
    if (!currentStationTracks.length) return;
    if (isShuffle && currentStationTracks.length > 1) {
      let nextIdx = Math.floor(Math.random() * currentStationTracks.length);
      if (nextIdx === currentTrackIndex) {
        nextIdx = (nextIdx + 1) % currentStationTracks.length;
      }
      setCurrentTrackIndex(nextIdx);
    } else {
      setCurrentTrackIndex((prev) => (prev + 1) % currentStationTracks.length);
    }
  };

  const handlePrevTrack = () => {
    if (!currentStationTracks.length) return;
    setCurrentTrackIndex((prev) =>
      prev === 0 ? currentStationTracks.length - 1 : prev - 1
    );
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().catch(() => {
        toast.info("Use the Eye button on a track to preview signed audio streams.");
        setIsPlaying(false);
      });
      setIsPlaying(true);
    }
  };

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeStation) return;

    const srcUrl = activeStation.isLiveStream
      ? activeStation.streamUrl
      : currentTrack?.mediaUrl || currentTrack?.streamUrl || "";

    if (!srcUrl) {
      audio.pause();
      return;
    }

    if (audio.src !== srcUrl) {
      audio.src = srcUrl;
    }
    if (isPlaying) {
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [activeStation, currentTrack, isPlaying]);

  const handleVolumeChange = (newVol) => {
    const val = Math.max(0, Math.min(1, newVol));
    setVolume(val);
    if (audioRef.current) {
      audioRef.current.volume = val;
      audioRef.current.muted = val === 0;
    }
    setIsMuted(val === 0);
  };

  const toggleMute = () => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    if (audioRef.current) audioRef.current.muted = nextMuted;
  };

  const openCreateModal = () => {
    setFormState({
      ...EMPTY_FORM,
      frequency: `MCR 0${stations.length + 1}`,
      order: stations.length + 1,
    });
    setEditingId(null);
    setTrackSearch("");
    setModalMode("create");
  };

  const openEditModal = (station) => {
    setFormState({
      name: station.name || "",
      frequency: station.frequency || "MCR 01",
      tagline: station.tagline || "",
      genre: station.genre || "go-go",
      badge: station.badge || "LIVE",
      color: station.color || "#FF725E",
      streamUrl: station.streamUrl || "",
      coverImage: station.coverImage || "",
      playbackMode: station.playbackMode || "auto",
      isPremium: Boolean(station.isPremium),
      isActive: station.isActive !== false,
      order: Number(station.order ?? 1),
      curatedMediaIds: (station.curatedMediaIds || []).map((m) =>
        typeof m === "object" ? m._id : m
      ),
      autoRotateTracks: Boolean(station.autoRotateTracks),
      schedules: Array.isArray(station.schedules)
        ? station.schedules.map((s) => ({
            name: s.name || "",
            badge: s.badge || "",
            genre: s.genre || "",
            startHourUtc: Number(s.startHourUtc ?? 0),
            endHourUtc: Number(s.endHourUtc ?? 6),
          }))
        : [],
    });
    setEditingId(station._id);
    setTrackSearch("");
    setModalMode("edit");
  };

  const handleCoverUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file.");
      if (coverInputRef.current) coverInputRef.current.value = "";
      return;
    }
    setPendingCoverCrop(file);
    if (coverInputRef.current) coverInputRef.current.value = "";
  };

  const uploadCroppedRadioCover = async (file) => {
    if (!file) return;
    setUploadingCover(true);
    try {
      const presignRes = await getRadioCoverPresignedUrl({
        filename: file.name,
        contentType: file.type || "image/jpeg",
      }).unwrap();
      const { presignedUrl, publicUrl } = presignRes?.data || presignRes;
      const uploadRes = await fetch(presignedUrl, {
        method: "PUT",
        headers: { "Content-Type": file.type || "image/jpeg" },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("Upload failed");
      setFormState((prev) => ({ ...prev, coverImage: publicUrl }));
      toast.success("Station artwork uploaded.");
    } catch {
      toast.error("Failed to upload station cover artwork.");
    } finally {
      setUploadingCover(false);
    }
  };

  const handleSaveStation = async (e) => {
    e.preventDefault();
    if (!formState.name.trim()) {
      toast.error("Station name is required.");
      return;
    }

    const payload = {
      name: formState.name.trim(),
      frequency: formState.frequency.trim() || "MCR LIVE",
      tagline: formState.tagline.trim() || `Continuous ${formState.genre} station`,
      genre: formState.genre,
      badge: formState.badge.trim() || "LIVE",
      color: formState.color || "#FF725E",
      streamUrl: formState.streamUrl.trim(),
      coverImage: formState.coverImage.trim(),
      playbackMode: formState.playbackMode,
      isPremium: Boolean(formState.isPremium),
      isActive: Boolean(formState.isActive),
      order: Number(formState.order) || 1,
      curatedMediaIds: formState.curatedMediaIds,
      autoRotateTracks: Boolean(formState.autoRotateTracks),
      schedules: Array.isArray(formState.schedules) ? formState.schedules : [],
    };

    try {
      if (modalMode === "create") {
        await createRadioStation(payload).unwrap();
        toast.success("Radio station created.");
      } else {
        await updateRadioStation({ id: editingId, ...payload }).unwrap();
        toast.success("Radio station updated.");
      }
      setModalMode(null);
      refetchStations();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to save radio station");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?._id) return;
    try {
      await deleteRadioStation(deleteTarget._id).unwrap();
      if (activeStationId === deleteTarget._id) {
        setActiveStationId(null);
        setIsPlaying(false);
      }
      toast.success(`Deleted "${deleteTarget.name}".`);
      refetchStations();
    } catch (err) {
      toast.error(err?.data?.message || "Failed to delete station");
    } finally {
      setDeleteTarget(null);
    }
  };

  return (
    <div className="bg-black text-white min-h-screen w-full min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8 font-inter">
      <audio
        ref={audioRef}
        onEnded={() => {
          if (!activeStation?.isLiveStream) handleNextTrack();
        }}
        onError={() => {
          if (!activeStation?.isLiveStream && currentStationTracks.length > 1) {
            handleNextTrack();
          }
        }}
      />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30 flex items-center justify-center shadow-lg shadow-[#FF725E]/20">
              <RadioIcon className="w-4 h-4" />
            </div>
            <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">
              Music Collision Radio — Stations &amp; Live Streams
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Manage dedicated Collision Go-Go, Hip-Hop, R&amp;B, Pop &amp; Talk stations, live stream URLs, and curated queues.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => refetchStations()}
            className="p-2.5 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300"
            title="Refresh Stations"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs font-semibold rounded-xl transition-all shadow-lg shadow-[#FF725E]/25"
          >
            <Plus className="w-4 h-4" />
            <span>Create Station</span>
          </button>
        </div>
      </div>

      {/* Active On-Air Hero Player */}
      {activeStation && (
        <div className="relative w-full rounded-2xl sm:rounded-3xl overflow-hidden border border-[#FF725E]/40 bg-gradient-to-r from-gray-950 via-gray-900 to-gray-950 shadow-2xl shadow-[#FF725E]/15 p-5 sm:p-7 mb-8">
          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0">
              <div className="relative w-20 sm:w-24 h-20 sm:h-24 rounded-2xl overflow-hidden shadow-xl border border-white/10 flex-shrink-0">
                <img
                  src={
                    (!activeStation.isLiveStream && currentTrack?.thumbnailUrl) ||
                    activeStation.coverImage
                  }
                  alt={activeStation.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                  <Disc className="w-6 h-6 text-white/80" />
                </div>
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-rose-500/20 text-rose-400 border border-rose-500/30">
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping" />
                    <span>{activeStation.isLiveStream ? "ON AIR • LIVE STREAM URL" : "ON AIR • CATALOG RADIO"}</span>
                  </span>
                  <span className="text-xs text-gray-400">
                    • {activeStation.frequency || "MCR"} · {activeStation.name}
                  </span>
                </div>

                <h3 className="text-base sm:text-xl font-bold font-lexend text-white truncate">
                  {activeStation.isLiveStream
                    ? activeStation.name
                    : currentTrack?.title || "No curated tracks assigned yet"}
                </h3>

                <p className="text-xs text-gray-400 truncate mt-0.5">
                  {activeStation.isLiveStream
                    ? activeStation.streamUrl
                    : currentTrack?.artistName ||
                      currentTrack?.uploadedBy?.username ||
                      activeStation.tagline}
                </p>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center gap-3 sm:gap-4 self-stretch md:self-auto justify-between md:justify-end border-t md:border-t-0 pt-4 md:pt-0 border-gray-800">
              {!activeStation.isLiveStream && (
                <>
                  <button
                    onClick={() => setIsShuffle((prev) => !prev)}
                    className={`p-2 rounded-xl transition-colors ${
                      isShuffle ? "text-[#FF725E] bg-[#FF725E]/15" : "text-gray-400 hover:text-white"
                    }`}
                    title="Toggle Shuffle"
                  >
                    <Shuffle className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handlePrevTrack}
                    className="p-2 text-gray-300 hover:text-white rounded-xl hover:bg-white/10"
                    title="Previous Track"
                  >
                    <SkipBack className="w-5 h-5" />
                  </button>
                </>
              )}

              <button
                onClick={togglePlayPause}
                className="w-12 h-12 rounded-full bg-[#FF725E] hover:bg-[#ff5d46] text-white flex items-center justify-center shadow-lg shadow-[#FF725E]/40"
                title={isPlaying ? "Pause" : "Play"}
              >
                {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
              </button>

              {!activeStation.isLiveStream && (
                <button
                  onClick={handleNextTrack}
                  className="p-2 text-gray-300 hover:text-white rounded-xl hover:bg-white/10"
                  title="Next Track"
                >
                  <SkipForward className="w-5 h-5" />
                </button>
              )}

              <div className="hidden sm:flex items-center gap-1.5 ml-2">
                <button onClick={toggleMute} className="text-gray-400 hover:text-white">
                  {isMuted || volume === 0 ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-16 h-1 bg-white/20 rounded-lg accent-[#FF725E] cursor-pointer"
                />
              </div>

              {!activeStation.isLiveStream && (
                <button
                  onClick={() => setShowQueue((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                    showQueue
                      ? "bg-[#FF725E] text-white border-[#FF725E]"
                      : "bg-gray-900 border-gray-800 text-gray-300 hover:text-white"
                  }`}
                >
                  <ListMusic className="w-3.5 h-3.5" />
                  <span>Queue ({currentStationTracks.length})</span>
                </button>
              )}
            </div>
          </div>

          {showQueue && !activeStation.isLiveStream && (
            <div className="mt-6 pt-5 border-t border-gray-800/80">
              <h4 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">
                Station Rotation ({activeStation.name})
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-60 overflow-y-auto pr-1">
                {currentStationTracks.map((trk, i) => {
                  const isCurrent = i === currentTrackIndex;
                  return (
                    <div
                      key={trk._id || i}
                      onClick={() => {
                        setCurrentTrackIndex(i);
                        setIsPlaying(true);
                      }}
                      className={`flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-colors border ${
                        isCurrent
                          ? "bg-[#FF725E]/20 border-[#FF725E]/40 text-white"
                          : "bg-gray-900/60 border-gray-800 text-gray-400 hover:text-white"
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 pr-2">
                        <span className="text-[10px] font-mono text-[#FF725E]">#{i + 1}</span>
                        <div className="truncate">
                          <p className="text-xs font-semibold truncate">{trk.title}</p>
                          <p className="text-[10px] text-gray-500 truncate">
                            {trk.artistName || trk.uploadedBy?.username || "Catalog Artist"}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewMediaId(trk._id);
                        }}
                        className="p-1 text-gray-400 hover:text-white"
                        title="Preview Media"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Stations Grid */}
      {isLoadingStations ? (
        <div className="text-center py-16 text-gray-400 text-sm">Loading stations...</div>
      ) : stations.length === 0 ? (
        <div className="bg-gray-950 border border-gray-800 rounded-2xl p-10 text-center">
          <p className="text-gray-300 text-sm mb-3">
            No radio stations created yet.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Create Station</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
          {stations.map((station) => {
            const isTunedIn = activeStation?._id === station._id;
            return (
              <div
                key={station._id}
                className={`relative rounded-2xl border bg-gray-950 p-5 flex flex-col justify-between overflow-hidden shadow-xl transition-all ${
                  isTunedIn
                    ? "border-[#FF725E]/60 ring-1 ring-[#FF725E]/40"
                    : "border-gray-800/90 hover:border-gray-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-1.5">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-white/10 text-white border border-white/15">
                        {station.badge || "LIVE"}
                      </span>
                      <span className="text-[10px] font-mono text-gray-400">
                        {station.frequency || "MCR"}
                      </span>
                      {station.isPremium && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-900/40 text-amber-300 border border-amber-800 text-[9px] font-bold">
                          <Lock className="w-2.5 h-2.5" /> Gold+
                        </span>
                      )}
                      {!station.isActive && (
                        <span className="px-1.5 py-0.5 rounded bg-gray-800 text-gray-400 text-[9px]">
                          Hidden
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-gray-400">
                      <Headphones className="w-3.5 h-3.5 text-[#FF725E]" />
                      <span>{station.tuneCount || 0} tunes</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 mb-3">
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-gray-900 border border-gray-800 flex-shrink-0">
                      <img
                        src={station.coverImage}
                        alt={station.name}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0">
                      <h3 className="text-base sm:text-lg font-bold font-lexend text-white truncate">
                        {station.name}
                      </h3>
                      <p className="text-xs text-gray-400 truncate mt-0.5">
                        {station.isLiveStream
                          ? "External Live Stream"
                          : `${station.tracks.length} catalog tracks ready`}
                      </p>
                    </div>
                  </div>

                  <p className="text-xs text-gray-400 line-clamp-2 leading-relaxed mb-4">
                    {station.tagline}
                  </p>
                </div>

                <div className="pt-3 border-t border-gray-800/80 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(station)}
                      className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300"
                      title="Edit station"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(station)}
                      className="p-2 rounded-lg bg-gray-900 hover:bg-red-900/40 border border-gray-800 text-red-400"
                      title="Delete station"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleTuneIn(station)}
                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      isTunedIn && isPlaying
                        ? "bg-rose-500 text-white"
                        : "bg-[#FF725E] hover:bg-[#ff5d46] text-white"
                    }`}
                  >
                    {isTunedIn && isPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5 fill-current" />
                        <span>On Air</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                        <span>Tune In</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Station Modal */}
      {modalMode && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 w-full max-w-xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-lexend text-white">
                {modalMode === "create" ? "Create Radio Station" : `Edit "${formState.name}"`}
              </h2>
              <button
                onClick={() => setModalMode(null)}
                className="p-1 text-gray-400 hover:text-white rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStation} className="space-y-4 text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Station Name *</label>
                  <input
                    type="text"
                    required
                    value={formState.name}
                    onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                    placeholder="e.g. Collision Go-Go"
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Frequency / Callsign</label>
                  <input
                    type="text"
                    value={formState.frequency}
                    onChange={(e) => setFormState({ ...formState, frequency: e.target.value })}
                    placeholder="MCR 01"
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Primary Genre</label>
                  <select
                    value={formState.genre}
                    onChange={(e) => setFormState({ ...formState, genre: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  >
                    {GENRE_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Playback Source</label>
                  <select
                    value={formState.playbackMode}
                    onChange={(e) => setFormState({ ...formState, playbackMode: e.target.value })}
                    className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  >
                    <option value="auto">Auto (Stream URL else Catalog)</option>
                    <option value="stream">Live Stream URL</option>
                    <option value="catalog">Catalog Track Rotation</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Badge &amp; Order</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={formState.badge}
                      onChange={(e) => setFormState({ ...formState, badge: e.target.value })}
                      placeholder="LIVE"
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl px-2.5 py-2 text-white"
                    />
                    <input
                      type="number"
                      min="1"
                      value={formState.order}
                      onChange={(e) => setFormState({ ...formState, order: parseInt(e.target.value, 10) || 1 })}
                      className="w-16 bg-gray-950 border border-gray-800 rounded-xl px-2 py-2 text-white"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">
                  Optional Live Audio Stream URL (Shoutcast / Icecast / HLS `.m3u8` / `.mp3`)
                </label>
                <input
                  type="url"
                  value={formState.streamUrl}
                  onChange={(e) => setFormState({ ...formState, streamUrl: e.target.value })}
                  placeholder="https://stream.yourstation.com/live.mp3 (leave blank to stream platform catalog tracks)"
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">Station Cover Image URL</label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={formState.coverImage}
                    onChange={(e) => setFormState({ ...formState, coverImage: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                  />
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleCoverUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl text-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingCover ? "..." : "Upload"}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">Tagline / Station Description</label>
                <textarea
                  rows={2}
                  value={formState.tagline}
                  onChange={(e) => setFormState({ ...formState, tagline: e.target.value })}
                  placeholder="Heavy 808s, Go-Go pockets, and independent artists..."
                  className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="flex flex-wrap gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isActive}
                    onChange={(e) => setFormState({ ...formState, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#FF725E]"
                  />
                  <span>Active in Mobile App</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-gray-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formState.isPremium}
                    onChange={(e) => setFormState({ ...formState, isPremium: e.target.checked })}
                    className="w-4 h-4 accent-[#FF725E]"
                  />
                  <span>VIP Station (Gold+ Members Only)</span>
                </label>
              </div>

              {/* Curated Tracks Picker */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-gray-300 text-xs font-medium">
                    Curated Tracks ({formState.curatedMediaIds.length} selected · auto-matches genre if empty)
                  </label>
                  {formState.curatedMediaIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFormState({ ...formState, curatedMediaIds: [] })}
                      className="text-[10px] text-[#FF725E] hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>

                <input
                  type="text"
                  placeholder="Search approved audio/podcast tracks..."
                  value={trackSearch}
                  onChange={(e) => setTrackSearch(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-xs text-white mb-2 focus:outline-none focus:border-[#FF725E]"
                />

                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 border border-gray-800 rounded-xl p-2 bg-gray-950">
                  {allMedia
                    .filter(
                      (m) =>
                        !trackSearch.trim() ||
                        (m.title || "").toLowerCase().includes(trackSearch.toLowerCase()) ||
                        (m.artistName || "").toLowerCase().includes(trackSearch.toLowerCase())
                    )
                    .slice(0, 50)
                    .map((media) => {
                      const isSelected = formState.curatedMediaIds.includes(media._id);
                      return (
                        <div
                          key={media._id}
                          onClick={() => {
                            setFormState((prev) => ({
                              ...prev,
                              curatedMediaIds: isSelected
                                ? prev.curatedMediaIds.filter((id) => id !== media._id)
                                : [...prev.curatedMediaIds, media._id],
                            }));
                          }}
                          className={`flex items-center justify-between p-1.5 rounded-lg cursor-pointer ${
                            isSelected ? "bg-[#FF725E]/15 border border-[#FF725E]/40" : "hover:bg-gray-800/60"
                          }`}
                        >
                          <div className="flex items-center gap-2 truncate">
                            <img
                              src={media.thumbnailUrl || defaultRadioImg}
                              alt=""
                              className="w-7 h-7 rounded object-cover bg-gray-800 shrink-0"
                            />
                            <div className="truncate">
                              <p className={`text-xs font-medium truncate ${isSelected ? "text-[#FF725E]" : "text-white"}`}>
                                {media.title}
                              </p>
                              <p className="text-[10px] text-gray-400 truncate">
                                {media.artistName || "Catalog Artist"} · {media.type || "music"}
                              </p>
                            </div>
                          </div>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            readOnly
                            className="rounded bg-gray-900 border-gray-700 accent-[#FF725E]"
                          />
                        </div>
                      );
                    })}
                  {allMedia.length === 0 && (
                    <p className="text-[11px] text-gray-500 text-center py-2">No published audio catalog yet</p>
                  )}
                </div>
              </div>

              {/* Radio Auto-Rotation & Daypart Schedules */}
              <div className="bg-gray-950 border border-gray-800 rounded-xl p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 text-xs text-gray-200 cursor-pointer font-medium">
                    <input
                      type="checkbox"
                      checked={Boolean(formState.autoRotateTracks)}
                      onChange={(e) =>
                        setFormState((prev) => ({ ...prev, autoRotateTracks: e.target.checked }))
                      }
                      className="rounded bg-gray-900 border-gray-700 accent-[#FF725E]"
                    />
                    <span>Auto-Rotate Track Order Hourly</span>
                  </label>

                  <button
                    type="button"
                    onClick={() =>
                      setFormState((prev) => ({
                        ...prev,
                        schedules: [
                          ...(prev.schedules || []),
                          { name: "Morning Show", badge: "MORNING", genre: prev.genre || "pop", startHourUtc: 6, endHourUtc: 12 },
                        ],
                      }))
                    }
                    className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-[11px] font-semibold text-white"
                  >
                    + Add Show Block
                  </button>
                </div>

                {(formState.schedules || []).length > 0 && (
                  <div className="space-y-2">
                    {formState.schedules.map((block, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-2 sm:grid-cols-6 gap-2 items-center bg-gray-900/70 p-2 rounded-lg border border-gray-800 text-xs"
                      >
                        <input
                          type="text"
                          value={block.name}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              schedules: prev.schedules.map((row, i) =>
                                i === idx ? { ...row, name: e.target.value } : row
                              ),
                            }))
                          }
                          placeholder="Show Name"
                          className="col-span-2 bg-gray-950 border border-gray-800 rounded px-2 py-1 text-white"
                        />
                        <input
                          type="text"
                          value={block.badge}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              schedules: prev.schedules.map((row, i) =>
                                i === idx ? { ...row, badge: e.target.value } : row
                              ),
                            }))
                          }
                          placeholder="Badge"
                          className="bg-gray-950 border border-gray-800 rounded px-2 py-1 text-white"
                        />
                        <select
                          value={block.genre}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              schedules: prev.schedules.map((row, i) =>
                                i === idx ? { ...row, genre: e.target.value } : row
                              ),
                            }))
                          }
                          className="bg-gray-950 border border-gray-800 rounded px-2 py-1 text-white"
                        >
                          {GENRE_OPTIONS.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min="0"
                            max="23"
                            value={block.startHourUtc}
                            onChange={(e) =>
                              setFormState((prev) => ({
                                ...prev,
                                schedules: prev.schedules.map((row, i) =>
                                  i === idx ? { ...row, startHourUtc: Number(e.target.value) } : row
                                ),
                              }))
                            }
                            title="Start UTC Hour (0-23)"
                            className="w-12 bg-gray-950 border border-gray-800 rounded px-1.5 py-1 text-white text-center"
                          />
                          <span className="text-gray-500">–</span>
                          <input
                            type="number"
                            min="0"
                            max="23"
                            value={block.endHourUtc}
                            onChange={(e) =>
                              setFormState((prev) => ({
                                ...prev,
                                schedules: prev.schedules.map((row, i) =>
                                  i === idx ? { ...row, endHourUtc: Number(e.target.value) } : row
                                ),
                              }))
                            }
                            title="End UTC Hour (0-23)"
                            className="w-12 bg-gray-950 border border-gray-800 rounded px-1.5 py-1 text-white text-center"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setFormState((prev) => ({
                              ...prev,
                              schedules: prev.schedules.filter((_, i) => i !== idx),
                            }))
                          }
                          className="text-rose-400 hover:text-rose-300 text-xs font-semibold text-right"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold"
                >
                  {isCreating || isUpdating
                    ? "Saving..."
                    : modalMode === "create"
                    ? "Create Station"
                    : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPreviewModal
        mediaId={previewMediaId}
        isOpen={Boolean(previewMediaId)}
        onClose={() => setPreviewMediaId(null)}
      />

      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        title="Delete Radio Station"
        itemName={deleteTarget?.name || ""}
        message={`Delete "${deleteTarget?.name || ""}" from Music Collision Radio? Listeners will no longer see this station.`}
        confirmText="Yes, Delete Station"
        cancelText="Cancel"
        variant="danger"
      />

      <ImageCropperModal
        isOpen={Boolean(pendingCoverCrop)}
        file={pendingCoverCrop}
        profileKey="radio"
        sampleTitle={formState.name || "Radio Station"}
        sampleSubtitle={formState.tagline || formState.frequency}
        accentColor={formState.color || "#FF725E"}
        onClose={() => setPendingCoverCrop(null)}
        onConfirm={uploadCroppedRadioCover}
      />
    </div>
  );
}
