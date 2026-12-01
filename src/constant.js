export const BASE_URL = (import.meta.env.VITE_BASE_URL || 'http://localhost:3003/api/v1').trim(); 

export const API_ENDPOINTS = {
  LOGIN: '/auth/login',
  LOGOUT: '/auth/logout',
  GET_USER: '/auth/me',
  REGISTER: '/auth/register',
  FORGOT_PASSWORD: '/auth/forgot-password',
  VERIFY_FORGOT_PASSWORD_OTP: '/auth/verify-forgot-password-token',
  RESET_PASSWORD: '/auth/reset-password',
};