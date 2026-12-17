import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Film,
  Clock,
  CheckCircle2,
  ShoppingBag,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Bell,
  Disc3,
  BarChart3,
  Mail,
  Terminal,
  ShieldAlert,
} from 'lucide-react';
import { useGetOverviewQuery, useGetAuditLogsQuery } from '../store/features/adminApi';
import Loader from '../components/Loader';
import BrandLogo from '../components/BrandLogo';

const AUDIT_ACTION_STYLES = {
  approved: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  grant: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  create: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  rejected: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  revoke: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  delete: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  refund: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  update: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
};

function getAuditBadgeClass(action = '') {
  const lower = String(action).toLowerCase();
  for (const [key, cls] of Object.entries(AUDIT_ACTION_STYLES)) {
    if (lower.includes(key)) return cls;
  }
  return 'bg-[#FF725E]/15 text-[#FF8675] border-[#FF725E]/30';
}

const Dashboard = () => {
  const { data: overview, isLoading: isOverviewLoading, error: overviewError } = useGetOverviewQuery();
  const { data: auditLogs, isLoading: isAuditLoading } = useGetAuditLogsQuery();

  const metrics = [
    {
      title: 'Pending Applications',
      value: overview?.applications ?? 0,
      icon: Users,
      gradient: 'from-[#F59E0B] to-[#B45309]',
      shadow: 'hover:shadow-amber-500/25',
      link: '/artist',
      linkText: 'Review Applications',
    },
    {
      title: 'Content In Review',
      value: overview?.review ?? 0,
      icon: Clock,
      gradient: 'from-[#FF725E] to-[#C2410C]',
      shadow: 'hover:shadow-[#FF725E]/30',
      link: '/user',
      linkText: 'View Queue',
    },
    {
      title: 'Albums In Review',
      value: overview?.albums ?? 0,
      icon: Disc3,
      gradient: 'from-[#EA580C] to-[#9A3412]',
      shadow: 'hover:shadow-orange-600/25',
      link: '/albums?tab=review&status=pending',
      linkText: 'Review Albums',
    },
    {
      title: 'Media Processing',
      value: overview?.processing ?? 0,
      icon: Activity,
      gradient: 'from-[#2563EB] to-[#1E3A8A]',
      shadow: 'hover:shadow-blue-500/25',
      link: '/media',
      linkText: 'Check Status',
    },
    {
      title: 'Published Media',
      value: overview?.published ?? 0,
      icon: CheckCircle2,
      gradient: 'from-[#059669] to-[#064E3B]',
      shadow: 'hover:shadow-emerald-500/25',
      link: '/media',
      linkText: 'Browse Catalog',
    },
    {
      title: 'Active Artists',
      value: overview?.artists ?? 0,
      icon: Film,
      gradient: 'from-[#DC2626] to-[#7F1D1D]',
      shadow: 'hover:shadow-red-500/25',
      link: '/artist',
      linkText: 'Manage Artists',
    },
    {
      title: 'Paid Orders',
      value: overview?.orders ?? 0,
      icon: ShoppingBag,
      gradient: 'from-[#7C3AED] to-[#4C1D95]',
      shadow: 'hover:shadow-violet-500/25',
      link: '/payment',
      linkText: 'View Orders',
    },
    {
      title: 'Live Analytics',
      subtitle: 'Streams, revenue & retention',
      icon: BarChart3,
      gradient: 'from-[#0F766E] to-[#065F46]',
      shadow: 'hover:shadow-teal-500/25',
      link: '/analytics',
      linkText: 'Open Analytics',
    },
    {
      title: 'Open Reports',
      value: overview?.openReports ?? 0,
      icon: ShieldAlert,
      gradient: 'from-[#B91C1C] to-[#7F1D1D]',
      shadow: 'hover:shadow-red-500/25',
      link: '/moderation',
      linkText: 'Investigate Queue',
    },
  ];

  const quickActions = [
    {
      to: '/albums',
      title: 'Albums & Releases',
      desc: 'Build Albums, EPs & Singles or approve drops',
      icon: Disc3,
      iconGradient: 'from-[#EA580C] to-[#9A3412]',
      hoverBorder: 'hover:border-orange-500/40',
    },
    {
      to: '/user',
      title: 'Content & Users',
      desc: 'Review pending media & manage user accounts',
      icon: CheckCircle2,
      iconGradient: 'from-[#FF725E] to-[#DC2626]',
      hoverBorder: 'hover:border-[#FF725E]/40',
    },
    {
      to: '/artist',
      title: 'Artist Applications',
      desc: 'Verify and manage Creator Studio artists',
      icon: Users,
      iconGradient: 'from-[#2563EB] to-[#1E40AF]',
      hoverBorder: 'hover:border-blue-500/40',
    },
    {
      to: '/subscription',
      title: 'Subscription Tiers',
      desc: 'Configure Free & Premium plans',
      icon: TrendingUp,
      iconGradient: 'from-[#059669] to-[#065F46]',
      hoverBorder: 'hover:border-emerald-500/40',
    },
    {
      to: '/store',
      title: 'Store & Inventory',
      desc: 'Add & modify official merchandise',
      icon: ShoppingBag,
      iconGradient: 'from-[#7C3AED] to-[#5B21B6]',
      hoverBorder: 'hover:border-violet-500/40',
    },
    {
      to: '/broadcast',
      title: 'Broadcast Push Alert',
      desc: 'Dispatch alerts to mobile subscribers',
      icon: Bell,
      iconGradient: 'from-[#E11D48] to-[#9F1239]',
      hoverBorder: 'hover:border-rose-500/40',
    },
    {
      to: '/emails',
      title: 'Email Center',
      desc: 'Inspect templates & send test previews',
      icon: Mail,
      iconGradient: 'from-[#0F766E] to-[#115E59]',
      hoverBorder: 'hover:border-teal-500/40',
    },
    {
      to: '/logs',
      title: 'Backend Server Logs',
      desc: 'Monitor live API requests & error traces',
      icon: Terminal,
      iconGradient: 'from-[#D97706] to-[#92400E]',
      hoverBorder: 'hover:border-amber-500/40',
    },
  ];

  const rawLogs = auditLogs?.logs || (Array.isArray(auditLogs) ? auditLogs : []);
  const recentAudits = rawLogs.slice(0, 8);

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter space-y-7">
      {/* Colourful Brand Header Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-r from-[#241219] via-[#131726] to-[#0D1924] p-6 shadow-xl">
        <div className="pointer-events-none absolute -top-16 -right-12 w-56 h-56 rounded-full bg-[#FF725E]/15 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 w-64 h-64 rounded-full bg-violet-500/10 blur-2xl" />

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandLogo size={46} expandable />
            <div>
              <span className="inline-block text-[10px] font-bold uppercase tracking-widest text-[#FF8675]">
                Music Collision Radio · Command Center
              </span>
              <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white leading-tight">
                Dashboard Overview
              </h1>
              <p className="text-gray-300/80 text-xs sm:text-sm mt-0.5">
                Platform activity, pending moderation, store orders, and live operations
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-emerald-500/15 border border-emerald-400/30">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs text-emerald-200 font-semibold">Live System Operational</span>
            </div>
            <Link
              to="/logs"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition"
            >
              <Terminal className="w-3.5 h-3.5 text-[#FF8675]" />
              <span>Server Logs</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Colourful Spotify/Search-Style Gradient KPI Tiles */}
      {isOverviewLoading ? (
        <div className="p-12 text-center">
          <Loader />
        </div>
      ) : overviewError ? (
        <div className="p-6 bg-red-900/20 border border-red-800 rounded-2xl text-red-400 text-sm">
          Failed to load live overview metrics: {overviewError.data?.message || overviewError.message || 'Error'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {metrics.map((card, idx) => {
            const IconComponent = card.icon;
            return (
              <Link
                key={idx}
                to={card.link}
                className={`group relative overflow-hidden rounded-2xl bg-gradient-to-br ${card.gradient} p-5 min-h-[144px] flex flex-col justify-between shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:shadow-2xl ${card.shadow} border border-white/15`}
              >
                {/* Abstract geometric background circles matching SearchScreen */}
                <div className="pointer-events-none absolute -top-9 right-6 w-24 h-24 rounded-full bg-white/15 transition-transform duration-300 group-hover:scale-110" />
                <div className="pointer-events-none absolute -bottom-7 -left-4 w-20 h-20 rounded-full bg-black/15" />

                {/* Tilted bottom-right translucent badge frame */}
                <div className="pointer-events-none absolute -bottom-2 -right-2 w-16 h-16 rounded-2xl bg-white/15 border border-white/20 rotate-[14deg] flex items-center justify-center shadow-lg backdrop-blur-sm transition-transform duration-300 group-hover:rotate-[8deg] group-hover:scale-105">
                  <IconComponent className="w-7 h-7 text-white/95" />
                </div>

                <div className="relative z-10 pr-12">
                  <span className="text-xs font-bold uppercase tracking-wider text-white/85 font-lexend block">
                    {card.title}
                  </span>
                  {card.value !== undefined ? (
                    <div className="text-3xl sm:text-4xl font-extrabold text-white font-lexend mt-2 tracking-tight">
                      {card.value}
                    </div>
                  ) : (
                    <p className="text-sm font-semibold text-white/95 mt-2.5 leading-snug max-w-[160px]">
                      {card.subtitle}
                    </p>
                  )}
                </div>

                <div className="relative z-10 mt-4">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/25 group-hover:bg-black/40 text-[11px] font-semibold text-white transition-colors">
                    <span>{card.linkText}</span>
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {/* Quick Action Shortcuts & Recent Audits */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Quick Links */}
        <div className="bg-[#0B0E14] border border-gray-800/90 rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold font-lexend text-white">Quick Management</h2>
            <span className="text-[11px] font-semibold text-[#FF8675]">8 Shortcuts</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 gap-2.5">
            {quickActions.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center justify-between p-3 rounded-xl bg-[#07090E] hover:bg-[#111726] border border-gray-800/80 ${item.hoverBorder} transition-all text-sm group`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-xl bg-gradient-to-br ${item.iconGradient} text-white flex items-center justify-center shadow-md shrink-0`}
                    >
                      <Icon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-white text-xs sm:text-sm truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-gray-400 truncate">{item.desc}</p>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors shrink-0 ml-2" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* Recent Audit Activity */}
        <div className="xl:col-span-2 bg-[#0B0E14] border border-gray-800/90 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-800/80">
              <div>
                <h2 className="text-lg font-bold font-lexend text-white">Recent System Audits</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Latest administrative changes across content, users, orders, and settings
                </p>
              </div>
              <Link
                to="/admin"
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#FF725E]/15 hover:bg-[#FF725E]/25 border border-[#FF725E]/30 text-xs text-[#FF8675] font-semibold transition"
              >
                <span>View All</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {isAuditLoading ? (
              <div className="p-8 text-center">
                <Loader />
              </div>
            ) : recentAudits.length === 0 ? (
              <p className="text-gray-400 text-sm py-10 text-center">No audit events recorded yet.</p>
            ) : (
              <div className="divide-y divide-gray-800/70">
                {recentAudits.map((item) => {
                  const actorName =
                    item.actor?.username ||
                    item.actor?.email ||
                    (typeof item.actor === 'string' ? item.actor.slice(-6) : 'System');
                  const badgeClass = getAuditBadgeClass(item.action);

                  return (
                    <div
                      key={item._id}
                      className="py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${badgeClass}`}
                        >
                          {item.action}
                        </span>
                        <div className="truncate">
                          {item.targetTitle ? (
                            <span className="text-white font-medium truncate">
                              &ldquo;{item.targetTitle}&rdquo;
                            </span>
                          ) : item.details?.note ? (
                            <span className="text-gray-300 truncate">{item.details.note}</span>
                          ) : (
                            <span className="text-gray-400">System action</span>
                          )}
                          <span className="text-gray-500 ml-2 text-[11px] hidden sm:inline">
                            by <span className="text-gray-300">{actorName}</span>
                          </span>
                        </div>
                      </div>
                      <span className="text-gray-500 text-xs whitespace-nowrap flex-shrink-0">
                        {item.createdAt ? new Date(item.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
