import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  user: localStorage.getItem('email') ? { email: localStorage.getItem('email') } : null,
  isAuthenticated: !!localStorage.getItem('token'),
  token: localStorage.getItem('token') || null,
  error: null,
  isLoggingOut: false,
  isLoading: false, // Add loading state
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    loginStart: (state) => {
      state.isLoading = true;
      state.error = null;
    },
    loginSuccess: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.isAuthenticated = true;
      state.error = null;
      state.isLoading = false;
    },
    loginFailure: (state, action) => {
      state.error = action.payload;
      state.isAuthenticated = false;
      state.user = null;
      state.token = null;
      state.isLoading = false;
    },
    logoutStart: (state) => {
      state.isLoggingOut = true;
    },
    logout: (state) => {
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.error = null;
      state.isLoggingOut = false;
    },
    updateUser: (state, action) => {
      state.user = { ...state.user, ...action.payload };
    },

  },
});

export const { loginStart, loginSuccess, loginFailure, logoutStart, logout, updateUser } = authSlice.actions;
export default authSlice.reducer;