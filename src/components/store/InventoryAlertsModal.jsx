import React, { useState } from 'react';
import {
  AlertTriangle,
  X,
  Upload,
  Check,
  Loader2,
  PackageCheck,
  FileSpreadsheet,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetStoreInventoryAlertsQuery,
  useBulkUpdateStoreStockMutation,
} from '../../store/features/adminApi';

export default function InventoryAlertsModal({ isOpen, onClose }) {
  const { data, isLoading, refetch } = useGetStoreInventoryAlertsQuery(undefined, { skip: !isOpen });
  const [bulkUpdateStock, { isLoading: isSaving }] = useBulkUpdateStoreStockMutation();

  const [quickEdits, setQuickEdits] = useState({});
  const [csvText, setCsvText] = useState('');
  const [showCsv, setShowCsv] = useState(false);

  if (!isOpen) return null;

  const alerts = data?.alerts || [];
  const threshold = data?.threshold ?? 5;

  const keyFor = (a) => `${a.productId}:${a.variantKey || '__base'}`;

  const handleQuickSave = async (alertItem) => {
    const k = keyFor(alertItem);
    const nextQty = quickEdits[k];
    if (nextQty === undefined || nextQty === '') {
      toast.error('Enter a stock quantity first.');
      return;
    }
    try {
      await bulkUpdateStock({
        rows: [
          {
            productId: alertItem.productId,
            variantKey: alertItem.variantKey || '',
            stock: Number(nextQty),
          },
        ],
      }).unwrap();
      toast.success(`Restocked ${alertItem.productName}${alertItem.variantKey ? ` (${alertItem.variantKey})` : ''}`);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Restock failed.');
    }
  };

  const handleCsvFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvText(await file.text());
  };

  const handleCsvSubmit = async () => {
    if (!csvText.trim()) {
      toast.error('Paste or pick a CSV file first.');
      return;
    }
    try {
      const res = await bulkUpdateStock({ csvText }).unwrap();
      toast.success(`Bulk updated ${res.updatedCount} item(s) (${res.skippedCount} skipped).`);
      setCsvText('');
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Bulk CSV update failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl max-w-3xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-300">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-lexend">
                Variant Inventory Alerts &amp; Bulk Restock
              </h3>
              <p className="text-xs text-gray-400">
                Scans size/color variants and base stock at or below threshold ({threshold} units).
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowCsv((s) => !s)}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#FF725E]" />
              <span>{showCsv ? 'Hide CSV' : 'Bulk Stock CSV'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {showCsv && (
          <div className="mb-5 bg-gray-950 border border-gray-800 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-gray-300 font-medium">
                Columns: <code className="text-gray-400">productId,variantKey,stock,price</code> (variantKey optional)
              </span>
              <label className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-gray-700 text-white cursor-pointer">
                <Upload className="w-3.5 h-3.5 text-[#FF725E]" />
                <span>Pick CSV</span>
                <input type="file" accept=".csv,text/csv" onChange={handleCsvFile} className="hidden" />
              </label>
            </div>
            <textarea
              rows={4}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={'productId,variantKey,stock,price\n675000000000000000000010,M|Black,25,34.99'}
              className="w-full bg-[#070A10] border border-gray-800 rounded-lg p-2.5 text-xs font-mono text-gray-100"
            />
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleCsvSubmit}
                disabled={isSaving}
                className="px-3.5 py-1.5 rounded-lg bg-[#FF725E] hover:bg-[#ff5d47] text-xs font-semibold text-white inline-flex items-center gap-1.5"
              >
                {isSaving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Run Bulk Stock Update</span>
              </button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="py-12 text-center text-xs text-gray-400">Scanning inventory...</div>
        ) : alerts.length === 0 ? (
          <div className="py-12 text-center bg-gray-950 border border-gray-800 rounded-xl">
            <PackageCheck className="w-10 h-10 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-semibold text-white">All variants are well stocked</p>
            <p className="text-xs text-gray-400 mt-1">
              No active products or variants are at or below {threshold} units.
            </p>
          </div>
        ) : (
          <div className="space-y-2 max-h-[55vh] overflow-y-auto pr-1">
            {alerts.map((a) => {
              const k = keyFor(a);
              return (
                <div
                  key={k}
                  className="bg-gray-950 border border-gray-800 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-bold text-white truncate">{a.productName}</span>
                      {a.variantKey && (
                        <span className="text-[10px] px-2 py-0.5 rounded bg-gray-800 text-gray-200 font-mono">
                          Variant: {a.variantKey}
                        </span>
                      )}
                      <span
                        className={`text-[10px] px-2 py-0.5 rounded-full font-semibold ${
                          a.severity === 'out_of_stock'
                            ? 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                            : 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        {a.severity === 'out_of_stock' ? 'Out of Stock (0)' : `Low Stock (${a.stock})`}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      ID: <span className="font-mono">{a.productId}</span> · Total stock: {a.productTotalStock}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min="0"
                      placeholder="New qty"
                      value={quickEdits[k] ?? ''}
                      onChange={(e) => setQuickEdits((prev) => ({ ...prev, [k]: e.target.value }))}
                      className="w-24 bg-[#070A10] border border-gray-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-[#FF725E]"
                    />
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleQuickSave(a)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Restock</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
