import React, { useEffect, useState } from 'react';
import { BarChart3, TrendingUp, Film, Users, DollarSign, ShieldCheck, Radio, Download, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetAnalyticsOverviewQuery,
  useGetAnalyticsMediaQuery,
  useGetAnalyticsArtistsQuery,
  useGetAnalyticsRadioQuery,
  useGetAnalyticsMediaDetailQuery,
  useGetAnalyticsAudienceQuery,
  useGetAnalyticsCommerceQuery,
} from '../store/features/adminApi';
import MediaPreviewModal from '../components/MediaPreviewModal';
import OverviewTab from '../components/analytics/OverviewTab';
import ContentTab from '../components/analytics/ContentTab';
import ArtistsTab from '../components/analytics/ArtistsTab';
import RadioAnalyticsTab from '../components/analytics/RadioAnalyticsTab';
import AudienceTab from '../components/analytics/AudienceTab';
import CommerceTab from '../components/analytics/CommerceTab';
import { MediaDeepDiveModal, ArtistDeepDiveModal } from '../components/analytics/AnalyticsModals';
import { downloadAnalyticsCsv } from '../components/analytics/analyticsFormatters';

function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export default function Analytics() {
  const [activeTab, setActiveTab] = useState('overview');
  const [timeWindow, setTimeWindow] = useState('28d');
  const [exporting, setExporting] = useState(false);

  const [mediaSearch, setMediaSearch] = useState('');
  const [mediaType, setMediaType] = useState('all');
  const [mediaSortBy, setMediaSortBy] = useState('views');
  const [mediaSortOrder, setMediaSortOrder] = useState('desc');
  const [mediaPage, setMediaPage] = useState(1);

  const [artistSearch, setArtistSearch] = useState('');
  const [artistSortBy, setArtistSortBy] = useState('views');
  const [artistSortOrder, setArtistSortOrder] = useState('desc');
  const [artistPage, setArtistPage] = useState(1);

  const [inspectMediaId, setInspectMediaId] = useState(null);
  const [inspectArtist, setInspectArtist] = useState(null);
  const [previewMediaId, setPreviewMediaId] = useState(null);

  const debouncedMediaSearch = useDebouncedValue(mediaSearch);
  const debouncedArtistSearch = useDebouncedValue(artistSearch);

  const overviewQuery = useGetAnalyticsOverviewQuery({ window: timeWindow });
  const mediaQuery = useGetAnalyticsMediaQuery({
    window: timeWindow,
    search: debouncedMediaSearch.trim() || undefined,
    type: mediaType !== 'all' ? mediaType : undefined,
    sortBy: mediaSortBy,
    sortOrder: mediaSortOrder,
    page: mediaPage,
    limit: 20,
  });
  const artistQuery = useGetAnalyticsArtistsQuery({
    window: timeWindow,
    search: debouncedArtistSearch.trim() || undefined,
    sortBy: artistSortBy,
    sortOrder: artistSortOrder,
    page: artistPage,
    limit: 18,
  });
  const radioQuery = useGetAnalyticsRadioQuery(
    { window: timeWindow },
    { pollingInterval: activeTab === 'radio' ? 15000 : 0 }
  );
  const audienceQuery = useGetAnalyticsAudienceQuery({ window: timeWindow });
  const commerceQuery = useGetAnalyticsCommerceQuery({ window: timeWindow });
  const mediaDetailQuery = useGetAnalyticsMediaDetailQuery(inspectMediaId, {
    skip: !inspectMediaId,
  });

  const isAnyFetching =
    overviewQuery.isFetching ||
    mediaQuery.isFetching ||
    artistQuery.isFetching ||
    radioQuery.isFetching ||
    audienceQuery.isFetching ||
    commerceQuery.isFetching;

  const handleRefresh = () => {
    overviewQuery.refetch();
    mediaQuery.refetch();
    artistQuery.refetch();
    radioQuery.refetch();
    audienceQuery.refetch();
    commerceQuery.refetch();
  };

  const handleExport = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await downloadAnalyticsCsv({
        scope: activeTab === 'artists' ? 'artists' : 'media',
        window: timeWindow,
        search: activeTab === 'artists' ? artistSearch.trim() : mediaSearch.trim(),
        type: activeTab === 'artists' ? undefined : mediaType,
        sortBy: activeTab === 'artists' ? artistSortBy : mediaSortBy,
        sortOrder: activeTab === 'artists' ? artistSortOrder : mediaSortOrder,
      });
      toast.success('Analytics CSV downloaded');
    } catch (e) {
      toast.error(e.message || 'CSV export failed');
    } finally {
      setExporting(false);
    }
  };

  const tabs = [
    { id: 'overview', label: 'Platform Overview', icon: TrendingUp },
    { id: 'content', label: 'Content Performance', icon: Film, count: mediaQuery.data?.pagination?.total },
    { id: 'artists', label: 'Creators & Artists', icon: Users, count: artistQuery.data?.pagination?.total },
    { id: 'radio', label: 'Radio & Stations', icon: Radio, count: radioQuery.data?.summary?.liveListenersNow },
    { id: 'audience', label: 'Audience & Funnel', icon: ShieldCheck },
    { id: 'commerce', label: 'Commerce & Revenue', icon: DollarSign },
  ];

  return (
    <div className="bg-black text-white min-h-screen w-full min-w-0 overflow-x-hidden p-4 sm:p-6 lg:p-8 font-inter">
      <div className="max-w-[1440px] mx-auto w-full min-w-0">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-6">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] flex-shrink-0">
            <BarChart3 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">Analytics Studio</h1>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#FF725E]/20 text-[#FF725E] border border-[#FF725E]/30 uppercase tracking-wider">
                Live Telemetry
              </span>
            </div>
            <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
              Real-time playback streams, retention, creator attribution, audience conversion, and revenue analytics
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <div className="flex items-center bg-gray-900 border border-gray-800 rounded-xl p-1 gap-1 flex-wrap">
            {[
              { label: '7D', val: '7d' },
              { label: '28D', val: '28d' },
              { label: '90D', val: '90d' },
              { label: 'All Time', val: 'all' },
            ].map((w) => (
              <button
                key={w.val}
                onClick={() => setTimeWindow(w.val)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  timeWindow === w.val
                    ? 'bg-[#FF725E] text-white shadow-md'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800'
                }`}
              >
                {w.label}
              </button>
            ))}
          </div>

          <button
            onClick={handleRefresh}
            title="Refresh All Analytics"
            className="p-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-xl text-gray-300 hover:text-white transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${isAnyFetching ? 'animate-spin text-[#FF725E]' : ''}`} />
          </button>

          {(activeTab === 'content' || activeTab === 'artists') && (
            <button
              onClick={handleExport}
              disabled={exporting}
              className="px-3 py-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 rounded-xl text-xs font-semibold text-gray-200 hover:text-white transition-colors flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#FF725E]" />
              <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 sm:gap-5 mb-6 border-b border-gray-800 pb-2">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`pb-3 text-xs sm:text-sm font-semibold border-b-2 transition-colors font-lexend flex items-center gap-2 whitespace-nowrap ${
                isActive ? 'text-white border-[#FF725E]' : 'text-gray-400 border-transparent hover:text-gray-200'
              }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? 'text-[#FF725E]' : 'text-gray-500'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 font-mono">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {activeTab === 'overview' && (
        <OverviewTab
          overviewData={overviewQuery.data}
          timeWindow={timeWindow}
          isLoading={overviewQuery.isLoading}
          error={overviewQuery.error}
          onRetry={overviewQuery.refetch}
          onInspectMedia={setInspectMediaId}
          onExploreContent={() => setActiveTab('content')}
        />
      )}

      {activeTab === 'content' && (
        <ContentTab
          mediaData={mediaQuery.data}
          isLoading={mediaQuery.isLoading}
          error={mediaQuery.error}
          onRetry={mediaQuery.refetch}
          search={mediaSearch}
          onSearchChange={(val) => {
            setMediaSearch(val);
            setMediaPage(1);
          }}
          mediaType={mediaType}
          onMediaTypeChange={(val) => {
            setMediaType(val);
            setMediaPage(1);
          }}
          sortBy={mediaSortBy}
          onSortByChange={setMediaSortBy}
          sortOrder={mediaSortOrder}
          onToggleSortOrder={() => setMediaSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
          onPageChange={setMediaPage}
          onInspectMedia={setInspectMediaId}
          onPreviewMedia={setPreviewMediaId}
        />
      )}

      {activeTab === 'artists' && (
        <ArtistsTab
          artistData={artistQuery.data}
          isLoading={artistQuery.isLoading}
          error={artistQuery.error}
          onRetry={artistQuery.refetch}
          search={artistSearch}
          onSearchChange={(val) => {
            setArtistSearch(val);
            setArtistPage(1);
          }}
          sortBy={artistSortBy}
          onSortByChange={setArtistSortBy}
          sortOrder={artistSortOrder}
          onToggleSortOrder={() => setArtistSortOrder((o) => (o === 'desc' ? 'asc' : 'desc'))}
          onPageChange={setArtistPage}
          onSelectArtist={setInspectArtist}
        />
      )}

      {activeTab === 'radio' && (
        <RadioAnalyticsTab
          radioData={radioQuery.data}
          timeWindow={timeWindow}
          isLoading={radioQuery.isLoading}
          error={radioQuery.error}
          onRetry={radioQuery.refetch}
        />
      )}

      {activeTab === 'audience' && (
        <AudienceTab
          audienceData={audienceQuery.data}
          isLoading={audienceQuery.isLoading}
          error={audienceQuery.error}
          onRetry={audienceQuery.refetch}
          timeWindow={timeWindow}
        />
      )}

      {activeTab === 'commerce' && (
        <CommerceTab
          commerceData={commerceQuery.data}
          isLoading={commerceQuery.isLoading}
          error={commerceQuery.error}
          onRetry={commerceQuery.refetch}
          timeWindow={timeWindow}
        />
      )}

      <MediaDeepDiveModal
        mediaId={inspectMediaId}
        data={mediaDetailQuery.data}
        isLoading={mediaDetailQuery.isLoading || mediaDetailQuery.isFetching}
        error={mediaDetailQuery.error}
        onClose={() => setInspectMediaId(null)}
        onPreview={setPreviewMediaId}
      />

      <ArtistDeepDiveModal
        artist={inspectArtist}
        timeWindow={timeWindow}
        onClose={() => setInspectArtist(null)}
        onSelectMedia={setInspectMediaId}
      />

      <MediaPreviewModal
        isOpen={Boolean(previewMediaId)}
        mediaId={previewMediaId}
        onClose={() => setPreviewMediaId(null)}
      />
      </div>
    </div>
  );
}
