import React from 'react';
import {
  DollarSign,
  Landmark,
  Receipt,
  Tag,
  AlertCircle,
  Download,
  TrendingUp,
} from 'lucide-react';
import Loader from '../Loader';
import KpiCard from './KpiCard';
import { formatCurrency, formatNumber } from './analyticsFormatters';

const PROVIDER_BADGE = {
  stripe: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  apple: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  google: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  admin: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
};

export default function FinanceTaxTab({
  financeData,
  isLoading,
  error,
  onRetry,
  onExportCsv,
  exporting,
  timeWindow,
}) {
  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;
  if (error) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400" />
          <span>{error?.data?.message || 'Failed to load finance & tax ledger.'}</span>
        </div>
        <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-rose-500/20 font-semibold">
          Retry
        </button>
      </div>
    );
  }

  const s = financeData?.summary || {};
  const channels = financeData?.channelBreakdown || [];
  const taxByState = financeData?.taxByState || [];
  const couponRoi = financeData?.couponRoi || [];

  return (
    <div className="space-y-6 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        <KpiCard
          title={`Net Platform Revenue (${timeWindow})`}
          value={formatCurrency(s.totalNetRevenueDollars)}
          subtext={`Merch net ${formatCurrency(s.merchNetDollars)} + Subs ${formatCurrency(s.subscriptionRevenueDollars)}`}
          icon={DollarSign}
          accentClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        />
        <KpiCard
          title="Apple vs Google IAP"
          value={`${formatCurrency(s.appleRevenueDollars)} / ${formatCurrency(s.googleRevenueDollars)}`}
          subtext={`${formatNumber(s.activeSubscribers)} active subscribers total`}
          icon={TrendingUp}
          accentClass="bg-sky-500/10 border-sky-500/20 text-sky-400"
        />
        <KpiCard
          title="Sales Tax Collected"
          value={formatCurrency(s.merchTaxDollars)}
          subtext={`Across ${formatNumber(s.taxableStatesCount)} state/region(s) • Shipping ${formatCurrency(s.merchShippingDollars)}`}
          icon={Landmark}
          accentClass="bg-amber-500/10 border-amber-500/20 text-amber-400"
        />
        <KpiCard
          title="Coupon Discounts & Refunds"
          value={formatCurrency(s.couponDiscountCostDollars)}
          subtext={`Drove ${formatCurrency(s.couponAttributedGrossDollars)} • ${formatNumber(s.refundedOrderCount)} refund(s) (${formatCurrency(s.merchRefundedDollars)})`}
          icon={Tag}
          accentClass="bg-[#FF725E]/10 border-[#FF725E]/20 text-[#FF725E]"
        />
      </div>

      {/* Payment Channel Reconciliation Table */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="text-sm font-bold text-white font-lexend">
              Channel Reconciliation ({timeWindow})
            </h4>
            <p className="text-xs text-gray-400 mt-0.5">
              Gross collections, tax, discounts/refunds, and net platform proceeds by payment provider
            </p>
          </div>
          {onExportCsv && (
            <button
              type="button"
              onClick={onExportCsv}
              disabled={exporting}
              className="px-3 py-2 bg-gray-950 hover:bg-gray-800 border border-gray-800 rounded-xl text-xs font-semibold text-gray-200 flex items-center gap-1.5 disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5 text-[#FF725E]" />
              <span>{exporting ? 'Exporting...' : 'Download Accountant CSV'}</span>
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px]">
                <th className="py-2.5 pr-4">Payment Channel</th>
                <th className="py-2.5 px-3 text-right">Transactions</th>
                <th className="py-2.5 px-3 text-right">Gross</th>
                <th className="py-2.5 px-3 text-right">Discounts / Refunds</th>
                <th className="py-2.5 px-3 text-right">Sales Tax</th>
                <th className="py-2.5 pl-3 text-right">Net Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/70">
              {channels.map((ch) => (
                <tr key={ch.channel} className="hover:bg-gray-800/30">
                  <td className="py-3 pr-4">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                        PROVIDER_BADGE[ch.provider] || 'bg-gray-800 text-gray-300 border-gray-700'
                      }`}
                    >
                      {ch.channel}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-gray-300">
                    {formatNumber(ch.transactions)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-gray-200">
                    {formatCurrency(ch.grossDollars)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-amber-300">
                    {formatCurrency(ch.refundsOrDiscountsDollars)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-gray-300">
                    {formatCurrency(ch.taxDollars)}
                  </td>
                  <td className="py-3 pl-3 text-right font-mono font-bold text-emerald-400">
                    {formatCurrency(ch.netDollars)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Tax Jurisdiction Table */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 mb-4">
            <Receipt className="w-4 h-4 text-amber-400" />
            <h4 className="text-sm font-bold text-white font-lexend">
              Sales Tax &amp; Shipping by Jurisdiction
            </h4>
          </div>
          {taxByState.length === 0 ? (
            <p className="text-xs text-gray-500 py-6 text-center">
              No completed merchandise orders in this window yet.
            </p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-gray-900">
                  <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px]">
                    <th className="py-2 pr-3">State / Country</th>
                    <th className="py-2 px-2 text-right">Orders</th>
                    <th className="py-2 px-2 text-right">Subtotal</th>
                    <th className="py-2 px-2 text-right">Tax</th>
                    <th className="py-2 pl-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {taxByState.map((row) => (
                    <tr key={`${row.country}:${row.state}`}>
                      <td className="py-2.5 pr-3 font-medium text-white">
                        {row.state}{' '}
                        <span className="text-[10px] text-gray-500 ml-1">({row.country})</span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-gray-300">
                        {formatNumber(row.orderCount)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-gray-300">
                        {formatCurrency(row.subtotalDollars)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-amber-300">
                        {formatCurrency(row.taxDollars)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono font-semibold text-white">
                        {formatCurrency(row.totalDollars)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Coupon ROI Table */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
          <div className="flex items-center gap-2 mb-4">
            <Tag className="w-4 h-4 text-[#FF725E]" />
            <h4 className="text-sm font-bold text-white font-lexend">
              Coupon &amp; Promo Code ROI
            </h4>
          </div>
          {couponRoi.length === 0 ? (
            <p className="text-xs text-gray-500 py-6 text-center">
              No coupons created or redeemed yet.
            </p>
          ) : (
            <div className="overflow-x-auto max-h-80 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="sticky top-0 bg-gray-900">
                  <tr className="border-b border-gray-800 text-gray-400 uppercase tracking-wider text-[10px]">
                    <th className="py-2 pr-3">Code</th>
                    <th className="py-2 px-2 text-right">Orders</th>
                    <th className="py-2 px-2 text-right">Discount</th>
                    <th className="py-2 px-2 text-right">Net Sales</th>
                    <th className="py-2 pl-2 text-right">ROI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {couponRoi.map((c) => (
                    <tr key={c.code}>
                      <td className="py-2.5 pr-3">
                        <span className="font-mono font-bold text-white">{c.code}</span>
                        <span
                          className={`ml-2 text-[10px] px-1.5 py-0.5 rounded ${
                            c.isActive
                              ? 'bg-emerald-500/10 text-emerald-300'
                              : 'bg-gray-800 text-gray-500'
                          }`}
                        >
                          {c.isActive ? 'Active' : 'Off'}
                        </span>
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-gray-300">
                        {formatNumber(c.orderCount)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono text-rose-300">
                        {formatCurrency(c.discountCostDollars)}
                      </td>
                      <td className="py-2.5 px-2 text-right font-mono font-semibold text-emerald-400">
                        {formatCurrency(c.netOrderDollars)}
                      </td>
                      <td className="py-2.5 pl-2 text-right font-mono text-gray-200">
                        {c.roiMultiple === null ? 'Free+' : `${c.roiMultiple}x`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
