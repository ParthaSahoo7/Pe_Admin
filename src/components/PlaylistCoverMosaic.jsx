import { ListMusic } from "lucide-react";
import { extractPlaylistCoverImages } from "../utils/playlistCover";

const FALLBACK_SVG =
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300' viewBox='0 0 24 24' fill='%231f2937'><rect width='100%' height='100%' fill='%23111827'/><path d='M12 3v10.55c-.59-.34-1.27-.55-2-.55-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4V7h4V3h-6z' fill='%23FF725E'/></svg>";

function TileImage({ src, alt, className = "" }) {
  return (
    <img
      src={src}
      alt={alt}
      className={`w-full h-full object-cover ${className}`}
      onError={(e) => {
        e.currentTarget.onerror = null;
        e.currentTarget.src = FALLBACK_SVG;
      }}
    />
  );
}

/**
 * Spotify-style adaptive playlist mosaic cover for pe_admin:
 * - 0 images: dark gradient + coral ListMusic icon
 * - 1 image: single full-bleed cover
 * - 2 images: vertical 50/50 split
 * - 3 images: 50% full-height left hero + two 50% stacked right tiles
 * - 4+ images: classic 2x2 grid
 */
export default function PlaylistCoverMosaic({
  playlist,
  alt = "Playlist cover",
  className = "w-full h-full",
  iconClassName = "w-12 h-12 text-[#FF725E]",
  hoverZoom = false,
}) {
  const images = extractPlaylistCoverImages(playlist);

  if (images.length === 0) {
    return (
      <div
        className={`${className} bg-gradient-to-br from-gray-800 via-gray-900 to-black flex items-center justify-center`}
      >
        <ListMusic className={iconClassName} />
      </div>
    );
  }

  const zoomClass = hoverZoom ? "group-hover:scale-105 transition-transform duration-300" : "";

  if (images.length === 1) {
    return (
      <div className={`${className} overflow-hidden bg-gray-900`}>
        <TileImage src={images[0]} alt={alt} className={zoomClass} />
      </div>
    );
  }

  if (images.length === 2) {
    return (
      <div className={`${className} grid grid-cols-2 gap-[1px] bg-gray-950 overflow-hidden`}>
        <div className="h-full overflow-hidden">
          <TileImage src={images[0]} alt={alt} className={zoomClass} />
        </div>
        <div className="h-full overflow-hidden">
          <TileImage src={images[1]} alt={alt} className={zoomClass} />
        </div>
      </div>
    );
  }

  if (images.length === 3) {
    return (
      <div className={`${className} grid grid-cols-2 grid-rows-2 gap-[1px] bg-gray-950 overflow-hidden`}>
        <div className="row-span-2 h-full overflow-hidden">
          <TileImage src={images[0]} alt={alt} className={zoomClass} />
        </div>
        <div className="h-full overflow-hidden">
          <TileImage src={images[1]} alt={alt} className={zoomClass} />
        </div>
        <div className="h-full overflow-hidden">
          <TileImage src={images[2]} alt={alt} className={zoomClass} />
        </div>
      </div>
    );
  }

  return (
    <div className={`${className} grid grid-cols-2 grid-rows-2 gap-[1px] bg-gray-950 overflow-hidden`}>
      {images.slice(0, 4).map((src, idx) => (
        <div key={`${src}-${idx}`} className="h-full overflow-hidden">
          <TileImage src={src} alt={alt} className={zoomClass} />
        </div>
      ))}
    </div>
  );
}
