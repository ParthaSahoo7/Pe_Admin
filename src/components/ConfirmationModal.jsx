import React, { useEffect } from "react";
import { Trash2, AlertTriangle, AlertCircle, X, RefreshCw } from "lucide-react";

export default function ConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title = "Confirm Action",
  message = "Are you sure you want to proceed with this action?",
  itemName = "",
  confirmText = "Delete",
  cancelText = "Cancel",
  variant = "danger", // 'danger' | 'warning' | 'info'
  isLoading = false,
  showInput = false,
  inputLabel = "",
  inputPlaceholder = "",
  inputValue = "",
  onInputChange = () => {},
  inputRequired = false,
}) {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && isOpen && !isLoading) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, isLoading, onClose]);

  if (!isOpen) return null;

  const isDanger = variant === "danger";
  const isWarning = variant === "warning";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isLoading) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-md bg-gradient-to-b from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-6 shadow-2xl shadow-black/80 transform transition-all animate-scaleUp">
        {/* Close Button */}
        {!isLoading && (
          <button
            onClick={onClose}
            className="absolute top-4 right-4 text-gray-400 hover:text-white p-1 rounded-lg hover:bg-gray-800 transition-colors"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        )}

        <div className="flex flex-col items-center text-center">
          {/* Variant Icon */}
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center mb-4 border ${
              isDanger
                ? "bg-rose-500/15 border-rose-500/30 text-rose-400 shadow-lg shadow-rose-950/40"
                : isWarning
                ? "bg-amber-500/15 border-amber-500/30 text-amber-300 shadow-lg shadow-amber-950/40"
                : "bg-[#FF725E]/15 border-[#FF725E]/30 text-[#FF725E] shadow-lg shadow-[#FF725E]/10"
            }`}
          >
            {isDanger ? (
              <Trash2 className="w-7 h-7" />
            ) : isWarning ? (
              <AlertTriangle className="w-7 h-7" />
            ) : (
              <AlertCircle className="w-7 h-7" />
            )}
          </div>

          {/* Title */}
          <h3 className="text-lg sm:text-xl font-bold font-lexend text-white mb-2">
            {title}
          </h3>

          {/* Target Item Name (if provided) */}
          {itemName && (
            <div className="mb-3 px-3 py-1 rounded-lg bg-gray-800/80 border border-gray-700/60 max-w-full">
              <p className="text-xs sm:text-sm font-medium text-gray-200 truncate">
                &ldquo;{itemName}&rdquo;
              </p>
            </div>
          )}

          {/* Warning Message */}
          <p className="text-xs sm:text-sm text-gray-400 leading-relaxed mb-4">
            {message}
          </p>

          {/* Optional Text Input / Reason Prompt */}
          {showInput && (
            <div className="w-full text-left mb-6">
              {inputLabel && (
                <label className="block text-xs font-semibold text-gray-300 mb-1.5 font-lexend">
                  {inputLabel} {inputRequired && <span className="text-rose-400">*</span>}
                </label>
              )}
              <textarea
                rows={3}
                value={inputValue}
                onChange={(e) => onInputChange(e.target.value)}
                placeholder={inputPlaceholder}
                disabled={isLoading}
                className="w-full bg-gray-950/90 border border-gray-700/80 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] focus:ring-1 focus:ring-[#FF725E] transition-colors resize-none"
                autoFocus
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 w-full">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="w-full sm:w-1/2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-medium bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors border border-gray-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {cancelText}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              disabled={isLoading || (showInput && inputRequired && !inputValue?.trim())}
              className={`w-full sm:w-1/2 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold text-white transition-all shadow-md flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                isDanger
                  ? "bg-rose-600 hover:bg-rose-500 shadow-rose-950/50"
                  : isWarning
                  ? "bg-amber-600 hover:bg-amber-500 shadow-amber-950/50"
                  : "bg-[#FF725E] hover:bg-[#ff5d46] shadow-[#FF725E]/20"
              }`}
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>{confirmText}</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
