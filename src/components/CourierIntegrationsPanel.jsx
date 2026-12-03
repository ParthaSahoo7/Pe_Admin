import React, { useState } from 'react';
import {
  Plug,
  Plus,
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Sliders,
  Trash2,
  X,
  RefreshCw,
  Shield,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { BASE_URL } from '../constant';
import {
  useGetCouriersQuery,
  useUpsertCourierMutation,
  useTestCourierMutation,
  useDeleteCourierMutation,
} from '../store/features/adminApi';
import Loader from './Loader';
import ConfirmationModal from './ConfirmationModal';

const EMPTY_FORM = {
  isNew: true,
  providerKey: '',
  displayName: '',
  description: '',
  isEnabled: true,
  isDefault: false,
  mode: 'sandbox',
  endpointUrl: '',
  authHeaderName: 'Authorization',
  authPrefix: 'Bearer',
  trackingUrlTemplate: '',
  defaultCarrier: '',
  accountNumber: '',
  apiKey: '',
  apiSecret: '',
  webhookSecret: '',
};

const CourierIntegrationsPanel = () => {
  const { data: couriers = [], isLoading, error } = useGetCouriersQuery();
  const [upsertCourier, { isLoading: isSaving }] = useUpsertCourierMutation();
  const [testCourier, { isLoading: isTesting }] = useTestCourierMutation();
  const [deleteCourier, { isLoading: isDeleting }] = useDeleteCourierMutation();

  const [editing, setEditing] = useState(null);
  const [copiedWebhook, setCopiedWebhook] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState('');

  const webhookBase = BASE_URL.replace(/\/+$/, '');

  const openConfigure = (courier) => {
    setEditing({
      isNew: false,
      isBuiltIn: Boolean(courier.isBuiltIn),
      providerKey: courier.providerKey,
      displayName: courier.displayName || '',
      description: courier.description || '',
      isEnabled: Boolean(courier.isEnabled),
      isDefault: Boolean(courier.isDefault),
      mode: courier.mode || 'sandbox',
      endpointUrl: courier.config?.endpointUrl || '',
      authHeaderName: courier.config?.authHeaderName || 'Authorization',
      authPrefix: courier.config?.authPrefix ?? 'Bearer',
      trackingUrlTemplate: courier.config?.trackingUrlTemplate || '',
      defaultCarrier: courier.config?.defaultCarrier || '',
      accountNumber: courier.config?.accountNumber || '',
      apiKey: '',
      apiSecret: '',
      webhookSecret: '',
      credentialsMeta: courier.credentialsMeta || {},
    });
  };

  const openNewCustom = () => {
    setEditing({ ...EMPTY_FORM });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editing) return;
    const key = String(editing.providerKey || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    if (!key) {
      toast.error('Provider key is required (lowercase letters, numbers, hyphens, underscores).');
      return;
    }

    try {
      await upsertCourier({
        providerKey: key,
        displayName: editing.displayName.trim() || key,
        description: editing.description.trim(),
        isEnabled: editing.isEnabled,
        isDefault: editing.isDefault,
        mode: editing.mode,
        config: {
          endpointUrl: editing.endpointUrl.trim(),
          authHeaderName: editing.authHeaderName.trim() || 'Authorization',
          authPrefix: editing.authPrefix.trim(),
          trackingUrlTemplate: editing.trackingUrlTemplate.trim(),
          defaultCarrier: editing.defaultCarrier.trim(),
          accountNumber: editing.accountNumber.trim(),
        },
        credentials: {
          ...(editing.apiKey.trim() ? { apiKey: editing.apiKey.trim() } : {}),
          ...(editing.apiSecret.trim() ? { apiSecret: editing.apiSecret.trim() } : {}),
          ...(editing.webhookSecret.trim() ? { webhookSecret: editing.webhookSecret.trim() } : {}),
        },
      }).unwrap();
      toast.success(`${editing.displayName || key} settings saved.`);
      setEditing(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save courier configuration');
    }
  };

  const handleTest = async (providerKey) => {
    try {
      const res = await testCourier(providerKey).unwrap();
      if (res?.ok) {
        toast.success(res.message || 'Courier connection verified.');
      } else {
        toast.warning(res?.message || 'Connection test did not pass.');
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to test courier connection');
    }
  };

  const handleQuickToggle = async (courier) => {
    try {
      await upsertCourier({
        providerKey: courier.providerKey,
        isEnabled: !courier.isEnabled,
        isDefault: courier.isEnabled ? false : courier.isDefault,
      }).unwrap();
      toast.success(
        `${courier.displayName} ${courier.isEnabled ? 'disabled' : 'enabled'}.`
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Could not update courier state');
    }
  };

  const handleSetDefault = async (courier) => {
    try {
      await upsertCourier({
        providerKey: courier.providerKey,
        isEnabled: true,
        isDefault: true,
      }).unwrap();
      toast.success(`${courier.displayName} set as default dispatch adapter.`);
    } catch (err) {
      toast.error(err?.data?.message || 'Could not set default courier');
    }
  };

  const handleCopyWebhook = (providerKey) => {
    const url = `${webhookBase}/store/courier-webhook/${providerKey}`;
    navigator.clipboard?.writeText(url);
    setCopiedWebhook(providerKey);
    toast.info('Webhook URL copied');
    setTimeout(() => setCopiedWebhook(''), 2000);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteKey) return;
    try {
      await deleteCourier(confirmDeleteKey).unwrap();
      toast.success('Custom courier deleted.');
      setConfirmDeleteKey('');
    } catch (err) {
      toast.error(err?.data?.message || 'Could not delete courier');
    }
  };

  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;
  if (error) {
    return (
      <div className="p-6 bg-rose-950/20 border border-rose-800/40 rounded-2xl text-rose-300 text-sm flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-rose-400" />
        <span>Failed to load courier integrations: {error?.data?.message || error.message}</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 rounded-2xl bg-gray-900/60 border border-gray-800">
        <div className="flex items-start gap-3 min-w-0 flex-1">
          <div className="w-10 h-10 rounded-xl bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] flex-shrink-0">
            <Plug className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-bold font-lexend text-white">
              Pluggable Courier & Logistics Architecture
            </h2>
            <p className="text-xs text-gray-400 mt-1 max-w-2xl leading-relaxed">
              Use <span className="text-white font-semibold">Manual Dispatch</span> today without external dependencies, or connect{' '}
              <span className="text-white font-semibold">Custom REST/Webhook</span>,{' '}
              <span className="text-white font-semibold">Shippo</span>,{' '}
              <span className="text-white font-semibold">EasyPost</span>,{' '}
              <span className="text-white font-semibold">ShipEngine</span>, or{' '}
              <span className="text-white font-semibold">Shiprocket</span> anytime by supplying API keys.
            </p>
          </div>
        </div>

        <button
          onClick={openNewCustom}
          className="px-4 py-2.5 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold flex items-center gap-2 self-start sm:self-center whitespace-nowrap shrink-0 shadow-lg shadow-[#FF725E]/20"
        >
          <Plus className="w-4 h-4" />
          <span>Add Custom Courier</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {couriers.map((c) => {
          const webhookUrl = `${webhookBase}/store/courier-webhook/${c.providerKey}`;
          return (
            <div
              key={c.providerKey}
              className={`p-5 rounded-2xl border transition-colors min-w-0 flex flex-col justify-between ${
                c.isDefault
                  ? 'bg-gray-900/90 border-[#FF725E]/50'
                  : 'bg-gray-950/90 border-gray-800/80'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-white">{c.displayName}</h3>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase border whitespace-nowrap ${
                          c.isEnabled
                            ? 'bg-emerald-950/50 text-emerald-300 border-emerald-800/60'
                            : 'bg-gray-900 text-gray-400 border-gray-700'
                        }`}
                      >
                        {c.isEnabled ? 'Active' : 'Disabled'}
                      </span>
                      {c.isDefault && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-[#FF725E]/15 text-[#FF725E] border border-[#FF725E]/30 whitespace-nowrap">
                          Default
                        </span>
                      )}
                      {c.providerKey !== 'manual' && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-gray-900 text-gray-300 border border-gray-800 whitespace-nowrap">
                          {c.mode}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">{c.description}</p>
                  </div>

                  {!c.isBuiltIn && (
                    <button
                      onClick={() => setConfirmDeleteKey(c.providerKey)}
                      className="p-1.5 text-gray-500 hover:text-rose-400 rounded-lg transition-colors shrink-0"
                      title="Delete custom courier"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {c.providerKey !== 'manual' && (
                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-3 text-gray-400">
                      <span className="shrink-0">Endpoint:</span>
                      <span
                        title={c.config?.endpointUrl || ''}
                        className="font-mono text-gray-300 truncate min-w-0 flex-1 text-right"
                      >
                        {c.config?.endpointUrl || 'Not configured'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-gray-400">
                      <span className="shrink-0">Credentials:</span>
                      <span className="font-mono text-gray-300 truncate min-w-0 text-right">
                        {c.credentialsMeta?.hasApiKey
                          ? `Key ${c.credentialsMeta.apiKeyMasked}`
                          : 'No API key set'}
                      </span>
                    </div>
                    <div className="p-2.5 rounded-xl bg-gray-900/70 border border-gray-800/80 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10px] uppercase tracking-wider text-gray-500 font-semibold">
                          Incoming Tracking Webhook
                        </p>
                        <p className="font-mono text-[11px] text-gray-300 truncate">{webhookUrl}</p>
                      </div>
                      <button
                        onClick={() => handleCopyWebhook(c.providerKey)}
                        className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-300 flex-shrink-0"
                        title="Copy Webhook URL"
                      >
                        {copiedWebhook === c.providerKey ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                )}

                {c.lastTestMessage && (
                  <div
                    className={`mt-3 text-[11px] flex items-start gap-1.5 ${
                      c.lastTestStatus === 'ok' ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {c.lastTestStatus === 'ok' ? (
                      <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    ) : (
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
                    )}
                    <span className="break-words">{c.lastTestMessage}</span>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-800/70 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openConfigure(c)}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Sliders className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Configure</span>
                  </button>
                  <button
                    onClick={() => handleTest(c.providerKey)}
                    disabled={isTesting}
                    className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-medium text-gray-300 flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
                    <span>Test</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {!c.isDefault && (
                    <button
                      onClick={() => handleSetDefault(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#FF725E]/10 hover:bg-[#FF725E]/20 border border-[#FF725E]/30 text-xs font-semibold text-[#FF725E] whitespace-nowrap"
                    >
                      Set Default
                    </button>
                  )}
                  {c.providerKey !== 'manual' && (
                    <button
                      onClick={() => handleQuickToggle(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-xs font-medium text-gray-300 whitespace-nowrap"
                    >
                      {c.isEnabled ? 'Disable' : 'Enable'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Configure / Create Courier Modal */}
      {editing && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl relative">
            <button
              onClick={() => setEditing(null)}
              className="absolute top-5 right-5 p-1 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold font-lexend text-white mb-1">
              {editing.isNew ? 'Add Custom Courier Integration' : `Configure ${editing.displayName}`}
            </h2>
            <p className="text-xs text-gray-400 mb-5">
              Credentials are stored server-side and masked on reload.
            </p>

            <form onSubmit={handleSave} className="space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Provider Key *</label>
                  <input
                    type="text"
                    required
                    disabled={!editing.isNew}
                    placeholder="e.g. dhl_express"
                    value={editing.providerKey}
                    onChange={(e) => setEditing((p) => ({ ...p, providerKey: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs disabled:opacity-60"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Display Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. DHL Express API"
                    value={editing.displayName}
                    onChange={(e) => setEditing((p) => ({ ...p, displayName: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">Description</label>
                <input
                  type="text"
                  placeholder="Optional logistics note"
                  value={editing.description}
                  onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs"
                />
              </div>

              {editing.providerKey !== 'manual' && (
                <>
                  <div>
                    <label className="block text-xs text-gray-300 mb-1">HTTPS API Endpoint URL</label>
                    <input
                      type="url"
                      placeholder="https://api.examplecourier.com/v1/shipments"
                      value={editing.endpointUrl}
                      onChange={(e) => setEditing((p) => ({ ...p, endpointUrl: e.target.value }))}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-300 mb-1">Auth Header Name</label>
                      <input
                        type="text"
                        value={editing.authHeaderName}
                        onChange={(e) => setEditing((p) => ({ ...p, authHeaderName: e.target.value }))}
                        className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-300 mb-1">Auth Prefix</label>
                      <input
                        type="text"
                        placeholder="Bearer / ShippoToken / empty"
                        value={editing.authPrefix}
                        onChange={(e) => setEditing((p) => ({ ...p, authPrefix: e.target.value }))}
                        className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Default Carrier Name</label>
                  <input
                    type="text"
                    placeholder="USPS / UPS / FedEx / Custom"
                    value={editing.defaultCarrier}
                    onChange={(e) => setEditing((p) => ({ ...p, defaultCarrier: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-300 mb-1">Environment Mode</label>
                  <select
                    value={editing.mode}
                    onChange={(e) => setEditing((p) => ({ ...p, mode: e.target.value }))}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs"
                  >
                    <option value="sandbox">Sandbox / Test</option>
                    <option value="live">Live Production</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-300 mb-1">
                  Tracking URL Template <span className="text-gray-500">(use {'{trackingNumber}'})</span>
                </label>
                <input
                  type="text"
                  placeholder="https://track.example.com/{trackingNumber}"
                  value={editing.trackingUrlTemplate}
                  onChange={(e) => setEditing((p) => ({ ...p, trackingUrlTemplate: e.target.value }))}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                />
              </div>

              {editing.providerKey !== 'manual' && (
                <div className="p-3.5 rounded-xl bg-gray-900/60 border border-gray-800 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#FF725E]">
                    <Shield className="w-3.5 h-3.5" />
                    <span>API Credentials (leave blank to keep existing)</span>
                  </div>
                  <div>
                    <label className="block text-[11px] text-gray-400 mb-1">
                      API Key{' '}
                      {editing.credentialsMeta?.hasApiKey
                        ? `(Saved: ${editing.credentialsMeta.apiKeyMasked})`
                        : ''}
                    </label>
                    <input
                      type="password"
                      autoComplete="off"
                      placeholder={
                        editing.credentialsMeta?.hasApiKey ? 'Enter new key to replace' : 'Paste API Key'
                      }
                      value={editing.apiKey}
                      onChange={(e) => setEditing((p) => ({ ...p, apiKey: e.target.value }))}
                      className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">
                        API Secret{' '}
                        {editing.credentialsMeta?.hasApiSecret
                          ? `(${editing.credentialsMeta.apiSecretMasked})`
                          : ''}
                      </label>
                      <input
                        type="password"
                        autoComplete="off"
                        placeholder="Optional secret"
                        value={editing.apiSecret}
                        onChange={(e) => setEditing((p) => ({ ...p, apiSecret: e.target.value }))}
                        className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-gray-400 mb-1">
                        Webhook Secret{' '}
                        {editing.credentialsMeta?.hasWebhookSecret
                          ? `(${editing.credentialsMeta.webhookSecretMasked})`
                          : ''}
                      </label>
                      <input
                        type="password"
                        autoComplete="off"
                        placeholder="Used to verify webhooks"
                        value={editing.webhookSecret}
                        onChange={(e) => setEditing((p) => ({ ...p, webhookSecret: e.target.value }))}
                        className="w-full bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white font-mono text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isEnabled}
                    onChange={(e) =>
                      setEditing((p) => ({
                        ...p,
                        isEnabled: e.target.checked,
                        isDefault: e.target.checked ? p.isDefault : false,
                      }))
                    }
                    className="accent-[#FF725E]"
                  />
                  <span>Enabled</span>
                </label>

                <label className="flex items-center gap-2 text-xs text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.isDefault}
                    onChange={(e) =>
                      setEditing((p) => ({
                        ...p,
                        isDefault: e.target.checked,
                        isEnabled: e.target.checked ? true : p.isEnabled,
                      }))
                    }
                    className="accent-[#FF725E]"
                  />
                  <span>Set as Default Dispatch Adapter</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold shadow-lg shadow-[#FF725E]/20"
                >
                  {isSaving ? 'Saving...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={Boolean(confirmDeleteKey)}
        onClose={() => !isDeleting && setConfirmDeleteKey('')}
        onConfirm={confirmDelete}
        title="Delete Custom Courier"
        itemName={confirmDeleteKey}
        message="Remove this custom courier integration from Admin settings?"
        confirmText="Delete Courier"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
};

export default CourierIntegrationsPanel;
