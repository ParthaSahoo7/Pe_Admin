import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Bell,
  Send,
  Smartphone,
  CheckCircle2,
  Radio,
  RefreshCw,
  Sparkles,
  Calendar,
  Clock,
  Trash2,
  Image as ImageIcon,
  Upload,
  Users,
  MousePointerClick,
  FlaskConical,
  Search,
  Music,
  ShoppingBag,
  Compass,
  X,
  BarChart3,
  AlertTriangle,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
import ImageCropperModal from '../components/ImageCropperModal';
import {
  useGetPushStatsQuery,
  useEstimatePushReachMutation,
  useGetBroadcastsQuery,
  useGetBroadcastDetailsQuery,
  useSendBroadcastMutation,
  useCancelBroadcastMutation,
  useGetAdminArtistsQuery,
  useGetAdminMediaQuery,
  useGetProductsQuery,
  useGetBroadcastImagePresignedUrlMutation,
  useGetBannerImagePresignedUrlMutation,
} from '../store/features/adminApi';

const APP_DESTINATIONS = [
  { label: 'App Home (Default)', path: '/(tabs)/home' },
  { label: 'Live Radio', path: '/(tabs)/radio' },
  { label: 'Merch Store', path: '/(tabs)/store' },
  { label: 'VIP Subscriptions', path: '/(tabs)/profile/subscriptionManagement' },
  { label: 'Search & Discover', path: '/(tabs)/search' },
  { label: 'My Library', path: '/(tabs)/library' },
  { label: 'Order History', path: '/(tabs)/profile/orderHistory' },
  { label: 'Notifications Inbox', path: '/notifications' },
];

const AUDIENCE_SEGMENTS = [
  { value: 'all', label: 'All Registered Devices (Global)' },
  { value: 'subscribers', label: 'VIP Subscribers Only' },
  { value: 'free_users', label: 'Free Listeners (Upgrade Upsell)' },
  { value: 'artist_followers', label: 'Followers of Specific Artist' },
  { value: 'recently_active', label: 'Recently Active Listeners (Last 14d)' },
  { value: 'dormant', label: 'Dormant Listeners (Re-engagement 14d+)' },
  { value: 'test_user', label: 'Single Test User (By Email)' },
];

const QUICK_TEMPLATES = [
  {
    id: 'release',
    label: 'New Release Drop',
    subtitle: 'NEW RELEASE',
    title: 'Fresh Music Just Dropped',
    body: 'Tap to stream the latest exclusive release now on Music Collision Radio.',
    category: 'releases',
    ctaLabel: 'Listen Now',
    destinationMode: 'media',
  },
  {
    id: 'radio',
    label: 'Live Radio Set',
    subtitle: 'ON AIR NOW',
    title: 'Live Radio Mix Starting Now',
    body: 'Tune in to Music Collision Radio for non-stop curated tracks and exclusives.',
    category: 'broadcast',
    ctaLabel: 'Tune In',
    destinationMode: 'screen',
    destinationPath: '/(tabs)/radio',
  },
  {
    id: 'merch',
    label: 'Merch Flash Sale',
    subtitle: 'LIMITED DROP',
    title: 'Limited Merch Restock Live',
    body: 'Exclusive artist hoodies, vinyls & collectibles are live in the Store before they sell out.',
    category: 'broadcast',
    ctaLabel: 'Shop Drop',
    destinationMode: 'product',
  },
  {
    id: 'vip',
    label: 'VIP Upgrade Offer',
    subtitle: 'VIP ACCESS',
    title: 'Unlock Ad-Free Hi-Fi Streaming',
    body: 'Upgrade to VIP on Music Collision Radio for offline downloads and early drops.',
    category: 'broadcast',
    ctaLabel: 'Go VIP',
    destinationMode: 'screen',
    destinationPath: '/(tabs)/profile/subscriptionManagement',
    segment: 'free_users',
  },
];

const DEFAULT_AUTO_CTAS = new Set([
  '',
  'Listen Now',
  'Shop Drop',
  'Tune In',
  'Shop Store',
  'Go VIP',
  'Open App',
  'Open',
]);

function defaultCtaForDestination(mode, path = '') {
  if (mode === 'media') return 'Listen Now';
  if (mode === 'product') return 'Shop Drop';
  if (path.includes('/radio')) return 'Tune In';
  if (path.includes('/store')) return 'Shop Store';
  if (path.includes('/subscriptionManagement')) return 'Go VIP';
  return 'Open App';
}

const INITIAL_FORM = {
  title: '',
  subtitle: '',
  body: '',
  imageUrl: '',
  ctaLabel: 'Open App',
  category: 'broadcast',
  segment: 'all',
  artistId: '',
  platform: 'all',
  testEmail: '',
  destinationMode: 'screen', // 'screen' | 'media' | 'product'
  destinationPath: '/(tabs)/home',
  mediaId: '',
  productId: '',
  timing: 'immediate',
  scheduledAt: '',
};

const BroadcastArtwork = ({ src, alt = '', className = '', fallback }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    return fallback ?? null;
  }

  return (
    <img
      src={src}
      alt={alt}
      onError={() => setFailed(true)}
      className={className}
    />
  );
};

