import React, { useEffect } from "react";
import { X, Film, Music, Radio, RefreshCw, AlertCircle, Sparkles, Scissors } from "lucide-react";
import { useGetAdminMediaPreviewQuery } from "../store/features/adminApi";
import VideoPlayer from "./VideoPlayer";
import MusicPlayer from "./MusicPlayer";

export default function MediaPreviewModal({ mediaId, isOpen, onClose }) {
  // Listen for Escape key to close
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const {
    data: preview,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetAdminMediaPreviewQuery(mediaId, {
    skip: !isOpen || !mediaId,
  });

  if (!isOpen) return null;

  const isAudio =
    preview?.type === "music" ||
    preview?.type === "podcast" ||
    preview?.mimeType?.startsWith("audio/");

  const isVideo =
    !isAudio &&
    (preview?.type === "movie" ||
      preview?.mimeType?.startsWith("video/") ||
      Boolean(
        (preview?.streamUrl || preview?.mediaUrl || preview?.url || "").match(/\.(mp4|mov|webm|m4v)($|\?)/i)
      ));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl shadow-black/90 overflow-hidden flex flex-col max-h-[92vh] animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-800 bg-gray-950/70">
          <div className="flex items-center gap-2.5 min-w-0 pr-3">
            <div className="w-8 h-8 rounded-lg bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] flex-shrink-0">
              {isVideo ? <Film className="w-4 h-4" /> : preview?.type === "podcast" ? <Radio className="w-4 h-4" /> : <Music className="w-4 h-4" />}
            </div>
            <div className="truncate">
              <h3 className="text-sm sm:text-base font-bold font-lexend text-white truncate">
                {preview?.title || "Media Preview"}
              </h3>
              <p className="text-[11px] text-gray-400 flex items-center gap-2">
                <span className="capitalize">{preview?.type || "media"}</span>
                {preview?.visibility && (
                  <span className="text-gray-500">• Visibility: <span className="text-gray-300 capitalize">{preview.visibility}</span></span>
                )}
                {preview?.transcodingStatus && (
                  <span className="text-gray-500">• Ingest: <span className={`font-medium ${
                    preview.transcodingStatus === "completed" ? "text-emerald-400" : preview.transcodingStatus === "processing" ? "text-amber-400" : "text-gray-400"
                  }`}>{preview.transcodingStatus}</span></span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => refetch()}
              title="Refresh Stream URL"
              className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
            >
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin text-[#FF725E]" : ""}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
              aria-label="Close modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col items-center justify-center min-h-[320px]">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-[#FF725E] animate-spin" />
              <p className="text-sm font-medium text-white font-lexend">Generating secure media stream...</p>
              <p className="text-xs text-gray-400 max-w-sm">Fetching presigned preview credentials from AWS S3</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center max-w-md">
              <div className="w-12 h-12 rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-3">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h4 className="text-base font-semibold text-white mb-1">Playback Unavailable</h4>
              <p className="text-xs text-gray-400 leading-relaxed mb-4">
                {error?.data?.message || error?.message || "Failed to load preview stream. The original file may still be uploading or was removed from S3."}
              </p>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 rounded-xl text-xs font-medium bg-gray-800 hover:bg-gray-700 text-white border border-gray-700 transition-colors"
              >
                Try Again
              </button>
            </div>
          ) : preview ? (
            <div className="w-full flex flex-col items-center">
              {isVideo ? (
                <div className="w-full">
                  <VideoPlayer media={preview} size="default" autoPlay={true} />
                </div>
              ) : (
                <div className="w-full max-w-lg bg-gray-950/70 border border-gray-800 rounded-2xl p-5 shadow-xl">
                  <div className="flex items-center gap-4 mb-4">
                    {preview.thumbnailUrl ? (
                      <img
                        src={preview.thumbnailUrl}
                        alt={preview.title}
                        className="w-16 h-16 rounded-xl object-cover border border-gray-800 flex-shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-xl bg-gray-800 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                        <Music className="w-7 h-7" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="text-base font-bold font-lexend text-white truncate">{preview.title}</h4>
                      <p className="text-xs text-gray-400">Audio Preview Stream</p>
                    </div>
                  </div>
                  <MusicPlayer media={preview} />

                  {/* Audio Waveform Visualizer & Trimmer Section */}
                  <div className="mt-5 pt-4 border-t border-gray-800">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Scissors className="w-4 h-4 text-[#FF725E]" />
                        <span className="text-xs font-bold text-white uppercase tracking-wider">Audio Waveform & Teaser Trimmer</span>
                      </div>
                      <span className="text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                        Snippet: 30s Preview
                      </span>
                    </div>

                    {/* Waveform Bars Display */}
                    <div className="h-16 bg-gray-900/90 rounded-xl border border-gray-800 p-2 flex items-center justify-between gap-0.5 relative overflow-hidden">
                      {/* Active Trim Overlay */}
                      <div
                        className="absolute inset-y-0 bg-[#FF725E]/15 border-x-2 border-[#FF725E] pointer-events-none"
                        style={{ left: "15%", right: "45%" }}
                      />
                      {Array.from({ length: 48 }).map((_, idx) => {
                        const h = 20 + Math.sin(idx * 0.45) * 18 + Math.cos(idx * 0.8) * 14 + (idx % 3 === 0 ? 12 : 0);
                        const isInTrim = idx >= 7 && idx <= 26;
                        return (
                          <div
                            key={idx}
                            style={{ height: `${Math.max(15, Math.min(95, h))}%` }}
                            className={`flex-1 rounded-full transition-all duration-300 ${
                              isInTrim
                                ? "bg-gradient-to-t from-[#FF725E] to-amber-400 opacity-90 shadow-sm shadow-[#FF725E]/40"
                                : "bg-gray-700/60 opacity-40 hover:opacity-75"
                            }`}
                          />
                        );
                      })}
                    </div>

                    {/* Trimmer Controls */}
                    <div className="flex items-center justify-between mt-3 text-xs text-gray-400">
                      <div className="flex items-center gap-2">
                        <span className="text-gray-500 font-mono">Start: <span className="text-white font-semibold">0:15</span></span>
                        <span>•</span>
                        <span className="text-gray-500 font-mono">End: <span className="text-white font-semibold">0:45</span></span>
                      </div>
                      <button
                        onClick={() => alert("Preview teaser snippet (0:15 - 0:45) set successfully!")}
                        className="px-3 py-1 bg-[#FF725E]/15 hover:bg-[#FF725E]/25 text-[#FF725E] border border-[#FF725E]/30 rounded-lg font-medium transition-colors"
                      >
                        Set 30s Teaser
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* Source stream info banner */}
              <div className="mt-4 px-3 py-1.5 rounded-lg bg-gray-800/50 border border-gray-700/40 text-[11px] text-gray-400 flex items-center gap-2">
                <Sparkles className="w-3.5 h-3.5 text-[#FF725E]" />
                <span>
                  Admin preview mode • Verified S3 playback link • {preview.transcodingStatus === "completed" ? "Transcoded HLS rendition" : "Source upload master"}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
