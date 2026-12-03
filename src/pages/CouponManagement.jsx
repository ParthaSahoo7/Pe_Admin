import React, { useState } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  Edit2,
  CheckCircle,
  AlertCircle,
  Copy,
  Users,
  Globe,
  Lock,
  Search,
  X,
} from 'lucide-react';
import { toast } from 'react-toastify';
import Loader from '../components/Loader';
import {
  useGetAdminCouponsQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
} from '../store/features/adminApi';

const CouponManagement = () => {
  const { data: coupons = [], isLoading, error } = useGetAdminCouponsQuery();
  const [createCoupon, { isLoading: isCreating }] = useCreateCouponMutation();
  const [updateCoupon, { isLoading: isUpdating }] = useUpdateCouponMutation();
  const [deleteCoupon, { isLoading: isDeleting }] = useDeleteCouponMutation();

  const [modalMode, setModalMode] = useState(null); // 'create' | 'edit' | null
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all'); // 'all' | 'public' | 'private'
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'active' | 'disabled'

  const initialForm = {
    code: '',
    description: '',
    discountType: 'percentage',
    discountValue: 15,
    minOrderAmount: 0,
    maxDiscountAmount: 0,
    usageLimit: 500,
    expiresAt: '',
    isActive: true,
    visibility: 'public',
  };

  const [formData, setFormData] = useState(initialForm);

  const handleOpenCreate = () => {
    setFormData(initialForm);
    setEditingCouponId(null);
    setModalMode('create');
  };

  const handleOpenEdit = (coupon) => {
    setFormData({
      code: coupon.code || '',
      description: coupon.description || '',
      discountType: coupon.discountType || 'percentage',
      discountValue: coupon.discountValue ?? 10,
      minOrderAmount: coupon.minOrderAmount ?? 0,
      maxDiscountAmount: coupon.maxDiscountAmount ?? 0,
      usageLimit: coupon.usageLimit ?? 500,
      expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().split('T')[0] : '',
      isActive: coupon.isActive ?? true,
      visibility: coupon.visibility === 'private' ? 'private' : 'public',
    });
    setEditingCouponId(coupon._id);
    setModalMode('edit');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.code.trim()) {
      toast.error('Coupon code is required');
      return;
    }

    try {
      const payload = {
        ...formData,
        code: formData.code.toUpperCase().trim(),
        discountValue: Number(formData.discountValue),
        minOrderAmount: Number(formData.minOrderAmount || 0),
        maxDiscountAmount: Number(formData.maxDiscountAmount || 0),
        usageLimit: Number(formData.usageLimit || 1000),
        expiresAt: formData.expiresAt ? new Date(formData.expiresAt).toISOString() : null,
      };

      if (modalMode === 'create') {
        await createCoupon(payload).unwrap();
        toast.success(`Coupon ${payload.code} created successfully!`);
      } else {
        await updateCoupon({ id: editingCouponId, ...payload }).unwrap();
        toast.success(`Coupon ${payload.code} updated successfully!`);
      }
      setModalMode(null);
    } catch (err) {
      toast.error(err?.data?.message || err?.message || 'Failed to save coupon');
    }
  };

  const handleToggleStatus = async (coupon) => {
    try {
      await updateCoupon({
        id: coupon._id,
        isActive: !coupon.isActive,
      }).unwrap();
      toast.success(`Coupon ${coupon.code} is now ${!coupon.isActive ? 'Active' : 'Inactive'}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update status');
    }
  };

  const handleToggleVisibility = async (coupon) => {
    const nextVisibility = coupon.visibility === 'private' ? 'public' : 'private';
    try {
      await updateCoupon({
        id: coupon._id,
        visibility: nextVisibility,
      }).unwrap();
      toast.success(
        `Coupon ${coupon.code} is now ${
          nextVisibility === 'public'
            ? 'Public (shown in app)'
            : 'Private (code entry only)'
        }`
      );
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update visibility');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteCoupon(id).unwrap();
      toast.success('Coupon deleted successfully');
      setDeleteConfirmId(null);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to delete coupon');
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.info(`Copied "${code}" to clipboard!`);
  };

  // Metrics
  const couponList = Array.isArray(coupons) ? coupons : [];
  const activeCount = couponList.filter((c) => {
    const expired = c.expiresAt && new Date(c.expiresAt) < new Date();
    return c.isActive && !expired;
  }).length;
  const publicCount = couponList.filter((c) => c.visibility !== 'private').length;
  const privateCount = couponList.filter((c) => c.visibility === 'private').length;
  const totalUsed = couponList.reduce((sum, c) => sum + (c.usedCount || 0), 0);

  const filteredCoupons = couponList.filter((coupon) => {
    const q = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !q ||
      String(coupon.code || '').toLowerCase().includes(q) ||
      String(coupon.description || '').toLowerCase().includes(q);
    if (!matchesSearch) return false;

    const isPrivate = coupon.visibility === 'private';
    if (visibilityFilter === 'public' && isPrivate) return false;
    if (visibilityFilter === 'private' && !isPrivate) return false;

    const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
    const currentlyActive = Boolean(coupon.isActive && !isExpired);
    if (statusFilter === 'active' && !currentlyActive) return false;
    if (statusFilter === 'disabled' && currentlyActive) return false;

    return true;
  });

  if (isLoading) {
    return (
      <div className="bg-black text-white min-h-screen flex items-center justify-center p-8">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-black text-white min-h-screen w-full p-4 sm:p-6 lg:p-8 font-inter">
        <div className="max-w-[1440px] mx-auto bg-rose-950/20 border border-rose-800/40 text-rose-300 rounded-2xl p-6 text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-rose-400" />
          <p className="font-semibold">Failed to load coupons.</p>
          <p className="text-xs text-rose-400/80 mt-1">
            {error?.data?.message || error?.message || 'Please try refreshing the page.'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-black text-white min-h-screen w-full max-w-full overflow-x-hidden p-4 sm:p-6 lg:p-8 font-inter">
      <div className="max-w-[1440px] mx-auto space-y-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white flex items-center gap-2.5 tracking-tight">
              <Tag className="w-6 h-6 text-[#FF725E] shrink-0" />
              <span>Coupons & Discounts</span>
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Manage public promo codes, private VIP codes, usage caps, and store discount campaigns.
            </p>
          </div>
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold text-xs sm:text-sm px-4 py-2.5 rounded-xl transition-colors self-start sm:self-auto whitespace-nowrap shrink-0 shadow-lg shadow-[#FF725E]/20"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Create Coupon</span>
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#FF725E]/10 border border-[#FF725E]/20 flex items-center justify-center text-[#FF725E] shrink-0">
              <Tag className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-bold font-lexend text-white">{couponList.length}</div>
              <div className="text-xs text-gray-400 font-medium truncate">Total Coupons</div>
            </div>
          </div>

          <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-bold font-lexend text-emerald-300">{activeCount}</div>
              <div className="text-xs text-gray-400 font-medium truncate">Active & Valid</div>
            </div>
          </div>

          <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
              <Globe className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-bold font-lexend text-white">
                {publicCount}{' '}
                <span className="text-sm font-medium text-amber-300">/ {privateCount}</span>
              </div>
              <div className="text-xs text-gray-400 font-medium truncate">Public / Private</div>
            </div>
          </div>

          <div className="bg-gray-900/60 border border-gray-800 rounded-xl p-4 flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl font-bold font-lexend text-white">{totalUsed}</div>
              <div className="text-xs text-gray-400 font-medium truncate">Total Redemptions</div>
            </div>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search coupon code or description..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-gray-900/90 border border-gray-800 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              className="bg-gray-900/90 border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] cursor-pointer"
            >
              <option value="all">All Visibility</option>
              <option value="public">Public Only</option>
              <option value="private">Private Only</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-gray-900/90 border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs font-medium text-white focus:outline-none focus:border-[#FF725E] cursor-pointer"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active</option>
              <option value="disabled">Disabled / Expired</option>
            </select>
          </div>
        </div>

        {/* Coupons Table */}
        <div className="bg-gray-950/80 border border-gray-800/80 rounded-2xl overflow-hidden shadow-2xl">
          <div className="px-5 py-4 border-b border-gray-800/80 flex flex-wrap items-center justify-between gap-2 bg-gray-900/40">
            <h2 className="text-sm sm:text-base font-bold font-lexend text-white">
              Promotional Codes Catalog
            </h2>
            <span className="text-xs text-gray-400">
              Showing {filteredCoupons.length} of {couponList.length} codes
            </span>
          </div>

          {filteredCoupons.length === 0 ? (
            <div className="p-12 text-center">
              <Tag className="w-12 h-12 text-gray-600 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-white mb-1">
                {couponList.length === 0 ? 'No Coupons Yet' : 'No Matching Coupons'}
              </h3>
              <p className="text-xs text-gray-400 max-w-sm mx-auto mb-4">
                {couponList.length === 0
                  ? 'Create your first promotional discount coupon for store checkouts.'
                  : 'Try clearing your search or switching the visibility/status filter.'}
              </p>
              {couponList.length === 0 && (
                <button
                  onClick={handleOpenCreate}
                  className="bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold px-4 py-2 rounded-xl text-xs inline-flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Coupon</span>
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-gray-300">
                <thead className="bg-gray-900/80 text-gray-400 uppercase text-xs font-semibold tracking-wider border-b border-gray-800">
                  <tr>
                    <th className="px-4 py-3.5 whitespace-nowrap">Coupon Code</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Visibility</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Discount</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Min Order</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Redemptions</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Expires</th>
                    <th className="px-4 py-3.5 whitespace-nowrap">Status</th>
                    <th className="px-4 py-3.5 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800/60">
                  {filteredCoupons.map((coupon) => {
                    const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
                    const isPrivate = coupon.visibility === 'private';
                    return (
                      <tr key={coupon._id} className="hover:bg-gray-900/40 transition-colors">
                        <td className="px-4 py-3.5 min-w-[180px]">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-white bg-gray-900 border border-gray-700 px-2.5 py-1 rounded-lg text-xs tracking-wider whitespace-nowrap">
                              {coupon.code}
                            </span>
                            <button
                              onClick={() => copyCode(coupon.code)}
                              title="Copy code"
                              className="p-1 text-gray-400 hover:text-white rounded transition-colors shrink-0"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {coupon.description && (
                            <div
                              title={coupon.description}
                              className="text-xs text-gray-400 mt-1 max-w-[240px] truncate"
                            >
                              {coupon.description}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleToggleVisibility(coupon)}
                            title={
                              isPrivate
                                ? 'Hidden from "See All Coupons" (click to make Public)'
                                : 'Visible in "See All Coupons" (click to make Private)'
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                              isPrivate
                                ? 'bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20'
                                : 'bg-cyan-500/10 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/20'
                            }`}
                          >
                            {isPrivate ? <Lock className="w-3 h-3 shrink-0" /> : <Globe className="w-3 h-3 shrink-0" />}
                            <span>{isPrivate ? 'Private' : 'Public'}</span>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <span className="text-emerald-400 font-bold text-xs sm:text-sm">
                            {coupon.discountType === 'percentage'
                              ? `${coupon.discountValue}% OFF`
                              : `$${Number(coupon.discountValue || 0).toFixed(2)} OFF`}
                          </span>
                          {Number(coupon.maxDiscountAmount) > 0 && (
                            <div className="text-[11px] text-gray-500 mt-0.5">
                              Cap: ${Number(coupon.maxDiscountAmount).toFixed(2)}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-gray-300 text-xs whitespace-nowrap">
                          {coupon.minOrderAmount > 0 ? (
                            <span>${Number(coupon.minOrderAmount).toFixed(2)}</span>
                          ) : (
                            <span className="text-gray-500">None</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                          <span className="text-white font-semibold">{coupon.usedCount || 0}</span>
                          <span className="text-gray-500"> / {coupon.usageLimit || '∞'}</span>
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap text-xs">
                          {coupon.expiresAt ? (
                            <span className={isExpired ? 'text-rose-400 font-medium' : 'text-gray-300'}>
                              {new Date(coupon.expiresAt).toLocaleDateString()}
                              {isExpired && ' (Expired)'}
                            </span>
                          ) : (
                            <span className="text-gray-500">No Expiry</span>
                          )}
                        </td>

                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <button
                            onClick={() => handleToggleStatus(coupon)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                              coupon.isActive && !isExpired
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500/20'
                                : 'bg-gray-800/80 text-gray-400 border border-gray-700 hover:bg-gray-800'
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                coupon.isActive && !isExpired ? 'bg-emerald-400' : 'bg-gray-500'
                              }`}
                            />
                            <span>{coupon.isActive && !isExpired ? 'Active' : 'Disabled'}</span>
                          </button>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => handleOpenEdit(coupon)}
                              className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                              title="Edit Coupon"
                            >
                              <Edit2 className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeleteConfirmId(coupon._id)}
                              className="p-1.5 text-gray-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                              title="Delete Coupon"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 shrink-0">
              <h3 className="text-lg font-bold font-lexend text-white">
                {modalMode === 'create' ? 'Create New Promo Coupon' : 'Edit Coupon Details'}
              </h3>
              <button
                onClick={() => setModalMode(null)}
                className="p-1 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
              <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Coupon Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. SUMMER25"
                    value={formData.code}
                    onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white font-mono uppercase text-sm focus:outline-none focus:border-[#FF725E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Description
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 15% off summer merchandise launch"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Discount Type
                    </label>
                    <select
                      value={formData.discountType}
                      onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount ($)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      {formData.discountType === 'percentage' ? 'Percentage Value (%)' : 'Amount ($)'} *
                    </label>
                    <input
                      type="number"
                      min="1"
                      max={formData.discountType === 'percentage' ? 100 : 10000}
                      step="any"
                      required
                      value={formData.discountValue}
                      onChange={(e) => setFormData({ ...formData, discountValue: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Min Order Subtotal ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0 for none"
                      value={formData.minOrderAmount}
                      onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Max Discount Cap ($)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      placeholder="0 for unlimited"
                      value={formData.maxDiscountAmount}
                      onChange={(e) => setFormData({ ...formData, maxDiscountAmount: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Usage Limit
                    </label>
                    <input
                      type="number"
                      min="1"
                      placeholder="1000"
                      value={formData.usageLimit}
                      onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                      Expiration Date
                    </label>
                    <input
                      type="date"
                      value={formData.expiresAt}
                      onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                      className="w-full bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-white text-sm focus:outline-none focus:border-[#FF725E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1.5">
                    Coupon Visibility
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, visibility: 'public' })}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                        formData.visibility !== 'private'
                          ? 'bg-cyan-500/10 border-cyan-500/50 text-white'
                          : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'
                      }`}
                    >
                      <Globe className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">Public</div>
                        <div className="text-[11px] text-gray-400 leading-tight mt-0.5">
                          Shown in &ldquo;See All Coupons&rdquo; in app
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, visibility: 'private' })}
                      className={`flex items-start gap-2.5 p-3 rounded-xl border text-left transition-colors ${
                        formData.visibility === 'private'
                          ? 'bg-amber-500/10 border-amber-500/50 text-white'
                          : 'bg-gray-900 border-gray-800 text-gray-400 hover:border-gray-700'
                      }`}
                    >
                      <Lock className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white">Private</div>
                        <div className="text-[11px] text-gray-400 leading-tight mt-0.5">
                          Hidden from list; apply by entering code
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <label htmlFor="isActiveToggle" className="flex items-center gap-2.5 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    id="isActiveToggle"
                    checked={formData.isActive}
                    onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    className="w-4 h-4 rounded bg-gray-900 border-gray-700 accent-[#FF725E]"
                  />
                  <span className="text-xs sm:text-sm font-medium text-gray-200">
                    Activate coupon immediately
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-3 px-6 py-4 border-t border-gray-800 bg-gray-950 shrink-0">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-xs sm:text-sm text-gray-300 bg-gray-900 hover:bg-gray-800 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-2 text-xs sm:text-sm font-semibold bg-[#FF725E] hover:bg-[#ff5d46] text-white rounded-xl transition-colors shadow-lg shadow-[#FF725E]/20"
                >
                  {isCreating || isUpdating
                    ? 'Saving...'
                    : modalMode === 'create'
                    ? 'Create Coupon'
                    : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
          <div className="bg-gray-950 border border-gray-800 rounded-2xl w-full max-w-sm p-6 text-center shadow-2xl">
            <AlertCircle className="w-12 h-12 text-rose-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold font-lexend text-white mb-2">Delete Coupon?</h3>
            <p className="text-xs sm:text-sm text-gray-400 mb-6">
              Are you sure you want to remove this coupon? Customers will no longer be able to redeem it.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-xs sm:text-sm text-gray-300 hover:text-white bg-gray-900 hover:bg-gray-800 rounded-xl"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-5 py-2 text-xs sm:text-sm font-semibold bg-rose-600 hover:bg-rose-500 text-white rounded-xl"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CouponManagement;
