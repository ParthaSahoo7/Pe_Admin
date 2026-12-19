import React, { useEffect, useMemo, useState } from 'react';
import {
  Smartphone,
  ShoppingBag,
  LayoutGrid,
  Radio,
  FileText,
  Activity,
  Lock,
  ShieldAlert,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
  Bell,
  Mail,
  DollarSign,
} from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { disconnectAdminSocket } from '../realtime/socketClient';
import { logout } from '../store/features/authSlice';
import { useGetUserQuery, useLogoutMutation } from '../store/features/authApi';
import {
  useGetPlatformSettingsQuery,
  useUpdatePlatformSettingsMutation,
  useGetStoreSettingsQuery,
  useUpdateStoreSettingsMutation,
} from '../store/features/adminApi';
import Loader from '../components/Loader';
import SystemDiagnosticsPanel from '../components/settings/SystemDiagnosticsPanel';
import OpsAlertsSettingsCard from '../components/settings/OpsAlertsSettingsCard';
import SecurityAccessPanel from '../components/settings/SecurityAccessPanel';
import EmailRegistryPanel from '../components/settings/EmailRegistryPanel';
import {
  FieldGroup,
  SaveStickyBar,
  SectionCard,
  ToggleSwitch,
} from '../components/settings/SettingsUI';

const HOME_SECTION_META = {
  continueWatching: {
    label: 'Continue Watching',
    desc: 'Recently paused songs and videos for the signed-in user',
  },
  radio: {
    label: 'Live Radio Stations',
    desc: '24/7 radio carousel with live listener counts',
  },
  trending: {
    label: 'Trending Now',
    desc: 'Most played tracks and videos across the platform',
  },
  newlyAdded: {
    label: 'Newly Added Releases',
    desc: 'Latest approved music, videos, and podcasts',
  },
  music: {
    label: 'Music Singles & Tracks',
    desc: 'Browse row for published audio releases',
  },
  movies: {
    label: 'Videos & Films',
    desc: 'Browse row for published music videos and films',
  },
  podcasts: {
    label: 'Podcasts & Talk Shows',
    desc: 'Browse row for podcast episodes',
  },
  albums: {
    label: 'Albums, EPs & Singles',
    desc: 'Featured multi-track albums, EPs, singles & compilations',
  },
  playlists: {
    label: 'Curated Playlists',
    desc: 'Featured playlists created on the platform',
  },
  artists: {
    label: 'Featured Artists',
    desc: 'Artist profile circles linking to their full catalog',
  },
};

const HOUR_OPTIONS = Array.from({ length: 24 }, (_, h) => {
  const period = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return { value: h, label: `${hour12}:00 ${period} (UTC)` };
});

const CATEGORIES = [
  {
    id: 'app',
    label: 'App Status & Updates',
    desc: 'Maintenance mode, version updates & app sections',
    icon: Smartphone,
  },
  {
    id: 'store',
    label: 'Store & Order Rules',
    desc: 'Pause checkout, stock warnings & cancellation rules',
    icon: ShoppingBag,
  },
  {
    id: 'home',
    label: 'Home Screen Layout',
    desc: 'Reorder or hide sections in the mobile Home tab',
    icon: LayoutGrid,
  },
  {
    id: 'content',
    label: 'Media, Radio & Payouts',
    desc: 'Upload approval, genres, quiet hours & revenue split',
    icon: Radio,
  },
  {
    id: 'legal',
    label: 'Business & Legal Info',
    desc: 'Support emails, company address & store policies',
    icon: FileText,
  },
  {
    id: 'diagnostics',
    label: 'System Health & Tests',
    desc: 'Check server status and send test emails or pushes',
    icon: Activity,
  },
  {
    id: 'emails',
    label: 'Emails & Coverage',
    desc: 'See all configured emails, live previews & missing gaps',
    icon: Mail,
  },
  {
    id: 'security',
    label: 'Account & Team Access',
    desc: 'Password, active devices & staff permissions',
    icon: Lock,
  },
];

