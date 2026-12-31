import axios from 'axios';

const api = axios.create({
  baseURL: '/api'
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('noorah_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// The admin login lasts 12 hours. After that, go back to the login page.
api.interceptors.response.use(undefined, (err) => {
  if (err.response?.status === 401 && !err.config.url.includes('/auth/login')) {
    localStorage.removeItem('noorah_admin_token');
    if (window.location.pathname.startsWith('/admin')) window.location.assign('/admin/login');
  }
  return Promise.reject(err);
});

export default api;
