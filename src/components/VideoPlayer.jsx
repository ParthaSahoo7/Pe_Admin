import React, { useEffect, useRef, useState, useCallback, useMemo } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  Volume1,
  VolumeX,
  Maximize2,
  Minimize2,
  PictureInPicture,
  RefreshCw,
  AlertCircle,
  Sparkles,
  Sliders,
  Activity,
  Mic2,
  Copy,
  Check,
  CheckCircle2,
  Settings,
  Layers,
  Gauge,
  X,
  FileText,
} from "lucide-react";

const parseClientLyrics = (value) => {
  if (!value || typeof value !== "string") return [];
  const lines = [];
  for (const raw of value.split(/\r?\n/)) {
    const stamps = [...raw.matchAll(/\[(\d{1,3}):([0-5]\d)(?:\.(\d{1,3}))?\]/g)];
    if (!stamps.length) continue;
    const text = raw.replace(/\[\d{1,3}:[0-5]\d(?:\.\d{1,3})?\]/g, "").trim();
    for (const stamp of stamps) {
      lines.push({
        time: Number(stamp[1]) * 60 + Number(stamp[2]) + Number(`0.${stamp[3] || 0}`),
        text,
      });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
};

export default function VideoPlayer({ media, size = "default", autoPlay = false }) {
  const videoRef = useRef(null);
  const containerRef = useRef(null);
  const hlsRef = useRef(null);
  const controlsTimeoutRef = useRef(null);
  const progressBarRef = useRef(null);
  const lyricsContainerRef = useRef(null);
  const activeLyricRef = useRef(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [bufferedTime, setBufferedTime] = useState(0);
  const [isBuffering, setIsBuffering] = useState(false);
  const [playbackError, setPlaybackError] = useState(null);

  // Volume & Speed state
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  // Multi-resolution Quality state (YouTube Studio style)
  const [qualityLevels, setQualityLevels] = useState([]);
  const [selectedQuality, setSelectedQuality] = useState(-1); // -1 = Auto
  const [activeLevelHeight, setActiveLevelHeight] = useState("");
  const [showQualityMenu, setShowQualityMenu] = useState(false);

  // Technical Ingest QA Inspector state (Stats for Nerds)
  const [showQaOverlay, setShowQaOverlay] = useState(false);
  const [qaReportCopied, setQaReportCopied] = useState(false);
  const [qaStats, setQaStats] = useState({
    videoWidth: 0,
    videoHeight: 0,
    droppedFrames: 0,
    totalFrames: 0,
    bandwidthKbps: 0,
    forwardBuffer: "0.00",
  });

  // Synchronized Karaoke Lyrics state (Apple Music / Spotify style)
  const [showLyrics, setShowLyrics] = useState(false);

  // UI & Fullscreen state
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isPiP, setIsPiP] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [centerRipple, setCenterRipple] = useState(null); // 'play' | 'pause' | 'skip-back' | 'skip-forward'
  const [hoverTime, setHoverTime] = useState(null);
  const [hoverPosition, setHoverPosition] = useState(0);

  // Closed Captions / Subtitles
  const captionsUrl = media?.captionsUrl || "";
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false);

  // Extract or parse lyric lines
  const lyricLines = useMemo(() => {
    if (Array.isArray(media?.lyrics?.lines) && media.lyrics.lines.length > 0) {
      return media.lyrics.lines;
    }
    const rawText = media?.lyrics?.text || media?.lyricsText || (typeof media?.lyrics === "string" ? media.lyrics : "");
    if (rawText) {
      return parseClientLyrics(rawText);
    }
    return [];
  }, [media]);

  // Find active lyric line index based on current time
  const activeLyricIndex = useMemo(() => {
    if (!lyricLines.length) return -1;
    for (let i = lyricLines.length - 1; i >= 0; i--) {
      if (currentTime >= lyricLines[i].time) {
        return i;
      }
    }
    return -1;
  }, [currentTime, lyricLines]);

  // Auto-scroll lyrics smoothly when active line changes
  useEffect(() => {
    if (showLyrics && activeLyricRef.current && lyricsContainerRef.current) {
      activeLyricRef.current.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }
  }, [activeLyricIndex, showLyrics]);

  const toggleSubtitles = () => {
    if (!captionsUrl) return;
    const next = !subtitlesEnabled;
    setSubtitlesEnabled(next);
    const video = videoRef.current;
    if (video && video.textTracks && video.textTracks.length > 0) {
      for (let i = 0; i < video.textTracks.length; i++) {
        video.textTracks[i].mode = next ? "showing" : "hidden";
      }
    }
  };

  const streamUrl = media?.streamUrl || media?.mediaUrl || media?.url || media?.playbackUrl || media?.variants?.[0]?.streamUrl || "";

  // Format seconds to MM:SS or HH:MM:SS
  const formatTime = useCallback((seconds) => {
    if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    if (hrs > 0) {
      return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
    }
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  }, []);

  // Trigger brief center ripple icon on interaction
  const triggerCenterRipple = (type) => {
    setCenterRipple(type);
    setTimeout(() => setCenterRipple(null), 600);
  };

  // Initialize and load video stream (supports HLS & progressive MP4)
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (!streamUrl) {
      setPlaybackError("No playback stream URL available for this media.");
      setIsBuffering(false);
      return;
    }

    setPlaybackError(null);
    setIsBuffering(true);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHlsUrl = streamUrl.includes(".m3u8");

    if (isHlsUrl && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsBuffering(false);
        if (hls.levels && hls.levels.length > 0) {
          const lvls = hls.levels.map((lvl, idx) => ({
            index: idx,
            height: lvl.height ? `${lvl.height}p` : `Stream ${idx + 1}`,
            label: lvl.height ? `${lvl.height}p` : `Stream ${idx + 1}`,
            bitrate: lvl.bitrate ? Math.round(lvl.bitrate / 1000) : null,
            width: lvl.width || null,
          }));
          setQualityLevels(lvls);
          if (lvls[0]?.height) setActiveLevelHeight(lvls[0].height);
        }
        if (autoPlay) {
          video.play().catch(() => setIsPlaying(false));
        }
      });

      hls.on(Hls.Events.LEVEL_SWITCHED, (_, data) => {
        const lvl = hls.levels[data.level];
        if (lvl) {
          const hStr = lvl.height ? `${lvl.height}p` : `Level ${data.level + 1}`;
          setActiveLevelHeight(hStr);
          setQaStats((prev) => ({
            ...prev,
            bandwidthKbps: lvl.bitrate ? Math.round(lvl.bitrate / 1000) : prev.bandwidthKbps,
          }));
        }
      });

      hls.on(Hls.Events.LEVEL_LOADED, (_, data) => {
        if (!data.details.live && data.details.totalduration) {
          setDuration(data.details.totalduration);
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              hls.destroy();
              setPlaybackError("Failed to decode video stream.");
              break;
          }
        }
      });
    } else {
      // Direct MP4 / MOV / WebM progressive stream or native HLS (Safari)
      video.src = streamUrl;
      if (autoPlay) {
        video.play().catch(() => setIsPlaying(false));
      }
    }

    // Video event listeners
    const onLoadedMetadata = () => {
      if (Number.isFinite(video.duration)) {
        setDuration(video.duration);
      }
      setIsBuffering(false);
      setQaStats((prev) => ({
        ...prev,
        videoWidth: video.videoWidth || 0,
        videoHeight: video.videoHeight || 0,
      }));
    };

    const onTimeUpdate = () => {
      setCurrentTime(video.currentTime);
      let forwardBuf = 0;
      if (video.buffered.length > 0) {
        for (let i = video.buffered.length - 1; i >= 0; i--) {
          if (video.buffered.start(i) <= video.currentTime) {
            setBufferedTime(video.buffered.end(i));
            forwardBuf = Math.max(0, video.buffered.end(i) - video.currentTime);
            break;
          }
        }
      }
      const qual = video.getVideoPlaybackQuality ? video.getVideoPlaybackQuality() : null;
      setQaStats((prev) => ({
        ...prev,
        videoWidth: video.videoWidth || prev.videoWidth,
        videoHeight: video.videoHeight || prev.videoHeight,
        droppedFrames: qual ? qual.droppedVideoFrames : prev.droppedFrames,
        totalFrames: qual ? qual.totalVideoFrames : prev.totalFrames,
        forwardBuffer: forwardBuf.toFixed(2),
      }));
    };

    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsBuffering(false);
      setIsPlaying(true);
    };
    const onPause = () => setIsPlaying(false);
    const onEnded = () => {
      setIsPlaying(false);
      triggerCenterRipple("pause");
    };
    const onError = () => {
      setIsBuffering(false);
      const code = video.error ? video.error.code : 0;
      let msg = "The video stream could not be loaded.";
      if (code === 1) msg = "Video playback was aborted.";
      else if (code === 2) msg = "Network error occurred while fetching video.";
      else if (code === 3) msg = "Video decoding error (unsupported format or codec).";
      else if (code === 4) msg = "Media source not supported or storage link expired.";
      setPlaybackError(msg);
    };

    video.addEventListener("loadedmetadata", onLoadedMetadata);
    video.addEventListener("timeupdate", onTimeUpdate);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("ended", onEnded);
    video.addEventListener("error", onError);

    return () => {
      video.removeEventListener("loadedmetadata", onLoadedMetadata);
      video.removeEventListener("timeupdate", onTimeUpdate);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("error", onError);
      if (hlsRef.current) {
        hlsRef.current.destroy();
      }
    };
  }, [streamUrl, autoPlay]);

  // Auto-hide controls logic
  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    if (isPlaying) {
      controlsTimeoutRef.current = setTimeout(() => {
        setShowControls(false);
        setShowSpeedMenu(false);
      }, 2500);
    }
  };

  const handleMouseLeave = () => {
    if (isPlaying) {
      setShowControls(false);
      setShowSpeedMenu(false);
    }
  };

  // Play / Pause Toggle
  const togglePlayPause = () => {
    const video = videoRef.current;
    if (!video) return;

    if (video.paused || video.ended) {
      const playPromise = video.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            setIsPlaying(true);
            triggerCenterRipple("play");
          })
          .catch((err) => {
            console.warn("Play interrupted or blocked:", err);
            if (err.name === "NotAllowedError") {
              setPlaybackError("Playback blocked by browser policy. Click anywhere to play.");
            } else if (err.name === "NotSupportedError") {
              setPlaybackError("Video source format is not supported or storage link expired.");
            }
          });
      }
    } else {
      video.pause();
      setIsPlaying(false);
      triggerCenterRipple("pause");
    }
  };

  // Skip -10s or +10s
  const skipSeconds = (seconds) => {
    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Math.min(video.duration || 0, video.currentTime + seconds));
    video.currentTime = target;
    setCurrentTime(target);
    triggerCenterRipple(seconds < 0 ? "skip-back" : "skip-forward");
  };

  // Timeline Scrubbing & Hover
  const handleSeek = (e) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const newTime = pos * duration;
    video.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const handleProgressHover = (e) => {
    if (!progressBarRef.current || !duration) return;
    const rect = progressBarRef.current.getBoundingClientRect();
    const pos = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    setHoverPosition(pos * 100);
    setHoverTime(pos * duration);
  };

  // Volume
  const handleVolumeChange = (newVol) => {
    const video = videoRef.current;
    if (!video) return;
    const clamped = Math.max(0, Math.min(1, newVol));
    video.volume = clamped;
    video.muted = clamped === 0;
    setVolume(clamped);
    setIsMuted(clamped === 0);
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isMuted || video.volume === 0) {
      const restored = volume > 0 ? volume : 0.8;
      video.volume = restored;
      video.muted = false;
      setIsMuted(false);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  // Speed
  const handleSpeedSelect = (speed) => {
    const video = videoRef.current;
    if (!video) return;
    video.playbackRate = speed;
    setPlaybackSpeed(speed);
    setShowSpeedMenu(false);
  };

  // Fullscreen
  const toggleFullScreen = () => {
    const container = containerRef.current;
    if (!container) return;

    if (!document.fullscreenElement) {
      if (container.requestFullscreen) {
        container.requestFullscreen();
      } else if (container.webkitRequestFullscreen) {
        container.webkitRequestFullscreen();
      }
      setIsFullScreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
      setIsFullScreen(false);
    }
  };

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullScreen(!!document.fullscreenElement);
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Picture in Picture
  const togglePiP = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setIsPiP(false);
      } else if (document.pictureInPictureEnabled) {
        await video.requestPictureInPicture();
        setIsPiP(true);
      }
    } catch (err) {
      console.warn("PiP failed:", err);
    }
  };

  // Multi-resolution Quality Switcher (YouTube Studio style)
  const handleQualitySelect = (index) => {
    setSelectedQuality(index);
    setShowQualityMenu(false);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = index;
      if (index === -1) {
        // Auto
        const cur = hlsRef.current.levels[hlsRef.current.currentLevel];
        setActiveLevelHeight(cur?.height ? `${cur.height}p` : "");
      } else {
        const lvl = qualityLevels.find((q) => q.index === index);
        if (lvl) setActiveLevelHeight(lvl.height);
      }
    }
  };

  // Copy QA Diagnostic Report to Clipboard
  const handleCopyQaReport = () => {
    const report = {
      title: media?.title || "Video Stream",
      mediaId: media?._id || media?.id || "N/A",
      timestamp: new Date().toISOString(),
      resolution: `${qaStats.videoWidth}x${qaStats.videoHeight}`,
      streamType: streamUrl.includes(".m3u8") ? "HLS Adaptive Stream" : "Progressive MP4",
      streamUrl: streamUrl,
      activeQuality: selectedQuality === -1 ? `Auto (${activeLevelHeight || "ABR"})` : activeLevelHeight,
      availableQualities: qualityLevels.map((q) => `${q.height} (${q.bitrate || "var"} kbps)`),
      currentTimeFormatted: formatTime(currentTime),
      durationFormatted: formatTime(duration),
      forwardBufferSeconds: qaStats.forwardBuffer,
      droppedFrames: qaStats.droppedFrames,
      totalFrames: qaStats.totalFrames,
      playbackSpeed: `${playbackSpeed}x`,
      volume: `${Math.round(volume * 100)}%`,
      subtitlesEnabled: subtitlesEnabled,
      lyricsLinesCount: lyricLines.length,
      userAgent: navigator.userAgent,
    };
    navigator.clipboard.writeText(JSON.stringify(report, null, 2));
    setQaReportCopied(true);
    setTimeout(() => setQaReportCopied(false), 2500);
  };

  // Seek on lyric line click
  const handleLyricClick = (seekTime) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = seekTime;
    setCurrentTime(seekTime);
  };

  // Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Avoid capturing hotkeys when typing in inputs
      if (["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;

      switch (e.key.toLowerCase()) {
        case " ":
        case "k":
          e.preventDefault();
          togglePlayPause();
          break;
        case "arrowleft":
          e.preventDefault();
          skipSeconds(-5);
          break;
        case "arrowright":
          e.preventDefault();
          skipSeconds(5);
          break;
        case "j":
          skipSeconds(-10);
          break;
        case "l":
          skipSeconds(10);
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFullScreen();
          break;
        case "c":
          toggleSubtitles();
          break;
        case "q":
          setShowQaOverlay((prev) => !prev);
          break;
        case "y":
          if (lyricLines.length > 0) setShowLyrics((prev) => !prev);
          break;
        case "arrowup":
          e.preventDefault();
          handleVolumeChange(volume + 0.1);
          break;
        case "arrowdown":
          e.preventDefault();
          handleVolumeChange(volume - 0.1);
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, volume, isMuted, duration, lyricLines]);

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const bufferedPercent = duration > 0 ? (bufferedTime / duration) * 100 : 0;

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full aspect-video bg-black rounded-2xl overflow-hidden select-none group border border-gray-800 shadow-2xl ${
        isFullScreen ? "rounded-none h-screen w-screen border-none" : ""
      }`}
    >
      {/* HTML5 Video Tag */}
      <video
        ref={videoRef}
        playsInline
        poster={media?.thumbnailUrl || ""}
        onClick={togglePlayPause}
        className="w-full h-full object-contain cursor-pointer"
      >
        {captionsUrl && (
          <track
            kind="subtitles"
            src={captionsUrl}
            srcLang={media?.language || "en"}
            label={media?.language ? `${media.language.toUpperCase()} (CC)` : "English (CC)"}
            default={subtitlesEnabled}
          />
        )}
      </video>

      {/* Big Center Play Button when Paused */}
      {!isPlaying && !isBuffering && !playbackError && (
        <div
          onClick={togglePlayPause}
          className="absolute inset-0 flex items-center justify-center cursor-pointer z-10 bg-black/25 hover:bg-black/10 transition-colors group/centerplay"
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[#FF725E] text-white flex items-center justify-center shadow-2xl shadow-[#FF725E]/60 transform group-hover/centerplay:scale-110 active:scale-95 transition-all">
            <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" />
          </div>
        </div>
      )}

      {/* Center Animated Play/Pause/Skip Ripple */}
      {centerRipple && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-black/70 backdrop-blur-md border border-white/20 flex items-center justify-center text-[#FF725E] shadow-2xl animate-scaleUp">
            {centerRipple === "play" && <Play className="w-8 h-8 sm:w-10 sm:h-10 fill-current ml-1" />}
            {centerRipple === "pause" && <Pause className="w-8 h-8 sm:w-10 sm:h-10 fill-current" />}
            {centerRipple === "skip-back" && (
              <div className="flex flex-col items-center">
                <RotateCcw className="w-7 h-7" />
                <span className="text-[10px] font-bold mt-0.5">-10s</span>
              </div>
            )}
            {centerRipple === "skip-forward" && (
              <div className="flex flex-col items-center">
                <RotateCw className="w-7 h-7" />
                <span className="text-[10px] font-bold mt-0.5">+10s</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Buffering Spinner */}
      {isBuffering && !playbackError && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20 bg-black/30 backdrop-blur-[2px]">
          <div className="flex flex-col items-center gap-2">
            <RefreshCw className="w-10 h-10 text-[#FF725E] animate-spin" />
            <span className="text-xs font-semibold text-white tracking-wider uppercase font-lexend">Buffering</span>
          </div>
        </div>
      )}

      {/* Playback Error Overlay */}
      {playbackError && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/90 p-6 z-30 text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-3 shadow-lg shadow-rose-950/40">
            <AlertCircle className="w-7 h-7" />
          </div>
          <h4 className="text-base font-bold text-white mb-1">Playback Error</h4>
          <p className="text-xs text-gray-400 max-w-sm mb-4 leading-relaxed">{playbackError}</p>
          <button
            onClick={() => {
              if (videoRef.current) {
                videoRef.current.load();
                videoRef.current.play().catch(() => {});
              }
            }}
            className="px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-md shadow-[#FF725E]/20"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Retry Stream</span>
          </button>
        </div>
      )}

      {/* Top Header Overlay (Title & Quality Badge) */}
      <div
        className={`absolute top-0 left-0 right-0 p-4 sm:p-5 bg-gradient-to-b from-black/80 via-black/40 to-transparent flex items-center justify-between pointer-events-none z-20 transition-opacity duration-300 ${
          showControls ? "opacity-100" : "opacity-0"
        }`}
      >
        <div className="flex items-center gap-3 truncate pr-4">
          <h4 className="text-sm sm:text-base font-bold font-lexend text-white truncate drop-shadow-md">
            {media?.title || "Video Playback"}
          </h4>
          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/90 border border-white/20 backdrop-blur-md font-semibold tracking-wider uppercase flex items-center gap-1 flex-shrink-0">
            <Sparkles className="w-3 h-3 text-[#FF725E]" />
            <span>{media?.transcodingStatus === "completed" ? "1080p HD" : "Source Stream"}</span>
          </span>
        </div>
      </div>

      {/* Bottom Controls Overlay */}
      <div
        className={`absolute bottom-0 left-0 right-0 px-3 sm:px-5 pb-3 sm:pb-4 pt-8 bg-gradient-to-t from-black/95 via-black/70 to-transparent z-20 transition-opacity duration-300 flex flex-col gap-2.5 ${
          showControls ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        {/* Scrubber Progress Bar */}
        <div
          ref={progressBarRef}
          onClick={handleSeek}
          onMouseMove={handleProgressHover}
          onMouseLeave={() => setHoverTime(null)}
          className="relative h-2 group/scrub flex items-center cursor-pointer py-2"
        >
          {/* Hover Time Tooltip */}
          {hoverTime !== null && (
            <div
              style={{ left: `${hoverPosition}%` }}
              className="absolute -top-7 -translate-x-1/2 px-2 py-0.5 rounded bg-gray-900 border border-gray-700 text-[10px] font-mono text-white pointer-events-none shadow-lg shadow-black/80 whitespace-nowrap"
            >
              {formatTime(hoverTime)}
            </div>
          )}

          {/* Background Track */}
          <div className="w-full h-1 sm:h-1.5 bg-white/20 rounded-full overflow-hidden relative group-hover/scrub:h-2 transition-all">
            {/* Buffered Bar */}
            <div
              style={{ width: `${bufferedPercent}%` }}
              className="absolute top-0 bottom-0 left-0 bg-white/30 rounded-full transition-all duration-200"
            />
            {/* Played Progress Bar */}
            <div
              style={{ width: `${progressPercent}%` }}
              className="absolute top-0 bottom-0 left-0 bg-gradient-to-r from-[#FF725E] to-[#ff8c7a] rounded-full shadow-lg shadow-[#FF725E]/50"
            />
          </div>

          {/* Draggable Thumb */}
          <div
            style={{ left: `${progressPercent}%` }}
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3.5 h-3.5 rounded-full bg-white border-2 border-[#FF725E] shadow-md shadow-black/80 opacity-0 group-hover/scrub:opacity-100 transition-opacity transform group-hover/scrub:scale-110"
          />
        </div>

        {/* Buttons Row */}
        <div className="flex items-center justify-between text-white text-xs sm:text-sm">
          {/* Left Controls: Play, Skips, Time, Volume */}
          <div className="flex items-center gap-2 sm:gap-4">
            {/* Play / Pause Button */}
            <button
              onClick={togglePlayPause}
              className="p-1.5 sm:p-2 rounded-xl text-white hover:text-[#FF725E] hover:bg-white/10 transition-colors"
              title={isPlaying ? "Pause (Space/K)" : "Play (Space/K)"}
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>

            {/* Skip -10s */}
            <button
              onClick={() => skipSeconds(-10)}
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Rewind 10s (J / Left)"
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Skip +10s */}
            <button
              onClick={() => skipSeconds(10)}
              className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Fast Forward 10s (L / Right)"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            {/* Volume Control */}
            <div className="flex items-center gap-1.5 group/vol">
              <button
                onClick={toggleMute}
                className="p-1.5 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
                title="Mute / Unmute (M)"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="w-4 h-4 text-rose-400" />
                ) : volume < 0.5 ? (
                  <Volume1 className="w-4 h-4" />
                ) : (
                  <Volume2 className="w-4 h-4" />
                )}
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={isMuted ? 0 : volume}
                onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                className="w-14 sm:w-20 h-1 bg-white/20 rounded-lg appearance-none cursor-pointer accent-[#FF725E] opacity-70 group-hover/vol:opacity-100 transition-opacity"
                title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
              />
            </div>

            {/* Timestamp */}
            <div className="text-gray-300 text-[11px] sm:text-xs font-mono font-medium ml-1">
              <span>{formatTime(currentTime)}</span>
              <span className="text-gray-500 mx-1">/</span>
              <span className="text-gray-400">{formatTime(duration)}</span>
            </div>
          </div>

          {/* Right Controls: CC, Speed, PiP, Fullscreen */}
          <div className="flex items-center gap-1.5 sm:gap-2 relative">
            {/* Karaoke Lyrics Button */}
            {lyricLines.length > 0 && (
              <button
                onClick={() => setShowLyrics((prev) => !prev)}
                className={`p-1.5 rounded-lg text-xs font-medium transition-colors border flex items-center gap-1 ${
                  showLyrics
                    ? "bg-[#FF725E] text-white border-[#FF725E] shadow-sm shadow-[#FF725E]/40"
                    : "bg-black/40 text-gray-300 border-gray-700 hover:text-white hover:border-gray-500"
                }`}
                title="Synchronized Karaoke Lyrics (Y to toggle)"
              >
                <Mic2 className="w-3.5 h-3.5" />
                <span className="hidden sm:inline text-[11px]">Lyrics</span>
              </button>
            )}

            {/* Technical Ingest QA Inspector Button */}
            <button
              onClick={() => setShowQaOverlay((prev) => !prev)}
              className={`p-1.5 rounded-lg text-xs font-medium transition-colors border flex items-center gap-1 ${
                showQaOverlay
                  ? "bg-emerald-500 text-white border-emerald-500 shadow-sm shadow-emerald-500/40"
                  : "bg-black/40 text-gray-300 border-gray-700 hover:text-white hover:border-gray-500"
              }`}
              title="Technical Ingest QA Inspector (Q to toggle)"
            >
              <Activity className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline text-[11px]">QA</span>
            </button>

            {/* Multi-Resolution Quality Switcher */}
            <div className="relative">
              <button
                onClick={() => setShowQualityMenu((prev) => !prev)}
                className="px-2 py-1 rounded-lg text-xs font-mono font-semibold text-gray-300 hover:text-white hover:bg-white/10 transition-colors border border-white/10 flex items-center gap-1"
                title="Stream Quality / Resolution"
              >
                <Sliders className="w-3 h-3 text-[#FF725E]" />
                <span>
                  {selectedQuality === -1
                    ? activeLevelHeight
                      ? `Auto (${activeLevelHeight})`
                      : "Auto"
                    : activeLevelHeight || `${selectedQuality}p`}
                </span>
              </button>

              {showQualityMenu && (
                <div className="absolute bottom-full right-0 mb-2 py-1.5 w-36 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl backdrop-blur-md z-30 flex flex-col">
                  <div className="px-3 py-1 text-[10px] uppercase font-bold text-gray-400 border-b border-gray-800">
                    Resolution
                  </div>
                  <button
                    onClick={() => handleQualitySelect(-1)}
                    className={`px-3 py-1.5 text-left text-xs font-mono flex items-center justify-between transition-colors ${
                      selectedQuality === -1
                        ? "bg-[#FF725E]/20 text-[#FF725E] font-bold"
                        : "text-gray-300 hover:bg-gray-800 hover:text-white"
                    }`}
                  >
                    <span>Auto (ABR)</span>
                    {selectedQuality === -1 && <Check className="w-3 h-3 text-[#FF725E]" />}
                  </button>

                  {qualityLevels.map((lvl) => (
                    <button
                      key={lvl.index}
                      onClick={() => handleQualitySelect(lvl.index)}
                      className={`px-3 py-1.5 text-left text-xs font-mono flex items-center justify-between transition-colors ${
                        selectedQuality === lvl.index
                          ? "bg-[#FF725E]/20 text-[#FF725E] font-bold"
                          : "text-gray-300 hover:bg-gray-800 hover:text-white"
                      }`}
                    >
                      <div className="flex flex-col">
                        <span>{lvl.height}</span>
                        {lvl.bitrate && <span className="text-[9px] text-gray-400">{lvl.bitrate} kbps</span>}
                      </div>
                      {selectedQuality === lvl.index && <Check className="w-3 h-3 text-[#FF725E]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Closed Captions Button */}
            {captionsUrl && (
              <button
                onClick={toggleSubtitles}
                className={`px-2 py-0.5 rounded text-[11px] font-bold font-mono transition-colors border ${
                  subtitlesEnabled
                    ? "bg-[#FF725E] text-white border-[#FF725E] shadow-sm shadow-[#FF725E]/40"
                    : "bg-black/40 text-gray-400 border-gray-600 hover:text-white hover:border-gray-400"
                }`}
                title={subtitlesEnabled ? "Subtitles: ON (C to toggle)" : "Subtitles: OFF (C to toggle)"}
              >
                CC
              </button>
            )}

            {/* Playback Speed Menu */}
            <div className="relative">
              <button
                onClick={() => setShowSpeedMenu((prev) => !prev)}
                className="px-2 py-1 rounded-lg text-xs font-mono font-semibold text-gray-300 hover:text-white hover:bg-white/10 transition-colors border border-white/10 flex items-center gap-1"
                title="Playback Speed"
              >
                <span>{playbackSpeed}x</span>
              </button>

              {showSpeedMenu && (
                <div className="absolute bottom-full right-0 mb-2 py-1.5 w-24 bg-gray-900 border border-gray-700 rounded-xl shadow-2xl backdrop-blur-md z-30 flex flex-col">
                  {[0.5, 0.75, 1, 1.25, 1.5, 2].map((s) => (
                    <button
                      key={s}
                      onClick={() => handleSpeedSelect(s)}
                      className={`px-3 py-1 text-left text-xs font-mono transition-colors ${
                        playbackSpeed === s
                          ? "bg-[#FF725E]/20 text-[#FF725E] font-bold"
                          : "text-gray-300 hover:bg-gray-800 hover:text-white"
                      }`}
                    >
                      {s === 1 ? "1.0x (Norm)" : `${s}x`}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Picture in Picture */}
            <button
              onClick={togglePiP}
              className="p-1.5 sm:p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Picture in Picture"
            >
              <PictureInPicture className="w-4 h-4" />
            </button>

            {/* Fullscreen Button */}
            <button
              onClick={toggleFullScreen}
              className="p-1.5 sm:p-2 rounded-lg text-gray-300 hover:text-white hover:bg-white/10 transition-colors"
              title="Fullscreen (F)"
            >
              {isFullScreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Synchronized Karaoke Lyrics Side Drawer Overlay (Apple Music / Spotify Style) */}
      {showLyrics && (
        <div className="absolute top-0 right-0 bottom-0 w-full sm:w-80 md:w-96 bg-black/90 backdrop-blur-xl border-l border-white/15 z-30 flex flex-col shadow-2xl animate-fadeIn">
          {/* Drawer Header */}
          <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between bg-black/50">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-[#FF725E]/20 border border-[#FF725E]/40 text-[#FF725E] flex items-center justify-center">
                <Mic2 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-bold text-white font-lexend">Karaoke Lyrics</h4>
                <p className="text-[10px] text-gray-400">
                  {lyricLines.length} synchronized lines • Click line to seek
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowLyrics(false)}
              className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors"
              title="Close Lyrics (Y)"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Scrollable Lyric Lines */}
          <div
            ref={lyricsContainerRef}
            className="flex-1 overflow-y-auto p-4 space-y-3 scroll-smooth"
          >
            {lyricLines.map((line, idx) => {
              const isActive = idx === activeLyricIndex;
              const isPast = idx < activeLyricIndex;
              return (
                <div
                  key={idx}
                  ref={isActive ? activeLyricRef : null}
                  onClick={() => handleLyricClick(line.time)}
                  className={`cursor-pointer transition-all duration-300 rounded-xl p-3 select-none ${
                    isActive
                      ? "bg-[#FF725E]/25 text-white font-bold border-l-4 border-[#FF725E] shadow-xl shadow-[#FF725E]/20 scale-[1.02] pl-3.5"
                      : isPast
                      ? "text-gray-300 hover:text-white hover:bg-white/5 opacity-85"
                      : "text-gray-500 hover:text-gray-200 hover:bg-white/5 opacity-60"
                  }`}
                >
                  <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                    <span className={isActive ? "text-[#FF725E] font-semibold" : "text-gray-500"}>
                      {formatTime(line.time)}
                    </span>
                    {isActive && (
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#FF725E] text-white font-bold uppercase tracking-wider">
                        Active Line
                      </span>
                    )}
                  </div>
                  <p className={`text-xs sm:text-sm leading-relaxed ${isActive ? "text-white font-semibold drop-shadow" : ""}`}>
                    {line.text}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Technical Ingest QA Inspector Modal Overlay (Stats for Nerds) */}
      {showQaOverlay && (
        <div className="absolute inset-0 bg-black/85 backdrop-blur-md z-40 flex items-center justify-center p-4 animate-fadeIn">
          <div className="w-full max-w-lg bg-gray-950 border border-gray-800 rounded-2xl shadow-2xl p-5 text-xs font-mono text-gray-300">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-bold text-white text-sm font-lexend">Technical Ingest QA & Stream Inspector</span>
              </div>
              <button
                onClick={() => setShowQaOverlay(false)}
                className="p-1 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800"
                title="Close (Q)"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 my-4">
              <div className="p-2.5 rounded-xl bg-gray-900 border border-gray-800">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Resolution</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {qaStats.videoWidth && qaStats.videoHeight
                    ? `${qaStats.videoWidth} × ${qaStats.videoHeight}`
                    : activeLevelHeight || "Auto"}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gray-900 border border-gray-800">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Forward Buffer</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    parseFloat(qaStats.forwardBuffer) > 5
                      ? "text-emerald-400"
                      : parseFloat(qaStats.forwardBuffer) > 2
                      ? "text-amber-400"
                      : "text-rose-400"
                  }`}
                >
                  {qaStats.forwardBuffer}s ahead
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gray-900 border border-gray-800">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Frame Metrics</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {qaStats.totalFrames ? `${qaStats.droppedFrames} dropped / ${qaStats.totalFrames}` : "Hardware Decoded"}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gray-900 border border-gray-800">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Bitrate / Bandwidth</div>
                <div className="text-sm font-bold text-white mt-0.5">
                  {qaStats.bandwidthKbps ? `${qaStats.bandwidthKbps} kbps` : "Adaptive Multi-Rate"}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gray-900 border border-gray-800">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Stream Protocol</div>
                <div className="text-xs font-semibold text-gray-200 mt-0.5 truncate">
                  {streamUrl.includes(".m3u8") ? "HLS (RFC 8216) / fMP4" : "Progressive MP4 AVC"}
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-gray-900 border border-gray-800">
                <div className="text-[10px] text-gray-400 uppercase tracking-wider">Ingest State</div>
                <div className="text-xs font-semibold text-emerald-400 mt-0.5 capitalize">
                  {media?.transcodingStatus || "Verified Master"}
                </div>
              </div>
            </div>

            {/* Source Stream URI */}
            <div className="p-2.5 rounded-xl bg-gray-900/80 border border-gray-800/80 mb-4">
              <div className="text-[10px] text-gray-400 uppercase tracking-wider mb-1">Source Stream URI</div>
              <p className="text-[11px] text-gray-300 break-all line-clamp-2 select-all font-mono">
                {streamUrl}
              </p>
            </div>

            {/* Footer Action */}
            <div className="flex items-center justify-between pt-2 border-t border-gray-800">
              <span className="text-[10px] text-gray-500">Hotkey: [Q] to toggle inspector</span>
              <button
                onClick={handleCopyQaReport}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold text-xs transition-colors shadow-lg shadow-[#FF725E]/20"
              >
                {qaReportCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Report Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy QA Diagnostics</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}