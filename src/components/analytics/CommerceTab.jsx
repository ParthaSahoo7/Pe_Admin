import React from 'react';
import { DollarSign, ShoppingBag, Tag, RotateCcw, AlertCircle } from 'lucide-react';
import Loader from '../Loader';
import KpiCard from './KpiCard';
import InteractiveChart from './InteractiveChart';
import DonutChart from './DonutChart';
import { formatCurrency, formatNumber } from './analyticsFormatters';

export default function CommerceTab({ commerceData, isLoading, error, onRetry, timeWindow }) {
  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;
  if (error) {
    return (
      <div className="p-6 bg-rose-950/30 border border-rose-800/50 rounded-2xl flex items-center justify-between gap-4 text-xs text-rose-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400" />
          <span>{error?.data?.message || 'Failed to load commerce analytics.'}</span>
        </div>
        <button onClick={onRetry} className="px-3 py-1.5 rounded-lg bg-rose-500/20 font-semibold">Retry</button>
      </div>
    );
  }

  const s = commerceData?.summary || {};
  const mix = commerceData?.revenueMix || {};
  const orderStatuses = commerceData?.orderStatuses || [];
  const coupons = commerceData?.coupons || [];
  const topProducts = commerceData?.topProducts || [];
  const dailyRevenue = commerceData?.dailyRevenue || [];

  return (
    <div className="space-y-6 min-w-0">
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 min-w-0">
        <KpiCard
          title={`Merch Sales (${timeWindow})`}
          value={formatCurrency(s.merchRevenueWindow)}
          subtext={`${formatNumber(s.paidOrdersWindow)} paid orders • Lifetime: ${formatCurrency(s.merchRevenueLifetime)}`}
          icon={ShoppingBag}
          accentClass="bg-purple-500/10 border-purple-500/20 text-purple-400"
        />
        <KpiCard
          title="Subscription MRR"
          value={formatCurrency(s.estimatedMrr)}
          subtext={`${formatNumber(s.activeSubscribers)} active • Collected: ${formatCurrency(s.collectedSubscriptionRevenue)}`}
          icon={DollarSign}
          accentClass="bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
        />
        <KpiCard
          title="Average Order Value"
          value={s.aovWindow === null || s.aovWindow === undefined ? '—' : formatCurrency(s.aovWindow)}
          subtext={`Discounts applied: ${formatCurrency(s.totalDiscountDollars)}`}
          icon={Tag}
          accentClass="bg-[#FF725E]/10 border-[#FF725E]/20 text-[#FF725E]"
        />
        <KpiCard
          title="Refunds & Promo Usage"
          value={s.refundRatePercent === null || s.refundRatePercent === undefined ? '—' : `${s.refundRatePercent}%`}
          subtext={`${formatNumber(s.refundedOrders)} refunded • ${formatNumber(s.totalCouponRedemptions)} coupon uses`}
          icon={RotateCcw}
          accentClass="bg-amber-500/10 border-amber-500/20 text-amber-400"
        />
      </div>

      <InteractiveChart
        title={`Revenue Curve (${timeWindow})`}
        subtitle="Daily combined merchandise checkouts and collected subscription charges"
        data={dailyRevenue}
        seriesOptions={[
          { key: 'total', label: 'Total Revenue', color: '#10B981', formatter: formatCurrency },
          { key: 'merch', label: 'Merch Store', color: '#FF725E', formatter: formatCurrency },
          { key: 'subscription', label: 'Subscriptions', color: '#3B82F6', formatter: formatCurrency },
        ]}
        defaultSeriesKey="total"
        secondaryKey="merch"
        defaultMode="bars"
        emptyMessage="No completed store or subscription transactions in this window."
      />

      <DonutChart
        title="Ecosystem Revenue Mix"
        subtitle={mix.subscriptionBasis === 'mrr' ? 'Subscriptions based on active MRR vs window merch sales' : 'Collected subscription & store payments'}
        segments={[
          { label: 'Subscriptions', value: mix.subscriptionAmount || 0, color: '#10B981' },
          { label: 'Merchandise Store', value: mix.merchAmount || 0, color: '#FF725E' },
        ]}
        centerLabel="Revenue Mix"
        valueFormatter={formatCurrency}
        emptyMessage="No revenue mix data recorded for this window yet."
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
          <h4 className="text-sm font-bold text-white font-lexend mb-4">Order Status Breakdown ({timeWindow})</h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {orderStatuses.map((st) => (
              <div key={st.status} className="p-3 bg-gray-950 rounded-xl border border-gray-800">
                <span className="text-[11px] text-gray-400 capitalize block">{st.status}</span>
                <span className="text-base font-bold font-mono text-white block mt-0.5">{formatNumber(st.count)}</span>
                <span className="text-[10px] text-gray-500 font-mono">{formatCurrency(st.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
          <h4 className="text-sm font-bold text-white font-lexend mb-4">Top Merch Products ({timeWindow})</h4>
          {topProducts.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">No paid merchandise line items in this window.</p>
          ) : (
            <div className="divide-y divide-gray-800 text-xs">
              {topProducts.slice(0, 6).map((p) => (
                <div key={String(p.productId)} className="py-2.5 flex items-center justify-between gap-3">
                  <span className="text-white font-medium truncate">{p.title}</span>
                  <div className="text-right font-mono flex-shrink-0">
                    <span className="text-emerald-400 font-bold">{formatCurrency(p.revenue)}</span>
                    <span className="text-gray-500 text-[10px] block">{formatNumber(p.unitsSold)} units</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
        <h4 className="text-sm font-bold text-white font-lexend mb-3">Promo Coupons Performance</h4>
        {coupons.length === 0 ? (
          <p className="text-xs text-gray-500 py-6 text-center">No coupons created yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-gray-400 uppercase border-b border-gray-800">
                <tr>
                  <th className="pb-2 pr-4">Code</th>
                  <th className="pb-2 pr-4">Discount</th>
                  <th className="pb-2 pr-4">Status</th>
                  <th className="pb-2 pr-4 text-right">Lifetime Uses</th>
                  <th className="pb-2 pr-4 text-right">Window Orders</th>
                  <th className="pb-2 text-right">Window Discount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/80">
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <td className="py-2.5 pr-4 font-mono font-bold text-white">{c.code}</td>
                    <td className="py-2.5 pr-4 text-gray-300">
                      {c.discountType === 'percentage' ? `${c.discountValue}%` : formatCurrency(c.discountValue)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${c.isActive ? 'bg-emerald-500/15 text-emerald-400' : 'bg-gray-800 text-gray-400'}`}>
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono text-gray-300">
                      {c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ''}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-mono text-white">{c.windowOrders}</td>
                    <td className="py-2.5 text-right font-mono text-[#FF725E]">{formatCurrency(c.windowDiscountDollars)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
