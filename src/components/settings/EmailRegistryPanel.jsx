import React, { useEffect, useMemo, useState } from 'react';
import {
  Mail,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Search,
  Send,
  Monitor,
  Smartphone,
  Code2,
  FileText,
  Eye,
  RefreshCw,
  Bell,
  Server,
  ShieldCheck,
  X,
  ArrowUpRight,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { Link } from 'react-router-dom';
import {
  useGetEmailRegistryQuery,
  useSendEmailTemplateTestMutation,
} from '../../store/features/adminApi';
import Loader from '../Loader';

const STATUS_META = {
  configured: {
    label: 'Email Configured',
    shortLabel: 'Active',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    dotClass: 'bg-emerald-400',
    icon: CheckCircle2,
  },
  in_app_only: {
    label: 'In-App Only (No Email)',
    shortLabel: 'In-App Only',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    dotClass: 'bg-amber-400',
    icon: Bell,
  },
  missing: {
    label: 'Email Not Configured',
    shortLabel: 'Missing',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    dotClass: 'bg-rose-400',
    icon: AlertCircle,
  },
};

function EmailPreviewModal({
  scenario,
  transport,
  adminEmail,
  onClose,
  onSendTest,
  isSendingTest,
}) {
  const [previewMode, setPreviewMode] = useState('html'); // 'html' | 'text' | 'source'
  const [viewportMode, setViewportMode] = useState('desktop'); // 'desktop' | 'mobile'
  const [testRecipient, setTestRecipient] = useState(adminEmail || '');

  useEffect(() => {
    setPreviewMode('html');
    setViewportMode('desktop');
    setTestRecipient((prev) => prev || adminEmail || '');
  }, [scenario?.id, adminEmail]);

  useEffect(() => {
    if (!scenario) return undefined;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [scenario, onClose]);

  if (!scenario) return null;

  const meta = STATUS_META[scenario.status] || STATUS_META.missing;
  const StatusIcon = meta.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
    >
      <div className="relative w-full max-w-4xl bg-gradient-to-b from-gray-900 via-gray-900 to-gray-950 border border-gray-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-gray-800 bg-gray-950 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#FF725E]/15 border border-[#FF725E]/30 flex items-center justify-center text-[#FF725E] shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-bold font-lexend text-white truncate">
                  {scenario.name}
                </h3>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                >
                  <StatusIcon className="w-3 h-3" />
                  <span>{meta.label}</span>
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">
                {scenario.category} &bull; Recipient: <span className="text-gray-200">{scenario.recipient}</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-gray-400 hover:text-white rounded-xl hover:bg-gray-800 transition-colors shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs sm:text-sm">
          <p className="text-xs sm:text-sm text-gray-300 leading-relaxed">
            {scenario.description}
          </p>

          {/* Triggers & Implementation Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800">
              <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block mb-1.5">
                Trigger Endpoints &amp; Events
              </span>
              <ul className="space-y-1">
                {(scenario.triggers || []).map((t) => (
                  <li key={t} className="font-mono text-[11px] text-gray-200 break-all">
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800">
              <span className="text-[10px] uppercase tracking-wider font-bold text-gray-500 block mb-1.5">
                Code Location &amp; Variables
              </span>
              <p className="font-mono text-[11px] text-[#FF8675] break-all">
                {scenario.sourceFile}
              </p>
              <p className="text-[11px] text-gray-400 mt-1">
                Handler: <span className="font-mono text-gray-200">{scenario.functionName}</span>
              </p>
              {scenario.variables?.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-2">
                  {scenario.variables.map((v) => (
                    <span
                      key={v}
                      className="px-2 py-0.5 rounded bg-gray-800 text-gray-300 font-mono text-[10px]"
                    >
                      {v}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {scenario.preview ? (
            <>
              {/* Envelope Info */}
              <div className="p-3.5 rounded-xl bg-gray-950 border border-gray-800 space-y-1.5 text-xs">
                <div className="flex items-start gap-2">
                  <span className="text-gray-500 w-16 shrink-0">From:</span>
                  <span className="font-mono text-gray-200 break-all">{transport.senderAddress}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-gray-500 w-16 shrink-0">Subject:</span>
                  <span className="font-semibold text-white">{scenario.preview.subject}</span>
                </div>
              </div>

              {/* View Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex items-center gap-1 bg-gray-950 p-1 rounded-xl border border-gray-800">
                  {[
                    { id: 'html', label: 'Visual Preview', icon: Eye },
                    { id: 'text', label: 'Plain Text', icon: FileText },
                    { id: 'source', label: 'HTML Source', icon: Code2 },
                  ].map((mode) => {
                    const Icon = mode.icon;
                    const active = previewMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setPreviewMode(mode.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition ${
                          active ? 'bg-[#FF725E] text-black' : 'text-gray-400 hover:text-white'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>

                {previewMode === 'html' && (
                  <div className="inline-flex items-center gap-1 bg-gray-950 p-1 rounded-xl border border-gray-800">
                    <button
                      type="button"
                      onClick={() => setViewportMode('desktop')}
                      className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 ${
                        viewportMode === 'desktop'
                          ? 'bg-white/10 text-white font-semibold'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Monitor className="w-3.5 h-3.5" />
                      <span>Desktop</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewportMode('mobile')}
                      className={`px-2.5 py-1.5 rounded-lg text-xs flex items-center gap-1 ${
                        viewportMode === 'mobile'
                          ? 'bg-white/10 text-white font-semibold'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Mobile (375px)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Rendered Email Canvas */}
              {previewMode === 'html' && (
                <div className="bg-[#0B0E14] border border-gray-800 rounded-2xl p-4 flex justify-center overflow-x-auto">
                  <iframe
                    title={`${scenario.name} preview`}
                    sandbox=""
                    srcDoc={scenario.preview.html}
                    className="bg-white rounded-xl border border-gray-700 transition-all duration-200 shadow-xl"
                    style={{
                      width: viewportMode === 'mobile' ? '375px' : '100%',
                      height: '520px',
                    }}
                  />
                </div>
              )}

              {previewMode === 'text' && (
                <pre className="bg-gray-950 border border-gray-800 rounded-xl p-4 text-xs text-gray-200 whitespace-pre-wrap font-mono leading-relaxed">
                  {scenario.preview.text}
                </pre>
              )}

              {previewMode === 'source' && (
                <pre className="bg-gray-950 border border-gray-800 rounded-xl p-4 text-[11px] text-cyan-200 overflow-x-auto max-h-[460px] font-mono leading-relaxed">
                  {scenario.preview.html}
                </pre>
              )}

              {/* Send Test Preview Bar */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSendTest(scenario, testRecipient);
                }}
                className="p-4 rounded-xl bg-gray-950 border border-gray-800 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-white">Send Test Preview to Inbox</p>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Sends this exact rendered template prefixed with <span className="font-mono">[TEST PREVIEW]</span>.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                  <input
                    type="email"
                    value={testRecipient}
                    onChange={(e) => setTestRecipient(e.target.value)}
                    placeholder={adminEmail || 'you@domain.com'}
                    className="bg-gray-900 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#FF725E] min-w-[220px]"
                  />
                  <button
                    type="submit"
                    disabled={isSendingTest || !transport.configured}
                    className="px-4 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] disabled:opacity-50 text-xs font-bold text-black flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingTest ? 'Sending...' : 'Send Preview'}</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div
              className={`rounded-2xl border p-5 space-y-3 ${
                scenario.status === 'in_app_only'
                  ? 'bg-amber-950/20 border-amber-700/40'
                  : 'bg-rose-950/20 border-rose-700/40'
              }`}
            >
              <div className="flex items-start gap-3">
                <AlertTriangle
                  className={`w-5 h-5 mt-0.5 shrink-0 ${
                    scenario.status === 'in_app_only' ? 'text-amber-300' : 'text-rose-300'
                  }`}
                />
                <div>
                  <h4 className="text-sm font-bold text-white">
                    {scenario.status === 'in_app_only'
                      ? 'Sent to In-App Notification Bell Only — Email Missing'
                      : 'No Email Template Configured for This Scenario'}
                  </h4>
                  <p className="text-xs text-gray-300 mt-1.5 leading-relaxed">
                    {scenario.recommendedAction}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-gray-400">
                  Active channels:{' '}
                  <strong className="text-white">
                    {scenario.deliveryChannels?.length
                      ? scenario.deliveryChannels.join(', ')
                      : 'None'}
                  </strong>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    to="/broadcast"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <span>Push Broadcasts</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                  <Link
                    to="/settings"
                    onClick={onClose}
                    className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-white font-semibold inline-flex items-center gap-1"
                  >
                    <span>Legal Contact Emails</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function EmailRegistryPanel({ adminEmail = '' }) {
  const { data: registry, isLoading, isFetching, error, refetch } = useGetEmailRegistryQuery();
  const [sendTemplateTest, { isLoading: isSendingTest }] = useSendEmailTemplateTestMutation();

  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [modalScenario, setModalScenario] = useState(null);

  const scenarios = useMemo(
    () => (Array.isArray(registry?.scenarios) ? registry.scenarios : []),
    [registry?.scenarios]
  );

  const categories = useMemo(() => {
    const set = new Set(scenarios.map((s) => s.category).filter(Boolean));
    return ['all', ...Array.from(set)];
  }, [scenarios]);

  const filteredScenarios = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scenarios.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (!q) return true;
      const haystack = [
        item.name,
        item.category,
        item.recipient,
        item.description,
        item.sourceFile,
        ...(item.triggers || []),
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [scenarios, statusFilter, categoryFilter, search]);

  const handleSendTest = async (scenario, rawRecipient) => {
    if (!scenario?.testable) return;
    const recipient = (rawRecipient || adminEmail || '').trim();
    if (!recipient || !recipient.includes('@')) {
      toast.error('Enter a valid recipient email address.');
      return;
    }
    try {
      const res = await sendTemplateTest({
        templateId: scenario.id,
        email: recipient,
      }).unwrap();
      toast.success(`Test preview delivered to ${res?.recipient || recipient}`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to send test preview email');
    }
  };

  if (isLoading) {
    return (
      <div className="p-16 flex justify-center">
        <Loader />
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-rose-950/20 border border-rose-800/40 rounded-2xl p-6 text-sm text-rose-200 flex items-center justify-between gap-4">
        <div>
          <p className="font-bold">Could not load Email Registry &amp; Previews</p>
          <p className="text-xs text-rose-300/80 mt-1">
            {error?.data?.message || 'Check your backend deployment or network connection.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="px-4 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  const transport = registry?.transport || {};
  const summary = registry?.summary || {};

  return (
    <div className="space-y-5">
      {/* Top 4 Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Configured Emails</span>
            <span className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-lexend text-white mt-2">
            {summary.configuredCount ?? 0}
            <span className="text-xs font-medium text-gray-500 ml-1.5">
              / {summary.totalScenarios ?? 0}
            </span>
          </p>
          <p className="text-[11px] text-emerald-300 mt-1">
            {summary.coveragePercent ?? 0}% scenario coverage
          </p>
        </div>

        <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">In-App Only (No Email)</span>
            <span className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center">
              <Bell className="w-4 h-4 text-amber-400" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-lexend text-white mt-2">
            {summary.inAppOnlyCount ?? 0}
          </p>
          <p className="text-[11px] text-amber-300 mt-1">
            In-app bell only — no inbox copy
          </p>
        </div>

        <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">Missing Email Gaps</span>
            <span className="w-8 h-8 rounded-xl bg-rose-500/10 border border-rose-500/25 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            </span>
          </div>
          <p className="text-2xl font-extrabold font-lexend text-white mt-2">
            {summary.missingCount ?? 0}
          </p>
          <p className="text-[11px] text-rose-300 mt-1">
            No email configured yet
          </p>
        </div>

        <div className="bg-gradient-to-br from-gray-900 to-gray-950 border border-gray-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-gray-400 font-medium">SMTP Delivery</span>
            <span
              className={`w-8 h-8 rounded-xl border flex items-center justify-center ${
                transport.configured
                  ? 'bg-emerald-500/10 border-emerald-500/25'
                  : 'bg-rose-500/10 border-rose-500/25'
              }`}
            >
              <Server className={`w-4 h-4 ${transport.configured ? 'text-emerald-400' : 'text-rose-400'}`} />
            </span>
          </div>
          <p className="text-sm font-bold text-white mt-2 truncate">
            {transport.configured ? 'Connected (Gmail SMTP)' : 'Missing SMTP Credentials'}
          </p>
          <p className="text-[11px] text-gray-400 mt-1 truncate" title={transport.senderAddress}>
            {transport.senderAddress || 'No sender configured'}
          </p>
        </div>
      </div>

      {/* Contact Emails & Refresh Strip */}
      <div className="bg-gray-900/70 border border-gray-800 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-gray-300 font-semibold">
            <ShieldCheck className="w-4 h-4 text-[#FF725E]" />
            Public Contact Addresses:
          </span>
          <span className="text-gray-400">
            Support:{' '}
            <strong className={transport.supportEmail ? 'text-white' : 'text-amber-300'}>
              {transport.supportEmail || 'Not set'}
            </strong>
          </span>
          <span className="text-gray-400">
            Legal:{' '}
            <strong className={transport.legalEmail ? 'text-white' : 'text-amber-300'}>
              {transport.legalEmail || 'Not set'}
            </strong>
          </span>
          <span className="text-gray-400">
            Privacy:{' '}
            <strong className={transport.privacyEmail ? 'text-white' : 'text-amber-300'}>
              {transport.privacyEmail || 'Not set'}
            </strong>
          </span>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="px-3 py-1.5 rounded-xl bg-gray-950 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-gray-900/70 border border-gray-800 rounded-2xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { key: 'all', label: `All (${summary.totalScenarios ?? scenarios.length})` },
              { key: 'configured', label: `Configured (${summary.configuredCount ?? 0})` },
              { key: 'in_app_only', label: `In-App Only (${summary.inAppOnlyCount ?? 0})` },
              { key: 'missing', label: `Missing Gaps (${summary.missingCount ?? 0})` },
            ].map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
                    active
                      ? 'bg-[#FF725E] text-black border-[#FF725E]'
                      : 'bg-gray-950 text-gray-300 border-gray-800 hover:border-gray-700'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search scenarios, routes, roles..."
              className="w-full bg-gray-950 border border-gray-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-gray-800/80">
          <span className="text-[11px] text-gray-500 mr-1 font-medium">Category:</span>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                categoryFilter === cat
                  ? 'bg-white/10 text-white border border-white/20'
                  : 'text-gray-400 hover:text-white border border-transparent'
              }`}
            >
              {cat === 'all' ? 'All Categories' : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Full-Width Scannable Registry Table */}
      <div className="bg-gray-900/70 border border-gray-800 rounded-2xl overflow-hidden">
        {filteredScenarios.length === 0 ? (
          <div className="p-12 text-center text-xs text-gray-400">
            No email scenarios match your current filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-gray-950/80 border-b border-gray-800 text-[11px] uppercase tracking-wider text-gray-400">
                  <th className="py-3.5 px-4 font-semibold">Scenario &amp; Purpose</th>
                  <th className="py-3.5 px-4 font-semibold">Category</th>
                  <th className="py-3.5 px-4 font-semibold">Recipient</th>
                  <th className="py-3.5 px-4 font-semibold">Primary Trigger</th>
                  <th className="py-3.5 px-4 font-semibold">Email Status</th>
                  <th className="py-3.5 px-4 font-semibold text-right">Preview / Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800/70">
                {filteredScenarios.map((item) => {
                  const meta = STATUS_META[item.status] || STATUS_META.missing;
                  const Icon = meta.icon;
                  const hasPreview = Boolean(item.preview);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setModalScenario(item)}
                      className="hover:bg-gray-800/40 cursor-pointer transition-colors"
                    >
                      <td className="py-3.5 px-4 max-w-xs">
                        <div className="font-bold text-white text-sm">{item.name}</div>
                        <div className="text-[11px] text-gray-400 mt-0.5 line-clamp-1">
                          {item.description}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 rounded-lg bg-gray-950 border border-gray-800 text-gray-300 text-[11px] font-medium">
                          {item.category}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-300 whitespace-nowrap">
                        {item.recipient}
                      </td>
                      <td className="py-3.5 px-4 max-w-[230px]">
                        <span className="font-mono text-[11px] text-gray-400 block truncate">
                          {item.triggers?.[0] || item.sourceFile}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{meta.shortLabel}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setModalScenario(item);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                            hasPreview
                              ? 'bg-[#FF725E] hover:bg-[#ff5d46] text-black border-[#FF725E]'
                              : 'bg-gray-950 hover:bg-gray-800 text-gray-200 border-gray-700'
                          }`}
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>{hasPreview ? 'Preview Email' : 'Inspect Gap'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Preview / Gap Audit Modal */}
      <EmailPreviewModal
        scenario={modalScenario}
        transport={transport}
        adminEmail={adminEmail}
        onClose={() => setModalScenario(null)}
        onSendTest={handleSendTest}
        isSendingTest={isSendingTest}
      />
    </div>
  );
}
