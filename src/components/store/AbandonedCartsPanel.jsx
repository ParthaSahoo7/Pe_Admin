import React, { useState } from 'react';
import { ShoppingCart, Send, Clock, Tag, RefreshCw, Loader2, CheckCircle2 } from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetAbandonedCartsQuery,
  useSendCartRecoveryMutation,
  useGetAdminCouponsQuery,
} from '../../store/features/adminApi';
import Loader from '../Loader';

export default function AbandonedCartsPanel() {
  const [minIdleHours, setMinIdleHours] = useState(2);
  const [selectedCoupons, setSelectedCoupons] = useState({});
  const [activeCartId, setActiveCartId] = useState('');

  const { data, isLoading, isFetching, refetch } = useGetAbandonedCartsQuery({ minIdleHours });
  const { data: coupons = [] } = useGetAdminCouponsQuery();
  const [sendRecovery, { isLoading: isSending }] = useSendCartRecoveryMutation();

  const activeCoupons = coupons.filter((c) => c.isActive !== false);
  const carts = data?.carts || [];

  const handleRecover = async (cart) => {
    setActiveCartId(cart.cartId);
    try {
      const couponCode = selectedCoupons[cart.cartId] || '';
      const res = await sendRecovery({ cartId: cart.cartId, couponCode }).unwrap();
      toast.success(
        `Sent cart recovery reminder to ${res.email || cart.username}${res.emailSent ? ' (Email + In-App)' : ' (In-App)'}.`
      );
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to send cart recovery.');
    } finally {
      setActiveCartId('');
    }
  };

  if (isLoading) return <div className="p-16 text-center"><Loader /></div>;

  return (
    <div className="space-y-6">
      <div className="bg-gray-900/60 border border-gray-800 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-white font-lexend flex items-center gap-2">
            <ShoppingCart className="w-4 h-4 text-[#FF725E]" />
            <span>Abandoned Cart Recovery</span>
          </h3>
          <p className="text-xs text-gray-400 mt-1">
            {data?.totalCarts || 0} cart(s) worth{' '}
            <strong className="text-emerald-400">
              ${Number(data?.recoverableRevenueDollars || 0).toFixed(2)}
            </strong>{' '}
            idle for at least {minIdleHours} hour(s). Send a push + email reminder with an optional coupon code.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={minIdleHours}
            onChange={(e) => setMinIdleHours(Number(e.target.value))}
            className="bg-gray-950 border border-gray-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF725E]"
          >
            <option value={0}>Include all carts (0h+)</option>
            <option value={2}>Idle 2+ hours</option>
            <option value={12}>Idle 12+ hours</option>
            <option value={24}>Idle 24+ hours</option>
          </select>
          <button
            type="button"
            onClick={() => refetch()}
            className="p-2 rounded-xl bg-gray-950 border border-gray-800 text-gray-300 hover:text-white"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {carts.length === 0 ? (
        <div className="p-14 text-center bg-gray-900/40 border border-gray-800 rounded-2xl">
          <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
          <p className="text-sm font-semibold text-white">No abandoned carts right now</p>
          <p className="text-xs text-gray-400 mt-1">
            Active customer carts matching this idle threshold will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {carts.map((cart) => (
            <div
              key={cart.cartId}
              className="bg-gray-900/70 border border-gray-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-white">{cart.username}</span>
                  {cart.email && (
                    <span className="text-xs text-gray-400 font-mono">{cart.email}</span>
                  )}
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <Clock className="w-3 h-3" />
                    {cart.idleHours}h idle
                  </span>
                  {cart.recoveryCount > 0 && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300">
                      Nudged {cart.recoveryCount}x
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {cart.items.map((it, idx) => (
                    <span
                      key={`${cart.cartId}-${it.productId}-${idx}`}
                      className="text-[11px] px-2.5 py-1 rounded-lg bg-gray-950 border border-gray-800 text-gray-200"
                    >
                      {it.name} x{it.quantity}{' '}
                      {(it.size || it.color) ? `(${[it.size, it.color].filter(Boolean).join('/')})` : ''}
                      {' · '}
                      <strong className="text-white">${(it.price * it.quantity).toFixed(2)}</strong>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <div className="text-right mr-1">
                  <span className="block text-[10px] text-gray-500 uppercase">Cart Total</span>
                  <span className="text-base font-bold font-mono text-emerald-400">
                    ${cart.subtotalDollars.toFixed(2)}
                  </span>
                </div>

                {activeCoupons.length > 0 && (
                  <div className="relative">
                    <Tag className="w-3 h-3 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <select
                      value={selectedCoupons[cart.cartId] || ''}
                      onChange={(e) =>
                        setSelectedCoupons((prev) => ({ ...prev, [cart.cartId]: e.target.value }))
                      }
                      className="bg-gray-950 border border-gray-800 rounded-xl pl-7 pr-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
                    >
                      <option value="">No coupon</option>
                      {activeCoupons.map((c) => (
                        <option key={c._id} value={c.code}>
                          {c.code} ({c.discountType === 'percent' ? `${c.discountValue}%` : `$${c.discountValue}`})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <button
                  type="button"
                  disabled={isSending && activeCartId === cart.cartId}
                  onClick={() => handleRecover(cart)}
                  className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  {isSending && activeCartId === cart.cartId ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>Send Recovery</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
