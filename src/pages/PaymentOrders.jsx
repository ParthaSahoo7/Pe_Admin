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
  Plug,
  Navigation,
  Box,
  Sliders,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
import CourierIntegrationsPanel from '../components/CourierIntegrationsPanel';
import ShippingTaxSettingsPanel from '../components/ShippingTaxSettingsPanel';
import {
  useGetOrdersQuery,
  useFulfillOrderMutation,
  useAddOrderTrackingEventMutation,
  useDispatchOrderCourierMutation,
  useGetCouriersQuery,
  useNotifyOrderMutation,
  useRefundOrderMutation,
} from '../store/features/adminApi';

const STATUS_BADGE_MAP = {
  pending: 'bg-gray-800/70 text-gray-300 border-gray-700',
  paid: 'bg-blue-950/40 text-blue-300 border-blue-800/60',
  processing: 'bg-indigo-950/40 text-indigo-300 border-indigo-800/60',
  shipped: 'bg-amber-950/40 text-amber-300 border-amber-800/60',
  out_for_delivery: 'bg-orange-950/40 text-orange-300 border-orange-800/60',
  delivered: 'bg-emerald-950/40 text-emerald-300 border-emerald-800/60',
  cancelled: 'bg-rose-950/40 text-rose-300 border-rose-800/60',
  refunded: 'bg-purple-950/40 text-purple-300 border-purple-800/60',
};

const STATUS_LABEL_MAP = {
  pending: 'Pending Payment',
  paid: 'Paid · Ready',
  processing: 'Packing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
};

