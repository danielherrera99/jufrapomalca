import axios from 'axios';

export const INACTIVITY_TIMEOUT_MS = 4 * 60 * 60 * 1000; // 4 horas sin actividad
export const LAST_ACTIVITY_KEY = 'lastActivityAt';

export const clearAuthSession = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  localStorage.removeItem(LAST_ACTIVITY_KEY);
};

export const isSessionInactiveExpired = () => {
  const lastRaw = localStorage.getItem(LAST_ACTIVITY_KEY);
  if (!lastRaw) return false;
  const lastTs = Number(lastRaw);
  return Number.isFinite(lastTs) && Date.now() - lastTs >= INACTIVITY_TIMEOUT_MS;
};

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://jufra-backend.vercel.app/api',
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  const reqUrl = String(config?.url || '');
  const isAuthPublicCall =
    reqUrl.includes('/auth/login') ||
    reqUrl.includes('/auth/registro') ||
    reqUrl.includes('/auth/recuperar-password') ||
    reqUrl.includes('/auth/verificar-codigo') ||
    reqUrl.includes('/auth/reset-password');

  if (token && !isAuthPublicCall && isSessionInactiveExpired()) {
    clearAuthSession();
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/dashboard')) {
      window.location.href = '/admin';
    }
    return Promise.reject(Object.assign(new Error('Sesión cerrada por inactividad'), { isInactivityTimeout: true }));
  }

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
      clearAuthSession();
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
