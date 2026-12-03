import React from 'react';
import { Save, RotateCcw } from 'lucide-react';

export function ToggleSwitch({ checked, onChange, label, description, activeLabel = 'On', inactiveLabel = 'Off' }) {
  return (
    <div className="flex items-start justify-between gap-4 p-4 rounded-xl bg-[#0B0E14] border border-gray-800/90 hover:border-gray-700/80 transition-colors">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-white">{label}</span>
          <span
            className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
              checked
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : 'bg-gray-800 text-gray-400 border border-gray-700'
            }`}
          >
            {checked ? activeLabel : inactiveLabel}
          </span>
        </div>
        {description && <p className="text-xs text-gray-400 mt-1 leading-relaxed">{description}</p>}
      </div>

      <button
        type="button"
        role="switch"
        aria-checked={Boolean(checked)}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none ${
          checked ? 'bg-[#FF725E]' : 'bg-gray-700'
        }`}
      >
        <span
          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );
}

export function SectionCard({ icon: Icon, iconTone = 'coral', title, subtitle, badge, children }) {
  const toneMap = {
    coral: 'bg-[#FF725E]/10 border-[#FF725E]/25 text-[#FF725E]',
    emerald: 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400',
    amber: 'bg-amber-500/10 border-amber-500/25 text-amber-400',
    rose: 'bg-rose-500/10 border-rose-500/25 text-rose-400',
    blue: 'bg-sky-500/10 border-sky-500/25 text-sky-400',
    purple: 'bg-indigo-500/10 border-indigo-500/25 text-indigo-400',
  };

  return (
    <div className="bg-[#11151E] border border-gray-800/90 rounded-2xl p-5 sm:p-6 space-y-5 shadow-lg">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-gray-800/80">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          {Icon && (
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${
                toneMap[iconTone] || toneMap.coral
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <h2 className="text-base font-bold font-lexend text-white">{title}</h2>
            {subtitle && <p className="text-xs text-gray-400 mt-1 leading-relaxed">{subtitle}</p>}
          </div>
        </div>
        {badge && <div className="shrink-0">{badge}</div>}
      </div>

      <div className="space-y-4">{children}</div>
    </div>
  );
}

export function FieldGroup({ label, hint, children }) {
  return (
    <div className="space-y-1.5 min-w-0">
      <label className="block text-xs font-semibold text-gray-200">{label}</label>
      {children}
      {hint && <p className="text-[11px] text-gray-500 leading-relaxed">{hint}</p>}
    </div>
  );
}

export function SaveStickyBar({ dirty, saving, onSave, onReset, label = 'Save Settings' }) {
  if (!dirty && !saving) return null;
  return (
    <div className="sticky bottom-4 z-30 mt-4">
      <div className="bg-[#161B26]/95 backdrop-blur-md border border-[#FF725E]/40 rounded-2xl px-5 py-3.5 shadow-2xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-2.5 h-2.5 rounded-full bg-[#FF725E] animate-pulse shrink-0" />
          <div>
            <p className="text-xs sm:text-sm font-semibold text-white">You have unsaved changes</p>
            <p className="text-[11px] text-gray-400 hidden sm:block">
              Save your updates to apply them immediately across the platform.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onReset && (
            <button
              type="button"
              disabled={saving}
              onClick={onReset}
              className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-gray-300 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Discard</span>
            </button>
          )}
          <button
            type="button"
            disabled={saving}
            onClick={onSave}
            className="px-5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white text-xs sm:text-sm font-semibold flex items-center gap-2 shadow-lg shadow-[#FF725E]/25 disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : label}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
