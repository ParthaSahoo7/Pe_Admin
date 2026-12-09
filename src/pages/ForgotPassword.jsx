import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import {
  useForgotPasswordMutation,
  useVerifyForgotPasswordOtpMutation,
  useResetPasswordMutation,
} from '../store/features/authApi';
import BackgroundImg from '../assets/backgroundimg.png';
import BrandLogo from '../components/BrandLogo';

const ForgotPassword = () => {
  const [step, setStep] = useState(1); // 1: Send OTP, 2: Verify OTP, 3: New Password
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);

  const navigate = useNavigate();
  const [forgotPassword, { isLoading: isSendingOtp }] = useForgotPasswordMutation();
  const [verifyOtp, { isLoading: isVerifyingOtp }] = useVerifyForgotPasswordOtpMutation();
  const [resetPassword, { isLoading: isResetting }] = useResetPasswordMutation();

  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      await forgotPassword({ email: email.trim().toLowerCase() }).unwrap();
      toast.success('Verification OTP sent to your email.');
      setStep(2);
    } catch (err) {
      setError(err?.data?.message || 'Failed to send OTP.');
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError(null);
    try {
      const res = await verifyOtp({
        email: email.trim().toLowerCase(),
        otp: otp.trim(),
      }).unwrap();

      const token = res?.data?.resetToken || res?.resetToken;
      if (!token) throw new Error('Reset token missing in response');
      setResetToken(token);
      toast.success('OTP verified. Please choose a new password.');
      setStep(3);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Invalid or expired OTP.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      setError('Password must be between 8 and 128 characters');
      return;
    }

    try {
      await resetPassword({
        email: email.trim().toLowerCase(),
        resetToken,
        newPassword,
      }).unwrap();
      toast.success('Password reset successfully! Please login.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.data?.message || 'Failed to reset password');
    }
  };

  return (
    <div
      className="flex items-center justify-center overflow-hidden min-h-screen font-inter"
      style={{
        backgroundImage: `linear-gradient(rgba(0, 0, 0, 0.6), rgba(0, 0, 0, 0.6)), url(${BackgroundImg})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      <div className="flex w-[450px] bg-black rounded-xl shadow-2xl overflow-hidden border border-gray-800">
        <div className="w-full p-8 flex flex-col">
          <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-800/80">
            <BrandLogo size={40} />
            <div>
              <span className="font-lexend font-extrabold text-sm tracking-wide uppercase text-white block leading-tight">Music Collision Radio</span>
              <span className="text-[11px] text-[#FF725E] uppercase tracking-wider font-semibold block leading-tight mt-0.5">Admin Portal</span>
            </div>
          </div>
          <h2 className="text-2xl font-bold text-red-500 mb-2 text-left font-lexend">
            {step === 1 && 'Reset Password'}
            {step === 2 && 'Enter OTP Code'}
            {step === 3 && 'New Password'}
          </h2>
          <p className="text-gray-400 text-sm mb-4">
            {step === 1 && 'Enter your registered email to receive a security OTP'}
            {step === 2 && `Enter the OTP sent to ${email}`}
            {step === 3 && 'Choose a strong new password (minimum 8 characters)'}
          </p>

          {error && <div className="text-red-500 text-sm mb-4 bg-red-900/20 p-2.5 rounded border border-red-800">{error}</div>}

          {step === 1 && (
            <form onSubmit={handleSendOtp} className="space-y-4">
              <div>
                <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full p-2.5 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isSendingOtp}
                  className="w-full bg-red-500 text-white py-2.5 px-4 rounded-full hover:bg-red-600 transition duration-200 font-inter font-medium text-sm"
                >
                  {isSendingOtp ? 'Sending OTP...' : 'Send OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div>
                <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Verification OTP</label>
                <input
                  type="text"
                  required
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="6-digit OTP code"
                  className="w-full p-2.5 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm text-center tracking-widest font-mono"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isVerifyingOtp}
                  className="w-full bg-red-500 text-white py-2.5 px-4 rounded-full hover:bg-red-600 transition duration-200 font-inter font-medium text-sm"
                >
                  {isVerifyingOtp ? 'Verifying...' : 'Verify OTP'}
                </button>
              </div>
            </form>
          )}

          {step === 3 && (
            <form onSubmit={handleResetPassword} className="space-y-4">
              <div>
                <label className="block text-white text-sm text-left font-medium mb-1 font-inter">New Password</label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 8 characters"
                  className="w-full p-2.5 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
                />
              </div>

              <div>
                <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat new password"
                  className="w-full p-2.5 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
                />
              </div>

              <div className="pt-4">
                <button
                  type="submit"
                  disabled={isResetting}
                  className="w-full bg-red-500 text-white py-2.5 px-4 rounded-full hover:bg-red-600 transition duration-200 font-inter font-medium text-sm"
                >
                  {isResetting ? 'Saving...' : 'Set New Password'}
                </button>
              </div>
            </form>
          )}

          <p className="text-center text-gray-400 text-sm mt-6 font-inter">
            Remembered your credentials? <Link to="/" className="text-red-500 hover:underline">Back to Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
