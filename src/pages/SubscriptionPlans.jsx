import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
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
} from 'lucide-react';
import { toast } from 'react-toastify';
import { BASE_URL } from '../constant';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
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
  { key: 'highestQualityAudio', label: 'Highest Available Audio Quality' },
  { key: 'audioDownload', label: 'Offline Audio Downloads' },
  { key: 'videoDownload', label: 'Offline Video Downloads' },
  { key: 'earlyAccess', label: 'Early Access to Selected Releases' },
  { key: 'vipOffers', label: 'VIP Offers & Events' },
];

const PRICING_AT_A_GLANCE = [
  { tier: 'Free', monthly: '$0.00/month', annual: '$0.00/year', badge: 'bg-gray-800 text-gray-300' },
  { tier: 'Gold', monthly: '$4.99/month', annual: '$49.99/year', badge: 'bg-amber-900/40 text-amber-300' },
  { tier: 'Platinum', monthly: '$9.99/month', annual: '$99.99/year', badge: 'bg-slate-800 text-slate-200' },
  { tier: 'Diamond', monthly: '$14.99/month', annual: '$149.99/year', badge: 'bg-cyan-900/40 text-cyan-300' },
];

function getSubStatusBadge(sub) {
  if (sub.status === 'grace') return { label: 'Grace Period', cls: 'bg-amber-900/40 text-amber-300 border-amber-700' };
  if (['active'].includes(sub.status) && !sub.autoRenew && sub.provider !== 'admin') {
    return { label: 'Cancelling', cls: 'bg-orange-900/40 text-orange-300 border-orange-700' };
  }
  if (sub.status === 'active') return { label: 'Active', cls: 'bg-emerald-900/40 text-emerald-300 border-emerald-700' };
  if (sub.status === 'cancelled') return { label: 'Cancelled', cls: 'bg-rose-900/40 text-rose-300 border-rose-700' };
  if (sub.status === 'revoked') return { label: 'Revoked', cls: 'bg-red-900/40 text-red-300 border-red-700' };
  if (sub.status === 'expired') return { label: 'Expired', cls: 'bg-gray-800 text-gray-400 border-gray-700' };
  return { label: sub.status || 'Pending', cls: 'bg-gray-800 text-gray-300 border-gray-700' };
}

function getEventBadge(eventType) {
  switch (eventType) {
    case 'purchased':
    case 'admin_granted':
    case 'reactivated':
      return 'bg-emerald-900/40 text-emerald-300 border-emerald-700';
    case 'upgraded':
      return 'bg-[#FF725E]/20 text-[#FF8675] border-[#FF725E]/50';
    case 'renewed':
    case 'extended':
      return 'bg-blue-900/40 text-blue-300 border-blue-700';
    case 'downgraded':
    case 'cycle_changed':
    case 'grace':
      return 'bg-amber-900/40 text-amber-300 border-amber-700';
    case 'cancelled':
    case 'revoked':
    case 'expired':
      return 'bg-red-900/40 text-red-300 border-red-700';
    default:
      return 'bg-gray-800 text-gray-300 border-gray-700';
  }
}

