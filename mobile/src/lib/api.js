// ─── Centralized Axios Instance ─────────────────────────────────────
// • baseURL set from config (env-driven, dev/prod aware)
// • JWT automatically attached via request interceptor
// • 401 errors handled globally
// • 30-second request timeout

import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

console.log('Using API:', API_URL);

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request interceptor: attach JWT ──
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('userToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// ── Response interceptor: global 401 handling ──
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid — clear it
      await AsyncStorage.removeItem('userToken');
      // Components listening to AuthContext will react to this change
      console.warn('[API] 401 Unauthorized — token cleared');
    }
    return Promise.reject(error);
  },
);

export default api;
