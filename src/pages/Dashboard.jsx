import React from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Film,
  Clock,
  CheckCircle2,
  ShoppingBag,
  FileText,
  Activity,
  ArrowUpRight,
  TrendingUp,
  Bell,
  Disc3,
} from 'lucide-react';
import { useGetOverviewQuery, useGetAuditLogsQuery } from '../store/features/adminApi';
import Loader from '../components/Loader';

const Dashboard = () => {
  const { data: overview, isLoading: isOverviewLoading, error: overviewError } = useGetOverviewQuery();
  const { data: auditLogs, isLoading: isAuditLoading } = useGetAuditLogsQuery();

  const metrics = [
    {
      title: 'Pending Applications',
      value: overview?.applications ?? 0,
      icon: Users,
      color: 'from-amber-500/20 to-amber-600/10 text-amber-400 border-amber-500/30',
      link: '/artist',
      linkText: 'Review Applications',
    },
    {
      title: 'Content In Review',
      value: overview?.review ?? 0,
      icon: Clock,
      color: 'from-yellow-500/20 to-yellow-600/10 text-yellow-400 border-yellow-500/30',
      link: '/user',
      linkText: 'View Queue',
    },
    {
      title: 'Albums In Review',
      value: overview?.albums ?? 0,
      icon: Disc3,
      color: 'from-orange-500/20 to-orange-600/10 text-orange-400 border-orange-500/30',
      link: '/albums?tab=review&status=pending',
      linkText: 'Review Albums',
    },
    {
      title: 'Media Processing',
      value: overview?.processing ?? 0,
      icon: Activity,
      color: 'from-blue-500/20 to-blue-600/10 text-blue-400 border-blue-500/30',
      link: '/media',
      linkText: 'Check Status',
    },
    {
      title: 'Published Media',
      value: overview?.published ?? 0,
      icon: CheckCircle2,
      color: 'from-emerald-500/20 to-emerald-600/10 text-emerald-400 border-emerald-500/30',
      link: '/media',
      linkText: 'Browse Catalog',
    },
    {
      title: 'Active Artists',
      value: overview?.artists ?? 0,
      icon: Film,
      color: 'from-rose-500/20 to-rose-600/10 text-[#FF725E] border-rose-500/30',
      link: '/artist',
      linkText: 'Manage Artists',
    },
    {
      title: 'Paid Orders',
      value: overview?.orders ?? 0,
      icon: ShoppingBag,
      color: 'from-purple-500/20 to-purple-600/10 text-purple-400 border-purple-500/30',
      link: '/payment',
      linkText: 'View Orders',
    },
  ];

  const rawLogs = auditLogs?.logs || (Array.isArray(auditLogs) ? auditLogs : []);
  const recentAudits = rawLogs.slice(0, 8);

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-lexend text-white">Dashboard Overview</h1>
          <p className="text-gray-400 text-sm mt-1">Platform activity, pending moderation, and system statistics</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse"></span>
          <span className="text-xs text-gray-300 font-medium">Live System Operational</span>
        </div>
      </div>

      {/* KPI Cards Grid */}
      {isOverviewLoading ? (
        <div className="p-12 text-center"><Loader /></div>
      ) : overviewError ? (
        <div className="p-6 bg-red-900/20 border border-red-800 rounded-xl text-red-400 text-sm mb-8">
          Failed to load live overview metrics: {overviewError.data?.message || overviewError.message || 'Error'}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mb-8">
          {metrics.map((card, idx) => {
            const IconComponent = card.icon;
            return (
              <div
                key={idx}
                className={`p-5 rounded-2xl bg-gradient-to-br bg-gray-900 border border-gray-800 hover:border-gray-700 transition-all duration-200 flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-medium text-gray-400 font-lexend">{card.title}</span>
                  <div className={`w-10 h-10 rounded-xl bg-gray-800 flex items-center justify-center border ${card.color}`}>
                    <IconComponent className="w-5 h-5" />
                  </div>
                </div>
                <div className="flex items-baseline justify-between mt-2">
                  <span className="text-3xl sm:text-4xl font-extrabold text-white font-lexend">{card.value}</span>
                  <Link
                    to={card.link}
                    className="inline-flex items-center gap-1 text-xs text-[#FF725E] hover:text-[#ff8d7e] font-medium transition-colors"
                  >
                    <span>{card.linkText}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Quick Action Shortcuts & Recent Audits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Links */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <h2 className="text-lg font-semibold font-lexend text-white mb-4">Quick Management</h2>
          <div className="space-y-3">
            <Link
              to="/albums"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/70 hover:bg-gray-800 border border-gray-700/60 hover:border-gray-600 transition-all text-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-orange-500/20 text-orange-400 flex items-center justify-center">
                  <Disc3 className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-white group-hover:text-orange-400 transition-colors">Albums &amp; Releases</p>
                  <p className="text-xs text-gray-400">Build Albums, EPs &amp; Singles or approve submissions</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
            </Link>

            <Link
              to="/user"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/70 hover:bg-gray-800 border border-gray-700/60 hover:border-gray-600 transition-all text-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-white group-hover:text-[#FF725E] transition-colors">Content Moderation</p>
                  <p className="text-xs text-gray-400">Review pending songs & videos</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
            </Link>

            <Link
              to="/artist"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/70 hover:bg-gray-800 border border-gray-700/60 hover:border-gray-600 transition-all text-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                  <Users className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-white group-hover:text-blue-400 transition-colors">Artist Applications</p>
                  <p className="text-xs text-gray-400">Approve new creator accounts</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
            </Link>

            <Link
              to="/subscription"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/70 hover:bg-gray-800 border border-gray-700/60 hover:border-gray-600 transition-all text-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-white group-hover:text-emerald-400 transition-colors">Subscription Tiers</p>
                  <p className="text-xs text-gray-400">Configure Free & Premium plans</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
            </Link>

            <Link
              to="/store"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/70 hover:bg-gray-800 border border-gray-700/60 hover:border-gray-600 transition-all text-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center">
                  <ShoppingBag className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-white group-hover:text-purple-400 transition-colors">Store & Inventory</p>
                  <p className="text-xs text-gray-400">Add & modify merchandise</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
            </Link>

            <Link
              to="/broadcast"
              className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/70 hover:bg-gray-800 border border-gray-700/60 hover:border-gray-600 transition-all text-sm group"
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center">
                  <Bell className="w-4 h-4" />
                </div>
                <div>
                  <p className="font-medium text-white group-hover:text-[#FF725E] transition-colors">Broadcast Push Alert</p>
                  <p className="text-xs text-gray-400">Dispatch alerts to all mobile devices</p>
                </div>
              </div>
              <ArrowUpRight className="w-4 h-4 text-gray-500 group-hover:text-white transition-colors" />
            </Link>
          </div>
        </div>

        {/* Recent Audit Activity */}
        <div className="lg:col-span-2 bg-gray-900 border border-gray-800 rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold font-lexend text-white">Recent System Audits</h2>
              <Link to="/admin" className="text-xs text-[#FF725E] hover:underline font-medium">
                View All
              </Link>
            </div>

            {isAuditLoading ? (
              <div className="p-8 text-center"><Loader /></div>
            ) : recentAudits.length === 0 ? (
              <p className="text-gray-400 text-sm py-8 text-center">No audit events recorded yet.</p>
            ) : (
              <div className="divide-y divide-gray-800">
                {recentAudits.map((item) => {
                  const actorName = item.actor?.username || item.actor?.email || (typeof item.actor === 'string' ? item.actor.slice(-6) : 'System');
                  return (
                    <div key={item._id} className="py-3 flex items-center justify-between text-xs sm:text-sm">
                      <div className="flex items-center gap-3 min-w-0 pr-3">
                        <div className="w-2 h-2 rounded-full bg-[#FF725E] flex-shrink-0"></div>
                        <div className="truncate">
                          <span className="font-semibold text-white capitalize">{item.action}</span>
                          {item.targetTitle ? (
                            <span className="text-gray-300 ml-2 font-medium truncate">
                              "{item.targetTitle}"
                            </span>
                          ) : item.details?.note ? (
                            <span className="text-gray-400 ml-2 truncate">
                              - {item.details.note}
                            </span>
                          ) : null}
                          <span className="text-gray-500 ml-2 text-[11px] hidden sm:inline">
                            by <span className="text-gray-400">{actorName}</span>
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
