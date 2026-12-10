import React from 'react';
import {
  Bell,
  Heart,
  Music,
  Play,
  Plus,
  Radio as RadioIcon,
  ShoppingCart,
  Smartphone,
  Sparkles,
} from 'lucide-react';

function PreviewFrame({ label, hint, children }) {
  return (
    <div className="bg-[#0B1018] border border-gray-800/90 rounded-xl p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold text-gray-200">{label}</span>
        {hint && (
          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-gray-900 border border-gray-800 text-gray-400">
            {hint}
          </span>
        )}
      </div>
      <div className="flex items-center justify-center bg-[#070A10] rounded-lg p-3 border border-gray-900">
        {children}
      </div>
    </div>
  );
}

export default function InAppPreviewCards({
  previewUrl,
  previewContext,
  sampleTitle = '',
  sampleSubtitle = '',
  accentColor = '#FF725E',
}) {
  const title = sampleTitle?.trim() || 'Music Collision Release';
  const subtitle = sampleSubtitle?.trim() || 'Music Collision Radio';

  if (!previewUrl) {
    return (
      <div className="p-6 rounded-xl bg-[#0B1018] border border-gray-800 text-center text-xs text-gray-500">
        Adjust the crop area to preview how it appears inside the app.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#FF8675]">
        <Smartphone className="w-3.5 h-3.5" />
        <span>Live Mobile App Preview</span>
      </div>

      {/* ARTIST PREVIEW */}
      {previewContext === 'artist' && (
        <>
          <PreviewFrame label="Home → Artists Rail" hint="1:1 Circle">
            <div className="flex flex-col items-center w-24">
              <div className="w-20 h-20 rounded-full overflow-hidden border border-gray-700 bg-gray-900 shadow-lg">
                <img src={previewUrl} alt="Artist circle preview" className="w-full h-full object-cover" />
              </div>
              <span className="text-[11px] font-semibold text-white mt-2 truncate max-w-full">
                {title}
              </span>
            </div>
          </PreviewFrame>

          <PreviewFrame label="Artist Profile Header" hint="Hero + Circle">
            <div className="w-full rounded-xl overflow-hidden bg-gradient-to-b from-[#2A1412] to-[#0B1018] border border-gray-800 p-3 flex items-center gap-3">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-[#FF725E] shrink-0">
                <img src={previewUrl} alt="Artist header preview" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0">
                <span className="text-[9px] uppercase tracking-widest text-[#FF8675] font-bold block">
                  Artist
                </span>
                <p className="text-xs font-bold text-white truncate">{title}</p>
                <p className="text-[10px] text-gray-400 truncate">{subtitle}</p>
              </div>
            </div>
          </PreviewFrame>
        </>
      )}

      {/* RADIO STATION PREVIEW */}
      {previewContext === 'radio' && (
        <>
          <PreviewFrame label="Home → Radio Rail" hint="1:1 Ringed Circle">
            <div className="flex flex-col items-center w-24">
              <div
                className="w-20 h-20 rounded-full overflow-hidden bg-gray-900 shadow-lg"
                style={{ border: `2px solid ${accentColor || '#FF725E'}` }}
              >
                <img src={previewUrl} alt="Radio circle preview" className="w-full h-full object-cover" />
              </div>
              <span className="text-[11px] font-semibold text-white mt-1.5 truncate max-w-full">
                {title}
              </span>
              <span className="text-[9px] text-gray-400">MCR LIVE</span>
            </div>
          </PreviewFrame>

          <PreviewFrame label="Radio Tab → Live Wave Tuner" hint="Center Emblem">
            <div className="relative w-36 h-36 flex items-center justify-center bg-gradient-to-b from-[#2A0E09] to-[#0B1018] rounded-xl border border-gray-800">
              <svg viewBox="0 0 200 200" className="w-32 h-32">
                <path
                  d="M 48 38 A 80 80 0 0 0 48 162"
                  stroke="#FFFFFF"
                  strokeOpacity="0.6"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 70 60 A 50 50 0 0 0 70 140"
                  stroke="#FF725E"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 130 60 A 50 50 0 0 1 130 140"
                  stroke="#FF725E"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
                <path
                  d="M 152 38 A 80 80 0 0 1 152 162"
                  stroke="#FFFFFF"
                  strokeOpacity="0.6"
                  strokeWidth="6"
                  strokeLinecap="round"
                  fill="none"
                />
              </svg>
              <div className="absolute w-14 h-14 rounded-full overflow-hidden border-2 border-white shadow-xl">
                <img src={previewUrl} alt="Radio tuner center" className="w-full h-full object-cover" />
              </div>
              <span className="absolute bottom-1.5 text-[9px] font-bold text-[#FF8675] flex items-center gap-1">
                <RadioIcon className="w-2.5 h-2.5" /> ON AIR
              </span>
            </div>
          </PreviewFrame>
        </>
      )}

      {/* MUSIC / PODCAST PREVIEW */}
      {previewContext === 'media-music' && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <PreviewFrame label="Now Playing" hint="1:1 Square">
              <div className="w-28 space-y-1.5">
                <div className="w-28 h-28 rounded-xl overflow-hidden bg-gray-900 border border-gray-800 shadow-lg">
                  <img src={previewUrl} alt="Player square preview" className="w-full h-full object-cover" />
                </div>
                <p className="text-[11px] font-bold text-white truncate">{title}</p>
                <p className="text-[9px] text-gray-400 truncate">{subtitle}</p>
              </div>
            </PreviewFrame>

            <PreviewFrame label="Home Rail Card" hint="2:3 Portrait">
              <div className="relative w-24 h-36 rounded-lg overflow-hidden bg-gray-900 border border-gray-800 shadow-lg">
                <img src={previewUrl} alt="Home portrait card preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-7 h-7 rounded-full border border-white bg-black/50 flex items-center justify-center">
                    <Music className="w-3.5 h-3.5 text-white" />
                  </div>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-1.5 pt-4">
                  <p className="text-[10px] font-semibold text-white truncate text-center">{title}</p>
                </div>
              </div>
            </PreviewFrame>
          </div>

          <PreviewFrame label="MiniPlayer Bar" hint="Compact Thumb">
            <div className="w-full flex items-center gap-2.5 bg-[#161E2B] border border-gray-800 rounded-xl px-2.5 py-2">
              <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                <img src={previewUrl} alt="Mini player thumb" className="w-full h-full object-cover" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-white truncate">{title}</p>
                <p className="text-[9px] text-gray-400 truncate">{subtitle}</p>
              </div>
              <Play className="w-4 h-4 text-[#FF725E] fill-[#FF725E] shrink-0" />
            </div>
          </PreviewFrame>
        </>
      )}

      {/* VIDEO / MOVIE PREVIEW */}
      {previewContext === 'media-video' && (
        <>
          <div className="grid grid-cols-2 gap-2.5">
            <PreviewFrame label="Home Poster Rail" hint="2:3 Portrait">
              <div className="relative w-24 h-36 rounded-lg overflow-hidden bg-gray-900 border border-gray-800 shadow-lg">
                <img src={previewUrl} alt="Movie poster preview" className="w-full h-full object-cover" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-8 h-8 rounded-full border border-white bg-black/50 flex items-center justify-center">
                    <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                  </div>
                </div>
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-1.5 pt-4">
                  <p className="text-[10px] font-semibold text-white truncate text-center">{title}</p>
                </div>
              </div>
            </PreviewFrame>

            <PreviewFrame label="Continue Watching" hint="5:3 Landscape">
              <div className="w-32 space-y-1">
                <div className="relative w-32 h-20 rounded-lg overflow-hidden bg-gray-900 border border-gray-800">
                  <img src={previewUrl} alt="Continue watching preview" className="w-full h-full object-cover" />
                  <span className="absolute top-1 right-1 bg-black/75 text-[#FF725E] text-[8px] font-bold px-1 rounded">
                    14m left
                  </span>
                  <div className="absolute inset-x-0 bottom-0 h-1 bg-white/25">
                    <div className="h-full w-3/5 bg-[#FF725E]" />
                  </div>
                </div>
                <p className="text-[10px] font-semibold text-white truncate">{title}</p>
              </div>
            </PreviewFrame>
          </div>

          <PreviewFrame label="Video Detail / Player Frame" hint="16:9 Wide">
            <div className="relative w-full aspect-video max-w-[260px] rounded-lg overflow-hidden bg-black border border-gray-800">
              <img src={previewUrl} alt="Video wide preview" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                <div className="w-9 h-9 rounded-full bg-[#FF725E]/90 flex items-center justify-center shadow">
                  <Play className="w-4 h-4 text-white fill-white ml-0.5" />
                </div>
              </div>
            </div>
          </PreviewFrame>
        </>
      )}

      {/* ALBUM / EP / SINGLE PREVIEW */}
      {previewContext === 'album' && (
        <>
          <PreviewFrame label="Home → Albums & EPs Card" hint="1:1 Square">
            <div className="w-32 space-y-1.5">
              <div className="relative w-32 h-32 rounded-[10px] overflow-hidden bg-gray-900 border border-gray-800 shadow-lg">
                <img src={previewUrl} alt="Album cover preview" className="w-full h-full object-cover" />
                <span className="absolute top-1.5 left-1.5 bg-black/75 text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded uppercase">
                  ALBUM
                </span>
              </div>
              <p className="text-xs font-bold text-white truncate">{title}</p>
              <p className="text-[10px] text-gray-400 truncate">{subtitle}</p>
            </div>
          </PreviewFrame>

          <PreviewFrame label="Album Detail & Now Playing" hint="1:1 Header">
            <div className="w-full flex items-center gap-3 bg-gradient-to-r from-[#1D1626] to-[#0B1018] p-2.5 rounded-xl border border-gray-800">
              <div className="w-14 h-14 rounded-lg overflow-hidden shrink-0">
                <img src={previewUrl} alt="Album detail preview" className="w-full h-full object-cover" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate">{title}</p>
                <p className="text-[10px] text-gray-400 truncate">{subtitle}</p>
                <span className="inline-block mt-1 text-[9px] px-2 py-0.5 rounded-full bg-[#FF725E] text-white font-bold">
                  Play Release
                </span>
              </div>
            </div>
          </PreviewFrame>
        </>
      )}

      {/* PLAYLIST PREVIEW */}
      {previewContext === 'playlist' && (
        <div className="grid grid-cols-2 gap-2.5">
          <PreviewFrame label="Library & Detail" hint="1:1 Square">
            <div className="w-28 space-y-1.5">
              <div className="w-28 h-28 rounded-xl overflow-hidden bg-gray-900 border border-gray-800 shadow-lg">
                <img src={previewUrl} alt="Playlist square preview" className="w-full h-full object-cover" />
              </div>
              <p className="text-[11px] font-bold text-white truncate">{title}</p>
              <p className="text-[9px] text-gray-400 truncate">Playlist</p>
            </div>
          </PreviewFrame>

          <PreviewFrame label="Home Playlist Rail" hint="2:3 Portrait">
            <div className="relative w-24 h-36 rounded-lg overflow-hidden bg-gray-900 border border-gray-800 shadow-lg">
              <img src={previewUrl} alt="Playlist home rail preview" className="w-full h-full object-cover" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-7 h-7 rounded-full border border-white bg-black/50 flex items-center justify-center">
                  <Play className="w-3.5 h-3.5 text-white fill-white ml-0.5" />
                </div>
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent p-1.5 pt-4">
                <p className="text-[10px] font-semibold text-white truncate text-center">{title}</p>
              </div>
            </div>
          </PreviewFrame>
        </div>
      )}

      {/* HERO BILLBOARD PREVIEW */}
      {previewContext === 'billboard' && (
        <PreviewFrame label="Home → Hero Carousel" hint="width × 0.72">
          <div className="w-full max-w-[270px] space-y-2.5">
            <div className="relative w-full aspect-[16/11.5] rounded-lg overflow-hidden bg-gray-900 border border-gray-800 shadow-xl">
              <img src={previewUrl} alt="Billboard hero preview" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
              <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-[#FF725E] text-white text-[9px] font-extrabold uppercase inline-flex items-center gap-1">
                <Sparkles className="w-2.5 h-2.5" /> FEATURED
              </span>
              <div className="absolute inset-x-2.5 bottom-2">
                <p className="text-xs font-extrabold text-white truncate">{title}</p>
                <p className="text-[9px] text-gray-300 truncate">{subtitle}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex-1 bg-[#FF725E] rounded-lg py-1.5 flex items-center justify-center gap-1 text-white text-xs font-bold">
                <Play className="w-3.5 h-3.5 fill-white" /> Play
              </div>
              <div className="p-1.5 rounded-lg bg-neutral-800 border border-neutral-700 text-white">
                <Plus className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="flex items-center justify-center gap-1">
              <span className="w-3.5 h-1.5 rounded-full bg-[#FF725E]" />
              <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
              <span className="w-1.5 h-1.5 rounded-full bg-gray-600" />
            </div>
          </div>
        </PreviewFrame>
      )}

      {/* STORE MERCH PREVIEW */}
      {previewContext === 'store' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <PreviewFrame label="Store 2-Column Card" hint="4:5 Card">
            <div className="w-36 rounded-2xl overflow-hidden bg-[#161B26] border border-gray-800 shadow-lg">
              <div className="relative w-full h-36 bg-[#1A1A1A] overflow-hidden">
                <img src={previewUrl} alt="Store grid preview" className="w-full h-full object-cover" />
                <span className="absolute top-1.5 left-1.5 bg-black text-white text-[8px] font-extrabold px-1.5 py-0.5 rounded">
                  20% OFF
                </span>
                <span className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 border border-white/20 flex items-center justify-center">
                  <Heart className="w-3 h-3 text-white" />
                </span>
              </div>
              <div className="p-2 flex items-center justify-between gap-1.5">
                <div className="min-w-0">
                  <p className="text-[10px] font-bold text-white truncate">{title}</p>
                  <p className="text-[10px] font-extrabold text-[#FF8675]">$29.99</p>
                </div>
                <div className="w-6 h-6 rounded-full bg-[#FF725E] text-black flex items-center justify-center shrink-0">
                  <ShoppingCart className="w-3 h-3" />
                </div>
              </div>
            </div>
          </PreviewFrame>

          <PreviewFrame label="Product Detail Gallery" hint="1:1 Hero">
            <div className="w-32 h-32 rounded-xl overflow-hidden bg-[#1A1A1A] border border-gray-800">
              <img src={previewUrl} alt="Product detail preview" className="w-full h-full object-cover" />
            </div>
          </PreviewFrame>
        </div>
      )}

      {/* BROADCAST NOTIFICATION PREVIEW */}
      {previewContext === 'broadcast' && (
        <>
          <PreviewFrame label="In-App Notification Card" hint="Wide Banner">
            <div className="w-full max-w-[270px] rounded-xl overflow-hidden bg-[#121212] border border-gray-800">
              <div className="w-full h-24 bg-[#1F1F1F] overflow-hidden">
                <img src={previewUrl} alt="Notification inbox banner" className="w-full h-full object-cover" />
              </div>
              <div className="p-2.5 flex items-start gap-2">
                <div className="w-7 h-7 rounded-full bg-[#1F1F1F] flex items-center justify-center shrink-0">
                  <Bell className="w-3.5 h-3.5 text-[#FF725E]" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-white truncate">{title}</p>
                  <p className="text-[9px] text-gray-400 line-clamp-2">{subtitle}</p>
                </div>
              </div>
            </div>
          </PreviewFrame>

          <PreviewFrame label="OS Rich Push Thumbnail" hint="16:9 / 1:1">
            <div className="w-full max-w-[270px] rounded-xl bg-[#1A1D24] border border-gray-700 p-2.5 flex items-center gap-2.5">
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-bold text-white truncate">{title}</p>
                <p className="text-[9px] text-gray-400 truncate">{subtitle}</p>
              </div>
              <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-gray-700">
                <img src={previewUrl} alt="Push icon thumb" className="w-full h-full object-cover" />
              </div>
            </div>
          </PreviewFrame>
        </>
      )}
    </div>
  );
}
