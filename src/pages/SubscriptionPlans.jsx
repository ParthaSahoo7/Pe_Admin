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
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import {
  useGetPlansQuery,
  useCreatePlanMutation,
  useUpdatePlanMutation,
  useSeedDefaultPlansMutation,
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

const SubscriptionPlans = () => {
  const navigate = useNavigate();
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

  const planList = Array.isArray(plans) ? plans : [];

  return (
    <div className="bg-black text-white min-h-screen w-full min-w-0 overflow-x-hidden p-4 sm:p-6 font-inter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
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
              Music Collision Radio — Membership Plans
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm mt-0.5">
              Manage Free, Gold, Platinum, and Diamond tiers, monthly &amp; annual pricing, store SKUs, and entitlements
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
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
        </div>
      </div>

      {/* Pricing at a Glance Bar */}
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

      {/* Plans Grid */}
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
          {planList.map((plan) => (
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
                  <p className="text-gray-300 text-xs mt-2.5 leading-relaxed">
                    {plan.description}
                  </p>
                </div>

                {/* Benefits Preview */}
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

                {/* Capabilities summary */}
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
          ))}
        </div>
      )}

      {/* Plan Modal */}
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
    </div>
  );
};

export default SubscriptionPlans;