const SubscriptionPlans = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('plans'); // 'plans' | 'subscribers' | 'transactions'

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

  const {
    data: subscribersData,
    isLoading: isSubsLoading,
    refetch: refetchSubscribers,
  } = useGetAdminSubscriptionsQuery(
    {
      status: subStatusFilter,
      tier: subTierFilter,
      provider: subProviderFilter,
      search: subSearch,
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
    refetch: refetchTx,
  } = useGetAdminSubscriptionTransactionsQuery(
    {
      eventType: txEventFilter,
      provider: txProviderFilter,
      search: txSearch,
      page: txPage,
      limit: 25,
    },
    { skip: activeTab !== 'transactions' }
  );

  const [grantSubscription, { isLoading: isGranting }] = useGrantAdminSubscriptionMutation();
  const [updateSubStatus, { isLoading: isUpdatingSubStatus }] = useUpdateAdminSubscriptionStatusMutation();

  const planList = Array.isArray(plans) ? plans : [];
  const subscribers = subscribersData?.subscribers || [];
  const subStats = subscribersData?.stats || {};
  const transactions = txData?.transactions || [];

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
      description: 'Ad-free listening with enhanced music discovery, premium radio access, and premium podcasts.',
      featuresText: 'Everything included in Free\nAd-free listening\nEnhanced music discovery\nPremium radio access',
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

  return (
    <div className="bg-black text-white min-h-screen w-full min-w-0 overflow-x-hidden p-4 sm:p-6 font-inter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-semibold font-lexend">
              Music Collision Radio — Subscriptions &amp; Billing
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
              Manage membership tiers, active subscribers, upgrades/cancellations, and billing transactions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {activeTab === 'plans' && (
            <>
              <button
                type="button"
                onClick={handleSeedOfficial}
                disabled={isSeeding}
                className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white px-4 py-2.5 rounded-lg text-xs font-medium transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#FF725E]" />
                <span>{isSeeding ? 'Syncing...' : 'Sync Official 4-Tier Plans'}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="flex items-center gap-2 bg-[#FF725E] hover:bg-[#e05f4c] text-white px-4 py-2.5 rounded-lg text-xs font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>New Plan</span>
              </button>
            </>
          )}
          {activeTab === 'subscribers' && (
            <button
              type="button"
              onClick={() => {
                const defaultPlan = planList.find((p) => p.name === 'Platinum') || planList.find((p) => p.price > 0) || planList[0];
                setGrantForm((prev) => ({
                  ...prev,
                  subscriptionId: prev.subscriptionId || defaultPlan?._id || '',
                }));
                setShowGrantModal(true);
              }}
              className="flex items-center gap-2 bg-[#FF725E] hover:bg-[#e05f4c] text-white px-4 py-2.5 rounded-lg text-xs font-medium transition-colors"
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
              className="flex items-center gap-2 bg-gray-800 hover:bg-gray-700 border border-gray-700 text-white px-4 py-2.5 rounded-lg text-xs font-medium transition-colors"
            >
              <Download className="w-4 h-4 text-[#FF725E]" />
              <span>{exportingCsv ? 'Exporting...' : 'Export CSV'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-800 pb-3">
        {[
          { id: 'plans', label: 'Membership Plans', icon: Crown },
          { id: 'subscribers', label: 'Subscribers', icon: Users },
          { id: 'transactions', label: 'Billing Transactions', icon: Receipt },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                active
                  ? 'bg-[#FF725E] text-white border-[#FF725E]'
                  : 'bg-gray-900 text-gray-300 border-gray-800 hover:bg-gray-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: PLANS */}
      {activeTab === 'plans' && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
            {PRICING_AT_A_GLANCE.map((row) => (
              <div key={row.tier} className="bg-gray-900/80 border border-gray-800 rounded-xl p-3.5">
                <div className="flex items-center justify-between mb-1">
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-md ${row.badge}`}>
                    {row.tier}
                  </span>
                  <Crown className="w-3.5 h-3.5 text-[#FF725E]" />
                </div>
                <p className="text-sm font-bold text-white mt-2">{row.monthly}</p>
                <p className="text-[11px] text-gray-400">{row.annual}</p>
              </div>
            ))}
          </div>

          {isLoading ? (
            <div className="p-12 text-center"><Loader /></div>
          ) : error ? (
            <div className="p-6 bg-red-900/20 border border-red-800 rounded-xl text-red-400 text-sm">
              Failed to load subscription plans: {error.data?.message || error.message || 'Error'}
            </div>
          ) : planList.length === 0 ? (
            <div className="p-12 text-center text-gray-400 bg-gray-900 rounded-2xl border border-gray-800">
              No subscription plans created yet. Click <strong>Sync Official 4-Tier Plans</strong> to initialize Free, Gold, Platinum, and Diamond.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5">
              {planList.map((plan) => {
                const hasStoreSkus = Boolean(plan.appleProductId || plan.googleProductId);
                return (
                  <div
                    key={plan._id}
                    className={`rounded-2xl p-5 bg-gray-900 border transition-all flex flex-col justify-between ${
                      plan.isActive ? 'border-gray-800 hover:border-gray-700' : 'border-gray-800/50 opacity-70'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <div>
                          <h3 className="text-lg font-bold font-lexend text-white">{plan.name} Membership</h3>
                          <p className="text-[11px] text-[#FF8675] mt-0.5">
                            {plan.tagline || `${plan.durationMonths || 1} Month Term`}
                          </p>
                        </div>
                        <span
                          className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium flex-shrink-0 ${
                            plan.isActive ? 'bg-emerald-900/50 text-emerald-300 border border-emerald-800' : 'bg-gray-800 text-gray-400'
                          }`}
                        >
                          {plan.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </div>

                      <div className="mb-4">
                        <div className="flex items-baseline gap-1">
                          <span className="text-2xl font-extrabold text-white font-lexend">
                            ${Number(plan.price ?? 0).toFixed(2)}
                          </span>
                          <span className="text-gray-400 text-xs">/ month</span>
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Annual: <strong className="text-gray-200">${Number(plan.annualPrice ?? 0).toFixed(2)}/year</strong>
                        </p>
                        {plan.price > 0 && (
                          <p className={`text-[11px] mt-1.5 ${hasStoreSkus ? 'text-emerald-400' : 'text-amber-400'}`}>
                            {hasStoreSkus ? 'Store SKUs linked' : 'Store SKUs not configured yet'}
                          </p>
                        )}
                        <p className="text-gray-300 text-xs mt-2.5 leading-relaxed">
                          {plan.description}
                        </p>
                      </div>

                      {Array.isArray(plan.features) && plan.features.length > 0 && (
                        <div className="space-y-1.5 pt-3 border-t border-gray-800 mb-4 text-xs">
                          {plan.features.slice(0, 5).map((feat, idx) => (
                            <div key={idx} className="flex items-start gap-2 text-gray-300">
                              <Check className="w-3.5 h-3.5 text-emerald-400 mt-0.5 flex-shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))}
                          {plan.features.length > 5 && (
                            <p className="text-[11px] text-gray-500 pl-5">+{plan.features.length - 5} more benefits</p>
                          )}
                        </div>
                      )}

                      <div className="space-y-2 pt-3 border-t border-gray-800 mb-5 text-xs">
                        <div className="flex items-center gap-2 text-gray-300">
                          <Radio className="w-3.5 h-3.5 text-[#FF725E]" />
                          <span>Ad-Free / Premium Radio: {plan.capabilities?.adFree ? 'Yes' : 'Ad-Supported'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-300">
                          <Headphones className="w-3.5 h-3.5 text-[#FF725E]" />
                          <span>
                            Audio Quality:{' '}
                            {plan.capabilities?.highestQualityAudio
                              ? 'Highest'
                              : plan.capabilities?.highQualityAudio
                              ? 'High'
                              : 'Standard'}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-300">
                          <Download className="w-3.5 h-3.5 text-[#FF725E]" />
                          <span>Offline Downloads: {plan.capabilities?.audioDownload ? 'Enabled' : 'No'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-300">
                          <Music className="w-3.5 h-3.5 text-[#FF725E]" />
                          <span>Early Access &amp; VIP: {plan.capabilities?.vipOffers ? 'Diamond VIP' : plan.capabilities?.earlyAccess ? 'Early Access' : 'Standard'}</span>
                        </div>
                        <div className="flex items-center gap-2 text-gray-300">
                          <Video className="w-3.5 h-3.5 text-[#FF725E]" />
                          <span>Video Max: {plan.capabilities?.maxVideoHeight || 480}p</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-gray-800">
                      <button
                        onClick={() => handleOpenEdit(plan)}
                        className="flex-1 bg-gray-800 hover:bg-gray-700 text-white text-xs py-2 rounded-lg font-medium flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <Edit className="w-3.5 h-3.5 text-[#FF725E]" />
                        <span>Edit</span>
                      </button>
                      <button
                        onClick={() => handleToggleActive(plan)}
                        disabled={isUpdating}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                          plan.isActive ? 'bg-red-900/40 hover:bg-red-900/60 text-red-300' : 'bg-green-900/40 hover:bg-green-900/60 text-green-300'
                        }`}
                      >
                        {plan.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* TAB 2: SUBSCRIBERS */}
      {activeTab === 'subscribers' && (
        <div className="space-y-5">
          {/* KPI Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Active Subscribers</span>
                <Users className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-2xl font-extrabold text-white font-lexend mt-2">{subStats.activeCount ?? 0}</p>
              <p className="text-[11px] text-gray-500 mt-1">
                {Object.entries(subStats.tierCounts || {}).map(([k, v]) => `${k}: ${v}`).join(' · ') || 'No active tiers yet'}
              </p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Cancelling at End</span>
                <AlertTriangle className="w-4 h-4 text-orange-400" />
              </div>
              <p className="text-2xl font-extrabold text-white font-lexend mt-2">{subStats.cancellingCount ?? 0}</p>
              <p className="text-[11px] text-gray-500 mt-1">Auto-renew disabled</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Grace Period</span>
                <RefreshCw className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-2xl font-extrabold text-white font-lexend mt-2">{subStats.graceCount ?? 0}</p>
              <p className="text-[11px] text-gray-500 mt-1">Payment retry pending</p>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-gray-400">
                <span>Recorded Revenue</span>
                <DollarSign className="w-4 h-4 text-[#FF725E]" />
              </div>
              <p className="text-2xl font-extrabold text-white font-lexend mt-2">
                ${Number(subStats.collectedRevenue || 0).toFixed(2)}
              </p>
              <p className="text-[11px] text-gray-500 mt-1">Completed ledger charges</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={subSearch}
                onChange={(e) => {
                  setSubSearch(e.target.value);
                  setSubPage(1);
                }}
                placeholder="Search by user email, username, or transaction ID..."
                className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <select
                value={subStatusFilter}
                onChange={(e) => {
                  setSubStatusFilter(e.target.value);
                  setSubPage(1);
                }}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="cancelling">Cancelling</option>
                <option value="grace">Grace Period</option>
                <option value="cancelled">Cancelled</option>
                <option value="expired">Expired</option>
                <option value="revoked">Revoked</option>
              </select>

              <select
                value={subTierFilter}
                onChange={(e) => {
                  setSubTierFilter(e.target.value);
                  setSubPage(1);
                }}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="all">All Tiers</option>
                <option value="Gold">Gold</option>
                <option value="Platinum">Platinum</option>
                <option value="Diamond">Diamond</option>
              </select>

              <select
                value={subProviderFilter}
                onChange={(e) => {
                  setSubProviderFilter(e.target.value);
                  setSubPage(1);
                }}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="all">All Providers</option>
                <option value="apple">Apple App Store</option>
                <option value="google">Google Play</option>
                <option value="admin">Admin Grant</option>
                <option value="stripe">Stripe</option>
              </select>
            </div>
          </div>

          {/* Subscribers Table */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
            {isSubsLoading ? (
              <div className="p-10 text-center"><Loader /></div>
            ) : subscribers.length === 0 ? (
              <div className="p-10 text-center text-gray-400 text-sm">
                No subscriber records match these filters. Use <strong>Grant Membership</strong> to assign a VIP plan or verify store purchases.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[860px]">
                  <thead className="bg-gray-800 border-b border-gray-700 text-gray-300">
                    <tr>
                      <th className="px-4 py-3 font-medium">Subscriber</th>
                      <th className="px-4 py-3 font-medium">Plan &amp; Cycle</th>
                      <th className="px-4 py-3 font-medium">Provider</th>
                      <th className="px-4 py-3 font-medium">Status</th>
                      <th className="px-4 py-3 font-medium">Start</th>
                      <th className="px-4 py-3 font-medium">Renewal / Expiry</th>
                      <th className="px-4 py-3 font-medium text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {subscribers.map((sub) => {
                      const badge = getSubStatusBadge(sub);
                      const user = sub.userId || {};
                      const plan = sub.subscriptionId || {};
                      return (
                        <tr
                          key={sub._id}
                          onClick={() => user._id && setSelectedUserId(user._id)}
                          className="hover:bg-gray-800/50 cursor-pointer transition-colors"
                        >
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">
                              {[user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || 'User'}
                            </p>
                            <p className="text-[11px] text-gray-400">{user.email || '-'}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">{plan.name || 'Unknown'}</p>
                            <p className="text-[11px] text-gray-400 capitalize">{sub.billingCycle || 'monthly'}</p>
                          </td>
                          <td className="px-4 py-3 uppercase text-[11px] text-gray-300">
                            {sub.provider}
                          </td>
                          <td className="px-4 py-3">
                            <span className={`px-2 py-0.5 rounded-full border text-[11px] font-medium ${badge.cls}`}>
                              {badge.label}
                            </span>
                            <p className="text-[10px] text-gray-500 mt-1">
                              Auto-renew: {sub.autoRenew ? 'On' : 'Off'}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-gray-300">
                            {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : '-'}
                          </td>
                          <td className="px-4 py-3 text-gray-300">
                            {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : 'No expiry'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                              <button
                                type="button"
                                onClick={() => user._id && setSelectedUserId(user._id)}
                                title="View subscriber timeline"
                                className="p-1.5 rounded bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-200"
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
                                className="p-1.5 rounded bg-blue-900/30 hover:bg-blue-900/50 border border-blue-800 text-blue-300"
                              >
                                <CalendarPlus className="w-3.5 h-3.5" />
                              </button>
                              {['active', 'grace'].includes(sub.status) && (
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
                                  className="p-1.5 rounded bg-red-900/30 hover:bg-red-900/50 border border-red-800 text-red-300"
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
          </div>

          {subscribersData?.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>
                Page {subscribersData.page} of {subscribersData.totalPages} ({subscribersData.total} records)
              </span>
              <div className="flex gap-2">
                <button
                  disabled={subPage <= 1}
                  onClick={() => setSubPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded bg-gray-800 disabled:opacity-40 text-white"
                >
                  Previous
                </button>
                <button
                  disabled={subPage >= subscribersData.totalPages}
                  onClick={() => setSubPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded bg-gray-800 disabled:opacity-40 text-white"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: BILLING TRANSACTIONS */}
      {activeTab === 'transactions' && (
        <div className="space-y-5">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-gray-500 absolute left-3 top-2.5" />
              <input
                type="text"
                value={txSearch}
                onChange={(e) => {
                  setTxSearch(e.target.value);
                  setTxPage(1);
                }}
                placeholder="Search by user email, plan, or transaction reference..."
                className="w-full bg-gray-800 border border-gray-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
              />
            </div>

            <div className="flex flex-wrap gap-2 items-center">
              <select
                value={txEventFilter}
                onChange={(e) => {
                  setTxEventFilter(e.target.value);
                  setTxPage(1);
                }}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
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

              <select
                value={txProviderFilter}
                onChange={(e) => {
                  setTxProviderFilter(e.target.value);
                  setTxPage(1);
                }}
                className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-xs text-white"
              >
                <option value="all">All Providers</option>
                <option value="apple">Apple</option>
                <option value="google">Google</option>
                <option value="admin">Admin Grant</option>
              </select>

              <button
                type="button"
                onClick={() => refetchTx()}
                className="p-2 rounded-lg bg-gray-800 hover:bg-gray-700 border border-gray-700 text-gray-300"
                title="Refresh"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
            {isTxLoading ? (
              <div className="p-10 text-center"><Loader /></div>
            ) : transactions.length === 0 ? (
              <div className="p-10 text-center text-gray-400 text-sm">
                No subscription transactions recorded yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[880px]">
                  <thead className="bg-gray-800 border-b border-gray-700 text-gray-300">
                    <tr>
                      <th className="px-4 py-3 font-medium">Date</th>
                      <th className="px-4 py-3 font-medium">Subscriber</th>
                      <th className="px-4 py-3 font-medium">Plan &amp; Cycle</th>
                      <th className="px-4 py-3 font-medium">Event</th>
                      <th className="px-4 py-3 font-medium">Provider</th>
                      <th className="px-4 py-3 font-medium">Amount</th>
                      <th className="px-4 py-3 font-medium">Reference / Note</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800">
                    {transactions.map((tx) => (
                      <tr key={tx._id} className="hover:bg-gray-800/40">
                        <td className="px-4 py-3 text-gray-300 whitespace-nowrap">
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : '-'}
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-white font-medium">
                            {tx.userId?.username || tx.userId?.firstName || 'User'}
                          </p>
                          <p className="text-[11px] text-gray-400">{tx.userId?.email || '-'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-white font-semibold">{tx.planName}</p>
                          <p className="text-[11px] text-gray-400 capitalize">{tx.billingCycle}</p>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2 py-0.5 rounded-full border text-[11px] capitalize ${getEventBadge(tx.eventType)}`}>
                            {String(tx.eventType || '').replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3 uppercase text-[11px] text-gray-300">
                          {tx.provider}
                        </td>
                        <td className="px-4 py-3 font-bold text-white">
                          ${Number(tx.amount || 0).toFixed(2)} {tx.currency || 'USD'}
                        </td>
                        <td className="px-4 py-3 max-w-xs">
                          {tx.providerTransactionId && (
                            <p className="text-[10px] font-mono text-gray-400 truncate">{tx.providerTransactionId}</p>
                          )}
                          {tx.note && <p className="text-[11px] text-gray-300 truncate">{tx.note}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {txData?.totalPages > 1 && (
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>
                Page {txData.page} of {txData.totalPages} ({txData.total} events · Total Completed: ${Number(txData.totalAmount || 0).toFixed(2)})
              </span>
              <div className="flex gap-2">
                <button
                  disabled={txPage <= 1}
                  onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded bg-gray-800 disabled:opacity-40 text-white"
                >
                  Previous
                </button>
                <button
                  disabled={txPage >= txData.totalPages}
                  onClick={() => setTxPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded bg-gray-800 disabled:opacity-40 text-white"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Plan Create/Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold font-lexend text-white mb-4">
              {modalMode === 'create' ? 'Create Membership Tier' : `Edit ${formData.name} Membership`}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Plan Tier *</label>
                  <select
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  >
                    {PLAN_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Monthly Price (USD) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Annual Price (USD)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.annualPrice}
                    onChange={(e) => setFormData({ ...formData, annualPrice: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  placeholder="e.g. Take your listening experience to the next level!"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">Summary Description *</label>
                <textarea
                  rows={2}
                  required
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1 font-medium">Membership Benefits (one per line)</label>
                <textarea
                  rows={4}
                  value={formData.featuresText}
                  onChange={(e) => setFormData({ ...formData, featuresText: e.target.value })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white text-xs focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 border-t border-gray-800 pt-4">
                <div>
                  <label className="block text-gray-400 text-[11px] mb-1">Google Monthly SKU</label>
                  <input
                    type="text"
                    value={formData.googleProductId}
                    onChange={(e) => setFormData({ ...formData, googleProductId: e.target.value })}
                    placeholder="e.g. mcr_gold_monthly"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-[11px] mb-1">Google Annual SKU</label>
                  <input
                    type="text"
                    value={formData.googleAnnualProductId}
                    onChange={(e) => setFormData({ ...formData, googleAnnualProductId: e.target.value })}
                    placeholder="e.g. mcr_gold_annual"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-[11px] mb-1">Apple Monthly SKU</label>
                  <input
                    type="text"
                    value={formData.appleProductId}
                    onChange={(e) => setFormData({ ...formData, appleProductId: e.target.value })}
                    placeholder="e.g. com.pe.mcr.gold.monthly"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-400 text-[11px] mb-1">Apple Annual SKU</label>
                  <input
                    type="text"
                    value={formData.appleAnnualProductId}
                    onChange={(e) => setFormData({ ...formData, appleAnnualProductId: e.target.value })}
                    placeholder="e.g. com.pe.mcr.gold.annual"
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 text-xs text-white"
                  />
                </div>
              </div>

              <div className="border-t border-gray-800 pt-4">
                <p className="text-gray-300 text-xs font-semibold mb-3 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-[#FF725E]" />
                  <span>Capabilities &amp; Entitlements</span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {CAPABILITY_TOGGLES.map((cap) => (
                    <label key={cap.key} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formData.capabilities?.[cap.key])}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            capabilities: { ...formData.capabilities, [cap.key]: e.target.checked },
                          })
                        }
                        className="w-4 h-4 accent-[#FF725E]"
                      />
                      <span className="text-gray-300 text-xs">{cap.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Max Video Resolution</label>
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
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  >
                    <option value={480}>480p SD</option>
                    <option value={720}>720p HD</option>
                    <option value={1080}>1080p Full HD</option>
                  </select>
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1 font-medium">Duration (Months)</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={formData.durationMonths}
                    onChange={(e) => setFormData({ ...formData, durationMonths: parseInt(e.target.value, 10) || 1 })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-4 py-2 bg-[#FF725E] hover:bg-[#e05f4c] text-white rounded-lg text-xs font-medium"
                >
                  {isCreating || isUpdating ? 'Saving...' : 'Save Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Grant Complimentary Membership Modal */}
      {showGrantModal && (
        <div className="fixed inset-0 bg-black/75 flex items-center justify-center z-50 p-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold font-lexend text-white">Grant VIP / Complimentary Membership</h2>
              <button onClick={() => setShowGrantModal(false)} className="text-gray-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGrantSubmit} className="space-y-4 text-xs">
              <div>
                <label className="block text-gray-300 mb-1 font-medium">Listener Email *</label>
                <input
                  type="email"
                  required
                  value={grantForm.email}
                  onChange={(e) => setGrantForm({ ...grantForm, email: e.target.value })}
                  placeholder="user@example.com"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 mb-1 font-medium">Membership Tier *</label>
                  <select
                    value={grantForm.subscriptionId}
                    onChange={(e) => setGrantForm({ ...grantForm, subscriptionId: e.target.value })}
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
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
                </div>
                <div>
                  <label className="block text-gray-300 mb-1 font-medium">Billing Cycle</label>
                  <select
                    value={grantForm.billingCycle}
                    onChange={(e) =>
                      setGrantForm({
                        ...grantForm,
                        billingCycle: e.target.value,
                        durationDays: e.target.value === 'annual' ? 365 : 30,
                      })
                    }
                    className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-gray-300 mb-1 font-medium">Duration (Days)</label>
                <input
                  type="number"
                  min="1"
                  max="3650"
                  value={grantForm.durationDays}
                  onChange={(e) => setGrantForm({ ...grantForm, durationDays: parseInt(e.target.value, 10) || 30 })}
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div>
                <label className="block text-gray-300 mb-1 font-medium">Admin Note</label>
                <input
                  type="text"
                  value={grantForm.note}
                  onChange={(e) => setGrantForm({ ...grantForm, note: e.target.value })}
                  placeholder="e.g. Artist promo / customer support comp"
                  className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setShowGrantModal(false)}
                  className="px-4 py-2 rounded-lg bg-gray-800 text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGranting}
                  className="px-4 py-2 rounded-lg bg-[#FF725E] hover:bg-[#e05f4c] text-white font-semibold"
                >
                  {isGranting ? 'Granting...' : 'Grant Membership'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Subscriber Details & Timeline Modal */}
      {selectedUserId && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setSelectedUserId('')}
        >
          <div
            className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-800 bg-gray-950/60">
              <div>
                <h3 className="text-base font-bold font-lexend text-white">
                  {userSubHistory?.user?.email || 'Subscriber Details'}
                </h3>
                <p className="text-xs text-gray-400">
                  {userSubHistory?.user?.username ? `@${userSubHistory.user.username}` : 'Subscription history & actions'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserId('')}
                className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-5 text-xs">
              {isHistoryFetching && !userSubHistory ? (
                <div className="py-10 text-center"><Loader /></div>
              ) : (
                <>
                  <div>
                    <h4 className="font-semibold text-gray-300 uppercase tracking-wider mb-2">
                      Subscription Records ({userSubHistory?.subscriptions?.length || 0})
                    </h4>
                    <div className="space-y-2">
                      {(userSubHistory?.subscriptions || []).map((sub) => {
                        const badge = getSubStatusBadge(sub);
                        return (
                          <div key={sub._id} className="bg-gray-950/70 border border-gray-800 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-bold text-white">{sub.subscriptionId?.name || 'Membership'}</span>
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] ${badge.cls}`}>{badge.label}</span>
                                <span className="uppercase text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-300">{sub.provider}</span>
                              </div>
                              <p className="text-gray-400 mt-1">
                                Cycle: {sub.billingCycle} · Start: {sub.startDate ? new Date(sub.startDate).toLocaleDateString() : '-'} · End: {sub.endDate ? new Date(sub.endDate).toLocaleDateString() : '-'}
                              </p>
                              {sub.note && <p className="text-gray-500 mt-0.5 italic">{sub.note}</p>}
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              <button
                                type="button"
                                disabled={isUpdatingSubStatus}
                                onClick={() => handleSubStatusAction(sub._id, 'extend', { extendDays: 30 })}
                                className="px-2.5 py-1.5 rounded bg-blue-900/40 hover:bg-blue-900/60 text-blue-300 border border-blue-800"
                              >
                                +30d
                              </button>
                              {['active', 'grace'].includes(sub.status) && (
                                <button
                                  type="button"
                                  disabled={isUpdatingSubStatus}
                                  onClick={() => handleSubStatusAction(sub._id, 'revoke')}
                                  className="px-2.5 py-1.5 rounded bg-red-900/40 hover:bg-red-900/60 text-red-300 border border-red-800"
                                >
                                  Revoke
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h4 className="font-semibold text-gray-300 uppercase tracking-wider mb-2">
                      Transaction Timeline ({userSubHistory?.transactions?.length || 0})
                    </h4>
                    {!userSubHistory?.transactions?.length ? (
                      <p className="text-gray-500">No transaction events recorded for this user yet.</p>
                    ) : (
                      <div className="divide-y divide-gray-800 border border-gray-800 rounded-xl overflow-hidden">
                        {userSubHistory.transactions.map((tx) => (
                          <div key={tx._id} className="p-3 bg-gray-950/50 flex items-center justify-between gap-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className={`px-2 py-0.5 rounded-full border text-[10px] capitalize ${getEventBadge(tx.eventType)}`}>
                                  {String(tx.eventType || '').replace(/_/g, ' ')}
                                </span>
                                <span className="text-white font-semibold">{tx.planName} ({tx.billingCycle})</span>
                              </div>
                              <p className="text-gray-400 text-[11px] mt-1">
                                {tx.provider?.toUpperCase()} · {new Date(tx.createdAt).toLocaleString()}
                                {tx.note ? ` · ${tx.note}` : ''}
                              </p>
                            </div>
                            <span className="font-bold text-white">${Number(tx.amount || 0).toFixed(2)}</span>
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
