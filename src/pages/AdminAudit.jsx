import React, { useState, useMemo } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Search,
  Calendar,
  Bell,
  Activity,
  FileText,
  User,
  Copy,
  Check,
  X,
  Download,
  RefreshCw,
  Film,
  Package,
  CreditCard,
  ShoppingBag,
  Mic,
  AlertTriangle,
  Globe,
  Laptop,
  Eye,
  SlidersHorizontal,
  Info,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import Loader from '../components/Loader';
import { useGetAuditLogsQuery } from '../store/features/adminApi';
import BroadcastNotifications from './BroadcastNotifications';

export default function AdminAudit() {
  const [activeTab, setActiveTab] = useState('audit'); // Default to 'audit' view
  const [searchTerm, setSearchTerm] = useState('');
  const [actionCategory, setActionCategory] = useState('all');
  const [severityFilter, setSeverityFilter] = useState('all');
  const [dateRangeFilter, setDateRangeFilter] = useState('all'); // 'all' | 'today' | '7d' | '30d'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [selectedLog, setSelectedLog] = useState(null);
  const [copiedId, setCopiedId] = useState(null);

  // Calculate startDate from dateRangeFilter
  const dateParams = useMemo(() => {
    if (dateRangeFilter === 'today') {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      return { startDate: d.toISOString() };
    }
    if (dateRangeFilter === '7d') {
      const d = new Date();
      d.setDate(d.getDate() - 7);
      return { startDate: d.toISOString() };
    }
    if (dateRangeFilter === '30d') {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      return { startDate: d.toISOString() };
    }
    return {};
  }, [dateRangeFilter]);

  // Query audit logs with backend pagination & filtering support
  const {
    data: auditData,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useGetAuditLogsQuery({
    page: currentPage,
    limit: pageSize,
    action: actionCategory !== 'all' ? actionCategory : undefined,
    search: searchTerm.trim() || undefined,
    ...dateParams,
  });

  // Extract raw logs, pagination, stats
  const logs = useMemo(() => {
    if (!auditData) return [];
    if (Array.isArray(auditData)) return auditData;
    return auditData.logs || [];
  }, [auditData]);

  const pagination = useMemo(() => {
    if (auditData?.pagination) return auditData.pagination;
    return {
      total: logs.length,
      page: currentPage,
      limit: pageSize,
      pages: Math.ceil(logs.length / pageSize) || 1,
    };
  }, [auditData, logs.length, currentPage, pageSize]);

  const stats = useMemo(() => {
    if (auditData?.stats) return auditData.stats;
    return {
      totalAllTime: logs.length,
      filteredTotal: logs.length,
      categories: {},
    };
  }, [auditData, logs.length]);

  // Copy helper
  const copyToClipboard = (text, key) => {
    if (!text) return;
    navigator.clipboard.writeText(String(text));
    setCopiedId(key);
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Severity classification
  const getActionSeverity = (action = '') => {
    const act = action.toLowerCase();
    if (act.includes('purge') || act.includes('delete') || act.includes('suspend') || act.includes('ban') || act.includes('reject')) {
      return { label: 'Destructive', color: 'bg-rose-500/10 text-rose-400 border-rose-500/30' };
    }
    if (act.includes('create') || act.includes('approve') || act.includes('restore') || act.includes('link-owner')) {
      return { label: 'Creation', color: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' };
    }
    if (act.includes('broadcast') || act.includes('announce') || act.includes('push')) {
      return { label: 'Broadcast', color: 'bg-purple-500/10 text-purple-400 border-purple-500/30' };
    }
    return { label: 'Update', color: 'bg-amber-500/10 text-amber-300 border-amber-500/30' };
  };

  // Target entity icon
  const getTargetIcon = (targetType = '', action = '') => {
    const type = (targetType || action.split('.')[0] || '').toLowerCase();
    if (type.includes('media') || type.includes('movie') || type.includes('video')) {
      return <Film className="w-3.5 h-3.5 text-blue-400" />;
    }
    if (type.includes('artist')) {
      return <Mic className="w-3.5 h-3.5 text-pink-400" />;
    }
    if (type.includes('order')) {
      return <Package className="w-3.5 h-3.5 text-emerald-400" />;
    }
    if (type.includes('product')) {
      return <ShoppingBag className="w-3.5 h-3.5 text-amber-400" />;
    }
    if (type.includes('plan')) {
      return <CreditCard className="w-3.5 h-3.5 text-indigo-400" />;
    }
    if (type.includes('push') || type.includes('broadcast')) {
      return <Bell className="w-3.5 h-3.5 text-purple-400" />;
    }
    if (type.includes('user')) {
      return <User className="w-3.5 h-3.5 text-cyan-400" />;
    }
    return <FileText className="w-3.5 h-3.5 text-gray-400" />;
  };

  // Format relative timestamp
  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return 'N/A';
    const date = new Date(timestamp);
    const now = new Date();
    const diffSec = Math.floor((now - date) / 1000);
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
    return date.toLocaleDateString();
  };

  // Client-side filtering by severity if selected
  const filteredLogs = useMemo(() => {
    if (severityFilter === 'all') return logs;
    return logs.filter((log) => {
      const sev = getActionSeverity(log.action).label.toLowerCase();
      return sev === severityFilter.toLowerCase();
    });
  }, [logs, severityFilter]);

  // Export CSV
  const handleExportCSV = () => {
    if (filteredLogs.length === 0) return;
    const headers = [
      'Event ID',
      'Timestamp (UTC)',
      'Action',
      'Severity',
      'Target Type',
      'Target Label/Title',
      'Target ID',
      'Actor Username',
      'Actor Email',
      'Actor Role',
      'Client IP',
      'Modified Fields',
      'Audit Note',
    ];

    const rows = filteredLogs.map((log) => {
      const actorName = log.actor?.username || (typeof log.actor === 'string' ? log.actor : 'System');
      const actorEmail = log.actor?.email || '';
      const actorRole = log.actor?.role || 'admin';
      const severity = getActionSeverity(log.action).label;
      const targetType = log.targetType || log.action.split('.')[0] || 'resource';
      const targetTitle = log.targetTitle || log.details?.targetTitle || '';
      const fields = (log.fields || []).join('; ');
      const note = (log.details?.note || '').replace(/"/g, '""');

      return [
        `"${log._id}"`,
        `"${log.createdAt ? new Date(log.createdAt).toISOString() : ''}"`,
        `"${log.action || ''}"`,
        `"${severity}"`,
        `"${targetType}"`,
        `"${(targetTitle || '').replace(/"/g, '""')}"`,
        `"${log.target || ''}"`,
        `"${actorName}"`,
        `"${actorEmail}"`,
        `"${actorRole}"`,
        `"${log.ip || ''}"`,
        `"${fields}"`,
        `"${note}"`,
      ].join(',');
    });

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `system_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Export JSON
  const handleExportJSON = () => {
    if (filteredLogs.length === 0) return;
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(filteredLogs, null, 2))}`;
    const link = document.createElement('a');
    link.href = jsonString;
    link.download = `system_audit_logs_${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  };

  // High impact metrics calculation
  const metrics = useMemo(() => {
    let destructive = 0;
    let creations = 0;
    let updates = 0;
    let broadcasts = 0;

    logs.forEach((log) => {
      const sev = getActionSeverity(log.action).label;
      if (sev === 'Destructive') destructive++;
      else if (sev === 'Creation') creations++;
      else if (sev === 'Broadcast') broadcasts++;
      else updates++;
    });

    return { destructive, creations, updates, broadcasts };
  }, [logs]);

  return (
    <div className="bg-black text-white min-h-screen p-4 sm:p-6 lg:p-8 font-inter">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] flex-shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-lexend text-white">System Audit Trail</h1>
            <p className="text-xs sm:text-sm text-gray-400 mt-0.5">
              Cryptographically indexed administrative ledger tracking security, catalog, and configuration operations
            </p>
          </div>
        </div>

        {/* Global Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            disabled={isFetching}
            className="p-2 sm:px-3 sm:py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-xl text-xs font-medium border border-gray-800 transition-colors flex items-center gap-2"
            title="Refresh Audit Records"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-[#FF725E]' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>

          <button
            onClick={handleExportCSV}
            disabled={filteredLogs.length === 0}
            className="px-3 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-xl text-xs font-medium border border-gray-800 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            title="Download CSV spreadsheet"
          >
            <Download className="w-3.5 h-3.5 text-[#FF725E]" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportJSON}
            disabled={filteredLogs.length === 0}
            className="px-3 py-2 bg-gray-900 hover:bg-gray-800 text-gray-300 hover:text-white rounded-xl text-xs font-medium border border-gray-800 transition-colors flex items-center gap-1.5 shadow-sm disabled:opacity-50"
            title="Download JSON dump"
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">JSON</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-8 mb-6 border-b border-gray-800">
        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 text-sm sm:text-base font-semibold border-b-2 transition-colors font-lexend flex items-center gap-2 ${
            activeTab === 'audit'
              ? 'text-white border-[#FF725E]'
              : 'text-gray-400 border-transparent hover:text-gray-300'
          }`}
        >
          <Activity className="w-4 h-4 text-[#FF725E]" />
          <span>System Audit Logs</span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 ml-1">
            {pagination.total || 0}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('broadcast')}
          className={`pb-3 text-sm sm:text-base font-semibold border-b-2 transition-colors font-lexend flex items-center gap-2 ${
            activeTab === 'broadcast'
              ? 'text-white border-[#FF725E]'
              : 'text-gray-400 border-transparent hover:text-gray-300'
          }`}
        >
          <Bell className="w-4 h-4 text-purple-400" />
          <span>Broadcast Engine</span>
        </button>
      </div>

      {activeTab === 'broadcast' ? (
        <BroadcastNotifications />
      ) : (
        <div>
          {/* Executive Overview Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            <div className="bg-gradient-to-br from-gray-900 to-gray-950 p-4 rounded-2xl border border-gray-800 shadow-xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400 flex-shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-gray-400 text-xs font-medium truncate">Total Logged Events</p>
                <h3 className="text-xl sm:text-2xl font-bold font-lexend text-white mt-0.5">
                  {stats.totalAllTime || pagination.total || 0}
                </h3>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-900 to-gray-950 p-4 rounded-2xl border border-gray-800 shadow-xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center text-rose-400 flex-shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-gray-400 text-xs font-medium truncate">Destructive / Purge Events</p>
                <h3 className="text-xl sm:text-2xl font-bold font-lexend text-rose-400 mt-0.5">
                  {metrics.destructive}
                </h3>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-900 to-gray-950 p-4 rounded-2xl border border-gray-800 shadow-xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 flex-shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-gray-400 text-xs font-medium truncate">Creations & Restores</p>
                <h3 className="text-xl sm:text-2xl font-bold font-lexend text-emerald-400 mt-0.5">
                  {metrics.creations}
                </h3>
              </div>
            </div>

            <div className="bg-gradient-to-br from-gray-900 to-gray-950 p-4 rounded-2xl border border-gray-800 shadow-xl flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 flex-shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-gray-400 text-xs font-medium truncate">Updates & Broadcasts</p>
                <h3 className="text-xl sm:text-2xl font-bold font-lexend text-amber-300 mt-0.5">
                  {metrics.updates + metrics.broadcasts}
                </h3>
              </div>
            </div>
          </div>

          {/* Search & Dynamic Filter Bar */}
          <div className="bg-gray-900/80 border border-gray-800 rounded-2xl p-4 mb-6 backdrop-blur-sm space-y-3.5">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
              {/* Search Bar */}
              <div className="relative flex-1 max-w-xl">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by action, target title, target ID, actor email, IP or note..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full bg-gray-950 border border-gray-800 focus:border-[#FF725E] rounded-xl pl-10 pr-10 py-2.5 text-xs sm:text-sm text-white placeholder-gray-500 focus:outline-none transition-colors"
                />
                {searchTerm && (
                  <button
                    onClick={() => setSearchTerm('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Date Range Selector */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
                <div className="flex items-center gap-1.5 text-xs text-gray-400 mr-1 flex-shrink-0">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Window:</span>
                </div>
                {[
                  { label: 'All Time', value: 'all' },
                  { label: 'Today', value: 'today' },
                  { label: 'Last 7 Days', value: '7d' },
                  { label: 'Last 30 Days', value: '30d' },
                ].map((d) => (
                  <button
                    key={d.value}
                    onClick={() => {
                      setDateRangeFilter(d.value);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors border ${
                      dateRangeFilter === d.value
                        ? 'bg-[#FF725E] text-white border-[#FF725E]'
                        : 'bg-gray-950 text-gray-400 border-gray-800 hover:text-white hover:border-gray-700'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Pills & Severity Filter */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-800/60">
              {/* Category Pills */}
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs text-gray-500 mr-1 font-medium flex items-center gap-1">
                  <SlidersHorizontal className="w-3 h-3" /> Entity:
                </span>
                {[
                  { label: 'All', value: 'all' },
                  { label: 'Media', value: 'media' },
                  { label: 'Artist', value: 'artist' },
                  { label: 'Order', value: 'order' },
                  { label: 'Product', value: 'product' },
                  { label: 'Plan', value: 'plan' },
                  { label: 'User', value: 'user' },
                  { label: 'Push', value: 'push' },
                ].map((f) => (
                  <button
                    key={f.value}
                    onClick={() => {
                      setActionCategory(f.value);
                      setCurrentPage(1);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                      actionCategory === f.value
                        ? 'bg-white text-black font-semibold shadow-md'
                        : 'bg-gray-800/80 text-gray-400 hover:text-white hover:bg-gray-800'
                    }`}
                  >
                    {f.label}
                    {stats.categories?.[f.value] ? (
                      <span className="ml-1 text-[10px] opacity-75">({stats.categories[f.value]})</span>
                    ) : null}
                  </button>
                ))}
              </div>

              {/* Severity Pill Selector */}
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-gray-500 mr-1 font-medium">Impact:</span>
                {[
                  { label: 'All', value: 'all' },
                  { label: 'Destructive', value: 'destructive', color: 'text-rose-400' },
                  { label: 'Creations', value: 'creation', color: 'text-emerald-400' },
                  { label: 'Updates', value: 'update', color: 'text-amber-300' },
                ].map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setSeverityFilter(s.value)}
                    className={`px-2 py-0.5 rounded-lg text-xs font-medium transition-colors ${
                      severityFilter === s.value
                        ? 'bg-gray-700 text-white font-semibold'
                        : 'text-gray-400 hover:text-white'
                    }`}
                  >
                    <span className={s.color}>{s.label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Audit Log Table */}
          {isLoading ? (
            <div className="p-16 text-center">
              <Loader />
              <p className="text-xs text-gray-500 mt-3 font-mono">Querying immutable audit logs...</p>
            </div>
          ) : error ? (
            <div className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-rose-400 text-sm flex items-center justify-between">
              <div>
                <h4 className="font-semibold text-white">Failed to load audit records</h4>
                <p className="text-xs text-rose-300/80 mt-1">
                  {error.data?.message || error.message || 'Error communicating with audit microservice'}
                </p>
              </div>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium border border-gray-700"
              >
                Retry
              </button>
            </div>
          ) : filteredLogs.length === 0 ? (
            <div className="p-16 text-center text-gray-400 bg-gray-900/60 rounded-2xl border border-gray-800">
              <ShieldAlert className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <h4 className="text-base font-semibold text-white mb-1">No matching audit events found</h4>
              <p className="text-xs text-gray-500 max-w-sm mx-auto">
                No system audit events match your selected filters. Try clearing the search query or expanding the date window.
              </p>
            </div>
          ) : (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-2xl">
              {/* Desktop Table Header */}
              <div className="hidden lg:grid grid-cols-12 gap-3 px-5 py-3.5 bg-gray-950 border-b border-gray-800 text-[11px] font-semibold text-gray-400 uppercase tracking-wider font-lexend">
                <div className="col-span-2">Timestamp</div>
                <div className="col-span-2">Action / Severity</div>
                <div className="col-span-2">Actor (Operator)</div>
                <div className="col-span-3">Target Resource</div>
                <div className="col-span-2">Audit Context / Note</div>
                <div className="col-span-1 text-right">Details</div>
              </div>

              {/* Table Body */}
              <div className="divide-y divide-gray-800/80">
                {filteredLogs.map((log) => {
                  const severity = getActionSeverity(log.action);
                  const actorName = log.actor?.username || (typeof log.actor === 'string' ? log.actor.slice(-8) : 'System');
                  const actorEmail = log.actor?.email || '';
                  const actorRole = log.actor?.role || 'admin';
                  const targetType = log.targetType || log.action.split('.')[0] || 'resource';
                  const targetTitle = log.targetTitle || log.details?.targetTitle || null;

                  return (
                    <div
                      key={log._id}
                      onClick={() => setSelectedLog(log)}
                      className="grid grid-cols-1 lg:grid-cols-12 gap-3 px-4 sm:px-5 py-3.5 hover:bg-gray-800/50 transition-colors cursor-pointer items-center text-xs group"
                    >
                      {/* Timestamp */}
                      <div className="lg:col-span-2 flex items-center justify-between lg:block">
                        <div className="text-gray-200 font-medium">
                          {log.createdAt ? new Date(log.createdAt).toLocaleDateString() : 'N/A'}
                        </div>
                        <div className="text-[11px] text-gray-500 font-mono">
                          {log.createdAt ? new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : ''}
                        </div>
                      </div>

                      {/* Action & Severity Pill */}
                      <div className="lg:col-span-2 flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs text-white font-semibold group-hover:text-[#FF725E] transition-colors truncate">
                          {log.action}
                        </span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-medium ${severity.color}`}>
                          {severity.label}
                        </span>
                      </div>

                      {/* Actor Information */}
                      <div className="lg:col-span-2 flex items-center gap-2 min-w-0">
                        <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-[#FF725E]/20 to-purple-500/20 border border-gray-700 flex items-center justify-center text-[10px] font-bold text-gray-300 flex-shrink-0">
                          {actorName.charAt(0).toUpperCase()}
                        </div>
                        <div className="truncate min-w-0">
                          <p className="text-white font-medium truncate">{actorName}</p>
                          {actorEmail && <p className="text-[10px] text-gray-500 truncate">{actorEmail}</p>}
                        </div>
                      </div>

                      {/* Target Resource */}
                      <div className="lg:col-span-3 min-w-0">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          {getTargetIcon(targetType, log.action)}
                          <span className="text-[11px] font-semibold text-gray-300 capitalize">
                            {targetType}
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-white font-medium truncate">
                            {targetTitle || log.target || 'N/A'}
                          </p>
                          {log.target && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                copyToClipboard(log.target, `target-${log._id}`);
                              }}
                              className="text-gray-500 hover:text-white transition-colors"
                              title="Copy Target ID"
                            >
                              {copiedId === `target-${log._id}` ? (
                                <Check className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Context / Note / Changed Fields */}
                      <div className="lg:col-span-2 text-gray-400 text-xs truncate">
                        {log.details?.note ? (
                          <span className="text-gray-300 italic truncate block">"{log.details.note}"</span>
                        ) : log.fields?.length ? (
                          <span className="text-gray-500 truncate block">Fields: {log.fields.join(', ')}</span>
                        ) : (
                          <span className="text-gray-600 italic">No notes</span>
                        )}
                        {log.ip && (
                          <span className="text-[10px] font-mono text-gray-500 block mt-0.5">IP: {log.ip}</span>
                        )}
                      </div>

                      {/* View Details Button */}
                      <div className="lg:col-span-1 flex justify-end">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedLog(log);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-gray-800 hover:bg-[#FF725E] text-gray-300 hover:text-white transition-colors text-[11px] font-medium flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          <span>View</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Table Footer with Pagination */}
              <div className="flex flex-col sm:flex-row items-center justify-between px-5 py-3.5 bg-gray-950 border-t border-gray-800 gap-3 text-xs text-gray-400">
                <div className="flex items-center gap-2">
                  <span>Showing</span>
                  <select
                    value={pageSize}
                    onChange={(e) => {
                      setPageSize(Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1 text-white focus:outline-none"
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                    <option value={100}>100</option>
                  </select>
                  <span>
                    of <strong className="text-white">{pagination.total || filteredLogs.length}</strong> entries
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="mr-2">
                    Page <strong className="text-white">{pagination.page}</strong> of <strong className="text-white">{pagination.pages || 1}</strong>
                  </span>
                  <button
                    disabled={pagination.page <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={pagination.page >= pagination.pages}
                    onClick={() => setCurrentPage((p) => p + 1)}
                    className="p-1.5 rounded-lg bg-gray-900 border border-gray-800 text-gray-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Audit Event Inspector Modal */}
          {selectedLog && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md animate-fadeIn"
              onClick={(e) => {
                if (e.target === e.currentTarget) setSelectedLog(null);
              }}
              role="dialog"
              aria-modal="true"
            >
              <div className="relative w-full max-w-2xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl shadow-black/90 overflow-hidden flex flex-col max-h-[90vh]">
                {/* Modal Header */}
                <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800 bg-gray-950">
                  <div className="flex items-center gap-3 min-w-0 pr-3">
                    <div className="w-9 h-9 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] flex-shrink-0">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold font-lexend text-white">{selectedLog.action}</h3>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${getActionSeverity(selectedLog.action).color}`}>
                          {getActionSeverity(selectedLog.action).label}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-400 font-mono mt-0.5 flex items-center gap-1.5">
                        <span>Event ID:</span>
                        <span className="text-gray-300">{selectedLog._id}</span>
                        <button
                          onClick={() => copyToClipboard(selectedLog._id, 'modal-event-id')}
                          className="hover:text-white"
                          title="Copy Event ID"
                        >
                          {copiedId === 'modal-event-id' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        </button>
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedLog(null)}
                    className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
                  {/* Actor & Target Dual Card */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Actor Details */}
                    <div className="bg-gray-950 p-4 rounded-xl border border-gray-800">
                      <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
                        <User className="w-3.5 h-3.5 text-[#FF725E]" />
                        <span>Actor (Operator)</span>
                      </div>
                      <p className="text-sm font-bold text-white">
                        {selectedLog.actor?.username || (typeof selectedLog.actor === 'string' ? selectedLog.actor : 'System')}
                      </p>
                      {selectedLog.actor?.email && (
                        <p className="text-xs text-gray-400 mt-0.5">{selectedLog.actor.email}</p>
                      )}
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-gray-800 text-gray-300 font-medium capitalize">
                          Role: {selectedLog.actor?.role || 'admin'}
                        </span>
                        {selectedLog.actor?._id && (
                          <button
                            onClick={() => copyToClipboard(selectedLog.actor._id, 'modal-actor-id')}
                            className="text-[10px] text-gray-500 hover:text-gray-300 font-mono flex items-center gap-1"
                          >
                            <span>ID: {selectedLog.actor._id.slice(-6)}</span>
                            {copiedId === 'modal-actor-id' ? <Check className="w-2.5 h-2.5 text-emerald-400" /> : <Copy className="w-2.5 h-2.5" />}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Target Resource Details */}
                    <div className="bg-gray-950 p-4 rounded-xl border border-gray-800">
                      <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
                        {getTargetIcon(selectedLog.targetType, selectedLog.action)}
                        <span>Target Resource</span>
                      </div>
                      <p className="text-sm font-bold text-white truncate">
                        {selectedLog.targetTitle || selectedLog.details?.targetTitle || 'Entity Document'}
                      </p>
                      <p className="text-xs text-gray-400 capitalize mt-0.5">
                        Type: {selectedLog.targetType || selectedLog.action.split('.')[0] || 'Resource'}
                      </p>
                      <div className="mt-2 flex items-center gap-1.5 text-[11px] font-mono text-gray-400">
                        <span>ID: {selectedLog.target || 'N/A'}</span>
                        {selectedLog.target && (
                          <button
                            onClick={() => copyToClipboard(selectedLog.target, 'modal-target-id')}
                            className="hover:text-white"
                          >
                            {copiedId === 'modal-target-id' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Execution Network & Environment */}
                  <div className="bg-gray-950 p-4 rounded-xl border border-gray-800 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                    <div>
                      <span className="text-gray-500 text-[11px] block">Exact Timestamp</span>
                      <span className="font-mono text-gray-200">
                        {selectedLog.createdAt ? new Date(selectedLog.createdAt).toLocaleString() : 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[11px] block">Client IP Address</span>
                      <span className="font-mono text-gray-200">
                        {selectedLog.ip || '127.0.0.1 (Local)'}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 text-[11px] block">User Agent</span>
                      <span className="font-mono text-gray-200 truncate block" title={selectedLog.userAgent}>
                        {selectedLog.userAgent ? selectedLog.userAgent.slice(0, 30) + '...' : 'Browser / API'}
                      </span>
                    </div>
                  </div>

                  {/* Modified Fields */}
                  {selectedLog.fields && selectedLog.fields.length > 0 && (
                    <div>
                      <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 font-lexend">
                        Modified Document Fields ({selectedLog.fields.length})
                      </h4>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedLog.fields.map((field) => (
                          <span
                            key={field}
                            className="px-2.5 py-1 rounded-lg bg-gray-800 border border-gray-700 text-xs font-mono text-white"
                          >
                            {field}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Audit Note / Editorial Justification */}
                  {selectedLog.details?.note && (
                    <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-1">
                        <Info className="w-3.5 h-3.5" />
                        <span>Audit Note / Justification</span>
                      </div>
                      <p className="text-xs text-gray-200 leading-relaxed">
                        {selectedLog.details.note}
                      </p>
                    </div>
                  )}

                  {/* Raw Event JSON Inspector */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-semibold text-gray-400 uppercase tracking-wider font-lexend">
                        Raw Audit Record (JSON)
                      </h4>
                      <button
                        onClick={() => copyToClipboard(JSON.stringify(selectedLog, null, 2), 'raw-json')}
                        className="text-xs text-gray-400 hover:text-white flex items-center gap-1 transition-colors"
                      >
                        {copiedId === 'raw-json' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                        <span>Copy JSON</span>
                      </button>
                    </div>
                    <pre className="p-4 rounded-xl bg-black border border-gray-800 text-[11px] font-mono text-gray-300 overflow-x-auto max-h-48 leading-relaxed">
                      {JSON.stringify(selectedLog, null, 2)}
                    </pre>
                  </div>
                </div>

                {/* Modal Footer */}
                <div className="flex items-center justify-end px-6 py-3.5 border-t border-gray-800 bg-gray-950">
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="px-4 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-white text-xs font-medium border border-gray-700 transition-colors"
                  >
                    Close Inspector
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
