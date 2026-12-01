import React, { useState } from 'react';

export default function DonutChart({
  title,
  subtitle,
  headerAction,
  segments = [],
  centerLabel = 'Total',
  valueFormatter = (v) => Number(v || 0).toLocaleString(),
  emptyMessage = 'No data available yet.',
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null);

  const total = segments.reduce((s, seg) => s + Number(seg.value || 0), 0);
  const size = 148;
  const strokeWidth = 20;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const computed = segments.map((seg, idx) => {
    const val = Number(seg.value || 0);
    const pct = total > 0 ? (val / total) * 100 : 0;
    const dashLen = total > 0 ? (val / total) * circumference : 0;
    const dashOffset = -cumulativeOffset;
    cumulativeOffset += dashLen;
    return { ...seg, idx, val, pct, dashLen, dashOffset };
  });

  const activeSeg = hoveredIdx !== null ? computed[hoveredIdx] : null;

  return (
    <div className="w-full min-w-0 overflow-hidden bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl flex flex-col justify-between">
      <div className="flex items-start justify-between gap-3 flex-wrap min-w-0">
        <div className="min-w-0">
          <h3 className="text-base font-bold font-lexend text-white truncate">{title}</h3>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{subtitle}</p>}
        </div>
        {headerAction && <div className="flex-shrink-0">{headerAction}</div>}
      </div>

      {total <= 0 ? (
        <div className="py-10 text-center text-xs text-gray-500">{emptyMessage}</div>
      ) : (
        <div className="mt-4 flex flex-col md:flex-row items-center gap-5 min-w-0">
          <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
            <svg width={size} height={size} className="-rotate-90 block">
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="#1F2937"
                strokeWidth={strokeWidth}
              />
              {computed.map((seg) =>
                seg.val > 0 ? (
                  <circle
                    key={seg.label}
                    cx={size / 2}
                    cy={size / 2}
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 3 : strokeWidth}
                    strokeDasharray={`${seg.dashLen} ${circumference}`}
                    strokeDashoffset={seg.dashOffset}
                    className="transition-all duration-200 cursor-pointer"
                    opacity={hoveredIdx === null || hoveredIdx === seg.idx ? 1 : 0.45}
                    onMouseEnter={() => setHoveredIdx(seg.idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                ) : null
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
              <span className="text-[10px] text-gray-400 uppercase tracking-wider truncate max-w-full">
                {activeSeg ? activeSeg.label : centerLabel}
              </span>
              <span className="text-sm sm:text-base font-bold font-lexend text-white truncate max-w-full">
                {activeSeg ? valueFormatter(activeSeg.val) : valueFormatter(total)}
              </span>
              {activeSeg && (
                <span className="text-[10px] font-mono text-[#FF725E]">
                  {activeSeg.pct.toFixed(1)}%
                </span>
              )}
            </div>
          </div>

          <div className="flex-1 w-full min-w-0 space-y-2 text-xs">
            {computed.map((seg) => (
              <div
                key={seg.label}
                onMouseEnter={() => setHoveredIdx(seg.idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className={`flex items-center justify-between gap-2 p-2 rounded-xl border transition-colors cursor-pointer min-w-0 ${
                  hoveredIdx === seg.idx
                    ? 'bg-gray-800/80 border-gray-700'
                    : 'bg-gray-950/60 border-gray-800/70'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: seg.color }} />
                  <span className="text-gray-200 font-medium truncate">{seg.label}</span>
                </div>
                <div className="text-right font-mono flex-shrink-0">
                  <span className="text-white font-bold">{valueFormatter(seg.val)}</span>
                  <span className="text-gray-500 ml-1 text-[10px]">({seg.pct.toFixed(0)}%)</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
