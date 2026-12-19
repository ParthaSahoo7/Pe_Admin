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
  Download,
  Printer,
  Receipt,
  FileText,
  Mail,
  FileSpreadsheet,
  ShoppingCart,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { BASE_URL } from '../constant';
import Loader from '../components/Loader';
import ConfirmationModal from '../components/ConfirmationModal';
import CourierIntegrationsPanel from '../components/CourierIntegrationsPanel';
import ShippingTaxSettingsPanel from '../components/ShippingTaxSettingsPanel';
import BulkTrackingModal from '../components/store/BulkTrackingModal';
import AbandonedCartsPanel from '../components/store/AbandonedCartsPanel';
import {
  useGetOrdersQuery,
  useLazyGetOrderInvoiceQuery,
  useSendOrderInvoiceMutation,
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
  const [triggerGetInvoice] = useLazyGetOrderInvoiceQuery();
  const [sendOrderInvoice, { isLoading: isSendingInvoice }] = useSendOrderInvoiceMutation();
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
  const [invoiceModalData, setInvoiceModalData] = useState(null);
  const [invoiceOrderRef, setInvoiceOrderRef] = useState(null);
  const [isLoadingInvoice, setIsLoadingInvoice] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);
  const [showBulkTracking, setShowBulkTracking] = useState(false);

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

  const handleExportCsv = async () => {
    try {
      const sp = new URLSearchParams();
      if (statusFilter && statusFilter !== 'all') sp.set('status', statusFilter);
      if (searchTerm.trim()) sp.set('search', searchTerm.trim());
      const qs = sp.toString();
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${BASE_URL.replace(/\/+$/, '')}/admin/orders/export${qs ? `?${qs}` : ''}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!res.ok) throw new Error('Failed to export orders CSV');
      const csvText = await res.text();
      const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `orders-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Orders CSV downloaded.');
    } catch (err) {
      toast.error(err?.message || 'Could not export CSV');
    }
  };

  const handlePrintPackingSlip = (order) => {
    if (!order) return;
    const esc = (s) =>
      String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    const win = window.open('', '_blank', 'width=800,height=900');
    if (!win) {
      toast.warning('Pop-up blocked — allow pop-ups to print packing slips.');
      return;
    }
    const rowsHtml = (order.items || [])
      .map(
        (it) =>
          `<tr>
            <td style="padding:8px;border-bottom:1px solid #ddd">${esc(it.title || it.product?.name || 'Item')}</td>
            <td style="padding:8px;border-bottom:1px solid #ddd">${esc([it.size, it.color].filter(Boolean).join(' / ') || 'Standard')}</td>
            <td style="padding:8px;border-bottom:1px solid #ddd;text-align:right">${Number(it.quantity || 1)}</td>
          </tr>`
      )
      .join('');
    const addr = order.addressSnapshot || {};
    const billAddr =
      order.billingSameAsShipping === false && order.billingAddressSnapshot?.street
        ? order.billingAddressSnapshot
        : null;
    win.document.write(`<!doctype html><html><head><title>Packing Slip #${esc(order._id.slice(-8).toUpperCase())}</title></head>
      <body style="font-family:system-ui,sans-serif;padding:32px;color:#111">
        <h1 style="margin:0 0 4px">Music Collision Radio — Packing Slip</h1>
        <p style="margin:0 0 20px;color:#555">Order #${esc(order._id.slice(-8).toUpperCase())} · Placed ${esc(new Date(order.createdAt).toLocaleString())}</p>
        <div style="display:flex;gap:16px;margin-bottom:20px">
          <div style="flex:1;border:1px solid #ddd;padding:14px;border-radius:8px">
            <strong>Ship To:</strong><br/>
            ${esc(addr.name || order.user?.username || 'Customer')}<br/>
            ${esc(addr.street || '')}${addr.street2 ? `, ${esc(addr.street2)}` : ''}<br/>
            ${esc(addr.city || '')}, ${esc(addr.state || '')} ${esc(addr.postalCode || '')} · ${esc(addr.country || 'USA')}<br/>
            ${addr.phoneNumber ? `Phone: ${esc(addr.phoneNumber)}` : ''}
          </div>
          <div style="flex:1;border:1px solid #ddd;padding:14px;border-radius:8px">
            <strong>Bill To:</strong><br/>
            ${
              billAddr
                ? `${esc(billAddr.name || addr.name || 'Customer')}<br/>
                   ${esc(billAddr.street || '')}${billAddr.street2 ? `, ${esc(billAddr.street2)}` : ''}<br/>
                   ${esc(billAddr.city || '')}, ${esc(billAddr.state || '')} ${esc(billAddr.postalCode || '')} · ${esc(billAddr.country || 'USA')}<br/>
                   ${billAddr.phoneNumber ? `Phone: ${esc(billAddr.phoneNumber)}` : ''}`
                : 'Same as shipping address'
            }
          </div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-bottom:20px">
          <thead><tr style="background:#f5f5f5;text-align:left">
            <th style="padding:8px">Item</th><th style="padding:8px">Variant</th><th style="padding:8px;text-align:right">Qty</th>
          </tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <p style="font-size:12px;color:#555">${order.trackingNumber ? `Carrier: ${esc(order.carrier || '')} · Tracking: ${esc(order.trackingNumber)}` : 'Carrier pending dispatch'}</p>
        <script>window.print();</script>
      </body></html>`);
    win.document.close();
  };

  const handleOpenInvoiceModal = async (order) => {
    if (!order?._id) return;
    setInvoiceOrderRef(order);
    setInvoiceModalData(null);
    setIsLoadingInvoice(true);
    try {
      const invoice = await triggerGetInvoice(order._id).unwrap();
      setInvoiceModalData(invoice);
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to load invoice');
      setInvoiceOrderRef(null);
    } finally {
      setIsLoadingInvoice(false);
    }
  };

  const handleDownloadInvoicePdf = async (order) => {
    if (!order?._id || isDownloadingPdf) return;
    setIsDownloadingPdf(true);
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${BASE_URL.replace(/\/+$/, '')}/admin/orders/${order._id}/invoice?format=pdf`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!res.ok) throw new Error('Failed to generate invoice PDF');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const fallbackInv = `INV-${String(order._id).slice(-8).toUpperCase()}`;
      a.download = `${invoiceModalData?.invoiceNumber || order.invoiceNumber || fallbackInv}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('Invoice PDF downloaded.');
    } catch (err) {
      toast.error(err?.message || 'Could not download PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrintInvoice = async (order) => {
    if (!order?._id) return;
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(
        `${BASE_URL.replace(/\/+$/, '')}/admin/orders/${order._id}/invoice?format=html&autoprint=1`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} }
      );
      if (!res.ok) throw new Error('Failed to render printable invoice');
      const html = await res.text();
      const win = window.open('', '_blank', 'width=860,height=920');
      if (!win) {
        toast.warning('Pop-up blocked — allow pop-ups or download the PDF instead.');
        return;
      }
      win.document.write(html);
      win.document.close();
    } catch (err) {
      toast.error(err?.message || 'Could not open printable invoice');
    }
  };

  const handleEmailInvoice = async (order) => {
    if (!order?._id || isSendingInvoice) return;
    try {
      const res = await sendOrderInvoice(order._id).unwrap();
      toast.success(res?.message || 'Invoice email sent to customer.');
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to email invoice');
    }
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
    <div className="bg-black text-white min-h-screen w-full max-w-full overflow-x-hidden p-4 sm:p-6 lg:p-8 font-inter">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2.5 mb-1">
              <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white tracking-tight">
                Orders & Fulfillment
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#FF725E]/10 border border-[#FF725E]/30 text-[#FF725E] whitespace-nowrap">
                {defaultCourier.displayName || 'Manual Dispatch'}
              </span>
            </div>
            <p className="text-gray-400 text-sm leading-relaxed max-w-3xl">
              Pack orders, dispatch via manual carriers or connected couriers, manage tracking timelines, and configure shipping & sales tax rules.
            </p>
          </div>

          {/* Section Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1.5 bg-gray-900/90 p-1.5 rounded-xl border border-gray-800 self-start shrink-0 max-w-full">
            <button
              type="button"
              onClick={() => setActiveTab('orders')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeTab === 'orders'
                  ? 'bg-[#FF725E] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <Package className="w-3.5 h-3.5 shrink-0" />
              <span>Orders ({orderList.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('couriers')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeTab === 'couriers'
                  ? 'bg-[#FF725E] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <Plug className="w-3.5 h-3.5 shrink-0" />
              <span>Courier Integrations</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeTab === 'settings'
                  ? 'bg-[#FF725E] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <Sliders className="w-3.5 h-3.5 shrink-0" />
              <span>Shipping & Tax</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('carts')}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeTab === 'carts'
                  ? 'bg-[#FF725E] text-white shadow-sm'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5 shrink-0" />
              <span>Abandoned Carts</span>
            </button>
          </div>
        </div>

        {activeTab === 'couriers' ? (
          <CourierIntegrationsPanel />
        ) : activeTab === 'settings' ? (
          <ShippingTaxSettingsPanel />
        ) : activeTab === 'carts' ? (
          <AbandonedCartsPanel />
        ) : (
          <div className="space-y-6">
            {/* KPI Stats Bar */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 shrink-0">
                  <ShoppingBag className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Paid / Packing</p>
                  <p className="text-xl font-bold font-lexend text-blue-300">{readyToPackCount}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                  <Truck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">In-Transit</p>
                  <p className="text-xl font-bold font-lexend text-amber-300">{inTransitCount}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Delivered Orders</p>
                  <p className="text-xl font-bold font-lexend text-emerald-300">{deliveredCount}</p>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800 flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] shrink-0">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-gray-400 font-medium truncate">Paid Revenue</p>
                  <p className="text-xl font-bold font-lexend text-white">${totalRevenue.toFixed(2)}</p>
                </div>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="relative flex-1 min-w-0 max-w-md">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by Order ID, customer email, tracking, city..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-gray-900/90 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] w-full text-sm transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <div className="relative w-full sm:w-56 shrink-0">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full bg-gray-900/90 border border-gray-800 rounded-xl px-4 py-2.5 pr-10 text-white text-xs font-medium focus:outline-none focus:border-[#FF725E] appearance-none cursor-pointer"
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
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>

                <button
                  type="button"
                  onClick={() => setShowBulkTracking(true)}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-900/90 hover:bg-gray-800 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
                  title="Bulk upload tracking numbers from CSV"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#FF725E]" />
                  <span>Bulk Tracking</span>
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3.5 py-2.5 rounded-xl bg-gray-900/90 hover:bg-gray-800 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5 whitespace-nowrap"
                  title="Export filtered orders to CSV"
                >
                  <Download className="w-3.5 h-3.5 text-[#FF725E]" />
                  <span>Export CSV</span>
                </button>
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
                        <th className="py-3.5 px-4 whitespace-nowrap">Order ID & Date</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Customer</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Items</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Amount</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Status</th>
                        <th className="py-3.5 px-4 whitespace-nowrap">Tracking</th>
                        <th className="py-3.5 px-4 text-right whitespace-nowrap">Actions</th>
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
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-mono text-white text-xs font-bold">
                                #{ord._id.slice(-8).toUpperCase()}
                              </div>
                              {ord.invoiceNumber && (
                                <div className="text-[10px] font-mono text-[#FF725E] mt-0.5">
                                  {ord.invoiceNumber}
                                </div>
                              )}
                              <div className="text-[11px] text-gray-400 mt-0.5 flex items-center gap-1">
                                <Clock className="w-3 h-3 text-gray-500 shrink-0" />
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
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="px-2 py-0.5 rounded text-xs font-semibold bg-gray-900 border border-gray-800 text-gray-300 whitespace-nowrap shrink-0">
                                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                </span>
                                <span className="text-xs text-gray-400 truncate max-w-[140px]">
                                  {firstItem?.title || firstItem?.product?.name || 'Merchandise'}
                                </span>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="font-bold text-white text-sm">
                                ${ord.totalAmount?.toFixed(2) || '0.00'}
                              </div>
                              <div className="text-[10px] text-gray-500">
                                Ship: ${((ord.shippingCents || 0) / 100).toFixed(2)}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
                                  STATUS_BADGE_MAP[ord.status] || STATUS_BADGE_MAP.pending
                                }`}
                              >
                                {STATUS_LABEL_MAP[ord.status] || ord.status}
                              </span>
                            </td>

                            <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                              {ord.trackingNumber ? (
                                <div className="flex items-center gap-1.5 max-w-[190px]">
                                  <span
                                    title={`${ord.carrier ? `${ord.carrier}: ` : ''}${ord.trackingNumber}`}
                                    className="font-mono text-xs text-gray-300 bg-gray-900 px-2 py-0.5 rounded border border-gray-800 truncate"
                                  >
                                    {ord.carrier ? `${ord.carrier}: ` : ''}
                                    {ord.trackingNumber}
                                  </span>
                                  <button
                                    onClick={() => handleCopyTracking(ord.trackingNumber)}
                                    className="p-1 hover:text-white text-gray-400 transition-colors shrink-0"
                                    title="Copy Tracking Number"
                                  >
                                    <Copy className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-xs text-gray-500 italic whitespace-nowrap">Unassigned</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="flex items-center justify-end gap-1.5">
                                <button
                                  onClick={() => handleOpenInvoiceModal(ord)}
                                  className="p-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[#FF725E] hover:text-white transition-colors"
                                  title="View / Download Invoice"
                                >
                                  <Receipt className="w-3.5 h-3.5" />
                                </button>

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
          </div>
        )}
      </div>

      {/* Comprehensive Order Details Inspection Modal */}
      {selectedOrderDetails && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            {/* Sticky Modal Header */}
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-gray-800 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] shrink-0">
                  <Package className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-lg font-bold font-lexend text-white">
                      Order #{selectedOrderDetails._id.slice(-8).toUpperCase()}
                    </h3>
                    {selectedOrderDetails.invoiceNumber && (
                      <span className="px-2 py-0.5 rounded-md bg-gray-900 border border-gray-800 text-[11px] font-mono text-[#FF725E]">
                        {selectedOrderDetails.invoiceNumber}
                      </span>
                    )}
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap ${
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
              <button
                onClick={() => setSelectedOrderDetails(null)}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800/80 rounded-lg transition-colors shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 text-sm min-h-0">
              {/* Customer & Delivery Address */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80 min-w-0">
                  <div className="flex items-center gap-2 mb-2 text-[#FF725E] font-semibold text-xs uppercase tracking-wider">
                    <User className="w-4 h-4 shrink-0" />
                    <span>Customer Details</span>
                  </div>
                  <p className="text-white font-medium break-words">
                    {selectedOrderDetails.addressSnapshot?.name ||
                      selectedOrderDetails.user?.username ||
                      'Customer'}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 break-all">
                    {selectedOrderDetails.user?.email || 'N/A'}
                  </p>
                  {selectedOrderDetails.addressSnapshot?.phoneNumber && (
                    <p className="text-xs text-gray-400 mt-0.5">
                      Phone: {selectedOrderDetails.addressSnapshot.phoneNumber}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80 min-w-0">
                  <div className="flex items-center gap-2 mb-2 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>Shipping Destination</span>
                  </div>
                  {selectedOrderDetails.addressSnapshot ? (
                    <div className="text-xs text-gray-300 space-y-0.5 break-words">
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

              {/* Billing Address */}
              <div className="p-4 rounded-xl bg-gray-900/60 border border-gray-800/80 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 text-amber-400 font-semibold text-xs uppercase tracking-wider">
                    <Receipt className="w-4 h-4 shrink-0" />
                    <span>Billing Address</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      selectedOrderDetails.billingSameAsShipping === false
                        ? 'bg-[#FF725E]/15 text-[#FF725E] border border-[#FF725E]/30'
                        : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    }`}
                  >
                    {selectedOrderDetails.billingSameAsShipping === false
                      ? 'Separate Billing Address'
                      : 'Same as Shipping'}
                  </span>
                </div>
                {(() => {
                  const billing =
                    selectedOrderDetails.billingSameAsShipping === false &&
                    selectedOrderDetails.billingAddressSnapshot?.street
                      ? selectedOrderDetails.billingAddressSnapshot
                      : selectedOrderDetails.billingAddressSnapshot ||
                        selectedOrderDetails.addressSnapshot;
                  if (!billing) {
                    return <p className="text-xs text-gray-500 italic">No billing address attached.</p>;
                  }
                  return (
                    <div className="text-xs text-gray-300 space-y-0.5 break-words">
                      {billing.name && <p className="font-semibold text-white">{billing.name}</p>}
                      <p className="font-medium text-gray-200">{billing.street}</p>
                      {billing.street2 && <p>{billing.street2}</p>}
                      <p>
                        {billing.city}, {billing.state} {billing.postalCode}
                      </p>
                      <p className="text-gray-400">{billing.country || 'USA'}</p>
                      {billing.phoneNumber && (
                        <p className="text-gray-400">Phone: {billing.phoneNumber}</p>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Line Items */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">
                  Purchased Items ({selectedOrderDetails.items?.length || 0})
                </h4>
                <div className="divide-y divide-gray-800/60 border border-gray-800/80 rounded-xl overflow-hidden bg-gray-900/40">
                  {selectedOrderDetails.items?.map((item, idx) => (
                    <div key={idx} className="p-3.5 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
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
                      <span className="font-bold text-white text-xs shrink-0">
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
                <div className="flex justify-between gap-4 text-gray-400">
                  <span>Subtotal</span>
                  <span className="text-gray-200 shrink-0">
                    ${((selectedOrderDetails.subtotalCents || 0) / 100).toFixed(2)}
                  </span>
                </div>
                {Boolean(selectedOrderDetails.discountCents) && (
                  <div className="flex justify-between gap-4 text-emerald-400">
                    <span className="min-w-0 truncate">
                      Discount{' '}
                      {selectedOrderDetails.couponCode ? `(${selectedOrderDetails.couponCode})` : ''}
                    </span>
                    <span className="shrink-0">-${(selectedOrderDetails.discountCents / 100).toFixed(2)}</span>
                  </div>
                )}
                {(selectedOrderDetails.shippingEnabled !== false ||
                  (selectedOrderDetails.shippingCents || 0) > 0) && (
                  <div className="flex justify-between gap-4 text-gray-400">
                    <span className="min-w-0 truncate">{selectedOrderDetails.shippingLabel || 'US Standard Shipping'}</span>
                    <span className="text-gray-200 shrink-0">
                      ${((selectedOrderDetails.shippingCents || 0) / 100).toFixed(2)}
                    </span>
                  </div>
                )}
                {(selectedOrderDetails.taxEnabled !== false ||
                  (selectedOrderDetails.taxCents || 0) > 0) && (
                  <div className="flex justify-between gap-4 text-gray-400">
                    <span className="min-w-0 truncate">{selectedOrderDetails.taxLabel || 'Estimated Sales Tax'}</span>
                    <span className="text-gray-200 shrink-0">
                      ${((selectedOrderDetails.taxCents || 0) / 100).toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between gap-4 text-sm font-bold text-white pt-2 border-t border-gray-800">
                  <span>Total (USD)</span>
                  <span className="text-[#FF725E] shrink-0">${selectedOrderDetails.totalAmount?.toFixed(2)}</span>
                </div>
              </div>

              {/* Tracking Info Box */}
              {(selectedOrderDetails.trackingNumber || selectedOrderDetails.courierProvider) && (
                <div className="p-3.5 rounded-xl bg-gray-900/80 border border-gray-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] text-gray-400 uppercase font-semibold">
                      Logistics ({selectedOrderDetails.courierProvider || 'manual'}) ·{' '}
                      {selectedOrderDetails.carrier || 'Carrier Pending'}
                    </p>
                    {selectedOrderDetails.trackingNumber && (
                      <p className="font-mono text-sm font-bold text-white mt-0.5 break-all">
                        {selectedOrderDetails.trackingNumber}
                      </p>
                    )}
                    {selectedOrderDetails.estimatedDeliveryAt && (
                      <p className="text-[11px] text-emerald-400 mt-0.5">
                        ETA: {new Date(selectedOrderDetails.estimatedDeliveryAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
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
            </div>

            {/* Sticky Modal Footer Action Buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-gray-800 bg-gray-950 shrink-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenInvoiceModal(selectedOrderDetails)}
                  className="px-3 py-2 rounded-xl bg-[#FF725E]/15 hover:bg-[#FF725E]/25 border border-[#FF725E]/40 text-[#FF725E] text-xs font-semibold flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>Invoice</span>
                </button>
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={() => handleDownloadInvoicePdf(selectedOrderDetails)}
                  className="px-3 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5 text-gray-300" />
                  <span>{isDownloadingPdf ? 'PDF...' : 'PDF'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlePrintPackingSlip(selectedOrderDetails)}
                  className="px-3 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5 text-gray-300" />
                  <span>Packing Slip</span>
                </button>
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
      )}

      {/* Admin Invoice Viewer Modal */}
      {invoiceOrderRef && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-gray-800 shrink-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <Receipt className="w-5 h-5 text-[#FF725E] shrink-0" />
                <div className="min-w-0">
                  <h3 className="text-base font-bold font-lexend text-white truncate">
                    {invoiceModalData?.invoiceNumber || `Invoice #${invoiceOrderRef._id.slice(-8).toUpperCase()}`}
                  </h3>
                  <p className="text-xs text-gray-400">
                    Order #{invoiceOrderRef._id.slice(-8).toUpperCase()}
                    {invoiceModalData?.paymentStatus ? ` · ${invoiceModalData.paymentStatus}` : ''}
                  </p>
                </div>
              </div>
              <button
                onClick={() => {
                  setInvoiceOrderRef(null);
                  setInvoiceModalData(null);
                }}
                className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800/80 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-gray-900/40 min-h-0">
              {isLoadingInvoice ? (
                <div className="py-16 text-center"><Loader /></div>
              ) : invoiceModalData ? (
                <div className="bg-white text-gray-900 rounded-xl overflow-hidden shadow-lg border border-gray-200">
                  <div className="bg-[#0B1018] text-white px-6 py-5 flex items-start justify-between gap-4">
                    <div>
                      <p className="text-lg font-extrabold">{invoiceModalData.merchant?.name}</p>
                      <p className="text-xs text-gray-400 mt-0.5">Official Merchandise Purchase Invoice</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-extrabold text-[#FF725E] tracking-wider">INVOICE</p>
                      <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-600 text-white">
                        {invoiceModalData.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 space-y-5 text-xs">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-4 border-b border-gray-200">
                      <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Invoice #</p>
                        <p className="font-bold text-gray-900 mt-0.5 break-all">{invoiceModalData.invoiceNumber}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Order #</p>
                        <p className="font-bold text-gray-900 mt-0.5">{invoiceModalData.orderNumber}</p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Issued</p>
                        <p className="font-bold text-gray-900 mt-0.5">
                          {new Date(invoiceModalData.issuedAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold text-gray-500 uppercase">Payment</p>
                        <p className="font-bold text-gray-900 mt-0.5">Card (Stripe)</p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                        <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Bill To</p>
                        {invoiceModalData.billingAddress?.lines?.map((line, i) => (
                          <p key={i} className="text-gray-800">{line}</p>
                        ))}
                        {invoiceModalData.customer?.email && (
                          <p className="text-gray-500 mt-0.5">{invoiceModalData.customer.email}</p>
                        )}
                      </div>
                      <div className="p-3 rounded-lg bg-gray-50 border border-gray-200">
                        <p className="text-[10px] font-bold text-gray-500 uppercase mb-1">Ship To</p>
                        {invoiceModalData.shippingAddress?.lines?.map((line, i) => (
                          <p key={i} className="text-gray-800">{line}</p>
                        ))}
                      </div>
                    </div>

                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-y border-gray-200 bg-gray-50 text-[10px] uppercase text-gray-500">
                          <th className="py-2 px-2">Item</th>
                          <th className="py-2 px-2">Variant</th>
                          <th className="py-2 px-2 text-center">Qty</th>
                          <th className="py-2 px-2 text-right">Unit</th>
                          <th className="py-2 px-2 text-right">Amount</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {invoiceModalData.items?.map((it, idx) => (
                          <tr key={idx}>
                            <td className="py-2.5 px-2 font-semibold text-gray-900">{it.title}</td>
                            <td className="py-2.5 px-2 text-gray-600">{it.variant}</td>
                            <td className="py-2.5 px-2 text-center">{it.quantity}</td>
                            <td className="py-2.5 px-2 text-right">{it.unitPriceFormatted}</td>
                            <td className="py-2.5 px-2 text-right font-bold">{it.lineTotalFormatted}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    <div className="max-w-xs ml-auto space-y-1.5 pt-2">
                      <div className="flex justify-between text-gray-600">
                        <span>Subtotal</span>
                        <span>{invoiceModalData.totals?.subtotalFormatted}</span>
                      </div>
                      {invoiceModalData.totals?.discountCents > 0 && (
                        <div className="flex justify-between text-emerald-600">
                          <span>
                            Discount
                            {invoiceModalData.totals?.couponCode ? ` (${invoiceModalData.totals.couponCode})` : ''}
                          </span>
                          <span>-{invoiceModalData.totals?.discountFormatted}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-gray-600">
                        <span>{invoiceModalData.totals?.shippingLabel}</span>
                        <span>{invoiceModalData.totals?.shippingFormatted}</span>
                      </div>
                      <div className="flex justify-between text-gray-600">
                        <span>{invoiceModalData.totals?.taxLabel}</span>
                        <span>{invoiceModalData.totals?.taxFormatted}</span>
                      </div>
                      <div className="flex justify-between text-base font-extrabold text-gray-900 border-t-2 border-gray-900 pt-2 mt-2">
                        <span>Total</span>
                        <span>{invoiceModalData.totals?.totalFormatted}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 px-6 py-4 border-t border-gray-800 bg-gray-950 shrink-0">
              <button
                type="button"
                disabled={isSendingInvoice || !invoiceOrderRef.user?.email}
                onClick={() => handleEmailInvoice(invoiceOrderRef)}
                className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 disabled:opacity-50 border border-gray-700 text-gray-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <Mail className="w-3.5 h-3.5 text-[#FF725E]" />
                <span>{isSendingInvoice ? 'Sending...' : 'Email Customer'}</span>
              </button>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlePrintInvoice(invoiceOrderRef)}
                  className="px-3.5 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-gray-200 text-xs font-semibold flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  disabled={isDownloadingPdf}
                  onClick={() => handleDownloadInvoicePdf(invoiceOrderRef)}
                  className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d47] text-black text-xs font-bold flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isDownloadingPdf ? 'Generating...' : 'Download PDF'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Dispatch / Mark Shipped Modal */}
      {dispatchOrder && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 sm:p-7 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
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
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-6 w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl">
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

      <BulkTrackingModal
        isOpen={showBulkTracking}
        onClose={() => setShowBulkTracking(false)}
      />
    </div>
  );
};

export default PaymentOrders;
