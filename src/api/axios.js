import axios from 'axios';

// The API is served by the same app; in dev, CRA proxies /api to the Express server
const api = axios.create({
  baseURL: '/api',
});

// Attach JWT if present
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers = config.headers || {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
