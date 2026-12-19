import React, { useEffect, useState } from 'react';
import {
  Plus,
  Edit,
  Shield,
  Video,
  Music,
  Download,
  Sparkles,
  Check,
  Crown,
  Radio,
  Headphones,
  Users,
  Receipt,
  Search,
  Eye,
  X,
  CalendarPlus,
  Ban,
  AlertTriangle,
  DollarSign,
  RefreshCw,
  ChevronDown,
  Copy,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpRight,
  Clock,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { BASE_URL } from '../constant';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
import ChurnRadarPanel from '../components/subscriptions/ChurnRadarPanel';
import {
  useGetPlansQuery,
  useCreatePlanMutation,
  useUpdatePlanMutation,
  useSeedDefaultPlansMutation,
  useGetAdminSubscriptionsQuery,
  useGetAdminUserSubscriptionHistoryQuery,
  useGrantAdminSubscriptionMutation,
  useUpdateAdminSubscriptionStatusMutation,
  useGetAdminSubscriptionTransactionsQuery,
} from '../store/features/adminApi';

const PLAN_OPTIONS = ['Free', 'Gold', 'Platinum', 'Diamond', 'Premium', 'Premium+'];

const EMPTY_CAPABILITIES = {
  musicStream: true,
  movieStream: true,
  audioDownload: false,
  videoDownload: false,
  maxVideoHeight: 720,
  adFree: true,
  premiumRadio: true,
  premiumPodcasts: true,
  highQualityAudio: false,
  highestQualityAudio: false,
  earlyAccess: false,
  vipOffers: false,
};

const CAPABILITY_TOGGLES = [
  { key: 'adFree', label: 'Ad-Free Listening' },
  { key: 'premiumRadio', label: 'Premium Radio Access' },
  { key: 'premiumPodcasts', label: 'Premium Podcast Access' },
  { key: 'musicStream', label: 'Premium Music Streaming' },
  { key: 'movieStream', label: 'Movie Streaming' },
  { key: 'highQualityAudio', label: 'High-Quality Audio' },
  { key: 'highestQualityAudio', label: 'Highest Audio Quality' },
  { key: 'audioDownload', label: 'Offline Audio Downloads' },
  { key: 'videoDownload', label: 'Offline Video Downloads' },
  { key: 'earlyAccess', label: 'Early Access Releases' },
  { key: 'vipOffers', label: 'VIP Offers & Events' },
];

function useDebouncedValue(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

function getTierTheme(name = '') {
  const key = String(name).toLowerCase();
  if (key === 'free') {
    return {
      accentBar: 'bg-gray-600',
      border: 'border-gray-800 hover:border-gray-700',
      badge: 'bg-gray-800/90 text-gray-300 border-gray-700',
      iconBox: 'bg-gray-800 text-gray-300 border-gray-700',
    };
  }
  if (key === 'gold') {
    return {
      accentBar: 'bg-amber-400',
      border: 'border-amber-500/25 hover:border-amber-500/50',
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      iconBox: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    };
  }
  if (key === 'platinum') {
    return {
      accentBar: 'bg-indigo-400',
      border: 'border-indigo-400/25 hover:border-indigo-400/50',
      badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
      iconBox: 'bg-indigo-500/15 text-indigo-300 border-indigo-400/30',
    };
  }
  if (key === 'diamond') {
    return {
      accentBar: 'bg-cyan-400',
      border: 'border-cyan-400/30 hover:border-cyan-400/60',
      badge: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
      iconBox: 'bg-cyan-500/15 text-cyan-300 border-cyan-400/30',
    };
  }
  return {
    accentBar: 'bg-[#FF725E]',
    border: 'border-[#FF725E]/30 hover:border-[#FF725E]/60',
    badge: 'bg-[#FF725E]/15 text-[#FF8675] border-[#FF725E]/30',
    iconBox: 'bg-[#FF725E]/15 text-[#FF725E] border-[#FF725E]/30',
  };
}

function getProviderMeta(provider = '') {
  const key = String(provider).toLowerCase();
  if (key === 'apple') {
    return { label: 'Apple App Store', cls: 'bg-gray-800/80 text-gray-200 border-gray-700' };
  }
  if (key === 'google') {
    return { label: 'Google Play', cls: 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60' };
  }
  if (key === 'admin') {
    return { label: 'Admin Grant', cls: 'bg-[#FF725E]/15 text-[#FF8675] border-[#FF725E]/30' };
  }
  if (key === 'stripe') {
    return { label: 'Stripe', cls: 'bg-indigo-950/50 text-indigo-300 border-indigo-800/60' };
  }
  return { label: provider || 'Unknown', cls: 'bg-gray-800/80 text-gray-300 border-gray-700' };
}

function getSubStatusBadge(sub) {
  if (sub.status === 'grace') {
    return {
      label: 'Grace Period',
      dot: 'bg-amber-400',
      cls: 'bg-amber-950/50 text-amber-300 border-amber-700/70',
    };
  }
  if (sub.status === 'active' && !sub.autoRenew && sub.provider !== 'admin') {
    return {
      label: 'Cancelling',
      dot: 'bg-orange-400',
      cls: 'bg-orange-950/50 text-orange-300 border-orange-700/70',
    };
  }
  if (sub.status === 'active') {
    return {
      label: 'Active',
      dot: 'bg-emerald-400',
      cls: 'bg-emerald-950/50 text-emerald-300 border-emerald-700/70',
    };
  }
  if (sub.status === 'cancelled') {
    return {
      label: 'Cancelled',
      dot: 'bg-rose-400',
      cls: 'bg-rose-950/50 text-rose-300 border-rose-700/70',
    };
  }
  if (sub.status === 'revoked') {
    return {
      label: 'Revoked',
      dot: 'bg-red-400',
      cls: 'bg-red-950/50 text-red-300 border-red-700/70',
    };
  }
  if (sub.status === 'expired') {
    return {
      label: 'Expired',
      dot: 'bg-gray-400',
      cls: 'bg-gray-800/80 text-gray-400 border-gray-700',
    };
  }
  return {
    label: sub.status || 'Pending',
    dot: 'bg-gray-400',
    cls: 'bg-gray-800/80 text-gray-300 border-gray-700',
  };
}

function getEventBadge(eventType) {
  switch (eventType) {
    case 'purchased':
    case 'admin_granted':
    case 'reactivated':
      return 'bg-emerald-950/50 text-emerald-300 border-emerald-700/70';
    case 'upgraded':
      return 'bg-[#FF725E]/15 text-[#FF8675] border-[#FF725E]/40';
    case 'renewed':
    case 'extended':
      return 'bg-blue-950/50 text-blue-300 border-blue-700/70';
    case 'downgraded':
    case 'cycle_changed':
    case 'grace':
      return 'bg-amber-950/50 text-amber-300 border-amber-700/70';
    case 'cancelled':
    case 'revoked':
    case 'expired':
      return 'bg-rose-950/50 text-rose-300 border-rose-700/70';
    default:
      return 'bg-gray-800 text-gray-300 border-gray-700';
  }
}

function getUserInitials(user = {}) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  if (full) {
    return full
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() || '')
      .join('');
  }
  const handle = user.username || user.email || 'U';
  return handle.slice(0, 2).toUpperCase();
}

function getDisplayName(user = {}) {
  const full = [user.firstName, user.lastName].filter(Boolean).join(' ').trim();
  return full || user.username || 'Listener';
}

const SubscriptionPlans = () => {
  const [activeTab, setActiveTab] = useState('plans'); // 'plans' | 'subscribers' | 'transactions'
  const [expandedFeatures, setExpandedFeatures] = useState({});

  // Plans state
  const { data: plans, isLoading, error } = useGetPlansQuery();
  const [createPlan, { isLoading: isCreating }] = useCreatePlanMutation();
  const [updatePlan, { isLoading: isUpdating }] = useUpdatePlanMutation();
  const [seedDefaultPlans, { isLoading: isSeeding }] = useSeedDefaultPlansMutation();

  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [formData, setFormData] = useState({
    name: 'Gold',
    tagline: 'Take your listening experience to the next level!',
    price: 4.99,
    annualPrice: 49.99,
    description: '',
    featuresText: '',
    durationMonths: 1,
    appleProductId: '',
    googleProductId: '',
    appleAnnualProductId: '',
    googleAnnualProductId: '',
    isActive: true,
    capabilities: { ...EMPTY_CAPABILITIES },
  });

  // Subscribers tab state
  const [subSearch, setSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [subTierFilter, setSubTierFilter] = useState('all');
  const [subProviderFilter, setSubProviderFilter] = useState('all');
  const [subPage, setSubPage] = useState(1);
  const [selectedUserId, setSelectedUserId] = useState('');
  const debouncedSubSearch = useDebouncedValue(subSearch, 300);

  // Grant membership modal state
  const [showGrantModal, setShowGrantModal] = useState(false);
  const [grantForm, setGrantForm] = useState({
    email: '',
    subscriptionId: '',
    billingCycle: 'monthly',
    durationDays: 30,
    note: '',
  });
  const [confirmAction, setConfirmAction] = useState(null);

  // Transactions tab state
  const [txSearch, setTxSearch] = useState('');
  const [txEventFilter, setTxEventFilter] = useState('all');
  const [txProviderFilter, setTxProviderFilter] = useState('all');
  const [txPage, setTxPage] = useState(1);
  const [exportingCsv, setExportingCsv] = useState(false);
  const [copiedTxRef, setCopiedTxRef] = useState('');
  const debouncedTxSearch = useDebouncedValue(txSearch, 300);

  const {
    data: subscribersData,
    isLoading: isSubsLoading,
    isFetching: isSubsFetching,
    refetch: refetchSubscribers,
  } = useGetAdminSubscriptionsQuery(
    {
      status: subStatusFilter,
      tier: subTierFilter,
      provider: subProviderFilter,
      search: debouncedSubSearch,
      page: subPage,
      limit: 20,
    },
    { skip: activeTab !== 'subscribers' }
  );

  const {
    data: userSubHistory,
    isFetching: isHistoryFetching,
    refetch: refetchUserHistory,
  } = useGetAdminUserSubscriptionHistoryQuery(selectedUserId, {
    skip: !selectedUserId,
  });

  const {
    data: txData,
    isLoading: isTxLoading,
    isFetching: isTxFetching,
    refetch: refetchTx,
  } = useGetAdminSubscriptionTransactionsQuery(
    {
      eventType: txEventFilter,
      provider: txProviderFilter,
      search: debouncedTxSearch,
      page: txPage,
      limit: 25,
    },
    { skip: activeTab !== 'transactions' }
  );

  const [grantSubscription, { isLoading: isGranting }] = useGrantAdminSubscriptionMutation();
  const [updateSubStatus, { isLoading: isUpdatingSubStatus }] = useUpdateAdminSubscriptionStatusMutation();

  // Escape key support for modals
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (confirmAction) return;
      if (modalMode && !isCreating && !isUpdating) setModalMode(null);
      else if (showGrantModal && !isGranting) setShowGrantModal(false);
      else if (selectedUserId) setSelectedUserId('');
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmAction, modalMode, showGrantModal, selectedUserId, isCreating, isUpdating, isGranting]);

  const planList = Array.isArray(plans) ? plans : [];
  const subscribers = subscribersData?.subscribers || [];
  const subStats = subscribersData?.stats || {};
  const transactions = txData?.transactions || [];

  // Derived metrics for Plans tab
  const activePlansCount = planList.filter((p) => p.isActive).length;
  const paidPlans = planList.filter((p) => Number(p.price) > 0);
  const skuLinkedPaidCount = paidPlans.filter(
    (p) => Boolean(p.appleProductId || p.googleProductId)
  ).length;
  const minPrice = planList.length ? Math.min(...planList.map((p) => Number(p.price) || 0)) : 0;
  const maxPrice = planList.length ? Math.max(...planList.map((p) => Number(p.price) || 0)) : 0;
  const maxAnnualSavingsPct = paidPlans.reduce((best, p) => {
    const monthlyYear = Number(p.price || 0) * 12;
    const annual = Number(p.annualPrice || 0);
    if (monthlyYear > 0 && annual > 0 && annual < monthlyYear) {
      const pct = Math.round(((monthlyYear - annual) / monthlyYear) * 100);
      return Math.max(best, pct);
    }
    return best;
  }, 0);

  const hasSubFilters =
    Boolean(subSearch.trim()) ||
    subStatusFilter !== 'all' ||
    subTierFilter !== 'all' ||
    subProviderFilter !== 'all';

  const hasTxFilters =
    Boolean(txSearch.trim()) ||
    txEventFilter !== 'all' ||
    txProviderFilter !== 'all';

  const handleSeedOfficial = async () => {
    try {
      const res = await seedDefaultPlans().unwrap();
      toast.success(res?.message || 'Synced official Music Collision Radio membership plans!');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to sync official plans');
    }
  };

  const handleOpenCreate = () => {
    setFormData({
      name: 'Gold',
      tagline: 'Take your listening experience to the next level!',
      price: 4.99,
      annualPrice: 49.99,
      description:
        'Ad-free listening with enhanced music discovery, premium radio access, and premium podcasts.',
      featuresText:
        'Everything included in Free\nAd-free listening\nEnhanced music discovery\nPremium radio access',
      durationMonths: 1,
      appleProductId: '',
      googleProductId: '',
      appleAnnualProductId: '',
      googleAnnualProductId: '',
      isActive: true,
      capabilities: { ...EMPTY_CAPABILITIES },
    });
    setModalMode('create');
    setEditingPlanId(null);
  };

  const handleOpenEdit = (plan) => {
    setFormData({
      name: plan.name || 'Gold',
      tagline: plan.tagline || '',
      price: plan.price ?? 0,
      annualPrice: plan.annualPrice ?? 0,
      description: plan.description || '',
      featuresText: Array.isArray(plan.features) ? plan.features.join('\n') : '',
      durationMonths: plan.durationMonths ?? 1,
      appleProductId: plan.appleProductId || '',
      googleProductId: plan.googleProductId || '',
      appleAnnualProductId: plan.appleAnnualProductId || '',
      googleAnnualProductId: plan.googleAnnualProductId || '',
      isActive: plan.isActive ?? true,
      capabilities: {
        ...EMPTY_CAPABILITIES,
        ...(plan.capabilities || {}),
      },
    });
    setEditingPlanId(plan._id);
    setModalMode('edit');
  };

  const handleToggleActive = async (plan) => {
    try {
      await updatePlan({
        id: plan._id,
        isActive: !plan.isActive,
      }).unwrap();
      toast.success(`Plan ${!plan.isActive ? 'activated' : 'deactivated'} successfully!`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update plan status');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const features = formData.featuresText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    const payload = {
      name: formData.name,
      tagline: formData.tagline.trim(),
      price: Number(formData.price) || 0,
      annualPrice: Number(formData.annualPrice) || 0,
      description: formData.description.trim(),
      features,
      durationMonths: parseInt(formData.durationMonths, 10) || 1,
      appleProductId: formData.appleProductId.trim(),
      googleProductId: formData.googleProductId.trim(),
      appleAnnualProductId: formData.appleAnnualProductId.trim(),
      googleAnnualProductId: formData.googleAnnualProductId.trim(),
      isActive: formData.isActive,
      capabilities: formData.capabilities,
    };

    try {
      if (modalMode === 'create') {
        await createPlan(payload).unwrap();
        toast.success('Membership tier created successfully!');
      } else {
        await updatePlan({ id: editingPlanId, ...payload }).unwrap();
        toast.success('Membership tier updated successfully!');
      }
      setModalMode(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save plan');
    }
  };

  const handleGrantSubmit = async (e) => {
    e.preventDefault();
    if (!grantForm.email.trim() || !grantForm.subscriptionId) {
      toast.error('User email and membership tier are required.');
      return;
    }
    try {
      const res = await grantSubscription({
        email: grantForm.email.trim(),
        subscriptionId: grantForm.subscriptionId,
        billingCycle: grantForm.billingCycle,
        durationDays: Number(grantForm.durationDays) || 30,
        note: grantForm.note.trim(),
      }).unwrap();
      toast.success(res?.message || 'Membership granted successfully!');
      setShowGrantModal(false);
      setGrantForm({ email: '', subscriptionId: '', billingCycle: 'monthly', durationDays: 30, note: '' });
      refetchSubscribers();
      if (selectedUserId) refetchUserHistory();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to grant membership');
    }
  };

  const handleSubStatusAction = async (subId, action, extra = {}) => {
    try {
      const res = await updateSubStatus({ id: subId, action, ...extra }).unwrap();
      toast.success(res?.message || `Subscription ${action} completed.`);
      setConfirmAction(null);
      refetchSubscribers();
      if (selectedUserId) refetchUserHistory();
    } catch (err) {
      toast.error(err?.data?.message || `Failed to ${action} subscription`);
    }
  };

  const handleExportCsv = async () => {
    setExportingCsv(true);
    try {
      const sp = new URLSearchParams({ format: 'csv' });
      if (txEventFilter !== 'all') sp.set('eventType', txEventFilter);
      if (txProviderFilter !== 'all') sp.set('provider', txProviderFilter);
      if (txSearch.trim()) sp.set('search', txSearch.trim());
      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/subscription-transactions?${sp.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `subscription-transactions-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Exported subscription transactions CSV.');
    } catch {
      toast.error('Could not export transactions CSV.');
    } finally {
      setExportingCsv(false);
    }
  };

  const handleCopyRef = (value) => {
    if (!value) return;
    navigator.clipboard?.writeText(value);
    setCopiedTxRef(value);
    toast.info('Transaction ID copied to clipboard');
    setTimeout(() => setCopiedTxRef(''), 1800);
  };

  const openGrantModal = () => {
    const defaultPlan =
      planList.find((p) => p.name === 'Platinum') ||
      planList.find((p) => Number(p.price) > 0) ||
      planList[0];
    setGrantForm((prev) => ({
      ...prev,
      subscriptionId: prev.subscriptionId || defaultPlan?._id || '',
    }));
    setShowGrantModal(true);
  };

  const resetSubFilters = () => {
    setSubSearch('');
    setSubStatusFilter('all');
    setSubTierFilter('all');
    setSubProviderFilter('all');
    setSubPage(1);
  };

  const resetTxFilters = () => {
    setTxSearch('');
    setTxEventFilter('all');
    setTxProviderFilter('all');
    setTxPage(1);
  };

  const workspaceTabs = [
    {
      id: 'plans',
      label: 'Membership Plans',
      icon: Crown,
      count: planList.length || null,
    },
    {
      id: 'subscribers',
      label: 'Subscribers',
      icon: Users,
      count: subscribersData?.total ?? null,
    },
    {
      id: 'transactions',
      label: 'Billing Transactions',
      icon: Receipt,
      count: txData?.total ?? null,
    },
    {
      id: 'winback',
      label: 'Win-Back & Grace Radar',
      icon: AlertTriangle,
      count: null,
    },
  ];

  return (
    <div className="bg-black text-white min-h-screen w-full max-w-full overflow-x-hidden p-4 sm:p-6 lg:p-8 font-inter">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white tracking-tight">
                  Subscriptions &amp; Billing
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#FF725E]/10 border border-[#FF725E]/30 text-[#FF725E] whitespace-nowrap">
                  Music Collision Radio
                </span>
              </div>
              <p className="text-gray-400 text-xs sm:text-sm mt-1">
                Manage membership tiers, active subscribers, store SKU entitlements, and billing ledger events.
              </p>
            </div>
          </div>

          {/* Contextual Header Actions */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {activeTab === 'plans' && (
              <>
                <button
                  type="button"
                  onClick={handleSeedOfficial}
                  disabled={isSeeding}
                  className="h-10 inline-flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 hover:text-white px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
                >
                  <Sparkles className={`w-4 h-4 text-[#FF725E] ${isSeeding ? 'animate-pulse' : ''}`} />
                  <span>{isSeeding ? 'Syncing...' : 'Sync 4-Tier Plans'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="h-10 inline-flex items-center justify-center gap-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shadow-lg shadow-[#FF725E]/20"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Plan</span>
                </button>
              </>
            )}
            {activeTab === 'subscribers' && (
              <button
                type="button"
                onClick={openGrantModal}
                className="h-10 inline-flex items-center justify-center gap-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shadow-lg shadow-[#FF725E]/20"
              >
                <Plus className="w-4 h-4" />
                <span>Grant Membership</span>
              </button>
            )}
            {activeTab === 'transactions' && (
              <button
                type="button"
                onClick={handleExportCsv}
                disabled={exportingCsv}
                className="h-10 inline-flex items-center justify-center gap-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 hover:text-white px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap disabled:opacity-50"
              >
                <Download className="w-4 h-4 text-[#FF725E]" />
                <span>{exportingCsv ? 'Exporting...' : 'Export CSV'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Workspace Tab Navigation */}
        <div className="border-b border-gray-800/90 flex items-center justify-between gap-4">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto no-scrollbar -mb-px">
            {workspaceTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex items-center gap-2 px-3.5 sm:px-4 py-3 text-xs sm:text-sm font-semibold font-lexend border-b-2 transition-colors whitespace-nowrap ${
                    active
                      ? 'text-white border-[#FF725E]'
                      : 'text-gray-400 border-transparent hover:text-gray-200 hover:border-gray-700'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#FF725E]' : 'text-gray-500'}`} />
                  <span>{tab.label}</span>
                  {tab.count !== null && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-mono tabular-nums ${
                        active
                          ? 'bg-[#FF725E]/20 text-[#FF8675] border border-[#FF725E]/30'
                          : 'bg-gray-900 text-gray-400 border border-gray-800'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* ==================== TAB 1: MEMBERSHIP PLANS ==================== */}
        {activeTab === 'plans' && (
          <div className="space-y-6">
            {/* Catalog KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] shrink-0">
                  <Crown className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Active Tiers</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    {activePlansCount}{' '}
                    <span className="text-sm font-medium text-gray-500">/ {planList.length}</span>
                  </p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Monthly Price Range</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    ${minPrice.toFixed(2)}{' '}
                    <span className="text-sm font-medium text-gray-400">– ${maxPrice.toFixed(2)}</span>
                  </p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-lg border flex items-center justify-center shrink-0 ${
                    paidPlans.length > 0 && skuLinkedPaidCount === paidPlans.length
                      ? 'bg-cyan-500/10 border-cyan-500/20 text-cyan-400'
                      : 'bg-amber-500/10 border-amber-500/20 text-amber-400'
                  }`}
                >
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Store SKUs Linked</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    {skuLinkedPaidCount}{' '}
                    <span className="text-sm font-medium text-gray-500">
                      / {paidPlans.length} paid
                    </span>
                  </p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Annual Discount</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    {maxAnnualSavingsPct > 0 ? `Up to ${maxAnnualSavingsPct}% off` : 'Standard'}
                  </p>
                </div>
              </div>
            </div>

            {isLoading ? (
              <div className="p-16 text-center bg-gray-950/60 border border-gray-800/80 rounded-2xl">
                <Loader />
              </div>
            ) : error ? (
              <div className="p-6 bg-rose-950/20 border border-rose-800/40 rounded-2xl text-rose-300 text-sm flex items-center gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0" />
                <span>Failed to load subscription plans: {error.data?.message || error.message || 'Error'}</span>
              </div>
            ) : planList.length === 0 ? (
              <div className="p-14 text-center bg-gray-950/80 rounded-2xl border border-gray-800/80">
                <Crown className="w-12 h-12 text-gray-600 mx-auto mb-3" />
                <h3 className="text-base font-bold font-lexend text-white mb-1">
                  No Membership Tiers Configured
                </h3>
                <p className="text-xs text-gray-400 max-w-md mx-auto mb-5">
                  Initialize the official 4-tier Music Collision Radio catalog (Free, Gold, Platinum, Diamond) or create a custom plan.
                </p>
                <button
                  type="button"
                  onClick={handleSeedOfficial}
                  disabled={isSeeding}
                  className="inline-flex items-center gap-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white px-4 py-2.5 rounded-xl text-xs font-semibold transition-colors"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>{isSeeding ? 'Syncing...' : 'Sync 4-Tier Plans'}</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
                {planList.map((plan) => {
                  const theme = getTierTheme(plan.name);
                  const isFree = Number(plan.price) <= 0;
                  const hasApple = Boolean(plan.appleProductId);
                  const hasGoogle = Boolean(plan.googleProductId);
                  const hasAnySku = hasApple || hasGoogle;
                  const monthlyYr = Number(plan.price || 0) * 12;
                  const annualPrice = Number(plan.annualPrice || 0);
                  const savingsPct =
                    monthlyYr > 0 && annualPrice > 0 && annualPrice < monthlyYr
                      ? Math.round(((monthlyYr - annualPrice) / monthlyYr) * 100)
                      : 0;
                  const features = Array.isArray(plan.features) ? plan.features : [];
                  const isExpanded = Boolean(expandedFeatures[plan._id]);
                  const visibleFeatures = isExpanded ? features : features.slice(0, 4);

                  const audioQualityLabel = plan.capabilities?.highestQualityAudio
                    ? 'Highest'
                    : plan.capabilities?.highQualityAudio
                    ? 'High'
                    : 'Standard';
                  const downloadLabel =
                    plan.capabilities?.audioDownload && plan.capabilities?.videoDownload
                      ? 'Audio & Video'
                      : plan.capabilities?.audioDownload
                      ? 'Audio Only'
                      : plan.capabilities?.videoDownload
                      ? 'Video Only'
                      : 'Disabled';
                  const vipLabel = plan.capabilities?.vipOffers
                    ? 'Diamond VIP'
                    : plan.capabilities?.earlyAccess
                    ? 'Early Access'
                    : 'Standard';

                  return (
                    <div
                      key={plan._id}
                      className={`rounded-2xl bg-gray-950/90 border transition-all flex flex-col overflow-hidden shadow-xl ${
                        theme.border
                      } ${plan.isActive ? '' : 'opacity-70'}`}
                    >
                      {/* Top Tier Accent Bar */}
                      <div className={`h-1 w-full ${theme.accentBar}`} />

                      <div className="p-5 flex-1 flex flex-col">
                        {/* Tier Header */}
                        <div className="flex items-center justify-between gap-2 mb-3">
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${theme.badge}`}
                          >
                            <Crown className="w-3 h-3" />
                            <span>{plan.name}</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] px-2.5 py-0.5 rounded-full font-medium border shrink-0 ${
                              plan.isActive
                                ? 'bg-emerald-950/50 text-emerald-300 border-emerald-800/70'
                                : 'bg-gray-900 text-gray-400 border-gray-800'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                plan.isActive ? 'bg-emerald-400' : 'bg-gray-500'
                              }`}
                            />
                            {plan.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </div>

                        <div className="min-h-[58px] mb-3">
                          <h3 className="text-lg font-bold font-lexend text-white truncate">
                            {plan.name} Membership
                          </h3>
                          <p className="text-xs text-[#FF8675] mt-0.5 line-clamp-2 leading-snug">
                            {plan.tagline || `${plan.durationMonths || 1} Month Term`}
                          </p>
                        </div>

                        {/* Pricing Block (Fixed Rhythm Across Cards) */}
                        <div className="py-3.5 border-y border-gray-800/80 mb-3.5">
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-3xl font-extrabold text-white font-lexend tabular-nums">
                              ${Number(plan.price ?? 0).toFixed(2)}
                            </span>
                            <span className="text-gray-400 text-xs font-medium">/ month</span>
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-1.5 text-xs">
                            <span className="text-gray-400 tabular-nums">
                              Annual:{' '}
                              <strong className="text-gray-200 font-semibold">
                                ${annualPrice.toFixed(2)}/yr
                              </strong>
                            </span>
                            {savingsPct > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/25 text-[10px] font-semibold">
                                Save {savingsPct}%
                              </span>
                            )}
                          </div>

                          <div className="mt-2.5 min-h-[24px] flex items-center">
                            {isFree ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-md bg-gray-900 border border-gray-800 text-gray-400">
                                Default tier · No store SKU needed
                              </span>
                            ) : hasApple && hasGoogle ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-md bg-emerald-950/40 border border-emerald-800/50 text-emerald-300">
                                <Check className="w-3 h-3" />
                                Apple &amp; Google SKUs linked
                              </span>
                            ) : hasAnySku ? (
                              <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-md bg-cyan-950/40 border border-cyan-800/50 text-cyan-300">
                                {hasApple ? 'Apple SKU linked' : 'Google SKU linked'} (partial)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-[11px] px-2 py-0.5 rounded-md bg-amber-950/40 border border-amber-800/50 text-amber-300">
                                Store SKUs not configured
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Summary Description */}
                        <div className="min-h-[54px] mb-3.5">
                          <p className="text-gray-300 text-xs leading-relaxed line-clamp-3">
                            {plan.description || 'No description provided.'}
                          </p>
                        </div>

                        {/* Benefits List */}
                        <div className="pt-3 border-t border-gray-800/80 mb-4 flex-1">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
                            Included Benefits ({features.length})
                          </p>
                          {features.length === 0 ? (
                            <p className="text-[11px] text-gray-500 italic">No bullet items added.</p>
                          ) : (
                            <div className="space-y-1.5 text-xs">
                              {visibleFeatures.map((feat, idx) => (
                                <div key={idx} className="flex items-start gap-2 text-gray-300">
                                  <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                                  <span className="leading-snug">{feat}</span>
                                </div>
                              ))}
                              {features.length > 4 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedFeatures((prev) => ({
                                      ...prev,
                                      [plan._id]: !prev[plan._id],
                                    }))
                                  }
                                  className="text-[11px] font-medium text-[#FF8675] hover:text-[#FF725E] pl-5 pt-0.5 transition-colors"
                                >
                                  {isExpanded ? 'Show fewer' : `+${features.length - 4} more benefits`}
                                </button>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Capabilities Matrix (Aligned Key-Value Rows) */}
                        <div className="pt-3 border-t border-gray-800/80 mb-4">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500 mb-2">
                            Entitlements
                          </p>
                          <div className="space-y-1.5 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-gray-400">
                                <Radio className="w-3.5 h-3.5 text-[#FF725E] shrink-0" />
                                <span>Radio &amp; Ads</span>
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                                  plan.capabilities?.adFree
                                    ? 'bg-emerald-950/50 text-emerald-300'
                                    : 'bg-gray-900 text-gray-400'
                                }`}
                              >
                                {plan.capabilities?.adFree ? 'Ad-Free' : 'Ad-Supported'}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-gray-400">
                                <Headphones className="w-3.5 h-3.5 text-[#FF725E] shrink-0" />
                                <span>Audio</span>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-gray-900 text-gray-200 text-[11px] font-medium">
                                {audioQualityLabel}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-gray-400">
                                <Download className="w-3.5 h-3.5 text-[#FF725E] shrink-0" />
                                <span>Offline</span>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-gray-900 text-gray-200 text-[11px] font-medium">
                                {downloadLabel}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-gray-400">
                                <Music className="w-3.5 h-3.5 text-[#FF725E] shrink-0" />
                                <span>Perks</span>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-gray-900 text-gray-200 text-[11px] font-medium">
                                {vipLabel}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1.5 text-gray-400">
                                <Video className="w-3.5 h-3.5 text-[#FF725E] shrink-0" />
                                <span>Video Max</span>
                              </span>
                              <span className="px-2 py-0.5 rounded bg-gray-900 text-gray-200 text-[11px] font-medium tabular-nums">
                                {plan.capabilities?.maxVideoHeight || 480}p
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="flex items-center gap-2.5 pt-3.5 border-t border-gray-800/80 mt-auto">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(plan)}
                            className="flex-1 h-9 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white text-xs rounded-xl font-semibold inline-flex items-center justify-center gap-1.5 transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5 text-[#FF725E]" />
                            <span>Edit Plan</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(plan)}
                            disabled={isUpdating}
                            className={`h-9 px-3.5 rounded-xl text-xs font-semibold border transition-colors whitespace-nowrap disabled:opacity-50 ${
                              plan.isActive
                                ? 'bg-rose-950/40 hover:bg-rose-950/70 text-rose-300 border-rose-800/60'
                                : 'bg-emerald-950/40 hover:bg-emerald-950/70 text-emerald-300 border-emerald-800/60'
                            }`}
                          >
                            {plan.isActive ? 'Deactivate' : 'Activate'}
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ==================== TAB 2: SUBSCRIBERS ==================== */}
        {activeTab === 'subscribers' && (
          <div className="space-y-6">
            {/* KPI Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Active Subscribers</p>
                  <p className="text-xl font-bold font-lexend text-emerald-300 tabular-nums">
                    {subStats.activeCount ?? 0}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">
                    {Object.entries(subStats.tierCounts || {})
                      .map(([k, v]) => `${k}: ${v}`)
                      .join(' · ') || 'No active tiers yet'}
                  </p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400 shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Cancelling at End</p>
                  <p className="text-xl font-bold font-lexend text-orange-300 tabular-nums">
                    {subStats.cancellingCount ?? 0}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">Auto-renew disabled</p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <RefreshCw className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Grace Period</p>
                  <p className="text-xl font-bold font-lexend text-amber-300 tabular-nums">
                    {subStats.graceCount ?? 0}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">Payment retry pending</p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Recorded Revenue</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    ${Number(subStats.collectedRevenue || 0).toFixed(2)}
                  </p>
                  <p className="text-[11px] text-gray-500 truncate mt-0.5">Completed ledger charges</p>
                </div>
              </div>
            </div>

            {/* Filter & Search Bar (Uniform h-10 Alignment) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 min-w-0 lg:max-w-md">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={subSearch}
                  onChange={(e) => {
                    setSubSearch(e.target.value);
                    setSubPage(1);
                  }}
                  placeholder="Search email, username, or transaction ID..."
                  className="w-full h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-10 pr-9 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] transition-colors"
                />
                {subSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setSubSearch('');
                      setSubPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="relative">
                  <select
                    value={subStatusFilter}
                    onChange={(e) => {
                      setSubStatusFilter(e.target.value);
                      setSubPage(1);
                    }}
                    className="h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active</option>
                    <option value="cancelling">Cancelling</option>
                    <option value="grace">Grace Period</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="expired">Expired</option>
                    <option value="revoked">Revoked</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={subTierFilter}
                    onChange={(e) => {
                      setSubTierFilter(e.target.value);
                      setSubPage(1);
                    }}
                    className="h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
                  >
                    <option value="all">All Tiers</option>
                    <option value="Gold">Gold</option>
                    <option value="Platinum">Platinum</option>
                    <option value="Diamond">Diamond</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={subProviderFilter}
                    onChange={(e) => {
                      setSubProviderFilter(e.target.value);
                      setSubPage(1);
                    }}
                    className="h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
                  >
                    <option value="all">All Providers</option>
                    <option value="apple">Apple App Store</option>
                    <option value="google">Google Play</option>
                    <option value="admin">Admin Grant</option>
                    <option value="stripe">Stripe</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {hasSubFilters && (
                  <button
                    type="button"
                    onClick={resetSubFilters}
                    className="h-10 px-3 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-medium text-gray-300 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Reset</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => refetchSubscribers()}
                  title="Refresh subscribers"
                  className="h-10 w-10 rounded-xl bg-gray-900/90 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white inline-flex items-center justify-center transition-colors shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${isSubsFetching ? 'animate-spin text-[#FF725E]' : ''}`} />
                </button>
              </div>
            </div>

            {/* Subscribers Table Card */}
            <div className="bg-gray-950/80 border border-gray-800/80 rounded-2xl overflow-hidden shadow-2xl">
              <div className="px-5 py-3.5 border-b border-gray-800/80 bg-gray-900/40 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold font-lexend text-white">Subscriber Directory</h2>
                <span className="text-xs text-gray-400 tabular-nums">
                  {subscribersData?.total ?? subscribers.length} total records
                </span>
              </div>

              {isSubsLoading ? (
                <div className="p-14 text-center">
                  <Loader />
                </div>
              ) : subscribers.length === 0 ? (
                <div className="p-14 text-center">
                  <Users className="w-11 h-11 text-gray-600 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-white mb-1">
                    {hasSubFilters ? 'No matching subscribers' : 'No subscriber records yet'}
                  </h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto mb-4">
                    {hasSubFilters
                      ? 'Try clearing your search or switching status, tier, or provider filters.'
                      : 'Use Grant Membership to assign a complimentary VIP tier or wait for store purchases.'}
                  </p>
                  {hasSubFilters ? (
                    <button
                      type="button"
                      onClick={resetSubFilters}
                      className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-white transition-colors"
                    >
                      Clear Filters
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openGrantModal}
                      className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Grant Membership</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[900px]">
                    <thead className="bg-gray-900/80 border-b border-gray-800 text-gray-400 uppercase text-[11px] font-semibold tracking-wider">
                      <tr>
                        <th className="px-4 py-3.5 whitespace-nowrap">Subscriber</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Plan &amp; Cycle</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Provider</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Start Date</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Renewal / Expiry</th>
                        <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60">
                      {subscribers.map((sub) => {
                        const badge = getSubStatusBadge(sub);
                        const user = sub.userId || {};
                        const plan = sub.subscriptionId || {};
                        const tierTheme = getTierTheme(plan.name);
                        const providerMeta = getProviderMeta(sub.provider);
                        const canRevoke = ['active', 'grace'].includes(sub.status);

                        return (
                          <tr
                            key={sub._id}
                            onClick={() => user._id && setSelectedUserId(user._id)}
                            className="hover:bg-gray-900/50 cursor-pointer transition-colors"
                          >
                            <td className="px-4 py-3.5 align-middle">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-[11px] font-bold text-gray-200 shrink-0">
                                  {getUserInitials(user)}
                                </div>
                                <div className="min-w-0">
                                  <p className="font-semibold text-white truncate">
                                    {getDisplayName(user)}
                                  </p>
                                  <p className="text-[11px] text-gray-400 truncate">{user.email || '-'}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${tierTheme.badge}`}
                              >
                                {plan.name || 'Unknown'}
                              </span>
                              <p className="text-[11px] text-gray-400 capitalize mt-1">
                                {sub.billingCycle || 'monthly'}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-medium ${providerMeta.cls}`}
                              >
                                {providerMeta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${badge.cls}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                {badge.label}
                              </span>
                              <p className="text-[11px] text-gray-500 mt-1">
                                Auto-renew: {sub.autoRenew ? 'On' : 'Off'}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-middle text-gray-300 tabular-nums whitespace-nowrap">
                              {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : '-'}
                            </td>
                            <td className="px-4 py-3.5 align-middle text-gray-300 tabular-nums whitespace-nowrap">
                              {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : 'No expiry'}
                            </td>
                            <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap">
                              <div
                                className="inline-flex items-center justify-end gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => user._id && setSelectedUserId(user._id)}
                                  title="View subscriber timeline"
                                  className="w-8 h-8 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-200 inline-flex items-center justify-center transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmAction({
                                      title: 'Extend Subscription (+30 Days)?',
                                      message: `Extend ${user.email || 'user'}'s ${plan.name || ''} membership by 30 days?`,
                                      confirmText: 'Extend +30 Days',
                                      variant: 'info',
                                      onConfirm: () => handleSubStatusAction(sub._id, 'extend', { extendDays: 30 }),
                                    })
                                  }
                                  title="Extend 30 days"
                                  className="w-8 h-8 rounded-lg bg-blue-950/50 hover:bg-blue-900/60 border border-blue-800/70 text-blue-300 inline-flex items-center justify-center transition-colors"
                                >
                                  <CalendarPlus className="w-3.5 h-3.5" />
                                </button>
                                {canRevoke && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setConfirmAction({
                                        title: 'Revoke Subscription Access?',
                                        message: `Immediately revoke ${user.email || 'user'}'s ${plan.name || ''} access?`,
                                        confirmText: 'Revoke Access',
                                        variant: 'danger',
                                        onConfirm: () => handleSubStatusAction(sub._id, 'revoke'),
                                      })
                                    }
                                    title="Revoke access"
                                    className="w-8 h-8 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 border border-rose-800/70 text-rose-300 inline-flex items-center justify-center transition-colors"
                                  >
                                    <Ban className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {subscribersData?.totalPages > 1 && (
                <div className="px-5 py-3.5 border-t border-gray-800/80 bg-gray-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-400">
                  <span className="tabular-nums">
                    Page <strong className="text-white">{subscribersData.page}</strong> of{' '}
                    <strong className="text-white">{subscribersData.totalPages}</strong> ({subscribersData.total} records)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={subPage <= 1}
                      onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                      className="px-3.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 disabled:opacity-40 text-white font-medium transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={subPage >= subscribersData.totalPages}
                      onClick={() => setSubPage((p) => p + 1)}
                      className="px-3.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 disabled:opacity-40 text-white font-medium transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 3: BILLING TRANSACTIONS ==================== */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            {/* Ledger Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Ledger Events</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    {txData?.total ?? transactions.length}
                  </p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Completed Volume</p>
                  <p className="text-xl font-bold font-lexend text-emerald-300 tabular-nums">
                    ${Number(txData?.totalAmount || 0).toFixed(2)}
                  </p>
                </div>
              </div>

              <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] shrink-0">
                  <ArrowUpRight className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Ledger Page</p>
                  <p className="text-xl font-bold font-lexend text-white tabular-nums">
                    {txData?.page || 1}{' '}
                    <span className="text-sm font-medium text-gray-500">/ {txData?.totalPages || 1}</span>
                  </p>
                </div>
              </div>
            </div>

            {/* Filter & Search Bar (Uniform h-10 Alignment) */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative flex-1 min-w-0 lg:max-w-md">
                <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => {
                    setTxSearch(e.target.value);
                    setTxPage(1);
                  }}
                  placeholder="Search email, plan, or transaction reference..."
                  className="w-full h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-10 pr-9 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] transition-colors"
                />
                {txSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setTxSearch('');
                      setTxPage(1);
                    }}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-gray-400 hover:text-white hover:bg-gray-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="relative">
                  <select
                    value={txEventFilter}
                    onChange={(e) => {
                      setTxEventFilter(e.target.value);
                      setTxPage(1);
                    }}
                    className="h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
                  >
                    <option value="all">All Events</option>
                    <option value="purchased">Purchased</option>
                    <option value="renewed">Renewed</option>
                    <option value="upgraded">Upgraded</option>
                    <option value="downgraded">Downgraded</option>
                    <option value="cancelled">Cancelled</option>
                    <option value="admin_granted">Admin Granted</option>
                    <option value="extended">Extended</option>
                    <option value="revoked">Revoked</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                <div className="relative">
                  <select
                    value={txProviderFilter}
                    onChange={(e) => {
                      setTxProviderFilter(e.target.value);
                      setTxPage(1);
                    }}
                    className="h-10 bg-gray-900/90 border border-gray-800 rounded-xl pl-3.5 pr-9 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
                  >
                    <option value="all">All Providers</option>
                    <option value="apple">Apple App Store</option>
                    <option value="google">Google Play</option>
                    <option value="admin">Admin Grant</option>
                    <option value="stripe">Stripe</option>
                  </select>
                  <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {hasTxFilters && (
                  <button
                    type="button"
                    onClick={resetTxFilters}
                    className="h-10 px-3 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-medium text-gray-300 hover:text-white inline-flex items-center gap-1.5 transition-colors"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Reset</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => refetchTx()}
                  title="Refresh transactions"
                  className="h-10 w-10 rounded-xl bg-gray-900/90 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white inline-flex items-center justify-center transition-colors shrink-0"
                >
                  <RefreshCw className={`w-4 h-4 ${isTxFetching ? 'animate-spin text-[#FF725E]' : ''}`} />
                </button>
              </div>
            </div>

            {/* Transactions Table Card */}
            <div className="bg-gray-950/80 border border-gray-800/80 rounded-2xl overflow-hidden shadow-2xl">
              <div className="px-5 py-3.5 border-b border-gray-800/80 bg-gray-900/40 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold font-lexend text-white">Billing Ledger</h2>
                <span className="text-xs text-gray-400 tabular-nums">
                  {txData?.total ?? transactions.length} recorded events
                </span>
              </div>

              {isTxLoading ? (
                <div className="p-14 text-center">
                  <Loader />
                </div>
              ) : transactions.length === 0 ? (
                <div className="p-14 text-center">
                  <Receipt className="w-11 h-11 text-gray-600 mx-auto mb-3" />
                  <h3 className="text-base font-semibold text-white mb-1">
                    {hasTxFilters ? 'No matching transactions' : 'No subscription transactions yet'}
                  </h3>
                  <p className="text-xs text-gray-400 max-w-md mx-auto mb-4">
                    {hasTxFilters
                      ? 'Try clearing your search or switching event/provider filters.'
                      : 'Purchases, renewals, upgrades, and admin grants will appear in this audit ledger.'}
                  </p>
                  {hasTxFilters && (
                    <button
                      type="button"
                      onClick={resetTxFilters}
                      className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-white transition-colors"
                    >
                      Clear Filters
                    </button>
                  )}
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[920px]">
                    <thead className="bg-gray-900/80 border-b border-gray-800 text-gray-400 uppercase text-[11px] font-semibold tracking-wider">
                      <tr>
                        <th className="px-4 py-3.5 whitespace-nowrap">Date</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Subscriber</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Plan &amp; Cycle</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Event</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Provider</th>
                        <th className="px-4 py-3.5 text-right whitespace-nowrap">Amount</th>
                        <th className="px-4 py-3.5 whitespace-nowrap">Reference / Note</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-800/60">
                      {transactions.map((tx) => {
                        const createdDate = tx.createdAt ? new Date(tx.createdAt) : null;
                        const providerMeta = getProviderMeta(tx.provider);
                        const tierTheme = getTierTheme(tx.planName);
                        const txUser = tx.userId || {};

                        return (
                          <tr key={tx._id} className="hover:bg-gray-900/40 transition-colors">
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap tabular-nums">
                              {createdDate ? (
                                <>
                                  <p className="text-gray-200 font-medium">
                                    {createdDate.toLocaleDateString()}
                                  </p>
                                  <p className="text-[11px] text-gray-500 flex items-center gap-1 mt-0.5">
                                    <Clock className="w-3 h-3 shrink-0" />
                                    {createdDate.toLocaleTimeString([], {
                                      hour: '2-digit',
                                      minute: '2-digit',
                                    })}
                                  </p>
                                </>
                              ) : (
                                '-'
                              )}
                            </td>
                            <td className="px-4 py-3.5 align-middle">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-7 h-7 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-[10px] font-bold text-gray-300 shrink-0">
                                  {getUserInitials(txUser)}
                                </div>
                                <div className="min-w-0">
                                  <p className="text-white font-medium truncate">
                                    {getDisplayName(txUser)}
                                  </p>
                                  <p className="text-[11px] text-gray-400 truncate">
                                    {txUser.email || '-'}
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-semibold ${tierTheme.badge}`}
                              >
                                {tx.planName || 'Membership'}
                              </span>
                              <p className="text-[11px] text-gray-400 capitalize mt-1">
                                {tx.billingCycle || 'monthly'}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-medium capitalize ${getEventBadge(
                                  tx.eventType
                                )}`}
                              >
                                {String(tx.eventType || '').replace(/_/g, ' ')}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-1 rounded-lg border text-[11px] font-medium ${providerMeta.cls}`}
                              >
                                {providerMeta.label}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 align-middle text-right whitespace-nowrap tabular-nums">
                              <span className="font-bold text-white">
                                ${Number(tx.amount || 0).toFixed(2)}
                              </span>{' '}
                              <span className="text-[10px] text-gray-500">{tx.currency || 'USD'}</span>
                            </td>
                            <td className="px-4 py-3.5 align-middle max-w-[240px]">
                              {tx.providerTransactionId ? (
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[11px] font-mono text-gray-300 truncate">
                                    {tx.providerTransactionId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleCopyRef(tx.providerTransactionId)}
                                    title="Copy transaction ID"
                                    className="p-1 rounded hover:bg-gray-800 text-gray-400 hover:text-white shrink-0"
                                  >
                                    {copiedTxRef === tx.providerTransactionId ? (
                                      <Check className="w-3 h-3 text-emerald-400" />
                                    ) : (
                                      <Copy className="w-3 h-3" />
                                    )}
                                  </button>
                                </div>
                              ) : null}
                              {tx.note ? (
                                <p className="text-[11px] text-gray-400 truncate mt-0.5" title={tx.note}>
                                  {tx.note}
                                </p>
                              ) : !tx.providerTransactionId ? (
                                <span className="text-gray-600">—</span>
                              ) : null}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {txData?.totalPages > 1 && (
                <div className="px-5 py-3.5 border-t border-gray-800/80 bg-gray-900/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-400">
                  <span className="tabular-nums">
                    Page <strong className="text-white">{txData.page}</strong> of{' '}
                    <strong className="text-white">{txData.totalPages}</strong> ({txData.total} events · Completed:{' '}
                    <strong className="text-emerald-300">${Number(txData.totalAmount || 0).toFixed(2)}</strong>)
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={txPage <= 1}
                      onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                      className="px-3.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 disabled:opacity-40 text-white font-medium transition-colors"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={txPage >= txData.totalPages}
                      onClick={() => setTxPage((p) => p + 1)}
                      className="px-3.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 disabled:opacity-40 text-white font-medium transition-colors"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ==================== TAB 4: WIN-BACK & GRACE RADAR ==================== */}
        {activeTab === 'winback' && <ChurnRadarPanel />}
      </div>

      {/* ==================== MODAL: PLAN CREATE / EDIT ==================== */}
      {modalMode && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => !isCreating && !isUpdating && setModalMode(null)}
        >
          <div
            className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950/70 shrink-0">
              <div>
                <h2 className="text-lg font-bold font-lexend text-white">
                  {modalMode === 'create' ? 'Create Membership Tier' : `Edit ${formData.name} Membership`}
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Configure pricing, store product IDs, and playback entitlements.
                </p>
              </div>
              <button
                type="button"
                disabled={isCreating || isUpdating}
                onClick={() => setModalMode(null)}
                className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form id="plan-editor-form" onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5 text-sm">
              {/* Tier & Pricing */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">Plan Tier *</label>
                  <div className="relative">
                    <select
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl pl-3.5 pr-9 text-xs text-white focus:outline-none focus:border-[#FF725E] appearance-none"
                    >
                      {PLAN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                    Monthly Price (USD) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                    Annual Price (USD)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.annualPrice}
                    onChange={(e) =>
                      setFormData({ ...formData, annualPrice: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  placeholder="e.g. Take your listening experience to the next level!"
                  className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                  Summary Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                  Membership Benefits (one per line)
                </label>
                <textarea
                  rows={4}
                  value={formData.featuresText}
                  onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              {/* Store Product IDs */}
              <div className="bg-gray-950/60 border border-gray-800 rounded-xl p-4 space-y-3">
                <p className="text-xs font-semibold text-gray-300">App Store &amp; Play Store SKUs</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-400 text-[11px] mb-1">Google Monthly SKU</label>
                    <input
                      type="text"
                      value={formData.googleProductId}
                      onChange={(e) =>
                        setFormData({ ...formData, googleProductId: e.target.value })
                      }
                      placeholder="e.g. mcr_gold_monthly"
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 text-[11px] mb-1">Google Annual SKU</label>
                    <input
                      type="text"
                      value={formData.googleAnnualProductId}
                      onChange={(e) =>
                        setFormData({ ...formData, googleAnnualProductId: e.target.value })
                      }
                      placeholder="e.g. mcr_gold_annual"
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 text-[11px] mb-1">Apple Monthly SKU</label>
                    <input
                      type="text"
                      value={formData.appleProductId}
                      onChange={(e) =>
                        setFormData({ ...formData, appleProductId: e.target.value })
                      }
                      placeholder="e.g. com.pe.mcr.gold.monthly"
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-400 text-[11px] mb-1">Apple Annual SKU</label>
                    <input
                      type="text"
                      value={formData.appleAnnualProductId}
                      onChange={(e) =>
                        setFormData({ ...formData, appleAnnualProductId: e.target.value })
                      }
                      placeholder="e.g. com.pe.mcr.gold.annual"
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>
              </div>

              {/* Capabilities */}
              <div className="bg-gray-950/60 border border-gray-800 rounded-xl p-4">
                <p className="text-gray-300 text-xs font-semibold mb-3 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#FF725E]" />
                  <span>Capabilities &amp; Entitlements</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAPABILITY_TOGGLES.map((cap) => {
                    const checked = Boolean(formData.capabilities?.[cap.key]);
                    return (
                      <label
                        key={cap.key}
                        className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#FF725E]/10 border-[#FF725E]/35 text-white'
                            : 'bg-gray-900/70 border-gray-800 text-gray-300 hover:border-gray-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              capabilities: {
                                ...formData.capabilities,
                                [cap.key]: e.target.checked,
                              },
                            })
                          }
                          className="w-4 h-4 accent-[#FF725E] shrink-0"
                        />
                        <span className="text-xs font-medium">{cap.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Resolution, Duration & Visibility */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                    Max Video Resolution
                  </label>
                  <div className="relative">
                    <select
                      value={formData.capabilities.maxVideoHeight}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          capabilities: {
                            ...formData.capabilities,
                            maxVideoHeight: parseInt(e.target.value, 10),
                          },
                        })
                      }
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl pl-3.5 pr-9 text-xs text-white focus:outline-none focus:border-[#FF725E] appearance-none"
                    >
                      <option value={480}>480p SD</option>
                      <option value={720}>720p HD</option>
                      <option value={1080}>1080p Full HD</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                    Duration (Months)
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.durationMonths}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        durationMonths: parseInt(e.target.value, 10) || 1,
                      })
                    }
                    className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>

                <label className="h-10 px-3.5 rounded-xl bg-gray-800/80 border border-gray-700 flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-medium text-gray-200">Plan Active</span>
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isActive)}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#FF725E]"
                  />
                </label>
              </div>
            </form>

            <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-800 bg-gray-950/70 shrink-0">
              <button
                type="button"
                disabled={isCreating || isUpdating}
                onClick={() => setModalMode(null)}
                className="h-10 px-4 bg-gray-800 hover:bg-gray-700 text-gray-200 rounded-xl text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="plan-editor-form"
                disabled={isCreating || isUpdating}
                className="h-10 px-5 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isCreating || isUpdating ? 'Saving...' : 'Save Plan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== MODAL: GRANT COMPLIMENTARY MEMBERSHIP ==================== */}
      {showGrantModal && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
          onClick={() => !isGranting && setShowGrantModal(false)}
        >
          <div
            className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950/70">
              <div>
                <h2 className="text-base font-bold font-lexend text-white">
                  Grant VIP / Complimentary Membership
                </h2>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Assigns immediate tier access and logs an admin grant event.
                </p>
              </div>
              <button
                type="button"
                disabled={isGranting}
                onClick={() => setShowGrantModal(false)}
                className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGrantSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 mb-1.5 font-medium">Listener Email *</label>
                <input
                  type="email"
                  required
                  value={grantForm.email}
                  onChange={(e) => setGrantForm({ ...grantForm, email: e.target.value })}
                  placeholder="user@example.com"
                  className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 mb-1.5 font-medium">Membership Tier *</label>
                  <div className="relative">
                    <select
                      value={grantForm.subscriptionId}
                      onChange={(e) => setGrantForm({ ...grantForm, subscriptionId: e.target.value })}
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl pl-3 pr-8 text-xs text-white focus:outline-none focus:border-[#FF725E] appearance-none"
                    >
                      <option value="">-- Choose Tier --</option>
                      {planList
                        .filter((p) => p.name !== 'Free')
                        .map((p) => (
                          <option key={p._id} value={p._id}>
                            {p.name}
                          </option>
                        ))}
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
                <div>
                  <label className="block text-gray-300 mb-1.5 font-medium">Billing Cycle</label>
                  <div className="relative">
                    <select
                      value={grantForm.billingCycle}
                      onChange={(e) =>
                        setGrantForm({
                          ...grantForm,
                          billingCycle: e.target.value,
                          durationDays: e.target.value === 'annual' ? 365 : 30,
                        })
                      }
                      className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl pl-3 pr-8 text-xs text-white focus:outline-none focus:border-[#FF725E] appearance-none"
                    >
                      <option value="monthly">Monthly</option>
                      <option value="annual">Annual</option>
                    </select>
                    <ChevronDown className="w-4 h-4 text-gray-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 mb-1.5 font-medium">Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="3650"
                  value={grantForm.durationDays}
                  onChange={(e) =>
                    setGrantForm({ ...grantForm, durationDays: parseInt(e.target.value, 10) || 30 })
                  }
                  className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1.5 font-medium">Admin Note</label>
                <input
                  type="text"
                  value={grantForm.note}
                  onChange={(e) => setGrantForm({ ...grantForm, note: e.target.value })}
                  placeholder="e.g. Artist promo / customer support comp"
                  className="w-full h-10 bg-gray-800 border border-gray-700 rounded-xl px-3.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  disabled={isGranting}
                  onClick={() => setShowGrantModal(false)}
                  className="h-10 px-4 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGranting}
                  className="h-10 px-5 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold transition-colors disabled:opacity-50"
                >
                  {isGranting ? 'Granting...' : 'Grant Membership'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ==================== MODAL: SUBSCRIBER DETAILS & TIMELINE ==================== */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedUserId('')}
        >
          <div
            className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950/70 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-full bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-xs font-bold text-[#FF8675] shrink-0">
                  {getUserInitials(userSubHistory?.user || {})}
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold font-lexend text-white truncate">
                    {userSubHistory?.user?.email || 'Subscriber Details'}
                  </h3>
                  <p className="text-xs text-gray-400 truncate">
                    {userSubHistory?.user?.username
                      ? `@${userSubHistory.user.username}`
                      : 'Subscription history & actions'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId('')}
                className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 hover:text-white transition-colors shrink-0"
                aria-label="Close subscriber modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-6 text-xs">
              {isHistoryFetching && !userSubHistory ? (
                <div className="py-12 text-center">
                  <Loader />
                </div>
              ) : (
                <>
                  <div>
                    <h4 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
                      Subscription Records ({userSubHistory?.subscriptions?.length || 0})
                    </h4>
                    {!userSubHistory?.subscriptions?.length ? (
                      <p className="text-gray-500">No subscription records found for this listener.</p>
                    ) : (
                      <div className="space-y-2.5">
                        {userSubHistory.subscriptions.map((sub) => {
                          const badge = getSubStatusBadge(sub);
                          const providerMeta = getProviderMeta(sub.provider);
                          return (
                            <div
                              key={sub._id}
                              className="bg-gray-950/70 border border-gray-800 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-white">
                                    {sub.subscriptionId?.name || 'Membership'}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-medium ${badge.cls}`}
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                                    {badge.label}
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded-md border text-[10px] font-medium ${providerMeta.cls}`}
                                  >
                                    {providerMeta.label}
                                  </span>
                                </div>
                                <p className="text-gray-400 mt-1.5 tabular-nums">
                                  Cycle: <span className="capitalize text-gray-300">{sub.billingCycle}</span> · Start:{' '}
                                  {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : '-'} · End:{' '}
                                  {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : 'No expiry'}
                                </p>
                                {sub.note && <p className="text-gray-500 mt-1 italic">{sub.note}</p>}
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  disabled={isUpdatingSubStatus}
                                  onClick={() => handleSubStatusAction(sub._id, 'extend', { extendDays: 30 })}
                                  className="h-8 px-3 rounded-lg bg-blue-950/50 hover:bg-blue-900/60 text-blue-300 border border-blue-800/70 font-semibold transition-colors"
                                >
                                  +30d
                                </button>
                                {['active', 'grace'].includes(sub.status) && (
                                  <button
                                    type="button"
                                    disabled={isUpdatingSubStatus}
                                    onClick={() =>
                                      setConfirmAction({
                                        title: 'Revoke Subscription Access?',
                                        message: `Immediately revoke ${userSubHistory?.user?.email || 'this user'}'s ${sub.subscriptionId?.name || ''} access?`,
                                        confirmText: 'Revoke Access',
                                        variant: 'danger',
                                        onConfirm: () => handleSubStatusAction(sub._id, 'revoke'),
                                      })
                                    }
                                    className="h-8 px-3 rounded-lg bg-rose-950/50 hover:bg-rose-900/60 text-rose-300 border border-rose-800/70 font-semibold transition-colors"
                                  >
                                    Revoke
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
                      Transaction Timeline ({userSubHistory?.transactions?.length || 0})
                    </h4>
                    {!userSubHistory?.transactions?.length ? (
                      <p className="text-gray-500">No transaction events recorded for this user yet.</p>
                    ) : (
                      <div className="divide-y divide-gray-800/80 border border-gray-800 rounded-xl overflow-hidden">
                        {userSubHistory.transactions.map((tx) => (
                          <div
                            key={tx._id}
                            className="p-3.5 bg-gray-950/50 flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full border text-[10px] font-medium capitalize ${getEventBadge(
                                    tx.eventType
                                  )}`}
                                >
                                  {String(tx.eventType || '').replace(/_/g, ' ')}
                                </span>
                                <span className="text-white font-semibold">
                                  {tx.planName} ({tx.billingCycle})
                                </span>
                              </div>
                              <p className="text-gray-400 text-[11px] mt-1 tabular-nums">
                                {tx.provider?.toUpperCase()} · {new Date(tx.createdAt).toLocaleString()}
                                {tx.note ? ` · ${tx.note}` : ''}
                              </p>
                            </div>
                            <span className="font-bold text-white tabular-nums shrink-0">
                              ${Number(tx.amount || 0).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(confirmAction)}
        onClose={() => !isUpdatingSubStatus && setConfirmAction(null)}
        onConfirm={confirmAction?.onConfirm}
        title={confirmAction?.title || ''}
        message={confirmAction?.message || ''}
        confirmText={confirmAction?.confirmText || 'Confirm'}
        cancelText="Cancel"
        variant={confirmAction?.variant || 'info'}
        isLoading={isUpdatingSubStatus}
      />
    </div>
  );
};

export default SubscriptionPlans;
