export function extractPlaylistCoverImages(playlist) {
  if (!playlist || typeof playlist !== "object") return [];

  const explicit = typeof playlist.thumbnailUrl === "string" ? playlist.thumbnailUrl.trim() : "";
  if (explicit) return [explicit];

  const seen = new Set();
  const collected = [];
  const pushUnique = (raw) => {
    if (typeof raw !== "string") return;
    const clean = raw.trim();
    if (!clean || seen.has(clean)) return;
    seen.add(clean);
    collected.push(clean);
  };

  if (Array.isArray(playlist.coverImages)) {
    for (const url of playlist.coverImages) {
      pushUnique(url);
      if (collected.length >= 4) break;
    }
  }

  if (collected.length < 4 && Array.isArray(playlist.mediaItems)) {
    for (const item of playlist.mediaItems) {
      if (!item || typeof item !== "object") continue;
      pushUnique(item.thumbnailUrl || item.artwork || item.coverUrl || item.image);
      if (collected.length >= 4) break;
    }
  }

  if (collected.length === 0) {
    pushUnique(playlist.coverUrl || playlist.coverImage || playlist.image);
  }

  return collected;
}
