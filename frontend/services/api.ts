import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    // If error is 401 (Unauthorized)
    if (error.response?.status === 401) {
      // Clear local storage and cookies
      localStorage.removeItem('auth_token');
      localStorage.removeItem('refresh_token'); // Keep this just in case anything else uses it
      localStorage.removeItem('user');
      localStorage.removeItem('auth-storage'); // Zustand persist key

      // Clear auth cookie
      document.cookie = "auth_token=; path=/; max-age=0; SameSite=Lax";

      // Redirect to login if not already there
      if (typeof window !== 'undefined' && !window.location.pathname.includes('/auth')) {
        window.location.href = '/auth/login?reason=session_expired';
      }
    }

    return Promise.reject(error);
  }
);

export default api;
