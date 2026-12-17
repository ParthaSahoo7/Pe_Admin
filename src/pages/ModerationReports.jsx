import React, { useState } from 'react';
import {
  ShieldAlert,
  Search,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Ban,
  Trash2,
  Eye,
  X,
  Mail,
  MessageSquare,
  AlertTriangle,
  Clock,
  Film,
  Music,
  Mic,
  Star,
  UserX,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  useGetAdminReportsQuery,
  useGetAdminReportDetailQuery,
  useResolveAdminReportMutation,
  useGetAdminSupportMessagesQuery,
  useUpdateAdminSupportMessageMutation,
} from '../store/features/adminApi';
import Loader from '../components/Loader';

const STATUS_BADGE = {
  open: 'bg-rose-500/15 text-rose-300 border-rose-500/35',
  under_review: 'bg-amber-500/15 text-amber-300 border-amber-500/35',
  resolved_removed: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35',
  resolved_suspended: 'bg-purple-500/15 text-purple-300 border-purple-500/35',
  dismissed: 'bg-gray-800 text-gray-400 border-gray-700',
};

const STATUS_LABEL = {
  open: 'Open',
  under_review: 'Under Review',
  resolved_removed: 'Content Removed',
  resolved_suspended: 'Account Suspended',
  dismissed: 'Dismissed',
};

const REASON_LABEL = {
  inappropriate_content: 'Inappropriate Content',
  harassment: 'Harassment / Abuse',
  hate_speech: 'Hate Speech',
  spam: 'Spam / Scam',
  copyright: 'Copyright Infringement',
  misleading: 'Misleading Info',
  other: 'Other',
};