const Settings = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authState = useSelector((state) => state.auth);
  const { data: userData } = useGetUserQuery();
  const [logoutApi] = useLogoutMutation();

  const { data: platformSettings, isLoading: loadingPlatform } = useGetPlatformSettingsQuery();
  const { data: storeSettings, isLoading: loadingStore } = useGetStoreSettingsQuery();
  const [updatePlatform, { isLoading: savingPlatform }] = useUpdatePlatformSettingsMutation();
  const [updateStore, { isLoading: savingStore }] = useUpdateStoreSettingsMutation();

  const [activeCategory, setActiveCategory] = useState('app');
  const [platformForm, setPlatformForm] = useState(null);
  const [storeForm, setStoreForm] = useState(null);
  const [genreInput, setGenreInput] = useState('');

  useEffect(() => {
    if (platformSettings) setPlatformForm(platformSettings);
  }, [platformSettings]);

  useEffect(() => {
    if (storeSettings) setStoreForm(storeSettings);
  }, [storeSettings]);

  const isPlatformDirty = useMemo(() => {
    if (!platformSettings || !platformForm) return false;
    return JSON.stringify(platformSettings) !== JSON.stringify(platformForm);
  }, [platformSettings, platformForm]);

  const isStoreDirty = useMemo(() => {
    if (!storeSettings || !storeForm) return false;
    return (
      Boolean(storeSettings.storePaused) !== Boolean(storeForm.storePaused) ||
      (storeSettings.storePauseMessage || '') !== (storeForm.storePauseMessage || '') ||
      Number(storeSettings.orderReservationMinutes ?? 30) !==
        Number(storeForm.orderReservationMinutes ?? 30) ||
      Number(storeSettings.lowStockThreshold ?? 5) !== Number(storeForm.lowStockThreshold ?? 5) ||
      (storeSettings.customerSelfCancelEnabled !== false) !==
        (storeForm.customerSelfCancelEnabled !== false) ||
      Number(storeSettings.selfCancelWindowMinutes ?? 60) !==
        Number(storeForm.selfCancelWindowMinutes ?? 60)
    );
  }, [storeSettings, storeForm]);

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch {
      // clear local auth regardless
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    disconnectAdminSocket();
    dispatch(logout());
    toast.info('Signed out successfully.');
    navigate('/', { replace: true });
  };

  const handleSavePlatform = async () => {
    if (!platformForm) return;
    try {
      await updatePlatform(platformForm).unwrap();
      toast.success('Settings saved and synced to the mobile app.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save settings');
    }
  };

  const handleSaveStore = async () => {
    if (!storeForm) return;
    try {
      await updateStore({
        storePaused: Boolean(storeForm.storePaused),
        storePauseMessage: storeForm.storePauseMessage || '',
        orderReservationMinutes: Number(storeForm.orderReservationMinutes || 30),
        lowStockThreshold: Number(storeForm.lowStockThreshold ?? 5),
        customerSelfCancelEnabled: Boolean(storeForm.customerSelfCancelEnabled),
        selfCancelWindowMinutes: Number(storeForm.selfCancelWindowMinutes ?? 60),
      }).unwrap();
      toast.success('Store & order rules saved.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save store settings');
    }
  };

  const handleDiscardChanges = () => {
    if (platformSettings) setPlatformForm(platformSettings);
    if (storeSettings) setStoreForm(storeSettings);
    toast.info('Unsaved edits discarded.');
  };

  const moveHomeSection = (index, delta) => {
    setPlatformForm((prev) => {
      const order = [...(prev?.homeSectionOrder || [])];
      const nextIndex = index + delta;
      if (nextIndex < 0 || nextIndex >= order.length) return prev;
      const [item] = order.splice(index, 1);
      order.splice(nextIndex, 0, item);
      return { ...prev, homeSectionOrder: order };
    });
  };

  const toggleHomeSectionHidden = (key) => {
    setPlatformForm((prev) => {
      const hidden = prev?.hiddenHomeSections || [];
      const exists = hidden.includes(key);
      return {
        ...prev,
        hiddenHomeSections: exists ? hidden.filter((k) => k !== key) : [...hidden, key],
      };
    });
  };

  const addGenre = () => {
    const clean = genreInput.trim();
    if (!clean) return;
    setPlatformForm((prev) => {
      const list = prev?.allowedGenres || [];
      if (list.some((g) => g.toLowerCase() === clean.toLowerCase())) return prev;
      return { ...prev, allowedGenres: [...list, clean] };
    });
    setGenreInput('');
  };

  const removeGenre = (genre) => {
    setPlatformForm((prev) => ({
      ...prev,
      allowedGenres: (prev?.allowedGenres || []).filter((g) => g !== genre),
    }));
  };

  const user = userData?.data || authState.user;

  if (loadingPlatform || loadingStore || !platformForm || !storeForm) {
    return (
      <div className="bg-black text-white min-h-screen flex items-center justify-center p-8">
        <Loader />
      </div>
    );
  }

  return (
    <div className="bg-black text-white min-h-screen w-full max-w-full overflow-x-hidden p-4 sm:p-6 lg:p-8 font-inter">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Page Header + At-a-Glance Live Status Pills */}
        <div className="bg-[#0E1219] border border-gray-800/90 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white tracking-tight">
              Platform Settings
            </h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-1 max-w-2xl">
              Choose a category on the left to adjust app behavior, store rules, Home screen order, business info, or security. Changes sync live to users without needing a new app release.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveCategory('app')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                platformForm.maintenanceMode
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/35'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              }`}
            >
              {platformForm.maintenanceMode ? (
                <AlertCircle className="w-3.5 h-3.5" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{platformForm.maintenanceMode ? 'Maintenance ON' : 'App Live'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveCategory('store')}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border flex items-center gap-1.5 transition-colors ${
                storeForm.storePaused
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                  : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              }`}
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>{storeForm.storePaused ? 'Checkout Paused' : 'Store Open'}</span>
            </button>
          </div>
        </div>

        {/* Left Navigation + Right Content Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Guided Category List */}
          <nav className="lg:col-span-4 xl:col-span-3 space-y-2 bg-[#0E1219] border border-gray-800/90 rounded-2xl p-3">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              const selected = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`w-full text-left p-3 rounded-xl flex items-start gap-3 transition-all ${
                    selected
                      ? 'bg-[#FF725E]/15 border border-[#FF725E]/40 text-white shadow-sm'
                      : 'border border-transparent text-gray-300 hover:bg-gray-900/70'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                      selected ? 'bg-[#FF725E] text-white' : 'bg-gray-900 text-gray-400'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className={`text-xs font-bold ${selected ? 'text-white' : 'text-gray-200'}`}>
                      {cat.label}
                    </div>
                    <p className="text-[11px] text-gray-400 leading-snug mt-0.5">{cat.desc}</p>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* Active Category Workspace */}
          <div className="lg:col-span-8 xl:col-span-9 min-w-0 space-y-6">
            {/* 1. APP STATUS & UPDATES */}
            {activeCategory === 'app' && (
              <>
                <SectionCard
                  icon={ShieldAlert}
                  iconTone="rose"
                  title="Maintenance Mode"
                  subtitle="Temporarily lock the mobile app with a friendly notice while you perform updates. Admin accounts can still browse inside the app."
                >
                  <ToggleSwitch
                    checked={Boolean(platformForm.maintenanceMode)}
                    onChange={(val) =>
                      setPlatformForm((p) => ({ ...p, maintenanceMode: val }))
                    }
                    label="Enable Maintenance Screen"
                    description="When turned ON, regular listeners and shoppers immediately see the notice below instead of the app."
                    activeLabel="Maintenance Active"
                    inactiveLabel="App Normal"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FieldGroup label="Screen Heading">
                      <input
                        type="text"
                        value={platformForm.maintenanceTitle || ''}
                        onChange={(e) =>
                          setPlatformForm((p) => ({ ...p, maintenanceTitle: e.target.value }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E]"
                      />
                    </FieldGroup>
                    <FieldGroup label="Expected Return Time (Optional)" hint="Example: Back online at 11:00 PM EST">
                      <input
                        type="text"
                        placeholder="Optional return time"
                        value={platformForm.maintenanceEta || ''}
                        onChange={(e) =>
                          setPlatformForm((p) => ({ ...p, maintenanceEta: e.target.value }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E]"
                      />
                    </FieldGroup>
                  </div>

                  <FieldGroup label="Message Shown to Listeners">
                    <textarea
                      rows={2}
                      value={platformForm.maintenanceMessage || ''}
                      onChange={(e) =>
                        setPlatformForm((p) => ({ ...p, maintenanceMessage: e.target.value }))
                      }
                      className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E]"
                    />
                  </FieldGroup>
                </SectionCard>

                <SectionCard
                  icon={Smartphone}
                  iconTone="blue"
                  title="App Sections & Version Updates"
                  subtitle="Turn major sections of the mobile app on/off anytime, or prompt older app versions to update."
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {[
                      {
                        key: 'merchStore',
                        label: 'Merchandise Store',
                        desc: 'Allow users to browse products and buy merchandise',
                      },
                      {
                        key: 'liveRadio',
                        label: 'Live Radio Tab',
                        desc: 'Show live radio stations on Home & Radio tabs',
                      },
                      {
                        key: 'creatorStudio',
                        label: 'Creator Studio Uploads',
                        desc: 'Allow approved artists to submit new audio/video releases',
                      },
                      {
                        key: 'subscriptions',
                        label: 'Paid Memberships',
                        desc: 'Enable Gold, Platinum, and Diamond upgrade plans',
                      },
                      {
                        key: 'shareLinks',
                        label: 'Share Previews & Deep Links',
                        desc: 'Allow sharing music/video/radio links to social apps',
                      },
                    ].map((feat) => (
                      <ToggleSwitch
                        key={feat.key}
                        checked={platformForm.features?.[feat.key] !== false}
                        onChange={(val) =>
                          setPlatformForm((p) => ({
                            ...p,
                            features: { ...(p.features || {}), [feat.key]: val },
                          }))
                        }
                        label={feat.label}
                        description={feat.desc}
                      />
                    ))}
                  </div>

                  <div className="pt-4 border-t border-gray-800/80 space-y-4">
                    <ToggleSwitch
                      checked={Boolean(platformForm.forceUpdate)}
                      onChange={(val) => setPlatformForm((p) => ({ ...p, forceUpdate: val }))}
                      label="Require Update for Outdated Versions"
                      description="If OFF, users below the minimum version can tap 'Later'. If ON, they must update before using the app."
                      activeLabel="Required"
                      inactiveLabel="Optional Prompt"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                      <FieldGroup label="Minimum Android Version" hint="Format: 1.0.0">
                        <input
                          type="text"
                          value={platformForm.minAndroidVersion || '1.0.0'}
                          onChange={(e) =>
                            setPlatformForm((p) => ({ ...p, minAndroidVersion: e.target.value }))
                          }
                          className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono"
                        />
                      </FieldGroup>
                      <FieldGroup label="Minimum iOS Version" hint="Format: 1.0.0">
                        <input
                          type="text"
                          value={platformForm.minIosVersion || '1.0.0'}
                          onChange={(e) =>
                            setPlatformForm((p) => ({ ...p, minIosVersion: e.target.value }))
                          }
                          className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono"
                        />
                      </FieldGroup>
                      <FieldGroup label="Google Play Store Link">
                        <input
                          type="url"
                          placeholder="https://play.google.com/store/apps/..."
                          value={platformForm.androidStoreUrl || ''}
                          onChange={(e) =>
                            setPlatformForm((p) => ({ ...p, androidStoreUrl: e.target.value }))
                          }
                          className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white"
                        />
                      </FieldGroup>
                      <FieldGroup label="Apple App Store Link">
                        <input
                          type="url"
                          placeholder="https://apps.apple.com/app/..."
                          value={platformForm.iosStoreUrl || ''}
                          onChange={(e) =>
                            setPlatformForm((p) => ({ ...p, iosStoreUrl: e.target.value }))
                          }
                          className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white"
                        />
                      </FieldGroup>
                    </div>
                  </div>
                </SectionCard>

                <SaveStickyBar
                  dirty={isPlatformDirty}
                  saving={savingPlatform}
                  onSave={handleSavePlatform}
                  onReset={handleDiscardChanges}
                  label="Save App Settings"
                />
              </>
            )}

            {/* 2. STORE & ORDER RULES */}
            {activeCategory === 'store' && (
              <>
                <SectionCard
                  icon={ShoppingBag}
                  iconTone="amber"
                  title="Store Checkout Availability"
                  subtitle="Pause checkout temporarily if you are restocking inventory or updating store pricing."
                >
                  <ToggleSwitch
                    checked={Boolean(storeForm.storePaused)}
                    onChange={(val) => setStoreForm((s) => ({ ...s, storePaused: val }))}
                    label="Pause Store Checkout"
                    description="Fans can still view products in the Store, but the Place Order button is temporarily disabled."
                    activeLabel="Paused"
                    inactiveLabel="Accepting Orders"
                  />

                  <FieldGroup
                    label="Pause Message Shown in Cart"
                    hint="Displayed above the Place Order button while checkout is paused."
                  >
                    <input
                      type="text"
                      value={storeForm.storePauseMessage || ''}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, storePauseMessage: e.target.value }))
                      }
                      className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white"
                    />
                  </FieldGroup>
                </SectionCard>

                <SectionCard
                  icon={ShoppingBag}
                  iconTone="emerald"
                  title="Inventory Alerts & Order Rules"
                  subtitle="Control low-stock warnings, cart reservation holds, and customer order cancellations."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <FieldGroup
                      label="Low-Stock Warning Threshold"
                      hint="Products with stock at or below this number show an amber Low Stock badge in Store Management."
                    >
                      <input
                        type="number"
                        min={0}
                        max={500}
                        value={storeForm.lowStockThreshold ?? 5}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, lowStockThreshold: e.target.value }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm"
                      />
                    </FieldGroup>

                    <FieldGroup
                      label="Unpaid Order Stock Hold (Minutes)"
                      hint="How many minutes inventory stays reserved if a customer opens Stripe Checkout without finishing payment (default: 30)."
                    >
                      <input
                        type="number"
                        min={5}
                        max={180}
                        value={storeForm.orderReservationMinutes ?? 30}
                        onChange={(e) =>
                          setStoreForm((s) => ({ ...s, orderReservationMinutes: e.target.value }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm"
                      />
                    </FieldGroup>
                  </div>

                  <ToggleSwitch
                    checked={storeForm.customerSelfCancelEnabled !== false}
                    onChange={(val) =>
                      setStoreForm((s) => ({ ...s, customerSelfCancelEnabled: val }))
                    }
                    label="Allow Customers to Cancel Unshipped Orders"
                    description="Lets buyers cancel and auto-refund paid orders from Order History before shipping starts."
                    activeLabel="Allowed"
                    inactiveLabel="Admin Only"
                  />

                  <FieldGroup
                    label="Self-Cancel Window After Payment (Minutes)"
                    hint="Set to 0 for no time limit before packing/shipping, or enter minutes (e.g. 60 = 1 hour after purchase)."
                  >
                    <input
                      type="number"
                      min={0}
                      max={10080}
                      disabled={storeForm.customerSelfCancelEnabled === false}
                      value={storeForm.selfCancelWindowMinutes ?? 60}
                      onChange={(e) =>
                        setStoreForm((s) => ({ ...s, selfCancelWindowMinutes: e.target.value }))
                      }
                      className="w-full sm:w-64 bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
                    />
                  </FieldGroup>
                </SectionCard>

                <SaveStickyBar
                  dirty={isStoreDirty}
                  saving={savingStore}
                  onSave={handleSaveStore}
                  onReset={handleDiscardChanges}
                  label="Save Store Rules"
                />
              </>
            )}

            {/* 3. HOME SCREEN LAYOUT */}
            {activeCategory === 'home' && (
              <>
                <SectionCard
                  icon={LayoutGrid}
                  iconTone="coral"
                  title="Mobile Home Screen Section Order"
                  subtitle="Use the arrows to move rows up or down, or click the eye icon to hide a row from listeners' Home tab."
                >
                  {(() => {
                    const currentOrder = platformForm.homeSectionOrder || [];
                    const missingKeys = Object.keys(HOME_SECTION_META).filter(
                      (k) => !currentOrder.includes(k)
                    );
                    if (missingKeys.length === 0) return null;
                    return (
                      <div className="mb-3 p-3 rounded-xl bg-[#FF725E]/10 border border-[#FF725E]/30 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs text-gray-200">
                          New home sections available:{' '}
                          <span className="font-semibold text-white">
                            {missingKeys.map((k) => HOME_SECTION_META[k]?.label || k).join(', ')}
                          </span>
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            setPlatformForm((prev) => ({
                              ...prev,
                              homeSectionOrder: [...(prev?.homeSectionOrder || []), ...missingKeys],
                            }))
                          }
                          className="px-3 py-1.5 rounded-lg bg-[#FF725E] hover:bg-[#e85d49] text-xs font-semibold text-white inline-flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add to Home Order</span>
                        </button>
                      </div>
                    );
                  })()}
                  <div className="space-y-2.5">
                    {(platformForm.homeSectionOrder || []).map((sectionKey, idx) => {
                      const meta = HOME_SECTION_META[sectionKey] || { label: sectionKey, desc: '' };
                      const isHidden = (platformForm.hiddenHomeSections || []).includes(sectionKey);
                      return (
                        <div
                          key={sectionKey}
                          className={`flex items-center justify-between gap-4 p-3.5 rounded-xl border transition-colors ${
                            isHidden
                              ? 'bg-[#0B0E14]/50 border-gray-800/50 opacity-60'
                              : 'bg-[#0B0E14] border-gray-800'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-6 h-6 rounded-lg bg-gray-900 border border-gray-800 text-[11px] font-bold text-[#FF725E] flex items-center justify-center shrink-0">
                              {idx + 1}
                            </span>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white">{meta.label}</p>
                              {meta.desc && <p className="text-xs text-gray-400 truncate">{meta.desc}</p>}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => moveHomeSection(idx, -1)}
                              disabled={idx === 0}
                              className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 disabled:opacity-35"
                              title="Move up"
                            >
                              <ArrowUp className="w-3.5 h-3.5 text-gray-200" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveHomeSection(idx, 1)}
                              disabled={idx === (platformForm.homeSectionOrder?.length || 1) - 1}
                              className="p-2 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 disabled:opacity-35"
                              title="Move down"
                            >
                              <ArrowDown className="w-3.5 h-3.5 text-gray-200" />
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleHomeSectionHidden(sectionKey)}
                              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold flex items-center gap-1.5 ${
                                isHidden
                                  ? 'bg-gray-900 border-gray-800 text-gray-400'
                                  : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                              }`}
                            >
                              {isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                              <span className="hidden sm:inline">{isHidden ? 'Hidden' : 'Visible'}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </SectionCard>

                <SaveStickyBar
                  dirty={isPlatformDirty}
                  saving={savingPlatform}
                  onSave={handleSavePlatform}
                  onReset={handleDiscardChanges}
                  label="Save Home Layout"
                />
              </>
            )}

            {/* 4. MEDIA, RADIO & PAYOUTS */}
            {activeCategory === 'content' && (
              <>
                <SectionCard
                  icon={Radio}
                  iconTone="blue"
                  title="Creator Uploads & Radio"
                  subtitle="Control how creator uploads are reviewed, maximum file sizes, genres, and backup radio audio."
                >
                  <ToggleSwitch
                    checked={Boolean(platformForm.mediaAutoApprove)}
                    onChange={(val) =>
                      setPlatformForm((p) => ({ ...p, mediaAutoApprove: val }))
                    }
                    label="Auto-Publish Approved Artist Uploads"
                    description="If OFF, new creator uploads wait in the Admin Review queue before listeners can see them."
                    activeLabel="Auto-Publish"
                    inactiveLabel="Manual Review"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <FieldGroup
                      label="Maximum Upload File Size (MB)"
                      hint="Allowed range: 10 MB to 5,120 MB (5 GB)."
                    >
                      <input
                        type="number"
                        min={10}
                        max={5120}
                        value={platformForm.maxUploadSizeMb ?? 500}
                        onChange={(e) =>
                          setPlatformForm((p) => ({ ...p, maxUploadSizeMb: Number(e.target.value) }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm"
                      />
                    </FieldGroup>

                    <FieldGroup
                      label="Radio Fallback Stream URL (Optional)"
                      hint="Backup audio stream played if a radio station temporarily has zero catalog tracks."
                    >
                      <input
                        type="url"
                        placeholder="https://stream.example.com/fallback.mp3"
                        value={platformForm.radioFallbackStreamUrl || ''}
                        onChange={(e) =>
                          setPlatformForm((p) => ({ ...p, radioFallbackStreamUrl: e.target.value }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm"
                      />
                    </FieldGroup>
                  </div>

                  <div className="pt-2 space-y-2.5">
                    <label className="block text-xs font-semibold text-gray-200">
                      Available Genres for Music &amp; Podcasts
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Type a genre name (e.g. Neo-Soul) and click Add"
                        value={genreInput}
                        onChange={(e) => setGenreInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addGenre();
                          }
                        }}
                        className="flex-1 bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                      />
                      <button
                        type="button"
                        onClick={addGenre}
                        className="px-4 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white flex items-center gap-1.5"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Genre</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 pt-1">
                      {(platformForm.allowedGenres || []).map((g) => (
                        <span
                          key={g}
                          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B0E14] border border-gray-800 text-xs text-gray-200"
                        >
                          <span>{g}</span>
                          <button
                            type="button"
                            onClick={() => removeGenre(g)}
                            className="text-gray-500 hover:text-rose-400"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  </div>
                </SectionCard>

                <SectionCard
                  icon={Bell}
                  iconTone="amber"
                  title="Notification Quiet Hours & Frequency"
                  subtitle="Protect fans from late-night promotional alerts and cap daily broadcast frequency."
                >
                  <ToggleSwitch
                    checked={Boolean(platformForm.broadcastQuietHours?.enabled)}
                    onChange={(val) =>
                      setPlatformForm((p) => ({
                        ...p,
                        broadcastQuietHours: { ...(p.broadcastQuietHours || {}), enabled: val },
                      }))
                    }
                    label="Pause Promotional Notifications During Quiet Hours"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <FieldGroup label="Quiet Hours Start">
                      <select
                        value={platformForm.broadcastQuietHours?.startHourUtc ?? 23}
                        onChange={(e) =>
                          setPlatformForm((p) => ({
                            ...p,
                            broadcastQuietHours: {
                              ...(p.broadcastQuietHours || {}),
                              startHourUtc: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3 py-2.5 text-white"
                      >
                        {HOUR_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </FieldGroup>

                    <FieldGroup label="Quiet Hours End">
                      <select
                        value={platformForm.broadcastQuietHours?.endHourUtc ?? 7}
                        onChange={(e) =>
                          setPlatformForm((p) => ({
                            ...p,
                            broadcastQuietHours: {
                              ...(p.broadcastQuietHours || {}),
                              endHourUtc: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3 py-2.5 text-white"
                      >
                        {HOUR_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </FieldGroup>

                    <FieldGroup label="Max Promo Alerts / Day">
                      <input
                        type="number"
                        min={1}
                        max={25}
                        value={platformForm.broadcastQuietHours?.maxDailyPromos ?? 3}
                        onChange={(e) =>
                          setPlatformForm((p) => ({
                            ...p,
                            broadcastQuietHours: {
                              ...(p.broadcastQuietHours || {}),
                              maxDailyPromos: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3 py-2.5 text-white"
                      />
                    </FieldGroup>
                  </div>
                </SectionCard>

                <SectionCard
                  icon={DollarSign}
                  iconTone="emerald"
                  title="Creator Revenue Split"
                  subtitle="Configure the revenue share percentages used for artist streaming and merchandise payouts."
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <FieldGroup label="Artist Stream Share (%)">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={platformForm.creatorRevenueSplit?.streamArtistSharePercent ?? 70}
                        onChange={(e) =>
                          setPlatformForm((p) => ({
                            ...p,
                            creatorRevenueSplit: {
                              ...(p.creatorRevenueSplit || {}),
                              streamArtistSharePercent: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3 py-2.5 text-white"
                      />
                    </FieldGroup>
                    <FieldGroup label="Artist Merch Share (%)">
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={platformForm.creatorRevenueSplit?.merchArtistSharePercent ?? 80}
                        onChange={(e) =>
                          setPlatformForm((p) => ({
                            ...p,
                            creatorRevenueSplit: {
                              ...(p.creatorRevenueSplit || {}),
                              merchArtistSharePercent: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3 py-2.5 text-white"
                      />
                    </FieldGroup>
                    <FieldGroup label="Minimum Payout Threshold ($ USD)">
                      <input
                        type="number"
                        min={0}
                        max={10000}
                        value={platformForm.creatorRevenueSplit?.minimumPayoutUsd ?? 50}
                        onChange={(e) =>
                          setPlatformForm((p) => ({
                            ...p,
                            creatorRevenueSplit: {
                              ...(p.creatorRevenueSplit || {}),
                              minimumPayoutUsd: Number(e.target.value),
                            },
                          }))
                        }
                        className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3 py-2.5 text-white"
                      />
                    </FieldGroup>
                  </div>
                </SectionCard>

                <SaveStickyBar
                  dirty={isPlatformDirty}
                  saving={savingPlatform}
                  onSave={handleSavePlatform}
                  onReset={handleDiscardChanges}
                  label="Save Content & Payout Rules"
                />
              </>
            )}

            {/* 5. BUSINESS & LEGAL INFO */}
            {activeCategory === 'legal' && (
              <>
                <SectionCard
                  icon={FileText}
                  iconTone="coral"
                  title="Business Identity & Legal Center"
                  subtitle="These details automatically replace placeholders inside the mobile app's Terms & Privacy screen."
                >
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {[
                      { key: 'brandName', label: 'Public Brand Name', placeholder: 'Music Collision Radio' },
                      { key: 'operatorName', label: 'Registered Legal Company Name', placeholder: 'e.g. Music Collision LLC' },
                      { key: 'supportEmail', label: 'Customer Support Email', placeholder: 'support@yourdomain.com' },
                      { key: 'legalEmail', label: 'Legal / DMCA Contact Email', placeholder: 'legal@yourdomain.com' },
                      { key: 'privacyEmail', label: 'Privacy Request Email', placeholder: 'privacy@yourdomain.com' },
                      { key: 'businessAddress', label: 'Official Mailing Address', placeholder: 'Street, City, State, ZIP' },
                      { key: 'copyrightAgent', label: 'DMCA Copyright Agent', placeholder: 'Agent name or title' },
                      { key: 'websiteUrl', label: 'Official Website URL', placeholder: 'https://www.yourdomain.com' },
                      { key: 'termsUrl', label: 'Hosted Terms URL (Optional)', placeholder: 'https://...' },
                      { key: 'privacyUrl', label: 'Hosted Privacy URL (Optional)', placeholder: 'https://...' },
                      { key: 'deleteAccountUrl', label: 'Hosted Delete Account URL (Optional)', placeholder: 'https://.../delete-account' },
                    ].map((field) => (
                      <FieldGroup key={field.key} label={field.label}>
                        <input
                          type="text"
                          placeholder={field.placeholder}
                          value={platformForm.legal?.[field.key] || ''}
                          onChange={(e) =>
                            setPlatformForm((p) => ({
                              ...p,
                              legal: { ...(p.legal || {}), [field.key]: e.target.value },
                            }))
                          }
                          className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-[#FF725E]"
                        />
                      </FieldGroup>
                    ))}
                  </div>

                  <FieldGroup
                    label="Store Return & Refund Summary"
                    hint="Displayed inside the app's Legal & Store Policy section."
                  >
                    <textarea
                      rows={3}
                      value={platformForm.legal?.refundPolicySummary || ''}
                      onChange={(e) =>
                        setPlatformForm((p) => ({
                          ...p,
                          legal: { ...(p.legal || {}), refundPolicySummary: e.target.value },
                        }))
                      }
                      className="w-full bg-[#0B0E14] border border-gray-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#FF725E]"
                    />
                  </FieldGroup>
                </SectionCard>

                <SaveStickyBar
                  dirty={isPlatformDirty}
                  saving={savingPlatform}
                  onSave={handleSavePlatform}
                  onReset={handleDiscardChanges}
                  label="Save Business Info"
                />
              </>
            )}

            {/* 6. SYSTEM HEALTH & TESTS */}
            {activeCategory === 'diagnostics' && (
              <div className="space-y-6">
                <OpsAlertsSettingsCard
                  platformForm={platformForm}
                  setPlatformForm={setPlatformForm}
                  onSave={handleSavePlatform}
                  saving={savingPlatform}
                  adminEmail={user?.email || ''}
                />
                <SystemDiagnosticsPanel adminEmail={user?.email || ''} />
              </div>
            )}

            {/* 7. EMAILS & COVERAGE */}
            {activeCategory === 'emails' && (
              <EmailRegistryPanel adminEmail={user?.email || ''} />
            )}

            {/* 8. ACCOUNT & TEAM ACCESS */}
            {activeCategory === 'security' && (
              <SecurityAccessPanel user={user} onLogout={handleLogout} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
