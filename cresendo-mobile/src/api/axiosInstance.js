import axios from 'axios';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Fallback when the dev server's IP can't be detected (e.g. tunnel mode or a release build).
// Set this to your backend's address.
const FALLBACK_API_URL = 'http://10.51.153.222:5000';
const BACKEND_PORT = 5000;

// In development, Expo knows the IP of the computer running `expo start`
// (hostUri looks like "10.51.153.222:8081"). The backend runs on the same
// computer, so reuse that IP. This keeps working when the Wi-Fi/hotspot IP changes.
const getApiUrl = () => {
  const hostUri = Constants.expoConfig && Constants.expoConfig.hostUri;
  const host = hostUri ? hostUri.split(':')[0] : '';
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return `http://${host}:${BACKEND_PORT}`;
  }
  return FALLBACK_API_URL;
};

export const API_URL = getApiUrl();

const api = axios.create({
  baseURL: API_URL,
  timeout: 15000,
});

// Attach token to every request if present
api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('userToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;
