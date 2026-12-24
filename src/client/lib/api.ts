import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api/v1',
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach JWT token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token') || sessionStorage.getItem('access_token');
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    const devCompanyId = localStorage.getItem('dev_selected_company_id');
    if (devCompanyId && devCompanyId !== 'ALL' && config.headers) {
      config.headers['x-company-id'] = devCompanyId;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const requestUrl = originalRequest?.url || '';
    const isAuthRoute = requestUrl.includes('/auth/refresh') || requestUrl.includes('/auth/login');

    if (error.response?.status === 401 && !originalRequest?._retry && !isAuthRoute) {
      originalRequest._retry = true;
      try {
        const res = await axios.post(`${api.defaults.baseURL}/auth/refresh`, {}, { withCredentials: true });
        
        const { accessToken } = res.data;
        if (accessToken) {
          localStorage.setItem('access_token', accessToken);
          originalRequest.headers.Authorization = `Bearer ${accessToken}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        localStorage.removeItem('access_token');
        sessionStorage.removeItem('access_token');
        const path = window.location.pathname;
        if (!path.startsWith('/login') && !path.startsWith('/apply') && !path.startsWith('/register-employee')) {
          window.location.href = '/login';
        }
        return Promise.reject(refreshError);
      }
    }
    // Handle SaaS plan upgrade gating & workspace suspension (403)
    if (error.response?.status === 403) {
      if (error.response?.data?.code === 'UPGRADE_REQUIRED' || error.response?.data?.code === 'SUBSCRIPTION_EXPIRED') {
        window.dispatchEvent(new CustomEvent('plan:upgrade_required', { detail: error.response.data }));
      } else if (error.response?.data?.code === 'WORKSPACE_SUSPENDED') {
        window.dispatchEvent(new CustomEvent('workspace:suspended', { detail: error.response.data }));
      }
    }

    // Handle Gateway / Proxy errors (502, 503, 504) where Nginx returns raw HTML
    if (error.response && error.response.status >= 502 && error.response.status <= 504) {
      if (typeof error.response.data === 'string' && error.response.data.includes('<html')) {
        error.response.data = {
          success: false,
          code: 'GATEWAY_ERROR',
          message: 'The server is temporarily updating or reconnecting. Please retry in a few moments.'
        };
      }
    }

    return Promise.reject(error);
  }
);

export default api;
