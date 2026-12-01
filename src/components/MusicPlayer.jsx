import React, { useEffect, useRef, useState, useCallback } from "react";
import Hls from "hls.js";
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  AlertCircle,
  Music,
  Radio,
  Sparkles,
} from "lucide-react";

export default function MusicPlayer({ media }) {
  const audioRef = useRef(null);
  const hlsRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(85);
  const [isMuted, setIsMuted] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1.0);
  const [playbackError, setPlaybackError] = useState("");

  const streamUrl =
    media?.streamUrl || media?.mediaUrl || media?.url || media?.playbackUrl || "";

  // Initialize and attach stream
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !streamUrl) return;

    setPlaybackError("");
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(media?.duration || 0);

    audio.volume = isMuted ? 0 : volume / 100;
    audio.playbackRate = playbackSpeed;

    // Clean up previous HLS instance if any
    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls = streamUrl.includes(".m3u8");

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
      });
      hlsRef.current = hls;

      hls.loadSource(streamUrl);
      hls.attachMedia(audio);

      hls.on(Hls.Events.LEVEL_LOADED, (_, data) => {
        if (!data.details.live && data.details.totalduration) {
          setDuration(data.details.totalduration);
        }
      });

      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          console.error("HLS Fatal Error:", data);
          setPlaybackError("Audio stream error. Unable to decode audio.");
          setIsPlaying(false);
        }
      });
    } else {
      audio.src = streamUrl;
      audio.load();
    }

    // Native audio event listeners
    const onPlay = () => {
      setIsPlaying(true);
      setIsBuffering(false);
    };
    const onPause = () => setIsPlaying(false);
    const onWaiting = () => setIsBuffering(true);
    const onPlaying = () => {
      setIsPlaying(true);
      setIsBuffering(false);
    };
    const onLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setDuration(audio.duration);
      }
      setIsBuffering(false);
    };
    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };
    const onEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };
    const onError = (e) => {
      if (!audio.src || !streamUrl) return;
      console.warn("Audio playback issue:", audio.error);
      const code = audio.error?.code;
      let msg = "Could not play audio stream.";
      if (code === 2) msg = "Network error while loading audio.";
      else if (code === 3) msg = "Audio decoding error.";
      else if (code === 4) msg = "Audio format or stream not supported.";
      setPlaybackError(msg);
      setIsPlaying(false);
      setIsBuffering(false);
    };

    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);
    audio.addEventListener("waiting", onWaiting);
    audio.addEventListener("playing", onPlaying);
    audio.addEventListener("loadedmetadata", onLoadedMetadata);
    audio.addEventListener("timeupdate", onTimeUpdate);
    audio.addEventListener("ended", onEnded);
    audio.addEventListener("error", onError);

    return () => {
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("waiting", onWaiting);
      audio.removeEventListener("playing", onPlaying);
      audio.removeEventListener("loadedmetadata", onLoadedMetadata);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("error", onError);

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [streamUrl, media?.duration]);

  // Play/Pause toggle
  const togglePlayPause = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!streamUrl) {
      setPlaybackError("No valid audio stream available to play.");
      return;
    }

    if (isPlaying) {
      audio.pause();
    } else {
      setPlaybackError("");
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio play prevented or failed:", err);
          setPlaybackError("Playback could not be started. Check audio stream.");
          setIsPlaying(false);
        });
      }
    }
  }, [isPlaying, streamUrl]);

  // Seek
  const handleSeek = (e) => {
    const audio = audioRef.current;
    if (!audio || duration <= 0) return;
    const newPercent = parseFloat(e.target.value);
    const newTime = (newPercent / 100) * duration;
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Skip backwards 10s
  const handleSkipBack = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = Math.max(0, audio.currentTime - 10);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Skip forward 10s
  const handleSkipForward = () => {
    const audio = audioRef.current;
    if (!audio) return;
    const newTime = Math.min(duration || Infinity, audio.currentTime + 10);
    audio.currentTime = newTime;
    setCurrentTime(newTime);
  };

  // Volume
  const handleVolumeChange = (e) => {
    const audio = audioRef.current;
    const newVol = parseInt(e.target.value, 10);
    setVolume(newVol);
    if (newVol === 0) {
      setIsMuted(true);
      if (audio) audio.volume = 0;
    } else {
      setIsMuted(false);
      if (audio) audio.volume = newVol / 100;
    }
  };

  // Toggle Mute
  const toggleMute = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isMuted) {
      setIsMuted(false);
      audio.volume = (volume || 80) / 100;
    } else {
      setIsMuted(true);
      audio.volume = 0;
    }
  };

  // Playback Speed
  const handleSpeedChange = (speed) => {
    const audio = audioRef.current;
    setPlaybackSpeed(speed);
    if (audio) audio.playbackRate = speed;
  };

  const formatTime = (secs) => {
    if (!Number.isFinite(secs) || secs < 0) return "0:00";
    const total = Math.floor(secs);
    const hrs = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    if (hrs > 0) {
      return `${hrs}:${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
    }
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  const isPodcast = media?.type === "podcast";
  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;
  const lyricsLines = Array.isArray(media?.lyrics?.lines) ? media.lyrics.lines : [];
  const plainLyrics = typeof media?.lyrics?.text === "string" ? media.lyrics.text : "";
  const activeLyricIndex = lyricsLines.reduce(
    (acc, line, idx) => (line.time <= currentTime ? idx : acc),
    -1
  );

  return (
    <div className="w-full bg-gradient-to-b from-gray-950 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-4 sm:p-6 shadow-2xl relative overflow-hidden">
      {/* Background ambient glow */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-[#FF725E]/5 rounded-full blur-3xl pointer-events-none" />

      {/* Hidden audio element */}
      <audio ref={audioRef} preload="metadata" />

      {/* Top Media Info Header */}
      <div className="flex items-center gap-4 mb-5 relative z-10">
        <div className="relative group flex-shrink-0">
          {media?.thumbnailUrl ? (
            <img
              src={media.thumbnailUrl}
              alt={media?.title || "Track"}
              className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover border border-gray-800 shadow-lg"
            />
          ) : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-gray-800 border border-gray-700 flex items-center justify-center text-[#FF725E]">
              {isPodcast ? <Radio className="w-8 h-8" /> : <Music className="w-8 h-8" />}
            </div>
          )}

          {/* Overlay quick play button */}
          <button
            onClick={togglePlayPause}
            className="absolute inset-0 bg-black/40 hover:bg-black/20 rounded-2xl flex items-center justify-center text-white transition-opacity"
            title={isPlaying ? "Pause" : "Play"}
          >
            <div className="w-10 h-10 rounded-full bg-[#FF725E] hover:bg-[#ff5d46] flex items-center justify-center shadow-lg transition-transform hover:scale-110">
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-white" />
              ) : (
                <Play className="w-5 h-5 fill-white ml-0.5" />
              )}
            </div>
          </button>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold bg-[#FF725E]/15 text-[#FF725E] border border-[#FF725E]/30">
              {isPodcast ? "Podcast Audio" : "Music Track"}
            </span>
            {media?.genres?.length > 0 && (
              <span className="text-[10px] text-gray-400 truncate hidden sm:inline">
                {Array.isArray(media.genres) ? media.genres.join(" • ") : media.genres}
              </span>
            )}
          </div>
          <h3 className="text-base sm:text-lg font-bold font-lexend text-white truncate">
            {media?.title || "Audio Title"}
          </h3>
          <p className="text-xs text-gray-400 line-clamp-2 mt-0.5">
            {media?.description || "High-fidelity digital audio stream preview."}
          </p>

          {/* Sound Wave Animation when Playing */}
          <div className="flex items-end gap-1 mt-2 h-4">
            {[40, 70, 100, 55, 85, 45, 90, 60, 30, 80, 65, 95].map((h, idx) => (
              <span
                key={idx}
                className={`w-1 rounded-full transition-all duration-300 ${
                  isPlaying ? "bg-[#FF725E] animate-pulse" : "bg-gray-800"
                }`}
                style={{
                  height: isPlaying ? `${Math.max(20, (h * (idx % 2 === 0 ? 0.9 : 0.6)))}%` : "20%",
                  animationDelay: `${idx * 75}ms`,
                }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Error alert banner */}
      {playbackError && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-rose-400" />
          <span>{playbackError}</span>
        </div>
      )}

      {/* Progress Scrub Bar */}
      <div className="space-y-1.5 mb-4">
        <div className="relative group">
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={progressPercent}
            onChange={handleSeek}
            disabled={!duration}
            aria-label="Audio progress scrub bar"
            className="w-full h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-[#FF725E] transition-all group-hover:h-2"
          />
        </div>
        <div className="flex justify-between text-[11px] font-mono text-gray-400 px-0.5">
          <span>{formatTime(currentTime)}</span>
          <span className="flex items-center gap-1.5">
            {isBuffering && (
              <span className="text-[10px] text-amber-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
                Buffering
              </span>
            )}
            <span>{formatTime(duration)}</span>
          </span>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-800/80">
        {/* Playback Transport Buttons */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={handleSkipBack}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800/80 transition-colors"
            title="Rewind 10 seconds"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={togglePlayPause}
            className="w-11 h-11 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white flex items-center justify-center shadow-lg shadow-[#FF725E]/20 transition-all hover:scale-105 active:scale-95"
            title={isPlaying ? "Pause" : "Play"}
          >
            {isPlaying ? (
              <Pause className="w-5 h-5 fill-white" />
            ) : (
              <Play className="w-5 h-5 fill-white ml-0.5" />
            )}
          </button>

          <button
            onClick={handleSkipForward}
            className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800/80 transition-colors"
            title="Forward 10 seconds"
          >
            <RotateCw className="w-4 h-4" />
          </button>
        </div>

        {/* Volume & Speed Controls */}
        <div className="flex items-center gap-4">
          {/* Volume Control */}
          <div className="flex items-center gap-2">
            <button
              onClick={toggleMute}
              className="p-1.5 text-gray-400 hover:text-white transition-colors"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted || volume === 0 ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>
            <input
              type="range"
              min="0"
              max="100"
              value={isMuted ? 0 : volume}
              onChange={handleVolumeChange}
              aria-label="Volume slider"
              className="w-16 sm:w-20 h-1.5 bg-gray-800 rounded-lg appearance-none cursor-pointer accent-[#FF725E]"
            />
          </div>

          {/* Speed Selector */}
          <div className="flex items-center gap-1 bg-gray-800/80 border border-gray-700/60 rounded-lg p-0.5">
            {[1.0, 1.25, 1.5].map((spd) => (
              <button
                key={spd}
                onClick={() => handleSpeedChange(spd)}
                className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                  playbackSpeed === spd
                    ? "bg-[#FF725E] text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {spd}x
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Lyrics Preview (when present on track) */}
      {(lyricsLines.length > 0 || plainLyrics) && (
        <div className="mt-4 pt-3 border-t border-gray-800/80">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#FF725E]" />
              Lyrics Preview
            </span>
            <span className="text-[10px] text-gray-500">
              {lyricsLines.length > 0 ? `${lyricsLines.length} synced lines` : "Plain text"}
            </span>
          </div>
          <div className="max-h-36 overflow-y-auto bg-gray-950/80 border border-gray-800 rounded-xl p-3 space-y-1.5 text-xs">
            {lyricsLines.length > 0 ? (
              lyricsLines.map((line, idx) => (
                <button
                  key={`${line.time}-${idx}`}
                  type="button"
                  onClick={() => {
                    const audio = audioRef.current;
                    if (!audio) return;
                    audio.currentTime = line.time;
                    setCurrentTime(line.time);
                  }}
                  className={`block w-full text-left transition-colors ${
                    idx === activeLyricIndex
                      ? "text-[#FF725E] font-semibold"
                      : "text-gray-400 hover:text-gray-200"
                  }`}
                >
                  {line.text || "♪"}
                </button>
              ))
            ) : (
              <p className="text-gray-300 whitespace-pre-wrap">{plainLyrics}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}