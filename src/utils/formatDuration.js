/**
 * Smart watch-time formatter:
 * - < 1 min: seconds ("42s")
 * - < 1 hr: minutes & seconds ("12m 30s" or "12m")
 * - >= 1 hr: hours, minutes & seconds ("2h 15m 10s" or "2h 15m")
 */
export function formatWatchDuration(seconds, fallbackHours = 0) {
  const raw =
    seconds !== null && seconds !== undefined
      ? Number(seconds)
      : Number(fallbackHours || 0) * 3600;
  if (!Number.isFinite(raw) || raw <= 0) return '0s';

  const total = Math.round(raw);
  if (total < 60) return `${total}s`;

  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hrs === 0) {
    return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  }

  const parts = [`${hrs}h`];
  if (mins > 0 || secs > 0) parts.push(`${mins}m`);
  if (secs > 0) parts.push(`${secs}s`);
  return parts.join(' ');
}

/**
 * Smart clock/media duration formatter:
 * - < 1 min: seconds ("42s")
 * - < 1 hr: "m:ss" (e.g. "3:45")
 * - >= 1 hr: "h:mm:ss" (e.g. "1:24:05")
 */
export function formatClockDuration(seconds) {
  const raw = Number(seconds);
  if (!Number.isFinite(raw) || raw <= 0) return '0s';

  const total = Math.round(raw);
  if (total < 60) return `${total}s`;

  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;

  if (hrs === 0) {
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }
  return `${hrs}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}
