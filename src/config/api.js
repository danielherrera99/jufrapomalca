import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://jufra-backend.vercel.app/api',
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  
  // Inyectar fraternidadId activa si está seleccionada (para Multi-Tenant)
  const selectedFraternidadId = localStorage.getItem('selected_fraternidad_id');
  if (selectedFraternidadId && selectedFraternidadId !== 'all-peru' && selectedFraternidadId !== 'all' && !config.params?.fraternidadId) {
    config.params = {
      ...config.params,
      fraternidadId: selectedFraternidadId
    };
  }
  
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const reqUrl = String(error?.config?.url || '');
    const isAuthPublicCall =
      reqUrl.includes('/auth/login') ||
      reqUrl.includes('/auth/registro') ||
      reqUrl.includes('/auth/recuperar-password') ||
      reqUrl.includes('/auth/verificar-codigo') ||
      reqUrl.includes('/auth/reset-password');

    if (error?.response?.status === 401 && !isAuthPublicCall && localStorage.getItem('token')) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      if (typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard')) {
        window.location.href = '/admin';
      }
    }
    return Promise.reject(error);
  }
);

export const getImageUrl = (url) => {
  if (!url) return '';
  if (url.startsWith('http') || url.startsWith('data:')) {
    return url;
  }
  const baseUrl = import.meta.env.VITE_API_URL || 'https://jufra-backend.vercel.app/api';
  const serverUrl = baseUrl.replace(/\/api\/?$/, '');
  return `${serverUrl}${url.startsWith('/') ? '' : '/'}${url}`;
};

export default api;
