import React, { useState } from 'react';
import {
  Search,
  Pin,
  Sparkles,
  CalendarClock,
  Save,
  Film,
  Disc3,
  ListMusic,
  ShoppingBag,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetMerchandisingOverviewQuery,
  useUpdateMerchandisingItemMutation,
} from '../../store/features/adminApi';

const SECTIONS = [
  { key: 'media', label: 'Tracks & Videos', icon: Film, hasSchedule: true, hasFeatured: false },
  { key: 'albums', label: 'Albums & EPs', icon: Disc3, hasSchedule: true, hasFeatured: false },
  { key: 'playlists', label: 'Curated Playlists', icon: ListMusic, hasSchedule: false, hasFeatured: true },
  { key: 'products', label: 'Store Products', icon: ShoppingBag, hasSchedule: false, hasFeatured: true },
];

const API_ENTITY = {
  media: 'media',
  albums: 'album',
  playlists: 'playlist',
  products: 'product',
};

function toLocalDateInput(val) {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function EditorialMerchandisingPanel() {
  const [section, setSection] = useState('media');
  const [search, setSearch] = useState('');
  const [drafts, setDrafts] = useState({});

  const { data, isLoading, isFetching, refetch } = useGetMerchandisingOverviewQuery(search);
  const [updateItem, { isLoading: isSaving }] = useUpdateMerchandisingItemMutation();

  const meta = SECTIONS.find((s) => s.key === section) || SECTIONS[0];
  const entityType = API_ENTITY[section];
  const rows = data?.[section] || [];

  const getDraft = (item) =>
    drafts[`${section}:${item._id}`] || {
      editorialPriority: item.editorialPriority ?? 0,
      isFeatured: Boolean(item.isFeatured),
      scheduledPublishAt: toLocalDateInput(item.scheduledPublishAt),
    };

  const setField = (item, field, value) => {
    const key = `${section}:${item._id}`;
    const current = getDraft(item);
    setDrafts((prev) => ({
      ...prev,
      [key]: { ...current, [field]: value },
    }));
  };

  const handleSave = async (item) => {
    const d = getDraft(item);
    try {
      const payload = {
        entityType,
        id: item._id,
        editorialPriority: Number(d.editorialPriority || 0),
        ...(meta.hasFeatured ? { isFeatured: Boolean(d.isFeatured) } : {}),
        ...(meta.hasSchedule
          ? {
              scheduledPublishAt: d.scheduledPublishAt
                ? new Date(d.scheduledPublishAt).toISOString()
                : null,
            }
          : {}),
      };
      await updateItem(payload).unwrap();
      toast.success(`Updated merchandising rules for "${item.title || item.name}"`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save merchandising rules.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-gray-950 border border-gray-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white font-lexend flex items-center gap-2">
            <Pin className="w-4 h-4 text-[#FF725E]" />
            <span>Dynamic Merchandising &amp; Scheduled Release Drops</span>
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            Control what appears first in Music Collision Radio APIs (higher priority sorts higher) and schedule future automatic release drops without updating the app.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, playlist, product..."
              className="bg-gray-900 border border-gray-800 rounded-xl pl-8 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] w-56"
            />
          </div>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-gray-900 border border-gray-800 text-gray-300 hover:text-white"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Category Switcher */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => {
          const Icon = s.icon;
          const active = section === s.key;
          return (
            <button
              key={s.key}
              type="button"
              onClick={() => setSection(s.key)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-2 border transition-colors ${
                active
                  ? 'bg-[#FF725E] text-white border-[#FF725E]'
                  : 'bg-gray-900 text-gray-300 border-gray-800 hover:border-gray-700'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{s.label}</span>
            </button>
          );
        })}
      </div>

      {/* Rows */}
      {isLoading ? (
        <div className="p-12 text-center text-xs text-gray-400">Loading merchandising items...</div>
      ) : rows.length === 0 ? (
        <div className="p-12 text-center bg-gray-950 border border-gray-800 rounded-2xl text-xs text-gray-500">
          No matching items found.
        </div>
      ) : (
        <div className="space-y-2.5">
          {rows.map((item) => {
            const d = getDraft(item);
            const title = item.title || item.name || 'Untitled';
            const subtitle =
              item.artistName ||
              item.category ||
              (item.creatorType ? `${item.creatorType} · ${item.visibility}` : item.type || '');
            const thumb = item.thumbnailUrl || item.coverUrl || item.images?.[0] || '';

            return (
              <div
                key={item._id}
                className="bg-gray-950 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={title}
                      className="w-12 h-12 rounded-xl object-cover border border-gray-800 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-gray-900 border border-gray-800 flex items-center justify-center text-gray-600 shrink-0">
                      <Sparkles className="w-4 h-4" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-white truncate">{title}</span>
                      {(item.editorialPriority || 0) > 0 && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/30 font-semibold">
                          Pinned +{item.editorialPriority}
                        </span>
                      )}
                      {item.scheduledPublishAt && !item.isPublished && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30 font-semibold">
                          Scheduled Drop
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{subtitle}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1">
                      Pin Priority (-100 to 1000)
                    </label>
                    <input
                      type="number"
                      min="-100"
                      max="1000"
                      value={d.editorialPriority}
                      onChange={(e) => setField(item, 'editorialPriority', e.target.value)}
                      className="w-24 bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>

                  {meta.hasFeatured && (
                    <label className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-900 border border-gray-800 text-xs text-gray-200 cursor-pointer mt-4">
                      <input
                        type="checkbox"
                        checked={d.isFeatured}
                        onChange={(e) => setField(item, 'isFeatured', e.target.checked)}
                        className="accent-[#FF725E]"
                      />
                      <span>Featured</span>
                    </label>
                  )}

                  {meta.hasSchedule && (
                    <div>
                      <label className="block text-[10px] text-gray-400 mb-1 flex items-center gap-1">
                        <CalendarClock className="w-3 h-3 text-[#FF725E]" />
                        <span>Scheduled Drop (Local)</span>
                      </label>
                      <input
                        type="datetime-local"
                        value={d.scheduledPublishAt}
                        onChange={(e) => setField(item, 'scheduledPublishAt', e.target.value)}
                        className="bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => handleSave(item)}
                    className="mt-4 px-3.5 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d47] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
