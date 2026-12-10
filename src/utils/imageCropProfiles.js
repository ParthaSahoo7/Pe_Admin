export const ASPECT_PRESETS = {
  circle: { id: 'circle', label: 'Circle 1:1', ratio: 1, shape: 'circle' },
  square: { id: 'square', label: 'Square 1:1', ratio: 1, shape: 'square' },
  poster: { id: 'poster', label: 'Poster 2:3', ratio: 2 / 3, shape: 'poster' },
  portrait45: { id: 'portrait45', label: 'Card 4:5', ratio: 4 / 5, shape: 'rounded' },
  billboard: { id: 'billboard', label: 'Hero 16:11', ratio: 16 / 11, shape: 'banner' },
  landscape169: { id: 'landscape169', label: 'Wide 16:9', ratio: 16 / 9, shape: 'banner' },
  landscape53: { id: 'landscape53', label: 'Resume 5:3', ratio: 5 / 3, shape: 'banner' },
  banner43: { id: 'banner43', label: 'Banner 4:3', ratio: 4 / 3, shape: 'banner' },
  free: { id: 'free', label: 'Freeform', ratio: null, shape: 'square' },
};

export const CROP_PROFILES = {
  artist: {
    id: 'artist',
    title: 'Crop Artist Avatar',
    subtitle: 'Shown as a circular avatar on Home and Artist Profile pages in the mobile app.',
    previewContext: 'artist',
    defaultPresetId: 'circle',
    presets: [ASPECT_PRESETS.circle, ASPECT_PRESETS.square, ASPECT_PRESETS.free],
    maxOutputWidth: 900,
    maxOutputHeight: 900,
  },
  radio: {
    id: 'radio',
    title: 'Crop Radio Station Cover',
    subtitle: 'Shown as a circular station emblem inside the Home Radio rail and Live Tuner waves.',
    previewContext: 'radio',
    defaultPresetId: 'circle',
    presets: [ASPECT_PRESETS.circle, ASPECT_PRESETS.square, ASPECT_PRESETS.free],
    maxOutputWidth: 900,
    maxOutputHeight: 900,
  },
  'media-music': {
    id: 'media-music',
    title: 'Crop Music / Podcast Artwork',
    subtitle: 'Shown as a 1:1 square in the Player & Search, and as a 2:3 vertical card on Home rails.',
    previewContext: 'media-music',
    defaultPresetId: 'square',
    presets: [
      ASPECT_PRESETS.square,
      ASPECT_PRESETS.poster,
      ASPECT_PRESETS.landscape169,
      ASPECT_PRESETS.free,
    ],
    maxOutputWidth: 1200,
    maxOutputHeight: 1200,
  },
  'media-video': {
    id: 'media-video',
    title: 'Crop Video / Movie Thumbnail',
    subtitle: 'Shown as a 2:3 vertical poster on Home, 5:3 in Continue Watching, and 16:9 in the Player.',
    previewContext: 'media-video',
    defaultPresetId: 'poster',
    presets: [
      ASPECT_PRESETS.poster,
      ASPECT_PRESETS.landscape169,
      ASPECT_PRESETS.landscape53,
      ASPECT_PRESETS.square,
      ASPECT_PRESETS.free,
    ],
    maxOutputWidth: 1280,
    maxOutputHeight: 1440,
  },
  album: {
    id: 'album',
    title: 'Crop Album / Release Cover',
    subtitle: 'Shown as a 1:1 square cover on Home Albums & EPs, Album Detail, and Now Playing.',
    previewContext: 'album',
    defaultPresetId: 'square',
    presets: [ASPECT_PRESETS.square, ASPECT_PRESETS.poster, ASPECT_PRESETS.free],
    maxOutputWidth: 1200,
    maxOutputHeight: 1200,
  },
  playlist: {
    id: 'playlist',
    title: 'Crop Playlist Cover',
    subtitle: 'Shown as a 1:1 cover in Library & Playlist Detail, and as a 2:3 card on Home.',
    previewContext: 'playlist',
    defaultPresetId: 'square',
    presets: [ASPECT_PRESETS.square, ASPECT_PRESETS.poster, ASPECT_PRESETS.free],
    maxOutputWidth: 1200,
    maxOutputHeight: 1200,
  },
  billboard: {
    id: 'billboard',
    title: 'Crop Hero Billboard Banner',
    subtitle: 'Shown in the top Home Hero Carousel (width × 0.72 ratio) above Play & Add buttons.',
    previewContext: 'billboard',
    defaultPresetId: 'billboard',
    presets: [
      ASPECT_PRESETS.billboard,
      ASPECT_PRESETS.banner43,
      ASPECT_PRESETS.landscape169,
      ASPECT_PRESETS.square,
      ASPECT_PRESETS.free,
    ],
    maxOutputWidth: 1600,
    maxOutputHeight: 1200,
  },
  store: {
    id: 'store',
    title: 'Crop Merchandise Photo',
    subtitle: 'Shown in the 2-column Store grid (near-square card) and full-width Product Detail gallery.',
    previewContext: 'store',
    defaultPresetId: 'portrait45',
    presets: [
      ASPECT_PRESETS.portrait45,
      ASPECT_PRESETS.square,
      ASPECT_PRESETS.poster,
      ASPECT_PRESETS.free,
    ],
    maxOutputWidth: 1200,
    maxOutputHeight: 1400,
  },
  broadcast: {
    id: 'broadcast',
    title: 'Crop Notification Banner Image',
    subtitle: 'Shown in the Notification Inbox wide banner (16:9) and Android/iOS rich push notifications.',
    previewContext: 'broadcast',
    defaultPresetId: 'landscape169',
    presets: [
      ASPECT_PRESETS.landscape169,
      ASPECT_PRESETS.banner43,
      ASPECT_PRESETS.square,
      ASPECT_PRESETS.free,
    ],
    maxOutputWidth: 1280,
    maxOutputHeight: 960,
  },
};

export function getCropProfile(profileKey = 'media-music') {
  return CROP_PROFILES[profileKey] || CROP_PROFILES['media-music'];
}

export function getMediaCropProfileKey(mediaType = '') {
  const t = String(mediaType || '').toLowerCase();
  if (t === 'movie' || t === 'video') return 'media-video';
  return 'media-music';
}
