import { useRef, useState } from "react";
import { toast } from "react-toastify";
import { Mic2, UploadCloud, CheckCircle2, Clock, X } from "lucide-react";

const SAMPLE_LRC =
  "[00:04.50]Instrumental Intro\n[00:12.00]Welcome to the rhythm and groove\n[00:18.50]Feel the energy start to move\n[00:25.00]Turn the volume up high tonight\n[00:32.40]Everything is gonna be alright";

const LRC_TIMESTAMP_REGEX = /\[\d{1,3}:[0-5]\d(?:[.:]\d{1,3})?\]/g;

/**
 * Reusable LRC / plain-text lyrics editor with .lrc / .txt file upload support.
 */
export default function LyricsEditor({ value = "", onChange, disabled = false }) {
  const fileInputRef = useRef(null);
  const [loadedFileName, setLoadedFileName] = useState("");

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!/\.(lrc|txt)$/i.test(file.name) && file.type && !file.type.startsWith("text/")) {
      toast.error("Please select a .lrc or .txt lyrics file.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    if (file.size > 200 * 1024) {
      toast.error("Lyrics file must be under 200 KB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === "string" ? reader.result.replace(/^\uFEFF/, "") : "";
      if (content.length > 200000) {
        toast.error("Lyrics must be under 200,000 characters.");
        return;
      }
      onChange(content);
      setLoadedFileName(file.name);
      const count = (content.match(LRC_TIMESTAMP_REGEX) || []).length;
      toast.success(
        count > 0
          ? `Loaded "${file.name}" (${count} synced timestamps).`
          : `Loaded "${file.name}" as plain-text lyrics.`
      );
    };
    reader.onerror = () => {
      toast.error("Could not read the selected lyrics file.");
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const timestampCount = (value.match(LRC_TIMESTAMP_REGEX) || []).length;
  const lineCount = value ? value.split(/\r?\n/).filter(Boolean).length : 0;

  return (
    <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center">
            <Mic2 className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs sm:text-sm font-bold text-white font-lexend">
              Synchronized Karaoke Lyrics (.LRC / .TXT)
            </h3>
            <p className="text-[11px] text-gray-400">
              Upload a .lrc / .txt file or paste timed lines for real-time synced lyrics in the app.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".lrc,.txt,text/plain"
            onChange={handleFileSelect}
            disabled={disabled}
            className="hidden"
          />
          <button
            type="button"
            disabled={disabled}
            onClick={() => fileInputRef.current?.click()}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#FF725E]/15 text-[#FF725E] border border-[#FF725E]/30 hover:bg-[#FF725E]/25 transition-colors flex items-center gap-1.5 disabled:opacity-50"
          >
            <UploadCloud className="w-3.5 h-3.5" />
            <span>Upload .LRC / .TXT</span>
          </button>

          {!value && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setLoadedFileName("");
                onChange(SAMPLE_LRC);
              }}
              className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-gray-800 text-gray-200 border border-gray-700 hover:bg-gray-700 transition-colors disabled:opacity-50"
            >
              Insert Sample LRC
            </button>
          )}

          {value && (
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                setLoadedFileName("");
                onChange("");
              }}
              className="px-2 py-1 rounded-lg text-[11px] font-medium bg-gray-800 text-gray-300 hover:text-rose-400 transition-colors flex items-center gap-1 disabled:opacity-50"
              title="Clear lyrics"
            >
              <X className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {loadedFileName && (
        <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 rounded-lg px-3 py-1.5 flex items-center justify-between">
          <span>Loaded file: <strong>{loadedFileName}</strong></span>
        </div>
      )}

      <textarea
        rows={5}
        disabled={disabled}
        placeholder="[00:12.50] First verse lyric line&#10;[00:18.20] Second verse lyric line&#10;[00:24.00] Chorus line here"
        value={value}
        onChange={(e) => {
          setLoadedFileName("");
          onChange(e.target.value);
        }}
        className="w-full bg-gray-950 border border-gray-700/80 rounded-xl px-3.5 py-2.5 text-xs font-mono text-gray-200 placeholder-gray-600 focus:outline-none focus:border-[#FF725E] leading-relaxed"
      />

      {value ? (
        <div className="flex items-center justify-between text-[11px] px-3 py-2 rounded-lg bg-gray-950 border border-gray-800">
          <div className="flex items-center gap-1.5 text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{timestampCount} synced timestamps detected</span>
          </div>
          <span className="text-gray-500 font-mono">{lineCount} total lines</span>
        </div>
      ) : (
        <p className="text-[11px] text-gray-500 flex items-center gap-1">
          <Clock className="w-3 h-3 text-gray-400" />
          <span>
            Format: Standard LRC timestamps like <code className="text-gray-300">[01:23.45]</code> or plain text lyrics.
          </span>
        </p>
      )}
    </div>
  );
}
