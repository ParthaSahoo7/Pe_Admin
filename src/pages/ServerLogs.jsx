import React, { useEffect, useState } from 'react';
import {
  Terminal,
  RefreshCw,
  Search,
  AlertCircle,
  AlertTriangle,
  Info,
  Activity,
  Server,
  Download,
  Trash2,
  X,
  Copy,
  Check,
  Clock,
  Pause,
  Play,
  Filter,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { BASE_URL } from '../constant';
import {
  useGetBackendLogsQuery,
  useClearBackendLogsMutation,
} from '../store/features/adminApi';
import Loader from '../components/Loader';
import { subscribeAdminEvent } from '../realtime/socketClient';

const LEVEL_STYLES = {
  error: {
    label: 'ERROR',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    rowAccent: 'border-l-2 border-l-rose-500/70',
    icon: AlertCircle,
  },
  warn: {
    label: 'WARN',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    rowAccent: 'border-l-2 border-l-amber-500/60',
    icon: AlertTriangle,
  },
  info: {
    label: 'INFO',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    rowAccent: '',
    icon: Info,
  },
  http: {
    label: 'HTTP',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    rowAccent: '',
    icon: Activity,
  },
  debug: {
    label: 'DEBUG',
    badgeClass: 'bg-gray-700/40 text-gray-300 border-gray-700',
    rowAccent: '',
    icon: Terminal,
  },
};

function statusCodeClass(status) {
  const code = Number(status);
  if (!Number.isFinite(code)) return 'bg-gray-800 text-gray-300 border-gray-700';
  if (code >= 500) return 'bg-rose-500/15 text-rose-300 border-rose-500/30';
  if (code >= 400) return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  if (code >= 200 && code < 300) return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
  return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
}

function LogDetailModal({ entry, onClose, onFilterRequestId }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setCopied(false);
    if (!entry) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [entry, onClose]);

  if (!entry) return null;

  const lvl = LEVEL_STYLES[entry.level] || LEVEL_STYLES.info;
  const Icon = lvl.icon;
  const displayMessage =
    entry.message === 'HTTP request' && entry.method
      ? `${entry.method} ${entry.path || ''} returned status ${entry.status ?? '—'} in ${entry.durationMs ?? '—'} ms`
      : entry.message;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(entry, null, 2));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error('Clipboard copy unavailable.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-[#0E121A] border border-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between gap-3 bg-[#121824]">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${lvl.badgeClass}`}
            >
              <Icon className="w-3.5 h-3.5" />
              {lvl.label}
            </span>
            <h2 className="text-sm font-bold text-white truncate">
              {entry.method ? `${entry.method} ${entry.path}` : entry.message}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-medium text-gray-200 flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
              aria-label="Close log details"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-[#090C12] border border-gray-800/80 rounded-xl p-3.5">
            <div>
              <div className="text-gray-500 text-[11px]">Timestamp</div>
              <div className="text-gray-200 font-mono mt-0.5">
                {entry.timestamp ? new Date(entry.timestamp).toLocaleString() : '—'}
              </div>
            </div>
            <div>
              <div className="text-gray-500 text-[11px]">Server Container / Instance</div>
              <div className="text-gray-200 font-mono mt-0.5">{entry.instanceId || '—'}</div>
            </div>
            <div>
              <div className="text-gray-500 text-[11px]">Request ID</div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className="text-gray-200 font-mono truncate">{entry.requestId || '—'}</span>
                {entry.requestId && (
                  <button
                    type="button"
                    onClick={() => {
                      onFilterRequestId(entry.requestId);
                      onClose();
                    }}
                    className="text-[11px] font-semibold text-[#FF8675] hover:text-[#FF725E] shrink-0"
                  >
                    Trace Request
                  </button>
                )}
              </div>
            </div>
            <div>
              <div className="text-gray-500 text-[11px]">User ID / Latency</div>
              <div className="text-gray-200 font-mono mt-0.5">
                {entry.userId || 'guest'} · {entry.durationMs != null ? `${entry.durationMs} ms` : '—'}
              </div>
            </div>
          </div>

          <div>
            <div className="text-gray-400 font-semibold uppercase tracking-wider text-[11px] mb-1.5">
              Message
            </div>
            <pre className="p-3.5 rounded-xl bg-[#090C12] border border-gray-800 text-gray-100 font-mono whitespace-pre-wrap break-words leading-relaxed">
              {displayMessage}
            </pre>
          </div>

          {entry.stack && (
            <div>
              <div className="text-rose-300 font-semibold uppercase tracking-wider text-[11px] mb-1.5">
                Stack Trace
              </div>
              <pre className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/30 text-rose-200 font-mono whitespace-pre-wrap break-words leading-relaxed text-[11px]">
                {entry.stack}
              </pre>
            </div>
          )}

          {entry.meta && Object.keys(entry.meta).length > 0 && (
            <div>
              <div className="text-gray-400 font-semibold uppercase tracking-wider text-[11px] mb-1.5">
                Structured Metadata (Redacted)
              </div>
              <pre className="p-3.5 rounded-xl bg-[#090C12] border border-gray-800 text-cyan-200 font-mono whitespace-pre-wrap break-words leading-relaxed text-[11px]">
                {JSON.stringify(entry.meta, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ServerLogs() {
  const [level, setLevel] = useState('all');
  const [statusGroup, setStatusGroup] = useState('all');
  const [instanceId, setInstanceId] = useState('all');
  const [hours, setHours] = useState('24');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [livePolling, setLivePolling] = useState(true);
  const [selectedEntry, setSelectedEntry] = useState(null);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const queryParams = {
    level,
    statusGroup,
    instanceId,
    hours: hours === 'all' ? undefined : Number(hours),
    search: debouncedSearch,
    page,
    limit: 50,
  };

  const { data, isLoading, isFetching, refetch } = useGetBackendLogsQuery(queryParams);

  useEffect(() => {
    if (!livePolling) return undefined;
    let timer = null;
    const unsubscribe = subscribeAdminEvent('logs:append', () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        refetch();
      }, 300);
    });
    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, [livePolling, refetch]);
  const [clearLogs, { isLoading: isPurging }] = useClearBackendLogsMutation();

  const items = data?.items || [];
  const summary = data?.summary || {};
  const transport = data?.transport || {};
  const instances = data?.instances || [];
  const total = data?.total || 0;
  const totalPages = data?.pages || 1;

  const handleDownloadExport = async (format = 'txt') => {
    try {
      const sp = new URLSearchParams();
      if (level !== 'all') sp.set('level', level);
      if (statusGroup !== 'all') sp.set('statusGroup', statusGroup);
      if (instanceId !== 'all') sp.set('instanceId', instanceId);
      if (hours && hours !== 'all') sp.set('hours', hours);
      if (debouncedSearch) sp.set('search', debouncedSearch);
      sp.set('format', format);

      const token = localStorage.getItem('token');
      const res = await fetch(`${BASE_URL}/admin/logs/backend/export?${sp.toString()}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `pe_backend-logs.${format === 'json' ? 'json' : 'log'}`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${format.toUpperCase()} server logs.`);
    } catch {
      toast.error('Could not export server logs.');
    }
  };

  const handlePurge = async (olderThanDays) => {
    try {
      const res = await clearLogs(olderThanDays).unwrap();
      toast.success(`Removed ${res?.deletedCount ?? 0} log entry(ies).`);
      setConfirmPurgeOpen(false);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to purge logs.');
    }
  };

  if (isLoading) {
    return (
      <div className="bg-black text-white min-h-screen flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-[#FF725E] to-[#FF9B8A] flex items-center justify-center shadow-lg shadow-[#FF725E]/25 shrink-0">
            <Terminal className="w-5 h-5 text-white" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white">
                Backend Server Logs
              </h1>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                  transport.enabled
                    ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    transport.enabled ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                  }`}
                />
                {transport.enabled
                  ? `Winston Transport Active · ${transport.retentionDays || 14}d TTL`
                  : 'Transport Paused'}
              </span>
            </div>
            <p className="text-gray-400 text-sm mt-0.5">
              Centralized production runtime logs, API failures, and stack traces from pe_backend across all containers.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setLivePolling((prev) => !prev)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold border flex items-center gap-1.5 transition ${
              livePolling
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/20'
                : 'bg-[#0B0E14] text-gray-300 border-gray-800 hover:bg-gray-900'
            }`}
          >
            {livePolling ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{livePolling ? 'Live (5s)' : 'Paused'}</span>
          </button>

          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="px-3.5 py-2 rounded-xl bg-[#0B0E14] hover:bg-gray-900 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={() => handleDownloadExport('txt')}
            className="px-3.5 py-2 rounded-xl bg-[#0B0E14] hover:bg-gray-900 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#FF725E]" />
            <span>Export .log</span>
          </button>

          <button
            type="button"
            onClick={() => setConfirmPurgeOpen((v) => !v)}
            className="px-3.5 py-2 rounded-xl bg-[#0B0E14] hover:bg-rose-950/40 border border-gray-800 hover:border-rose-500/40 text-xs font-semibold text-gray-300 hover:text-rose-300 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Purge</span>
          </button>
        </div>
      </div>

      {confirmPurgeOpen && (
        <div className="p-4 rounded-2xl bg-[#121620] border border-rose-500/30 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-gray-200">
            <strong className="text-white">Purge Backend Logs:</strong> Logs auto-expire after 14 days, or clean them now.
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isPurging}
              onClick={() => handlePurge(7)}
              className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-xs font-semibold text-amber-300"
            >
              Delete &gt; 7 Days
            </button>
            <button
              type="button"
              disabled={isPurging}
              onClick={() => handlePurge(0)}
              className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white"
            >
              {isPurging ? 'Clearing...' : 'Clear All Logs'}
            </button>
            <button
              type="button"
              onClick={() => setConfirmPurgeOpen(false)}
              className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-xs font-medium text-gray-300"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Events (Last 24h)</span>
            <Activity className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white mt-2">
            {(summary.last24hTotal ?? 0).toLocaleString()}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">
            Level: <span className="text-gray-300 uppercase">{transport.level || 'info'}</span> · Queue: {transport.bufferedCount || 0}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Errors (24h / 1h)</span>
            <AlertCircle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-rose-300 mt-2">
            {summary.last24hErrors ?? 0}
            <span className="text-sm font-normal text-gray-400 ml-2">
              ({summary.last1hErrors ?? 0} in 1h)
            </span>
          </div>
          <div className="text-[11px] text-gray-500 mt-1">Includes 5xx responses &amp; exceptions</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Warnings (24h)</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-amber-300 mt-2">
            {summary.last24hWarnings ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">Includes 4xx responses &amp; runtime warnings</div>
        </div>

        <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
          <div className="flex items-center justify-between text-xs text-gray-400">
            <span>Server Containers</span>
            <Server className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold font-lexend text-white mt-2">
            {summary.activeInstances ?? 0}
          </div>
          <div className="text-[11px] text-gray-500 mt-1 truncate">
            Current: <span className="font-mono text-gray-300">{transport.currentInstance || 'local'}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90 space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search message, /api/v1 path, requestId, userId, or stack..."
              className="w-full bg-[#06080C] border border-gray-800 rounded-xl pl-10 pr-8 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={statusGroup}
            onChange={(e) => {
              setStatusGroup(e.target.value);
              setPage(1);
            }}
            className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="all">All Status Codes</option>
            <option value="2xx">2xx Success</option>
            <option value="4xx">4xx Client / Auth</option>
            <option value="5xx">5xx Server Errors</option>
          </select>

          <select
            value={hours}
            onChange={(e) => {
              setHours(e.target.value);
              setPage(1);
            }}
            className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
          >
            <option value="1">Last 1 Hour</option>
            <option value="6">Last 6 Hours</option>
            <option value="24">Last 24 Hours</option>
            <option value="168">Last 7 Days</option>
            <option value="all">All (14d Max)</option>
          </select>

          {instances.length > 0 && (
            <select
              value={instanceId}
              onChange={(e) => {
                setInstanceId(e.target.value);
                setPage(1);
              }}
              className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E] max-w-[200px]"
            >
              <option value="all">All Instances ({instances.length})</option>
              {instances.map((inst) => (
                <option key={inst} value={inst}>
                  {inst}
                </option>
              ))}
            </select>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 mr-1">
              <Filter className="w-3 h-3" /> Level:
            </span>
            {['all', 'error', 'warn', 'info', 'http', 'debug'].map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => {
                  setLevel(lvl);
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wide border transition ${
                  level === lvl
                    ? 'bg-[#FF725E] text-white border-[#FF725E]'
                    : 'bg-[#06080C] text-gray-400 border-gray-800 hover:text-white'
                }`}
              >
                {lvl}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-gray-400">
            Showing <strong className="text-white">{items.length}</strong> of{' '}
            <strong className="text-white">{total.toLocaleString()}</strong> matching logs
          </div>
        </div>
      </div>

      {/* Log Stream Table */}
      <div className="rounded-2xl bg-[#0B0E14] border border-gray-800/90 overflow-hidden">
        {items.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Terminal className="w-8 h-8 text-gray-600 mx-auto" />
            <div className="text-sm font-semibold text-gray-300">No matching backend logs found</div>
            <p className="text-xs text-gray-500 max-w-md mx-auto">
              Try clearing your search or expanding the time window. As API requests and server events run, Winston streams them here automatically.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111520] text-gray-400 uppercase text-[11px] border-b border-gray-800">
                <tr>
                  <th className="py-3 px-4 w-44">Time</th>
                  <th className="py-3 px-3 w-24">Level</th>
                  <th className="py-3 px-3 w-64">Endpoint / Source</th>
                  <th className="py-3 px-3">Message</th>
                  <th className="py-3 px-3 w-36">Container</th>
                  <th className="py-3 px-4 w-24 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {items.map((entry) => {
                  const lvl = LEVEL_STYLES[entry.level] || LEVEL_STYLES.info;
                  const Icon = lvl.icon;
                  const ts = entry.timestamp ? new Date(entry.timestamp) : null;
                  return (
                    <tr
                      key={entry._id}
                      onClick={() => setSelectedEntry(entry)}
                      className={`hover:bg-[#131926] cursor-pointer transition-colors ${lvl.rowAccent}`}
                    >
                      <td className="py-3 px-4 font-mono text-[11px] text-gray-400 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-3 h-3 text-gray-600 shrink-0" />
                          <span>{ts ? ts.toLocaleTimeString() : '—'}</span>
                        </div>
                        <div className="text-[10px] text-gray-600 pl-4">
                          {ts ? ts.toLocaleDateString() : ''}
                        </div>
                      </td>

                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${lvl.badgeClass}`}
                        >
                          <Icon className="w-3 h-3" />
                          {lvl.label}
                        </span>
                      </td>

                      <td className="py-3 px-3">
                        {entry.method ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-gray-800 text-gray-200 font-mono text-[10px] font-bold">
                              {entry.method}
                            </span>
                            {entry.status != null && (
                              <span
                                className={`px-1.5 py-0.5 rounded border font-mono text-[10px] font-bold ${statusCodeClass(
                                  entry.status
                                )}`}
                              >
                                {entry.status}
                              </span>
                            )}
                            {entry.durationMs != null && (
                              <span className="text-[10px] text-gray-500 font-mono">
                                {Math.round(entry.durationMs)}ms
                              </span>
                            )}
                            <div className="w-full font-mono text-[11px] text-gray-300 truncate max-w-[240px]">
                              {entry.path}
                            </div>
                          </div>
                        ) : (
                          <span className="text-[11px] text-gray-500 font-mono">
                            {entry.service || 'pe_backend'}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-3">
                        <div className="text-gray-100 font-medium line-clamp-2 break-words max-w-xl">
                          {entry.message === 'HTTP request' && entry.method
                            ? `${entry.method} ${entry.path || ''} (${entry.status ?? '—'}) · ${entry.durationMs ?? '—'} ms`
                            : entry.message}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {entry.stack && (
                            <span className="text-[10px] font-semibold text-rose-400">
                              Has stack trace
                            </span>
                          )}
                          {entry.requestId && (
                            <span className="text-[10px] font-mono text-gray-500">
                              req:{entry.requestId.slice(0, 8)}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 font-mono text-[11px] text-gray-400 truncate max-w-[140px]">
                        {entry.instanceId || '—'}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedEntry(entry);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-800 text-[11px] font-medium text-gray-300"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 border-t border-gray-800 flex items-center justify-between text-xs text-gray-400">
            <span>
              Page <strong className="text-white">{page}</strong> of{' '}
              <strong className="text-white">{totalPages}</strong>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg bg-[#06080C] border border-gray-800 text-white disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg bg-[#06080C] border border-gray-800 text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <LogDetailModal
        entry={selectedEntry}
        onClose={() => setSelectedEntry(null)}
        onFilterRequestId={(reqId) => {
          setSearchInput(reqId);
          setPage(1);
        }}
      />
    </div>
  );
}
