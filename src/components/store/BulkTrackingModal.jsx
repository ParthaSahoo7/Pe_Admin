import React, { useState } from 'react';
import { Upload, X, CheckCircle2, AlertCircle, Download, Loader2, FileSpreadsheet } from 'lucide-react';
import { toast } from 'react-toastify';
import { useBulkFulfillOrdersMutation } from '../../store/features/adminApi';

const SAMPLE_CSV = `orderId,carrier,trackingNumber,trackingUrl,status,statusNote
675000000000000000000001,USPS,9400111899223344556677,,shipped,Dispatched from warehouse`;

export default function BulkTrackingModal({ isOpen, onClose }) {
  const [csvText, setCsvText] = useState('');
  const [result, setResult] = useState(null);
  const [bulkFulfill, { isLoading }] = useBulkFulfillOrdersMutation();

  if (!isOpen) return null;

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'bulk-tracking-template.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleFilePick = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setCsvText(text);
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!csvText.trim()) {
      toast.error('Upload or paste CSV rows first.');
      return;
    }
    try {
      const data = await bulkFulfill({ csvText }).unwrap();
      setResult(data);
      toast.success(`Updated ${data.updatedCount} order(s) (${data.skippedCount} skipped).`);
    } catch (err) {
      toast.error(err?.data?.message || 'Bulk tracking upload failed.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl max-w-2xl w-full p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E]">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white font-lexend">Bulk Order Tracking CSV</h3>
              <p className="text-xs text-gray-400">
                Mark orders shipped/delivered in batches and email customers automatically.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-950 border border-gray-800 rounded-xl p-3 text-xs">
            <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-white font-semibold cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#FF725E]" />
              <span>Choose CSV File</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFilePick} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="inline-flex items-center gap-1.5 text-gray-300 hover:text-white font-medium"
            >
              <Download className="w-3.5 h-3.5 text-[#FF725E]" />
              <span>Download CSV Template</span>
            </button>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-300 mb-1.5">
              CSV Columns: <span className="font-mono text-gray-400">orderId,carrier,trackingNumber,trackingUrl,status,statusNote</span>
            </label>
            <textarea
              rows={7}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={SAMPLE_CSV}
              className="w-full bg-[#070A10] border border-gray-800 rounded-xl p-3 text-xs font-mono text-gray-100 placeholder-gray-600 focus:outline-none focus:border-[#FF725E]"
            />
          </div>

          {result && (
            <div className="bg-gray-950 border border-gray-800 rounded-xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-emerald-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" />
                  Updated: {result.updatedCount}
                </span>
                <span className="text-amber-300 flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  Skipped: {result.skippedCount}
                </span>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 text-[11px]">
                {(result.results || []).map((row) => (
                  <div
                    key={`${row.row}-${row.orderId}`}
                    className={`px-2.5 py-1.5 rounded-lg flex items-center justify-between gap-2 ${
                      row.status === 'updated'
                        ? 'bg-emerald-950/30 text-emerald-200'
                        : 'bg-rose-950/30 text-rose-200'
                    }`}
                  >
                    <span className="font-mono truncate">
                      Row {row.row}: {row.orderId || 'missing-id'}
                    </span>
                    <span className="truncate">
                      {row.status === 'updated'
                        ? `${row.nextStatus} · ${row.trackingNumber || 'updated'}`
                        : row.reason}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-xs font-semibold text-gray-200"
            >
              Close
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d47] disabled:opacity-50 text-xs font-semibold text-white inline-flex items-center gap-2"
            >
              {isLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{isLoading ? 'Processing...' : 'Apply Tracking Updates'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
