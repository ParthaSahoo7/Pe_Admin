import React, { useState } from 'react';
import {
  Users,
  Search,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  Instagram,
  Twitter,
  Globe,
  Music,
  Filter,
  Check,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  useGetArtistApplicationsQuery,
  useReviewArtistApplicationMutation,
} from '../store/features/adminApi';
import Loader from '../components/Loader';
import { toast } from 'react-toastify';

export default function CreatorApplications() {
  const [filterStatus, setFilterStatus] = useState('all');
  const [search, setSearch] = useState('');
  const [reviewModalApp, setReviewModalApp] = useState(null);
  const [decision, setDecision] = useState('approved');
  const [note, setNote] = useState('');

  const { data: applications = [], isLoading, refetch } = useGetArtistApplicationsQuery(
    filterStatus === 'all' ? undefined : filterStatus
  );
  const [reviewApplication, { isLoading: isReviewing }] = useReviewArtistApplicationMutation();

  const filtered = applications.filter((app) => {
    const term = search.toLowerCase();
    const nameMatch = app.stageName?.toLowerCase().includes(term);
    const userMatch = app.userId?.username?.toLowerCase().includes(term) || app.userId?.email?.toLowerCase().includes(term);
    return !search || nameMatch || userMatch;
  });

  const handleOpenReview = (app, initialDecision) => {
    setReviewModalApp(app);
    setDecision(initialDecision);
    setNote(initialDecision === 'approved' ? 'Welcome to PE Entertainment Creator Studio!' : '');
  };

  const handleSubmitReview = async () => {
    if (!reviewModalApp) return;
    try {
      await reviewApplication({
        id: reviewModalApp._id,
        decision,
        note: note.trim() || undefined,
        revision: (reviewModalApp.revision || 1) + 1,
      }).unwrap();
      toast.success(`Application marked as ${decision}`);
      setReviewModalApp(null);
      refetch();
    } catch (err) {
      toast.error(err?.data?.message || 'Failed to submit review');
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-5">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-3">
            <Users className="w-7 h-7 text-[#FF725E]" />
            Creator Studio Applications
          </h1>
          <p className="text-zinc-400 text-sm mt-1">
            Review listener requests for artist verification, portfolio links, and publishing rights.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {['all', 'pending', 'approved', 'rejected'].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition ${
                filterStatus === status
                  ? 'bg-[#FF725E] text-white shadow-lg shadow-[#FF725E]/20'
                  : 'bg-zinc-900 text-zinc-400 hover:text-white border border-zinc-800'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Search & Stats bar */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch}
            placeholder="Search by artist stage name, username, or email..."
            className="w-full pl-9 pr-4 py-2 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-[#FF725E]"
          />
        </div>
        <div className="text-xs text-zinc-400 whitespace-nowrap">
          Total: <span className="font-bold text-white">{filtered.length}</span> applications
        </div>
      </div>

      {/* Applications List */}
      {isLoading ? (
        <Loader />
      ) : filtered.length === 0 ? (
        <div className="p-12 text-center bg-zinc-950/50 rounded-2xl border border-zinc-900">
          <Users className="w-12 h-12 text-zinc-600 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-white">No applications found</h3>
          <p className="text-zinc-500 text-sm mt-1">
            {filterStatus !== 'all' ? `No applications with status "${filterStatus}".` : 'There are no artist applications in the queue.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((app) => (
            <div
              key={app._id}
              className="bg-zinc-950 rounded-2xl border border-zinc-800 p-5 flex flex-col justify-between hover:border-zinc-700 transition"
            >
              <div>
                {/* Status badge & Date */}
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      app.status === 'approved'
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : app.status === 'rejected'
                        ? 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
                        : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                    }`}
                  >
                    {app.status || 'Pending'}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : ''}
                  </span>
                </div>

                {/* Artist Info */}
                <div className="flex items-center gap-3.5 mb-3">
                  {app.profilePicture ? (
                    <img
                      src={app.profilePicture}
                      alt={app.stageName}
                      className="w-14 h-14 rounded-full object-cover border border-zinc-700 shadow-md"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-zinc-800 flex items-center justify-center font-bold text-lg text-white">
                      {app.stageName?.charAt(0) || 'A'}
                    </div>
                  )}
                  <div>
                    <h3 className="font-bold text-base text-white">{app.stageName}</h3>
                    <p className="text-xs text-zinc-400">
                      @{app.userId?.username || 'user'} • {app.userId?.email || ''}
                    </p>
                  </div>
                </div>

                {/* Bio snippet */}
                {app.bio && (
                  <p className="text-xs text-zinc-300 line-clamp-3 mb-3 italic">
                    "{app.bio}"
                  </p>
                )}

                {/* Genres */}
                {Array.isArray(app.genres) && app.genres.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {app.genres.map((g, i) => (
                      <span key={i} className="px-2 py-0.5 bg-zinc-900 text-zinc-400 rounded text-[11px] font-medium border border-zinc-800">
                        {g}
                      </span>
                    ))}
                  </div>
                )}

                {/* Social & Portfolio links */}
                <div className="flex items-center gap-2 mb-4 text-xs text-zinc-400 flex-wrap">
                  {app.portfolioUrl && (
                    <a
                      href={app.portfolioUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-[#FF725E] hover:underline"
                    >
                      <Globe className="w-3.5 h-3.5" />
                      Portfolio
                      <ExternalLink className="w-2.5 h-2.5" />
                    </a>
                  )}
                  {app.socialLinks?.spotify && (
                    <a href={app.socialLinks.spotify} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                      <Music className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {app.socialLinks?.instagram && (
                    <a href={app.socialLinks.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                      <Instagram className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {app.socialLinks?.twitter && (
                    <a href={app.socialLinks.twitter} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                      <Twitter className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {/* Action buttons */}
              {app.status === 'pending' ? (
                <div className="flex items-center gap-2 pt-3 border-t border-zinc-900">
                  <button
                    onClick={() => handleOpenReview(app, 'approved')}
                    className="flex-1 py-2 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 text-xs font-bold rounded-lg border border-emerald-500/30 transition flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Approve
                  </button>
                  <button
                    onClick={() => handleOpenReview(app, 'rejected')}
                    className="flex-1 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 text-xs font-bold rounded-lg border border-rose-500/30 transition flex items-center justify-center gap-1.5"
                  >
                    <X className="w-3.5 h-3.5" />
                    Reject
                  </button>
                </div>
              ) : (
                <div className="pt-3 border-t border-zinc-900 text-[11px] text-zinc-500 flex justify-between items-center">
                  <span>Reviewed: {app.reviewedAt ? new Date(app.reviewedAt).toLocaleDateString() : 'Yes'}</span>
                  <button
                    onClick={() => handleOpenReview(app, app.status === 'approved' ? 'rejected' : 'approved')}
                    className="text-[#FF725E] hover:underline"
                  >
                    Change Status
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Review Modal */}
      {reviewModalApp && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              {decision === 'approved' ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400" />
              )}
              {decision === 'approved' ? 'Approve Artist Application' : 'Reject Artist Application'}
            </h3>
            <p className="text-xs text-zinc-400">
              For artist <strong className="text-white">{reviewModalApp.stageName}</strong> (@{reviewModalApp.userId?.username}).
            </p>

            <div>
              <label className="text-xs font-semibold text-zinc-400 block mb-1">
                Admin Note to Creator (Optional):
              </label>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Include feedback or welcome instructions..."
                rows={3}
                className="w-full p-2.5 bg-zinc-900 border border-zinc-800 rounded-lg text-sm text-white focus:outline-none focus:border-[#FF725E]"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setReviewModalApp(null)}
                className="px-4 py-2 bg-zinc-900 hover:bg-zinc-800 text-zinc-300 text-xs font-bold rounded-lg transition"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSubmitReview}
                disabled={isReviewing}
                className={`px-5 py-2 text-xs font-bold rounded-lg text-white transition ${
                  decision === 'approved'
                    ? 'bg-emerald-600 hover:bg-emerald-500'
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                {isReviewing ? 'Saving...' : `Confirm ${decision === 'approved' ? 'Approval' : 'Rejection'}`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
