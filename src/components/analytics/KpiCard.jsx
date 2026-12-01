import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

export default function KpiCard({
  title,
  value,
  subtext,
  delta,
  icon: Icon,
  accentClass = 'bg-blue-500/10 border-blue-500/20 text-blue-400',
  valueClass = 'text-white',
}) {
  const hasDelta = delta !== null && delta !== undefined && Number.isFinite(Number(delta));
  const isPositive = Number(delta) >= 0;

  return (
    <div className="min-w-0 overflow-hidden bg-gradient-to-br from-gray-900 to-gray-950 p-4 sm:p-5 rounded-2xl border border-gray-800 shadow-xl flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 mb-2 min-w-0">
        <span className="text-xs text-gray-400 font-medium font-lexend truncate">{title}</span>
        {Icon && (
          <div className={`w-8 h-8 rounded-lg border flex items-center justify-center flex-shrink-0 ${accentClass}`}>
            <Icon className="w-4 h-4" />
          </div>
        )}
      </div>

      <div className="min-w-0">
        <div className="flex items-baseline gap-2 flex-wrap min-w-0">
          <h3 className={`text-xl sm:text-2xl font-bold font-lexend truncate ${valueClass}`}>{value}</h3>
          {hasDelta && (
            <span
              className={`inline-flex items-center gap-0.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-full font-mono flex-shrink-0 ${
                isPositive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25'
                  : 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
              }`}
            >
              {isPositive ? <TrendingUp className="w-2.5 h-2.5" /> : <TrendingDown className="w-2.5 h-2.5" />}
              {isPositive ? `+${delta}%` : `${delta}%`}
            </span>
          )}
        </div>
        {subtext && <p className="text-[11px] text-gray-400 mt-1.5 truncate" title={subtext}>{subtext}</p>}
      </div>
    </div>
  );
}
