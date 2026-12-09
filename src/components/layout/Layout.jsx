import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/features/authSlice';
import { useGetUserQuery, useLogoutMutation } from '../../store/features/authApi';
import Navbar from './Navbar';
import HomeIcon from '../../assets/nav_icon/dashboard.png';
import Media from '../../assets/nav_icon/media.png';
import Subcription from '../../assets/nav_icon/subscription.png';
import User from '../../assets/nav_icon/Profile.png';
import Artist from '../../assets/nav_icon/artist.png';
import Analytics from '../../assets/nav_icon/analytics.png';
import Payment from '../../assets/nav_icon/payment.png';
import StoreIcon from '../../assets/nav_icon/store.png';
import Settings from '../../assets/nav_icon/settings.png';
import Admin from '../../assets/nav_icon/admin.png';
import { useState, useEffect, useRef } from 'react';

import { Bell, Mail, Terminal, UserCheck, Sparkles, LogOut, Tag, Disc3 } from 'lucide-react';

const Layout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const authState = useSelector((state) => state.auth);
  const { data: userData } = useGetUserQuery();
  const [logoutApi] = useLogoutMutation();

  const [activeSubTab, setActiveSubTab] = useState('Upload'); // Default to Upload
  const [isNavbarOpen, setIsNavbarOpen] = useState(window.innerWidth >= 768);
  const sidebarRef = useRef(null);

  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch (e) {
      // ignore
    }
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('email');
    dispatch(logout());
    navigate('/', { replace: true });
  };

  const user = userData?.data || authState.user;
  const displayName = user?.username || user?.fullName || (user?.email ? user.email.split('@')[0] : 'Administrator');

  // Update navbar state on window resize
  useEffect(() => {
    const handleResize = () => {
      setIsNavbarOpen(window.innerWidth >= 768);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Handle clicks outside the sidebar to close it
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        isNavbarOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(event.target) &&
        window.innerWidth < 768
      ) {
        setIsNavbarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isNavbarOpen]);

  const tabs = [
    { name: 'Dashboard', icon: HomeIcon, path: '/dashboard' },
    {
      name: 'Media',
      icon: Media,
      path: '/media',
      subTabs: [
        { name: 'Upload', path: '/media' },
        { name: 'Albums', path: '/media' },
        { name: 'Playlist', path: '/media' },
        { name: 'Radio', path: '/media' },
        { name: 'Hero Carousel', path: '/featured' },
      ],
    },
    { name: 'Albums', icon: Disc3, path: '/albums' },
    { name: 'Hero Billboard', icon: Sparkles, path: '/featured' },
    { name: 'Subscription', icon: Subcription, path: '/subscription' },
    { name: 'User', icon: User, path: '/user' },
    { name: 'Artist', icon: Artist, path: '/artist' },
    { name: 'Applications', icon: UserCheck, path: '/applications' },
    { name: 'Broadcast', icon: Bell, path: '/broadcast' },
    { name: 'Emails', icon: Mail, path: '/emails' },
    { name: 'Server Logs', icon: Terminal, path: '/logs' },
    { name: 'Analytics', icon: Analytics, path: '/analytics' },
    { name: 'Payment', icon: Payment, path: '/payment' },
    { name: 'Admin', icon: Admin, path: '/admin' },
    { name: 'Store', icon: StoreIcon, path: '/store' },
    { name: 'Coupons', icon: Tag, path: '/coupons' },
    { name: 'Settings', icon: Settings, path: '/settings' },
  ];

  // Function to handle tab click
  const handleTabClick = (tab) => {
    if (window.innerWidth < 768 && !tab.subTabs) {
      setIsNavbarOpen(false); // Close sidebar only for tabs without subTabs
    }
  };

  // Function to handle subTab click
  const handleSubTabClick = () => {
    if (window.innerWidth < 768) {
      setIsNavbarOpen(false); // Close sidebar on subTab click
    }
  };

  return (
    <div className="flex bg-black text-white h-screen overflow-hidden">
      {/* Mobile Header */}
      <div
        className={`fixed top-0 left-0 right-0 bg-black h-14 flex items-center justify-between px-4 z-50 md:hidden ${
          isNavbarOpen ? 'hidden' : 'block'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-[#FF725E] to-[#FF9B8A] flex items-center justify-center font-extrabold text-white shadow-md shadow-[#FF725E]/30 text-xs">
            PE
          </div>
          <div>
            <span className="font-extrabold text-xs tracking-wide uppercase text-white block leading-tight">Music Collision Radio</span>
            <span className="text-[10px] text-[#FF725E] uppercase tracking-wider font-semibold block leading-tight mt-0.5">Admin Portal</span>
          </div>
        </div>
        <button
          onClick={() => setIsNavbarOpen(true)}
          className="text-white font-bold text-2xl flex flex-col justify-center items-center w-8 h-8"
        >
          <span className="block w-6 h-0.5 bg-[#FF725E] mb-1"></span>
          <span className="block w-6 h-0.5 bg-[#FF725E] mb-1"></span>
          <span className="block w-6 h-0.5 bg-[#FF725E]"></span>
        </button>
      </div>
      {/* Sidebar */}
      <div
        ref={sidebarRef}
        className={`fixed top-0 left-0 w-60 h-screen max-h-screen bg-black flex flex-col border-r border-gray-800 z-50 transition-transform duration-300 md:translate-x-0 ${
          isNavbarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo Header */}
        <div className="p-4 pb-3 border-b border-gray-800/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FF725E] to-[#FF9B8A] flex items-center justify-center font-extrabold text-white shadow-md shadow-[#FF725E]/30 text-xs">
              PE
            </div>
            <div>
              <span className="font-extrabold text-xs tracking-wide uppercase text-white block leading-tight">Music Collision Radio</span>
              <span className="text-[10px] text-[#FF725E] uppercase tracking-wider font-semibold block leading-tight mt-0.5">Admin Portal</span>
            </div>
          </div>
          {/* Close Button - top right on mobile */}
          <button
            onClick={() => setIsNavbarOpen(false)}
            className="text-[#FF725E] text-2xl hover:text-gray-300 p-1 md:hidden"
            aria-label="Close sidebar"
          >
            ✕
          </button>
        </div>

        {/* Scrollable Tabs List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 admin-sidebar-scroll pb-16">
          {tabs.map((tab) => (
            <div key={tab.name} className="relative">
              <Link to={tab.path} onClick={() => handleTabClick(tab)}>
                <Navbar
                  name={tab.name}
                  icon={tab.icon}
                  isActive={
                    location.pathname === tab.path ||
                    (tab.subTabs && location.pathname.startsWith(tab.path))
                  }
                  className="py-2 text-sm"
                />
              </Link>
              {tab.subTabs && location.pathname.startsWith(tab.path) && (
                <div className="ml-2 space-y-2 mt-2 relative">
                  <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-gray-500 z-10"></div>
                  {tab.subTabs.map((subTab) => (
                    <button
                      key={subTab.name}
                      onClick={() => {
                        setActiveSubTab(subTab.name);
                        handleSubTabClick(); // Close sidebar on subTab click
                      }}
                      className="flex items-center w-full text-left pl-8 relative"
                    >
                      <div
                        className="absolute left-2 w-4 h-0.5 bg-gray-500 z-10"
                        style={{ top: '50%' }}
                      >
                        <span
                          className="absolute -right-2 top-1/2 -translate-y-1/2 text-gray-500"
                        >
                          &gt;
                        </span>
                      </div>
                      <Navbar
                        name={subTab.name}
                        icon={null}
                        isActive={activeSubTab === subTab.name}
                        className="py-1 text-sm"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Bottom Left: Admin User & Logout */}
        <div className="p-3 border-t border-gray-800/80 bg-[#0A0A0B] shrink-0">
          <div className="flex items-center gap-2.5 mb-2.5">
            <div className="w-8 h-8 rounded-full bg-[#FF725E]/20 text-[#FF725E] flex items-center justify-center font-bold text-xs font-lexend border border-[#FF725E]/30 shrink-0">
              {displayName?.[0]?.toUpperCase() || 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate font-lexend">
                {displayName}
              </p>
              <p className="text-[10px] text-gray-400 truncate">
                {user?.email || 'admin@pe.com'}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded-lg bg-red-600/10 hover:bg-red-600/20 text-red-400 hover:text-red-300 border border-red-500/20 text-xs font-medium transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out</span>
          </button>
        </div>
      </div>
      {/* Main Content */}
      <div
        className={`flex-1 min-w-0 flex flex-col overflow-y-auto overflow-x-hidden transition-all duration-300 ${
          isNavbarOpen ? 'md:ml-60 ml-0' : 'ml-0'
        } ${isNavbarOpen ? 'mt-0' : 'md:mt-0 mt-14'}`}
      >
        <Outlet context={{ activeSubTab, setActiveSubTab }} />
      </div>
    </div>
  );
};

export default Layout;