function getTargetBadge(report) {
  if (report.targetType === 'review') {
    return { label: 'Merch Review', icon: Star, cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' };
  }
  if (report.targetType === 'artist') {
    return { label: 'Artist Profile', icon: UserX, cls: 'bg-purple-500/15 text-purple-300 border-purple-500/30' };
  }
  if (report.targetType === 'user') {
    return { label: 'User Account', icon: UserX, cls: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30' };
  }
  const mt = report.targetMediaType;
  if (mt === 'movie') return { label: 'Video', icon: Film, cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' };
  if (mt === 'podcast') return { label: 'Podcast', icon: Mic, cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' };
  return { label: 'Music', icon: Music, cls: 'bg-[#FF725E]/15 text-[#FF8675] border-[#FF725E]/30' };
}

function ReportInvestigationModal({ reportId, onClose }) {
  const [note, setNote] = useState('');
  const { data, isLoading, error, refetch } = useGetAdminReportDetailQuery(reportId, {
    skip: !reportId,
  });
  const [resolveReport, { isLoading: isActing }] = useResolveAdminReportMutation();

  if (!reportId) return null;

  const report = data?.report;
  const liveTarget = data?.liveTarget;
  const counts = data?.counts || {};

  const runAction = async (payload, okMsg) => {
    try {
      await resolveReport({
        id: report._id,
        resolutionNote: note.trim() || undefined,
        ...payload,
      }).unwrap();
      toast.success(okMsg);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update report.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] bg-[#0E121A] border border-gray-800 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-gray-800 bg-[#121824] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="w-4 h-4 text-[#FF725E]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#FF8675]">
              Moderation Investigation
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isLoading ? (
          <div className="p-14 text-center">
            <Loader />
          </div>
        ) : error || !report ? (
          <div className="p-10 text-center text-sm text-rose-400">
            {error?.data?.message || 'Could not load report details.'}
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            {/* Summary Strip */}
            <div className="p-4 rounded-2xl bg-[#090C12] border border-gray-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                      STATUS_BADGE[report.status] || STATUS_BADGE.open
                    }`}
                  >
                    {STATUS_LABEL[report.status] || report.status}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full bg-gray-800 text-gray-200 border border-gray-700 text-[11px] font-semibold">
                    {REASON_LABEL[report.reason] || report.reason}
                  </span>
                </div>
                <span className="text-gray-400">
                  Reported {new Date(report.createdAt).toLocaleString()}
                </span>
              </div>

              <div>
                <div className="text-base font-bold text-white">
                  {report.snapshot?.title || 'Reported Item'}
                </div>
                {report.snapshot?.subtitle && (
                  <div className="text-gray-400 mt-0.5">{report.snapshot.subtitle}</div>
                )}
              </div>

              {report.snapshot?.comment && (
                <div className="p-3 rounded-xl bg-[#0E121A] border border-gray-800 text-gray-200 leading-relaxed">
                  &ldquo;{report.snapshot.comment}&rdquo;
                </div>
              )}

              {report.details && (
                <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/30">
                  <div className="text-rose-300 font-semibold mb-1">Reporter Details</div>
                  <div className="text-gray-200 leading-relaxed">{report.details}</div>
                </div>
              )}
            </div>

            {/* Reporter, Live Content & Offender Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded-xl bg-[#090C12] border border-gray-800 space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                  Reported Content Status
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Target ID</span>
                  <span className="font-mono text-gray-300">{report.targetId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Reports on This Item</span>
                  <span className="font-semibold text-white">{counts.priorReportsOnTarget ?? 1}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Live Visibility</span>
                  <span className="font-semibold text-gray-200">
                    {!liveTarget
                      ? 'Unavailable / Deleted'
                      : report.targetType === 'review'
                        ? liveTarget.isHidden
                          ? 'Hidden from Store'
                          : 'Visible in Store'
                        : report.targetType === 'media'
                          ? liveTarget.isPublished && liveTarget.isActive
                            ? 'Published & Live'
                            : `Unpublished (${liveTarget.reviewStatus || 'inactive'})`
                          : liveTarget.isActive
                            ? 'Active Profile'
                            : 'Deactivated'}
                  </span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-[#090C12] border border-gray-800 space-y-2">
                <div className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                  Creator / Account Details
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Reporter</span>
                  <span className="text-gray-200">
                    {report.reporterId?.email || report.reporterId?.username || 'User'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Reported Account</span>
                  <span className="text-gray-200">
                    {report.reportedUserId?.email || report.reportedUserId?.username || 'Not linked'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Account Status</span>
                  <span
                    className={`font-semibold ${
                      report.reportedUserId?.isBan || report.reportedUserId?.isDeactivated
                        ? 'text-rose-300'
                        : 'text-emerald-300'
                    }`}
                  >
                    {!report.reportedUserId
                      ? 'N/A'
                      : report.reportedUserId.isBan
                        ? 'Suspended (Banned)'
                        : report.reportedUserId.isDeactivated
                          ? 'Deactivated'
                          : 'Active'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Total Reports vs Account</span>
                  <span className="text-white font-semibold">{counts.priorReportsOnUser ?? 0}</span>
                </div>
              </div>
            </div>

            {/* Resolution Note & Admin Actions */}
            <div className="p-4 rounded-2xl bg-[#090C12] border border-gray-800 space-y-3">
              <label className="block space-y-1.5">
                <span className="text-[11px] uppercase tracking-wider text-gray-400 font-semibold">
                  Moderation Note (saved to report &amp; audit trail)
                </span>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Document investigation findings or reason for removal/suspension..."
                  className="w-full bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  disabled={isActing}
                  onClick={() =>
                    runAction({ status: 'under_review' }, 'Report marked Under Review.')
                  }
                  className="px-3 py-2 rounded-xl bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/40 text-amber-200 font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Mark Under Review</span>
                </button>

                {report.targetType !== 'user' && (
                  <button
                    type="button"
                    disabled={isActing}
                    onClick={() =>
                      runAction(
                        { removeContent: true, status: 'resolved_removed' },
                        'Reported content removed from public catalog.'
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-rose-600/90 hover:bg-rose-500 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {report.targetType === 'review'
                        ? 'Hide Review'
                        : report.targetType === 'artist'
                          ? 'Deactivate Artist'
                          : 'Remove Content'}
                    </span>
                  </button>
                )}

                {report.reportedUserId && (
                  <button
                    type="button"
                    disabled={isActing}
                    onClick={() =>
                      runAction(
                        { suspendUser: true, suspendMode: 'ban', status: 'resolved_suspended' },
                        'Offending account suspended and active sessions revoked.'
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-purple-600/90 hover:bg-purple-500 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Ban className="w-3.5 h-3.5" />
                    <span>Suspend Account</span>
                  </button>
                )}

                {report.reportedUserId && report.targetType !== 'user' && (
                  <button
                    type="button"
                    disabled={isActing}
                    onClick={() =>
                      runAction(
                        {
                          removeContent: true,
                          suspendUser: true,
                          suspendMode: 'ban',
                          status: 'resolved_suspended',
                        },
                        'Content removed and offending account suspended.'
                      )
                    }
                    className="px-3 py-2 rounded-xl bg-[#FF725E] hover:bg-[#ff5d46] text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Remove &amp; Suspend</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={isActing}
                  onClick={() =>
                    runAction({ status: 'dismissed' }, 'Report dismissed.')
                  }
                  className="px-3 py-2 rounded-xl bg-gray-800 hover:bg-gray-700 text-gray-200 font-semibold flex items-center gap-1.5 disabled:opacity-50"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Dismiss</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ModerationReports() {
  const [sectionTab, setSectionTab] = useState('reports');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchInput, setSearchInput] = useState('');
  const [selectedReportId, setSelectedReportId] = useState(null);

  const [supportStatus, setSupportStatus] = useState('all');
  const [supportSearch, setSupportSearch] = useState('');

  const {
    data: reportsData,
    isLoading: loadingReports,
    isFetching: fetchingReports,
    refetch: refetchReports,
  } = useGetAdminReportsQuery({
    status: statusFilter,
    targetType: typeFilter,
    search: searchInput.trim(),
    limit: 50,
  });

  const {
    data: supportData,
    isLoading: loadingSupport,
    isFetching: fetchingSupport,
    refetch: refetchSupport,
  } = useGetAdminSupportMessagesQuery({
    status: supportStatus,
    search: supportSearch.trim(),
  });

  const [updateSupport] = useUpdateAdminSupportMessageMutation();

  const reports = reportsData?.items || [];
  const summary = reportsData?.summary || {};
  const supportItems = supportData?.items || [];

  const handleSupportStatus = async (item, nextStatus) => {
    try {
      await updateSupport({ id: item._id, status: nextStatus }).unwrap();
      toast.success(`Support message marked ${nextStatus.replace('_', ' ')}.`);
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to update support ticket.');
    }
  };

  return (
    <div className="min-h-screen bg-[#06080C] text-white p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#FF8675]">
            <ShieldAlert className="w-4 h-4" />
            <span>Trust &amp; Safety</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-lexend mt-1">
            Moderation &amp; Support Center
          </h1>
          <p className="text-xs text-gray-400 mt-1">
            Investigate reported music, videos, podcasts, and merch reviews, suspend offending accounts, and reply to in-app contact inquiries.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-[#0B0E14] border border-gray-800 p-1 rounded-xl self-start">
          <button
            type="button"
            onClick={() => setSectionTab('reports')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
              sectionTab === 'reports'
                ? 'bg-[#FF725E] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            <span>Abuse Reports ({(summary.openCount ?? 0) + (summary.underReviewCount ?? 0)})</span>
          </button>
          <button
            type="button"
            onClick={() => setSectionTab('support')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition ${
              sectionTab === 'support'
                ? 'bg-[#FF725E] text-white'
                : 'text-gray-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Contact Us Inbox ({supportData?.openCount ?? 0})</span>
          </button>
        </div>
      </div>

      {sectionTab === 'reports' ? (
        <div className="space-y-5">
          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
              <div className="text-xs text-gray-400">Open Reports</div>
              <div className="text-2xl font-bold text-rose-300 mt-1">
                {summary.openCount ?? 0}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">Needs triage</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
              <div className="text-xs text-gray-400">Under Review</div>
              <div className="text-2xl font-bold text-amber-300 mt-1">
                {summary.underReviewCount ?? 0}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">Active investigation</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
              <div className="text-xs text-gray-400">Enforced</div>
              <div className="text-2xl font-bold text-emerald-300 mt-1">
                {summary.resolvedCount ?? 0}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">Removed or suspended</div>
            </div>
            <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90">
              <div className="text-xs text-gray-400">Dismissed</div>
              <div className="text-2xl font-bold text-gray-300 mt-1">
                {summary.dismissedCount ?? 0}
              </div>
              <div className="text-[11px] text-gray-500 mt-0.5">No violation found</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search title, comment, creator, or details..."
                  className="w-full bg-[#06080C] border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
              >
                <option value="all">Status: All</option>
                <option value="open">Open</option>
                <option value="under_review">Under Review</option>
                <option value="resolved_removed">Content Removed</option>
                <option value="resolved_suspended">Account Suspended</option>
                <option value="dismissed">Dismissed</option>
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
              >
                <option value="all">Target: All</option>
                <option value="media">Music / Videos / Podcasts</option>
                <option value="review">Merchandise Reviews</option>
                <option value="artist">Artists</option>
                <option value="user">User Accounts</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() => refetchReports()}
              disabled={fetchingReports}
              className="px-3.5 py-2 rounded-xl bg-[#06080C] hover:bg-gray-900 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetchingReports ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {/* Reports Table */}
          <div className="rounded-2xl bg-[#0B0E14] border border-gray-800/90 overflow-hidden">
            {loadingReports ? (
              <div className="p-12 text-center">
                <Loader />
              </div>
            ) : reports.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                <div className="text-sm font-semibold text-white">Moderation queue is clear</div>
                <p className="text-xs text-gray-500">
                  No reports match the current filters.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#111520] text-gray-400 uppercase text-[11px] border-b border-gray-800">
                    <tr>
                      <th className="py-3.5 px-4">Type</th>
                      <th className="py-3.5 px-3">Reported Item</th>
                      <th className="py-3.5 px-3">Reason</th>
                      <th className="py-3.5 px-3">Reporter</th>
                      <th className="py-3.5 px-3">Status</th>
                      <th className="py-3.5 px-3">Submitted</th>
                      <th className="py-3.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-800/70">
                    {reports.map((rep) => {
                      const badge = getTargetBadge(rep);
                      const TargetIcon = badge.icon;
                      return (
                        <tr
                          key={rep._id}
                          onClick={() => setSelectedReportId(rep._id)}
                          className="hover:bg-[#131926] cursor-pointer transition-colors"
                        >
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${badge.cls}`}
                            >
                              <TargetIcon className="w-3 h-3" />
                              <span>{badge.label}</span>
                            </span>
                          </td>
                          <td className="py-3.5 px-3 max-w-[260px]">
                            <div className="font-semibold text-white truncate">
                              {rep.snapshot?.title || 'Reported item'}
                            </div>
                            <div className="text-[11px] text-gray-400 truncate">
                              {rep.snapshot?.comment || rep.snapshot?.subtitle || '—'}
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-gray-200 whitespace-nowrap">
                            {REASON_LABEL[rep.reason] || rep.reason}
                          </td>
                          <td className="py-3.5 px-3 text-gray-300 truncate max-w-[180px]">
                            {rep.reporterId?.email || rep.reporterId?.username || 'Listener'}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                STATUS_BADGE[rep.status] || STATUS_BADGE.open
                              }`}
                            >
                              {STATUS_LABEL[rep.status] || rep.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-gray-400 whitespace-nowrap">
                            {new Date(rep.createdAt).toLocaleDateString()}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedReportId(rep._id);
                              }}
                              className="px-3 py-1.5 rounded-lg bg-gray-900 hover:bg-gray-800 border border-gray-700 text-[11px] font-semibold text-white inline-flex items-center gap-1"
                            >
                              <Eye className="w-3.5 h-3.5 text-[#FF725E]" />
                              <span>Investigate</span>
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
        </div>
      ) : (
        <div className="space-y-5">
          {/* Support Filter Bar */}
          <div className="p-4 rounded-2xl bg-[#0B0E14] border border-gray-800/90 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={supportSearch}
                  onChange={(e) => setSupportSearch(e.target.value)}
                  placeholder="Search sender email, topic, or message..."
                  className="w-full bg-[#06080C] border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-[#FF725E]"
                />
              </div>
              <select
                value={supportStatus}
                onChange={(e) => setSupportStatus(e.target.value)}
                className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
              >
                <option value="all">Status: All</option>
                <option value="open">Open</option>
                <option value="in_progress">In Progress</option>
                <option value="resolved">Resolved</option>
              </select>
            </div>
            <button
              type="button"
              onClick={() => refetchSupport()}
              disabled={fetchingSupport}
              className="px-3.5 py-2 rounded-xl bg-[#06080C] hover:bg-gray-900 border border-gray-800 text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${fetchingSupport ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>

          {loadingSupport ? (
            <div className="p-12 text-center">
              <Loader />
            </div>
          ) : supportItems.length === 0 ? (
            <div className="p-12 text-center rounded-2xl bg-[#0B0E14] border border-gray-800/90 space-y-2">
              <MessageSquare className="w-8 h-8 text-gray-600 mx-auto" />
              <div className="text-sm font-semibold text-gray-200">No support messages</div>
              <p className="text-xs text-gray-500">
                In-app Contact Us inquiries will appear here immediately when submitted.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {supportItems.map((msg) => (
                <div
                  key={msg._id}
                  className="p-5 rounded-2xl bg-[#0B0E14] border border-gray-800/90 flex flex-col lg:flex-row lg:items-start justify-between gap-4 text-xs"
                >
                  <div className="space-y-2 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#FF725E]/15 text-[#FF8675] border border-[#FF725E]/30 font-semibold">
                        MCR-{String(msg._id).slice(-6).toUpperCase()}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-gray-800 text-gray-300 border border-gray-700 font-semibold">
                        {msg.topic || 'General Support'}
                      </span>
                      <span className="text-gray-400">
                        {new Date(msg.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <div className="text-sm font-bold text-white">{msg.subject}</div>
                    <div className="text-gray-300 leading-relaxed whitespace-pre-wrap">
                      {msg.message}
                    </div>
                    <div className="text-[11px] text-gray-400">
                      From: <span className="text-gray-200 font-medium">{msg.name || 'User'}</span> ({msg.email})
                      {msg.platform ? ` · ${msg.platform}` : ''}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <a
                      href={`mailto:${msg.email}?subject=${encodeURIComponent(`Re: [MCR-${String(msg._id).slice(-6).toUpperCase()}] ${msg.subject}`)}`}
                      className="px-3 py-2 rounded-xl bg-gray-900 hover:bg-gray-800 border border-gray-700 text-xs font-semibold text-white inline-flex items-center gap-1.5"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#FF725E]" />
                      <span>Reply</span>
                    </a>
                    <select
                      value={msg.status}
                      onChange={(e) => handleSupportStatus(msg, e.target.value)}
                      className="bg-[#06080C] border border-gray-800 rounded-xl px-3 py-2 text-xs text-gray-200 focus:outline-none focus:border-[#FF725E]"
                    >
                      <option value="open">Open</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <ReportInvestigationModal
        reportId={selectedReportId}
        onClose={() => setSelectedReportId(null)}
      />
    </div>
  );
}
