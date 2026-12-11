import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const ASSET_BASE_URL =
  import.meta.env.VITE_ASSET_BASE_URL || 'http://localhost:5000';

const ORG_TOKEN_KEY = 'eventcraft_org_token';
const ADMIN_TOKEN_KEY = 'eventcraft_admin_token';

function readStorage(key) {
  try {
    return window?.localStorage?.getItem(key) || '';
  } catch {
    return '';
  }
}

function writeStorage(key, value) {
  try {
    if (value) {
      window?.localStorage?.setItem(key, value);
    } else {
      window?.localStorage?.removeItem(key);
    }
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}

function isAdminPath(url = '') {
  return /(^|\/)admin(\/|$|\?)/.test(String(url));
}

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
});

// Attach Bearer token fallback so cross-origin auth still works if third-party cookies are blocked.
api.interceptors.request.use((config) => {
  if (!config.headers?.Authorization) {
    const tokenKey = isAdminPath(config.url) ? ADMIN_TOKEN_KEY : ORG_TOKEN_KEY;
    const token = readStorage(tokenKey);
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    const url = String(response?.config?.url || '');
    if (/(^|\/)auth\/(login|signup)(\?|$)/.test(url) && response.data?.token) {
      writeStorage(ORG_TOKEN_KEY, response.data.token);
    } else if (/(^|\/)auth\/logout(\?|$)/.test(url)) {
      writeStorage(ORG_TOKEN_KEY, '');
    } else if (/(^|\/)admin\/login(\?|$)/.test(url) && response.data?.token) {
      writeStorage(ADMIN_TOKEN_KEY, response.data.token);
    } else if (/(^|\/)admin\/logout(\?|$)/.test(url)) {
      writeStorage(ADMIN_TOKEN_KEY, '');
    }
    return response;
  },
  (error) => {
    if (error?.response?.status === 401) {
      const url = String(error?.config?.url || '');
      if (isAdminPath(url)) {
        writeStorage(ADMIN_TOKEN_KEY, '');
      } else if (!/(^|\/)public(\/|$)/.test(url)) {
        writeStorage(ORG_TOKEN_KEY, '');
      }
    }
    return Promise.reject(error);
  }
);

export function resolveAssetUrl(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://')) return path;
  return `${ASSET_BASE_URL}${path}`;
}

export default api;
