import axios from 'axios';

const apiHost = `${window.location.protocol}//${window.location.hostname}:5000`;

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || `${apiHost}/api`,
  withCredentials: true
});

const authApi = axios.create({
  baseURL: import.meta.env.VITE_API_URL || `${apiHost}/api`,
  withCredentials: true
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('quorvexa_access_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error?.response?.status;

    if (status === 401 && originalRequest && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const { data } = await authApi.post('/auth/refresh');
        localStorage.setItem('quorvexa_access_token', data.accessToken);
        originalRequest.headers.Authorization = `Bearer ${data.accessToken}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem('quorvexa_access_token');
      }
    }

    return Promise.reject(error);
  }
);

export default api;
