import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import { useRegisterMutation } from '../store/features/authApi';
import BackgroundImg from '../assets/backgroundimg.png';
import PasswordIcon from '../assets/passwordicon.png';
import BrandLogo from '../components/BrandLogo';

const Signup = () => {
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const [register, { isLoading }] = useRegisterMutation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }

    try {
      const result = await register({
        username: formData.username.trim(),
        email: formData.email.trim().toLowerCase(),
        password: formData.password,
      }).unwrap();

      toast.success('Registration successful! Please login.');
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Registration failed');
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
          <h2 className="text-2xl font-bold text-red-500 mb-2 text-left font-lexend">Create Account</h2>
          <p className="text-gray-400 text-sm mb-4">Register for administrative access</p>

          {error && <div className="text-red-500 text-sm mb-4 bg-red-900/20 p-2.5 rounded border border-red-800">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Username</label>
              <input
                type="text"
                required
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                placeholder="Enter your username"
                className="w-full p-2 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
              />
            </div>

            <div>
              <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Email</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="Enter your email address"
                className="w-full p-2 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
              />
            </div>

            <div className="relative">
              <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="Password (min 6 characters)"
                className="w-full p-2 pr-10 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
              />
              <span
                className="absolute right-2.5 bottom-2.5 cursor-pointer"
                onClick={() => setShowPassword(!showPassword)}
              >
                <img src={PasswordIcon} alt="Toggle Password" className="w-5 h-4" />
              </span>
            </div>

            <div>
              <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Confirm Password</label>
              <input
                type="password"
                required
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="Repeat password"
                className="w-full p-2 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-inter"
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-red-500 text-white py-2.5 px-4 rounded-full hover:bg-red-600 transition duration-200 font-inter font-medium text-sm"
              >
                {isLoading ? 'Registering...' : 'Sign Up'}
              </button>
            </div>

            <p className="text-center text-gray-400 text-sm mt-4 font-inter">
              Already have an account? <Link to="/" className="text-red-500 hover:underline">Login</Link>
            </p>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Signup;
