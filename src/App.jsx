import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import Layout from './components/layout/Layout';
import LoginForm from './components/Login';
import ProtectedRoute from './components/layout/ProtectedRoute';
import MediaContent from './components/MediaContent';
import UserManagementTable from './components/UserManagementTable';
import Artist from './components/Artist';

// Pages
import Dashboard from './pages/Dashboard';
import SubscriptionPlans from './pages/SubscriptionPlans';
import StoreManagement from './pages/StoreManagement';
import PaymentOrders from './pages/PaymentOrders';
import AdminAudit from './pages/AdminAudit';
import Analytics from './pages/Analytics';
import Settings from './pages/Settings';
import Signup from './pages/Signup';
import ForgotPassword from './pages/ForgotPassword';
import BroadcastNotifications from './pages/BroadcastNotifications';
import FeaturedBillboard from './pages/FeaturedBillboard';
import Albums from './pages/Albums';
import CreatorApplications from './pages/CreatorApplications';
import CouponManagement from './pages/CouponManagement';
import EmailTemplates from './pages/EmailTemplates';
import ServerLogs from './pages/ServerLogs';
import PublicTerms from './pages/PublicTerms';
import PublicPrivacy from './pages/PublicPrivacy';
import PublicDeleteAccount from './pages/PublicDeleteAccount';
import PublicSupport from './pages/PublicSupport';
import ModerationReports from './pages/ModerationReports';

function App() {
  return (
    <div className="font-lexend bg-black text-white min-h-screen">
      <Router>
        
        <Routes>
          <Route path="/" element={<LoginForm />} />
          <Route path="/login" element={<LoginForm />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="/forgotpassword" element={<ForgotPassword />} />
          <Route path="/terms" element={<PublicTerms />} />
          <Route path="/terms-of-service" element={<PublicTerms />} />
          <Route path="/privacy" element={<PublicPrivacy />} />
          <Route path="/privacy-policy" element={<PublicPrivacy />} />
          <Route path="/delete-account" element={<PublicDeleteAccount />} />
          <Route path="/account-deletion" element={<PublicDeleteAccount />} />
          <Route path="/data-deletion" element={<PublicDeleteAccount />} />
          <Route path="/support" element={<PublicSupport />} />
          <Route path="/help" element={<PublicSupport />} />

          {/* Authenticated Admin Portal Routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<Layout />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/media" element={<MediaContent />} />
              <Route path="/albums" element={<Albums />} />
              <Route path="/featured" element={<FeaturedBillboard />} />
              <Route path="/billboard" element={<FeaturedBillboard />} />
              <Route path="/hero-carousel" element={<FeaturedBillboard />} />
              <Route path="/subscription" element={<SubscriptionPlans />} />
              <Route path="/user" element={<UserManagementTable />} />
              <Route path="/artist" element={<Artist />} />
              <Route path="/applications" element={<CreatorApplications />} />
              <Route path="/creator-applications" element={<CreatorApplications />} />
              <Route path="/moderation" element={<ModerationReports />} />
              <Route path="/reports" element={<ModerationReports />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/payment" element={<PaymentOrders />} />
              <Route path="/admin" element={<AdminAudit />} />
              <Route path="/broadcast" element={<BroadcastNotifications />} />
              <Route path="/notifications" element={<BroadcastNotifications />} />
              <Route path="/emails" element={<EmailTemplates />} />
              <Route path="/logs" element={<ServerLogs />} />
              <Route path="/store" element={<StoreManagement />} />
              <Route path="/coupons" element={<CouponManagement />} />
              <Route path="/settings" element={<Settings />} />
              {/* Fallback route */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </Router>
      <ToastContainer
        position="top-right"
        autoClose={4000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="dark"
      />
    </div>
  );
}

export default App;