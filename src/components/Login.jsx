import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useLoginMutation } from '../store/features/authApi';
import BackgroundImg from '../assets/backgroundimg.png';
import PasswordIcon from '../assets/passwordicon.png';
import BrandLogo from './BrandLogo';
import { loginSuccess } from '../store/features/authSlice';


const LoginForm = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState(null);
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const [login, { isLoading: loginLoading }] = useLoginMutation();
    const { isLoading: loading } = useSelector((state) => state.auth);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);

        try {
            const result = await login({ email, password }).unwrap();
            console.log('Login response:', result);

            if (result.success && result.data?.token) {
                // Create user object
                const user = {
                    id: result.data.id,
                    email: result.data.email,
                    username: result.data.username,
                    isEmailVerified: result.data.isEmailVerified,
                };

                // Store data in localStorage
                localStorage.setItem('token', result.data.token);
                localStorage.setItem('user', JSON.stringify(user)); // Store user object as JSON string

                // Dispatch loginSuccess to update Redux store
                dispatch(loginSuccess({
                    user,
                    token: result.data.token,
                }));
                // Navigate to the dashboard page
                navigate('/dashboard', { replace: true });
            } else {
                throw new Error('No token received from login');
            }
        } catch (err) {
            setError(err?.message || 'Invalid email or password');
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
            <div className="flex w-[450px] min-h-[550px] bg-black rounded-xl border border-gray-800 shadow-2xl overflow-hidden">
                <div className="w-full p-8 flex flex-col ">
                    <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-800/80">
                        <BrandLogo size={42} />
                        <div>
                            <span className="font-lexend font-extrabold text-sm tracking-wide uppercase text-white block leading-tight">Music Collision Radio</span>
                            <span className="text-[11px] text-[#FF725E] uppercase tracking-wider font-semibold block leading-tight mt-0.5">Admin Portal</span>
                        </div>
                    </div>
                    <h2 className="text-2xl font-bold text-red-500 mb-2 text-left font-lexend">Welcome!</h2>
                    {error && <div className="text-red-500 text-sm mb-4">{error}</div>}

                    <form onSubmit={handleSubmit} className="space-y-4">
                        <div>
                            <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Email</label>
                            <input
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="Enter your email address"
                                className="w-full p-2 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 font-inter"
                                required
                            />
                        </div>
                        <div className="relative">
                            <label className="block text-white text-sm text-left font-medium mb-1 font-inter">Password</label>
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                placeholder="Password"
                                className="w-full p-2 pr-10 rounded bg-gray-800 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-red-500 font-inter"
                                required
                            />
                            <span
                                className="absolute right-2 bottom-1 transform -translate-y-1/2 cursor-pointer"
                                onClick={() => setShowPassword(!showPassword)}
                            >
                                <img src={PasswordIcon} alt="Toggle Password" className="w-5 h-4" />
                            </span>
                        </div>
                        {/* <p className="text-right text-sm text-gray-400 mb-4 font-inter">
                            <Link to="/forgotpassword" className="text-red-500 hover:underline font-inter">Forgot Password?</Link>
                        </p> */}
                        <div className='pt-12 '>
                            <button
                                type="submit"
                                className="w-full bg-red-500   text-white py-2 px-4 rounded-full hover:bg-red-600 transition duration-200 mb-4 font-inter"
                                disabled={loginLoading || loading}
                            >
                                {loginLoading || loading ? 'Logging In...' : 'Login'}
                            </button>
                        </div>

                        {/* <div className="text-center text-gray-400 mb-4 font-inter">or continue with</div> */}

                        {/* <div className="flex justify-center space-x-4 mb-4">
                            <div className="relative w-1/2">
                                <div id="google-login-btn" style={{ display: 'none' }}></div>
                                <button
                                    type="button"
                                    className="flex items-center justify-center w-full bg-gray-800 text-white py-2 px-4 rounded-full hover:bg-gray-700 transition duration-200 font-inter"
                                >
                                    <img
                                        src="https://cdn-icons-png.flaticon.com/512/300/300221.png"
                                        alt="Google"
                                        className="w-5 h-5 mr-2"
                                    />
                                    Google
                                </button>
                            </div>
                            <button
                                type="button"
                                className="flex items-center justify-center w-1/2 bg-gray-800 text-white py-2 px-4 rounded-full hover:bg-gray-700 transition duration-200 font-inter"
                            >
                                <img
                                    src="https://www.apple.com/favicon.ico"
                                    alt="Apple"
                                    className="w-5 h-5 mr-2"
                                />
                                Apple
                            </button>
                        </div> */}

                        {/* <p className="text-center text-gray-400 text-sm mt-4 font-inter">
                            Don’t have an account? <Link to="/signup" className="text-red-500 hover:underline font-inter">Signup</Link>
                        </p> */}
                        <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-gray-500 pt-2">
                            <Link to="/terms" className="hover:text-gray-300 underline">Terms of Service</Link>
                            <span>·</span>
                            <Link to="/privacy" className="hover:text-gray-300 underline">Privacy Policy</Link>
                            <span>·</span>
                            <Link to="/delete-account" className="hover:text-gray-300 underline">Delete Account</Link>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default LoginForm;