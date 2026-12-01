import React, { useState } from 'react';
import {
  Tag,
  Plus,
  Percent,
  Calendar,
  Clock,
  Trash2,
  Edit2,
  CheckCircle,
  XCircle,
  AlertCircle,
  Copy,
  DollarSign,
  Users,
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
  const activeCount = coupons.filter((c) => c.isActive).length;
  const totalUsed = coupons.reduce((sum, c) => sum + (c.usedCount || 0), 0);

  if (isLoading) return <Loader />;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <Tag className="w-7 h-7 text-[#FF725E]" />
            Coupons & Discounts
          </h1>
          <p className="text-sm text-gray-400 mt-1">
            Manage promotional codes, discounts, usage limits, and seasonal store campaigns.
          </p>
        </div>
        <button
          onClick={handleOpenCreate}
          className="flex items-center gap-2 bg-[#FF725E] hover:bg-[#e66350] text-black font-bold px-4 py-2.5 rounded-lg transition-colors self-start sm:self-auto"
        >
          <Plus className="w-5 h-5" />
          Create Coupon
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#1A1D1F] border border-gray-800 rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-orange-500/10 flex items-center justify-center text-[#FF725E]">
            <Tag className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{coupons.length}</div>
            <div className="text-xs text-gray-400 font-medium">Total Coupons Created</div>
          </div>
        </div>

        <div className="bg-[#1A1D1F] border border-gray-800 rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400">
            <CheckCircle className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{activeCount}</div>
            <div className="text-xs text-gray-400 font-medium">Active & Redeemable</div>
          </div>
        </div>

        <div className="bg-[#1A1D1F] border border-gray-800 rounded-xl p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-bold text-white">{totalUsed}</div>
            <div className="text-xs text-gray-400 font-medium">Total Times Redeemed</div>
          </div>
        </div>
      </div>

      {/* Coupons Table */}
      <div className="bg-[#1A1D1F] border border-gray-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white">Promotional Codes Catalog</h2>
          <span className="text-xs text-gray-400">{coupons.length} codes registered</span>
        </div>

        {coupons.length === 0 ? (
          <div className="p-12 text-center">
            <Tag className="w-12 h-12 text-gray-600 mx-auto mb-3" />
            <h3 className="text-lg font-semibold text-white mb-1">No Coupons Yet</h3>
            <p className="text-sm text-gray-400 max-w-sm mx-auto mb-4">
              Create your first promotional discount coupon for store checkouts.
            </p>
            <button
              onClick={handleOpenCreate}
              className="bg-[#FF725E] text-black font-bold px-4 py-2 rounded-lg text-sm inline-flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Create First Coupon
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-[#141719] text-gray-400 uppercase text-xs border-b border-gray-800">
                <tr>
                  <th className="px-6 py-4">Coupon Code</th>
                  <th className="px-6 py-4">Discount</th>
                  <th className="px-6 py-4">Min Purchase</th>
                  <th className="px-6 py-4">Redemptions</th>
                  <th className="px-6 py-4">Expires</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {coupons.map((coupon) => {
                  const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();
                  return (
                    <tr key={coupon._id} className="hover:bg-[#202427] transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white bg-black/40 border border-gray-700 px-2.5 py-1 rounded text-sm tracking-wider">
                            {coupon.code}
                          </span>
                          <button
                            onClick={() => copyCode(coupon.code)}
                            title="Copy code"
                            className="text-gray-500 hover:text-white transition-colors"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        {coupon.description && (
                          <div className="text-xs text-gray-400 mt-1 max-w-xs truncate">
                            {coupon.description}
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4 font-semibold text-white">
                        {coupon.discountType === 'percentage' ? (
                          <span className="text-emerald-400 font-bold">
                            {coupon.discountValue}% OFF
                          </span>
                        ) : (
                          <span className="text-emerald-400 font-bold">
                            ${Number(coupon.discountValue).toFixed(2)} OFF
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4 text-gray-300">
                        {coupon.minOrderAmount > 0 ? (
                          <span>${Number(coupon.minOrderAmount).toFixed(2)}</span>
                        ) : (
                          <span className="text-gray-500">None</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <div className="text-white font-medium">
                          {coupon.usedCount || 0}{' '}
                          <span className="text-gray-500">/ {coupon.usageLimit || '∞'}</span>
                        </div>
                      </td>

                      <td className="px-6 py-4">
                        {coupon.expiresAt ? (
                          <span className={isExpired ? 'text-red-400 font-medium' : 'text-gray-300'}>
                            {new Date(coupon.expiresAt).toLocaleDateString()}
                            {isExpired && ' (Expired)'}
                          </span>
                        ) : (
                          <span className="text-gray-500">No Expiry</span>
                        )}
                      </td>

                      <td className="px-6 py-4">
                        <button
                          onClick={() => handleToggleStatus(coupon)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold transition-colors ${
                            coupon.isActive && !isExpired
                              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                              : 'bg-gray-800 text-gray-400 border border-gray-700'
                          }`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${
                              coupon.isActive && !isExpired ? 'bg-emerald-400' : 'bg-gray-500'
                            }`}
                          />
                          {coupon.isActive && !isExpired ? 'Active' : 'Disabled'}
                        </button>
                      </td>

                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenEdit(coupon)}
                            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded transition-colors"
                            title="Edit Coupon"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeleteConfirmId(coupon._id)}
                            className="p-1.5 text-gray-400 hover:text-red-400 hover:bg-red-500/10 rounded transition-colors"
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

      {/* Create / Edit Modal */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#1A1D1F] border border-gray-800 rounded-xl w-full max-w-lg p-6 overflow-hidden">
            <div className="flex items-center justify-between pb-4 border-b border-gray-800">
              <h3 className="text-lg font-bold text-white">
                {modalMode === 'create' ? 'Create New Promo Coupon' : 'Edit Coupon Details'}
              </h3>
              <button
                onClick={() => setModalMode(null)}
                className="text-gray-400 hover:text-white text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Coupon Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER25"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white font-mono uppercase focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Description</label>
                <input
                  type="text"
                  placeholder="e.g. 15% off summer merchandise launch"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Discount Type</label>
                  <select
                    value={formData.discountType}
                    onChange={(e) => setFormData({ ...formData, discountType: e.target.value })}
                    className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  >
                    <option value="percentage">Percentage (%)</option>
                    <option value="fixed">Fixed Amount ($)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">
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
                    className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Min Order Subtotal ($)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    placeholder="0 for none"
                    value={formData.minOrderAmount}
                    onChange={(e) => setFormData({ ...formData, minOrderAmount: e.target.value })}
                    className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-300 mb-1">Usage Limit</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="1000"
                    value={formData.usageLimit}
                    onChange={(e) => setFormData({ ...formData, usageLimit: e.target.value })}
                    className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-300 mb-1">Expiration Date</label>
                <input
                  type="date"
                  value={formData.expiresAt}
                  onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                  className="w-full bg-[#141719] border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="isActiveToggle"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="rounded bg-[#141719] border-gray-700 text-[#FF725E] focus:ring-0"
                />
                <label htmlFor="isActiveToggle" className="text-sm font-medium text-gray-200 cursor-pointer">
                  Activate coupon immediately
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-800">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 text-sm text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isCreating || isUpdating}
                  className="px-5 py-2 text-sm font-bold bg-[#FF725E] hover:bg-[#e66350] text-black rounded-lg transition-colors"
                >
                  {isCreating || isUpdating ? 'Saving...' : modalMode === 'create' ? 'Create Coupon' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div className="bg-[#1A1D1F] border border-gray-800 rounded-xl w-full max-w-sm p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-white mb-2">Delete Coupon?</h3>
            <p className="text-sm text-gray-400 mb-6">
              Are you sure you want to remove this coupon? Customers will no longer be able to redeem it.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setDeleteConfirmId(null)}
                className="px-4 py-2 text-sm text-gray-400 hover:text-white bg-gray-800 rounded-lg"
              >
                Cancel
              </button>
              <button
                disabled={isDeleting}
                onClick={() => handleDelete(deleteConfirmId)}
                className="px-5 py-2 text-sm font-bold bg-red-500 hover:bg-red-600 text-white rounded-lg"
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
