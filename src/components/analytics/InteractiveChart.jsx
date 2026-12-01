import React, { useMemo, useState } from 'react';
import { BarChart2, TrendingUp } from 'lucide-react';

function buildSmoothPath(coords) {
  if (!coords.length) return '';
  if (coords.length === 1) return `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;

  let path = `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)}`;
  for (let i = 0; i < coords.length - 1; i++) {
    const p0 = coords[i - 1] || coords[i];
    const p1 = coords[i];
    const p2 = coords[i + 1];
    const p3 = coords[i + 2] || p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    const minY = Math.min(p1.y, p2.y);
    const maxY = Math.max(p1.y, p2.y);
    const clampedCp1y = Math.max(minY - 6, Math.min(maxY + 6, cp1y));
    const clampedCp2y = Math.max(minY - 6, Math.min(maxY + 6, cp2y));

    path += ` C ${cp1x.toFixed(1)},${clampedCp1y.toFixed(1)} ${cp2x.toFixed(1)},${clampedCp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return path;
}

function computeNiceScale(maxRaw) {
  if (maxRaw <= 0) return { ceiling: 4, ticks: [0, 1, 2, 3, 4] };
  const magnitude = 10 ** Math.floor(Math.log10(maxRaw));
  const normalized = maxRaw / magnitude;
  let stepNorm = 1;
  if (normalized <= 1) stepNorm = 0.25;
  else if (normalized <= 2) stepNorm = 0.5;
  else if (normalized <= 5) stepNorm = 1;
  else stepNorm = 2;

  const step = Math.max(1, stepNorm * magnitude);
  const ceiling = Math.ceil(maxRaw / step) * step;
  const count = Math.min(5, Math.max(2, Math.round(ceiling / step)));
  const finalStep = ceiling / count;
  const ticks = Array.from({ length: count + 1 }, (_, i) => Math.round(i * finalStep));
  return { ceiling, ticks };
}