const PaymentOrders = () => {
  const [activeTab, setActiveTab] = useState('orders');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const { data: orders, isLoading, error } = useGetOrdersQuery({
    status: statusFilter,
    search: searchTerm,
  });
  const { data: couriers = [] } = useGetCouriersQuery();

  const [fulfillOrder, { isLoading: isFulfilling }] = useFulfillOrderMutation();
  const [dispatchCourier, { isLoading: isDispatching }] = useDispatchOrderCourierMutation();
  const [addTrackingEvent, { isLoading: isAddingEvent }] = useAddOrderTrackingEventMutation();
  const [notifyOrder, { isLoading: isNotifying }] = useNotifyOrderMutation();
  const [refundOrder, { isLoading: isRefunding }] = useRefundOrderMutation();

  // Dispatch / Ship Modal State
  const [dispatchOrder, setDispatchOrder] = useState(null);
  const [selectedProviderKey, setSelectedProviderKey] = useState('manual');
  const [trackingNumberInput, setTrackingNumberInput] = useState('');
  const [carrierInput, setCarrierInput] = useState('USPS');
  const [trackingUrlInput, setTrackingUrlInput] = useState('');
  const [estimatedDeliveryInput, setEstimatedDeliveryInput] = useState('');
  const [dispatchNoteInput, setDispatchNoteInput] = useState('');

  // Checkpoint Modal State
  const [checkpointOrder, setCheckpointOrder] = useState(null);
  const [checkpointForm, setCheckpointForm] = useState({
    title: '',
    location: '',
    description: '',
    status: '',
  });

  const [orderToDeliver, setOrderToDeliver] = useState(null);
  const [orderToCancel, setOrderToCancel] = useState(null);
  const [orderToRefund, setOrderToRefund] = useState(null);
  const [selectedOrderDetails, setSelectedOrderDetails] = useState(null);
  const [copiedTracking, setCopiedTracking] = useState(false);

  const enabledCouriers = couriers.filter((c) => c.isEnabled);
  const defaultCourier =
    enabledCouriers.find((c) => c.isDefault) || enabledCouriers[0] || { providerKey: 'manual' };

  const openDispatchModal = (order) => {
    setDispatchOrder(order);
    const providerKey = order.courierProvider || defaultCourier.providerKey || 'manual';
    const providerObj = enabledCouriers.find((c) => c.providerKey === providerKey) || defaultCourier;
    setSelectedProviderKey(providerObj.providerKey || 'manual');
    setCarrierInput(order.carrier || providerObj.config?.defaultCarrier || 'USPS');
    setTrackingNumberInput(order.trackingNumber || '');
    setTrackingUrlInput(order.trackingUrl || '');
    setEstimatedDeliveryInput(
      order.estimatedDeliveryAt
        ? new Date(order.estimatedDeliveryAt).toISOString().slice(0, 10)
        : ''
    );
    setDispatchNoteInput('');
  };

  const handleConfirmDispatch = async (e) => {
    e.preventDefault();
    if (!dispatchOrder) return;
    if (selectedProviderKey === 'manual' && !trackingNumberInput.trim()) {
      toast.error('Tracking number is required for Manual Dispatch.');
      return;
    }
    try {
      const updated = await dispatchCourier({
        id: dispatchOrder._id,
        providerKey: selectedProviderKey,
        carrier: carrierInput.trim(),
        trackingNumber: trackingNumberInput.trim(),
        trackingUrl: trackingUrlInput.trim() || undefined,
        estimatedDeliveryAt: estimatedDeliveryInput || undefined,
        note: dispatchNoteInput.trim() || undefined,
      }).unwrap();
      toast.success('Order dispatched & customer notified!');
      setDispatchOrder(null);
      if (selectedOrderDetails?._id === dispatchOrder._id && updated) {
        setSelectedOrderDetails(updated);
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to dispatch order');
    }
  };

  const handleStatusStep = async (order, nextStatus, statusNote = '') => {
    try {
      const updated = await fulfillOrder({
        id: order._id,
        status: nextStatus,
        ...(statusNote ? { statusNote } : {}),
      }).unwrap();
      toast.success(`Order marked as ${STATUS_LABEL_MAP[nextStatus] || nextStatus}.`);
      if (selectedOrderDetails?._id === order._id && updated) {
        setSelectedOrderDetails(updated);
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update order status');
    }
  };

  const openCheckpointModal = (order) => {
    setCheckpointOrder(order);
    setCheckpointForm({
      title: '',
      location: '',
      description: '',
      status: order.status || 'shipped',
    });
  };

  const handleSubmitCheckpoint = async (e) => {
    e.preventDefault();
    if (!checkpointOrder || !checkpointForm.title.trim()) {
      toast.error('Checkpoint title is required.');
      return;
    }
    try {
      const updated = await addTrackingEvent({
        id: checkpointOrder._id,
        title: checkpointForm.title.trim(),
        location: checkpointForm.location.trim(),
        description: checkpointForm.description.trim(),
        status: checkpointForm.status || undefined,
      }).unwrap();
      toast.success('Tracking update added.');
      setCheckpointOrder(null);
      if (selectedOrderDetails?._id === checkpointOrder._id && updated) {
        setSelectedOrderDetails(updated);
      }
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to add tracking checkpoint');
    }
  };

  const confirmDeliver = async () => {
    if (!orderToDeliver) return;
    await handleStatusStep(orderToDeliver, 'delivered');
    setOrderToDeliver(null);
  };

  const confirmCancel = async () => {
    if (!orderToCancel) return;
    await handleStatusStep(orderToCancel, 'cancelled');
    setOrderToCancel(null);
  };

  const confirmRefund = async () => {
    if (!orderToRefund) return;
    try {
      const updated = await refundOrder({
        id: orderToRefund._id,
        reason: 'Admin issued refund',
      }).unwrap();
      toast.success(`Order #${orderToRefund._id.slice(-6).toUpperCase()} refunded!`);
      if (selectedOrderDetails?._id === orderToRefund._id && updated) {
        setSelectedOrderDetails(updated);
      }
      setOrderToRefund(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to refund order');
    }
  };

  const handleSendPush = async (order) => {
    try {
      await notifyOrder(order._id).unwrap();
      toast.success('Customer notification sent!');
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

  const readyToPackCount = orderList.filter((o) => ['paid', 'processing'].includes(o.status)).length;
  const inTransitCount = orderList.filter((o) => ['shipped', 'out_for_delivery'].includes(o.status)).length;
  const deliveredCount = orderList.filter((o) => o.status === 'delivered').length;
  const totalRevenue = orderList
    .filter((o) => ['paid', 'processing', 'shipped', 'out_for_delivery', 'delivered', 'completed'].includes(o.status))
    .reduce((acc, o) => acc + (o.totalAmount || 0), 0);

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 lg:p-8 font-inter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white">
              Orders & Fulfillment
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FF725E]/10 border border-[#FF725E]/30 text-[#FF725E]">
              {defaultCourier.displayName || 'Manual Dispatch'}
            </span>
          </div>
          <p className="text-gray-400 text-sm">
            Pack orders, dispatch via manual carriers or connected couriers, manage tracking timelines, and configure logistics integrations.
          </p>
        </div>

        {/* Section Tabs */}
        <div className="flex items-center gap-2 bg-gray-900/90 p-1 rounded-xl border border-gray-800 self-start">
          <button
            onClick={() => setActiveTab('orders')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'orders'
                ? 'bg-[#FF725E] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Orders ({orderList.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('couriers')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'couriers'
                ? 'bg-[#FF725E] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Plug className="w-3.5 h-3.5" />
            <span>Courier Integrations</span>
          </button>
          <button
            onClick={() => setActiveTab('settings')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              activeTab === 'settings'
                ? 'bg-[#FF725E] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Shipping & Tax</span>
          </button>
        </div>
      </div>

      {activeTab === 'couriers' ? (
        <CourierIntegrationsPanel />
      ) : activeTab === 'settings' ? (
        <ShippingTaxSettingsPanel />
      ) : (
        <>
          {/* KPI Stats Bar */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Paid / Packing</p>
                <p className="text-xl font-bold font-lexend text-blue-300">{readyToPackCount}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
                <Truck className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">In-Transit</p>
                <p className="text-xl font-bold font-lexend text-amber-300">{inTransitCount}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Delivered Orders</p>
                <p className="text-xl font-bold font-lexend text-emerald-300">{deliveredCount}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E]">
                <DollarSign className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-gray-400 font-medium">Paid Revenue</p>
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
                <option value="paid">Paid (Ready to Pack)</option>
                <option value="processing">Packing / Processing</option>
                <option value="shipped">Shipped (In-Transit)</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered</option>
                <option value="pending">Pending Payment</option>
                <option value="cancelled">Cancelled</option>
                <option value="refunded">Refunded</option>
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
                  : 'When fans purchase merchandise in Music Collision Radio, their orders will appear here for packing and dispatch.'}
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
                      <th className="py-3.5 px-4">Tracking</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-800/60">
                    {filteredOrders.map((ord) => {
                      const itemCount =
                        ord.items?.reduce((acc, it) => acc + (it.quantity || 1), 0) || 0;
                      const firstItem = ord.items?.[0];

                      return (
                        <tr
                          key={ord._id}
                          onClick={() => setSelectedOrderDetails(ord)}
                          className="hover:bg-gray-900/40 transition-colors cursor-pointer"
                        >
                          <td className="py-3.5 px-4">
                            <div className="font-mono text-white text-xs font-bold">
                              #{ord._id.slice(-8).toUpperCase()}
                            </div>
                            <div className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                              <Clock className="w-3 h-3 text-gray-500" />
                              <span>
                                {ord.createdAt ? new Date(ord.createdAt).toLocaleDateString() : 'N/A'}
                              </span>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="text-xs font-medium text-gray-200 truncate max-w-[140px]">
                              {ord.addressSnapshot?.name || ord.user?.username || 'Customer'}
                            </div>
                            <div className="text-[11px] text-gray-400 truncate max-w-[140px]">
                              {ord.user?.email || ord.addressSnapshot?.city || ''}
                            </div>
                          </td>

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

                          <td className="py-3.5 px-4">
                            <div className="font-bold text-white text-sm">
                              ${ord.totalAmount?.toFixed(2) || '0.00'}
                            </div>
                            <div className="text-[10px] text-gray-500">
                              Ship: ${((ord.shippingCents || 0) / 100).toFixed(2)}
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                                STATUS_BADGE_MAP[ord.status] || STATUS_BADGE_MAP.pending
                              }`}
                            >
                              {STATUS_LABEL_MAP[ord.status] || ord.status}
                            </span>
                          </td>

                          <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                            {ord.trackingNumber ? (
                              <div className="flex items-center gap-1.5">
                                <span className="font-mono text-xs text-gray-300 bg-gray-900 px-2 py-0.5 rounded border border-gray-800">
                                  {ord.carrier ? `${ord.carrier}: ` : ''}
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
                                  onClick={() => handleStatusStep(ord, 'processing')}
                                  disabled={isFulfilling}
                                  className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                                >
                                  <Box className="w-3.5 h-3.5" />
                                  <span>Pack</span>
                                </button>
                              )}

                              {['paid', 'processing'].includes(ord.status) && (
                                <button
                                  onClick={() => openDispatchModal(ord)}
                                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-md"
                                >
                                  <Truck className="w-3.5 h-3.5" />
                                  <span>Dispatch</span>
                                </button>
                              )}

                              {['shipped', 'out_for_delivery'].includes(ord.status) && (
                                <>
                                  <button
                                    onClick={() => openCheckpointModal(ord)}
                                    className="px-2.5 py-1 bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 rounded-lg text-xs font-medium flex items-center gap-1"
                                    title="Add Tracking Checkpoint"
                                  >
                                    <Navigation className="w-3 h-3 text-[#FF725E]" />
                                    <span>Update</span>
                                  </button>
                                  {ord.status === 'shipped' && (
                                    <button
                                      onClick={() => handleStatusStep(ord, 'out_for_delivery')}
                                      className="px-2.5 py-1 bg-orange-600 hover:bg-orange-500 text-white rounded-lg text-xs font-semibold"
                                    >
                                      Out
                                    </button>
                                  )}
                                  <button
                                    onClick={() => setOrderToDeliver(ord)}
                                    className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Deliver</span>
                                  </button>
                                </>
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
        </>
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
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-lg font-bold font-lexend text-white">
                    Order #{selectedOrderDetails._id.slice(-8).toUpperCase()}
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                      STATUS_BADGE_MAP[selectedOrderDetails.status] || STATUS_BADGE_MAP.pending
                    }`}
                  >
                    {STATUS_LABEL_MAP[selectedOrderDetails.status] || selectedOrderDetails.status}
                  </span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5">
                  Placed on {new Date(selectedOrderDetails.createdAt).toLocaleString()}
                </p>
              </div>
            </div>

            <div className="space-y-5 text-sm">
              {/* Customer & Delivery Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80">
                  <div className="flex items-center gap-2 mb-2 text-[#FF725E] font-semibold text-xs uppercase tracking-wider">
                    <User className="w-4 h-4" />
                    <span>Customer Details</span>
                  </div>
                  <p className="text-white font-medium">
                    {selectedOrderDetails.addressSnapshot?.name ||
                      selectedOrderDetails.user?.username ||
                      'Customer'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {selectedOrderDetails.user?.email || 'N/A'}
                  </p>
                  {selectedOrderDetails.addressSnapshot?.phoneNumber && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Phone: {selectedOrderDetails.addressSnapshot.phoneNumber}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80">
                  <div className="flex items-center gap-2 mb-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
                    <MapPin className="w-4 h-4" />
                    <span>Shipping Destination</span>
                  </div>
                  {selectedOrderDetails.addressSnapshot ? (
                    <div className="text-xs text-gray-300 space-y-0.5">
                      <p className="font-semibold text-white">
                        {selectedOrderDetails.addressSnapshot.street}
                      </p>
                      {selectedOrderDetails.addressSnapshot.street2 && (
                        <p>{selectedOrderDetails.addressSnapshot.street2}</p>
                      )}
                      <p>
                        {selectedOrderDetails.addressSnapshot.city},{' '}
                        {selectedOrderDetails.addressSnapshot.state}{' '}
                        {selectedOrderDetails.addressSnapshot.postalCode}
                      </p>
                      <p className="text-gray-400">
                        {selectedOrderDetails.addressSnapshot.country || 'USA'}
                      </p>
                    </div>
                  ) : (
                    <p className="text-xs text-gray-500 italic">No address snapshot attached.</p>
                  )}
                </div>
              </div>

              {/* Line Items */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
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
                            {(item.size || item.color) && (
                              <span className="ml-2 text-gray-300">
                                ({[item.size, item.color].filter(Boolean).join(' · ')})
                              </span>
                            )}
                          </p>
                        </div>
                      </div>
                      <span className="font-bold text-white text-xs">
                        $
                        {(
                          (item.quantity || 1) *
                          (item.unitPriceCents ? item.unitPriceCents / 100 : item.product?.price || 0)
                        ).toFixed(2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Price Breakdown */}
              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80 space-y-1.5 text-xs">
                <div className="flex justify-between text-gray-400">
                  <span>Subtotal</span>
                  <span className="text-gray-200">
                    ${((selectedOrderDetails.subtotalCents || 0) / 100).toFixed(2)}
                  </span>
                </div>
                {Boolean(selectedOrderDetails.discountCents) && (
                  <div className="flex justify-between text-emerald-400">
                    <span>
                      Discount{' '}
                      {selectedOrderDetails.couponCode ? `(${selectedOrderDetails.couponCode})` : ''}
                    </span>
                    <span>-${(selectedOrderDetails.discountCents / 100).toFixed(2)}</span>
                  </div>
                )}
                {(selectedOrderDetails.shippingEnabled !== false ||
                  (selectedOrderDetails.shippingCents || 0) > 0) && (
                  <div className="flex justify-between text-gray-400">
                    <span>{selectedOrderDetails.shippingLabel || 'US Standard Shipping'}</span>
                    <span className="text-gray-200">
                      ${((selectedOrderDetails.shippingCents || 0) / 100).toFixed(2)}
                    </span>
                  </div>
                )}
                {(selectedOrderDetails.taxEnabled !== false ||
                  (selectedOrderDetails.taxCents || 0) > 0) && (
                  <div className="flex justify-between text-gray-400">
                    <span>{selectedOrderDetails.taxLabel || 'Estimated Sales Tax'}</span>
                    <span className="text-gray-200">
                      ${((selectedOrderDetails.taxCents || 0) / 100).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold text-white pt-2 border-t border-gray-800">
                  <span>Total (USD)</span>
                  <span className="text-[#FF725E]">${selectedOrderDetails.totalAmount?.toFixed(2)}</span>
                </div>
              </div>

              {/* Tracking Info Box */}
              {(selectedOrderDetails.trackingNumber || selectedOrderDetails.courierProvider) && (
                <div className="p-3.5 rounded-xl bg-gray-900/80 border border-gray-800 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-[11px] text-gray-400 uppercase font-semibold">
                      Logistics ({selectedOrderDetails.courierProvider || 'manual'}) ·{' '}
                      {selectedOrderDetails.carrier || 'Carrier Pending'}
                    </p>
                    {selectedOrderDetails.trackingNumber && (
                      <p className="font-mono text-sm font-bold text-white mt-0.5">
                        {selectedOrderDetails.trackingNumber}
                      </p>
                    )}
                    {selectedOrderDetails.estimatedDeliveryAt && (
                      <p className="text-[11px] text-emerald-400 mt-0.5">
                        ETA: {new Date(selectedOrderDetails.estimatedDeliveryAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedOrderDetails.trackingUrl && (
                      <a
                        href={selectedOrderDetails.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FF725E]/15 border border-[#FF725E]/30 text-xs font-medium text-[#FF725E]"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Track</span>
                      </a>
                    )}
                    {selectedOrderDetails.shippingLabelUrl && (
                      <a
                        href={selectedOrderDetails.shippingLabelUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-800 text-xs font-medium text-white"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Label</span>
                      </a>
                    )}
                    {selectedOrderDetails.trackingNumber && (
                      <button
                        onClick={() => handleCopyTracking(selectedOrderDetails.trackingNumber)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-white"
                      >
                        {copiedTracking ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedTracking ? 'Copied' : 'Copy'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Tracking Timeline */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Shipment & Status Timeline
                  </h4>
                  {['paid', 'processing', 'shipped', 'out_for_delivery'].includes(
                    selectedOrderDetails.status
                  ) && (
                    <button
                      onClick={() => openCheckpointModal(selectedOrderDetails)}
                      className="text-xs font-semibold text-[#FF725E] hover:underline flex items-center gap-1"
                    >
                      <Navigation className="w-3 h-3" />
                      <span>+ Add Checkpoint</span>
                    </button>
                  )}
                </div>
                <div className="p-4 rounded-xl bg-gray-900/50 border border-gray-800/80 space-y-3 max-h-56 overflow-y-auto">
                  {Array.isArray(selectedOrderDetails.trackingEvents) &&
                  selectedOrderDetails.trackingEvents.length > 0 ? (
                    [...selectedOrderDetails.trackingEvents]
                      .reverse()
                      .map((ev, i) => (
                        <div key={ev._id || i} className="flex items-start gap-3">
                          <div className="w-2 h-2 rounded-full bg-[#FF725E] mt-1.5 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-white">{ev.title}</span>
                              <span className="text-[10px] text-gray-500">
                                {ev.timestamp ? new Date(ev.timestamp).toLocaleString() : ''}
                              </span>
                            </div>
                            {ev.location && (
                              <p className="text-[11px] text-amber-300 mt-0.5">{ev.location}</p>
                            )}
                            {ev.description && (
                              <p className="text-[11px] text-gray-400 mt-0.5">{ev.description}</p>
                            )}
                          </div>
                        </div>
                      ))
                  ) : (
                    <p className="text-xs text-gray-500 italic">No timeline checkpoints recorded yet.</p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-gray-800">
                <div>
                  {['pending', 'paid', 'processing'].includes(selectedOrderDetails.status) && (
                    <button
                      onClick={() => setOrderToCancel(selectedOrderDetails)}
                      className="px-3.5 py-2 rounded-xl bg-rose-950/40 hover:bg-rose-900/50 border border-rose-800/40 text-rose-300 text-xs font-semibold"
                    >
                      Cancel Order
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {selectedOrderDetails.status === 'paid' && (
                    <button
                      onClick={() => handleStatusStep(selectedOrderDetails, 'processing')}
                      disabled={isFulfilling}
                      className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Box className="w-3.5 h-3.5" />
                      <span>Start Packing</span>
                    </button>
                  )}

                  {['paid', 'processing'].includes(selectedOrderDetails.status) && (
                    <button
                      onClick={() => openDispatchModal(selectedOrderDetails)}
                      className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>Dispatch / Ship</span>
                    </button>
                  )}

                  {selectedOrderDetails.status === 'shipped' && (
                    <button
                      onClick={() => handleStatusStep(selectedOrderDetails, 'out_for_delivery')}
                      disabled={isFulfilling}
                      className="px-3.5 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded-xl text-xs font-semibold"
                    >
                      Out for Delivery
                    </button>
                  )}

                  {['shipped', 'out_for_delivery'].includes(selectedOrderDetails.status) && (
                    <button
                      onClick={() => setOrderToDeliver(selectedOrderDetails)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Confirm Delivery</span>
                    </button>
                  )}

                  {['paid', 'processing', 'shipped', 'out_for_delivery', 'delivered'].includes(
                    selectedOrderDetails.status
                  ) && (
                    <button
                      onClick={() => setOrderToRefund(selectedOrderDetails)}
                      className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                    >
                      <DollarSign className="w-3.5 h-3.5" />
                      <span>Refund</span>
                    </button>
                  )}

                  {['processing', 'shipped', 'out_for_delivery', 'delivered'].includes(
                    selectedOrderDetails.status
                  ) && (
                    <button
                      onClick={() => handleSendPush(selectedOrderDetails)}
                      disabled={isNotifying}
                      className="px-3.5 py-2 bg-gray-900 hover:bg-gray-800 border border-gray-800 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Bell className="w-3.5 h-3.5 text-[#FF725E]" />
                      <span>Push Alert</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch / Mark Shipped Modal */}
      {dispatchOrder && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4 overflow-y-auto">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 sm:p-8 w-full max-w-md shadow-2xl">
            <h2 className="text-xl font-bold font-lexend text-white mb-1">
              Dispatch Order #{dispatchOrder._id.slice(-6).toUpperCase()}
            </h2>
            <p className="text-xs text-gray-400 mb-5">
              Choose manual fulfillment or any active courier integration configured in Courier Integrations.
            </p>
            <form onSubmit={handleConfirmDispatch} className="space-y-4">
              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                  Courier Adapter / Provider
                </label>
                <select
                  value={selectedProviderKey}
                  onChange={(e) => {
                    const key = e.target.value;
                    setSelectedProviderKey(key);
                    const found = enabledCouriers.find((c) => c.providerKey === key);
                    if (found?.config?.defaultCarrier) {
                      setCarrierInput(found.config.defaultCarrier);
                    }
                  }}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                >
                  {enabledCouriers.length > 0 ? (
                    enabledCouriers.map((c) => (
                      <option key={c.providerKey} value={c.providerKey}>
                        {c.displayName} {c.isDefault ? '(Default)' : ''}
                      </option>
                    ))
                  ) : (
                    <option value="manual">Manual Dispatch</option>
                  )}
                </select>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                  Carrier Name
                </label>
                <input
                  type="text"
                  placeholder="USPS, FedEx, UPS, DHL, Local..."
                  value={carrierInput}
                  onChange={(e) => setCarrierInput(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                  Tracking Number {selectedProviderKey === 'manual' ? '*' : '(optional if returned by API)'}
                </label>
                <input
                  type="text"
                  required={selectedProviderKey === 'manual'}
                  placeholder="e.g. 9400100000000000000000"
                  value={trackingNumberInput}
                  onChange={(e) => setTrackingNumberInput(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono text-sm focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                    Estimated Delivery
                  </label>
                  <input
                    type="date"
                    value={estimatedDeliveryInput}
                    onChange={(e) => setEstimatedDeliveryInput(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
                <div>
                  <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                    Tracking URL (Optional)
                  </label>
                  <input
                    type="url"
                    placeholder="Auto-built if blank"
                    value={trackingUrlInput}
                    onChange={(e) => setTrackingUrlInput(e.target.value)}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3 py-2 text-white text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-gray-300 text-xs mb-1.5 font-medium">
                  Customer Dispatch Note
                </label>
                <input
                  type="text"
                  placeholder="e.g. Handed over to warehouse pickup"
                  value={dispatchNoteInput}
                  onChange={(e) => setDispatchNoteInput(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs"
                />
              </div>

              <div className="flex justify-end gap-3 mt-6 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setDispatchOrder(null)}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 rounded-xl text-xs font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isDispatching}
                  className="px-5 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold shadow-lg shadow-[#FF725E]/20"
                >
                  {isDispatching ? 'Dispatching...' : 'Confirm Dispatch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Tracking Checkpoint Modal */}
      {checkpointOrder && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 w-full max-w-md shadow-2xl">
            <h2 className="text-lg font-bold font-lexend text-white mb-1">
              Add Tracking Checkpoint
            </h2>
            <p className="text-xs text-gray-400 mb-4">
              Update transit location and status visible read-only to the customer.
            </p>
            <form onSubmit={handleSubmitCheckpoint} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs text-gray-300 mb-1">Event Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Arrived at Newark Distribution Hub"
                  value={checkpointForm.title}
                  onChange={(e) => setCheckpointForm((p) => ({ ...p, title: e.target.value }))}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Location</label>
                <input
                  type="text"
                  placeholder="e.g. Newark, NJ"
                  value={checkpointForm.location}
                  onChange={(e) => setCheckpointForm((p) => ({ ...p, location: e.target.value }))}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Update Order Status</label>
                <select
                  value={checkpointForm.status}
                  onChange={(e) => setCheckpointForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs"
                >
                  <option value="processing">Packing / Processing</option>
                  <option value="shipped">Shipped (In-Transit)</option>
                  <option value="out_for_delivery">Out for Delivery</option>
                  <option value="delivered">Delivered</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-300 mb-1">Details</label>
                <textarea
                  rows={2}
                  placeholder="Optional customer-facing note"
                  value={checkpointForm.description}
                  onChange={(e) => setCheckpointForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2 text-white text-xs"
                />
              </div>
              <div className="flex justify-end gap-3 pt-3 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setCheckpointOrder(null)}
                  className="px-4 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 rounded-xl text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isAddingEvent}
                  className="px-4 py-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl text-xs font-semibold"
                >
                  {isAddingEvent ? 'Saving...' : 'Save Checkpoint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modals */}
      <ConfirmationModal
        isOpen={Boolean(orderToDeliver)}
        onClose={() => !isFulfilling && setOrderToDeliver(null)}
        onConfirm={confirmDeliver}
        title="Mark Order as Delivered"
        itemName={orderToDeliver ? `Order #${orderToDeliver._id.slice(-6).toUpperCase()}` : ''}
        message="Confirm that the package has been delivered and notify the customer."
        confirmText="Confirm Delivered"
        cancelText="Cancel"
        variant="info"
        isLoading={isFulfilling}
      />

      <ConfirmationModal
        isOpen={Boolean(orderToCancel)}
        onClose={() => !isFulfilling && setOrderToCancel(null)}
        onConfirm={confirmCancel}
        title="Cancel Merchandise Order"
        itemName={orderToCancel ? `Order #${orderToCancel._id.slice(-6).toUpperCase()}` : ''}
        message="Cancel this order and release reserved stock back to inventory?"
        confirmText="Cancel Order"
        cancelText="Keep Order"
        variant="danger"
        isLoading={isFulfilling}
      />

      <ConfirmationModal
        isOpen={Boolean(orderToRefund)}
        onClose={() => !isRefunding && setOrderToRefund(null)}
        onConfirm={confirmRefund}
        title="Issue Full Order Refund"
        itemName={orderToRefund ? `Order #${orderToRefund._id.slice(-6).toUpperCase()}` : ''}
        message="Process full Stripe refund, restock inventory, and notify the customer?"
        confirmText="Issue Refund"
        cancelText="Cancel"
        variant="danger"
        isLoading={isRefunding}
      />
    </div>
  );
};

export default PaymentOrders;
