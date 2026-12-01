import React, { useState } from 'react';
import {
  ShoppingBag,
  Truck,
  CheckCircle2,
  Bell,
  Search,
  ChevronDown,
  DollarSign,
  Package,
  MapPin,
  User,
  Clock,
  ExternalLink,
  Eye,
  X,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
import {
  useGetOrdersQuery,
  useFulfillOrderMutation,
  useNotifyOrderMutation,
  useRefundOrderMutation,
} from '../store/features/adminApi';

const PaymentOrders = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: orders, isLoading, error } = useGetOrdersQuery({
    status: statusFilter,
    search: searchTerm,
  });

  const [fulfillOrder, { isLoading: isFulfilling }] = useFulfillOrderMutation();
  const [notifyOrder, { isLoading: isNotifying }] = useNotifyOrderMutation();
  const [refundOrder, { isLoading: isRefunding }] = useRefundOrderMutation();

  const [activeOrderForTracking, setActiveOrderForTracking] = useState(null);
  const [trackingNumberInput, setTrackingNumberInput] = useState('');
  const [carrierInput, setCarrierInput] = useState('USPS');

  const [orderToDeliver, setOrderToDeliver] = useState(null);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [orderToRefund, setOrderToRefund] = useState(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const handleMarkShipped = (order) => {
    setActiveOrderForTracking(order);
    setTrackingNumberInput(order.trackingNumber || '');
  };

  const handleConfirmShipped = async (e) => {
    e.preventDefault();
    if (!trackingNumberInput.trim()) {
      toast.error('Tracking number is required for shipped orders.');
      return;
    }
    try {
      await fulfillOrder({
        id: activeOrderForTracking._id,
        status: 'shipped',
        trackingNumber: trackingNumberInput.trim(),
        carrier: carrierInput,
      }).unwrap();
      toast.success('Order marked as shipped!');
      setActiveOrderForTracking(null);
      if (selectedOrderDetails?._id === activeOrderForTracking._id) {
        setSelectedOrderDetails((prev) => ({
          ...prev,
          status: 'shipped',
          trackingNumber: trackingNumberInput.trim(),
          carrier: carrierInput,
        }));
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update order status');
    }
  };

  const confirmDeliver = async () => {
    if (!orderToDeliver) return;
    try {
      await fulfillOrder({
        id: orderToDeliver._id,
        status: 'delivered',
      }).unwrap();
      toast.success(`Order #${orderToDeliver._id.slice(-6).toUpperCase()} marked as delivered!`);
      if (selectedOrderDetails?._id === orderToDeliver._id) {
        setSelectedOrderDetails((prev) => ({ ...prev, status: 'delivered' }));
      }
      setOrderToDeliver(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update order status');
    }
  };

  const confirmCancel = async () => {
    if (!orderToCancel) return;
    try {
      await fulfillOrder({
        id: orderToCancel._id,
        status: 'cancelled',
      }).unwrap();
      toast.success(`Order #${orderToCancel._id.slice(-6).toUpperCase()} cancelled and stock released.`);
      if (selectedOrderDetails?._id === orderToCancel._id) {
        setSelectedOrderDetails((prev) => ({ ...prev, status: 'cancelled' }));
      }
      setOrderToCancel(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to cancel order');
    }
  };

  const confirmRefund = async () => {
    if (!orderToRefund) return;
    try {
      await refundOrder({
        id: orderToRefund._id,
        reason: 'Admin issued refund',
      }).unwrap();
      toast.success(`Order #${orderToRefund._id.slice(-6).toUpperCase()} refunded successfully!`);
      if (selectedOrderDetails?._id === orderToRefund._id) {
        setSelectedOrderDetails((prev) => ({ ...prev, status: 'refunded' }));
      }
      setOrderToRefund(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to refund order');
    }
  };

  const handleSendPush = async (order) => {
    try {
      await notifyOrder(order._id).unwrap();
      toast.success('Customer notification sent successfully!');
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to send notification');
    }
  };

  const handleCopyTracking = (tracking) => {
    if (!tracking) return;
    navigator.clipboard?.writeText(tracking);
    setCopiedTracking(true);
    toast.info('Tracking number copied to clipboard');
    setTimeout(() => setCopiedTracking(false), 2000);
  };

  const orderList = Array.isArray(orders) ? orders : [];

  const filteredOrders = orderList.filter((ord) => {
    const matchesSearch = searchTerm
      ? ord._id.toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(ord.user?.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(ord.user?.username || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(ord.trackingNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        String(ord.addressSnapshot?.city || '').toLowerCase().includes(searchTerm.toLowerCase())
      : true;
    const matchesStatus = statusFilter === 'all' ? true : ord.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // KPI Metrics
  const paidOrdersCount = orderList.filter((o) => o.status === 'paid').length;
  const shippedOrdersCount = orderList.filter((o) => o.status === 'shipped').length;
  const deliveredOrdersCount = orderList.filter((o) => o.status === 'delivered').length;
  const totalRevenue = orderList
    .filter((o) => ['paid', 'shipped', 'delivered'].includes(o.status))
    .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  const getStatusBadge = (status) => {
    switch (status) {
      case 'paid':
        return 'bg-blue-950/40 text-blue-300 border-blue-800/60';
      case 'shipped':
        return 'bg-amber-950/40 text-amber-300 border-amber-800/60';
      case 'delivered':
        return 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60';
      case 'cancelled':
        return 'bg-rose-950/40 text-rose-300 border-rose-800/60';
      default:
        return 'bg-gray-800 text-gray-400 border-gray-700';
    }
  };

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 lg:p-8 font-inter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white">Orders & Fulfillment</h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FF725E]/10 border border-[#FF725E]/30 text-[#FF725E]">
              Merchandise Logistics
            </span>
          </div>
          <p className="text-gray-400 text-sm">
            Track merchandise orders, customer shipping addresses, courier tracking, and fulfillment dispatches.
          </p>
        </div>
      </div>

      {/* KPI Stats Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">Awaiting Shipment</p>
            <p className="text-xl font-bold font-lexend text-blue-300">{paidOrdersCount}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">In-Transit / Shipped</p>
            <p className="text-xl font-bold font-lexend text-amber-300">{shippedOrdersCount}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">Delivered Orders</p>
            <p className="text-xl font-bold font-lexend text-emerald-300">{deliveredOrdersCount}</p>
          </div>
        </div>

        <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E]">
            <DollarSign className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-gray-400 font-medium">Total Paid Revenue</p>
            <p className="text-xl font-bold font-lexend text-white">${totalRevenue.toFixed(2)}</p>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between mb-6 gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search by Order ID, customer email, tracking, city..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="bg-gray-900/90 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] w-full text-sm transition-colors"
          />
        </div>

        <div className="relative">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="bg-gray-900/90 border border-gray-800 rounded-xl px-4 py-2.5 pr-10 text-white text-xs font-medium focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
          >
            <option value="all">All Fulfillment Statuses</option>
            <option value="paid">Paid (Awaiting Shipment)</option>
            <option value="shipped">Shipped (In-Transit)</option>
            <option value="delivered">Delivered</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <ChevronDown className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Orders Table */}
      {isLoading ? (
        <div className="p-16 text-center"><Loader /></div>
      ) : error ? (
        <div className="p-6 bg-rose-950/20 border border-rose-800/40 rounded-2xl text-rose-300 text-sm flex items-center gap-3">
          <AlertCircle className="w-5 h-5 text-rose-400 flex-shrink-0" />
          <span>Failed to load orders: {error.data?.message || error.message || 'Error'}</span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-16 text-center text-gray-400 bg-gray-900/40 rounded-2xl border border-gray-800/80">
          <Package className="w-12 h-12 text-gray-600 mx-auto mb-3" />
          <h3 className="text-base font-semibold text-white">No merchandise orders found</h3>
          <p className="text-xs text-gray-400 mt-1 max-w-sm mx-auto">
            {searchTerm || statusFilter !== 'all'
              ? 'Try adjusting your search criteria or status filter.'
              : 'When fans purchase merchandise through Music Collision Radio, their orders will appear here for shipping fulfillment.'}
          </p>
        </div>
      ) : (
        <div className="bg-gray-950/80 rounded-2xl overflow-hidden border border-gray-800/80 shadow-2xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-900/80 border-b border-gray-800 text-xs font-semibold uppercase tracking-wider text-gray-400">
                <tr>
                  <th className="py-3.5 px-4">Order ID & Date</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Amount</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Tracking Number</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-800/60">
                {filteredOrders.map((ord) => {
                  const itemCount = ord.items?.reduce((acc, it) => acc + (it.quantity || 1), 0) || 0;
                  const firstItem = ord.items?.[0];

                  return (
                    <tr
                      key={ord._id}
                      onClick={() => setSelectedOrderDetails(ord)}
                      className="hover:bg-gray-900/40 transition-colors cursor-pointer"
                    >
                      {/* Order ID & Date */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-white text-xs font-bold">
                          #{ord._id.slice(-8).toUpperCase()}
                        </div>
                        <div className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                          <Clock className="w-3 h-3 text-gray-500" />
                          <span>{ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : 'N/A'}</span>
                        </div>
                      </td>

                      {/* Customer Info */}
                      <td className="py-3.5 px-4">
                        <div className="text-xs font-medium text-gray-200 truncate max-w-[140px]">
                          {ord.user?.username || ord.addressSnapshot?.street || 'Customer'}
                        </div>
                        <div className="text-[11px] text-gray-400 truncate max-w-[140px]">
                          {ord.user?.email || ord.addressSnapshot?.city || ''}
                        </div>
                      </td>

                      {/* Items Ordered */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-900 border border-gray-800 text-gray-300">
                            {itemCount} {itemCount === 1 ? 'item' : 'items'}
                          </span>
                          <span className="text-xs text-gray-400 truncate max-w-[150px]">
                            {firstItem?.title || firstItem?.product?.name || 'Merchandise'}
                          </span>
                        </div>
                      </td>

                      {/* Total Amount */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-sm">
                          ${ord.totalAmount?.toFixed(2) || '0.00'}
                        </div>
                        <div className="text-[10px] text-gray-500">
                          Ship: ${((ord.shippingCents || 0) / 100).toFixed(2)}
                        </div>
                      </td>

                      {/* Fulfillment Status */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusBadge(
                            ord.status
                          )}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              ord.status === 'delivered'
                                ? 'bg-emerald-400'
                                : ord.status === 'shipped'
                                ? 'bg-amber-400'
                                : ord.status === 'paid'
                                ? 'bg-blue-400'
                                : 'bg-gray-400'
                            }`}
                          />
                          {ord.status}
                        </span>
                      </td>

                      {/* Tracking Number */}
                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        {ord.trackingNumber ? (
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-xs text-gray-300 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                              {ord.trackingNumber}
                            </span>
                            <button
                              onClick={() => handleCopyTracking(ord.trackingNumber)}
                              className="p-1 hover:text-white text-gray-400 transition-colors"
                              title="Copy Tracking Number"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-500 italic">Unassigned</span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedOrderDetails(ord)}
                            className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white transition-colors"
                            title="Inspect Order Details"
                          >
                            <Eye className="w-3.5 h-3.5 text-gray-300" />
                          </button>

                          {ord.status === 'paid' && (
                            <button
                              onClick={() => handleMarkShipped(ord)}
                              className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors"
                            >
                              <Truck className="w-3.5 h-3.5" />
                              <span>Ship</span>
                            </button>
                          )}

                          {ord.status === 'shipped' && (
                            <>
                              <button
                                onClick={() => setOrderToDeliver(ord)}
                                className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Deliver</span>
                              </button>
                              <button
                                onClick={() => handleSendPush(ord)}
                                disabled={isNotifying}
                                title="Send Tracking Push Notification"
                                className="p-1.5 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 hover:text-white rounded-lg text-xs"
                              >
                                <Bell className="w-3.5 h-3.5 text-[#FF725E]" />
                              </button>
                            </>
                          )}

                          {ord.status === 'delivered' && (
                            <button
                              onClick={() => handleSendPush(ord)}
                              disabled={isNotifying}
                              className="px-2.5 py-1 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-gray-300 rounded-lg text-xs flex items-center gap-1"
                            >
                              <Bell className="w-3 h-3 text-[#FF725E]" />
                              <span>Notify</span>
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
        </div>
      )}

      {/* Comprehensive Order Details Inspection Modal */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 sm:p-8 w-full max-w-2xl my-8 shadow-2xl relative">
            <button
              onClick={() => setSelectedOrderDetails(null)}
              className="absolute top-5 right-5 p-1 text-gray-400 hover:text-white rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-800">
              <div className="w-10 h-10 rounded-xl bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E]">
                <Package className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold font-lexend text-white">
                    Order #{selectedOrderDetails._id.slice(-8).toUpperCase()}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize border ${getStatusBadge(
                      selectedOrderDetails.status
                    )}`}
                  >
                    {selectedOrderDetails.status}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Placed on {new Date(selectedOrderDetails.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-6 text-sm">
              {/* Customer & Delivery Address Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Customer Card */}
                <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80">
                  <div className="flex items-center gap-2 mb-2 text-[#FF725E] font-semibold text-xs uppercase tracking-wider">
                    <User className="w-4 h-4" />
                    <span>Customer Details</span>
                  </div>
                  <p className="text-white font-medium">{selectedOrderDetails.user?.username || 'Customer'}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{selectedOrderDetails.user?.email || 'N/A'}</p>
                  {selectedOrderDetails.addressSnapshot?.phoneNumber && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Phone: {selectedOrderDetails.addressSnapshot.phoneNumber}
                    </p>
                  )}
                </div>

                {/* Shipping Address Card */}
                <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80">
                  <div className="flex items-center gap-2 mb-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
                    <MapPin className="w-4 h-4" />
                    <span>Shipping Destination</span>
                  </div>
                  {selectedOrderDetails.addressSnapshot ? (
                    <div className="text-xs text-gray-300 space-y-0.5">
                      <p className="font-semibold text-white">{selectedOrderDetails.addressSnapshot.street}</p>
                      {selectedOrderDetails.addressSnapshot.street2 && (
                        <p>{selectedOrderDetails.addressSnapshot.street2}</p>
                      )}
                      <p>
                        {selectedOrderDetails.addressSnapshot.city}, {selectedOrderDetails.addressSnapshot.state}{' '}
                        {selectedOrderDetails.addressSnapshot.postalCode}
                      </p>
                      <p className="text-gray-400">{selectedOrderDetails.addressSnapshot.country || 'USA'}</p>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">No address snapshot attached.</p>
                  )}
                </div>
              </div>

              {/* Line Items List */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-3">
                  Purchased Items ({selectedOrderDetails.items?.length || 0})
                </h4>
                <div className="divide-y divide-gray-800/60 border border-gray-800/80 rounded-xl overflow-hidden bg-gray-900/40">
                  {selectedOrderDetails.items?.map((item, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-lg bg-gray-900 border border-gray-800 overflow-hidden flex-shrink-0 flex items-center justify-center">
                          {item.product?.images?.[0] ? (
                            <img
                              src={item.product.images[0]}
                              alt={item.title || item.product.name}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <Package className="w-4 h-4 text-[#FF725E]" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-white text-xs truncate">
                            {item.title || item.product?.name || 'Merchandise Item'}
                          </p>
                          <p className="text-[11px] text-gray-400">
                            Qty: <span className="text-white font-semibold">{item.quantity}</span> × $
                            {item.unitPriceCents
                              ? (item.unitPriceCents / 100).toFixed(2)
                              : item.product?.price?.toFixed(2) || '0.00'}
                          </p>
                        </div>
                      </div>

                      <div className="text-right">
                        <span className="font-bold text-white text-xs">
                          $
                          {(
                            (item.quantity || 1) *
                            (item.unitPriceCents ? item.unitPriceCents / 100 : item.product?.price || 0)
                          ).toFixed(2)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80 space-y-2 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span className="text-gray-200">
                    ${((selectedOrderDetails.subtotalCents || 0) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Shipping Flat Rate</span>
                  <span className="text-gray-200">
                    ${((selectedOrderDetails.shippingCents || 0) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-gray-400">
                  <span>Sales Tax</span>
                  <span className="text-gray-200">
                    ${((selectedOrderDetails.taxCents || 0) / 100).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-gray-800">
                  <span>Total Paid (USD)</span>
                  <span className="text-[#FF725E]">${selectedOrderDetails.totalAmount?.toFixed(2)}</span>
                </div>
              </div>

              {/* Tracking Information Box */}
              {selectedOrderDetails.trackingNumber && (
                <div className="p-3.5 rounded-xl bg-gray-900/80 border border-gray-800 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] text-gray-400 uppercase font-semibold">Courier Tracking Number</p>
                    <p className="font-mono text-sm font-bold text-white mt-0.5">
                      {selectedOrderDetails.trackingNumber}
                    </p>
                  </div>
                  <button
                    onClick={() => handleCopyTracking(selectedOrderDetails.trackingNumber)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white transition-colors"
                  >
                    {copiedTracking ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedTracking ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-800">
                <div>
                  {['pending', 'paid'].includes(selectedOrderDetails.status) && (
                    <button
                      onClick={() => {
                        setOrderToCancel(selectedOrderDetails);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/40 text-rose-300 text-xs font-semibold transition-colors"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {selectedOrderDetails.status === 'paid' && (
                    <button
                      onClick={() => handleMarkShipped(selectedOrderDetails)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Fulfill & Mark Shipped</span>
                    </button>
                  )}

                  {selectedOrderDetails.status === 'shipped' && (
                    <button
                      onClick={() => setOrderToDeliver(selectedOrderDetails)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm Delivery</span>
                    </button>
                  )}

                  {['paid', 'shipped', 'delivered'].includes(selectedOrderDetails.status) && (
                    <button
                      onClick={() => setOrderToRefund(selectedOrderDetails)}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-md"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>Issue Refund</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleSendPush(selectedOrderDetails)}
                    disabled={isNotifying}
                    className="px-4 py-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Bell className="w-3.5 h-3.5 text-[#FF725E]" />
                    <span>Send Push Alert</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shipped Tracking Modal */}
      {activeOrderForTracking && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold font-lexend text-white mb-2">Mark Order as Shipped</h2>
            <p className="text-xs text-gray-400 mb-5">
              Enter the package tracking number assigned by your logistics courier (FedEx, UPS, USPS, DHL) to notify
              the customer.
            </p>
            <form onSubmit={handleConfirmShipped} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Logistics Courier / Carrier</label>
                <select
                  value={carrierInput}
                  onChange={(e) => setCarrierInput(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                >
                  <option value="USPS">USPS (United States Postal Service)</option>
                  <option value="FedEx">FedEx</option>
                  <option value="UPS">UPS</option>
                  <option value="DHL">DHL Express</option>
                  <option value="Other">Other Courier</option>
                </select>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">Tracking Number *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 1Z9999999999999999 or 9400100000000000000000"
                  value={trackingNumberInput}
                  onChange={(e) => setTrackingNumberInput(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setActiveOrderForTracking(null)}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isFulfilling}
                  className="px-5 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold shadow-lg shadow-[#FF725E]/20"
                >
                  {isFulfilling ? 'Saving...' : 'Confirm Shipment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Delivered Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(orderToDeliver)}
        onClose={() => !isFulfilling && setOrderToDeliver(null)}
        onConfirm={confirmDeliver}
        title="Mark Order as Delivered"
        itemName={orderToDeliver ? `Order #${orderToDeliver._id.slice(-6).toUpperCase()}` : ''}
        message="Are you sure you want to mark this customer order as delivered? This will update the logistics status and notify the customer."
        confirmText="Confirm Delivered"
        cancelText="Cancel"
        variant="info"
        isLoading={isFulfilling}
      />

      {/* Cancel Order Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(orderToCancel)}
        onClose={() => !isFulfilling && setOrderToCancel(null)}
        onConfirm={confirmCancel}
        title="Cancel Merchandise Order"
        itemName={orderToCancel ? `Order #${orderToCancel._id.slice(-6).toUpperCase()}` : ''}
        message="Are you sure you want to cancel this order? This will release reserved merchandise stock back into inventory."
        confirmText="Cancel Order"
        cancelText="Keep Order"
        variant="danger"
        isLoading={isFulfilling}
      />

      {/* Refund Order Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(orderToRefund)}
        onClose={() => !isRefunding && setOrderToRefund(null)}
        onConfirm={confirmRefund}
        title="Issue Full Order Refund"
        itemName={orderToRefund ? `Order #${orderToRefund._id.slice(-6).toUpperCase()}` : ''}
        message="Are you sure you want to issue a full refund for this order? This will process the payment refund on Stripe, restock inventory, and notify the customer."
        confirmText="Issue Refund"
        cancelText="Cancel"
        variant="danger"
        isLoading={isRefunding}
      />
    </div>
  );
};

export default PaymentOrders;
