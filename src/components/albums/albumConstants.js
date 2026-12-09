export const ALBUM_TYPE_OPTIONS = [
  { value: 'album', label: 'Album', badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
  { value: 'ep', label: 'EP', badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' },
  { value: 'single', label: 'Single', badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
  { value: 'compilation', label: 'Compilation', badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
];

export const ALBUM_TYPE_META = Object.fromEntries(
  ALBUM_TYPE_OPTIONS.map((opt) => [opt.value, opt])
);

export const REVIEW_STATUS_META = {
  draft: {
    label: 'Draft',
    cls: 'bg-gray-800 text-gray-300 border-gray-700',
  },
  pending: {
    label: 'Pending Review',
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  approved: {
    label: 'Approved & Live',
    cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  changes_requested: {
    label: 'Changes Requested',
    cls: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  },
  rejected: {
    label: 'Rejected',
    cls: 'bg-red-500/15 text-red-300 border-red-500/30',
  },
};

export const MUSIC_GENRES = [
  'pop',
  'hip-hop',
  'rock',
  'r&b',
  'electronic',
  'classical',
  'jazz',
  'country',
  'indie',
  'latin',
  'metal',
  'soul',
];

export function formatAlbumType(albumType) {
  return ALBUM_TYPE_META[albumType]?.label || 'Album';
}

export function getAlbumTypeBadgeClass(albumType) {
  return ALBUM_TYPE_META[albumType]?.badgeClass || ALBUM_TYPE_META.album.badgeClass;
}

export function getReviewStatusMeta(status) {
  return REVIEW_STATUS_META[status] || REVIEW_STATUS_META.draft;
}

export function formatAlbumDate(value) {
  if (!value) return 'Unscheduled';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Unscheduled';
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export function toDateInputValue(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export function formatCoverUrl(url) {
  if (!url) return '';
  try {
    return encodeURI(decodeURI(url));
  } catch {
    return url;
  }
}

export function validateImageFile(file) {
  if (!file) return 'No file selected';
  const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'];
  const matches = allowed.includes(file.type) || /\.(jpe?g|png|webp|gif|avif)$/i.test(file.name);
  if (!matches) return 'Please choose a valid image file (JPG, PNG, WebP, GIF, AVIF).';
  if (file.size > 10 * 1024 * 1024) return 'Cover artwork exceeds the 10MB limit.';
  return null;
}

export function validateAudioFile(file) {
  if (!file) return 'No audio file selected';
  const matches =
    file.type?.startsWith('audio/') ||
    /\.(mp3|wav|flac|m4a|aac|ogg|opus|wma|aiff)$/i.test(file.name);
  if (!matches) return 'Please choose a valid audio file (MP3, WAV, FLAC, M4A, AAC, OGG, OPUS).';
  return null;
}