const BroadcastNotifications = () => {
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const { data: stats, isLoading: isStatsLoading, refetch: refetchStats } = useGetPushStatsQuery();
  const { data: broadcasts, isLoading: isBroadcastsLoading, refetch: refetchBroadcasts } = useGetBroadcastsQuery();
  const { data: artists } = useGetAdminArtistsQuery();
  const { data: mediaList } = useGetAdminMediaQuery({ limit: 50, status: 'approved' });
  const { data: productsData } = useGetProductsQuery();

  const [sendBroadcast, { isLoading: isSending }] = useSendBroadcastMutation();
  const [cancelBroadcast, { isLoading: isDeletingBroadcast }] = useCancelBroadcastMutation();
  const [estimateReach, { data: reachData, isLoading: isEstimating }] = useEstimatePushReachMutation();
  const [getBroadcastImagePresignedUrl] = useGetBroadcastImagePresignedUrlMutation();
  const [getBannerPresignedUrl] = useGetBannerImagePresignedUrlMutation();

  const [formData, setFormData] = useState(INITIAL_FORM);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatusFilter, setHistoryStatusFilter] = useState('all');
  const [selectedCampaignKey, setSelectedCampaignKey] = useState('');
  const [previewPlatform, setPreviewPlatform] = useState('android');
  const [previewExpanded, setPreviewExpanded] = useState(true);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [pendingBroadcastCrop, setPendingBroadcastCrop] = useState(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const {
    data: campaignDetails,
    isFetching: isDetailsFetching,
    error: campaignDetailsError,
    refetch: refetchCampaignDetails,
  } = useGetBroadcastDetailsQuery(selectedCampaignKey, {
    skip: !selectedCampaignKey,
  });

  const artistList = useMemo(() => (Array.isArray(artists) ? artists : []), [artists]);
  const mediaOptions = useMemo(() => (Array.isArray(mediaList) ? mediaList : []), [mediaList]);
  const productOptions = useMemo(() => {
    if (Array.isArray(productsData)) return productsData;
    if (Array.isArray(productsData?.products)) return productsData.products;
    return [];
  }, [productsData]);
  const campaignList = useMemo(() => (Array.isArray(broadcasts) ? broadcasts : []), [broadcasts]);

  // Debounced reach estimate
  useEffect(() => {
    const timer = setTimeout(() => {
      estimateReach({
        segment: formData.segment,
        ...(formData.segment === 'artist_followers' && formData.artistId ? { artistId: formData.artistId } : {}),
        platform: formData.platform,
        ...(formData.segment === 'test_user' && formData.testEmail ? { testEmail: formData.testEmail } : {}),
      }).catch(() => {});
    }, 350);
    return () => clearTimeout(timer);
  }, [formData.segment, formData.artistId, formData.platform, formData.testEmail, estimateReach]);

  const filteredMedia = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return mediaOptions.slice(0, 25);
    return mediaOptions.filter(
      (m) =>
        m.title?.toLowerCase().includes(q) ||
        m.artistName?.toLowerCase().includes(q) ||
        m.type?.toLowerCase().includes(q)
    );
  }, [mediaOptions, catalogSearch]);

  const filteredProducts = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return productOptions.slice(0, 25);
    return productOptions.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.title?.toLowerCase().includes(q) ||
        p.category?.toLowerCase().includes(q)
    );
  }, [productOptions, catalogSearch]);

  const historySummary = useMemo(() => {
    return campaignList.reduce(
      (acc, c) => {
        acc.total += 1;
        if (c.status === 'scheduled') acc.scheduled += 1;
        if (c.status === 'delivered') acc.delivered += 1;
        if (c.status === 'failed') acc.failed += 1;
        acc.totalDelivered += c.deliveredCount || 0;
        acc.totalOpened += c.openedCount || 0;
        return acc;
      },
      { total: 0, scheduled: 0, delivered: 0, failed: 0, totalDelivered: 0, totalOpened: 0 }
    );
  }, [campaignList]);

  const filteredCampaigns = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return campaignList.filter((c) => {
      if (historyStatusFilter !== 'all' && c.status !== historyStatusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        c.title?.toLowerCase().includes(q) ||
        c.body?.toLowerCase().includes(q) ||
        c.subtitle?.toLowerCase().includes(q) ||
        c.segment?.toLowerCase().includes(q) ||
        c.eventKey?.toLowerCase().includes(q)
      );
    });
  }, [campaignList, historySearch, historyStatusFilter]);

  const handleRefresh = () => {
    refetchStats();
    refetchBroadcasts();
    toast.info('Refreshed push notification metrics.');
  };

  const applyTemplate = (tpl) => {
    setFormData((prev) => ({
      ...prev,
      title: tpl.title,
      subtitle: tpl.subtitle,
      body: tpl.body,
      category: tpl.category,
      ctaLabel: tpl.ctaLabel,
      destinationMode: tpl.destinationMode || 'screen',
      destinationPath: tpl.destinationPath || prev.destinationPath,
      segment: tpl.segment || prev.segment,
    }));
    toast.success(`Loaded "${tpl.label}" preset.`);
  };

  const handleSelectMedia = (mediaId) => {
    const chosen = mediaOptions.find((m) => m._id === mediaId);
    setFormData((prev) => ({
      ...prev,
      mediaId,
      imageUrl: chosen?.thumbnailUrl || prev.imageUrl,
      title: prev.title.trim() ? prev.title : chosen?.title || prev.title,
    }));
  };

  const handleSelectProduct = (productId) => {
    const chosen = productOptions.find((p) => p._id === productId);
    const img = chosen?.images?.[0] || chosen?.imageUrl || '';
    setFormData((prev) => ({
      ...prev,
      productId,
      imageUrl: img || prev.imageUrl,
      title: prev.title.trim() ? prev.title : chosen?.name || chosen?.title || prev.title,
    }));
  };

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    setPendingBroadcastCrop(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const uploadCroppedBroadcastImage = async (file) => {
    if (!file) return;
    setUploadingImage(true);
    try {
      const requestPayload = {
        filename: file.name,
        contentType: file.type || 'image/jpeg',
      };
      let presignRes;
      try {
        presignRes = await getBroadcastImagePresignedUrl(requestPayload).unwrap();
      } catch (err) {
        if (err?.status === 404) {
          presignRes = await getBannerPresignedUrl(requestPayload).unwrap();
        } else {
          throw err;
        }
      }
      const { presignedUrl, publicUrl, contentType } = presignRes?.data || presignRes;
      const uploadRes = await fetch(presignedUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType || file.type || 'image/jpeg' },
        body: file,
      });
      if (!uploadRes.ok) throw new Error('S3 upload failed');
      setFormData((prev) => ({ ...prev, imageUrl: publicUrl }));
      toast.success('Notification artwork uploaded.');
    } catch {
      toast.error('Could not upload image. You can also paste an HTTPS image URL.');
    } finally {
      setUploadingImage(false);
    }
  };

  const buildDestinationPayload = () => {
    if (formData.destinationMode === 'media') {
      const id = formData.mediaId.trim();
      return { type: 'media', id, path: `/media/${id}` };
    }
    if (formData.destinationMode === 'product') {
      const id = formData.productId.trim();
      return { type: 'broadcast', path: `/(tabs)/store/${id}` };
    }
    return { type: 'broadcast', path: formData.destinationPath || '/(tabs)/home' };
  };

  const validateForm = () => {
    if (!formData.title.trim() || !formData.body.trim()) {
      toast.error('Title and message body are required.');
      return false;
    }
    if (formData.destinationMode === 'media' && !/^[a-f0-9]{24}$/i.test(formData.mediaId.trim())) {
      toast.error('Select a release or enter a valid 24-character Media ID.');
      return false;
    }
    if (formData.destinationMode === 'product' && !/^[a-f0-9]{24}$/i.test(formData.productId.trim())) {
      toast.error('Select a store product to link.');
      return false;
    }
    if (formData.segment === 'artist_followers' && !formData.artistId) {
      toast.error('Choose an artist for follower targeting.');
      return false;
    }
    return true;
  };

  const handleSend = (e) => {
    e.preventDefault();
    if (!validateForm()) return;
    if (formData.timing === 'scheduled') {
      if (!formData.scheduledAt) {
        toast.error('Please select a future date and time for scheduling.');
        return;
      }
      const schedTime = new Date(formData.scheduledAt).getTime();
      if (isNaN(schedTime) || schedTime <= Date.now()) {
        toast.error('Scheduled date and time must be in the future.');
        return;
      }
    }
    setShowConfirmModal(true);
  };

  const handleSendTest = async () => {
    if (!validateForm()) return;
    try {
      const res = await sendBroadcast({
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim(),
        body: formData.body.trim(),
        imageUrl: formData.imageUrl.trim(),
        ctaLabel: formData.ctaLabel.trim(),
        category: formData.category,
        segment: 'test_user',
        testEmail: formData.testEmail.trim(),
        platform: formData.platform,
        data: buildDestinationPayload(),
        isTest: true,
      }).unwrap();
      toast.success(res?.message || 'Test push sent!');
      refetchBroadcasts();
      refetchStats();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to send test push.');
    }
  };

  const executeBroadcast = async () => {
    try {
      const payload = {
        title: formData.title.trim(),
        subtitle: formData.subtitle.trim(),
        body: formData.body.trim(),
        imageUrl: formData.imageUrl.trim(),
        ctaLabel: formData.ctaLabel.trim(),
        category: formData.category,
        segment: formData.segment,
        platform: formData.platform,
        ...(formData.segment === 'artist_followers' && formData.artistId
          ? { artistId: formData.artistId }
          : {}),
        ...(formData.segment === 'test_user' && formData.testEmail.trim()
          ? { testEmail: formData.testEmail.trim() }
          : {}),
        data: buildDestinationPayload(),
        ...(formData.timing === 'scheduled' && formData.scheduledAt
          ? { scheduledAt: new Date(formData.scheduledAt).toISOString() }
          : {}),
      };

      const res = await sendBroadcast(payload).unwrap();
      toast.success(
        res?.message ||
          (formData.timing === 'scheduled'
            ? 'Broadcast scheduled successfully!'
            : 'Broadcast queued successfully!')
      );

      setFormData(INITIAL_FORM);
      setCatalogSearch('');
      setShowConfirmModal(false);
      refetchBroadcasts();
      refetchStats();
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to dispatch broadcast');
    } finally {
      setShowConfirmModal(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'delivered':
      case 'receipt':
        return 'bg-emerald-900/40 text-emerald-300 border-emerald-800';
      case 'scheduled':
        return 'bg-amber-900/40 text-amber-300 border-amber-800';
      case 'queued':
      case 'processing':
        return 'bg-blue-900/40 text-blue-300 border-blue-800';
      case 'failed':
        return 'bg-red-900/40 text-red-300 border-red-800';
      default:
        return 'bg-gray-800 text-gray-400 border-gray-700';
    }
  };

  return (
    <div className="bg-black text-white min-h-screen w-full min-w-0 overflow-x-hidden p-4 sm:p-6 font-inter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white transition-colors flex-shrink-0"
            title="Go Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-xl sm:text-2xl font-semibold font-lexend truncate">
              Music Collision Radio — Broadcast Studio
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
              Design rich push campaigns with artwork, audience segments, deep links, and live CTR analytics
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 text-gray-300 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh Metrics</span>
        </button>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Registered Devices</span>
            <Smartphone className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-2xl font-extrabold text-white font-lexend mt-2">
            {isStatsLoading ? '...' : stats?.deviceCount ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {stats?.androidCount ?? 0} Android · {stats?.iosCount ?? 0} iOS
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Queued / Scheduled</span>
            <Radio className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-2xl font-extrabold text-white font-lexend mt-2">
            {isStatsLoading ? '...' : stats?.queuedCount ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {stats?.scheduledCount ?? 0} upcoming schedules
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Delivered Receipts</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-extrabold text-white font-lexend mt-2">
            {isStatsLoading ? '...' : stats?.deliveredCount ?? 0}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {stats?.failedCount ? `${stats.failedCount} failed` : 'FCM & APNs confirmed'}
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Campaign Open Rate</span>
            <MousePointerClick className="w-4 h-4 text-purple-400" />
          </div>
          <p className="text-2xl font-extrabold text-white font-lexend mt-2">
            {isStatsLoading ? '...' : `${stats?.openRate ?? 0}%`}
          </p>
          <p className="text-[11px] text-gray-500 mt-1">
            {stats?.openedCount ?? 0} tracked user opens
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Push Gateway</span>
            <Bell className="w-4 h-4 text-[#FF725E]" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                stats?.configured ? 'bg-emerald-400 animate-pulse' : 'bg-yellow-400'
              }`}
            />
            <span className="font-lexend font-bold text-base text-white">
              {stats?.configured ? 'Online' : 'Standby'}
            </span>
          </div>
          <p className="text-[11px] text-gray-500 mt-1">
            {stats?.configured ? 'Expo + FCM V1 Live' : 'Set PUSH_ENABLED=true'}
          </p>
        </div>
      </div>

      {/* Main Grid: Studio Composer & Live Device Preview */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">
        {/* Studio Form */}
        <div className="xl:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#FF725E]" />
              <h2 className="text-lg font-bold font-lexend text-white">Campaign Composer</h2>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 transition-colors"
                >
                  + {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSend} className="space-y-4 text-sm">
            {/* Title & Subtitle */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Notification Title *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  placeholder="e.g. Midnight Acoustic Sessions Out Now"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Badge / Subtitle Tag</label>
                <input
                  type="text"
                  maxLength={40}
                  placeholder="e.g. NEW DROP"
                  value={formData.subtitle}
                  onChange={(e) => setFormData({ ...formData, subtitle: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>
            </div>

            {/* Body */}
            <div>
              <label className="block text-gray-300 text-xs mb-1.5 font-medium">Notification Body *</label>
              <textarea
                rows={3}
                required
                maxLength={300}
                placeholder="Write a crisp hook that makes listeners tap immediately."
                value={formData.body}
                onChange={(e) => setFormData({ ...formData, body: e.target.value })}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3.5 py-2 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
              <div className="flex justify-between text-[11px] text-gray-500 mt-1">
                <span>Tip: Lockscreens show ~110 chars before expanding</span>
                <span>{formData.body.length}/300</span>
              </div>
            </div>

            {/* Visual Destination Picker */}
            <div className="bg-gray-950/60 border border-gray-800 rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-gray-200">Tap Destination & Deep Link</label>
                <div className="flex gap-1.5">
                  {[
                    { id: 'screen', label: 'App Tab / Screen', icon: Compass },
                    { id: 'media', label: 'Music / Movie', icon: Music },
                    { id: 'product', label: 'Merch Product', icon: ShoppingBag },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            destinationMode: mode.id,
                            ctaLabel: DEFAULT_AUTO_CTAS.has(prev.ctaLabel.trim())
                              ? defaultCtaForDestination(mode.id, prev.destinationPath)
                              : prev.ctaLabel,
                          }))
                        }
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                          formData.destinationMode === mode.id
                            ? 'bg-[#FF725E] text-white border-[#FF725E]'
                            : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-700'
                        }`}
                      >
                        <Icon className="w-3 h-3" />
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {formData.destinationMode === 'screen' && (
                <div>
                  <select
                    value={formData.destinationPath}
                    onChange={(e) => {
                      const nextPath = e.target.value;
                      setFormData((prev) => ({
                        ...prev,
                        destinationPath: nextPath,
                        ctaLabel: DEFAULT_AUTO_CTAS.has(prev.ctaLabel.trim())
                          ? defaultCtaForDestination('screen', nextPath)
                          : prev.ctaLabel,
                      }));
                    }}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                  >
                    {APP_DESTINATIONS.map((opt) => (
                      <option key={opt.path} value={opt.path}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {formData.destinationMode === 'media' && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Filter releases by title, artist, or type..."
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={formData.mediaId}
                      onChange={(e) => handleSelectMedia(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                    >
                      <option value="">-- Pick a Release (auto-fills cover art) --</option>
                      {filteredMedia.map((m) => (
                        <option key={m._id} value={m._id}>
                          [{m.type?.toUpperCase()}] {m.title} {m.artistName ? `— ${m.artistName}` : ''}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder="Or paste 24-char Media ID"
                      value={formData.mediaId}
                      onChange={(e) => setFormData({ ...formData, mediaId: e.target.value })}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white font-mono text-xs placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>
              )}

              {formData.destinationMode === 'product' && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="Filter merch products by name or category..."
                      value={catalogSearch}
                      onChange={(e) => setCatalogSearch(e.target.value)}
                      className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <select
                    value={formData.productId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                  >
                    <option value="">-- Pick a Store Product (auto-fills image) --</option>
                    {filteredProducts.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name || p.title} {p.price ? `— $${p.price}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Rich Cover Artwork & Action Button */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
              <div className="sm:col-span-2">
                <label className="block text-gray-300 text-xs mb-1.5 font-medium flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-[#FF725E]" />
                  <span>Rich Notification Artwork URL (Shows on Lockscreen & Inbox)</span>
                </label>
                <div className="flex gap-2 items-center">
                  {formData.imageUrl.trim() && (
                    <BroadcastArtwork
                      src={formData.imageUrl.trim()}
                      alt="Uploaded artwork preview"
                      className="w-10 h-10 rounded-lg object-cover border border-gray-700 flex-shrink-0"
                      fallback={
                        <div
                          className="w-10 h-10 rounded-lg bg-gray-800 border border-amber-700/60 flex items-center justify-center flex-shrink-0"
                          title="Artwork URL could not be loaded"
                        >
                          <ImageIcon className="w-4 h-4 text-amber-400" />
                        </div>
                      }
                    />
                  )}
                  <input
                    type="url"
                    placeholder="https://... (auto-filled when selecting a release or upload)"
                    value={formData.imageUrl}
                    onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                    className="flex-1 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                  />
                  {formData.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, imageUrl: '' })}
                      className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400"
                      title="Clear artwork"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-xs text-gray-200 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingImage ? 'Uploading...' : 'Upload'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Primary Action Label</label>
                <input
                  type="text"
                  maxLength={30}
                  placeholder="e.g. Listen Now"
                  value={formData.ctaLabel}
                  onChange={(e) => setFormData({ ...formData, ctaLabel: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>
            </div>

            {/* Audience Segmentation & Category */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Audience Segment</label>
                <select
                  value={formData.segment}
                  onChange={(e) => setFormData({ ...formData, segment: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                >
                  {AUDIENCE_SEGMENTS.map((seg) => (
                    <option key={seg.value} value={seg.value}>
                      {seg.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Device Platform</label>
                <select
                  value={formData.platform}
                  onChange={(e) => setFormData({ ...formData, platform: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                >
                  <option value="all">All Platforms (Android + iOS)</option>
                  <option value="android">Android Devices Only</option>
                  <option value="ios">iOS Devices Only</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Preference Channel</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                >
                  <option value="broadcast">Global Announcement</option>
                  <option value="releases">Release Drops (Opted-In)</option>
                  <option value="orders">Order & Merch Alerts (Opted-In)</option>
                </select>
              </div>
            </div>

            {formData.segment === 'artist_followers' && (
              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Select Target Artist *</label>
                <select
                  value={formData.artistId}
                  onChange={(e) => setFormData({ ...formData, artistId: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                >
                  <option value="">-- Choose an Artist --</option>
                  {artistList.map((a) => (
                    <option key={a._id} value={a._id}>
                      {a.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Test email input (shown if test_user selected OR collapsed helper) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-gray-800/60 border border-gray-700/70 rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs text-gray-300">
                <Users className="w-4 h-4 text-[#FF725E] flex-shrink-0" />
                <span>
                  Estimated Reach:{' '}
                  <strong className="text-white">
                    {isEstimating ? 'Calculating...' : `${reachData?.deviceCount ?? 0} device(s)`}
                  </strong>
                  {typeof reachData?.userCount === 'number' && (
                    <span className="text-gray-400"> across {reachData.userCount} user account(s)</span>
                  )}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="email"
                  placeholder="Optional test email (defaults to yours)"
                  value={formData.testEmail}
                  onChange={(e) => setFormData({ ...formData, testEmail: e.target.value })}
                  className="bg-gray-900 border border-gray-700 rounded-lg px-2.5 py-1 text-xs text-white placeholder-gray-500 w-56 focus:outline-none focus:border-[#FF725E]"
                />
              </div>
            </div>

            {/* Delivery Timing */}
            <div>
              <label className="block text-gray-300 text-xs mb-1.5 font-medium">Delivery Timing</label>
              <div className="grid grid-cols-2 gap-3 mb-2">
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, timing: 'immediate' })}
                  className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                    formData.timing === 'immediate'
                      ? 'bg-[#FF725E] text-white border-[#FF725E]'
                      : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-750'
                  }`}
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Immediately</span>
                </button>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, timing: 'scheduled' })}
                  className={`py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition-colors ${
                    formData.timing === 'scheduled'
                      ? 'bg-[#FF725E] text-white border-[#FF725E]'
                      : 'bg-gray-800 text-gray-300 border-gray-700 hover:bg-gray-750'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Schedule for Later</span>
                </button>
              </div>

              {formData.timing === 'scheduled' && (
                <div className="bg-gray-850 p-3 rounded-xl border border-gray-700/80 mt-2">
                  <label className="block text-gray-300 text-xs mb-1 font-medium flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Select Drop Date & Time *</span>
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.scheduledAt}
                    onChange={(e) => setFormData({ ...formData, scheduledAt: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E] [color-scheme:dark]"
                  />
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-gray-800 flex flex-wrap justify-between gap-3">
              <button
                type="button"
                disabled={isSending}
                onClick={handleSendTest}
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200 px-4 py-2.5 rounded-lg font-medium text-xs transition-colors"
              >
                <FlaskConical className="w-4 h-4 text-purple-400" />
                <span>Send Test Push</span>
              </button>

              <button
                type="submit"
                disabled={isSending}
                className="flex items-center gap-2 bg-[#FF725E] hover:bg-[#e05f4c] text-white px-6 py-2.5 rounded-lg font-medium text-sm transition-colors cursor-pointer shadow-lg shadow-orange-950/20"
              >
                {formData.timing === 'scheduled' ? <Calendar className="w-4 h-4" /> : <Send className="w-4 h-4" />}
                <span>
                  {isSending
                    ? 'Processing...'
                    : formData.timing === 'scheduled'
                    ? 'Schedule Drop'
                    : 'Dispatch Broadcast'}
                </span>
              </button>
            </div>
          </form>
        </div>

        {/* Live Lockscreen Preview */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-[#FF725E]" />
                <h2 className="text-base font-semibold font-lexend text-white">Live Phone Preview</h2>
              </div>
              <div className="flex gap-1 bg-gray-800 p-0.5 rounded-lg text-[10px]">
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('android')}
                  className={`px-2 py-0.5 rounded-md ${
                    previewPlatform === 'android' ? 'bg-gray-700 text-white font-semibold' : 'text-gray-400'
                  }`}
                >
                  Android
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('ios')}
                  className={`px-2 py-0.5 rounded-md ${
                    previewPlatform === 'ios' ? 'bg-gray-700 text-white font-semibold' : 'text-gray-400'
                  }`}
                >
                  iOS
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] text-gray-400 mb-4">
              <span>{previewExpanded ? 'Expanded view' : 'Compact banner'}</span>
              <button
                type="button"
                onClick={() => setPreviewExpanded((v) => !v)}
                className="text-[#FF725E] hover:underline font-medium"
              >
                Toggle {previewExpanded ? 'Compact' : 'Expanded'}
              </button>
            </div>

            <div className="rounded-3xl bg-gradient-to-b from-[#0b1020] via-[#131126] to-[#08090f] border-4 border-gray-800 p-4 shadow-2xl relative overflow-hidden">
              <div className="w-20 h-3 bg-gray-900 rounded-full mx-auto mb-5" />

              <div className="text-center mb-5">
                <span className="text-3xl font-light text-white font-lexend">
                  {new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <p className="text-[10px] text-gray-400 mt-0.5">
                  {new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}
                </p>
              </div>

              <div className="rounded-2xl bg-neutral-900/95 border border-white/10 p-3.5 shadow-xl">
                <div className="flex items-center justify-between mb-1.5">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <div className="w-4 h-4 rounded-full bg-[#FF725E] flex items-center justify-center flex-shrink-0">
                      <Music className="w-2.5 h-2.5 text-white" />
                    </div>
                    <span className="text-[10px] font-semibold text-gray-300 truncate">
                      Music Collision Radio
                    </span>
                    {formData.subtitle.trim() && (
                      <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-[#FF725E]/20 text-[#FF8675] truncate">
                        {formData.subtitle.trim()}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] text-gray-400 flex-shrink-0">now</span>
                </div>

                <div className="flex gap-2.5 items-start">
                  <div className="flex-1 min-w-0">
                    <h4 className="text-xs font-bold text-white leading-tight break-words">
                      {formData.title.trim() || 'Exciting Announcement'}
                    </h4>
                    <p
                      className={`text-[11px] text-gray-300 mt-1 leading-snug break-words ${
                        previewExpanded ? '' : 'line-clamp-2'
                      }`}
                    >
                      {formData.body.trim() || 'Your rich broadcast message will render cleanly on listener devices.'}
                    </p>
                  </div>

                  {formData.imageUrl.trim() && !previewExpanded && (
                    <BroadcastArtwork
                      src={formData.imageUrl.trim()}
                      alt="Cover"
                      className="w-11 h-11 rounded-lg object-cover border border-white/10 flex-shrink-0"
                    />
                  )}
                </div>

                {formData.imageUrl.trim() && previewExpanded && (
                  <BroadcastArtwork
                    src={formData.imageUrl.trim()}
                    alt="Broadcast artwork"
                    className="mt-2.5 w-full h-32 rounded-xl object-cover border border-white/10 bg-black/40"
                  />
                )}

                {previewExpanded && (
                  <div className="mt-2.5 pt-2 border-t border-white/10 flex gap-3 text-[11px] font-semibold text-[#FF725E]">
                    <span>{formData.ctaLabel.trim() || 'Open'}</span>
                  </div>
                )}
              </div>

              <div className="w-24 h-1 bg-gray-700 rounded-full mx-auto mt-10 mb-1" />
            </div>
          </div>

          <p className="text-[11px] text-gray-500 text-center mt-4">
            Delivered via Expo Push + Firebase FCM V1 (`{previewPlatform === 'android' ? 'High Priority Channel' : 'APNs Mutable Rich Content'}`).
          </p>
        </div>
      </div>

      {/* Campaign Analytics History */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6 min-w-0">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#FF725E]" />
              <h2 className="text-lg font-semibold font-lexend text-white">Campaign Analytics & Schedules</h2>
            </div>
            <p className="text-xs text-gray-400 mt-0.5">
              Click any campaign row to inspect delivery funnel, platform breakdown, and recipient telemetry
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { key: 'all', label: `All (${historySummary.total})` },
                { key: 'scheduled', label: `Scheduled (${historySummary.scheduled})` },
                { key: 'delivered', label: `Delivered (${historySummary.delivered})` },
                { key: 'failed', label: `Failed (${historySummary.failed})` },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setHistoryStatusFilter(tab.key)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                    historyStatusFilter === tab.key
                      ? 'bg-[#FF725E]/20 text-[#FF8675] border-[#FF725E]/50'
                      : 'bg-gray-800/70 text-gray-400 border-gray-700 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-gray-500 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search title, segment, key..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
            </div>
          </div>
        </div>

        {isBroadcastsLoading ? (
          <div className="p-8 text-center"><Loader /></div>
        ) : filteredCampaigns.length === 0 ? (
          <p className="text-gray-400 text-sm py-8 text-center">No broadcast campaigns found.</p>
        ) : (
          <div className="rounded-xl overflow-x-auto border border-gray-800">
            <div className="min-w-[920px]">
              <div className="grid grid-cols-12 gap-3 px-4 py-3 bg-gray-800 border-b border-gray-700 text-xs font-medium text-gray-300">
                <div className="col-span-4">Campaign & Artwork</div>
                <div className="col-span-2">Audience & Channel</div>
                <div className="col-span-2">Status & Timing</div>
                <div className="col-span-3">Delivery & Open Funnel</div>
                <div className="col-span-1 text-right">Actions</div>
              </div>

              <div className="divide-y divide-gray-800 text-xs">
                {filteredCampaigns.map((item) => {
                  const schedDate = item.scheduledAt ? new Date(item.scheduledAt) : null;
                  const createdDate = item.createdAt ? new Date(item.createdAt) : null;
                  const canCancel = item.status === 'scheduled' || item.status === 'queued' || (item.queuedCount || 0) > 0;
                  const deliveryRate =
                    item.deliveryRate !== undefined
                      ? item.deliveryRate
                      : item.sentCount > 0
                      ? Math.min(100, Number((((item.deliveredCount || 0) / item.sentCount) * 100).toFixed(1)))
                      : 0;

                  return (
                    <div
                      key={item._id || item.eventKey}
                      onClick={() => item.eventKey && setSelectedCampaignKey(item.eventKey)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === ' ') && item.eventKey) {
                          e.preventDefault();
                          setSelectedCampaignKey(item.eventKey);
                        }
                      }}
                      className="grid grid-cols-12 gap-3 px-4 py-3.5 hover:bg-gray-800/60 transition-colors items-center cursor-pointer text-left"
                    >
                      <div className="col-span-4 flex items-center gap-3 min-w-0">
                        <BroadcastArtwork
                          src={item.imageUrl}
                          alt=""
                          className="w-10 h-10 rounded-lg object-cover border border-gray-700 flex-shrink-0"
                          fallback={
                            <div className="w-10 h-10 rounded-lg bg-gray-800 border border-gray-700 flex items-center justify-center flex-shrink-0">
                              <Bell className="w-4 h-4 text-[#FF725E]" />
                            </div>
                          }
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-white truncate">{item.title}</p>
                            {item.isTest && (
                              <span className="px-1.5 py-0.5 rounded bg-purple-900/50 text-purple-300 border border-purple-700 text-[9px] font-bold">
                                TEST
                              </span>
                            )}
                          </div>
                          {item.subtitle && (
                            <p className="text-[10px] text-[#FF8675] font-semibold truncate">{item.subtitle}</p>
                          )}
                          <p className="text-gray-400 truncate text-[11px]">{item.body}</p>
                          <p className="text-[10px] text-gray-500 font-mono truncate mt-0.5">{item.eventKey}</p>
                        </div>
                      </div>

                      <div className="col-span-2 space-y-1">
                        <span className="inline-block px-2 py-0.5 rounded bg-gray-800 border border-gray-700 capitalize text-[11px] text-gray-200">
                          {String(item.segment || 'all').replace(/_/g, ' ')}
                        </span>
                        <p className="text-[10px] text-gray-500 capitalize">
                          {item.category} · {item.platform || 'all'}
                        </p>
                        {item.ctaLabel && (
                          <p className="text-[10px] text-amber-300/80 truncate">CTA: {item.ctaLabel}</p>
                        )}
                      </div>

                      <div className="col-span-2 flex flex-col gap-1 items-start">
                        <span className={`px-2 py-0.5 rounded capitalize font-medium border text-[11px] ${getStatusBadge(item.status)}`}>
                          {item.status}
                        </span>
                        {schedDate && (
                          <span className="text-[10px] text-gray-400 flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-gray-500" />
                            {schedDate.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                        {!schedDate && createdDate && (
                          <span className="text-[10px] text-gray-400 flex items-center gap-1">
                            <Clock className="w-3 h-3 text-gray-500" />
                            {createdDate.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </span>
                        )}
                      </div>

                      <div className="col-span-3 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                          <span className="text-gray-300">{item.targetedCount ?? item.sentCount ?? 0} target</span>
                          <span className="text-blue-300">{item.sentCount ?? 0} sent</span>
                          <span className="text-emerald-400">{item.deliveredCount ?? 0} deliv</span>
                          {(item.queuedCount || 0) > 0 && (
                            <span className="text-amber-300">{item.queuedCount} queued</span>
                          )}
                          {(item.failedCount || 0) > 0 && (
                            <span className="text-red-400">{item.failedCount} fail</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-emerald-500 rounded-full"
                              style={{ width: `${Math.min(100, deliveryRate)}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-emerald-300 font-semibold whitespace-nowrap w-20 text-right">
                            Deliv {deliveryRate}%
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-800 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#FF725E] rounded-full"
                              style={{ width: `${Math.min(100, item.openRate || 0)}%` }}
                            />
                          </div>
                          <span className="text-[10px] text-purple-300 font-semibold whitespace-nowrap w-20 text-right">
                            Open {item.openedCount ?? 0} ({item.openRate ?? 0}%)
                          </span>
                        </div>
                      </div>

                      <div className="col-span-1 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (item.eventKey) setSelectedCampaignKey(item.eventKey);
                          }}
                          title="Inspect campaign analytics"
                          className="p-1.5 rounded bg-gray-800 hover:bg-gray-700 text-gray-200 border border-gray-700 transition-colors"
                        >
                          <BarChart3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDeleteTarget({
                              id: item._id || item.eventKey,
                              eventKey: item.eventKey,
                              title: item.title || 'Notification Broadcast',
                              isPending: canCancel,
                            });
                          }}
                          title={canCancel ? 'Cancel & delete broadcast' : 'Delete broadcast'}
                          className="p-1.5 rounded bg-red-900/30 text-red-300 hover:bg-red-900/60 border border-red-900/50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Confirm Modal */}
      <ConfirmationModal
        isOpen={showConfirmModal}
        onClose={() => !isSending && setShowConfirmModal(false)}
        onConfirm={executeBroadcast}
        title={formData.timing === 'scheduled' ? 'Schedule Push Broadcast' : 'Broadcast Push Notification'}
        itemName={formData.title}
        message={
          formData.timing === 'scheduled'
            ? `Schedule "${formData.title}" for ${new Date(formData.scheduledAt).toLocaleString()} targeting ${formData.segment.replace(/_/g, ' ')} (${formData.platform})? Estimated reach: ${reachData?.deviceCount ?? 0} device(s).`
            : `Dispatch "${formData.title}" now to ${formData.segment.replace(/_/g, ' ')} (${formData.platform})? Estimated reach: ${reachData?.deviceCount ?? 0} device(s).`
        }
        confirmText={formData.timing === 'scheduled' ? 'Yes, Schedule Drop' : 'Yes, Dispatch Broadcast'}
        cancelText="Cancel"
        variant="info"
        isLoading={isSending}
      />

      {/* Delete / Cancel Broadcast Confirm Modal */}
      <ConfirmationModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !isDeletingBroadcast && setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget?.id) return;
          try {
            const res = await cancelBroadcast(deleteTarget.id).unwrap();
            if (selectedCampaignKey && selectedCampaignKey === deleteTarget.eventKey) {
              setSelectedCampaignKey('');
            }
            toast.success(
              res?.cancelled ? 'Scheduled broadcast cancelled and deleted.' : 'Broadcast deleted.'
            );
            setDeleteTarget(null);
            refetchBroadcasts();
            refetchStats();
          } catch (err) {
            toast.error(err?.data?.message || 'Failed to delete broadcast');
          }
        }}
        title={deleteTarget?.isPending ? 'Cancel & Delete Broadcast' : 'Delete Broadcast'}
        itemName={deleteTarget?.title}
        message={
          deleteTarget?.isPending
            ? `Cancel pending deliveries for "${deleteTarget?.title}" and permanently remove this broadcast?`
            : `Permanently delete "${deleteTarget?.title}" along with its delivery logs and in-app notification records?`
        }
        confirmText={deleteTarget?.isPending ? 'Cancel & Delete' : 'Delete Broadcast'}
        cancelText="Keep"
        variant="danger"
        isLoading={isDeletingBroadcast}
      />

      {/* Campaign Analytics Drilldown Modal */}
      {selectedCampaignKey && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setSelectedCampaignKey('')}
        >
          <div
            className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-800 bg-gray-950/60">
              <div className="flex items-center gap-2.5 min-w-0">
                <BarChart3 className="w-5 h-5 text-[#FF725E] flex-shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-base sm:text-lg font-semibold font-lexend text-white truncate">
                    {campaignDetails?.campaign?.title || 'Campaign Analytics Drilldown'}
                  </h3>
                  <p className="text-[11px] text-gray-400 font-mono truncate">{selectedCampaignKey}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => refetchCampaignDetails()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs text-gray-200 border border-gray-700"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isDetailsFetching ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedCampaignKey('')}
                  className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700"
                  title="Close details"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-5">
              {isDetailsFetching && !campaignDetails ? (
                <div className="py-12 flex justify-center">
                  <Loader />
                </div>
              ) : campaignDetailsError ? (
                <div className="rounded-xl bg-red-950/40 border border-red-800 p-4 text-sm text-red-200">
                  Failed to load campaign details. Try refreshing or check that the backend is updated.
                </div>
              ) : campaignDetails ? (
                <>
                  {/* Campaign Summary Banner */}
                  <div className="bg-gray-950/70 border border-gray-800 rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start">
                    <BroadcastArtwork
                      src={campaignDetails.campaign?.imageUrl}
                      alt=""
                      className="w-16 h-16 rounded-xl object-cover border border-gray-700 flex-shrink-0"
                      fallback={
                        <div className="w-16 h-16 rounded-xl bg-gray-800 border border-gray-700 flex items-center justify-center flex-shrink-0">
                          <Bell className="w-6 h-6 text-[#FF725E]" />
                        </div>
                      }
                    />
                    <div className="flex-1 min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded capitalize font-medium border text-[11px] ${getStatusBadge(
                            campaignDetails.campaign?.status
                          )}`}
                        >
                          {campaignDetails.campaign?.status}
                        </span>
                        {campaignDetails.campaign?.isTest && (
                          <span className="px-2 py-0.5 rounded bg-purple-900/50 text-purple-300 border border-purple-700 text-[10px] font-bold">
                            TEST CAMPAIGN
                          </span>
                        )}
                        <span className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-[11px] text-gray-300 capitalize">
                          {String(campaignDetails.campaign?.segment || 'all').replace(/_/g, ' ')}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-[11px] text-gray-300 uppercase">
                          {campaignDetails.campaign?.platform || 'all'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-gray-800 border border-gray-700 text-[11px] text-gray-300 capitalize">
                          {campaignDetails.campaign?.category || 'broadcast'}
                        </span>
                      </div>
                      {campaignDetails.campaign?.subtitle && (
                        <p className="text-xs font-semibold text-[#FF8675]">{campaignDetails.campaign.subtitle}</p>
                      )}
                      <p className="text-sm text-gray-200">{campaignDetails.campaign?.body}</p>
                      <div className="flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-gray-400 pt-1">
                        {campaignDetails.campaign?.ctaLabel && (
                          <span>CTA: <strong className="text-white">{campaignDetails.campaign.ctaLabel}</strong></span>
                        )}
                        {campaignDetails.campaign?.data?.path && (
                          <span>Route: <code className="text-amber-300">{campaignDetails.campaign.data.path}</code></span>
                        )}
                        {campaignDetails.campaign?.scheduledAt && (
                          <span>Scheduled: {new Date(campaignDetails.campaign.scheduledAt).toLocaleString()}</span>
                        )}
                        {campaignDetails.campaign?.dispatchedAt && (
                          <span>Dispatched: {new Date(campaignDetails.campaign.dispatchedAt).toLocaleString()}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Funnel KPI Grid */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                    <div className="bg-gray-800/50 border border-gray-800 rounded-xl p-3.5">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Targeted</span>
                        <Users className="w-3.5 h-3.5 text-gray-400" />
                      </div>
                      <p className="text-2xl font-bold text-white mt-1.5">
                        {campaignDetails.metrics?.targetedCount ?? 0}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">Eligible audience</p>
                    </div>

                    <div className="bg-gray-800/50 border border-gray-800 rounded-xl p-3.5">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Queued / Sent</span>
                        <Send className="w-3.5 h-3.5 text-blue-400" />
                      </div>
                      <p className="text-2xl font-bold text-white mt-1.5">
                        {campaignDetails.metrics?.sentCount ?? 0}
                      </p>
                      <p className="text-[11px] text-amber-300 mt-0.5">
                        {campaignDetails.metrics?.queuedCount ?? 0} still in queue
                      </p>
                    </div>

                    <div className="bg-gray-800/50 border border-gray-800 rounded-xl p-3.5">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Delivered</span>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                      </div>
                      <p className="text-2xl font-bold text-emerald-300 mt-1.5">
                        {campaignDetails.metrics?.deliveredCount ?? 0}
                      </p>
                      <p className="text-[11px] text-gray-400 mt-0.5">
                        {campaignDetails.metrics?.confirmedDeliveredCount ?? 0} receipt OK ·{' '}
                        {campaignDetails.metrics?.receiptPendingCount ?? 0} pending
                      </p>
                    </div>

                    <div className="bg-gray-800/50 border border-gray-800 rounded-xl p-3.5">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Opened (CTR)</span>
                        <MousePointerClick className="w-3.5 h-3.5 text-[#FF725E]" />
                      </div>
                      <p className="text-2xl font-bold text-purple-300 mt-1.5">
                        {campaignDetails.metrics?.openedCount ?? 0}
                      </p>
                      <p className="text-[11px] text-purple-300/80 mt-0.5">
                        {campaignDetails.metrics?.openRate ?? 0}% open rate
                      </p>
                    </div>

                    <div className="bg-gray-800/50 border border-gray-800 rounded-xl p-3.5">
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Failed</span>
                        <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                      </div>
                      <p className="text-2xl font-bold text-red-300 mt-1.5">
                        {campaignDetails.metrics?.failedCount ?? 0}
                      </p>
                      <p className="text-[11px] text-gray-500 mt-0.5">
                        {campaignDetails.metrics?.failureRate ?? 0}% error rate
                      </p>
                    </div>
                  </div>

                  {/* Funnel Progress & Platform Split */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="bg-gray-800/40 border border-gray-800 rounded-xl p-4 space-y-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Conversion Funnel
                      </h4>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-300">Delivery Rate (Delivered / Sent)</span>
                          <span className="font-semibold text-emerald-300">
                            {campaignDetails.metrics?.deliveryRate ?? 0}%
                          </span>
                        </div>
                        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${Math.min(100, campaignDetails.metrics?.deliveryRate ?? 0)}%` }}
                          />
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-gray-300">Open Rate (Opened / Delivered)</span>
                          <span className="font-semibold text-[#FF8675]">
                            {campaignDetails.metrics?.openRate ?? 0}%
                          </span>
                        </div>
                        <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#FF725E] rounded-full"
                            style={{ width: `${Math.min(100, campaignDetails.metrics?.openRate ?? 0)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-800/40 border border-gray-800 rounded-xl p-4 space-y-3">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                        Platform Breakdown
                      </h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                        {['android', 'ios', 'unknown']
                          .filter((plat) => plat !== 'unknown' || (campaignDetails.platformBreakdown?.unknown?.total || 0) > 0)
                          .map((plat) => {
                            const pStats = campaignDetails.platformBreakdown?.[plat] || {
                              total: 0,
                              delivered: 0,
                              opened: 0,
                              failed: 0,
                            };
                            return (
                              <div key={plat} className="bg-gray-900 border border-gray-800 rounded-lg p-2.5">
                                <div className="flex items-center gap-1.5 text-gray-300 font-semibold uppercase text-[11px]">
                                  <Smartphone className="w-3.5 h-3.5 text-blue-400" />
                                  <span>{plat}</span>
                                </div>
                                <p className="text-base font-bold text-white mt-1">{pStats.total} sent</p>
                                <p className="text-[10px] text-emerald-400">{pStats.delivered} delivered</p>
                                <p className="text-[10px] text-purple-300">{pStats.opened} opened</p>
                                {pStats.failed > 0 && (
                                  <p className="text-[10px] text-red-400">{pStats.failed} failed</p>
                                )}
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  {/* Recipient Delivery Telemetry */}
                  <div className="border border-gray-800 rounded-xl overflow-hidden">
                    <div className="px-4 py-3 bg-gray-800/70 border-b border-gray-800 flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-gray-200">
                        Recipient Delivery Telemetry ({campaignDetails.deliveries?.length ?? 0}
                        {campaignDetails.truncated ? ' latest shown' : ''})
                      </h4>
                    </div>
                    {!campaignDetails.deliveries?.length ? (
                      <p className="text-xs text-gray-400 p-6 text-center">
                        No push deliveries recorded yet (scheduled campaign or in-app inbox only).
                      </p>
                    ) : (
                      <div className="overflow-x-auto max-h-72 overflow-y-auto">
                        <table className="w-full text-left text-xs min-w-[680px]">
                          <thead className="bg-gray-900 text-gray-400 border-b border-gray-800 sticky top-0">
                            <tr>
                              <th className="px-3 py-2 font-medium">Listener</th>
                              <th className="px-3 py-2 font-medium">Device</th>
                              <th className="px-3 py-2 font-medium">Status</th>
                              <th className="px-3 py-2 font-medium">Opened</th>
                              <th className="px-3 py-2 font-medium">Last Update</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-800">
                            {campaignDetails.deliveries.map((row) => (
                              <tr key={row._id} className="hover:bg-gray-800/40">
                                <td className="px-3 py-2">
                                  <p className="text-white font-medium">
                                    {row.fullName || row.username || 'Listener'}
                                  </p>
                                  <p className="text-[11px] text-gray-400">{row.email || row.tokenPreview}</p>
                                </td>
                                <td className="px-3 py-2">
                                  <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-gray-800 border border-gray-700 text-gray-300">
                                    {row.platform}
                                  </span>
                                  <p className="text-[11px] text-gray-400 mt-0.5">
                                    {row.deviceName}
                                    {row.appVersion ? ` · v${row.appVersion}` : ''}
                                  </p>
                                </td>
                                <td className="px-3 py-2">
                                  <span
                                    className={`px-2 py-0.5 rounded capitalize border text-[10px] ${getStatusBadge(
                                      row.status === 'receipt' ? 'queued' : row.status
                                    )}`}
                                  >
                                    {row.status === 'receipt' ? 'ticket OK' : row.status}
                                  </span>
                                  {(row.lastErrorCode || row.lastError) && (
                                    <p className="text-[11px] text-red-400 mt-1 max-w-[220px] break-words">
                                      {row.lastErrorCode ? `${row.lastErrorCode}: ` : ''}
                                      {row.lastError || ''}
                                    </p>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-[11px]">
                                  {row.openedAt ? (
                                    <span className="text-emerald-300">
                                      {new Date(row.openedAt).toLocaleString([], {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })}
                                    </span>
                                  ) : (
                                    <span className="text-gray-500">Not opened</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-[11px] text-gray-400">
                                  {row.sentAt
                                    ? new Date(row.sentAt).toLocaleString([], {
                                        month: 'short',
                                        day: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                      })
                                    : '-'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </div>
      )}

      <ImageCropperModal
        isOpen={Boolean(pendingBroadcastCrop)}
        file={pendingBroadcastCrop}
        profileKey="broadcast"
        sampleTitle={formData.title || 'New Release Alert'}
        sampleSubtitle={formData.body || formData.subtitle || 'Tap to listen on Music Collision Radio'}
        onClose={() => setPendingBroadcastCrop(null)}
        onConfirm={uploadCroppedBroadcastImage}
      />
    </div>
  );
};

export default BroadcastNotifications;
