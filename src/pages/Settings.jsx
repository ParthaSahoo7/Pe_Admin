import React, { useState, useEffect } from 'react';
import { ChevronLeft, User, Shield, Server, LogOut, CheckCircle, RefreshCw } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { logout } from '../store/features/authSlice';
import { useGetUserQuery, useLogoutMutation } from '../store/features/authApi';
import { toast } from 'react-toastify';
import { BASE_URL } from '../constant';

const Settings = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const authState = useSelector((state) => state.auth);
  const { data: userData, refetch: refetchUser } = useGetUserQuery();
  const [logoutApi] = useLogoutMutation();

  const [healthStatus, setHealthStatus] = useState({
    loading: true,
    status: 'checking',
    database: 'Checking connection...',
  });

  const checkHealth = async () => {
    setHealthStatus((prev) => ({ ...prev, loading: true }));
    try {
      // Health check is at server origin /api/health
      const origin = new URL(BASE_URL).origin;
      const res = await fetch(`${origin}/api/health`);
      const data = await res.json();
      setHealthStatus({
        loading: false,
        status: data.status,
        database: data.database,
      });
    } catch (err) {
      setHealthStatus({
        loading: false,
        status: 'ERROR',
        database: 'Could not reach backend health endpoint',
      });
    }
  };

  useEffect(() => {
    checkHealth();
  }, []);

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch (e) {
      // proceed with local cleanup
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    dispatch(logout());
    toast.info('Logged out successfully');
    navigate('/', { replace: true });
  };

  const user = userData?.data || authState.user;

  return (
    <div className="bg-black text-white min-h-screen p-6 font-inter">
      {/* Header */}
      <div className="flex items-center gap-3 mb-8">
        <ChevronLeft className="w-6 h-6" />
        <div>
          <h1 className="text-2xl font-semibold font-lexend">Settings & System</h1>
          <p className="text-gray-400 text-sm mt-0.5">Administrator credentials, API endpoints, and database connection status</p>
        </div>
      </div>

      <div className="max-w-3xl space-y-6">
        {/* Profile Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center font-bold text-2xl font-lexend border border-[#FF725E]/30">
              {user?.username?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'A'}
            </div>
            <div>
              <h2 className="text-lg font-bold font-lexend text-white">{user?.username || 'Administrator'}</h2>
              <p className="text-sm text-gray-400">{user?.email || 'admin@pe.com'}</p>
              <span className="inline-block mt-1 text-xs px-2.5 py-0.5 rounded-full bg-emerald-900/50 text-emerald-300 border border-emerald-800 uppercase font-semibold">
                Role: {user?.role || 'admin'}
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-gray-800 flex justify-end">
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>Log Out</span>
            </button>
          </div>
        </div>

        {/* Backend & Database Health Status */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Server className="w-5 h-5 text-[#FF725E]" />
              <h3 className="text-base font-semibold font-lexend text-white">System Health & Connectivity</h3>
            </div>
            <button
              onClick={checkHealth}
              disabled={healthStatus.loading}
              className="p-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-400 hover:text-white transition-colors"
              title="Refresh Health"
            >
              <RefreshCw className={`w-4 h-4 ${healthStatus.loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/60 border border-gray-700/60">
              <div>
                <p className="font-medium text-white">API Base URL</p>
                <p className="text-xs font-mono text-gray-400">{BASE_URL}</p>
              </div>
              <span className="text-xs px-2.5 py-1 rounded bg-blue-900/40 text-blue-300 border border-blue-800">
                Connected
              </span>
            </div>

            <div className="flex items-center justify-between p-3.5 rounded-xl bg-gray-800/60 border border-gray-700/60">
              <div>
                <p className="font-medium text-white">MongoDB Status</p>
                <p className="text-xs text-gray-400">{healthStatus.database}</p>
              </div>
              <span
                className={`text-xs px-2.5 py-1 rounded border font-medium ${
                  healthStatus.status === 'OK'
                    ? 'bg-emerald-900/40 text-emerald-300 border-emerald-800'
                    : 'bg-red-900/40 text-red-300 border-red-800'
                }`}
              >
                {healthStatus.status}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
