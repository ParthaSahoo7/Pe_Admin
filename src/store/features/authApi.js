import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { loginStart, loginSuccess, loginFailure, logout } from './authSlice';
import { API_ENDPOINTS, BASE_URL } from '../../constant';

export const authApi = createApi({
  reducerPath: 'authApi',
  baseQuery: fetchBaseQuery({
    baseUrl: BASE_URL,
    prepareHeaders: (headers, { getState }) => {
      const token = localStorage.getItem('token');
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
      return headers;
    },
  }),
  tagTypes: ['User'],
  endpoints: (builder) => ({
    login: builder.mutation({
      query: (credentials) => ({
        url: API_ENDPOINTS.LOGIN,
        method: 'POST',
        body: credentials,
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          dispatch(loginStart());
          const { data } = await queryFulfilled;
          dispatch(loginSuccess(data));
        } catch (error) {
          dispatch(loginFailure(error?.error?.data?.message || 'Login failed'));
        }
      },
      providesTags: ['User'],
    }),
    logout: builder.mutation({
      query: () => ({
        url: API_ENDPOINTS.LOGOUT,
        method: 'POST',
      }),
      async onQueryStarted(_, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(logout());
        } catch (error) {
          console.error('Logout failed:', error);
        }
      },
      invalidatesTags: ['User'],
    }),
    getUser: builder.query({
      query: () => API_ENDPOINTS.GET_USER,
      providesTags: ['User'],
    }),
    register: builder.mutation({
      query: (userData) => ({
        url: API_ENDPOINTS.REGISTER,
        method: 'POST',
        body: userData,
      }),
    }),
    forgotPassword: builder.mutation({
      query: ({ email }) => ({
        url: API_ENDPOINTS.FORGOT_PASSWORD,
        method: 'POST',
        body: { email },
      }),
    }),
    verifyForgotPasswordOtp: builder.mutation({
      query: ({ email, otp }) => ({
        url: API_ENDPOINTS.VERIFY_FORGOT_PASSWORD_OTP,
        method: 'POST',
        body: { email, otp },
      }),
    }),
    resetPassword: builder.mutation({
      query: ({ email, newPassword, resetToken }) => ({
        url: API_ENDPOINTS.RESET_PASSWORD,
        method: 'POST',
        body: { email, newPassword, resetToken },
      }),
    }),
  }),
});

export const {
  useLoginMutation,
  useLogoutMutation,
  useGetUserQuery,
  useRegisterMutation,
  useForgotPasswordMutation,
  useVerifyForgotPasswordOtpMutation,
  useResetPasswordMutation,
} = authApi;