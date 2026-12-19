import React, { useEffect, useState } from 'react';
import { Truck, Percent, Save, AlertCircle, Calculator, Sparkles } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetStoreSettingsQuery,
  useUpdateStoreSettingsMutation,
} from '../store/features/adminApi';
import Loader from './Loader';

const ShippingTaxSettingsPanel = () => {
  const { data: settings, isLoading, error } = useGetStoreSettingsQuery();
  const [updateSettings, { isLoading: isSaving }] = useUpdateStoreSettingsMutation();

  const [form, setForm] = useState({
    shippingEnabled: true,
    shippingLabel: 'US Standard Shipping',
    shippingDollars: '5.00',
    freeThresholdDollars: '0',
    taxEnabled: true,
    taxLabel: 'Estimated Sales Tax',
    taxMode: 'stripe_tax',
    taxRatePercent: '7.5',
    subscriberPerksEnabled: false,
    goldPct: '5',
    platinumPct: '10',
    diamondPct: '15',
    subscriberFreeShipping: false,
    cartThresholdDollars: '0',
    cartThresholdPct: '0',
  });
  const [sampleSubtotal, setSampleSubtotal] = useState('50.00');

  useEffect(() => {
    if (!settings) return;
    const auto = settings.autoPromoRules || {};
    const tier = auto.tierDiscountPercent || {};
    setForm({
      shippingEnabled: Boolean(settings.shippingEnabled),
      shippingLabel: settings.shippingLabel || 'US Standard Shipping',
      shippingDollars: ((Number(settings.shippingFlatRateCents) || 0) / 100).toFixed(2),
      freeThresholdDollars: ((Number(settings.freeShippingThresholdCents) || 0) / 100).toFixed(2),
      taxEnabled: Boolean(settings.taxEnabled),
      taxLabel: settings.taxLabel || 'Estimated Sales Tax',
      taxMode: settings.taxMode === 'flat_rate' ? 'flat_rate' : 'stripe_tax',
      taxRatePercent: String(settings.taxRatePercent ?? 7.5),
      subscriberPerksEnabled: Boolean(auto.subscriberPerksEnabled),
      goldPct: String(tier.gold ?? 5),
      platinumPct: String(tier.platinum ?? 10),
      diamondPct: String(tier.diamond ?? 15),
      subscriberFreeShipping: Boolean(auto.subscriberFreeShipping),
      cartThresholdDollars: ((Number(auto.cartThresholdCents) || 0) / 100).toFixed(2),
      cartThresholdPct: String(auto.cartThresholdDiscountPercent ?? 0),
    });
  }, [settings]);

  const handleSave = async (e) => {
    e.preventDefault();
    const shipCents = Math.round((Number(form.shippingDollars) || 0) * 100);
    const thresholdCents = Math.round((Number(form.freeThresholdDollars) || 0) * 100);
    const rate = Number(form.taxRatePercent);

    if (shipCents < 0 || thresholdCents < 0) {
      toast.error('Shipping amounts cannot be negative.');
      return;
    }
    if (!Number.isFinite(rate) || rate < 0 || rate > 50) {
      toast.error('Tax percentage must be between 0 and 50.');
      return;
    }

    try {
      await updateSettings({
        shippingEnabled: form.shippingEnabled,
        shippingLabel: form.shippingLabel.trim() || 'US Standard Shipping',
        shippingFlatRateCents: shipCents,
        freeShippingThresholdCents: thresholdCents,
        taxEnabled: form.taxEnabled,
        taxLabel: form.taxLabel.trim() || 'Estimated Sales Tax',
        taxMode: form.taxMode,
        taxRatePercent: rate,
        autoPromoRules: {
          subscriberPerksEnabled: Boolean(form.subscriberPerksEnabled),
          tierDiscountPercent: {
            gold: Math.max(0, Math.min(50, Number(form.goldPct) || 0)),
            platinum: Math.max(0, Math.min(50, Number(form.platinumPct) || 0)),
            diamond: Math.max(0, Math.min(50, Number(form.diamondPct) || 0)),
          },
          subscriberFreeShipping: Boolean(form.subscriberFreeShipping),
          cartThresholdCents: Math.max(0, Math.round((Number(form.cartThresholdDollars) || 0) * 100)),
          cartThresholdDiscountPercent: Math.max(0, Math.min(50, Number(form.cartThresholdPct) || 0)),
        },
      }).unwrap();
      toast.success('Shipping & Sales Tax settings updated across storefront & checkout.');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to save store settings');
    }
  };

  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;
  if (error) {
    return (
      <div className="p-6 bg-rose-950/20 border border-rose-800/40 rounded-2xl text-rose-300 text-sm flex items-center gap-3">
        <AlertCircle className="w-5 h-5 text-rose-400" />
        <span>Failed to load store settings: {error?.data?.message || error.message}</span>
      </div>
    );
  }

  const subCents = Math.max(0, Math.round((Number(sampleSubtotal) || 0) * 100));
  const thresholdCents = Math.max(0, Math.round((Number(form.freeThresholdDollars) || 0) * 100));
  const flatShipCents = Math.max(0, Math.round((Number(form.shippingDollars) || 0) * 100));
  const previewShippingCents = !form.shippingEnabled
    ? 0
    : thresholdCents > 0 && subCents >= thresholdCents
    ? 0
    : flatShipCents;
  const previewTaxCents = !form.taxEnabled
    ? 0
    : Math.round((subCents * Math.max(0, Number(form.taxRatePercent) || 0)) / 100);
  const previewTotalCents = subCents + previewShippingCents + previewTaxCents;

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Shipping Configuration */}
        <div className="p-6 rounded-2xl bg-gray-950/90 border border-gray-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                <Truck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-white">Shipping Configuration</h2>
                <p className="text-xs text-gray-400">
                  Control whether US shipping is charged, its label, and flat fee.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={form.shippingEnabled}
                onChange={(e) => setForm((p) => ({ ...p, shippingEnabled: e.target.checked }))}
                className="w-4 h-4 accent-[#FF725E]"
              />
              <span className={form.shippingEnabled ? 'text-emerald-400' : 'text-gray-400'}>
                {form.shippingEnabled ? 'Enabled' : 'Disabled (Hidden)'}
              </span>
            </label>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1.5 font-medium">
              Checkout Display Label
            </label>
            <input
              type="text"
              disabled={!form.shippingEnabled}
              value={form.shippingLabel}
              onChange={(e) => setForm((p) => ({ ...p, shippingLabel: e.target.value }))}
              placeholder="US Standard Shipping"
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                Flat Shipping Fee (USD $)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={!form.shippingEnabled}
                value={form.shippingDollars}
                onChange={(e) => setForm((p) => ({ ...p, shippingDollars: e.target.value }))}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
              />
              <p className="text-[11px] text-gray-500 mt-1">Set to 0.00 for always-free shipping.</p>
            </div>

            <div>
              <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                Free Shipping Over (USD $)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                disabled={!form.shippingEnabled}
                value={form.freeThresholdDollars}
                onChange={(e) => setForm((p) => ({ ...p, freeThresholdDollars: e.target.value }))}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
              />
              <p className="text-[11px] text-gray-500 mt-1">0.00 = no threshold.</p>
            </div>
          </div>
        </div>

        {/* Sales Tax Configuration */}
        <div className="p-6 rounded-2xl bg-gray-950/90 border border-gray-800 space-y-4 min-w-0">
          <div className="flex flex-wrap items-start sm:items-center justify-between gap-3 border-b border-gray-800 pb-4">
            <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                <Percent className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-bold text-white">Sales Tax Configuration</h2>
                <p className="text-xs text-gray-400">
                  Enable or hide sales tax on cart & orders and choose fixed rate or Stripe Tax.
                </p>
              </div>
            </div>

            <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold whitespace-nowrap shrink-0">
              <input
                type="checkbox"
                checked={form.taxEnabled}
                onChange={(e) => setForm((p) => ({ ...p, taxEnabled: e.target.checked }))}
                className="w-4 h-4 accent-[#FF725E]"
              />
              <span className={form.taxEnabled ? 'text-emerald-400' : 'text-gray-400'}>
                {form.taxEnabled ? 'Enabled' : 'Disabled (Hidden)'}
              </span>
            </label>
          </div>

          <div>
            <label className="block text-xs text-gray-300 mb-1.5 font-medium">
              Checkout Tax Label
            </label>
            <input
              type="text"
              disabled={!form.taxEnabled}
              value={form.taxLabel}
              onChange={(e) => setForm((p) => ({ ...p, taxLabel: e.target.value }))}
              placeholder="Estimated Sales Tax"
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                Calculation Mode
              </label>
              <select
                disabled={!form.taxEnabled}
                value={form.taxMode}
                onChange={(e) => setForm((p) => ({ ...p, taxMode: e.target.value }))}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
              >
                <option value="stripe_tax">Stripe Tax (Auto + Fallback Rate)</option>
                <option value="flat_rate">Admin Fixed Percentage (%)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-gray-300 mb-1.5 font-medium">
                {form.taxMode === 'flat_rate' ? 'Fixed Tax Rate (%)' : 'Fallback Tax Rate (%)'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="50"
                disabled={!form.taxEnabled}
                value={form.taxRatePercent}
                onChange={(e) => setForm((p) => ({ ...p, taxRatePercent: e.target.value }))}
                className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm disabled:opacity-50"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Automatic Subscriber Merch Perks & Tiered Cart Rules */}
      <div className="p-6 rounded-2xl bg-gray-950/90 border border-gray-800 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Automatic Subscriber Perks &amp; Cart Threshold Rules</h2>
              <p className="text-xs text-gray-400">
                Server-side discounts applied automatically at checkout without coupon codes or mobile app changes.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold">
            <input
              type="checkbox"
              checked={form.subscriberPerksEnabled}
              onChange={(e) => setForm((p) => ({ ...p, subscriberPerksEnabled: e.target.checked }))}
              className="w-4 h-4 accent-[#FF725E]"
            />
            <span className={form.subscriberPerksEnabled ? 'text-emerald-400' : 'text-gray-400'}>
              {form.subscriberPerksEnabled ? 'Member Perks On' : 'Member Perks Off'}
            </span>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <label className="block text-gray-400 mb-1">Gold Tier Discount (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              value={form.goldPct}
              onChange={(e) => setForm((p) => ({ ...p, goldPct: e.target.value }))}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">Platinum Tier Discount (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              value={form.platinumPct}
              onChange={(e) => setForm((p) => ({ ...p, platinumPct: e.target.value }))}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">Diamond Tier Discount (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              value={form.diamondPct}
              onChange={(e) => setForm((p) => ({ ...p, diamondPct: e.target.value }))}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">Spend Threshold ($ USD)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={form.cartThresholdDollars}
              onChange={(e) => setForm((p) => ({ ...p, cartThresholdDollars: e.target.value }))}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-gray-400 mb-1">Threshold Discount (%)</label>
            <input
              type="number"
              min="0"
              max="50"
              value={form.cartThresholdPct}
              onChange={(e) => setForm((p) => ({ ...p, cartThresholdPct: e.target.value }))}
              className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-gray-200 cursor-pointer pt-1">
          <input
            type="checkbox"
            checked={form.subscriberFreeShipping}
            onChange={(e) => setForm((p) => ({ ...p, subscriberFreeShipping: e.target.checked }))}
            className="w-4 h-4 accent-[#FF725E]"
          />
          <span>Grant Free US Standard Shipping automatically to all active paid subscribers</span>
        </label>
      </div>

      {/* Live Mobile Checkout Preview Simulator */}
      <div className="p-6 rounded-2xl bg-gray-900/60 border border-gray-800 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-md min-w-0">
          <div className="flex items-center gap-2 text-[#FF725E] text-xs font-bold uppercase tracking-wider">
            <Calculator className="w-4 h-4 shrink-0" />
            <span>Cart Breakdown Preview</span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">
            Test how the mobile Cart Order Summary will render with a sample subtotal. Disabled charges are completely hidden from users.
          </p>
          <div className="pt-1">
            <label className="block text-[11px] text-gray-400 mb-1">Test Subtotal ($ USD)</label>
            <input
              type="number"
              step="1"
              min="0"
              value={sampleSubtotal}
              onChange={(e) => setSampleSubtotal(e.target.value)}
              className="w-40 bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-white text-sm"
            />
          </div>
        </div>

        <div className="w-full lg:flex-1 lg:max-w-sm p-4 rounded-xl bg-gray-950 border border-gray-800 space-y-2 text-xs min-w-0">
          <div className="flex justify-between gap-4 text-gray-300">
            <span>Subtotal</span>
            <span className="shrink-0">${(subCents / 100).toFixed(2)}</span>
          </div>
          {form.shippingEnabled && (
            <div className="flex justify-between gap-4 text-gray-300">
              <span className="min-w-0 truncate">{form.shippingLabel || 'US Standard Shipping'}</span>
              <span className={`shrink-0 ${previewShippingCents === 0 ? 'text-emerald-400 font-semibold' : ''}`}>
                {previewShippingCents === 0 ? 'FREE' : `$${(previewShippingCents / 100).toFixed(2)}`}
              </span>
            </div>
          )}
          {form.taxEnabled && (
            <div className="flex justify-between gap-4 text-gray-300">
              <span className="min-w-0 truncate">
                {form.taxLabel || 'Estimated Sales Tax'} ({form.taxRatePercent || 0}%)
              </span>
              <span className="shrink-0">${(previewTaxCents / 100).toFixed(2)}</span>
            </div>
          )}
          <div className="pt-2 border-t border-gray-800 flex justify-between gap-4 text-sm font-bold text-white">
            <span>Order Total</span>
            <span className="text-[#FF725E] shrink-0">${(previewTotalCents / 100).toFixed(2)}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={isSaving}
          className="px-6 py-2.5 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-sm font-semibold flex items-center gap-2 shadow-lg shadow-[#FF725E]/20"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving Settings...' : 'Save Shipping & Tax Settings'}</span>
        </button>
      </div>
    </form>
  );
};

export default ShippingTaxSettingsPanel;