export default function InteractiveChart({
  title,
  subtitle,
  data = [],
  seriesOptions = [],
  defaultSeriesKey,
  secondaryKey,
  defaultMode = 'curve',
  heightClass = 'h-56 sm:h-64',
  compact = false,
  emptyMessage = 'No telemetry activity recorded for this period yet.',
}) {
  const [selectedKey, setSelectedKey] = useState(
    defaultSeriesKey || seriesOptions[0]?.key || 'streams'
  );
  const [chartMode, setChartMode] = useState(defaultMode);
  const [showOverlay, setShowOverlay] = useState(Boolean(secondaryKey));
  const [hoverIdx, setHoverIdx] = useState(null);

  const activeSeries =
    seriesOptions.find((s) => s.key === selectedKey) || seriesOptions[0] || {
      key: 'streams',
      label: 'Streams',
      color: '#FF725E',
      formatter: (v) => Number(v || 0).toLocaleString(),
    };

  const overlaySeries = useMemo(() => {
    if (!showOverlay || !secondaryKey || secondaryKey === activeSeries.key) return null;
    return seriesOptions.find((s) => s.key === secondaryKey) || null;
  }, [showOverlay, secondaryKey, activeSeries.key, seriesOptions]);

  const width = 860;
  const height = compact ? 185 : 235;
  const padLeft = 64;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 32;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const stats = useMemo(() => {
    if (!data.length) {
      return { total: 0, avg: 0, peakVal: 0, peakLabel: '—', activeDays: 0 };
    }
    let total = 0;
    let peakVal = -1;
    let peakLabel = '—';
    let activeDays = 0;
    for (const d of data) {
      const v = Number(d[activeSeries.key] || 0);
      total += v;
      if (v > 0) activeDays++;
      if (v > peakVal) {
        peakVal = v;
        peakLabel = d.label || d.date || '—';
      }
    }
    return {
      total,
      avg: data.length ? total / data.length : 0,
      peakVal: Math.max(0, peakVal),
      peakLabel,
      activeDays,
    };
  }, [data, activeSeries.key]);

  const { ceiling, ticks, coords, overlayCoords, smoothPath, areaPath, overlayPath, hasNonZero, barW } =
    useMemo(() => {
      if (!data.length) {
        return {
          ceiling: 4,
          ticks: [0, 1, 2, 3, 4],
          coords: [],
          overlayCoords: [],
          smoothPath: '',
          areaPath: '',
          overlayPath: '',
          hasNonZero: false,
          barW: 12,
        };
      }

      const vals = data.map((d) => Number(d[activeSeries.key] || 0));
      const ovVals = overlaySeries ? data.map((d) => Number(d[overlaySeries.key] || 0)) : [];
      const maxRaw = Math.max(...vals, ...ovVals, 0);
      const nonZero = maxRaw > 0;
      const scale = computeNiceScale(maxRaw);

      const n = data.length;
      const barSlot = plotW / Math.max(n, 1);
      const computedBarW = Math.max(4, Math.min(24, barSlot * 0.6));

      const mapCoord = (val, idx) => {
        const x =
          chartMode === 'bars'
            ? padLeft + (idx + 0.5) * barSlot
            : padLeft + (idx / Math.max(n - 1, 1)) * plotW;
        const y = padTop + plotH - (val / scale.ceiling) * plotH;
        return { x, y, val, item: data[idx] };
      };

      const mainC = vals.map(mapCoord);
      const ovC = ovVals.map(mapCoord);
      const sPath = buildSmoothPath(mainC);
      const bottomY = padTop + plotH;
      const aPath = mainC.length
        ? `${sPath} L ${mainC[mainC.length - 1].x.toFixed(1)},${bottomY} L ${mainC[0].x.toFixed(1)},${bottomY} Z`
        : '';

      return {
        ceiling: scale.ceiling,
        ticks: scale.ticks,
        coords: mainC,
        overlayCoords: ovC,
        smoothPath: sPath,
        areaPath: aPath,
        overlayPath: buildSmoothPath(ovC),
        hasNonZero: nonZero,
        barW: computedBarW,
      };
    }, [data, activeSeries.key, overlaySeries, chartMode, plotW, plotH]);

  const hovered = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;
  const fmt = activeSeries.formatter || ((v) => Number(v || 0).toLocaleString());
  const gradId = `chartGrad_${activeSeries.key}_${compact ? 'c' : 'f'}`;
  const xTickIndices = useMemo(() => {
    const n = data.length;
    if (n <= 1) return [0];
    const desired = Math.min(n, compact ? 5 : 6);
    const set = new Set([0, n - 1]);
    for (let i = 1; i < desired - 1; i++) {
      set.add(Math.round((i / (desired - 1)) * (n - 1)));
    }
    return [...set].sort((a, b) => a - b);
  }, [data.length, compact]);

  const handleMouseMove = (e) => {
    if (!coords.length) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    let closest = 0;
    let minDist = Infinity;
    coords.forEach((pt, idx) => {
      const dist = Math.abs(pt.x - relX);
      if (dist < minDist) {
        minDist = dist;
        closest = idx;
      }
    });
    setHoverIdx(closest);
  };

  return (
    <div className="w-full min-w-0 overflow-hidden bg-gradient-to-b from-gray-900 via-gray-900/95 to-gray-950 border border-gray-800 rounded-2xl p-4 sm:p-6 shadow-2xl">
      {/* Header Row */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 mb-4 min-w-0">
        <div className="min-w-0">
          <h3 className="text-base font-bold font-lexend text-white truncate">{title}</h3>
          {subtitle && <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2 flex-wrap min-w-0">
          {seriesOptions.length > 0 && (
            <div className="flex items-center gap-1 flex-wrap bg-gray-950 border border-gray-800 rounded-xl p-1 max-w-full">
              {seriesOptions.map((opt) => {
                const isSelected = opt.key === activeSeries.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedKey(opt.key)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap ${
                      isSelected
                        ? 'bg-gray-800 text-white shadow-sm border border-gray-700'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: opt.color }} />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-2">
            {secondaryKey && secondaryKey !== activeSeries.key && (
              <button
                type="button"
                onClick={() => setShowOverlay((s) => !s)}
                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  showOverlay
                    ? 'bg-blue-500/15 text-blue-300 border-blue-500/30'
                    : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white'
                }`}
              >
                Overlay
              </button>
            )}

            <div className="flex items-center bg-gray-950 border border-gray-800 rounded-xl p-1 gap-0.5">
              <button
                type="button"
                onClick={() => setChartMode('curve')}
                title="Smooth Area Curve"
                className={`p-1.5 rounded-lg transition-colors ${
                  chartMode === 'curve' ? 'bg-[#FF725E] text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setChartMode('bars')}
                title="Column Bar Chart"
                className={`p-1.5 rounded-lg transition-colors ${
                  chartMode === 'bars' ? 'bg-[#FF725E] text-white' : 'text-gray-400 hover:text-white'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Period Summary Strip */}
      {data.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 mb-4 text-xs">
          <div className="px-3 py-2 bg-gray-950/90 border border-gray-800/80 rounded-xl min-w-0">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Period Total</span>
            <span className="font-mono font-bold text-white text-sm truncate block">{fmt(stats.total)}</span>
          </div>
          <div className="px-3 py-2 bg-gray-950/90 border border-gray-800/80 rounded-xl min-w-0">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Daily Average</span>
            <span className="font-mono font-bold text-gray-200 text-sm truncate block">
              {fmt(
                activeSeries.key === 'streams' ||
                  activeSeries.key === 'views' ||
                  activeSeries.key === 'newUsers'
                  ? Math.round(stats.avg)
                  : stats.avg
              )}
            </span>
          </div>
          <div className="px-3 py-2 bg-gray-950/90 border border-gray-800/80 rounded-xl min-w-0">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Peak Day</span>
            <span className="font-mono font-bold text-[#FF725E] text-sm truncate block">
              {stats.peakVal > 0 ? `${fmt(stats.peakVal)} (${stats.peakLabel})` : '—'}
            </span>
          </div>
          <div className="px-3 py-2 bg-gray-950/90 border border-gray-800/80 rounded-xl min-w-0">
            <span className="text-[10px] text-gray-500 uppercase tracking-wider block">Active Days</span>
            <span className="font-mono font-bold text-emerald-400 text-sm truncate block">
              {stats.activeDays} / {data.length}
            </span>
          </div>
        </div>
      )}

      {/* Chart Canvas (strictly clipped inside card bounds so SVG never overflows) */}
      <div className="relative w-full min-w-0 overflow-hidden select-none">
        {!hasNonZero && (
          <div className="absolute inset-x-0 top-10 z-10 flex justify-center pointer-events-none px-4">
            <span className="px-3 py-1 rounded-full bg-gray-950/95 border border-gray-800 text-[11px] text-gray-400 text-center">
              {emptyMessage}
            </span>
          </div>
        )}

        <svg
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className={`w-full ${heightClass} block cursor-crosshair`}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoverIdx(null)}
        >
          <defs>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={activeSeries.color} stopOpacity="0.38" />
              <stop offset="85%" stopColor={activeSeries.color} stopOpacity="0.04" />
              <stop offset="100%" stopColor={activeSeries.color} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {ticks.map((tickVal) => {
            const y = padTop + plotH - (tickVal / ceiling) * plotH;
            return (
              <g key={tickVal}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke={tickVal === 0 ? '#374151' : '#1F2937'}
                  strokeDasharray={tickVal === 0 ? undefined : '4 4'}
                  strokeWidth={tickVal === 0 ? '1.2' : '1'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#6B7280"
                  fontSize="10.5"
                  fontFamily="monospace"
                >
                  {fmt(tickVal)}
                </text>
              </g>
            );
          })}

          {overlaySeries && overlayPath && hasNonZero && (
            <path
              d={overlayPath}
              fill="none"
              stroke={overlaySeries.color}
              strokeWidth="2"
              strokeDasharray="5 4"
              opacity="0.75"
            />
          )}

          {chartMode === 'bars' ? (
            coords.map((pt, idx) => {
              const barH = Math.max(pt.val > 0 ? 4 : 0, padTop + plotH - pt.y);
              const isHovered = hoverIdx === idx;
              return (
                <g key={pt.item.date || idx}>
                  {isHovered && (
                    <rect
                      x={pt.x - barW * 0.85}
                      y={padTop}
                      width={barW * 1.7}
                      height={plotH}
                      rx="6"
                      fill="rgba(255,255,255,0.04)"
                    />
                  )}
                  <rect
                    x={pt.x - barW / 2}
                    y={padTop + plotH - barH}
                    width={barW}
                    height={barH}
                    rx={Math.min(6, barW / 2)}
                    fill={activeSeries.color}
                    opacity={isHovered ? 1 : 0.84}
                  />
                </g>
              );
            })
          ) : (
            <>
              {areaPath && hasNonZero && <path d={areaPath} fill={`url(#${gradId})`} />}
              {smoothPath && (
                <path
                  d={smoothPath}
                  fill="none"
                  stroke={activeSeries.color}
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={hasNonZero ? 1 : 0.3}
                />
              )}
              {hasNonZero &&
                coords.map((pt, idx) =>
                  pt.val > 0 ? (
                    <circle
                      key={pt.item.date || idx}
                      cx={pt.x}
                      cy={pt.y}
                      r={hoverIdx === idx ? 5.5 : 3}
                      fill={activeSeries.color}
                      stroke="#030712"
                      strokeWidth="1.5"
                    />
                  ) : null
                )}
            </>
          )}

          {xTickIndices.map((idx) => {
            const pt = coords[idx];
            if (!pt) return null;
            return (
              <g key={`x-${idx}`}>
                <line x1={pt.x} y1={padTop + plotH} x2={pt.x} y2={padTop + plotH + 4} stroke="#374151" />
                <text
                  x={pt.x}
                  y={height - 8}
                  textAnchor={idx === 0 ? 'start' : idx === coords.length - 1 ? 'end' : 'middle'}
                  fill="#6B7280"
                  fontSize="10.5"
                  fontFamily="monospace"
                >
                  {pt.item.label || pt.item.date}
                </text>
              </g>
            );
          })}

          {hovered && (
            <g>
              <line
                x1={hovered.x}
                y1={padTop}
                x2={hovered.x}
                y2={padTop + plotH}
                stroke="#9CA3AF"
                strokeDasharray="3 3"
                strokeWidth="1"
              />
              {chartMode === 'curve' && (
                <>
                  <circle cx={hovered.x} cy={hovered.y} r="8" fill={activeSeries.color} opacity="0.22" />
                  <circle
                    cx={hovered.x}
                    cy={hovered.y}
                    r="4.5"
                    fill={activeSeries.color}
                    stroke="#FFFFFF"
                    strokeWidth="1.8"
                  />
                </>
              )}
              {overlayCoords[hoverIdx] && (
                <circle
                  cx={overlayCoords[hoverIdx].x}
                  cy={overlayCoords[hoverIdx].y}
                  r="4"
                  fill={overlaySeries.color}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
              )}
            </g>
          )}
        </svg>

        {hovered && (
          <div
            className="pointer-events-none absolute top-2 z-20 bg-gray-950/95 backdrop-blur-md border border-gray-700/90 rounded-xl px-3 py-2 shadow-2xl text-[11px] w-[184px] max-w-[85%]"
            style={
              hovered.x / width > 0.55
                ? { right: `${Math.max(2, 100 - (hovered.x / width) * 100 + 2)}%` }
                : { left: `${Math.max(4, (hovered.x / width) * 100 + 2)}%` }
            }
          >
            <div className="flex items-center justify-between gap-2 border-b border-gray-800 pb-1 mb-1">
              <p className="font-bold text-white font-lexend truncate">{hovered.item.label || hovered.item.date}</p>
              {stats.total > 0 && hovered.val > 0 && (
                <span className="text-[10px] font-mono text-[#FF725E] flex-shrink-0">
                  {((hovered.val / stats.total) * 100).toFixed(0)}%
                </span>
              )}
            </div>
            <div className="space-y-0.5">
              {seriesOptions.map((opt) => {
                const isMain = opt.key === activeSeries.key;
                const valFmt = opt.formatter || fmt;
                return (
                  <div
                    key={opt.key}
                    className={`flex items-center justify-between gap-2 ${
                      isMain ? 'text-white font-semibold' : 'text-gray-400'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 min-w-0">
                      <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: opt.color }} />
                      <span className="truncate">{opt.label}</span>
                    </span>
                    <span className="font-mono text-white flex-shrink-0">
                      {valFmt(hovered.item[opt.key] || 0)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {overlaySeries && (
        <div className="mt-2 pt-2 border-t border-gray-800/70 flex items-center gap-4 flex-wrap text-[11px] text-gray-400">
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-0.5 inline-block" style={{ backgroundColor: activeSeries.color }} />
            <span>{activeSeries.label} (Primary)</span>
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-3 border-t-2 border-dashed inline-block" style={{ borderColor: overlaySeries.color }} />
            <span>{overlaySeries.label} (Overlay)</span>
          </span>
        </div>
      )}
    </div>
  );
}
