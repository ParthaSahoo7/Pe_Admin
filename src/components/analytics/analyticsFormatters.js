import { BASE_URL } from '../../constant';
import { formatClockDuration, formatWatchDuration } from '../../utils/formatDuration';

export { formatClockDuration, formatWatchDuration };

export function formatSeconds(sec) {
  return formatClockDuration(sec);
}

export function formatNumber(val) {
  return Number(val || 0).toLocaleString();
}

export function formatCurrency(val) {
  return `$${Number(val || 0).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export async function downloadAnalyticsCsv({ scope, window, search, type, sortBy, sortOrder }) {
  const sp = new URLSearchParams();
  sp.set('scope', scope);
  if (window) sp.set('window', window);
  if (search) sp.set('search', search);
  if (type && type !== 'all') sp.set('type', type);
  if (sortBy) sp.set('sortBy', sortBy);
  if (sortOrder) sp.set('sortOrder', sortOrder);

  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE_URL}/admin/analytics/export?${sp.toString()}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) {
    throw new Error(`Export failed (${res.status})`);
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${scope}_analytics_${window || '28d'}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
